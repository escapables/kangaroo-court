import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { TaskVisibility } from "@/components/room/task-visibility";
import type { ProjectSnapshot } from "@/lib/types";

function createSnapshot() {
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
      runs: [
        {
          id: "run-1",
          status: "needs_review",
          prompt: "Work TODO #3",
          summary: "Visibility cards are ready for review",
          createdAt: "2026-03-10T08:00:00.000Z",
          startedAt: "2026-03-10T08:01:00.000Z",
          endedAt: "2026-03-10T08:02:00.000Z",
          participant: { displayName: "Coding Agent", commandName: "coding_agent" },
          todoItem: { number: 3, title: "Task Visibility" },
          artifacts: [{ id: "artifact-1", label: "visibility-summary", kind: "text", value: "summary" }]
        }
      ],
      approvals: [
        {
          id: "approval-1",
          status: "pending",
          summary: "Review task visibility",
          nextActions: "Check the focus card and latest execution context.",
          resolutionNote: null,
          repoPrNumber: null,
          repoBranchName: null,
          createdAt: "2026-03-10T08:03:00.000Z",
          todoItem: { number: 3, title: "Task Visibility" },
          run: { id: "run-1", status: "needs_review" },
          reviewerParticipant: { displayName: "Reviewer" }
        }
      ]
    },
    milestones: [],
    todoItems: [
      {
        id: "todo-3",
        number: 3,
        title: "Task Visibility",
        task: "Show derived room state at a glance",
        scope: "Room shell",
        doneWhen: "Latest run, approval, and task states are obvious",
        status: "in_progress",
        milestone: { version: "v0.2", title: "Core Workflow" }
      },
      {
        id: "todo-4",
        number: 4,
        title: "Sidebar polish",
        task: "Keep active work readable",
        scope: "Sidebar",
        doneWhen: "Queue is easy to scan",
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

describe("TaskVisibility", () => {
  it("renders focus, task queue, and latest execution context", () => {
    render(createElement(TaskVisibility, { snapshot: createSnapshot() }));

    expect(screen.getByText("Current Focus")).toBeInTheDocument();
    expect(screen.getAllByText("#3 Task Visibility")).toHaveLength(2);
    expect(screen.getByText("Latest approval: pending - Review task visibility")).toBeInTheDocument();
    expect(screen.getByText("Task Queue")).toBeInTheDocument();
    expect(screen.getByText("#4 Sidebar polish")).toBeInTheDocument();
    expect(screen.getByText("Latest Execution")).toBeInTheDocument();
    expect(screen.getByText("Artifacts: visibility-summary")).toBeInTheDocument();
  });
});