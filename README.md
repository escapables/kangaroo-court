# Kangaroo Court

[![CI](https://github.com/escapables/kangaroo-court/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/escapables/kangaroo-court/actions/workflows/ci.yml)

Kangaroo Court is an internal development coordination room that turns the workflow from [escapables/template](https://github.com/escapables/template) into a database-backed application. It is built to manage work orders, approvals, handoffs, and reviewer-controlled repository actions in one place instead of spreading that state across chats, scratch notes, and ad hoc markdown updates.

Runtime state lives in the application database and worker queue. The template-style markdown docs remain in this repository as governance, onboarding, and fallback operator tooling.

## Purpose

This repository exists to support an internal work-order system for software development.

- Work starts as roadmap intent in `PRIMARY_TODO`
- The next two active work orders live in `TODO`
- Execution updates, verification, and review context are recorded in the room timeline
- The latest review-ready state is summarized in `HANDOFF`
- Reviewers can close the loop by approving work, merging pull requests, and cleaning up branches from the same room workflow

The UI is a chat-like room because communication is the primary interface, but the product is not just chat. The core job of the system is to move a work order from pickup to execution to review to resolution with durable state at each step.

## Prerequisites

- Node.js 22 LTS or newer
- npm
- Git for Windows
- GitHub CLI for reviewer merge and branch-cleanup commands

Restart the terminal or Codex app after installing Node/Git so `node`, `npm`, `git`, and `gh` are on `PATH`.

## Local Setup

1. Install dependencies:

```powershell
npm install
```

If PowerShell blocks `npm.ps1`, use `npm.cmd install` instead.

2. Copy the environment template:

```powershell
Copy-Item .env.example .env
```

3. Update `.env` for your workspace paths and auth settings.

4. Create the local SQLite schema and seed the default project:

```powershell
npm run db:migrate
npm run db:seed
```

5. Start the app and worker in separate terminals:

```powershell
npm run dev
npm run worker
```

6. Open [http://localhost:3000](http://localhost:3000).

## Commands

- `npm run dev` - Next.js app
- `npm run worker` - queued run processor
- `npm run db:migrate` - apply the Prisma schema to the local SQLite database
- `npm run db:seed` - seed default project, room, participants, roadmap, and TODOs
- `npm run docs:list` - list docs and `read_when` hints
- `npm run docs:validate` - validate workflow docs and docs index
- `npm run check` - docs, lint, typecheck, and unit tests

## Work-Order System

- `docs/PRIMARY_TODO.md` mirrors milestone-level roadmap state stored in the database.
- `docs/TODO.md` mirrors the active work-order queue with a hard maximum of two unfinished items.
- `docs/HANDOFF.md` mirrors the latest review context, verification summary, and next actions.
- `/pickup`, `/receive`, `/handoff`, `/approve`, `/changes`, `/merge`, and `/cleanup` are implemented as app commands and persisted timeline events.
- The database is the operational source of truth; the docs are the human-readable governance layer.
- Reviewer repository actions run against the configured workspace repo path and use `gh` plus `git` from the local runtime, with optional `GH_CLI_PATH` and `GIT_CLI_PATH` overrides.

## Current Scope

This scaffold targets:

- one project and one default room
- a flexible participant model with seeded room roles and explicit review ownership
- dry-run local automation through a worker process
- explicit approval requests, reviewer responses, and reviewer-controlled repo cleanup commands
