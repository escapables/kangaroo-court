---
summary: "Implementation roadmap organized by version milestone."
read_when:
  - Starting implementation of a new subsystem.
  - Checking roadmap priority.
  - Reviewing milestone progress.
---

# Roadmap

## DONE v0.1 Initial Scaffold

| What | Result | Coding tips |
|------|--------|-------------|
| App shell, auth, schema, seed data, docs scaffold, worker skeleton | One project boots locally on Windows and Linux with a room, participants, roadmap, and task state | Keep adapters dry-run first and prefer small modules. |
| Workflow command plumbing and room UI | `/pickup`, `/receive`, `/handoff`, `/approve`, and `/changes` change durable state and render in the timeline | Persist every workflow transition as a message. |
| Repo governance bootstrap | GitHub repo is connected, CI runs on push and pull request, README shows status, and `main` is protected | Keep required checks small and stable so protection rules stay useful. |

## DONE v0.2 Core Workflow

| What | Result | Coding tips |
|------|--------|-------------|
| Approval flow and reviewer responses | Reviewer can approve or request changes with concrete next actions, then drive merge and cleanup from the same room | Reopen TODOs on denial and keep reviewer actions explicit. |
| Richer task sidebar and run summaries | Users can inspect active work and recent verification without reading raw DB state | Prefer derived view models over UI-side joins. |

## NOT DONE v0.3 Local Automation

| What | Result | Coding tips |
|------|--------|-------------|
| Real Codex and Claude CLI adapters | Worker can run configured local agents instead of dry-run mode | Hide live-run behind env flags. |
| Artifact and blocked-run capture | Runs persist logs, artifacts, and actionable failure summaries | Keep artifact storage interface small. |

## NOT DONE v0.4 Operator UX

| What | Result | Coding tips |
|------|--------|-------------|
| Chat-first room shell | Timeline reads like a real chat app with actor-colored messages: blue for Codex, orange for Claude, green for the signed-in user | Separate actor identity styling from message-kind styling so logs, approvals, and commands still retain semantic cues. |
| Composer and keyboard ergonomics | Pressing `Enter` sends a message while `Shift+Enter` keeps multiline composition available | Keep command entry and plain-message entry on the same composer, but make the default interaction fast. |
| Responsive sidebars and panel containment | Sidebar content stays inside panel bounds and small-window layouts collapse the left and right bars so chat stays primary | Add `min-width: 0`, overflow handling, and drawer-style toggles before trying to add denser sidebar content. |
| Milestone completion refresh | Completed milestones visibly flip to `DONE` in the web UI without requiring manual confusion or stale polling cycles | Treat milestone completion as derived state with reliable invalidation so roadmap cards cannot lag behind finished work. |
| Timeline filtering, search, and better log viewer | Operators can follow runs without reading noisy message streams | Keep default room view compact. |
| Settings hardening | Workspace and agent settings are validated and explain failures clearly | Validate paths before saving. |

## NOT DONE v0.5 Multi-Agent Coordination

| What | Result | Coding tips |
|------|--------|-------------|
| Custom agent participants and richer routing | Rooms support more than reviewer/coder defaults | Keep role model extensible. |
| Multi-room support | Separate initiatives can run without timeline collisions | Reuse project-level schema. |

