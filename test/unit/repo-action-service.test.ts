import { ApprovalStatus } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";

import { mergeApprovedPullRequest } from "@/lib/reviewer/repo-action-service";

describe("mergeApprovedPullRequest", () => {
  it("persists the resolved target before merge and keeps cleanup retry possible after cleanup fails", async () => {
    const calls: string[] = [];
    const persistApprovalRepoTarget = vi.fn(async (input: {
      approvalRequestId: string;
      repoPrNumber: number;
      repoBranchName: string;
    }) => {
      calls.push(`persist ${input.approvalRequestId} ${input.repoPrNumber} ${input.repoBranchName}`);
    });
    const resolvePullRequestMergeTarget = vi.fn(async () => {
      calls.push("resolve-target");
      return {
        prNumber: 42,
        branchName: "codex/reviewer-flow",
        url: "https://github.com/escapables/kangaroo-court/pull/42"
      };
    });
    const mergePullRequest = vi.fn(async () => {
      calls.push("merge");
      return {
        summary: "Merged PR #42 (https://github.com/escapables/kangaroo-court/pull/42).",
        prNumber: 42,
        url: "https://github.com/escapables/kangaroo-court/pull/42"
      };
    });
    const cleanupBranch = vi.fn(async () => {
      calls.push("cleanup");
      throw new Error("Local branch deletion failed.");
    });

    const result = await mergeApprovedPullRequest(
      {
        approval: {
          id: "approval-1",
          status: ApprovalStatus.approved,
          repoPrNumber: null,
          repoBranchName: null
        },
        repoPath: "/workspace/repo",
        prNumber: 42
      },
      {
        persistApprovalRepoTarget,
        resolvePullRequestMergeTarget,
        mergePullRequest,
        cleanupBranch
      }
    );

    expect(calls).toEqual([
      "resolve-target",
      "persist approval-1 42 codex/reviewer-flow",
      "merge",
      "cleanup"
    ]);
    expect(result.cleanupFailed).toBe(true);
    expect(result.branchName).toBe("codex/reviewer-flow");
    expect(result.summary).toContain("Merged PR #42");
    expect(result.summary).toContain("Cleanup failed for codex/reviewer-flow: Local branch deletion failed.");
    expect(result.summary).toContain("Run /cleanup codex/reviewer-flow to retry.");
  });

  it("rejects a resolved target that conflicts with the recorded handoff branch", async () => {
    const persistApprovalRepoTarget = vi.fn(async () => undefined);
    const mergePullRequest = vi.fn(async () => ({ summary: "Merged PR #42." }));
    const cleanupBranch = vi.fn(async () => ({ summary: "cleanup" }));

    await expect(
      mergeApprovedPullRequest(
        {
          approval: {
            id: "approval-1",
            status: ApprovalStatus.approved,
            repoPrNumber: null,
            repoBranchName: "codex/expected-branch"
          },
          repoPath: "/workspace/repo",
          prNumber: 42
        },
        {
          persistApprovalRepoTarget,
          resolvePullRequestMergeTarget: vi.fn(async () => ({
            prNumber: 42,
            branchName: "codex/other-branch",
            url: "https://github.com/escapables/kangaroo-court/pull/42"
          })),
          mergePullRequest,
          cleanupBranch
        }
      )
    ).rejects.toThrow("Merge is bound to branch 'codex/expected-branch' for the latest approved handoff.");

    expect(persistApprovalRepoTarget).not.toHaveBeenCalled();
    expect(mergePullRequest).not.toHaveBeenCalled();
    expect(cleanupBranch).not.toHaveBeenCalled();
  });
});