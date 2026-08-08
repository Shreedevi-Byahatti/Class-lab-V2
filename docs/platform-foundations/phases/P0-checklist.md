# P0 · Release rails — phase checklist

**Meaning:** make everything after this observable, testable, and reversible. Zero
user-visible change; one additive SQL. Runs in parallel with P5.0 (staging creation).
**Source:** [PLAN.md](../PLAN.md) §4-P0 · ruling amendments A2, A5, A6.1, A7, B2 + CI.

## Baby steps (one commit each; ☑ updated as they land)

- [x] **0.1 Measure (read-only, zero risk)** — slug distribution across classes /
      student_progress / unlocked_projects (turns risk #1 into a number) · canary fixture
      ids identified · row-count refresh · the paste-ready SQL + dashboard checks handed
      to Suneet for the numbers only he can see (tier, table sizes, Realtime peak).
- [x] **0.2 CI** — GitHub Actions: typecheck, build, validate:lessons, harnesses on every
      PR. (None exists today.)
- [x] **0.3 platform_flags** — the real rollback lever: additive migration file + reader
      with ~30s TTL cache that tolerates the table not existing yet (012 pattern) +
      `scripts/flip.mjs` (records the flip, runs smoke).
- [ ] **0.4 Policy sink** — awaited `policy.*` writer targeting audit_events +
      `scripts/policy-log.mjs` reader + the heartbeat protocol (a soak day counts only if
      the heartbeat row is present).
- [ ] **0.5 smoke.mjs + canary tagging SQL** — post-release verification: read-only
      asserts + writes scoped to canary ids only.
- [ ] **0.6 Authorization matrix** — every route × principal, fail-closed on TBD; then
      the P0 PR assembled.

## Exit gate
typecheck + build + validate:lessons green · CI green on the PR · smoke dry-run green ·
flag-reader unit tests green (incl. cache expiry + table-absent) · envelope numbers
appended to [00-db-ground-truth.md](../00-db-ground-truth.md).

## Rollback
Revert the merge. The flags table is inert without readers; nothing else touches runtime.

---

## What SUNEET does in P0 (everything on one list)

1. **Create the staging project** (P5.0, parallel, ~15 min):
   supabase.com → New project → name `class-lab-staging`, same region as prod, free tier.
   Put its URL + anon key + service-role key in a **new** file `.env.staging` (do NOT touch
   the existing `.env` files).
2. **Two dashboard reads** (~1 min, prod project): Settings → Subscription → note the
   **plan** (Free or Pro) · Reports → Realtime → note the **peak concurrent connections**.
   Tell me both numbers.
3. **Run one read-only SQL** in the prod SQL editor (it only SELECTs; changes nothing):
   ```sql
   select relname as table_name,
          pg_size_pretty(pg_total_relation_size(c.oid)) as total_size,
          pg_size_pretty(pg_relation_size(c.oid)) as table_only
   from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r'
   order by pg_total_relation_size(c.oid) desc;
   ```
   Paste me the output.
4. **Hand-apply two small SQLs** when I hand them over with the PR: `platform_flags`
   (additive create-table) and the canary tagging (`type='test'` on the named July test
   rows). Applying the canary SQL is your sign-off on the narrow canary-write policy.
5. **Decide on push timing:** the P0 PR needs this branch pushed to origin. I will ask
   before the first push.
6. **Merge the PR** when CI is green and you're satisfied.

## Doubts I will ask about as they arise
- Anything that would write to prod outside the canary rig → always asked first.
- If the dashboard says prod is on **Free** → the ~$25/mo Pro decision (Realtime cap).
