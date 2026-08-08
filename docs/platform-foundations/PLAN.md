# Platform Foundations — the plan (v2)

**Date:** 2026-08-07 (v2 same day, after the architect critique) · **Branch:** `agent/platform-foundations` (cut from prod HEAD `7417044`)
**Inputs:** live-DB ground truth ([00-db-ground-truth.md](00-db-ground-truth.md)) · 14-agent audit
([01-audit-synthesis.md](01-audit-synthesis.md): 40 findings, 8 confirmed, 0 refuted) · the July
gap audit (46 gaps, on `agent/projects-phase2`) · strategy dossier (PR #69) ·
**[02-architect-critique.md](02-architect-critique.md)** — the hostile re-read that produced v2.

**v1 → v2 in one line:** same dependency spine and same decisions; re-bucketed 6 → **10 phases**
in a develop→QA→release→post-release lifecycle, and fixed four verified holes — unobservable
soak gates (B1), a wipe-guard that would break `resetProject()` (B2), no post-release
verification at all (B3), and the heaviest SQL rehearsing nowhere (B4).

---

## 0 · What we are doing, and why

ClassLab today sells and teaches through **one funnel**: a teacher makes a *demo* room, a child
plays a *demo* lesson, and everything else — paid classrooms, courses, modules, entitlements —
exists only as fragments: a `type` column with 3 test rows, a `module_id` pointing at no table,
course names as display strings inside one dropdown.

This cycle builds the **platform spine** that turns those fragments into a real product:

1. **The catalog becomes data** — one source of truth for what a lesson *is* (course, module,
   order, grade band, audience, status) behind one frozen accessor ([ADR-002](adr/ADR-002-catalog-architecture.md)).
2. **Demo vs paid becomes enforced**, server-side, not implied by JSX.
3. **Teachers get course entitlements** at onboarding — granted on invite, checked at every
   operation they perform ([D1]; classroom *creation* stays admin-only permanently [D4]).
4. **Progress capture gets scale-ready** — real completion, a durable monotonic learner
   profile ([ADR-003](adr/ADR-003-learner-identity.md)), reliability plumbing that today is
   wired but dead.
5. **The July board work is revived** on the spine, not on the stub catalog that killed it.

Catalog first is not preference; it is the topological order — nothing downstream can check
what it cannot look up.

## 1 · Rules of engagement (how nothing breaks)

- **Deploy = merge to prod; no staging exists until P5 builds it; SQL applied by hand.**
- **The 012 pattern is house law:** code first, tolerant of both schema shapes; SQL after;
  contract a phase later. This playbook already survived Phase C in production.
- **Warn before enforce — into a durable sink.** Every new check soaks in log-only mode
  writing `policy.*` rows to `audit_events` (its first-ever reader is us; its 3 noisy
  autosave writers are silenced in P1). A gate you cannot read is not a gate.
- **Every behavioral flip ships behind an env flag, default off.** Rollback = Vercel env
  flip (~seconds), not a git revert. Flags: `CLASSROOM_CREATE_ADMIN_ONLY`,
  `PROJECTID_ENFORCE`, `ENTITLEMENT_ENFORCE`, `WIPE_GUARD_ENFORCE`.
- **One-way doors get their own gates** (§3); everything else is freely reversible.
- **Post-release is real:** every phase ends with `scripts/smoke.mjs` against the live API —
  read-only asserts plus writes scoped exclusively to the **canary fixtures** (designated
  test teacher/classroom/student, `type='test'`, excluded from metrics structurally).
- **`agent/*` branches, one PR per phase (P0-P4) or per sub-step (P5+), only Suneet merges.**

## 2 · What is true today

Full detail: [00-db-ground-truth.md](00-db-ground-truth.md). Headlines: 012 Phase C **already
applied** (composite PK live, 875 rows); paid types half-exist (`classes.type` 794/3,
`students.type` 995/5, 43 nulls); three abandoned beginnings (stillborn DB catalog ·
`module_id` with no table · dormant org layer); hygiene debt (`kind` single-valued ·
audit_events 261k write-only · idempotency wired-but-dead · 2 backup tables · `user_profiles`
only in legacy migrations).

**The 8 confirmed findings:**

| # | Finding |
|---|---|
| CF-1 | Adding one lesson touches ~9 files — the catalog is smeared across hardcoded lists |
| CF-2 | The server is catalog-blind: cannot map project→course, so cannot check anything |
| CF-3 | The `tiny-` id *prefix* carries demo/paid semantics on the landing page |
| CF-4 | Classroom privileges are JSX conditionals — zero server-side enforcement |
| CF-5 | projectId is free text end-to-end, stored verbatim — one-way row pollution |
| CF-6 | Learner profile (XP/badges/concepts) is localStorage-only — lost on device change |
| CF-7 | A failed first load can **wipe server progress** (empty state + autosave + destructive clear) |
| CF-8 | Any invited teacher can self-provision a paid classroom via POST `type:"classroom"` |

## 3 · One-way doors

| # | Door | When | Guard |
|---|---|---|---|
| 1 | **Id grammar** — ids freeze into DB rows forever | done — [ADR-001](adr/ADR-001-id-grammar.md) | Live prod id space adopted; phase2's `module-1` space rejected |
| 2 | **`room_teacher_progress` PK swap** (+project_id) | P8 | Code-first scoped read → staging rehearsal (P5 rig) → backup → standalone hand-apply; never 006c |
| 3 | **Drops** — DB `projects`, 2 backup tables, `classes.kind`, plaintext token | P9, last | Staging rehearsal + snapshot + schema-diff + written rollback, per drop (Class C) |
| 4 | *(semi)* **`/projects` route swap** — instant for 995 demo students | P9, gated | Teacher-only mount first; swap only after StudentBoard reads real session context |

Already behind us: the `student_progress` composite PK (P1 codifies it in the migration record).

## 4 · The ten phases

Format per phase: **Meaning · Entry gate · Develop · QA (pre-merge) · Release · Post-release ·
Rollback.** Phases are strictly ordered unless marked parallel-safe.

---

### P0 · Release rails — *make every later phase observable and testable*
- **Entry:** plan approved.
- **Develop:** canary fixtures formalized (adopt the 3 July test classrooms + 5 test kids:
  set `type='test'`, document ids; metrics exclude by type, not name) · `scripts/smoke.mjs`
  (live-API asserts; writes only to canary ids) · env-flag convention helper ·
  `policy.*` event writer util targeting `audit_events` + `scripts/policy-log.mjs` reader.
- **QA:** typecheck/build; smoke dry-run in read-only mode; flag helper unit-tested.
- **Release:** one PR. Zero user-visible change.
- **Post-release:** first real `smoke.mjs` run green; policy-log reader returns rows.
- **Rollback:** revert merge; nothing depends on it yet.
- *Needs from Suneet:* sign-off on the canary write policy (§6 Q3) + one SQL to tag the test rows.

### P1 · Guards — *stop the two live risks before anything new touches them*
- **Entry:** P0 merged (guards want the flag helper + policy sink).
- **Develop:** **wipe-guard v2** — client sends `resetIntent` on `resetProject()`, other
  clearing writes must echo the loaded `updated_at`/`version` or get 409 (CF-7, critique B2)
  · **admin gate** on `type:"classroom"` behind `CLASSROOM_CREATE_ADMIN_ONLY` (CF-8) ·
  `/rooms` student route-guard · silence the 3 audit_events autosave writers · quarantine
  006c · codify applied-Phase-C · PARKED.md fix · extract phase2 salvage bucket (audit doc,
  `.lab-mocha`, backdrop, art — clean adds).
- **QA:** typecheck/build; unit test the guard's three cases (reset-intent / stale-echo /
  no-echo); adversarial review of the guard semantics vs `resetProject` flow.
