import { describe, expect, it } from "vitest";

import { applyOptimisticApproval, getLinkedApprovalRun, getReviewerRepoActionState } from "@/lib/room/review-state";
import type { ProjectSnapshot } from "@/lib/types";

function createSnapshot(overrides?: {
  approvalStatus?: string;
  nextActions?: string;
  resolutionNote?: string | null;
  repoPath?: string | null;
  runStatus?: string;
  todoStatus?: string;
  repoPrNumber?: number | null;
  repoBranchName?: string | null;
}) {
  const approvalStatus = overrides?.approvalStatus ?? "pending";
  const runStatus = overrides?.runStatus ?? "needs_review";
  const todoStatus = overrides?.todoStatus ?? "in_progress";
  const repoPath = overrides?.repoPath === undefined ? "C:\\repo" : overrides.repoPath;

  return {
    project: {
      id: "project-1",
      slug: "default-project",
      name: "Kangaroo Court",
      description: null
    },
    workspace: repoPath
      ? {
          id: "workspace-1",
          name: "Workspace",
          rootPath: "C:\\repo",
          repoPath,
          codexCliPath: null,
          claudeCliPath: null,
          dryRunMode: true,
          liveRunsEnabled: false
        }
      : null,
    room: {
      id: "room-1",
      slug: "default-room",
      name: "Main Room",
      description: null,
      participants: [],
      messages: [],
      runs: [
        {
          id: "run-1",
          status: runStatus,
          prompt: "Work TODO #1",
          summary: "Ready for review",
          createdAt: "2026-03-06T12:00:00.000Z",
          startedAt: "2026-03-06T12:01:00.000Z",
          endedAt: null,
          participant: { displayName: "Coding Agent", commandName: "coding_agent" },
          todoItem: { number: 1, title: "Approval Flow" },
          artifacts: []
        }
      ],
      approvals: [
        {
          id: "approval-1",
          status: approvalStatus,
          summary: "Review the approval flow",
          nextActions: overrides?.nextActions ?? "Review the latest handoff and decide whether to merge.",
          resolutionNote: overrides?.resolutionNote ?? null,
          repoPrNumber: overrides?.repoPrNumber ?? null,
          repoBranchName: overrides?.repoBranchName ?? null,
          createdAt: "2026-03-06T12:00:00.000Z",
          todoItem: { number: 1, title: "Approval Flow" },
          run: { id: "run-1", status: runStatus },
          reviewerParticipant: { displayName: "Reviewer" }
        }
      ]
    },
    milestones: [],
    todoItems: [
      {
        id: "todo-1",
        number: 1,
        title: "Approval Flow",
        task: "Finish approval flow",
        scope: "Sidebar",
        doneWhen: "Approved",
        status: todoStatus,
        milestone: { version: "v0.2", title: "Core Workflow" }
      }
    ],
    counts: {
      openTodos: todoStatus === "done" ? 0 : 1,
      pendingApprovals: approvalStatus === "pending" ? 1 : 0,
      activeRuns: ["queued", "running", "needs_review"].includes(runStatus) ? 1 : 0,
      completedMilestones: 0
    }
  } satisfies ProjectSnapshot;
}

describe("review-state", () => {
  it("optimistically resolves approvals and completes the linked work when approved", () => {
    const snapshot = createSnapshot();

    const nextSnapshot = applyOptimisticApproval(snapshot, {
      approvalRequestId: "approval-1",
      action: "approve",
      note: "Ready to merge"
    });

    expect(nextSnapshot.room?.approvals[0]).toMatchObject({
      status: "approved",
      resolutionNote: "Ready to merge"
    });
    expect(getLinkedApprovalRun(nextSnapshot, nextSnapshot.room?.approvals[0] ?? null)).toMatchObject({
      status: "completed"
    });
    expect(nextSnapshot.todoItems[0]?.status).toBe("done");
    expect(nextSnapshot.counts).toMatchObject({
      openTodos: 0,
      pendingApprovals: 0,
      activeRuns: 0
    });
  });

  it("reopens the todo and stores concrete next actions when changes are requested", () => {
    const snapshot = createSnapshot({
      nextActions: "Review the latest handoff and decide whether to merge.",
      todoStatus: "done",
      runStatus: "completed"
    });

    const nextSnapshot = applyOptimisticApproval(snapshot, {
      approvalRequestId: "approval-1",
      action: "changes",
      note: "Add reopen coverage for the denied approval path"
    });

    expect(nextSnapshot.room?.approvals[0]).toMatchObject({
      status: "changes_requested",
      nextActions: "Add reopen coverage for the denied approval path",
      resolutionNote: "Add reopen coverage for the denied approval path"
    });
    expect(nextSnapshot.room?.runs[0]?.status).toBe("blocked");
    expect(nextSnapshot.todoItems[0]?.status).toBe("open");
    expect(nextSnapshot.counts).toMatchObject({
      openTodos: 1,
      pendingApprovals: 0,
      activeRuns: 0
    });
  });

  it("keeps cleanup locked until the approved handoff records its branch", () => {
    const approvedState = getReviewerRepoActionState(
      createSnapshot({
        approvalStatus: "approved",
        resolutionNote: "Ready to merge",
        runStatus: "completed",
        todoStatus: "done"
      })
    );

    expect(approvedState.canMerge).toBe(true);
    expect(approvedState.canCleanup).toBe(false);
    expect(approvedState.reason).toBe("Cleanup unlocks after the approved handoff records its merge branch.");
  });

  it("gates reviewer repo actions on configured workspace and recorded repo target", () => {
    const pendingState = getReviewerRepoActionState(createSnapshot());
    expect(pendingState).toMatchObject({
      canMerge: false,
      canCleanup: false,
      reason: "Reviewer repo actions unlock after the latest approval is approved."
    });

    const missingWorkspaceState = getReviewerRepoActionState(createSnapshot({ repoPath: null }));
    expect(missingWorkspaceState.reason).toBe("Workspace repository path is not configured.");

    const boundState = getReviewerRepoActionState(
      createSnapshot({
        approvalStatus: "approved",
        resolutionNote: "Ready to merge",
        runStatus: "completed",
        todoStatus: "done",
        repoPrNumber: 42,
        repoBranchName: "codex/reviewer-flow"
      })
    );

    expect(boundState.canMerge).toBe(true);
    expect(boundState.canCleanup).toBe(true);
    expect(boundState.reason).toBeNull();
    expect(boundState.recordedPrNumber).toBe(42);
    expect(boundState.recordedBranchName).toBe("codex/reviewer-flow");
  });
});