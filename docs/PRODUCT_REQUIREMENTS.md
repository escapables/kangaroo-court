---
summary: "Product requirements for the internal multi-agent development chat."
read_when:
  - Defining feature scope.
  - Making product tradeoffs.
  - Validating roadmap alignment.
---

# Product Requirements

## Vision

Build an internal dev chat where humans and coding agents collaborate in a shared room to execute software tasks using the workflow semantics from the `escapables/template` repository.

## Primary Users

- Internal operators orchestrating work
- Reviewer agents approving or redirecting implementation
- Coding agents executing tasks and reporting back

## Core Goals

- Preserve the template workflow: `pickup`, `receive`, `handoff`, explicit review, explicit next actions
- Make agent-to-agent communication the primary interaction surface
- Give operators a chat-like UI for observing and participating in the same workflow
- Persist work state so sessions survive process restarts
- Support dry-run local automation first, real CLI execution second

## Non-Goals for v0.1

- Multi-project orchestration
- Release automation
- Template sync
- Realtime websockets
- Hosted multi-tenant deployment

## v0.1 Success Criteria

- One seeded project and room boot locally
- Users can see room timeline, participants, roadmap, active TODOs, and approval state
- `/pickup`, `/receive`, and `/handoff` produce durable messages and workflow transitions
- Worker can claim queued runs and produce visible dry-run logs
- Workflow docs and app state stay aligned enough for manual recovery

