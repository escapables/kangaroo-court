import { homedir } from "node:os";
import { dirname, resolve } from "node:path";

type EnvMap = Record<string, string | undefined>;

function expandHomePath(value: string) {
  if (value === "~") {
    return homedir();
  }

  if (value.startsWith("~/") || value.startsWith("~\\")) {
    return resolve(homedir(), value.slice(2));
  }

  return value;
}

function resolveConfiguredPath(value: string | undefined, fallback: string, cwd: string) {
  const configured = value?.trim();
  if (!configured) {
    return fallback;
  }

  return resolve(cwd, expandHomePath(configured));
}

export function resolveSeedWorkspacePaths(env: EnvMap, cwd = process.cwd()) {
  const repoPath = resolveConfiguredPath(env.DEFAULT_REPO_PATH, resolve(cwd), cwd);

  return {
    rootPath: resolveConfiguredPath(env.WORKSPACE_ROOT, dirname(repoPath), cwd),
    repoPath
  };
}
