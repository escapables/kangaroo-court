import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const rawPaths = process.env.CLAUDE_FILE_PATHS ?? "";
const filePaths = rawPaths.split(",").map((value) => value.trim()).filter(Boolean);

if (filePaths.length === 0) {
  process.exit(0);
}

for (const filePath of filePaths) {
  if (!existsSync(filePath)) {
    continue;
  }
  try {
    execFileSync("npx.cmd", ["prettier", "--write", filePath], { stdio: "ignore" });
  } catch {
    // Hooks should not fail just because prettier is unavailable.
  }
}

