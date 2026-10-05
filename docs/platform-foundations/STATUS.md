# Platform Foundations — live status

**Live dashboard:** https://claude.ai/code/artifact/49cb84b2-72df-415a-bc27-060111409521
(redeployed from `dashboard.html` each time this file changes.)

Canonical status source. The visual dashboard is generated from this file; keep this
current and redeploy the dashboard. **Last updated: 2026-08-09.**

**Prod branch:** `claude/relaxed-galileo-vspgn` · **Prod safety:** HEALTHY — **P0 rails, all 6
P1 guards, and the release-verification rails are MERGED and live** (PRs #73 · #74 hotfix · #75).
Migration `019` (audit_events hygiene) hand-applied + vacuumed (~146 MB reclaimed). The one SEV-1
this cycle (ESM import crash, 2026-08-08) is resolved and its whole class is now gated.

**Direction — build the spine in order:**
✅ P0 rails → ✅ P1 guards → **🟠 P2 catalog-as-data (in review — [PR #77](https://github.com/loadingpeacefully/class-lab/pull/77))**
→ P3 Projects page (real data, on staging) → P4 server seam → P6 entitlements → P7 progress+evidence
→ P8 identity → P9 board. Identity locked **learner-centric** ([ADR-004](adr/ADR-004-learner-centric-model.md)).

## Overall
- **Phases:** 10 (P0–P9). **Done:** 2 (P0, P1) · **In progress:** 2 (P5 staging, partial · **P2
  catalog — in review, [PR #77](https://github.com/loadingpeacefully/class-lab/pull/77)**) ·
  **Pending:** 6 (P3, P4, P6, P7, P8, P9).
- **Plus (unplanned, incident-driven):** release-verification rails — **DONE + MERGED** (#75).
- **Groundwork:** ground truth, audit, architect critique, 6-expert ruling, 4 ADRs, north-star,
  envelope — all done. Anon-key leak found + fixed (017).

## PENDING ON SUNEET
1. **Review + merge [PR #77](https://github.com/loadingpeacefully/class-lab/pull/77)** — P2
   catalog-as-data (**zero runtime**, blast radius B; accessor test 8/8 · validate:lessons +
   gen-catalog --check · typecheck · build all green).
2. **Review + merge [PR #76](https://github.com/loadingpeacefully/class-lab/pull/76)** — this
   checklist refresh (docs only).
3. _(Later, at P3)_ **audience policy:** default **(a)** demo rooms show only demo lessons — confirm,
   or choose **(b)** teachers may trial paid lessons in demo rooms.

_B3 taxonomy is signed off (teacher = whole-subject `course` scope). Optional, safe anytime: the
read-only Phase-C verify SELECT._

**Already cleared:** ✅ merged PR #73 (P0+P1) · ✅ ESM hotfix #74 · ✅ merged PR #75 (rails) ·
✅ applied migration 019 + vacuum.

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

### P2 · Catalog becomes data (+ concept graph) — 🟠 IN REVIEW (core built · [PR #77](https://github.com/loadingpeacefully/class-lab/pull/77))
**B3 signed off** ([B3-taxonomy.md](B3-taxonomy.md)): `course` (subject → teacher) › `curriculum`
(grade-band, demo|paid → student) › `module` › `lesson`. Teacher entitlement = whole subject.
- [x] Authoring registries `client/src/data/catalog/{courses,curricula,modules}.json` — 2 courses ·
  7 curricula · 7 modules; lessons referenced by id (the 15 project JSONs untouched)
- [x] Generator `scripts/gen-catalog.mjs` → `catalog.generated.json` + `catalog-ids.lock.json` —
  id grammar · no dangling refs · every lesson placed · no dangling concept · **tombstone** ·
  **import-rule**; guards adversarially proven to fire
- [x] Accessor `client/src/lib/catalog.ts` (frozen seam, swappable snapshot) · `validate:lessons`
  runs `gen-catalog --check` · accessor test **8/8**
- [ ] concept **prereq-graph** + item→concept edges — **deferred to P2.2**
- Zero runtime change; no consumer rewired (that's P3); rollback = revert.

### P3 · Client consumers (no foot-gun) — PENDING · **goal #1 = the Projects page**
Audience policy (a) · swap LandingPage/workspace/ModulePage/LessonSelector/NewRoomDialog onto the
accessor · first visible win: the full catalog grouped by course.

### P4 · Server seam + WARN mode — PENDING
API imports catalog · projectId existence + canonicalize (warn-only) · roster/archive 403s ·
heartbeat-authenticated soak.

### P6 · Entitlements — PENDING *(needs staging green)*
teacher_course_entitlements + courses[] on invites · backfill grant-all 120 · log-only → enforce ·
admin provisioning flow (classrooms stay admin-only).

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
- **2026-09-24 — Module 7 closed: lessons 6-9 + the Ghost Map built** (branch `agent/blip-l6-l9`,
  PR to prod, `status: "published"` like L1-L5, no migration, no API change). L6 The Unfair Machine
  (census gate), L7 Ghosts in Its Eyes (Ghost Journal, Something Else, "try to ghost it"), L8 The
  Ghost Map (confusion grid + the printable report, `cta.action: "ghost-map"`), L9 Drop Day
  (built-in visitor pack, playable solo). Every set-piece proven in `eval:trainer` first; four specs
  corrected by measurement (docs/ai-studio/l6-l9-build-plan.md §2). Also fixed: the account-path
  `loadProject` merge silently dropped `trainerBest`/`trainerLast`/`trainerMisses` on every reload
  (`mergeTrainerSlots`, unit-tested). Gates: validate 43/43 · eval:trainer ALL PROOFS PASS (45
  steps, 8 belts) · test:client 44/44 · 45-step browser playthrough.
- **2026-09-13 — Module 7 "How AI Actually Works" (Hatch), lessons 1-5 built · teacher-preview:**
  `blip-l1-hatch` … `blip-l5-break-it` (catalog `coding-g3-5-paid` › `how-ai-works`), a new
  `trainer` stage (pure-TypeScript nearest-neighbour engine, proven headlessly by `eval:trainer`).
  On `staging` since 2026-09-13; `status: "teacher-preview"` — teachers/admins open them, students
  are turned away (`isStudentVisible`). Gates: `validate:lessons` 29/29 · `eval:trainer` ALL PROOFS
  PASS · 29-step browser playthrough · six-reviewer QA pass (fixes landed the same day).
  `check:teacher-key` skips non-published lessons, so their keys are gated only at publish time.
  Production PR from `agent/ai-studio-module-7`; no migration.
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
