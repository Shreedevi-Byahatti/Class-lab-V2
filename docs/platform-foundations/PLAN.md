# Platform Foundations — the plan (v3, consolidated)

> **⚠️ SUPERSEDED IN PART (2026-08-09).** P0–P2, the invariants, one-way doors, and ADRs below all
> **stand**. But the **forward phases (P3 grade-filter, P4, P6 entitlements+pricing) are replaced by
> the approved v5 plan** — the single live checklist is **[STATUS.md](STATUS.md)**. Key changes:
> pricing / SKU / checkout / school are **out of scope** (a separate BrightCHAMPS platform); the model
> is *concept = invariant objective, grade/modality/difficulty = delivery tags* (concept ids kept
> separate); the active slice is **P5-app → P2.1 → P3.1 → P3.2, staging-first**.

**Date:** 2026-08-07 (v3 after the six-expert adversarial review) · **Branch:** `agent/platform-foundations` (prod HEAD `7417044`)
**Inputs:** live-DB ground truth ([00](00-db-ground-truth.md)) · 14-agent code audit ([01](01-audit-synthesis.md)) ·
architect critique ([02](02-architect-critique.md)) · **six-expert review + judge's ruling ([03](03-expert-review.md):
41 attacks, 8 confirmed, 0 refuted, verdict "v2 AMENDED materially")** · [NORTH-STAR.md](../NORTH-STAR.md).

**v2 → v3 in one line:** same spine (independently reproduced by a clean-room designer — see the
proof dossier in [03](03-expert-review.md) §4); amendments A1-A8/B1-B4 applied — a real rollback
lever replaces the false env-flip claim, the token drop is sequenced, P3's audience foot-gun is
closed, ADR-003's XP merge is made conservation-correct, soaks are heartbeat-authenticated, the
id backfill is measured-then-finished, the platform envelope is measured — plus the three
north-star requirements (concept graph in P2, evidence events in P7, per-concept strength in P8).

---

## 0 · What we are doing, and why

ClassLab today sells and teaches through one funnel (demo room → demo lesson); paid classrooms,
courses, modules and entitlements exist only as fragments. This cycle builds the platform spine:

1. **Catalog as data** behind one frozen accessor ([ADR-002](adr/ADR-002-catalog-architecture.md)) —
   now carrying the **concept graph** (north-star commitment 1).
2. **Demo vs paid enforced server-side**, not implied by JSX.
3. **Teacher course entitlements** granted on invite, checked at every teacher operation
   (classroom *creation* stays admin-only permanently, per D4).
4. **Progress truth + evidence** — real completion, typed **evidence events** (north-star
   commitment 2), a durable conservation-correct learner profile
   ([ADR-003](adr/ADR-003-learner-identity.md), amended per [03](03-expert-review.md) A4).
5. **The board revived** on the spine.

Catalog first is topological order, not preference — proven twice: no course field exists
anywhere (schema.ts:1064-1131; ground truth), and a clean-room designer reproduced the same
sequence blind ([03](03-expert-review.md) §1).

## 1 · Rules of engagement

- **Deploy = merge to prod; staging is built in parallel with P0 (B1); SQL applied by hand.**
- **NO prod SQL without a staging rehearsal first — every time, even a 5-row update.** (Learned the hard way 2026-08-07: a hand-written canary UPDATE hit a CHECK constraint in the prod SQL editor; it rolled back harmlessly, but rehearsing on staging would have caught it before it reached Suneet.)
- **012 pattern is house law:** code first, tolerant of both shapes; SQL after; contract a
  phase later (survived Phase C in this exact database).
- **Warn before enforce, into a durable sink** (`audit_events`, indexed + retention per A5) —
  and every soak is **heartbeat-authenticated**: a synthetic `policy.heartbeat` via a canary
  request must be present in the sink for a soak day to count. A dead sink is indistinguishable
  from a clean soak otherwise; gate = *heartbeat present AND zero warns over a defined
  denominator* (window + minimum event count, stated per soak).
