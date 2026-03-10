import { ApprovalStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { resolveCleanupApprovalBinding, resolveMergeApprovalBinding } from "@/lib/reviewer/repo-action-approval";

describe("repo-action approval guards", () => {
  it("blocks cleanup before the latest approval is approved", () => {
    expect(() =>
      resolveCleanupApprovalBinding(
        {
          status: ApprovalStatus.pending,
          repoPrNumber: null,
          repoBranchName: null
        },
        { branchName: "codex/reviewer-flow" }
      )
    ).toThrow("Cleanup requires the latest approval request to be approved first.");
  });

  it("blocks merge attempts that do not match the recorded PR", () => {
    expect(() =>
      resolveMergeApprovalBinding(
        {
          status: ApprovalStatus.approved,
          repoPrNumber: 42,
          repoBranchName: null
        },
        { prNumber: 7, branchName: "codex/reviewer-flow" }
      )
    ).toThrow("Merge is bound to PR #42 for the latest approved handoff.");
  });

  it("blocks cleanup attempts that do not match the recorded branch", () => {
    expect(() =>
      resolveCleanupApprovalBinding(
        {
          status: ApprovalStatus.approved,
          repoPrNumber: 42,
          repoBranchName: "codex/reviewer-flow"
        },
        { branchName: "codex/other-branch" }
      )
    ).toThrow("Cleanup is bound to branch 'codex/reviewer-flow' for the latest approved handoff.");
  });

  it("reuses the recorded branch binding for merge retries", () => {
    expect(
      resolveMergeApprovalBinding(
        {
          status: ApprovalStatus.approved,
          repoPrNumber: 42,
          repoBranchName: "codex/reviewer-flow"
        },
        { prNumber: 42 }
      )
    ).toEqual({
      prNumber: 42,
      branchName: "codex/reviewer-flow"
    });
  });
});