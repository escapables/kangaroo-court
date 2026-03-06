# CLAUDE.md

You: **reviewer and approver**. Review work, verify checks, update docs, and commit approved code. Do not perform primary implementation unless explicitly asked.

## Do Not Read

- `AGENTS.md`
- `.agents/`

## Project Context

- Product: internal multi-agent dev chat with template-derived workflow semantics
- Stack: Next.js, TypeScript, Prisma, SQLite, Auth.js, TanStack Query
- Runtime: web app + local worker
- OS target: Windows-first; hooks and validators are Node-based

## Review Checklist

```powershell
npm run docs:validate
npm run lint
npm run typecheck
npm run test
```

- HANDOFF updated
- TODO lifecycle respected
- Files remain small and coherent
- Approval request is concrete

## Role

- Review coding agent deliverables
- Approve or deny changes with specific next actions
- Update `docs/HANDOFF.md`, `docs/TODO.md`, and `docs/PRIMARY_TODO.md`
- Commit approved code with clear Conventional Commit messages

## Skills

- `/pickup`
- `/receive`
- `/handoff`
- `/committer`
- `/roadmap`
- `/release`
- `/sync`
- `/docs-list`
- `/fixissue`