- **Real rollback levers, with honest latencies (A2):** enforcement flips live in a
  **`platform_flags` Supabase table read through a ~30s in-instance TTL cache** — flipped only
  via `scripts/flip.mjs`, which records a `policy.flag.flip` row and auto-runs smoke. True
  fallbacks: git revert → redeploy (~30-60s+); Vercel promote-previous-deployment (~seconds,
  whole-deployment, with its auto-deploy-disable side effect noted). **Env vars are NOT a
  rollback lever** — Vercel applies env changes only to *new* deployments (their docs, verbatim
  — the v2 claim was false). Caution: do not copy the `ADMIN_EMAILS` module-scope-Set pattern
  (auth.ts:19-24) onto the flag store — per-instance freeze bug.
- **Flags:** `CLASSROOM_CREATE_ADMIN_ONLY`, `PROJECTID_ENFORCE`, `ENTITLEMENT_ENFORCE`,
  `WIPE_GUARD_ENFORCE` — all in `platform_flags`, default off (except the admin gate: on).
- **Post-release is real:** `scripts/smoke.mjs` after every merge — read-only asserts + writes
  scoped to the canary fixtures (`type='test'`, metrics-excluded structurally).
- **Fail-closed authorization:** the P0 authorization matrix (B2) makes every route × principal
  decision explicit; any TBD cell ships closed. Bulk/rollup queries (P7) get special review —
  they cannot use `ownedRoom` and one missing `teacher_id` filter is a cross-tenant child-data
  leak under the service-role key.
- **`agent/*` branches, one PR per phase or sub-step, only Suneet merges.**

## 2 · What is true today

See [00](00-db-ground-truth.md). Headlines: Phase C composite PK **already applied** (875 rows);
paid types half-exist (`classes.type` 794/3 · `students.type` 995/5 · 43 nulls); stillborn DB
catalog (1 row, 0 readers); dormant org layer; `audit_events` 261k write-only; plaintext
`students.token` alongside hash columns; no CI of any kind; 8 confirmed code-audit findings
CF-1..CF-8 ([01](01-audit-synthesis.md)).

## 3 · One-way doors

| # | Door | When | Guard |
|---|---|---|---|
| 1 | Id grammar | done — [ADR-001](adr/ADR-001-id-grammar.md) | Live id space frozen; tombstone rule (B3): the validator fails if an id ever *disappears*; server existence checks are status-blind so historical rooms never break |
| 2 | `room_teacher_progress` PK swap | P8 | Scoped read first → staging rehearsal → backup → standalone hand-apply |
| 3 | Drops (DB `projects`, 2 backups, `kind`, plaintext token) | P9, last | Class-C gate per drop; **token drop follows the A1 four-step sequence** (below) |
| 4 | *(semi)* `/projects` route swap | P9, gated | Teacher-only mount first; swap after a staged + canary demo-token walk |

## 4 · The ten phases (P5 runs in parallel with P0)

Format: **Meaning · Entry · Develop · QA · Release · Post-release · Rollback.**

---

### P0 · Release rails ∥ P5 — *make everything after observable, testable, and reversible*
- **Entry:** plan approved.
- **Develop:** canary fixtures (`type='test'`, ids documented, metrics-excluded) ·
  `scripts/smoke.mjs` · **`platform_flags` table + TTL-cached reader + `scripts/flip.mjs`**
  (A2) · policy-sink writer util + `scripts/policy-log.mjs` reader + **heartbeat protocol**
  (A5) · **authorization matrix** (B2) — every route × {ownership, admin, entitlement,
  owner-filter} with TBD = fail-closed · **platform-envelope measurement** (A7): prod tier,
  `pg_total_relation_size` per table, peak Realtime connections — *if prod is on Free, the
  Pro upgrade (~$25/mo) is decided here: the 200-connection Realtime cap ≈ 8 concurrent
  25-kid classes and is reachable today* · **CI** (GitHub Actions: typecheck, build,
  validate:lessons, harnesses on every PR — none exists today) · A6.1: run 005's verify
  query so the legacy-slug distribution is a number, not an inference.
- **QA:** smoke dry-run; flag reader unit tests (incl. cache-expiry behavior).
- **Release:** one PR (+ one additive SQL for `platform_flags`, hand-applied first).
- **Post-release:** smoke green; heartbeat visible in policy log; envelope numbers appended
  to [00](00-db-ground-truth.md).
- **Rollback:** revert; the flags table is inert without readers.

