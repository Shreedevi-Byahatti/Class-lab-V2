# Platform Foundations — live status

**Live dashboard:** https://claude.ai/code/artifact/49cb84b2-72df-415a-bc27-060111409521
(redeployed from `dashboard.html` each time this file changes.)

Canonical status source. The visual dashboard is generated from this file; keep this
current and redeploy the dashboard. **Last updated: 2026-08-09.**

**Prod branch:** `claude/relaxed-galileo-vspgn` · **Prod safety:** HEALTHY — **P0 rails, all 6
P1 guards, and the release-verification rails are MERGED and live** (PRs #73 · #74 hotfix · #75).
Migration `019` (audit_events hygiene) hand-applied + vacuumed (~146 MB reclaimed). The one SEV-1
this cycle (ESM import crash, 2026-08-08) is resolved and its whole class is now gated.

**Direction (v5 — approved plan, post expert-review + fail-proof):**
✅ P0 rails → ✅ P1 guards → ✅ P2 catalog-as-data (merged) → **🟠 ACTIVE: P5-app · P2.1 · P3.1 · P3.2**
→ P6 learner-**access** (no pricing) → P7 progress → P8/P9.
**Pricing / SKU / checkout / school are OUT of scope** — that's a separate BrightCHAMPS platform;
ClassLab only *consumes* an entitlement signal. Identity learner-centric ([ADR-004](adr/ADR-004-learner-centric-model.md)).
Core model: a **concept is the invariant objective**; grade / modality / difficulty are **delivery
tags**. (Full architecture: the approved v5 plan.)

## Overall
- **Done:** P0 ✅ · P1 ✅ · P2 ✅ (merged; §P2 corrections land in P2.1) · release-verification rails ✅.
- **🟠 ACTIVE slice (staging-first):** **P5-app** (staging app) → **P2.1** (content-safety visibility)
  → **P3.1** (LandingPage → accessor) → **P3.2** (grade-in-session + grade-order).
- **Deferred — design-only, on a named trigger:** P6 learner-access (room→learner) · P7 progress/
  mastery · P8/P9 · concept prereq-graph. *(Pricing/SKU/school — out forever.)*
- **Rule:** build + verify on **staging**; nothing hits prod until staging-green + `verify-release` passes.

## PENDING ON SUNEET
1. **Stand up the staging APP env — the one blocker for the active slice.** Create the Vercel staging
   project bound to `class-lab-staging`, env **scoped to staging** (client `VITE_*` are baked into the
   bundle — if unscoped, the staging app silently reads/writes **prod**). I'll hand you the exact env
   manifest + a seed script; you create the project + set the scoped env.

_B3 signed off (teacher = whole-subject `course`). Concept-model call taken: **keep separate concept
ids** — a live mastery calc (`concepts.ts`) keys on them; "one concept, spiral delivery" is the
authoring principle for new content. Cleared: ✅ #73 (P0+P1) · #74 hotfix · #75 rails · #76 checklist ·
#77 P2 · migration 019._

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

### P5 · Staging + rehearsal rig — 🟠 IN PROGRESS (partial)
- [x] P5.0 staging live — `class-lab-staging`, Tokyo (=prod), 4/4 creds verified
- [x] partial bootstrap — platform_flags + audit_events on staging (proved 0.3/0.4)
- [ ] full bootstrap chain from zero (retires the fresh-apply-fails debt)
- [ ] seed-staging.mjs (prod-like scale) · rehearsal playbook
- [ ] first rehearsed hand-apply = the A6.3 id backfill
_Gate for P6+: "staging green" is the hard entry for all remaining SQL. P2 needs no staging;
P3 gets clicked on staging before its prod merge._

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

### 🟠 ACTIVE SLICE — staging-first *(replaces the old P3 grade-filter / P4 / P6-pricing framing)*
- **P5-app · staging app — 🟠 STARTING** *(finishes P5)*. Env manifest + Vercel setup guide + seed being
  written (`STAGING-APP.md`). Env **scoped so it can't touch prod** (VITE_* are baked into the bundle);
  seed a login-able teacher; hard-capped AI keys. *(Then Suneet: create the Vercel project + set scoped
  env — the one hand-off.)*
- **P2.1 · content-safety visibility — 🟠 IN REVIEW ([PR #79](https://github.com/loadingpeacefully/class-lab/pull/79))**.
  Shipped (client): `status` tag on schema → `comic-origin`=teacher-preview → generator emit → accessor
  `isStudentVisible` → `ProjectWorkspacePage` blocks a student from any non-published lesson (grid **and**
  deep-link). Gated green (accessor test 9/9). **Deferred:** server backstop (P4 seam; interim bound = AI
  spend caps). Merges after staging click.
- **P3.1 · LandingPage → accessor** (demo + teacher paths) — visibility-gated; **golden-snapshot
  byte-identical** to today's per-student list; paid path stays on the `tiny-` prefix until P3.2.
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
