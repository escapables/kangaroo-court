import { ApprovalStatus } from "@prisma/client";

type ApprovalRepoActionState = {
  status: ApprovalStatus | string;
  repoPrNumber: number | null;
  repoBranchName: string | null;
};

function trimBranchName(value: string | null | undefined) {
  const branchName = value?.trim();
  return branchName ? branchName : null;
}

export function resolveMergeApprovalBinding(
  approval: ApprovalRepoActionState | null,
  input: { prNumber: number; branchName?: string | null }
) {
  if (!approval || approval.status !== ApprovalStatus.approved) {
    throw new Error("Merge requires the latest approval request to be approved first.");
  }

  if (approval.repoPrNumber !== null && approval.repoPrNumber !== input.prNumber) {
    throw new Error(`Merge is bound to PR #${approval.repoPrNumber} for the latest approved handoff.`);
  }

  const branchName = trimBranchName(input.branchName);
  if (approval.repoBranchName && branchName && approval.repoBranchName !== branchName) {
    throw new Error(`Merge is bound to branch '${approval.repoBranchName}' for the latest approved handoff.`);
  }

  return {
    prNumber: approval.repoPrNumber ?? input.prNumber,
    branchName: approval.repoBranchName ?? branchName ?? undefined
  };
}

export function resolveCleanupApprovalBinding(
  approval: ApprovalRepoActionState | null,
  input: { branchName: string }
) {
  if (!approval || approval.status !== ApprovalStatus.approved) {
    throw new Error("Cleanup requires the latest approval request to be approved first.");
  }

  if (!approval.repoBranchName) {
    throw new Error("Cleanup requires the approved handoff to record its merge branch first.");
  }

  const branchName = trimBranchName(input.branchName);
  if (!branchName) {
    throw new Error("Usage: /cleanup <branch-name>.");
  }

  if (branchName !== approval.repoBranchName) {
    throw new Error(`Cleanup is bound to branch '${approval.repoBranchName}' for the latest approved handoff.`);
  }

  return {
    branchName: approval.repoBranchName
  };
}