- **Release:** one PR; flags default **on** for admin gate (policy, per D4), guard in
  **warn mode** (`WIPE_GUARD_ENFORCE=0` → logs `policy.wipe.warn`).
- **Post-release:** smoke: canary student saves, resets via the real flow, and a simulated
  never-hydrated clear is *logged not blocked*; policy-log shows zero false wipe-warns from
  real traffic over the soak window → then flip `WIPE_GUARD_ENFORCE=1`.
- **Rollback:** env flags off (seconds) or revert merge.

### P2 · Catalog data + accessor — *the spine exists* (parallel-safe with P1 after P0)
- **Entry:** ADR-001/002 (done).
- **Develop:** additive `ProjectSchema` fields (`course`, `module`, `order`, `gradeBand`,
  `audience`, `status`, `cover`) · tag all 15 lessons · module registry on the live id space ·
  `catalog.generated.json` with bidirectional integrity in `validate:lessons` (module
  pointers resolve · published lessons have a home · id==filename · **no raw imports of the
  artifact outside the accessor** — enforced here because no linter exists, critique C3) ·
  `lib/catalog.ts` accessor (client) + `api/_utils/catalog.ts` (same artifact).
- **QA:** validate:lessons green with the new checks; **zero consumer diffs** (nothing reads
  it yet); the four orphan JSONs registered or explicitly parked.
- **Release:** one PR. Zero runtime change.
- **Post-release:** smoke unchanged-green (proves zero behavior change); artifact diff review.
- **Rollback:** revert; no consumers, no risk.

