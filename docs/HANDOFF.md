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
- Branch: `main`
- Focus: repo governance polish, templates, and workflow doc freshness

## Completed

- Scaffolded the Next.js app, Prisma schema, Auth.js setup, worker, scripts, tests, and template-derived docs
- Wired Prisma 7 runtime to the `@prisma/adapter-libsql` adapter
- Replaced the broken Prisma migrate bootstrap with a working `db:migrate` script that diffs the Prisma schema and applies SQL through `@libsql/client`
- Verified the command flow for `/pickup`, `/receive`, and `/handoff`
- Verified the dry-run worker path writes logs and artifacts to the database
- Reset the local SQLite file and reran migrate plus seed so the workspace is back to a clean baseline
- Connected the repo to GitHub at `escapables/kangaroo-court`
- Added GitHub Actions CI, a README status badge, branch protection on `main`, and PR/issue templates under `.github`
- Refreshed `docs/PRIMARY_TODO.md`, `docs/TODO.md`, and `docs/HANDOFF.md` to match the current repo state

## Verification Run

- `npm run docs:validate` - pass
- Prior verified checks remain green from scaffold completion: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run db:migrate`, `npm run db:seed`, `npm run build`
- GitHub Actions `CI` workflow passed on `main`
- Branch protection on `main` now requires the `ci` check plus one approving review

## Open Risks / Blockers

- Playwright end-to-end coverage has not been run yet
- Real Codex and Claude CLI adapters are still roadmap work; only dry-run execution is implemented
- The PR and issue templates are intentionally lightweight and may need tightening once the team settles on its review norms

## Current Local State

- Database summary after reset: `1` project, `1` room, `3` participants, `2` open TODOs, `5` milestones, `1` seed system message
- `Run` and `ApprovalRequest` tables are empty after reseeding
- `TodoItem #1` and `TodoItem #2` are both `open`
- GitHub repo visibility is `public`, `main` tracks `origin/main`, and the working tree should only contain this template/docs update until committed

## Next Actions

- Focus on the v0.2 tasks in `docs/TODO.md`: reviewer flow polish and task/run visibility
- Add higher-signal tests around approval UX and room state presentation before expanding live agent support
- Decide later whether issue templates should map more explicitly to roadmap versions or active TODO numbers

## Approval Request

- None pending for the scaffold itself; the remaining work is roadmap progression, not scaffold recovery
