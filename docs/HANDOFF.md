---
summary: "Current session handoff and approval context."
read_when:
  - Starting a new session.
  - Reviewing what was completed last.
  - Deciding the next implementation move.
---

# Handoff

## Session

- Date: 2026-03-06
- Branch: not available (`.git` is not initialized in this workspace)
- Focus: complete the initial scaffold and verify the end-to-end local workflow

## Completed

- Scaffolded the Next.js app, Prisma schema, Auth.js setup, worker, scripts, tests, and template-derived docs
- Wired Prisma 7 runtime to the `@prisma/adapter-libsql` adapter
- Replaced the broken Prisma migrate bootstrap with a working `db:migrate` script that diffs the Prisma schema and applies SQL through `@libsql/client`
- Verified the command flow for `/pickup`, `/receive`, and `/handoff`
- Verified the dry-run worker path writes logs and artifacts to the database
- Verified the dev server serves `/login` successfully against the seeded database
- Reset the local SQLite file and reran migrate plus seed so the workspace is back to a clean baseline

## Verification Run

- `npm run docs:validate` - pass
- `npm run lint` - pass
- `npm run typecheck` - pass
- `npm run test` - pass
- `npm run db:migrate` - pass
- `npm run db:seed` - pass
- `npm run build` - pass
- Dev smoke check on `http://127.0.0.1:3001/login` - HTTP 200
- Direct command-service smoke check - `/pickup`, `/receive coding_agent 1`, `/handoff ...` persisted expected run and approval state
- Worker smoke check - processed a queued run to `completed`, wrote dry-run logs, and created one artifact
- Final reset - deleted `prisma/dev.db`, reran migrate and seed, and verified clean seeded counts

## Open Risks / Blockers

- Playwright end-to-end coverage has not been run yet
- Real Codex and Claude CLI adapters are still roadmap work; only dry-run execution is implemented
- This workspace is not a git repository yet, so branch-based workflow instructions are partially inert

## Current Local State

- Database summary after reset: `1` project, `1` room, `3` participants, `2` open TODOs, `5` milestones, `1` seed system message
- `Run` and `ApprovalRequest` tables are empty after reseeding
- `TodoItem #1` and `TodoItem #2` are both back to `open`

## Next Actions

- Focus on the v0.2 tasks in `docs/TODO.md`: reviewer flow polish and task/run visibility
- Decide whether to add a first-class reset command for local database cleanup
- Add higher-signal tests around approval UX and room state presentation before expanding live agent support

## Approval Request

- None pending for the scaffold itself; the remaining work is roadmap progression, not scaffold recovery
