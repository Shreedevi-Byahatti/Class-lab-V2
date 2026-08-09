# Platform Foundations — live status

**Live dashboard:** https://claude.ai/code/artifact/49cb84b2-72df-415a-bc27-060111409521
(redeployed from `dashboard.html` each time this file changes.)

Canonical status source. The visual dashboard is generated from this file; keep this
current and redeploy the dashboard. Last updated: 2026-08-07.

**Branch:** `agent/platform-foundations` (off prod `7417044`) · **Prod safety:** GREEN —
nothing deployed (deploy = merge; only Suneet merges). Two SQLs applied to prod so far
(016 flags, 017 security) are both service-role-transparent — no effect on a live class.

**Direction (2026-08-08):** build the spine **in order** — P1 guards → P2 catalog-as-data →
P3 Projects page (real data, on staging) → P6 entitlements → P7 progress+evidence → P8 identity.
Identity model locked **learner-centric** ([ADR-004](adr/ADR-004-learner-centric-model.md)).
Projects-page design build rendered on real data (artifact). **P1 is now ACTIVE.** The one item
pending on Suneet: **land P0** (push + merge the rails) — rails-before-features.

## Overall
- **Phases:** 10 (P0–P9). **Done:** 0 · **In progress:** 2 (P0, P5) · **Pending:** 8.
- **P0 build steps:** 6 of 6 built. Remaining for P0 = 2 Suneet actions (canary SQL + push/merge).
- **Cycle groundwork:** ground truth, audit, architect critique, 6-expert ruling, 3 ADRs,
  north-star, envelope measurement — all done. One security leak found + fixed live.

