import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const docsDir = join(process.cwd(), "docs");
const excludedDirs = new Set(["archive", "research"]);

function walk(dir, base = dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (excludedDirs.has(entry.name)) continue;
      files.push(...walk(fullPath, base));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(relative(base, fullPath));
    }
  }

  return files.sort((left, right) => left.localeCompare(right));
}

function extractMetadata(fullPath) {
  const content = readFileSync(fullPath, "utf8");
  if (!content.startsWith("---")) {
    return { summary: null, readWhen: [], error: "missing front matter" };
  }

  const endIndex = content.indexOf("\n---", 3);
  if (endIndex === -1) {
    return { summary: null, readWhen: [], error: "unterminated front matter" };
  }

  const frontMatter = content.slice(3, endIndex).trim();
  const lines = frontMatter.split("\n");
  let summary = null;
  const readWhen = [];
  let inReadWhen = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("summary:")) {
      summary = line.slice("summary:".length).trim().replace(/^['\"]|['\"]$/g, "");
      inReadWhen = false;
      continue;
    }
    if (line.startsWith("read_when:")) {
      inReadWhen = true;
      continue;
    }
    if (inReadWhen && line.startsWith("- ")) {
      readWhen.push(line.slice(2).trim());
      continue;
    }
    if (line && !line.startsWith("- ")) {
      inReadWhen = false;
    }
  }

  return { summary, readWhen, error: summary ? null : "summary key missing" };
}

console.log("Listing all markdown files in docs folder:");
for (const relativePath of walk(docsDir)) {
  const fullPath = join(docsDir, relativePath);
  const { summary, readWhen, error } = extractMetadata(fullPath);
  if (summary) {
    console.log(`${relativePath} - ${summary}`);
    if (readWhen.length > 0) {
      console.log(`  Read when: ${readWhen.join("; ")}`);
    }
  } else {
    console.log(`${relativePath}${error ? ` - [${error}]` : ""}`);
  }
}

