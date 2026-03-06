# Kangaroo Court

[![CI](https://github.com/escapables/kangaroo-court/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/escapables/kangaroo-court/actions/workflows/ci.yml)

Kangaroo Court is an internal multi-agent development chat that turns the workflow from [escapables/template](https://github.com/escapables/template) into a database-backed application. The app keeps the template's operating model intact: reviewer/coder handoff, active TODO limits, milestone roadmap, explicit approval requests, and structured session continuity.

Runtime state lives in the application database and worker queue. The template-style markdown docs remain in this repository as governance, onboarding, and fallback operator tooling.

## Prerequisites

- Node.js 22 LTS or newer
- npm
- Git for Windows

Restart the terminal or Codex app after installing Node/Git so `node`, `npm`, and `git` are on `PATH`.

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

## Workflow Mapping

- `docs/PRIMARY_TODO.md` mirrors roadmap milestones stored in the database.
- `docs/TODO.md` mirrors the active task queue with a hard maximum of two unfinished items.
- `docs/HANDOFF.md` mirrors the latest approval context and next actions.
- `/pickup`, `/receive`, `/handoff`, `/approve`, and `/changes` are implemented as app commands and persisted timeline events.

## Current Scope

This scaffold targets:

- one project and one default room
- a flexible participant model with seeded `human`, `reviewer_agent`, and `coding_agent`
- dry-run local automation through a worker process
- explicit approval requests and reviewer responses