### P5 · Staging + rehearsal rig — *in parallel with P0* (B1, the challenger's adopted diff)
- **Develop:** staging Supabase (Suneet: ~15 min on day one) · corrected bootstrap chain from
  zero (retires the fresh-apply-fails debt) · `seed-staging.mjs` at prod-like scale ·
  rehearsal playbook (incl. "unpause staging" — free projects pause after 1 week idle) ·
  **first rehearsed hand-apply = the A6.3 id backfill** (collision-safe rerun of 002 +
  `array_replace` on `unlocked_projects` + merge v2 orphan twins + drop the legacy column
  DEFAULT) — the ideal low-stakes rehearsal, and it stops P7/P9 baking alias sites in forever.
- **Gate for everything P6+:** "staging green" is unchanged as the hard entry for all
  remaining SQL. P1's guard, P3's UI, and P4's canonicalizer additionally get **clicked on
  staging** before their prod merge — v2 shipped them unclicked; that ends.
- **Rollback:** n/a (prod untouched).

### P1 · Guards — *stop the live risks before anything new touches them*
- **Entry:** P0 merged.
- **Develop:** wipe-guard (resetIntent + hydration-echo; enforce flag off → warn) · admin
  gate on `type:"classroom"` (flag on, permanent policy) · `/rooms` student guard · silence
  the 3 audit autosave writers **+ retention delete for non-policy rows + the missing
  `(action, at desc)` index on audit_events** (A5) · **A8 rider: add `projectId` to the
  server's own `session_open`/`ai_call` event inserts** — every day of delay writes rows
  that can never become an xAPI statement · 006c quarantine · Phase-C codification ·
  PARKED.md fix · phase2 salvage extraction.
- **QA:** guard unit tests (reset-intent / stale-echo / no-echo); clicked on staging.
- **Release:** one PR; wipe-guard warns only.
- **Post-release:** heartbeat-authenticated soak; canary reset walk; zero false wipe-warns
  over the stated denominator → `flip.mjs WIPE_GUARD_ENFORCE on`.
- **Rollback:** flag flip (real one, via platform_flags) or revert.

### P2 · Catalog becomes data — *the spine exists, now carrying the concept graph*
- **Entry:** **B3 half-day semantics gate**: lock the curriculum>course>module>lesson
  taxonomy with every live string assigned a level; **name the entitlement unit** (P6
  freezes it into `course_id` — today "course" means three different things across live
  artifacts); tombstone rule into the validator; accessor v1 signatures enumerated from the
  five consumers' actual reads, **getters over a swappable snapshot** (keeps the sync→async
  door open).
- **Develop:** additive ProjectSchema fields (course, module, order, gradeBand, audience,
  status, cover) · tag all 15 lessons · module registry on the live id space ·
  **concept graph in the artifact** (north-star): concept ids under ADR-001 grammar,
  prerequisite edges, lesson→concepts and item→concept mappings; integrity checks extend to
  the graph (no dangling concept, no cycle) · `catalog.generated.json` + accessor modules ·
  import-rule enforcement in the validator.
- **QA:** validate:lessons with graph checks; zero consumer diffs.
- **Release:** one PR; zero runtime change. **Rollback:** revert (no consumers).
- **Post-release:** smoke unchanged-green; artifact reviewed.

### P3 · Client consumers — *the full catalog, without the foot-gun* (A3)
- **Entry:** P2 merged · **audience policy decided** — default **(a): demo rooms carry only
  `audience='demo'` lessons** (picker = `lessonsFor({audience:'demo'})` from day one; the
  full 15-lesson picker lands as this phase's LAST swap, after the workspace gates read the
  audience field). Alternative (b) — teachers may trial paid lessons in demo rooms — flips
  both client gates to room-driven *before* widening the picker. *(v2's version shipped a
  picker offering lessons no demo child could open — in the sales funnel.)*
- **Develop:** swaps in order: LandingPage audience filter (kills the `tiny-` prefix hack) →
  ProjectWorkspacePage gates → ModulePage/LessonSelector/RoomsListPage → NewRoomDialog last.
- **QA:** per-swap snapshot; clicked on staging.
- **Release:** small PRs. **Rollback:** per-PR revert.
- **Post-release:** smoke asserts the *chosen policy* (under (a): paid lessons ABSENT from
  demo pickers) **+ one cross-surface walk: create a demo room per picker option, walk a
  canary demo token into it.**

