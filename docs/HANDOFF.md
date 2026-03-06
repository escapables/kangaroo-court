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
- Focus: add reviewer-controlled PR merge and branch cleanup abilities to the room workflow

## Completed

- Added a repository-action service that runs local `gh` and `git` commands against the configured workspace repo path
- Added reviewer slash commands `/merge <pr-number> [branch-name]` and `/cleanup <branch-name>`
- Updated handoff messaging so reviewer next actions explicitly mention merge and cleanup when work is ready
- Updated the room UI to surface reviewer repo actions alongside approvals
- Added unit tests for reviewer repo actions plus command parser coverage for the new commands
- Refreshed README, architecture, roadmap, TODO, and workflow docs to reflect reviewer merge/cleanup support

## Verification Run

- `npm run check` - pass

## Open Risks / Blockers

- Reviewer repo actions depend on `git` and `gh` being available to the app runtime or provided through `GIT_CLI_PATH` and `GH_CLI_PATH`
- Merge execution still relies on the target pull request already satisfying GitHub branch protection requirements
- Playwright end-to-end coverage has not been run yet
- Real Codex and Claude CLI adapters are still roadmap work; only dry-run execution is implemented

## Current Local State

- Database summary remains the clean seeded baseline unless new commands are run manually: `1` project, `1` room, `3` participants, `2` open TODOs, `5` milestones, `1` seed system message
- `Run` and `ApprovalRequest` tables are empty after the last reset
- GitHub repo visibility is `public`, `main` tracks `origin/main`, and branch protection requires PRs plus the `ci` check

## Next Actions

- Tighten the approval UI so merge and cleanup actions are more directly tied to specific approval cards instead of only slash commands
- Add higher-signal tests around approval UX and room state presentation before expanding live agent support
- Decide whether reviewer repo actions should support merge strategies beyond the current default merge-commit path

## Approval Request

- None pending for this implementation pass; next work is incremental v0.2 polish
