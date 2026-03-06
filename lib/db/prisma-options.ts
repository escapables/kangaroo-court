import { PrismaLibSql } from "@prisma/adapter-libsql";
import type { Prisma } from "@prisma/client";

export function createPrismaClientOptions(): Prisma.PrismaClientOptions {
  const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

  return {
    adapter: new PrismaLibSql({ url }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  };
}
