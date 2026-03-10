import type { ProjectSnapshot, SnapshotApproval, SnapshotRun } from "@/lib/types";

type ApprovalAction = "approve" | "changes";

type ReviewerRepoActionState = {
  canMerge: boolean;
  canCleanup: boolean;
  reason: string | null;
  latestApproval: SnapshotApproval | null;
  linkedRun: SnapshotRun | null;
  recordedPrNumber: number | null;
  recordedBranchName: string | null;
};

function isActiveRun(status: string) {
  return status === "queued" || status === "running" || status === "needs_review";
}

export function getLatestApproval(snapshot: ProjectSnapshot) {
  return snapshot.room?.approvals[0] ?? null;
}

export function getLinkedApprovalRun(snapshot: ProjectSnapshot, approval: SnapshotApproval | null) {
  if (!approval?.run?.id) {
    return null;
  }

  return snapshot.room?.runs.find((run) => run.id === approval.run?.id) ?? null;
}

export function getReviewerRepoActionState(snapshot: ProjectSnapshot): ReviewerRepoActionState {
  const latestApproval = getLatestApproval(snapshot);
  const linkedRun = getLinkedApprovalRun(snapshot, latestApproval);
  const recordedPrNumber = latestApproval?.repoPrNumber ?? null;
  const recordedBranchName = latestApproval?.repoBranchName ?? null;

  if (!snapshot.workspace?.repoPath) {
    return {
      canMerge: false,
      canCleanup: false,
      reason: "Workspace repository path is not configured.",
      latestApproval,
      linkedRun,
      recordedPrNumber,
      recordedBranchName
    };
  }

  if (!latestApproval) {
    return {
      canMerge: false,
      canCleanup: false,
      reason: "No approval request exists yet.",
      latestApproval,
      linkedRun,
      recordedPrNumber,
      recordedBranchName
    };
  }

  if (latestApproval.status !== "approved") {
    return {
      canMerge: false,
      canCleanup: false,
      reason: "Reviewer repo actions unlock after the latest approval is approved.",
      latestApproval,
      linkedRun,
      recordedPrNumber,
      recordedBranchName
    };
  }

  return {
    canMerge: true,
    canCleanup: Boolean(recordedBranchName),
    reason: recordedBranchName ? null : "Cleanup unlocks after the approved handoff records its merge branch.",
    latestApproval,
    linkedRun,
    recordedPrNumber,
    recordedBranchName
  };
}

export function applyOptimisticApproval(
  snapshot: ProjectSnapshot,
  input: {
    approvalRequestId: string;
    action: ApprovalAction;
    note: string;
  },
  resolvedAt = new Date().toISOString()
): ProjectSnapshot {
  const room = snapshot.room;
  if (!room) {
    return snapshot;
  }

  const nextApprovalStatus = input.action === "approve" ? "approved" : "changes_requested";
  const nextRunStatus = input.action === "approve" ? "completed" : "blocked";
  const nextTodoStatus = input.action === "approve" ? "done" : "open";

  const approvals = room.approvals.map((approval) => {
    if (approval.id !== input.approvalRequestId) {
      return approval;
    }

    return {
      ...approval,
      status: nextApprovalStatus,
      resolutionNote: input.note || null,
      nextActions: input.action === "changes" && input.note ? input.note : approval.nextActions,
      resolvedAt
    };
  });

  const targetApproval = approvals.find((approval) => approval.id === input.approvalRequestId) ?? null;

  const runs = room.runs.map((run) => {
    if (targetApproval?.run?.id !== run.id) {
      return run;
    }

    return {
      ...run,
      status: nextRunStatus
    };
  });

  const todoItems = snapshot.todoItems.map((todo) => {
    if (targetApproval?.todoItem?.number !== todo.number) {
      return todo;
    }

    return {
      ...todo,
      status: nextTodoStatus
    };
  });

  return {
    ...snapshot,
    room: {
      ...room,
      approvals,
      runs
    },
    todoItems,
    counts: {
      ...snapshot.counts,
      openTodos: todoItems.filter((todo) => todo.status !== "done").length,
      pendingApprovals: approvals.filter((approval) => approval.status === "pending").length,
      activeRuns: runs.filter((run) => isActiveRun(run.status)).length
    }
  };
}