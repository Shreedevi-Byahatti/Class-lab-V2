# Platform Foundations — the plan

**Date:** 2026-08-07 · **Branch:** `agent/platform-foundations` (cut from prod HEAD `7417044`)
**Inputs:** live-DB ground truth ([00-db-ground-truth.md](00-db-ground-truth.md), pulled read-only
2026-08-07) · a 14-agent audit over five layers (40 findings, 8 confirmed after an adversarial
verify pass, 0 refuted) · the July gap audit (`agent/projects-phase2:docs/projects-page-phase2-gap-audit.md`,
46 gaps) · the strategy dossier (PR #69).

---

## 0 · What we are doing, and why

ClassLab today sells and teaches through **one funnel**: a teacher makes a *demo* room, a child
plays a *demo* lesson, and everything else — paid classrooms, courses, modules, entitlements —
exists only as fragments: a `type` column with 3 test rows, a `module_id` pointing at no table,
course names as display strings inside one dropdown.

This cycle builds the **platform spine** that turns those fragments into a real product:

1. **The catalog becomes data.** One source of truth for what a lesson *is* — its course, module,
   order, grade band, audience (demo/paid), status — instead of nine hardcoded lists.
2. **Demo vs paid becomes enforced**, not implied. Server-side checks, not JSX `if`s.
3. **Teachers get course entitlements** at onboarding — "may teach Coding G1-2" is granted on
   invite, checked at room creation.
4. **Progress capture gets scale-ready** — real completion (not "unlocked" mislabeled as
   completed), a server-side learner profile, and the reliability plumbing that is currently
   wired but dead.
5. **The July board work is revived** on top of that spine, instead of on the stub catalog that
   killed its first attempt.

Why this order and not "build the board first": the audit's dependency graph is unambiguous —
**every** feature above needs the project→course mapping to exist somewhere machine-readable,
and today it exists nowhere. Catalog first is not preference; it is the topological order.

## 1 · Rules of engagement (how nothing breaks)

- **Deploy = merge to prod, no staging, SQL applied by hand.** Every phase must be shippable
  under exactly that constraint.
- **The 012 pattern is house law:** code ships first and tolerates *both* schema shapes; SQL is
  hand-applied after; contract steps (dropping the old shape) come a full phase later. This
  playbook already survived the student-progress composite-PK migration in production.
- **Warn before enforce.** Every new check (projectId validity, course entitlement) runs in
  log-only mode against real traffic before its 403 flip. Both flips are one-line reverts.
- **One-way doors get their own gates** (§3). Everything not listed there is freely reversible.
- **Verification for Phases 1-3 is static** — typecheck, build, `validate:lessons`, code review.
  Local `.env` points at production Supabase, so nothing in this plan requires clicking through
  a locally-run app. Any phase that seems to require it is the signal to stand up staging first.
- **`agent/*` branches, small PRs, only Suneet merges.** No pushes until he says so.

## 2 · What is true today (the 30-second version)

Full detail in [00-db-ground-truth.md](00-db-ground-truth.md). The facts that shape the plan:

- **The big migration is already done.** `student_progress` has the composite
  `(student_id, project_id)` PK — 012 Phase C was applied. Per-lesson progress infra exists
  and holds 875 rows.
- **The paid type system half-exists:** `classes.type` demo|classroom (794/3),
  `students.type` demo|paid (995/5). The missing half is UI + enforcement.
- **Three abandoned beginnings:** a stillborn DB `projects` catalog (1 row, 0 readers),
  `classes.module_id` seeded with `coding-fundamentals` (no table behind it), and a dormant
  organizations/org_memberships skeleton (5 rows, zero code references).
- **Hygiene debt:** `classes.kind` single-valued; `audit_events` 261k rows write-only, +1 per
  autosave; `idempotency_keys` wired in 3 paths, 0 rows ever; two out-of-migration backup
  tables; `user_profiles` defined only in the legacy migrations dir.

**The 8 confirmed findings** (each survived an adversarial refute pass; citations in the audit):

| # | Finding |
|---|---|
| CF-1 | Adding one lesson requires touching ~9 files — the catalog is smeared across hardcoded lists |
| CF-2 | The server is catalog-blind: it cannot map project→course, so it cannot check anything |
| CF-3 | The `tiny-` id *prefix* carries demo/paid semantics (`p.id.startsWith("tiny-")` filters the landing page) |
| CF-4 | Classroom privileges exist only as JSX conditionals — zero server-side enforcement |
| CF-5 | projectId is free text end-to-end: `z.string().max(120)` in, stored verbatim, polluting rows one-way |
| CF-6 | The learner profile (XP, badges, concepts) is localStorage-only — unrecoverable on device change |
| CF-7 | A failed first load can **wipe server progress**: empty local state + 500ms dirty autosave + destructive clear |
| CF-8 | Any invited teacher can self-provision a paid classroom by POSTing `type:"classroom"` |

## 3 · One-way doors

| # | Door | When | Guard |
|---|---|---|---|
| 1 | **Id grammar** — course/module/lesson id strings freeze forever into DB rows | ADR before Phase 2 writes any tag | Adopt prod's *live* id space (`coding-fundamentals`, `coding-g1-2` already sit in `classes.module_id`); explicitly reject the phase2 branch's parallel `module-1` space |
| 2 | **`room_teacher_progress` PK swap** → +project_id | Phase 5 | Code-first (scope the unscoped read at rooms.routes.ts:431-436), fresh backup, standalone statement — never the quarantined 006c |
| 3 | **Drops**: DB `projects`, both backup tables, `classes.kind`, plaintext `students.token` | Phase 6, last | CLAUDE.md Class-C gate: snapshot + schema-diff + written rollback, per drop |
| 4 | *(semi)* **`/projects` route swap** to the board — instantly user-facing to 995 demo students | Phase 6, gated | Teacher-only mount first; swap only after StudentBoard reads real session context (fixes B1) |

Already behind us: the `student_progress` composite PK. Phase 1 codifies that in the migration
record so nobody re-runs it.

## 4 · The six phases

### Phase 1 — Guards & ground truth *(code + docs only; zero schema; zero visible change)*
Absorbs CF-7, CF-8, CF-4 (create-gate).
- **Wipe-guard:** client hydration flag gates the dirty-autosave; server refuses zeroing a
  non-empty progress row from a client that never hydrated it. Ships **before** any new surface
  (board, profile sync) can multiply the hole.
- **Admin gate** on `type:"classroom"` at POST /api/rooms (`isAdminEmail` exists, unused there).
- `/rooms` student route-guard one-liner.
- **Silence `audit_events`** on the 3 progress-autosave paths + write the retention decision.
- Hygiene: quarantine the 006c foot-gun, codify applied-Phase-C, fix PARKED.md, extract the
  phase2 salvage bucket (audit doc, `.lab-mocha` theme, backdrop, art — clean adds only).
- **Write the ADRs**: id-grammar freeze, entitlement shape (D1), catalog seam (D2) — these are
  Phase 2's entry gate.

**Gate:** typecheck+build; throttled-first-load test proves no wipe; the 3 live July classrooms
unaffected. **Rollback:** revert the merge — everything is code.

### Phase 2 — The catalog becomes data *(static only; zero runtime change)*
Absorbs CF-1 (root), CF-3 (groundwork).
- Additive `ProjectSchema` fields: `course`, `module`, `order`, `gradeBand` (normalized enum;
  `ageBand` stays as display), `audience: demo|paid`, `status`, `cover`.
- Tag all 15 shipped lessons; generalize the module registry **keeping prod's id space**.
- Extend the proven `gen-concept-index --check` pattern into **`catalog.generated.json`** with
  bidirectional integrity checks (every module pointer resolves; every published lesson is in a
  module or explicitly demo; id == filename). Kills the dangling `tiny-l10-capstone` pointer.

**Gate:** `validate:lessons` + build; **zero consumer diffs** — nothing reads the artifact yet.
**Rollback:** revert; there are no consumers, so no risk.

### Phase 3 — Consumers + the server seam, in WARN mode
Absorbs CF-1 (completion), CF-3, CF-4 (roster/archive), CF-5 (warn half), CF-2 (seam half).
- One PR per consumer swap onto the generated catalog: NewRoomDialog (today lists 5 of 15
  lessons), LandingPage audience filter (replaces the `tiny-` prefix hack), ModulePage,
  LessonSelector, RoomsListPage.
- **The API imports `catalog.generated.json`** — the new deliberate seam (Vercel bundles
  `api/index.ts` standalone, so the import is clean).
- projectId existence validation **WARN-only** + canonicalize-on-write at POST /rooms,
  /lesson, /unlock (all writes go through `canonicalProjectId` — 797 rooms carry legacy slugs).
- Server-side 403s for non-admin roster-add/archive on classroom-type rooms.

**Gate:** warn-log soak shows zero legitimate rejections; the 3 classrooms + 794 demo rooms
function unchanged; each swap PR individually revertible.

### Phase 4 — Entitlements *(the mission's operational core)*
Absorbs CF-2 (enforcement), CF-5 (enforce flip), CF-8 (made permanent policy per D4).
- **SQL (additive):** `teacher_invites.courses text[]` + `teacher_course_entitlements`
  (teacher_id, course_id, source, granted_by, granted_at, revoked_at). **Backfill grant-all to
  the 120 existing teachers** before any enforcement.
- Invites (single + bulk) accept `courses[]`; grants ride the invite (≈100 invited teachers
  have no `teachers` row yet) and materialize at claim; `whoami` surfaces `courses[]`.
- Checks **LOG-ONLY** on POST /rooms + /lesson + /unlock; flip projectId warn→enforce (it
  soaked all of Phase 3); after the entitlement log soaks: flip to 403 `course_not_entitled`.
- **Classroom creation stays admin-only permanently (D4).** Entitlements therefore gate what
  teachers *operate*: demo-room creation per course, /lesson and /unlock on rooms they own,
  and which courses their pickers show. A small admin provisioning flow (create classroom,
  assign teacher + module) replaces today's hand-made SQL rows.

**Gate:** SQL applied before code merges; backfill verified (120 × live courses); log-only shows
zero false denials on real traffic. **Rollback:** enforcement is a one-line revert; tables are
additive — no contract step ever required.

### Phase 5 — Progress infra that scales
Absorbs CF-6 + the completedLessons mislabel + dormant reliability plumbing.
- **Real completion:** expand (new API field derived from per-lesson `completed_at` — written
  by all three writers, read by none today) → client migrates → contract (retire the mislabel
  where `completedLessons` actually reports *unlocked*).
- Bulk reads/rollups for cohort views (unblocks module progress UI).
- **Server-side learner profile** per D5: additive `profile jsonb`, dual-write a release before
  flipping reads; merge rules monotonic (xp = max, concepts = union).
- Reliability trickle, in order: idempotency header (middleware exists, client never sends it)
  → keepalive flush → retry → If-Match/version last.
- **One-way door:** `room_teacher_progress` PK swap — code-first scoped read, backup, standalone
  hand-applied statement. Then multi-lesson teacher rehearsal unlocks.

**Gate:** every code PR ships before its SQL and tolerates both shapes; backup verified before
the PK swap. **Rollback:** code reverts; the PK swap carries a written restore-from-backup.

### Phase 6 — Board revival + irreversible cleanups
- Rebuild `boardCatalog.ts` as a **reader of `catalog.generated.json`** (the branch's stub is
  stale in 6 verified ways); rebuild StudentBoard/ModuleDetailPage against real session context
  (fixes B1 — the branch's board dead-ends 995 demo students on first click).
- Mount **teacher-only first**; swap `/projects` only after the student board demonstrably
  reads student/room context against a live demo token.
- Then the drops, each under the Class-C gate: DB `projects` table, both backup tables,
  `classes.kind` (code-first removal, then drop), plaintext token column.

**Gate:** teacher-only route with the demo-student path untouched; per-drop snapshot +
schema-diff + written rollback. **Rollback:** board = route revert; drops = snapshot restore.

**Cross-phase invariant:** Phases 1-4 never require a contract step. Phases 5-6 contain the
only three one-way doors, each individually gated.

## 5 · Decisions awaiting Suneet

All six are now **decided** (Suneet, 2026-08-07):

| ID | Decision | Record |
|---|---|---|
| D1 | ✅ **Entitlement table** — `teacher_course_entitlements` + `courses[]` on invites | chosen as recommended |
| D2 | ✅ **Accessor-seam architecture** — authored JSON → generated artifact → one frozen accessor interface; DB overlay pattern reserved for future runtime needs. Suneet's bar was "solved at scale, never set up again"; the seam is what makes storage evolution invisible to consumers | [ADR-002](adr/ADR-002-catalog-architecture.md) |
| D4 | ✅ **Admin-only classroom creation, permanently** (revisit only on explicit product change). Teacher entitlements still gate demo-room creation per course, /lesson + /unlock operations, and picker visibility. Board mounts teacher-only first | chosen; Phase 4 adjusted below |
| D5 | ✅ **Durable profile envelope now; `learners` table on a defined trigger** (first demo→paid continuity need). Monotonic merge, dual-write, verbatim-portable | [ADR-003](adr/ADR-003-learner-identity.md) |
| D-hyg | ✅ Stop audit_events autosave writes + retention; snapshot-then-drop backups in Phase 6 | as recommended |
| D-org | ✅ Org layer ignored this cycle; unions in additively when a school signs | as recommended |

Id grammar (door #1) is likewise frozen: [ADR-001](adr/ADR-001-id-grammar.md).

## 6 · Risk register — the five most likely breakages, each with its guard

1. **Enforcement flip locks teachers out mid-class** → every check runs through
   `canonicalProjectId`; warn-mode soak; backfill-grant-all before the 403 flip; both flips are
   one-line reverts with ~60s deploys.
2. **A new surface amplifies the first-load wipe** → wipe-guard ships in Phase 1, before any
   new read surface exists; server refuses zeroing non-empty rows.
3. **Code/SQL order inversion** (no staging) → house rule per phase: SQL before code-merge,
   code tolerates both shapes first; 006c quarantined; schema-diff after every hand apply.
4. **RTP PK swap breaks teacher rehearsal** → project-scoped read deployed before SQL; fresh
   backup; the exact playbook that survived student Phase C.
5. **`/projects` swap dead-ends 995 demo students** → teacher-only mount first; swap gated on
   a live demo-token walk; documented instant route-revert.

## 7 · Deliberately out of scope this cycle

- Reviving the org layer (D-org) — additive later, dead weight now.
- Student×course enrollments (strategy 03 §5) — the learner-profile column is shaped so this
  bolts on without rewrite.
- Any lesson-content work (math demos parked on `agent/math-worlds`).
- Payments/billing — entitlements are the substrate; commerce is a separate cycle.
