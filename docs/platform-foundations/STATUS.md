# Platform Foundations — live status

**Live dashboard:** https://claude.ai/code/artifact/49cb84b2-72df-415a-bc27-060111409521
(redeployed from `dashboard.html` each time this file changes.)

Canonical status source. The visual dashboard is generated from this file; keep this
current and redeploy the dashboard. **Last updated: 2026-08-10.**

**Prod branch:** `claude/relaxed-galileo-vspgn` · **Prod safety:** HEALTHY — **P0 rails, all 6
P1 guards, and the release-verification rails are MERGED and live** (PRs #73 · #74 hotfix · #75).
Migration `019` (audit_events hygiene) hand-applied + vacuumed (~146 MB reclaimed). The one SEV-1
this cycle (ESM import crash, 2026-08-08) is resolved and its whole class is now gated.

**Direction (v5 — approved plan, post expert-review + fail-proof):**
✅ P0 rails → ✅ P1 guards → ✅ P2 catalog-as-data → ✅ P5 staging rig → ✅ P2.1 content-safety (merged, live)
→ **🟠 ACTIVE: P3.1 · P3.2** → P6 learner-**access** (no pricing) → P7 progress → P8/P9.
**Pricing / SKU / checkout / school are OUT of scope** — that's a separate BrightCHAMPS platform;
ClassLab only *consumes* an entitlement signal. Identity learner-centric ([ADR-004](adr/ADR-004-learner-centric-model.md)).
Core model: a **concept is the invariant objective**; grade / modality / difficulty are **delivery
tags**. (Full architecture: the approved v5 plan.)

## Overall
- **Done:** P0 ✅ · P1 ✅ · P2 ✅ · release-verification rails ✅ · **P5 staging rig ✅** ·
  **P2.1 content-safety ✅ (merged to prod `c6289ff`, verify 5/5 — deep-link hole closed)**.
- **🟠 ACTIVE slice (staging-first):** **P3.1** (LandingPage → accessor) → **P3.2** (grade-in-session
  + grade-order). *(P5-app + P2.1 landed — see change log 2026-08-10.)*
- **Deferred — design-only, on a named trigger:** P6 learner-access (room→learner) · P7 progress/
  mastery · P8/P9 · concept prereq-graph. *(Pricing/SKU/school — out forever.)*
- **Rule:** build + verify on **staging**; nothing hits prod until staging-green + `verify-release` passes.

## PENDING ON SUNEET
_Nothing blocking the build — the staging-app hand-off is **done** (Vercel `class-lab-staging` live,
scoped env, schema bootstrapped 18/18, demo room+student seeded). Optional docs-only merges when convenient:_
1. **Merge [PR #78](https://github.com/loadingpeacefully/class-lab/pull/78)** — this checklist (docs only).
2. **Merge [PR #80](https://github.com/loadingpeacefully/class-lab/pull/80)** — staging-app setup docs (docs only).

_B3 signed off (teacher = whole-subject `course`). Concept-model call taken: **keep separate concept
ids** — a live mastery calc (`concepts.ts`) keys on them; "one concept, spiral delivery" is the
authoring principle for new content. Cleared: ✅ #73 (P0+P1) · #74 hotfix · #75 rails · #76 checklist ·
#77 P2 · #79 P2.1 (live) · migration 019._

---

## Phases

### P0 · Release rails — ✅ DONE · MERGED (PR #73, prod `1259856`)
Make everything after this observable, testable, reversible.
- [x] 0.1 Measure (read-only) — v2-slug risk → zero; canary ids designated · `3e2b4b8`
- [x] 0.2 CI — first-ever: typecheck + build + validate + playtests on every PR · `3e2b4b8`
- [x] 0.3 platform_flags — rollback lever: migration 016 + TTL reader (tests) + flip.mjs · `9f1d25b` `e47433e`
- [x] 0.4 Policy sink — logPolicy + policy-log.mjs + heartbeat (proven on staging) · `3b1c249`
- [x] 0.5 smoke.mjs — read-only prod-safe + canary --write, ID-based guard (proven)
- [x] 0.6 Authorization matrix (fail-closed) — ownership sound everywhere · `212feb0`

### R · Release-verification rails — ✅ DONE · MERGED (PR #75, prod `ee2ef7d`)
*Unplanned — the remediation for the 2026-08-08 SEV-1; hardens P0's rails at the deploy boundary.*
- [x] Eval `scripts/verify-release.mjs` — black-box asserts the **deployed** artifact serves
  correct responses (health boots · auth 401-not-500 · student 4xx · client shell). 5/5 vs prod;
  fails on a crashed function.
- [x] Static guard `scripts/check-api-esm-imports.mjs` — rejects extensionless ESM imports; wired
  into CI `gates`; catches the exact incident line.
- [x] `verify-preview` CI — runs the eval against every Vercel deploy (preview + prod); green on
  protected previews via the R9 bypass secret.
- [x] `release-verification` skill + blameless postmortem (`docs/incidents/2026-08-08-…`).
- [~] R7 branch-protection required check — **DEFERRED: blocked by the private-fork network**
  (GitHub gates protected-branches on the upstream, not the fork owner's Pro). Compensating
  controls: verify-preview green/red + skill + solo-merger. Revisit only if the repo is detached.

### P5 · Staging + rehearsal rig — ✅ DONE (staging app operational)
- [x] P5.0 staging DB live — `class-lab-staging`, Tokyo (=prod), 4/4 creds verified
- [x] full bootstrap chain from zero — `scripts/gen-staging-bootstrap.mjs` (20 migrations in fresh-apply
  order; 006c excluded, 017 patched, prod-parity PK) applied → **18/18 tables**. Retires fresh-apply debt.
- [x] `scripts/seed-staging.mjs` — one demo room+student (hashed play token) via REST, host-guarded
- [x] staging **app** live — Vercel `class-lab-staging` on the `staging` branch; isolation proven
  (client → staging Supabase, not prod); `verify-release` 5/5; play flow walked end-to-end
_Gate for P6+: "staging green" is the hard entry for all remaining SQL. Op note: the Supabase SQL-editor
paste truncates ~15 KB — apply large bootstraps over the direct `STAGING_DB_URL` connection instead._

### P1 · Guards — ✅ DONE · MERGED (PR #73)
Stop the live risks before anything new touches them.
- [x] 1.1 wipe-guard — hydration-gate; no server write before `loadProject()` settles; reset-intent
  bypass; enforce-on provably safe · `2d927cf`
- [x] 1.2 admin-gate classroom creation (CF-8, D4) — logPolicy + 403 when flag on; seeded off =
  log-only today · `77d2f9d` · **flip prereq:** set `ADMIN_EMAILS` in API prod env *before*
  enabling (enforce is fail-closed)
- [x] 1.3 /rooms student guard (N4) — bounce play-token sessions to `/` · `a270458`
- [x] 1.4 audit_events cleanup — 3 autosave writers silenced; **migration 019 applied to prod +
  vacuumed ✅ (~146 MB reclaimed)** · `20918d9`
- [x] 1.5 projectId rider — event contract codified in `EventBody` for P7 · `e4eff77`
- [x] 1.6 migration-drift — 006c quarantined (DO-NOT-APPLY banner); Phase-C codified · `8d67add`

### P2 · Catalog becomes data — ✅ DONE · MERGED (PR #77)
**B3 signed off** ([B3-taxonomy.md](B3-taxonomy.md)): `course` (subject → teacher) › `curriculum`
(grade-band, demo|paid → student) › `module` › `lesson`. Teacher entitlement = whole subject.
- [x] Authoring registries `client/src/data/catalog/{courses,curricula,modules}.json` — 2 courses ·
  7 curricula · 7 modules; lessons referenced by id (the 15 project JSONs untouched)
- [x] Generator `scripts/gen-catalog.mjs` → `catalog.generated.json` + `catalog-ids.lock.json` —
  id grammar · no dangling refs · every lesson placed · no dangling concept · **tombstone** ·
  **import-rule**; guards adversarially proven to fire
- [x] Accessor `client/src/lib/catalog.ts` (frozen seam, swappable snapshot) · `validate:lessons`
  runs `gen-catalog --check` · accessor test **8/8**
- [~] **§P2 corrections (land in P2.1):** accessor needs a `status`/visibility axis (the `comic-origin`
  deep-link hole); drop the inert duplicate `conceptsUsed`; concept prereq-graph deferred.
- Zero runtime change; no consumer rewired (that's P3.1); rollback = revert.

### ACTIVE SLICE — staging-first *(replaces the old P3 grade-filter / P4 / P6-pricing framing)*
- **P5-app · staging app — ✅ DONE.** Vercel `class-lab-staging` on the `staging` branch; env scoped
  (VITE_* baked → isolation proven, client hits staging Supabase not prod); schema bootstrapped (18/18)
  + demo room/student seeded; play flow walked end-to-end; `verify-release` 5/5.
- **P2.1 · content-safety visibility — ✅ DONE · MERGED to prod ([PR #79](https://github.com/loadingpeacefully/class-lab/pull/79), `c6289ff`).**
  Client: `status` tag on schema → `comic-origin`=teacher-preview → generator emit → accessor
  `isStudentVisible` → `ProjectWorkspacePage` blocks a student from any non-published lesson.
  **Validated on staging** (demo student: `comic-origin` absent from the grid **and** deep-link →
  "This project isn't available") + prod-preview `verify-preview` green + prod `verify-release` 5/5.
  **Deferred:** server backstop (P4 seam; interim bound = AI spend caps + play API scoped to the
  student's own room project).
- **P3.1 · LandingPage → accessor — 🟠 NEXT.** Swap the **demo + teacher** grids to the accessor
  (`listLessons` / `lessonsFor(demo)`), **visibility-gated** (P2.1 hides `comic-origin`). Teacher is
  byte-identical to today; **the demo grid gains `tiny-l1-signal` — a deliberate, documented +1** (the
  catalog's demo taster, per v5 plan §7). **Paid stays on the `tiny-` prefix until P3.2** (no hardcoded
  curriculum id yet). Also removes the per-project dynamic `import()` + `CONCEPT_BY_PROJECT` hardcode
  (accessor supplies title/thumbnail/concepts). Golden-snapshot test pins today's per-viewer lists.
- **P3.2 · grade-in-session + grade-ORDER** — surface `students.grade` into `/hello` + session + a
  grade→gradeBand helper; recommended-for-grade **order, not gate** (all browsable; handle null grade).

### P6 · Learner-access — DEFERRED (design-only) · **no pricing — BrightCHAMPS owns commerce**
Move access (demo/paid) from room-bound (`playAuth.ts:84-86`) to the **learner** (ADR-004); demo→paid
keeps the same id. Trigger: a real conversion or school deal. *(Old "entitlements + pricing" scope
removed — pricing/SKU/checkout/school live in BrightCHAMPS.)*

### P7 · Progress truth + evidence — PENDING
Real completion (retire unlocked-as-completed) · cohort rollups · typed student_events + **evidence
events** (concept/item/result/independence).

### P8 · Learner profile + reliability — PENDING
profile jsonb (conservation-correct, atomic server merge) · per-concept strength · reliability
trickle · RTP PK swap (one-way door #2).

### P9 · Board revival + cleanups — PENDING
boardCatalog as accessor reader · StudentBoard on real session · teacher-only mount → /projects
swap · token-drop sequence + backup/table drops (one-way door #3).

---

## Decisions locked
D1 entitlement table · D2 accessor-seam catalog · D4 admin-only classrooms (permanent) ·
D5 profile-now/learners-on-trigger · D-hyg audit sink+retention · D-org ignore.
ADR-003 amended: XP ledger-derived (conservation), atomic server merge.
**D6 learner-centric identity (ADR-004)** — supersedes ADR-001's classroom-fixed rule (keeps its
lock enforcement).

## One-way doors
1. Id grammar — FROZEN (ADR-001) · 2. RTP PK swap — P8 · 3. Drops — P9 · 4. /projects swap — P9.
Behind us: student_progress composite PK.

## Change log
- **2026-08-10 — staging rig stood up + P2.1 shipped to prod.** Staging **app** live (Vercel
  `class-lab-staging`, `staging` branch); isolation proven (client → staging Supabase). Full schema
  bootstrapped via `gen-staging-bootstrap.mjs` (SQL-editor paste truncated → applied over direct
  `STAGING_DB_URL`); demo room+student seeded; play flow walked. **P2.1 content-safety validated on
  staging** (grid + deep-link both block `comic-origin`) then **merged to prod (`c6289ff`)** — prod
  `verify-release` 5/5; the demo-child deep-link hole is closed in production.
- **v1 / v2 / v3** — see [PLAN.md](PLAN.md) (6→10 phases; six-expert ruling amendments; north-star wired).
- **2026-08-09 — P2 catalog-as-data built (in review, PR #77):** B3 signed off (teacher = whole-subject
  `course`); catalog spine (2 courses · 7 curricula · 7 modules) behind the `lib/catalog.ts` accessor;
  `gen-catalog.mjs` guards (tombstone + import-rule + no-dangling) adversarially proven; zero runtime.
- **2026-08-09 — P0 + P1 SHIPPED:** PR #73 merged to prod (`1259856`) — all P0 rails + all 6 P1
  guards. Migration 019 hand-applied + vacuumed (~146 MB reclaimed).
- **2026-08-08→09 — SEV-1 + reliability rails:** an ESM import missing `.js` passed every static
  gate and crashed the serverless function *at load* → every `/api/*` 500, all teachers locked out.
  Hotfixed (#74). Root fix = a whole reliability system (eval + CI guard + verify-preview + skill +
  postmortem), merged as **#75**. R7 (branch-protection required check) deferred — the repo is a
  private fork of `paul2lol/class-lab` and GitHub gates protected-branches on the upstream network.
- **Earlier** — staging live; anon-key leak found + fixed (017, applied+verified); audit_events was
  89% of the DB.

## Key findings
- Phase C composite PK already applied — the scariest migration is behind us.
- audit_events was 146 MB = 89% of the DB, reader-less → reclaimed by 019.
- Paid types half-exist (classes.type 794/3 · students.type 995/5).
- Prod: Pro, Tokyo, healthy; Realtime cap 500 (~20 concurrent classes).
- **Static-green ≠ shipped-working** (the SEV-1 lesson) — deploy-affecting changes now require a
  green black-box eval against the deployed URL (preview before merge, prod after).
