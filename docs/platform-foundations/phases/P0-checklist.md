# P0 · Release rails — phase checklist

**Meaning:** make everything after this observable, testable, and reversible.
**Source:** [PLAN.md](../PLAN.md) §4-P0 · ruling amendments A2, A5, A6.1, A7, B2 + CI.
**Status:** 4 of 6 build steps done + staging live + one security hotfix found & fixed.
Last synced: 2026-08-07.

## Build steps (one commit each)

- [x] **0.1 Measure** (read-only) — slug distribution (v2-slug risk measured to ZERO),
      canary ids designated, row counts. Commit `3e2b4b8`.
- [x] **0.2 CI** — `.github/workflows/ci.yml`: typecheck + build + validate:lessons +
      3 headless playtests on every PR (repo's first CI). Commit `3e2b4b8`.
- [x] **0.3 platform_flags** — the real rollback lever: `016` migration + TTL-cached
      reader (4 unit tests) + `scripts/flip.mjs`. Commits `9f1d25b`, `e47433e`
      (hardened via first staging rehearsal). RLS added to the table.
- [x] **0.4 Policy sink** — `policySink.ts` (awaited `logPolicy`, never throws; 3 tests) +
      `scripts/policy-log.mjs` (soak reader + heartbeat) + `flip.mjs` audit-shape fix.
      Proven live on staging: util wrote a real row, reader read it back, rig left clean.
- [ ] **0.5 smoke.mjs + canary tagging SQL** ← next; PAUSES for your canary SQL — post-release verification; writes scoped
      to canary ids only.
- [ ] **0.6 Authorization matrix** (fail-closed) — then assemble the P0 PR.

## Landed during P0 but not in the original list (both good)

- [x] **P5.0 Staging live** — `class-lab-staging` (Tokyo, same region as prod). All 4
      credentials verified; DB reachable via the session pooler. The rehearsal rig is up
      a full phase early and is already earning its keep (caught the flip.mjs rough edge).
- [x] **A7 envelope measured** — prod is **Pro**, Tokyo, healthy; Realtime cap 500
      (~20 concurrent classes) → no tier decision needed. Finding: **audit_events is 89%
      of the DB** (146 MB, reader-less) → makes P1's audit cleanup the top hygiene item.
      Live data ex-log ≈ 15 MB = 0.19% of allowance. In [00-db-ground-truth.md](../00-db-ground-truth.md).
- [x] **SECURITY hotfix (017)** — the public anon key could read 3 tables
      (2 dead backups + bug_reports; all LIVE tables were already protected). Fix written,
      rehearsed on staging, reversible. See [SECURITY-2026-08-07-anon-leak.md](../SECURITY-2026-08-07-anon-leak.md).
      **✅ APPLIED to prod 2026-08-07 — leak closed, verified anon-blocked from my side.**

## Exit gate (before the P0 PR merges)
typecheck + build + validate:lessons green · CI green on the PR · smoke dry-run green ·
flag-reader unit tests green (✓ already 8/8) · envelope numbers recorded (✓).

## Rollback
Revert the merge. The flags table is inert without readers; nothing else touches runtime.

---

## What SUNEET does — current open actions only

1. ~~Hand-apply `017_rls_close_public_leaks.sql`~~ ✅ **APPLIED to prod — verified closed.**
2. ~~Hand-apply `016_platform_flags.sql`~~ ✅ **APPLIED to prod — flip.mjs reads all 4 flags live.**
3. **Canary tagging SQL** — I'll hand this with 0.5; applying it is your sign-off on the
   narrow canary-write policy.
4. **Push + merge:** I'll ask before the first push of `agent/platform-foundations`; you merge.

### Done by Suneet already ✓
Created staging · pasted the 4 staging credentials · confirmed Pro tier · ran the
table-size SQL.

## Standing doubts I always surface
- Any prod write outside the canary rig → asked first, every time.
- Any one-way door (drops, PK swaps) → rehearsed on staging + your explicit OK.
