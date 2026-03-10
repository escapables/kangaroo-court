import { describe, expect, it } from "vitest";

import { cleanupBranch, mergePullRequest, resolvePullRequestMergeTarget } from "@/lib/reviewer/repo-actions";

type StubResponse = {
  stdout?: string;
  stderr?: string;
};

function createRunner(responses: Record<string, StubResponse | Error>) {
  const calls: string[] = [];

  const runner = async (tool: "git" | "gh", args: string[], cwd: string) => {
    const key = `${tool} ${args.join(" ")} @ ${cwd}`;
    calls.push(key);

    const response = responses[key];
    if (!response) {
      throw new Error(`Unexpected command: ${key}`);
    }

    if (response instanceof Error) {
      throw response;
    }

    return {
      stdout: response.stdout ?? "",
      stderr: response.stderr ?? ""
    };
  };

  return { calls, runner };
}

describe("cleanupBranch", () => {
  it("removes remote and local branches and prunes origin refs", async () => {
    const { runner } = createRunner({
      "git rev-parse --is-inside-work-tree @ /workspace/repo": { stdout: "true" },
      "git branch --show-current @ /workspace/repo": { stdout: "main" },
      "git ls-remote --heads origin codex/reviewer-flow @ /workspace/repo": {
        stdout: "abc123\trefs/heads/codex/reviewer-flow"
      },
      "git push origin --delete codex/reviewer-flow @ /workspace/repo": { stdout: "" },
      "git fetch origin --prune @ /workspace/repo": { stdout: "" },
      "git branch --list codex/reviewer-flow @ /workspace/repo": { stdout: "  codex/reviewer-flow" },
      "git branch -D codex/reviewer-flow @ /workspace/repo": { stdout: "Deleted branch codex/reviewer-flow" }
    });

    const result = await cleanupBranch({
      repoPath: "/workspace/repo",
      branchName: "codex/reviewer-flow",
      runner
    });

    expect(result.summary).toContain("Deleted remote branch codex/reviewer-flow.");
    expect(result.summary).toContain("Removed local branch codex/reviewer-flow.");
    expect(result.summary).toContain("Pruned origin refs.");
  });

  it("blocks deleting the currently checked out branch", async () => {
    const { runner } = createRunner({
      "git rev-parse --is-inside-work-tree @ /workspace/repo": { stdout: "true" },
      "git branch --show-current @ /workspace/repo": { stdout: "codex/reviewer-flow" }
    });

    await expect(
      cleanupBranch({
        repoPath: "/workspace/repo",
        branchName: "codex/reviewer-flow",
        runner
      })
    ).rejects.toThrow("currently checked out");
  });
});

describe("resolvePullRequestMergeTarget", () => {
  it("reads the open PR target before merge", async () => {
    const { runner } = createRunner({
      "git rev-parse --is-inside-work-tree @ /workspace/repo": { stdout: "true" },
      "gh pr view 42 --json number,state,headRefName,url @ /workspace/repo": {
        stdout: JSON.stringify({
          number: 42,
          state: "OPEN",
          headRefName: "codex/reviewer-flow",
          url: "https://github.com/escapables/kangaroo-court/pull/42"
        })
      }
    });

    await expect(
      resolvePullRequestMergeTarget({
        repoPath: "/workspace/repo",
        prNumber: 42,
        runner
      })
    ).resolves.toEqual({
      prNumber: 42,
      branchName: "codex/reviewer-flow",
      url: "https://github.com/escapables/kangaroo-court/pull/42"
    });
  });

  it("rejects a branch argument that does not match the PR head branch", async () => {
    const { runner } = createRunner({
      "git rev-parse --is-inside-work-tree @ /workspace/repo": { stdout: "true" },
      "gh pr view 42 --json number,state,headRefName,url @ /workspace/repo": {
        stdout: JSON.stringify({
          number: 42,
          state: "OPEN",
          headRefName: "codex/reviewer-flow",
          url: "https://github.com/escapables/kangaroo-court/pull/42"
        })
      }
    });

    await expect(
      resolvePullRequestMergeTarget({
        repoPath: "/workspace/repo",
        prNumber: 42,
        branchName: "codex/other-branch",
        runner
      })
    ).rejects.toThrow("resolves branch 'codex/reviewer-flow', not 'codex/other-branch'");
  });
});

describe("mergePullRequest", () => {
  it("merges the PR after validation", async () => {
    const { calls, runner } = createRunner({
      "git rev-parse --is-inside-work-tree @ /workspace/repo": { stdout: "true" },
      "gh pr merge 42 --merge --delete-branch @ /workspace/repo": { stdout: "" }
    });

    const result = await mergePullRequest({
      repoPath: "/workspace/repo",
      prNumber: 42,
      url: "https://github.com/escapables/kangaroo-court/pull/42",
      runner
    });

    expect(result.summary).toBe("Merged PR #42 (https://github.com/escapables/kangaroo-court/pull/42).");
    expect(result.prNumber).toBe(42);
    expect(result.url).toBe("https://github.com/escapables/kangaroo-court/pull/42");
    expect(calls).toEqual([
      "git rev-parse --is-inside-work-tree @ /workspace/repo",
      "gh pr merge 42 --merge --delete-branch @ /workspace/repo"
    ]);
  });
});