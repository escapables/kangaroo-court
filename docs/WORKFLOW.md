---
summary: "Workflow contract for TODO lifecycle and cross-agent continuity."
read_when:
  - Starting a session.
  - Updating TODO.md or HANDOFF.md.
  - Handling review turn-taking.
---

# Workflow

`HANDOFF.md` is the short continuity snapshot between sessions. The application persists the same concepts in database records, but operators and agents still maintain the doc for recovery and auditability.

## Handoff Contract

- Max **2 TODO items** per coding session before requesting approval
- `HANDOFF.md` under **60 lines**
- Replace stale content; do not append historical logs
- Required sections:
  - `Session`
  - `Completed`
  - `Verification Run`
  - `Open Risks / Blockers`
  - `Next Actions`
  - `Approval Request`

## TODO Lifecycle

- Add new tasks with the next sequential number
- Never renumber existing tasks
- Completed items collapse to a single `// ### DONE N. Title` line
- `TODO.md` may never hold more than two unfinished tasks

## App Mapping

- `PRIMARY_TODO.md` maps to `Milestone`
- `TODO.md` maps to `TodoItem`
- `HANDOFF.md` maps to `ApprovalRequest`, run summaries, and command-generated system messages
- Reviewer repo actions are expressed through slash commands and persisted timeline events, not separate hidden automation state

## Turn-Taking

- Coding agent acts when `Next Actions` direct implementation work
- Reviewer acts when there is an `Approval Request` or when a reviewed branch still needs merge or cleanup work
- If state is ambiguous, clarify before starting new work