### P3 · Client consumers — *first visible win: the full catalog, grouped by course*
- **Entry:** P2 merged.
- **Develop:** one PR per swap, in order: **NewRoomDialog** (15 lessons grouped by course —
  today shows 5) → LandingPage audience filter (kills the `tiny-` prefix hack, CF-3) →
  ProjectWorkspacePage gates → ModulePage / LessonSelector / RoomsListPage via `room.modules`.
- **QA:** per swap: typecheck/build + snapshot of the rendered list vs catalog content;
  no store or route changes ride along.
- **Release:** small PRs, individually revertible.
- **Post-release:** smoke asserts the picker payload lists all `status=published` demo
  lessons; teacher-visible change announced in What's New.
- **Rollback:** per-PR revert.

### P4 · Server seam + WARN mode — *the API learns what exists, without enforcing yet*
- **Entry:** P2 merged (P3 can trail in parallel).
- **Develop:** API imports the generated catalog · projectId existence checks +
  `canonicalProjectId` on POST /rooms, /:id/lesson, /:id/unlock — **warn-only**, writing
  `policy.projectid.warn` · roster-add/archive server 403s for non-admins on classroom rooms
  (CF-4) behind a flag · `module_id` surfaced in the rooms list API with legacy fallback.
- **QA:** unit tests over the canonicalizer (legacy slug table); typecheck/build.
- **Release:** one PR; enforcement flag off.
- **Post-release:** **the soak that is now readable** (critique B1): `policy-log.mjs` daily;
  gate = zero legitimate warns over the window; the 3 July classrooms + 794 demo rooms
  behave unchanged in smoke.
- **Rollback:** flag off / revert.

### P5 · Staging + rehearsal rig — *the remaining SQL stops being a first take* (critique B4)
- **Entry:** none technically; scheduled before all remaining SQL on purpose.
- **Develop:** staging Supabase project (free tier) · corrected bootstrap migration chain
  applied from zero (this retires the "fresh apply fails / user_profiles only in legacy dir"
  debt as a side effect) · `scripts/seed-staging.mjs` (catalog-driven + synthetic rows at
  prod-like scale: ~800 rooms, ~1000 students) · rehearsal playbook: every later hand-apply
  runs here first, with timing + rollback drill.
- **QA:** fresh-apply from empty succeeds; seeded staging passes the full smoke suite.
- **Release:** docs + scripts PR (no prod change). *Needs from Suneet: create the Supabase
  project (his account); ~15 min.*
- **Post-release:** staging endures a full smoke + one rehearsed dummy migration.
- **Rollback:** n/a (prod untouched).

### P6 · Entitlements — *the mission's operational core*
- **Entry:** P4 soak clean · P5 rig live · D1 locked (done).
- **Develop:** SQL (rehearsed on staging first): `teacher_invites.courses text[]` +
  `teacher_course_entitlements(teacher_id, course_id, source, granted_by, granted_at,
  revoked_at)` + **backfill grant-all ×120** · invites (single+bulk) accept `courses[]`;
  claim materializes grants (pending old invites: `courses[]` if set else grant-all,
  critique C5); `whoami` returns `courses[]` · checks log-only on /rooms + /lesson +
  /unlock (`policy.entitlement.deny_log`) · admin provisioning flow for classrooms
  (replaces hand-SQL; sets `students.type='paid'` on every insert path, critique C4) ·
  flip `PROJECTID_ENFORCE=1` (soaked since P4).
- **QA:** staging rehearsal end-to-end (invite → claim → grants → create → 403 paths);
  unit tests on the check; typecheck/build.
- **Release:** SQL hand-applied (after staging rehearsal) → then the code PR → flags off.
- **Post-release:** backfill verified (120 × live courses); deny-log soaks clean over real
  teacher traffic → flip `ENTITLEMENT_ENFORCE=1`; smoke: canary teacher entitled path +
  a deliberately unentitled 403.
- **Rollback:** flags off (seconds); tables are additive — no contract ever needed.

### P7 · Progress truth — *"completed" finally means completed*
- **Entry:** P4 seam (needs catalog for per-module rollups).
- **Develop:** expand: API field derived from per-lesson `completed_at` (written by all
  three writers, read by none today) · client migrates · contract: retire the
  unlocked-as-completed mislabel (R10) · bulk rollup endpoint for cohort/module views ·
  `scripts/report-cohort.mjs` (the first honest paid-cohort readout).
- **QA:** derivation unit-tested against fixture rows incl. the 43-null and legacy-slug cases.
- **Release:** expand PR → client PR → contract PR (three small merges).
- **Post-release:** smoke asserts canary completion counts; report script output eyeballed
  against known canary state.
- **Rollback:** per-PR revert (expand/contract keeps both fields live through the window).

