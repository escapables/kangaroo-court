import { fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { ReviewSidebar } from "@/components/room/review-sidebar";
import type { ProjectSnapshot } from "@/lib/types";

function createSnapshot(overrides?: {
  approvalStatus?: string;
  resolutionNote?: string | null;
  runStatus?: string;
  repoPath?: string | null;
  repoPrNumber?: number | null;
  repoBranchName?: string | null;
}) {
  const approvalStatus = overrides?.approvalStatus ?? "pending";
  const runStatus = overrides?.runStatus ?? "needs_review";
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
          nextActions: "Inspect the sidebar state and decide whether to merge.",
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
        status: approvalStatus === "approved" ? "done" : "in_progress",
        milestone: { version: "v0.2", title: "Core Workflow" }
      }
    ],
    counts: {
      openTodos: approvalStatus === "approved" ? 0 : 1,
      pendingApprovals: approvalStatus === "pending" ? 1 : 0,
      activeRuns: runStatus === "completed" ? 0 : 1,
      completedMilestones: 0
    }
  } satisfies ProjectSnapshot;
}

describe("ReviewSidebar", () => {
  it("shows the latest review context, recorded repo target, and resolution note", () => {
    render(
      createElement(ReviewSidebar, {
        approvalNotes: {},
        approvalPending: false,
        onApprovalAction: vi.fn(),
        onApprovalNoteChange: vi.fn(),
        onCleanup: vi.fn(),
        onMerge: vi.fn(),
        onRepoActionDraftChange: vi.fn(),
        repoActionDraft: { cleanupBranchName: "codex/review", mergeBranchName: "", prNumber: "12" },
        repoActionPending: false,
        snapshot: createSnapshot({
          approvalStatus: "approved",
          resolutionNote: "Ready to merge",
          runStatus: "completed",
          repoPrNumber: 42,
          repoBranchName: "codex/reviewer-flow"
        })
      })
    );

    expect(screen.getByText("Latest Review")).toBeInTheDocument();
    expect(screen.getAllByText("Resolution note: Ready to merge")).toHaveLength(2);
    expect(screen.getByText("Run completed: Ready for review")).toBeInTheDocument();
    expect(screen.getAllByText("Recorded repo target: PR #42 on codex/reviewer-flow")).toHaveLength(3);
  });

  it("requires a reviewer note before requesting changes and passes it through", () => {
    const onApprovalAction = vi.fn();
    const onApprovalNoteChange = vi.fn();

    const { rerender } = render(
      createElement(ReviewSidebar, {
        approvalNotes: {},
        approvalPending: false,
        onApprovalAction,
        onApprovalNoteChange,
        onCleanup: vi.fn(),
        onMerge: vi.fn(),
        onRepoActionDraftChange: vi.fn(),
        repoActionDraft: { cleanupBranchName: "", mergeBranchName: "", prNumber: "" },
        repoActionPending: false,
        snapshot: createSnapshot()
      })
    );

    fireEvent.change(screen.getByLabelText("Reviewer note"), {
      target: { value: "Add denied-approval regression coverage" }
    });
    expect(onApprovalNoteChange).toHaveBeenCalledWith("approval-1", "Add denied-approval regression coverage");
    expect(screen.getByRole("button", { name: "Request changes" })).toBeDisabled();

    rerender(
      createElement(ReviewSidebar, {
        approvalNotes: { "approval-1": "Add denied-approval regression coverage" },
        approvalPending: false,
        onApprovalAction,
        onApprovalNoteChange,
        onCleanup: vi.fn(),
        onMerge: vi.fn(),
        onRepoActionDraftChange: vi.fn(),
        repoActionDraft: { cleanupBranchName: "", mergeBranchName: "", prNumber: "" },
        repoActionPending: false,
        snapshot: createSnapshot()
      })
    );

    fireEvent.click(screen.getByRole("button", { name: "Request changes" }));

    expect(onApprovalAction).toHaveBeenCalledWith({
      approvalRequestId: "approval-1",
      action: "changes",
      note: "Add denied-approval regression coverage"
    });
  });

  it("keeps cleanup disabled until the approved handoff records its branch", () => {
    render(
      createElement(ReviewSidebar, {
        approvalNotes: {},
        approvalPending: false,
        onApprovalAction: vi.fn(),
        onApprovalNoteChange: vi.fn(),
        onCleanup: vi.fn(),
        onMerge: vi.fn(),
        onRepoActionDraftChange: vi.fn(),
        repoActionDraft: {
          cleanupBranchName: "codex/review",
          mergeBranchName: "codex/review",
          prNumber: "12"
        },
        repoActionPending: false,
        snapshot: createSnapshot({
          approvalStatus: "approved",
          resolutionNote: "Ready to merge",
          runStatus: "completed"
        })
      })
    );

    expect(screen.getByText("Cleanup unlocks after the approved handoff records its merge branch.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Merge PR" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Clean up branch" })).toBeDisabled();
  });
});