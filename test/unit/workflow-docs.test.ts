import { describe, expect, it } from "vitest";

import { parsePrimaryTodoMilestones, parseTodoItems } from "@/lib/workflow-docs";

describe("workflow-docs", () => {
  it("parses milestone status, result text, and coding tips from PRIMARY_TODO markdown", () => {
    const content = `# Roadmap

## DONE v0.2 Core Workflow

| What | Result | Coding tips |
|------|--------|-------------|
| Approval flow | Reviewer can approve | Reopen TODOs on denial. |
| Visibility | Sidebar stays readable | Prefer derived view models. |

## NOT DONE v0.3 Local Automation

| What | Result | Coding tips |
|------|--------|-------------|
| Live adapters | Worker runs real agents | Hide live-run behind env flags. |
`;

    expect(parsePrimaryTodoMilestones(content)).toEqual([
      {
        version: "v0.2",
        title: "Core Workflow",
        status: "DONE",
        result: "Reviewer can approve Sidebar stays readable",
        codingTips: "Reopen TODOs on denial. Prefer derived view models.",
        sortOrder: 1
      },
      {
        version: "v0.3",
        title: "Local Automation",
        status: "NOT_DONE",
        result: "Worker runs real agents",
        codingTips: "Hide live-run behind env flags.",
        sortOrder: 2
      }
    ]);
  });

  it("parses done items and open items with multiline sections from TODO markdown", () => {
    const content = `# TODO

// ### DONE 1. Approval Flow and Reviewer Responses

### 5. Local Automation
Task: Wire the live adapters.
Scope: Keep dry-run available.
- Capture blocked-run output.
Done when: Operators can run the real local tools.
- Failures include actionable details.
`;

    expect(parseTodoItems(content)).toEqual([
      {
        number: 1,
        title: "Approval Flow and Reviewer Responses",
        status: "done",
        task: "Bind reviewer approvals, changes requests, merge actions, and cleanup recovery to the same room workflow.",
        scope:
          "Persist reviewer decisions and next actions.\nKeep merge and cleanup actions bound to the approved handoff.\nPreserve repo-target state when cleanup must be retried.",
        doneWhen:
          "Reviewer decisions are durable, merge inputs stay bound to the approved handoff, and cleanup retries remain possible after partial success.",
        milestoneVersion: "v0.2"
      },
      {
        number: 5,
        title: "Local Automation",
        status: "open",
        task: "Wire the live adapters.",
        scope: "Keep dry-run available.\nCapture blocked-run output.",
        doneWhen: "Operators can run the real local tools.\nFailures include actionable details.",
        milestoneVersion: null
      }
    ]);
  });
});
