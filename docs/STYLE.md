---
summary: "Project coding conventions for the scaffolded Next.js application."
read_when:
  - Editing application code.
  - Writing tests.
  - Adding new data or UI modules.
---

# Style Guide

## TypeScript

- Use strict types; avoid `any`
- Prefer small helpers over long inline route handlers
- Keep schema-facing types centralized or derived from Prisma and Zod

## React

- Prefer server components for data loading and client components for interactivity
- Keep client state local unless it must be shared
- Use TanStack Query for polling and mutation invalidation

## Data and Commands

- Validate all external input with Zod
- Keep slash-command parsing and command execution separate
- Store user-visible workflow changes as timeline messages

## Testing

- Unit test parsing and command transitions
- Component test interactive room UI where feasible
- Add regression coverage for workflow bugs

## File Structure

- `app/` for routes and server entrypoints
- `components/` for reusable UI
- `lib/` for server logic, database access, and validators
- `worker/` for asynchronous execution runtime

## Cross-Platform Compatibility

- Prefer Node scripts and cross-platform npm commands for automation
- Resolve filesystem paths with `node:path` instead of hardcoding separators or drive letters
- Expand and normalize operator-provided paths before persisting them
- Do not rely on bash-only, PowerShell-only, or Python-only automation
