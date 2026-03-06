---
summary: "Active task execution checklist."
read_when:
  - Starting a session.
  - Looking for what to work on next.
---

# TODO

### 1. Reviewer Flow Polish
Task: Tighten the reviewer experience so approvals, merge steps, and change requests expose clear next actions in both the UI and the timeline.
Scope:
- Surface pending approval context and resolution notes more clearly in the room sidebar
- Tie reviewer repo actions more tightly to approval state in the UI
- Add targeted tests around approval reopen and resolution behavior
Done when:
- A reviewer can inspect the latest handoff, approve or request changes, and see the resulting task state immediately
- Approval-focused UI state is covered by tests instead of manual inspection only

// ### DONE 2. Cross-Platform Readiness
// ### DONE 4. Login Provider Gating

### 3. Task and Run Visibility
Task: Improve the room shell so active TODOs, latest run summaries, logs, and artifacts are readable at a glance.
Scope:
- Refine the task sidebar and run summary cards
- Expose log and artifact context without forcing users into raw timeline scrolling
- Reduce the gap between persisted workflow state and the operator-facing UI
Done when:
- The latest run, approval, and task states are obvious from the main room view
- Operators can understand recent execution outcomes without querying the database manually
