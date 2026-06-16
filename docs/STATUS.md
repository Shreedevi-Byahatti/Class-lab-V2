# STATUS — live handoff

> The *diff* between where work is and what's on disk. What's in flight, what's
> blocked, what's next. Update opportunistically (after a commit, a decision, a
> pivot, an open question). Not a changelog — git has that.

**Updated:** 2026-06-16 · **Branch in progress:** `agent/phase-0-foundations`

## Active thread
- **Platform hardening program** (see `docs/PRD-platform-hardening.md`). Executing
  phase by phase, with a confirm-before / confirm-after sign-off per phase.
- **Now:** Phase 0 (Foundations / grounding) — delivered on a PR for review.

## Done this session (already live on the prod branch unless noted)
- Cross-device fixes: student 401 guard, self-hosted fonts, rail width, **Safari
  emoji visibility** (removed bundled Noto from the stack), onboarding-flash fix,
  reduced-motion vibration fix.
- Authored the doc set: PRD, deep audit, operating model, execution plan,
  deploy-flow plan.

## Open questions / awaiting YOU
- **Phase 0 sign-off** before starting Phase 1.
- PRD §12 open decisions: SMTP-vs-mint-links; observability tooling (defaults:
  Sentry + uptime + cost alert).
- **Phase 2 keystone:** YOU will create the staging Supabase project.

## Don't violate (constraints stated this session)
- Don't blindly agree — check if a change actually makes the project *better*.
- Keep the rail viewport fix (it looks better on Windows); the auto-fit idea is
  gated on the BlockLab drag test.
- Educational animations must keep playing (no blanket reduced-motion reset).

## Next start points
1. On Phase-0 sign-off → **Phase 1** (error boundary + markdown leak + sourcemaps +
   `people`-view SQL) on a feature branch / PR.
2. In parallel → **Phase 2** once staging Supabase exists (migration consolidation +
   Supabase CLI + seed — the keystone).
3. Fallback → settle the PRD §12 open decisions.

## Pointer
Full plan + acceptance: `docs/PRD-platform-hardening.md`. Constitution: `CLAUDE.md`.
