---
summary: "System architecture for the scaffolded multi-agent chat application."
read_when:
  - Implementing backend workflow logic.
  - Changing schema or command behavior.
  - Extending worker execution.
---

# Architecture

## System Summary

Kangaroo Court is a local-first internal tool with two cooperating runtimes:

1. a Next.js web application for UI, commands, and review actions
2. a Node worker that polls queued runs and executes dry-run or live agent adapters

The template repository remains the behavioral source for workflow semantics, but database records are the operational source of truth.

## Platform Constraint

- The application must be implemented for universal local use across Windows, Linux, and similar developer environments, not optimized only for one host OS
- Prefer Node and web-platform APIs, normalized filesystem paths, and shell-agnostic scripts so core behavior does not depend on PowerShell, bash, or platform-specific wrappers
- If an OS-specific workaround is needed, keep it at the operator setup edge and do not bake it into product logic or workflow semantics

## Major Components

### Web App

- App Router pages for login, room, and settings
- Route handlers for timeline messages, slash commands, approvals, and project snapshot polling
- Server-side session checks via Auth.js
- Reviewer-triggered repository actions flow through the same slash-command endpoint as the rest of the work-order lifecycle
- Derived room-state helpers summarize task focus, latest execution context, and approval state before the UI renders sidebar cards

### Data Layer

- Prisma schema for the domain model and generated client types
- SQLite database accessed through Prisma's `libsql` adapter at runtime
- `npm run db:migrate` generates SQL with `prisma migrate diff` and applies it through `@libsql/client`
- `npm run db:seed` resolves workspace paths portably from the current checkout when env values are blank, and normalizes relative and `~/...` paths before storing them
- One `Project` owning one `Workspace`, one default `Room`, and all workflow entities
- `projectId` present on each major workflow record to avoid future schema breakage

### Repository Action Layer

- Reviewer commands call local `gh` and `git` processes against the configured workspace repo path
- `/merge <pr> [branch]` resolves the PR target, records the approved handoff binding, merges the PR, and surfaces cleanup retry guidance if local cleanup fails
- `/cleanup <branch>` removes an already-merged branch from the remote and local workspace when possible
- Optional `GH_CLI_PATH` and `GIT_CLI_PATH` environment variables override CLI discovery when PATH is unreliable

### Worker

- Polls queued `Run` rows
- Claims work with optimistic status transitions
- Chooses an adapter per participant role and runtime config
- Emits `log` and `system` messages into the same timeline the UI reads

### Docs Layer

- `docs/PRIMARY_TODO.md` mirrors milestone state
- `docs/TODO.md` mirrors the active queue with a max of two unfinished items
- `docs/HANDOFF.md` mirrors the most recent review context and next actions
- Docs are not authoritative for runtime transitions, but they remain required operator context

## Data Model Summary

- `User` - human operator or known identity
- `Project` - top-level container
- `Workspace` - local repo path and execution settings
- `Room` - one conversation and task context
- `Participant` - human or agent member of a room
- `Milestone` - roadmap item mirroring `PRIMARY_TODO.md`
- `TodoItem` - active task mirroring `TODO.md`
- `Run` - one agent execution lifecycle
- `Message` - timeline event with `kind`
- `ApprovalRequest` - pending reviewer decision on a run or handoff
- `Artifact` - captured output path or external reference from a run

## Command Flow

### `/pickup`

- Reads latest milestone, active TODOs, most recent approval, and recent run results
- Writes a `command` message and a `system` summary message
- Does not enqueue a worker run

### `/receive <role> [todoNumber]`

- Validates the participant role
- Marks the selected TODO as `in_progress` when present
- Creates a queued `Run`
- Writes acknowledgement messages to the room timeline

### `/handoff`

- Finds the latest relevant run
- Records a summary message for review
- Creates a pending `ApprovalRequest`
- Moves the run to `needs_review` when appropriate

### Reviewer Actions

- Approve: mark approval approved, close relevant TODO as done, write timeline event
- Changes requested: mark approval denied, reopen TODO, write next actions to the timeline
- Merge: after approval, merge a pull request with `gh` and clean up the associated branch
- Cleanup: prune refs and remove an already-merged branch from the local repo and remote when possible

## Worker Lifecycle

1. Poll queued runs on an interval
2. Claim one run by transitioning `queued -> running`
3. Emit a start log message
4. Execute adapter
5. Emit logs and artifacts
6. Mark run `completed` or `failed`
7. Leave review initiation to `/handoff`

## Failure Handling

- Missing CLI path or disabled live mode falls back to dry-run simulation
- Invalid slash commands return structured validation errors
- Missing TODO or participant reference returns a user-visible command error message
- Reviewer repo action failures write `system` messages and keep the room timeline auditable
- Worker execution failures write `log` messages and mark the run `failed`
- Shell-specific launcher quirks stay outside the app runtime; operators can use their shell's normal `npm` wrapper while the application logic stays Node-based

## Deferred Work

- Websocket or SSE timeline streaming
- Multi-room and multi-project routing
- Stronger approval policies
- Artifact uploads
- Release and sync commands from the original template

