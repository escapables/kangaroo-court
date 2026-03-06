---
summary: "Contribution guide for the Kangaroo Court scaffold."
read_when:
  - Preparing your first change.
  - Opening a pull request.
  - Running local quality gates.
---

# Contributing

## Setup

1. Install Node.js and Git.
2. Install dependencies:

```powershell
npm install
```

3. Create `.env` from `.env.example` and update the workspace paths.
4. Run database setup:

```powershell
npm run db:migrate
npm run db:seed
```

## Local Quality Gates

```powershell
npm run docs:validate
npm run lint
npm run typecheck
npm run test
```

Run Playwright before UI-heavy changes:

```powershell
npm run test:e2e
```

## Workflow

- Use feature branches.
- Keep commits scoped and reviewable.
- Update docs when behavior or workflow changes.
- Respect the template-derived reviewer/coder boundary.

## Commands

- `npm run dev` - app
- `npm run worker` - queued run processor
- `npm run check` - standard validation bundle

## Documentation

- `README.md` - operator-facing setup
- `docs/ARCHITECTURE.md` - system design
- `docs/STYLE.md` - coding conventions
- `docs/HANDOFF.md` - current session summary
