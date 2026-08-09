All citations verified against prod HEAD. Producing the plan input.

# PLATFORM FOUNDATIONS — RAW INPUT FOR THE PHASED PLAN
**Basis:** prod HEAD `7417044` (branch `agent/platform-foundations`), live-DB ground truth 2026-08-07 (`scratchpad/dbaudit/GROUND-TRUTH.md`), 8 confirmed findings (handles CF-1…CF-8 below), gap-audit D-numbering from `agent/projects-phase2:docs/projects-page-phase2-gap-audit.md` §4. Deploy = merge to `claude/relaxed-galileo-vspgn`, no staging, migrations hand-applied (CLAUDE.md §3) — every phase must be shippable under that constraint.

**Finding handles** (confirmed set): CF-1 nine-file lesson tax · CF-2 server catalog-blind · CF-3 `tiny-` prefix carries paid/demo semantics · CF-4 classroom privileges JSX-only · CF-5 projectId free text, stored raw, one-way pollution · CF-6 learner profile localStorage-only · CF-7 first-load wipe of server progress · CF-8 any teacher can self-provision a paid classroom. Items from the unverified-lower-severity list are marked **[unverified]** wherever used.

---

## 1. THE DEPENDENCY GRAPH

### 1.1 The spine (strict precedence)

```
ADR: id grammar freeze ─────────┐  (one-way door #1 — see 1.2)
                                ▼
[A] Catalog-as-data (static)  ──►  [B] Generated artifact + validator gate
     schema fields + module            catalog.generated.json, --check in
     registry, all 15 lessons          validate:lessons
     tagged                                   │
        │                ┌────────────────────┼──────────────────────┐
        ▼                ▼                    ▼                      ▼
   [C] Client consumer   [D] API imports      [E] projectId          [F] Board rebuild
       swaps (one PR         generated            validation             (boardCatalog.ts
       each: NewRoomDialog,  catalog (new         WARN mode on           becomes authored
       LandingPage audience  deliberate seam;     POST /rooms,           data; ModuleDetail/
       filter, ModulePage,   api/ imports         /lesson, /unlock       StudentBoard rebuilt)
       LessonSelector,       nothing from         + canonicalize-             │
       RoomsListPage)        client/ today —      on-write                    ▼
                             verified grep;            │              [G] Mount decision D4
                             vercel.json:6-8           ▼                  (/projects swap
                             bundles api/index.ts [E'] projectId          gated on B1 fix)
                             standalone)              enforce flip
                                  │
                                  ▼
                        [H] teacher_invites.courses[] +
                            teacher_course_entitlements
                            (additive SQL, backfill grant-all 120)
                                  │
                                  ▼
                        [H'] entitlement checks LOG-ONLY on
                             POST /rooms, /:id/lesson, /:id/unlock
                                  │
                                  ▼
                        [H''] enforce flip: 403 course_not_entitled
```

