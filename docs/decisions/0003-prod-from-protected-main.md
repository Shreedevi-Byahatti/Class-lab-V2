# ADR-0003: Production deploys from a protected `main`, not an agent branch

- **Status:** accepted (target); migration in progress (PRD Phase 3)
- **Date:** 2026-06-16
- **Deciders:** Suneet, Claude

## Context
Production currently deploys from `claude/relaxed-galileo-vspgn` — an AI agent's
working branch — edited directly, with no CI gate beyond typecheck, no staging, and
prod-data previews. `main` is ~215 commits stale and unusable as a rollback point.
This operating model was the root cause of a week of thrash: blind fixes tested on
prod-data previews, fixes shipped to the kids' branch before verification, then
reverted live.

## Decision
Production will deploy from a **protected `main`**, reached only via reviewed,
CI-passing PRs, with tagged releases for one-step rollback. Agents and humans work on
branches and open PRs; **no one pushes the production branch directly.**

## Rationale
A child-facing product must not be one unguarded push from breakage. Branch
protection + CI + preview + review makes "a bad change is caught before kids see it"
structural, not a matter of discipline.

## Consequences
- Requires the keystone first: a **staging Supabase** so previews are safe/shareable
  (PRD Phase 2), then the branch swap (Phase 3). Until then, treat
  `claude/relaxed-galileo-vspgn` as production (PR-preferred; Tier-A docs may land
  directly).
- `main` must be fast-forwarded to the prod tip and tagged before the swap.

## Alternatives considered
- Keep deploying from the agent branch with more discipline → discipline isn't a
  control; rejected.
- GitFlow with `develop` → optional; adopt `develop` only if integration needs it.