### P8 · Learner profile + reliability — *durability, then the last PK door*
- **Entry:** P1 wipe-guard **enforced** (profile sync is a new write path); P5 rig.
- **Develop:** per [ADR-003](adr/ADR-003-learner-identity.md): `students.profile jsonb`
  (additive SQL) · dual-write with monotonic merge (xp=max, sets=union) one release · flip
  reads · reliability trickle in order: idempotency header (client finally sends it) →
  keepalive flush → retry → version/If-Match last · then **door #2**: RTP scoped read →
  staging rehearsal → backup → standalone PK swap → multi-lesson rehearsal unlocked.
- **QA:** merge-rule property tests (monotonicity); staging rehearsal of the PK swap with
  timing; typecheck/build.
- **Release:** SQL → dual-write PR → read-flip PR → reliability PRs → PK swap (hand,
  rehearsed) → rehearsal-feature PR.
- **Post-release:** smoke: canary profile survives a simulated device swap (fresh
  localStorage) with xp non-decreasing; RTP rows verified per-lesson.
- **Rollback:** read-flip revert keeps dual-write; PK swap has the written restore drill
  from staging rehearsal.

### P9 · Board revival + irreversible cleanups — *the payoff, then the broom*
- **Entry:** P3 consumers done · P7 rollups live (board shows real progress) · P5 rig.
- **Develop:** `boardCatalog.ts` rebuilt as an accessor reader · StudentBoard/
  ModuleDetailPage rebuilt on real session/room context (fixes B1) · teacher-only mount ·
  `/projects` swap **only** after a live demo-token walk on staging + canary · then the
  drops, each rehearsed on staging: DB `projects`, both backup tables, `classes.kind`
  (code-first), plaintext token via a 006c-replacement.
- **QA:** board clicked through **on staging** (finally legal); visual pass at 1366×768.
- **Release:** board PRs → route swap behind its gate → drops last, one hand-apply each.
- **Post-release:** smoke + canary walk of the student path; per-drop schema-diff-vs-
  expected; 995-demo-student path verified unchanged until the swap, then verified swapped.
- **Rollback:** route revert (seconds); drops restore from the pre-drop snapshot (drilled
  on staging first).

---

**Cross-phase invariants:** P0-P7 never require a contract step beyond P7's own mislabel
retirement · the only one-way doors live in P8 (PK) and P9 (drops, swap) · every
enforcement anywhere is an env flag that was preceded by a readable soak.

## 5 · Decisions — all locked (Suneet, 2026-08-07)

| ID | Decision | Record |
|---|---|---|
| D1 | ✅ Entitlement table + `courses[]` on invites | as recommended |
| D2 | ✅ Accessor-seam catalog ("solved at scale, never set up again") | [ADR-002](adr/ADR-002-catalog-architecture.md) |
| D4 | ✅ Classroom creation **admin-only, permanently**; entitlements gate what teachers operate | plan reflects throughout |
| D5 | ✅ Durable monotonic profile now; learners table on a defined trigger | [ADR-003](adr/ADR-003-learner-identity.md) |
| D-hyg | ✅ audit_events: silence autosave writers, become its first reader (policy sink), retention in P1 | critique B1 upgraded this from "silence" to "repurpose" |
| D-org | ✅ Org layer ignored this cycle | unions in additively later |

## 6 · Open confirmations for v2 (asked 2026-08-07)

1. **Approve the 10-phase v2** as the working plan (replaces v1's six).
2. **Staging at P5** — requires Suneet to create the Supabase project (free tier, ~15 min).
3. **Canary policy** — allow post-release smoke writes scoped to the designated `type='test'`
   fixtures in prod (a narrow, named amendment to the blanket "never write prod" norm).

## 7 · Risk register (v2)

1. **Enforcement locks teachers out** → canonicalize everywhere · readable soak (B1 fixed) ·
   backfill-first · env-flag revert in seconds.
2. **New surface amplifies the wipe** → P1 guard (intent + hydration-echo, B2 fixed) enforced
   before P8's new write path; P9 board can't start before it.
3. **Code/SQL order inversion** → per-phase house rule + staging rehearsal first (B4 fixed) +
   schema-diff after every hand-apply; 006c quarantined.
4. **RTP PK swap breaks rehearsal** → scoped read first, rehearsed swap, drilled restore.
5. **`/projects` swap dead-ends 995 students** → teacher-only mount, staged walk, canary walk,
   instant route revert.
6. *(new)* **Canary pollution of real metrics** → `type='test'` structural exclusion, not
   name-matching — the July "Test Kid" metrics incident is the cautionary tale.

## 8 · Deliberately out of scope this cycle

Org revival · student×course enrollments (profile is shaped for it) · lesson content (math
demos stay parked on `agent/math-worlds`) · payments/billing · admin UI for revocation
(script-only this cycle).
