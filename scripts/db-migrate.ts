import "dotenv/config";

import { execFile } from "node:child_process";
import { constants as fsConstants } from "node:fs";
import { access, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { promisify } from "node:util";

import { createClient } from "@libsql/client";

const execFileAsync = promisify(execFile);
const prismaCliPath = resolve(process.cwd(), "node_modules", "prisma", "build", "index.js");
const schemaPath = resolve(process.cwd(), "prisma", "schema.prisma");
const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

type DiffSource = "from-empty" | "from-config-datasource";

function resolveDatabaseFilePath(url: string) {
  if (!url.startsWith("file:")) {
    throw new Error(`DATABASE_URL must use a file: SQLite URL. Received ${url}`);
  }

  const pathPart = url.slice("file:".length);
  if (!pathPart || pathPart === ":memory:") {
    throw new Error("DATABASE_URL must point to a persistent SQLite file.");
  }

  if (/^[A-Za-z]:[\\/]/.test(pathPart) || pathPart.startsWith("/")) {
    return pathPart;
  }

  return resolve(process.cwd(), pathPart);
}

async function fileExists(path: string) {
  try {
    await access(path, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function getDiffSql(source: DiffSource) {
  const args = [
    prismaCliPath,
    "migrate",
    "diff",
    source === "from-empty" ? "--from-empty" : "--from-config-datasource",
    "--to-schema",
    schemaPath,
    "--script"
  ];

  const { stdout, stderr } = await execFileAsync(process.execPath, args, {
    cwd: process.cwd(),
    env: process.env,
    maxBuffer: 10 * 1024 * 1024,
    windowsHide: true
  });

  const trimmedStderr = stderr.trim();
  if (trimmedStderr) {
    console.error(trimmedStderr);
  }

  return stdout.trim();
}

async function main() {
  const databasePath = resolveDatabaseFilePath(databaseUrl);
  await mkdir(dirname(databasePath), { recursive: true });

  const hasDatabaseFile = await fileExists(databasePath);
  const source: DiffSource = hasDatabaseFile ? "from-config-datasource" : "from-empty";

  let sql: string;
  try {
    sql = await getDiffSql(source);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (source === "from-config-datasource" && message.includes("P1003")) {
      sql = await getDiffSql("from-empty");
    } else {
      throw error;
    }
  }

  if (!sql) {
    console.log("Database schema is up to date.");
    return;
  }

  const client = createClient({ url: databaseUrl });
  const transaction = await client.transaction("write");

  try {
    await transaction.executeMultiple(sql);
    await transaction.commit();
    console.log(hasDatabaseFile ? "Database schema updated." : "Database schema created.");
  } finally {
    transaction.close();
    client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