Why the spine is rigid:
- **[A]/[B] before [C]/[D]/[E]/[F]:** "course" exists nowhere machine-readable today — `ProjectSchema` (schema.ts:1064-1127) has no course/module/order/audience/status field (only free-string `ageBand`, :1068); ground truth: *"No course/subject field on any table or in the lesson JSON schema"*. Nothing downstream has anything to check against until the artifact exists (CF-1, CF-2).
- **[D] before [E] before [H']:** the server today validates projectId as `z.string().min(1).max(120)` (rooms.routes.ts:113, :329) and inserts it verbatim (:142, :345, :368-371). Entitlement checks need project→course, which needs the API-side catalog import (CF-2, CF-5).
- **[E] warn-before-enforce is mandatory, not optional:** 797 live rooms; `classes.project_id` column DEFAULT is the legacy slug `robo-big-day-out-v2` (schema.json; alias translated read-side only, api/_utils/projectAlias.ts:15-18). All checks must run through `canonicalProjectId` and soak in warn mode.
- **[H] backfill before [H'']:** grant every existing teacher (120 rows, ground truth) every live course before the 403 flip, or teachers get locked out of room creation mid-class.
- **[F]/[G] after [A]/[B]:** `boardCatalog.ts` on the phase2 branch is stale in 6 verified ways (dangles `comic-demo`, omits 3 shipped lessons, wrong times, missing grade bands, parallel `module-1` id space) — rebasing pages onto it wires them to a dead stub **[unverified detail, branch-tip verified by salvage auditor]**.

### 1.2 One-way doors (each needs its own gate; everything else in the plan is freely reversible)

| # | Door | Why irreversible | When | Guard |
|---|---|---|---|---|
| 1 | **Id grammar** — course/module/lesson id strings | Frozen forever into `classes.module_id`, `unlocked_projects[]`, `student_progress` rows, and (new) `teacher_course_entitlements.course_id`; renames become data migrations | ADR **before** Phase 2 writes tags | Keep prod's live id space (`coding-fundamentals`, `coding-g1-2` — already in `classes.module_id` rows per ground truth); explicitly reject phase2's `module-1` space |
| 2 | **`room_teacher_progress` PK swap** (room_id, teacher_id) → +project_id | Schema change; a code rollback does not undo it | Phase 5 | Code-first: scope the unscoped `.maybeSingle()` read (rooms.routes.ts:431-436) by project **before** SQL; backup; standalone statement — **never** `006c` (012_paid_classrooms.sql:77-84: "UNAPPLIED foot-gun… do NOT run it") |
| 3 | **Drops** — DB `projects` table (1 row, 0 API refs, ground truth), 2 backup tables (215+242 stale rows), `classes.kind` (single-valued 'group'), plaintext `students.token` | Data gone | Phase 6, last | Fresh snapshot + schema-diff + written rollback per CLAUDE.md Class-C gate; kind: remove from insert (:141)/select first, drop later |
| 4 | *(semi)* **`/projects` route swap** | Technically revertible, but instantly user-facing to 995 demo students; B1 (StudentBoard hardcodes Tiny's World) is unfixed anywhere | Phase 6, gated | Board lands on a teacher-only path first; swap only after StudentBoard reads real session/room context |
| — | **Already behind us:** `student_progress` composite PK | — | — | Ground truth Q1: "Phase C WAS APPLIED… The one-way door is behind us." Repo must codify this (012:71-73 still ships it commented out) |

Enforcement flips ([E'], [H'']) are one-line code reverts — reversible, but user-facing; they get soak gates, not door gates.

### 1.3 Independent early tracks (no dependencies, can ship day one, all pure code)

- **Wipe-guard** (CF-7): `ensureProject` before network (store.ts:1327-1329) + 500ms dirty autosave (store.ts:1665-1673) + destructive clear semantics (play.routes.ts:213-215/229, state.routes.ts:131-145) = deterministic wipe on failed first load. Must precede **any** new surface that prefetches lessons (board) or new sync path (profile) — they multiply the hole.
- **Admin gate on classroom create** (CF-8): rooms.routes.ts:116-117 accepts `type:"classroom"` from any invited teacher; handler :129-149 has no check; `isAdminEmail` (auth.ts:26-28) exists unused here. Gate **creation only** — `/lesson` and `/unlock` are the owning teacher's designed classroom controls (rooms.routes.ts:326-328; verifier correction on CF-8).
- **`/rooms` student route-guard** one-liner (mirror App.tsx:124's `/whats-new` pattern) **[unverified, minor]**.
- **audit_events silencing**: fire-and-forget insert on every progress autosave (state.routes.ts:154, play.routes.ts:236, rooms.routes.ts:496); 261,451 rows, zero readers (ground truth) **[write-path lines per progress auditor]**.
- **Phase2 extraction bucket**: gap-audit doc + errata, `.lab-mocha` CSS, LabBackdrop, labPersona, module art — clean adds, no route changes **[salvage auditor]**.
- **006c quarantine + Phase-C repo codification + PARKED.md fix** — docs/hygiene.

---

## 2. CANDIDATE 6-PHASE SEQUENCE

Every phase: independently shippable, expand/contract-safe, own gate, own rollback. House style throughout = the 012 pattern: code tolerates both schema shapes **before** any hand-applied SQL.

### Phase 1 — Guards & ground truth (code + docs only, zero schema, zero visible change)
**Absorbs:** CF-7, CF-8, CF-4 (create-gate portion).
**Contents:** wipe-guard (client: per-project hydrated flag gates the dirty-subscribe; server: refuse zeroing a non-empty row — cheapest form keys on the dormant `version` column, 006a:105-110, without enforcing it elsewhere); admin gate `type==='classroom'` on POST /api/rooms; `/rooms` student guard; silence the 3 progress-autosave audit writers + write the retention decision; quarantine 006c (header/rename so it can never be bulk-applied); codify applied Phase C in the migration record; PARKED.md flagship fix; extract phase2 salvage bucket; **write the ADRs: id-grammar freeze, D1 shape, D2 seam** (these are the Phase-2 entry gate).
**Gate:** typecheck+build; manual throttled-first-load test proves no wipe; grep proves no audit insert on autosave paths; the 3 live July classrooms unaffected.
**Rollback:** revert merge commit — everything is code.

### Phase 2 — Catalog becomes data (static-only; zero runtime behavior change)
**Absorbs:** CF-1 (root), CF-3 (groundwork); kills the `tiny-l10-capstone` dangling pointer (coding-fundamentals.json:145) **[unverified, major]**.
**Contents:** additive `ProjectSchema` fields (`course`, `module`, `order`, `gradeBand` normalized enum keeping `ageBand` as display, `audience: "demo"|"paid"`, `status`, `cover`); author tags on all 15 shipped lessons; generalize `data/modules/coding-fundamentals.json` into a validated registry **keeping prod's id space**; extend the proven `gen-concept-index.mjs --check` pattern into `catalog.generated.json` with bidirectional integrity (every module pointer resolves, every published lesson is in a module or explicitly demo, id==filename); register or explicitly park the 4 orphan JSONs.
**Gate:** `pnpm validate:lessons` + typecheck + build; **zero consumer diffs** — nothing reads the artifact yet.
**Rollback:** revert; no consumer, no risk. (Lenient parser strips nothing — old clients unaffected.)

### Phase 3 — Consumers + the server seam, in WARN mode
**Absorbs:** CF-1 (completion), CF-3, CF-4 (roster/archive type guards), CF-5 (warn half), CF-2 (seam half).
**Contents:** one PR per consumer swap onto the generated artifact — NewRoomDialog first (teacher-facing; today lists 5 of 15 with display-string courses, NewRoomDialog.tsx:16-23), then LandingPage audience filter (replaces `p.id.startsWith("tiny-")`, LandingPage.tsx:96) and ProjectWorkspacePage gates (:72, :81-88), then ModulePage / RoomDetail LessonSelector / RoomsListPage via `room.modules`; API imports `catalog.generated.json` (the new deliberate seam — feasible since Vercel bundles `api/index.ts` standalone, vercel.json:6-8); projectId existence validation **WARN-only** + canonicalize-on-write at POST /rooms (:142), /lesson (:345), /unlock (:368-371); server-side 403s for non-admin roster-add/archive on `type='classroom'` rooms (rooms.routes.ts:251-282, :310-324 — ADR-001 §2.5 says backend-managed roster); surface `module_id` in the list API (today omitted, :56) with a `coding-fundamentals` fallback for legacy rows.
**Gate:** warn-log soak shows zero legitimate rejections (legit clients already send only known ids: NewRoomDialog fixed list, LessonSelector module lessons); the 3 July classrooms + 794 demo rooms function unchanged; each swap PR individually revertible.
**Rollback:** per-consumer revert; the seam import is dead code if consumers revert.

### Phase 4 — Entitlements (the mission's operational core)
**Absorbs:** CF-2 (enforcement half), CF-5 (enforce flip), CF-8 (relaxation path: admin-gate → entitlement-gate).
**Contents:** M1 SQL (additive): `teacher_invites.courses text[] default '{}'` + `teacher_course_entitlements(teacher_id FK→teachers, course_id text, source, granted_by, granted_at, revoked_at, PK(teacher_id, course_id))`; **backfill grant-all** to the 120 existing teachers. M2 code: invite + invite-batch accept `courses[]` (grants ride the invite because ~100 invited teachers have no `teachers` row yet — 220 profiles vs 120 teachers, ground truth); `resolveTeacher` materializes grants at claim (auth.ts:75-90, made idempotent); `whoami` surfaces `courses[]`; checks **LOG-ONLY** on POST /rooms + /lesson + /unlock via the project→course map. Flip projectId validation warn→enforce (it soaked all of Phase 3). After entitlement log soak: M3 flip to 403 `course_not_entitled`. Plus the admin provisioning flow for classrooms (per the D4/ADR-001 §7 decision — currently classrooms are hand-made SQL rows; NewRoomDialog never sends `type`, :72-76).
**Gate:** SQL applied **before** code PR merges (hand-apply model); backfill verified (row count = 120 × live courses); log-only shows zero false denials across real teacher traffic; sandbox `/api/state` deliberately ungated (rehearsal is harmless; gating it pre-catalog risks lockouts).
**Rollback:** enforcement = one-line revert; tables are additive, no contract step ever required.

### Phase 5 — Progress infra that scales
**Absorbs:** CF-6; plus **[unverified, major]**: completedLessons mislabel (rooms.routes.ts:87-91 returns unlocked count; :231 hardcodes `completed: []`), RTP single-row PK, dormant idempotency/version, dead event types.
**Contents (in order):** (a) real completion derivation — expand: new API field derived from per-lesson `completed_at` (written by all three writers, read by none today), client migrates, contract: retire the mislabel; (b) bulk reads/rollups for cohort views (unblocks module progress UI); (c) server-side profile per D5 — additive `profile jsonb` + dual-write (localStorage + server) for a release **before** flipping reads, merge rules monotonic (xp=max, concepts=union; fixes the unrecoverable-XP trap where synced `xpAwardedTaskIds` blocks re-award, store.ts:1441/:905-920); (d) reliability trickle: idempotency header (middleware exists, 0 rows — client never sends it) → keepalive flush → retry → If-Match/version **last** (it changes failure modes); (e) **one-way door:** RTP PK swap — deploy project-scoped read (rooms.routes.ts:431-436) → fresh backup → hand-apply standalone PK swap → only then enable multi-lesson rehearsal; (f) emit the 7 dead event types alongside.
**Gate:** every code PR ships before its SQL and tolerates both shapes (the surviving 012 Phase-C playbook); backup verified before the PK swap; spend-cap code (limits.ts — "what actually stops abuse") touched last and behind its own review.
**Rollback:** code reverts throughout; PK swap has a written restore-from-backup rollback.

### Phase 6 — Board revival + irreversible cleanups
**Absorbs:** phase2 salvage blockers **[unverified]**; DB `projects` drop; backup-table drops.
**Contents:** rebuild `boardCatalog.ts` as a reader of `catalog.generated.json`; rebuild StudentBoard/ModuleDetailPage against real session context (fixes B1, B2/B4); mount per D4 — teacher path first, `/projects` swap only after the student board demonstrably reads student/room context; then the drops: DB `projects` table (stillborn — 1 row, 0 readers), both backup tables (fresh snapshot first; 215+242 rows stale vs 875 live), `classes.kind` (code-first removal from insert/select, then drop), plaintext token column only via a 006c-**replacement**.
**Gate:** board behind teacher-only route with the 995-demo-student path untouched; per-drop: fresh backup + schema-diff-vs-prod-empty + written rollback (CLAUDE.md Class C).
**Rollback:** board = route revert; drops = documented snapshot restore (a code rollback does NOT undo a drop — hence last).

**Cross-phase invariant:** Phases 1–4 never require a contract step; Phases 5–6 contain the only three one-way doors (RTP PK, drops, route swap), each individually gated.

---

## 3. THE DECISIONS ONLY SUNEET CAN MAKE

### D1 — Teacher entitlement shape (gap-audit D1; refined by strategy 03 §5)
| Option | Shape | Verdict |
|---|---|---|
| A | Columns on `teachers` | **Fails**: ~100 invited teachers have no `teachers` row at grant time (220 profiles vs 120 teachers, ground truth); no per-grant metadata; org migration = rewrite |
| B ⭐ | `teacher_course_entitlements(teacher_id, course_id, source, granted_by, granted_at, revoked_at)` + `teacher_invites.courses[]`, granted on invite, materialized at claim | **Recommended** — gap audit §4: "build B's shape, aiming at C"; survives the lazy-claim funnel; org layer additive later with no rewrite |
| C | `org_course_entitlements` on the org layer now | **Fails now**: layer is dormant (5 rows, zero code refs, 115/120 teachers orgless); conflates "org bought" with "teacher teaches" |
Note: strategy doc 03 §5 supersedes for **students** (learner×course enrollments eventually); this cycle's mission is teacher-onboarding checks → B now, enrollments later, both additive.

### D2 — Catalog seam: JSON vs DB
| Option | Verdict |
|---|---|
| A ⭐ Authored lesson JSON + module manifests + generated `catalog.generated.json`; API imports the generated artifact at build | **Recommended.** Deploy=merge ships content atomically with the engine; `validate:lessons` is the gate; api bundles standalone (vercel.json:6-8) so the import seam is clean |
| B Revive DB `projects` as the catalog | **Rejected**: stillborn (1 row, 0 API refs — ground truth); every lesson would add a hand-applied-SQL step and recreate drift |
| C Hybrid later | Acceptable future: one-way mirror seeded **from** the generated catalog if a real ops need arrives (publish-toggle without deploy, per-org pricing); never hand-maintained |
Companion call: **drop** the DB `projects` table in Phase 6.

### D4 — Board scope & mount (gap-audit D4 + B1)
| Option | Verdict |
|---|---|
| A Swap `/projects` to the board now | **Rejected**: B1 unfixed anywhere — StudentBoard hardcodes Tiny's World; 995 of 1043 students dead-end on first click, and deploy=merge makes that instant |
| B ⭐ Teacher-only mount first (new path or teacher-gated route); students keep LandingPage | **Recommended** — freely reversible, extracts the board's value where it works |
| C Rebuild StudentBoard on real session/room context, then swap `/projects` | The eventual path; sequence after catalog (Phase 2) + wipe-guard (Phase 1), land in Phase 6 |
Also under D4's umbrella: ADR-001 §7's open question — **who provisions classrooms** (admin-only script/UI vs entitled-teacher self-serve). Phase 4's provisioning flow needs this answered; recommendation: admin-only now (matches CF-8's gate), relax to entitled teachers once [H''] enforces.

### D5 — Learner identity (gap-audit D5)
| Option | Verdict |
|---|---|
| A ⭐ Student-scoped `profile jsonb` (on `students` or `student_profiles`) now; learner table later | **Recommended for this cycle** — fixes CF-6 (XP/badges/mastery localStorage-only, unrecoverable on device change) with an additive migration; forward-compatible (column moves to a learner table verbatim) |
| B Full learner-independent-of-class model now (strategy 08 D3 says "now, expand-only") | Bigger; only if Suneet wants one-child-two-courses **this** cycle. Gap audit: "Deferring is fine; deciding late is expensive" — A defers the table, not the decision |
| C Defer entirely | **Rejected**: CF-6 is a confirmed blocker for any paid-cohort reporting promise |

### D-hygiene — audit log & backup tables
- `audit_events` (261,451 rows, zero readers, +1 insert per autosave): ⭐ **stop writing on the 3 progress-autosave paths + add retention** (keep room-lifecycle audit). Alt: keep + build a reader — rejected, nothing consumes it; Alt: drop table — too aggressive.
- Backup tables (`student_progress_backup_20260706`, `student_progress_bak_013`): ⭐ fresh snapshot, then drop both in Phase 6. Alt: keep — they're already stale vs 875 live rows and mislead future introspection.

### D-org — org layer: revive or ignore
⭐ **Ignore this cycle.** 5 orgs / 5 memberships, zero application code reads or writes any of it (verified grep); the one-shot 006b backfill ran mid-June and never again. Do **not** hang entitlements on `org_memberships` (D1-C). Revive only when a real multi-teacher school customer signs — then `org_course_entitlements(org_id, course_id, seats)` is a pure additive union with the D1-B checks, no rewrite.

---

## 4. RISK REGISTER — the five most likely ways this breaks production

| # | Failure mode | Mechanism | Guard |
|---|---|---|---|
| 1 | **Enforcement flip locks teachers out mid-class** | projectId or course checks reject legacy ids — `classes.project_id` DEFAULT is `'robo-big-day-out-v2'` across 797 rooms, aliased read-side only (projectAlias.ts:15-18); or a teacher missing a grant hits 403 on room create | Every check runs through `canonicalProjectId`; WARN-mode soak (Phase 3) with log review before either flip; backfill-grant-all 120 teachers **before** [H'']; both flips are one-line reverts with deploy≈60s |
| 2 | **A new surface amplifies the first-load wipe** | Board prefetch or profile sync inherits the ensureProject-before-network + 500ms-autosave + destructive-clear chain (store.ts:1327-1329, :1665-1673; play.routes.ts:213-215) and mass-zeroes `student_progress` | Wipe-guard ships in Phase 1, before any new read surface exists; server additionally refuses zeroing a non-empty row from a client that never hydrated it |
| 3 | **Code/SQL order inversion under hand-applied migrations** | A merged PR assumes a column the SQL hasn't created (deploy=merge, no staging), or someone bulk-applies `006c` (its FK re-adds "would break classroom create + progress", 012:80-84) | House rule enforced per phase: SQL applied before the code PR merges, and code tolerates both shapes first (012 pattern); 006c quarantined in Phase 1; schema-diff-vs-prod after every hand apply |
| 4 | **RTP PK swap breaks teacher rehearsal** | The unscoped `.maybeSingle()` (rooms.routes.ts:431-436) throws/misreads the moment (room, teacher) has one row per lesson | Project-scoped read deployed **before** the SQL; fresh backup; standalone two-statement swap by hand, never 006c — the exact playbook that already survived student Phase C |
| 5 | **`/projects` swap dead-ends 995 demo students** | StudentBoard's hardcoded world (B1) replaces the working LandingPage student path in one merge | Board mounts teacher-only first (D4-B); swap gated on StudentBoard reading real student/room context, verified against a live demo token; documented instant route-revert |

**Standing meta-guard:** local `.env` points at production Supabase (CLAUDE.md §4) — all verification for Phases 1–3 is static (`typecheck`, `build`, `validate:lessons`, code review); nothing in this plan requires clicking through a locally-run app, and any phase that seems to is the signal to stand up staging first.