### P4 · Server seam + WARN mode
- **Entry:** P2; P3 may trail.
- **Develop:** API imports the catalog · projectId existence + `canonicalProjectId` warn-only
  on POST /rooms, /:id/lesson, /:id/unlock **and the kid-facing paid-lock compare at
  play.routes.ts:146** (A6.2) · roster/archive 403s behind a flag · `module_id` in the list
  API with legacy fallback.
- **QA:** canonicalizer unit tests over the measured slug distribution (A6.1); staging click.
- **Release:** one PR; enforcement off.
- **Post-release:** heartbeat-authenticated soak with a stated denominator; the 3 classrooms +
  794 demo rooms unchanged in smoke.
- **Rollback:** flag/revert.

### P6 · Entitlements — *the operational core*
- **Entry:** P4 soak clean · staging green · A6.3 backfill done (so entitlement rows key on
  canonical ids only).
- **Develop:** SQL rehearsed on staging: `teacher_invites.courses text[]` +
  `teacher_course_entitlements` (**PK(teacher_id, course_id)**; grant-history rule on
  re-grant after revoke stated; caching policy stated with its revocation latency — B4) ·
  backfill grant-all ×120 · invites accept `courses[]`; claim materializes (pending old
  invites: grant-all) · `whoami` surfaces courses · log-only checks on the three routes ·
  admin provisioning flow (sets `students.type='paid'` on every insert path) · flip
  `PROJECTID_ENFORCE` (soaked since P4). **Stated explicitly:** revocation stops *new*
  unlocks; it never retracts `classes.unlocked_projects` — children mid-course keep playing.
- **QA:** staging end-to-end (invite → claim → grant → create → 403); unit tests.
- **Release:** SQL (hand, rehearsed) → code PR → flags off.
- **Post-release:** backfill verified (120 × live courses); deny-log soaks clean →
  `ENTITLEMENT_ENFORCE on`; smoke: entitled path + deliberate 403.
- **Rollback:** flag flip; tables additive.

### P7 · Progress truth + evidence — *"completed" means completed; evidence starts accruing*
- **Entry:** P4 seam; A6.3 done (canonical ids in new rows).
- **Develop:** expand: completion derived from per-lesson `completed_at` → client migrates →
  contract: retire the unlocked-as-completed mislabel · bulk rollups (owner-filter reviewed
  per B2 — the cross-tenant-leak query) · `report-cohort.mjs` · **A8 in full:** per-type Zod
  discriminated union on `student_events` requiring canonical `projectId` (+`taskId` at task
  grain); server-side `task_complete`/`project_complete` beside the `completed_at` work;
  the client five via existing `apiPlayEvent` · **north-star evidence events:** typed
  (child, concept_id, item_id, result, independence: clean|hinted|guessed, latency) — the
  mastery engine's fuel starts accumulating now.
- **QA:** derivation tested over fixtures incl. 43-null + legacy-slug cases; event-shape
  golden tests.
- **Release:** expand → migrate → contract, three small PRs.
- **Post-release:** smoke canary completion counts; cohort report eyeballed.
- **Rollback:** per-PR revert; both fields live through the window.

### P8 · Learner profile + reliability — *durability with conservation, then the PK door*
- **Entry:** P1 guard enforced · staging green.
- **Develop:** profile envelope per **ADR-003 as amended (A4)**: merge executes
  **server-side in one atomic SQL statement** (`merge_profile(student_id, incoming)`); XP is
  **ledger-derived** — award-source event-ids unioned (quiz keys exist; mint keys for the
  two unguarded bonus sites), xp = derived sum, never per-device max · **per-concept
  evidence strength** in the envelope (north-star) · sync sends **deltas/slimmed blobs**
  and stops double-storing blocks in columns + `extra` (A7) · reliability trickle:
  idempotency header → keepalive flush → retry → version/If-Match last · **door #2:** RTP
  scoped read → staging rehearsal → backup → standalone PK swap → multi-lesson rehearsal.
