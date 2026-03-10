import { describe, expect, it } from "vitest";

import { getRoomVisibilityState } from "@/lib/room/visibility-state";
import type { ProjectSnapshot } from "@/lib/types";

function createSnapshot(overrides?: {
  runs?: NonNullable<ProjectSnapshot["room"]>["runs"];
  approvals?: NonNullable<ProjectSnapshot["room"]>["approvals"];
  todoItems?: ProjectSnapshot["todoItems"];
}) {
  return {
    project: {
      id: "project-1",
      slug: "default-project",
      name: "Kangaroo Court",
      description: null
    },
    workspace: {
      id: "workspace-1",
      name: "Workspace",
      rootPath: "C:\\repo",
      repoPath: "C:\\repo",
      codexCliPath: null,
      claudeCliPath: null,
      dryRunMode: true,
      liveRunsEnabled: false
    },
    room: {
      id: "room-1",
      slug: "default-room",
      name: "Main Room",
      description: null,
      participants: [],
      messages: [],
      runs:
        overrides?.runs ??
        [
          {
            id: "run-2",
            status: "completed",
            prompt: "Work TODO #2",
            summary: "Queue snapshot refreshed",
            createdAt: "2026-03-10T08:00:00.000Z",
            startedAt: "2026-03-10T08:01:00.000Z",
            endedAt: "2026-03-10T08:03:00.000Z",
            participant: { displayName: "Coding Agent", commandName: "coding_agent" },
            todoItem: { number: 2, title: "Task Visibility" },
            artifacts: [{ id: "artifact-1", label: "queue-summary", kind: "text", value: "summary" }]
          },
          {
            id: "run-1",
            status: "needs_review",
            prompt: "Work TODO #1",
            summary: "Approval follow-up ready",
            createdAt: "2026-03-09T08:00:00.000Z",
            startedAt: "2026-03-09T08:01:00.000Z",
            endedAt: null,
            participant: { displayName: "Coding Agent", commandName: "coding_agent" },
            todoItem: { number: 1, title: "Approval Flow" },
            artifacts: []
          }
        ],
      approvals:
        overrides?.approvals ??
        [
          {
            id: "approval-2",
            status: "pending",
            summary: "Review task visibility",
            nextActions: "Confirm the latest run summary card and queue state.",
            resolutionNote: null,
            repoPrNumber: null,
            repoBranchName: null,
            createdAt: "2026-03-10T08:04:00.000Z",
            todoItem: { number: 2, title: "Task Visibility" },
            run: { id: "run-2", status: "completed" },
            reviewerParticipant: { displayName: "Reviewer" }
          }
        ]
    },
    milestones: [],
    todoItems:
      overrides?.todoItems ??
      [
        {
          id: "todo-1",
          number: 1,
          title: "Approval Flow",
          task: "Close reviewer follow-up",
          scope: "Reviewer actions",
          doneWhen: "Approved",
          status: "done",
          milestone: { version: "v0.2", title: "Core Workflow" }
        },
        {
          id: "todo-2",
          number: 2,
          title: "Task Visibility",
          task: "Show derived room state at a glance",
          scope: "Room shell",
          doneWhen: "The latest run, approval, and task states are obvious",
          status: "in_progress",
          milestone: { version: "v0.2", title: "Core Workflow" }
        },
        {
          id: "todo-3",
          number: 3,
          title: "Operator polish",
          task: "Keep the queue obvious",
          scope: "Sidebar",
          doneWhen: "Open work is visible",
          status: "open",
          milestone: { version: "v0.2", title: "Core Workflow" }
        }
      ],
    counts: {
      openTodos: 2,
      pendingApprovals: 1,
      activeRuns: 1,
      completedMilestones: 0
    }
  } satisfies ProjectSnapshot;
}

describe("visibility-state", () => {
  it("prioritizes the in-progress task and attaches its latest run and approval", () => {
    const state = getRoomVisibilityState(createSnapshot());

    expect(state.focusTask).toMatchObject({
      number: 2,
      title: "Task Visibility",
      status: "in_progress"
    });
    expect(state.focusTask?.latestRun).toMatchObject({
      id: "run-2",
      status: "completed"
    });
    expect(state.focusTask?.latestApproval).toMatchObject({
      id: "approval-2",
      status: "pending"
    });
    expect(state.taskCards.map((task) => task.number)).toEqual([2, 3]);
  });

  it("falls back to the latest run todo when no active task remains", () => {
    const state = getRoomVisibilityState(
      createSnapshot({
        todoItems: [
          {
            id: "todo-2",
            number: 2,
            title: "Task Visibility",
            task: "Show derived room state at a glance",
            scope: "Room shell",
            doneWhen: "The latest run, approval, and task states are obvious",
            status: "done",
            milestone: { version: "v0.2", title: "Core Workflow" }
          }
        ]
      })
    );

    expect(state.taskCards).toHaveLength(0);
    expect(state.focusTask).toMatchObject({
      number: 2,
      status: "done"
    });
  });

  it("exposes the latest execution summary and artifact labels", () => {
    const state = getRoomVisibilityState(createSnapshot());

    expect(state.latestExecution).toMatchObject({
      id: "run-2",
      status: "completed",
      participantName: "Coding Agent",
      todoLabel: "TODO #2 Task Visibility",
      artifactLabels: ["queue-summary"]
    });
  });
});