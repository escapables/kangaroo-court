import { resolveMergeApprovalBinding } from "@/lib/reviewer/repo-action-approval";
import { cleanupBranch, mergePullRequest, resolvePullRequestMergeTarget } from "@/lib/reviewer/repo-actions";

type ApprovalRepoActionState = {
  id: string;
  status: string;
  repoPrNumber: number | null;
  repoBranchName: string | null;
};

type PersistApprovalRepoTargetInput = {
  approvalRequestId: string;
  repoPrNumber: number;
  repoBranchName: string;
};

type MergeApprovedPullRequestInput = {
  approval: ApprovalRepoActionState | null;
  repoPath: string;
  prNumber: number;
  branchName?: string | null;
};

type MergeApprovedPullRequestDependencies = {
  cleanupBranch?: typeof cleanupBranch;
  mergePullRequest?: typeof mergePullRequest;
  persistApprovalRepoTarget: (input: PersistApprovalRepoTargetInput) => Promise<unknown>;
  resolvePullRequestMergeTarget?: typeof resolvePullRequestMergeTarget;
};

export type MergeApprovedPullRequestResult = {
  summary: string;
  cleanupFailed: boolean;
  cleanupError: string | null;
  prNumber: number;
  branchName: string;
  url: string;
};

function buildCleanupRetrySummary(input: { mergeSummary: string; branchName: string; cleanupError: string }) {
  return `${input.mergeSummary} Cleanup failed for ${input.branchName}: ${input.cleanupError} Run /cleanup ${input.branchName} to retry.`;
}

export async function mergeApprovedPullRequest(
  input: MergeApprovedPullRequestInput,
  dependencies: MergeApprovedPullRequestDependencies
): Promise<MergeApprovedPullRequestResult> {
  const initialMergeInput = resolveMergeApprovalBinding(input.approval, {
    prNumber: input.prNumber,
    branchName: input.branchName
  });

  const resolvedTarget = await (dependencies.resolvePullRequestMergeTarget ?? resolvePullRequestMergeTarget)({
    repoPath: input.repoPath,
    prNumber: initialMergeInput.prNumber,
    branchName: initialMergeInput.branchName
  });

  const boundTarget = resolveMergeApprovalBinding(input.approval, {
    prNumber: resolvedTarget.prNumber,
    branchName: resolvedTarget.branchName
  });
  const branchName = boundTarget.branchName ?? resolvedTarget.branchName;
  const approvalRequestId = input.approval?.id;

  if (!approvalRequestId) {
    throw new Error("Merge requires the latest approval request to be approved first.");
  }

  await dependencies.persistApprovalRepoTarget({
    approvalRequestId,
    repoPrNumber: boundTarget.prNumber,
    repoBranchName: branchName
  });

  const mergeOutcome = await (dependencies.mergePullRequest ?? mergePullRequest)({
    repoPath: input.repoPath,
    prNumber: boundTarget.prNumber,
    url: resolvedTarget.url
  });

  try {
    const cleanupOutcome = await (dependencies.cleanupBranch ?? cleanupBranch)({
      repoPath: input.repoPath,
      branchName
    });

    return {
      summary: `${mergeOutcome.summary} ${cleanupOutcome.summary}`,
      cleanupFailed: false,
      cleanupError: null,
      prNumber: boundTarget.prNumber,
      branchName,
      url: resolvedTarget.url
    };
  } catch (error) {
    const cleanupError = error instanceof Error ? error.message : "Cleanup failed.";

    return {
      summary: buildCleanupRetrySummary({
        mergeSummary: mergeOutcome.summary,
        branchName,
        cleanupError
      }),
      cleanupFailed: true,
      cleanupError,
      prNumber: boundTarget.prNumber,
      branchName,
      url: resolvedTarget.url
    };
  }
}