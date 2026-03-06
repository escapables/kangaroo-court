---
summary: "Contribution guide for the Kangaroo Court scaffold."
read_when:
  - Preparing your first change.
  - Opening a pull request.
  - Running local quality gates.
---

# Contributing

## Setup

1. Install Node.js 22 or newer and Git.
2. Install GitHub CLI if you want to use in-app reviewer merge and cleanup commands.
3. Install dependencies:

```sh
npm install
```

4. Create `.env` from `.env.example` with your shell's copy command.

```sh
cp .env.example .env
```

PowerShell equivalent: `Copy-Item .env.example .env`

5. Leave `WORKSPACE_ROOT` and `DEFAULT_REPO_PATH` blank to use the current checkout defaults, or set explicit absolute paths.
6. Run database setup:

```sh
npm run db:migrate
npm run db:seed
```

## Local Quality Gates

```sh
npm run docs:validate
npm run lint
npm run typecheck
npm run test
```

Run Playwright before UI-heavy changes:

```sh
npm run test:e2e
```

## Workflow

- Use feature branches.
- Keep commits scoped and reviewable.
- Update docs when behavior or workflow changes.
- Respect the template-derived reviewer/coder boundary.
- Prefer cross-platform npm and Node entrypoints over shell-specific automation.

## Commands

- `npm run dev` - app
- `npm run worker` - queued run processor
- `npm run check` - standard validation bundle

## Documentation

- `README.md` - operator-facing setup
- `docs/ARCHITECTURE.md` - system design
- `docs/STYLE.md` - coding conventions
- `docs/HANDOFF.md` - current session summary