## PENDING ON SUNEET (nothing blocks my building)
1. ~~Canary-tagging SQL~~ — DROPPED: canary exclusion is ID-based (no prod write; `students.type` has a demo|paid CHECK).
2. **Review + merge [PR #73](https://github.com/loadingpeacefully/class-lab/pull/73)** — pushed + open;
   P0 rails + **all 6 P1 guards**; **both adversarial reviews SAFE TO MERGE**; **CI gates ✅ green**;
   merge = deploy → **after class**. Only you merge. (The merge itself needs no SQL.)
3. **After merging, hand-apply `api/migrations/019_audit_events_hygiene.sql`** (index + retention
   delete — staging-rehearsed), then `vacuum (full, analyze) public.audit_events;` — reclaims ~146 MB.
   The only prod SQL.
4. **Run the read-only Phase-C verify SELECT** (safe anytime — SQL in chat / STATUS 1.6).
5. **Confirm the gate:** treat "after class hours" as the default for any prod write? (proposed)

---

## Phases

### P0 · Release rails — CODE-COMPLETE (6/6 built)
Make everything after this observable, testable, reversible.
- [x] 0.1 Measure (read-only) — v2-slug risk measured to zero; canary ids designated · `3e2b4b8`
- [x] 0.2 CI — first-ever CI: typecheck+build+validate+playtests on every PR · `3e2b4b8`
- [x] 0.3 platform_flags — rollback lever: migration 016 + TTL reader (tests) + flip.mjs · `9f1d25b` `e47433e`
- [x] 0.4 Policy sink — logPolicy + policy-log.mjs + heartbeat; proven on staging · `3b1c249`
- [x] 0.5 smoke.mjs — read-only prod-safe + canary --write, ID-based guard (proven on staging)
- [x] 0.6 Authorization matrix (fail-closed) — ownership already sound everywhere · `212feb0`

### P5 · Staging + rehearsal rig — IN PROGRESS (parallel with P0)
- [x] P5.0 staging live — `class-lab-staging`, Tokyo (=prod), 4/4 creds verified
- [x] partial bootstrap — platform_flags + audit_events created on staging (used to prove 0.3/0.4)
- [ ] full bootstrap chain from zero (retires the fresh-apply-fails debt)
- [ ] seed-staging.mjs (prod-like scale) · rehearsal playbook
- [ ] first rehearsed hand-apply = the A6.3 id backfill

### P1 · Guards — ACTIVE (planned 2026-08-08) — "nothing breaks while we build the spine"
- [x] 1.1 **Wipe-guard** — **DONE** (branch `2d927cf`; test 5/5 + typecheck + build). Hydration-gate in
  `client/src/lib/wipeGuard.ts`: a project persists to the server only after `loadProject()` settles
  this session; `resetProject()` bypasses via reset-intent. Enforce-on (provably safe — blocks only
  pre-hydration saves); runtime kill-switch would need the P4 client-config seam, rollback = revert.
- [x] 1.2 **Admin-gate classroom creation** server-side (CF-8, D4) — **DONE** (branch `77d2f9d`; api
  tests 15/15). `classroomCreateGate` in POST /rooms: non-admin + `type=classroom` → `logPolicy`
  always + 403 when `CLASSROOM_CREATE_ADMIN_ONLY` is on. Seeded **OFF** (016) → **log-only today**,
  flip to enforce (D4 permanent). Demo flow + admin callers untouched. **Flip prereq (adversarial
  review #7):** set `ADMIN_EMAILS` in the API prod env *before* enabling the flag — enforce is
  fail-closed, so an empty admin list would 403 all classroom creation.
- [x] 1.3 **/rooms student guard** (N4) — **DONE** (branch `a270458`; typecheck+build). `/rooms` and
  `/rooms/:roomId` bounce play-token sessions to `/` (matches the `/whats-new` guard); the API was
  already teacher-gated (`requireAuth`), so this is client defense-in-depth.
- [x] 1.4 **audit_events cleanup** — **DONE (branch)** `20918d9`. Silenced the 3 autosave writers
  (state/play/rooms upserts); migration `019` = `(action, at)` index + retention-delete of the 3
  reader-less actions. **Rehearsed on staging: PASS** (noise=0, forensics + policy kept, index made).
  Prod: hand-apply `019` + `vacuum (full, analyze)` **after class** — reclaims ~146 MB.
- [x] 1.5 **projectId rider** — **DONE** (branch `e4eff77`). The one live event (`quiz_answer`) already
  carries `payload.projectId`; state is per-project by key. Codified the event contract in `EventBody`
  so P7's future events MUST include it. No premature column migration (that's a P7 decision).
- [x] 1.6 **Migration-drift cleanup** — **DONE (branch)** `8d67add`. `006c` quarantined (DO-NOT-APPLY
  banner — it's a bulk-apply foot-gun); Phase-C codified in the 012 drift note. Phase-C re-verify is
  the read-only SELECT for you (safe anytime).

**P1 status: 6 of 6 built on the branch.** The two that touch prod (1.4 SQL, 1.6 verify) batch with
the merge — see PENDING ON SUNEET.

Risk to live app: **LOW** — additive guards behind warn-first flags, storage-only cleanup, an
already-on admin flag; every prod SQL staging-rehearsed first (new rule); nothing merges without review.

### P2 · Catalog becomes data (+ concept graph) — PENDING
Schema fields (course/module/order/gradeBand/audience/status/cover) · tag 15 lessons ·
`catalog.generated.json` + accessor seam · **concept graph** (ids, prereq edges, item→concept).

### P3 · Client consumers (no foot-gun) — PENDING
Audience policy (a) decided · swap LandingPage/workspace/ModulePage/LessonSelector/NewRoomDialog
onto the accessor · first visible win: full catalog grouped by course.

### P4 · Server seam + WARN mode — PENDING
API imports catalog · projectId existence + canonicalize (warn-only) · roster/archive 403s ·
heartbeat-authenticated soak.

### P6 · Entitlements — PENDING
teacher_course_entitlements + courses[] on invites · backfill grant-all 120 · log-only →
enforce · admin provisioning flow.

### P7 · Progress truth + evidence — PENDING
Real completion (retire unlocked-as-completed) · rollups · typed student_events +
**evidence events** (concept/item/result/independence).

### P8 · Learner profile + reliability — PENDING
profile jsonb (conservation-correct, atomic server merge) · per-concept strength ·
reliability trickle · RTP PK swap (one-way door #2).

### P9 · Board revival + cleanups — PENDING
boardCatalog as accessor reader · StudentBoard on real session · teacher-only mount →
/projects swap · token-drop sequence + backup/table drops (one-way door #3).

---

## Decisions locked
D1 entitlement table · D2 accessor-seam catalog · D4 admin-only classrooms (permanent) ·
D5 profile-now/learners-on-trigger · D-hyg audit sink+retention · D-org ignore.
ADR-003 amended: XP ledger-derived (conservation), atomic server merge.
**D6 learner-centric identity (2026-08-08, ADR-004)** — identity/type/entitlements/progress live on
the learner, not the classroom; supersedes ADR-001's classroom-fixed rule (keeps its lock enforcement).

## One-way doors
1. Id grammar — FROZEN (ADR-001) · 2. RTP PK swap — P8 · 3. Drops — P9 · 4. /projects swap — P9.
Already behind us: student_progress composite PK.

## Change log
- **v1** — 6 phases (first plan).
- **v2** — architect critique: unobservable soaks, wipe-guard would break resetProject, no
  post-release testing, no staging rehearsal → 10-phase lifecycle + staging + flags + canary.
- **v3** — 6-expert ruling (41 attacks, 8 confirmed, 0 refuted; clean-room reproduced the
  spine): false env-flip rollback → platform_flags lever; token drop sequenced; P3 audience
  foot-gun; XP conservation; heartbeat soaks; A6/A7/A8; north-star wired (concept graph P2,
  evidence P7, per-concept strength P8).
- **Execution** — staging live; **security: anon-key leak on 3 tables found + fixed (017,
  applied+verified)**; finding: audit_events is 89% of the DB; P0 0.1–0.4 built.

## Key findings
- Phase C composite PK already applied — the scariest migration is behind us.
- audit_events = 146 MB = 89% of the DB, reader-less → P1 cleanup reclaims it.
- Paid types half-exist (classes.type 794/3, students.type 995/5).
- Prod: Pro, Tokyo, healthy; Realtime cap 500 (~20 concurrent classes).
