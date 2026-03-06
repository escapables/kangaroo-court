import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { resolveSeedWorkspacePaths } from "@/lib/config/workspace-paths";

describe("resolveSeedWorkspacePaths", () => {
  it("defaults to the current checkout and its parent directory", () => {
    const repoPath = resolve("/workspace/kangaroo-court");

    expect(resolveSeedWorkspacePaths({}, "/workspace/kangaroo-court")).toEqual({
      rootPath: dirname(repoPath),
      repoPath
    });
  });

  it("resolves relative paths from the current working directory", () => {
    expect(
      resolveSeedWorkspacePaths(
        {
          WORKSPACE_ROOT: "../workspace-root",
          DEFAULT_REPO_PATH: "./repo"
        },
        "/tmp/project"
      )
    ).toEqual({
      rootPath: resolve("/tmp/workspace-root"),
      repoPath: resolve("/tmp/project/repo")
    });
  });

  it("expands tilde-prefixed home paths", () => {
    expect(
      resolveSeedWorkspacePaths(
        {
          WORKSPACE_ROOT: "~/workspace",
          DEFAULT_REPO_PATH: "~/workspace/kangaroo-court"
        },
        "/tmp/project"
      )
    ).toEqual({
      rootPath: resolve(homedir(), "workspace"),
      repoPath: resolve(homedir(), "workspace", "kangaroo-court")
    });
  });

  it("derives the workspace root from a configured repo path when root is blank", () => {
    const repoPath = resolve("/srv/repos/kangaroo-court");

    expect(
      resolveSeedWorkspacePaths(
        {
          WORKSPACE_ROOT: "   ",
          DEFAULT_REPO_PATH: "/srv/repos/kangaroo-court"
        },
        "/tmp/project"
      )
    ).toEqual({
      rootPath: dirname(repoPath),
      repoPath
    });
  });
});
