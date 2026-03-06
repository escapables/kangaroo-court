import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const docsDir = join(process.cwd(), "docs");
const readmePath = join(docsDir, "README.md");
const localOnly = new Set(["TODO.md", "PRIMARY_TODO.md", "WORKFLOW.md", "ARCHIVE.md"]);

function listDocs(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      if (entry.name.startsWith(".")) return [];
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) return listDocs(fullPath);
      return entry.name.endsWith(".md") ? [fullPath] : [];
    })
    .sort();
}

function normalizeLineEndings(content) {
  return content.replace(/\r\n/g, "\n");
}

function validateFrontMatter(content) {
  const normalized = normalizeLineEndings(content);

  if (!normalized.startsWith("---\n")) return ["missing front matter"];
  const end = normalized.indexOf("\n---\n", 4);
  if (end === -1) return ["unterminated front matter"];
  const frontMatter = normalized.slice(4, end);
  const errors = [];
  if (!/^summary:\s*.+$/m.test(frontMatter)) {
    errors.push("missing summary");
  }
  if (!/^read_when:\s*$/m.test(frontMatter) && !/^read_when:\s*\[/m.test(frontMatter)) {
    errors.push("missing read_when");
  }
  return errors;
}

function main() {
  const files = listDocs(docsDir);
  let failed = false;

  for (const fullPath of files) {
    const content = readFileSync(fullPath, "utf8");
    const errors = validateFrontMatter(content);
    const relative = fullPath.slice(docsDir.length + 1).replace(/\\/g, "/");

    if (errors.length > 0) {
      failed = true;
      console.error(`FAIL ${relative}: ${errors.join(", ")}`);
    } else {
      console.log(`OK   ${relative}`);
    }
  }

  const readme = readFileSync(readmePath, "utf8");
  for (const fullPath of files) {
    const relative = fullPath.slice(docsDir.length + 1).replace(/\\/g, "/");
    if (relative === "README.md" || localOnly.has(relative)) {
      continue;
    }
    const marker = `docs/${relative}`;
    if (!readme.includes(marker)) {
      failed = true;
      console.error(`FAIL docs/README.md missing docs reference: ${marker}`);
    }
  }

  if (failed) {
    process.exitCode = 1;
    return;
  }

  console.log("Docs validation passed.");
}

main();
