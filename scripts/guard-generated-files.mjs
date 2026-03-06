const rawPaths = process.env.CLAUDE_FILE_PATHS ?? "";
const blockedPattern = /(\.lock|lock\.json|egg-info|node_modules|vendor[\\/])/i;
const filePaths = rawPaths.split(",").map((value) => value.trim()).filter(Boolean);

if (filePaths.some((filePath) => blockedPattern.test(filePath))) {
  console.error("BLOCK: do not edit generated, lock, or vendor files.");
  process.exit(1);
}