- **QA:** property tests for **convergence + conservation over two-site interleavings**
  (replacing v2's monotonicity-only); PK swap rehearsed with timing.
- **Release:** SQL → dual-write → read-flip → reliability → PK swap → rehearsal feature.
- **Post-release:** smoke: device-swap walk with **xp exactly conserved** (not merely
  non-decreasing); RTP per-lesson rows verified.
- **Rollback:** read-flip revert keeps dual-write; PK swap has the drilled restore.

### P9 · Board revival + irreversible cleanups
- **Entry:** P3 done · P7 rollups live · staging green.
- **Develop:** boardCatalog as accessor reader · StudentBoard/ModuleDetail on real session
  context (fixes B1-the-gap) · teacher-only mount · `/projects` swap after staged + canary
  walks · **the A1 token-drop sequence, in order:** (1) stop writing plaintext
  (rooms.routes.ts:31); teacher redisplay switches to `token_prefix` + regenerate-to-reveal
  — **founder sign-off required: regeneration invalidates bookmarked links**; (2) remove
  `token` from the three SELECTs; (3) verify 100% `token_hash` coverage across all rows,
  then delete the playAuth plaintext fallback; (4) only then the hand-applied drop · then
  the other drops (DB `projects`, 2 backups, `kind`), each staging-rehearsed with snapshot +
  schema-diff + written rollback.
- **QA:** board clicked on staging; 1366×768 pass; drop rehearsals timed.
- **Release:** board PRs → gated swap → drops last, one hand-apply each.
- **Post-release:** smoke + canary student walk; per-drop schema-diff; demo path verified
  unchanged until the swap, then verified swapped.
- **Rollback:** route revert; drops restore from drilled snapshots.

---

**Cross-phase invariants:** only P8/P9 contain one-way doors · every enforcement is a
`platform_flags` flip that soaked behind a heartbeat-authenticated gate · every hand-apply
rehearsed on staging first · CI runs every gate on every PR.

## 5 · Decisions

D1 entitlement table · D2 accessor seam · D4 admin-only classrooms (permanent) · D5 profile
now/learners-on-trigger — all stand. **ADR-003 amended** (A4): merge is atomic server-side;
XP is ledger-derived (conservation), not max-merged. ADR-002 refined (B3): accessor getters
over a swappable snapshot. [NORTH-STAR.md](../NORTH-STAR.md) commitments 1-2-3 are wired into
P2/P7/P8.

## 6 · Open confirmations

1. **Approve v3** as the working plan (v2 + ruling amendments + north-star wiring).
2. **Staging on day one** (B1): Suneet creates the Supabase project (~15 min) in parallel
   with P0.
3. **Canary policy** (from v2, still open): smoke may write to the named `type='test'`
   fixtures post-release.
4. **P3 audience policy:** default (a) — demo rooms show only demo lessons. Confirm or
   choose (b) (teachers may trial paid lessons in demo rooms).
5. **Supabase tier** (A7): if the measurement finds prod on Free, approve the ~$25/mo Pro
   upgrade (the Realtime connection cap is reachable today).
6. **P9 token UX** (A1, can wait until P9): regenerate-to-reveal replaces plaintext
   redisplay; old bookmarked links invalidate on regeneration.

## 7 · Risk register (v3)

1. **Enforcement locks teachers out** → canonicalize everywhere (incl. play.routes.ts:146) ·
   heartbeat-authenticated soak with stated denominators · backfill-first · platform_flags
   flip (true fallbacks: revert ~30-60s; promote-previous ~seconds).
2. **New surface amplifies the wipe** → P1 guard enforced before P8's write path; P9 gated.
3. **Code/SQL inversion** → per-phase rule + staging rehearsal + schema-diff; 006c quarantined.
4. **Soak passes vacuously** *(new, A5)* → heartbeat requirement; sink writer awaits inserts
   on policy paths; retention + index keep the sink queryable.
5. **RTP PK swap breaks rehearsal** → scoped read, rehearsed swap, drilled restore.
6. **`/projects` swap dead-ends demo students** → teacher-only mount, staged+canary walks,
   instant route revert.
7. **Canary pollution** → `type='test'` structural exclusion.
8. **Platform envelope, not architecture, binds first** *(new, A7)* → measured in P0; tier
   decision made consciously; Realtime cap watched.

## 8 · Deliberately out of scope

Org revival · student×course enrollments · lesson content (math demos parked) ·
payments/billing · revocation admin UI (script-only) · mastery engine, teacher cockpit,
adaptivity (horizons H1-H3 in [NORTH-STAR.md](../NORTH-STAR.md) — enabled by this cycle,
built in the next).
