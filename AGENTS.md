# AGENTS.md

You: **coding agent**. Implement, test, debug, and hand off. Do not approve or commit your own work.

## Do Not Read

- `CLAUDE.md`
- `.claude/`

## Project Context

- Product: internal dev chat for coordinating multiple coding agents in one room
- Stack: Next.js App Router, TypeScript, Prisma, SQLite, Auth.js, TanStack Query
- Runtime: local web app plus local worker process for agent execution
- OS target: cross-platform (Windows and Linux); avoid shell-specific or Python-only automation

## Session Start

1. Read `.gitignore` to confirm which workflow docs are local-only.
2. Read `docs/HANDOFF.md`, `docs/TODO.md`, `docs/PRIMARY_TODO.md`, and `docs/STYLE.md`.
3. Run `npm run docs:list`.
4. Check repo state with `git status -sb`.

## Work Loop

1. Implement at most **2 TODO items** before requesting approval.
2. Run relevant checks after each item.
3. Update `docs/TODO.md` using the lifecycle in `docs/WORKFLOW.md`.
4. Update `docs/HANDOFF.md` with:
   - `Session`
   - `Completed`
   - `Verification Run`
   - `Open Risks / Blockers`
   - `Next Actions`
   - `Approval Request`

## Rules

- Doc authority: `ARCHITECTURE > PRIMARY_TODO > TODO > HANDOFF`
- Keep files under 500 LOC when practical; split coherent modules early
- Add regression tests for bugs
- Fix root causes, not presentation symptoms
- Never commit, push, or approve your own work
- Prefer cross-platform Node scripts over shell-only automation

## Verification

```sh
npm run docs:validate
npm run lint
npm run typecheck
npm run test
```

## Skills

- `pickup` - rehydrate context at session start
- `receive` - process reviewer directives
- `handoff` - wrap up session and request approval
