# ADR-004 — Learner-centric identity, entitlements & mapping

**Status:** Accepted 2026-08-08 (decision by Suneet).
**Supersedes:** the identity/mapping assumptions of [ADR-001](../../paid-experience/adr-001-paid-classrooms.md) (July).
**Builds on:** [ADR-003](ADR-003-learner-identity.md) (learner identity/profile) · [ADR-002](ADR-002-catalog-architecture.md) (catalog-as-data).
**Independently motivated by:** the phase2 Projects design's own 46-gap audit, finding **R7** ("one student
hard-wired to one class → the same child in two courses = two identities").

## Context

July's ADR-001 designed the paid model **classroom-centric**: a student's `type` is *"set at creation,
never mixed within a room,"* and all curriculum mapping lives on the `classes` row
(`classes.module_id`, `classes.unlocked_projects[]`). The learner inherits everything from its room and
cannot exist without one (`students.class_id` is `NOT NULL`; an orphaned student cannot even log in —
`api/_utils/playAuth.ts:74-77`).

The product's six end-state goals cannot be built on that assumption. Four of them directly contradict it:

| Goal | Conflict with ADR-001 |
|---|---|
| 2 · Convert demo→paid **keeping the same student id**, progress intact | `type` is immutable at creation; model is a non-crossing parallel |
| 3 · Map a **grade's** curriculum to a learner so its modules auto-map | mapping lives on the classroom, not the learner; `grade` is never a mapping key |
| 4 · Mapping works **without a classroom** (mapped-but-locked) | `module_id`/`unlocked_projects` are columns on `classes`; no class → no mapping |
| 5 · **Per-course** teacher *and* student roles (coding teacher sees only coding) | no subject/course-scoped role exists anywhere |

## Decision

**The learner is the durable entity.** Identity, type, entitlements, and progress belong to the learner
and persist across classrooms, courses, and time. A **classroom becomes an optional unlock container +
teacher assignment** — not the owner of identity or curriculum mapping.

### Invariants (these replace ADR-001's identity rules; its *enforcement* rules are retained)

1. **Stable id for life.** A learner's id is never re-minted. demo→paid is a `type` flip + an entitlement
   grant **on the same id**, with progress preserved (Goal 2). Done only via an **audited, guarded
   conversion path** (`policy.learner.convert` into `audit_events`), never a free `UPDATE`.
2. **Entitlement ≠ enablement.** Mapping a `(course, grade)` to a learner auto-derives the entitled
   modules/lessons (Goal 3). Entitlement can exist with **no classroom** — the learner then sees those
   lessons **visible-but-locked** until a teacher/context unlocks them (Goal 4).
3. **The classroom, when present, is where a teacher unlocks.** This *keeps* ADR-001's good rule — a paid
   learner *"SEES the whole curriculum but only PLAYS unlocked lessons,"* enforced server-side. What
   changes is only *where mapping lives* (learner, not class).
4. **Per-course scope for both roles.** Course entitlements gate what a teacher provisions/sees and what a
   learner is mapped to (Goal 5). Teacher grants live in the D1 entitlement table (`teacher_course_*`);
   learner grants are the learner-side entitlements.
5. **Progress is the learner's**, per-lesson + per-task (Goal 6), independent of any classroom, so it
   survives class changes and demo→paid conversion.
6. **Retained from ADR-001 (unchanged):** server-side lock enforcement (`403` on locked play),
   backend-managed rosters (teacher cannot add students to a `type=classroom` room), one-way unlock.

## Schema implications (expand/contract, sequenced into the phases — no big-bang)

- `students.class_id` → **nullable** (expand: additive; a learner can exist without a class). *This is the
  map-without-classroom enabler.* Contract/tighten later only if ever justified.
- **D1 entitlement tables** (P6): learner course entitlements + `teacher_course_entitlements`, course-grain,
  behind `ENTITLEMENT_ENFORCE` (log-only → enforce), per the plan's fail-closed default.
- `students.type` stays `demo|paid` but becomes **mutable via the guarded conversion path** (Invariant 1) —
  not the ad-hoc SQL that the CHECK constraint (correctly) rejected on 2026-08-07.
- **Enablement/unlock state:** stays on the classroom when present; for classroom-less learners it lives on
  the entitlement/enablement record per `(learner, lesson)`.
- **Catalog** (P2): projects gain `course / module / order / gradeBand / audience` (ADR-002 accessor seam)
  so `(course, grade) → modules` is data, not id-naming convention.

## Consequences

- **Enables all six goals** on one coherent model; removes the R7 "two identities" bug.
- **Cost:** more moving parts than classroom-centric (entitlement layer, conversion path, nullable FK).
  Mitigated by expand/contract sequencing and the existing flag/rollback rails (P0).
- **One-way-door notes:** `class_id` nullable is expand-safe. The demo→paid conversion path must be
  **audited + reversible**; ship it log-only first. `students.type` mutation is now allowed but *only*
  through the guarded path.

## Phase mapping

- **Goal 1 (Projects page):** P2 (catalog) + P3 (client) — the visible spine. Interactive design build
  rendered on real data 2026-08-08 (`scratchpad/projects-page-mock.html`; artifact published).
- **Goals 2–5:** P6 (entitlements, grade auto-map, per-course roles, conversion path) + P8 (durable learner).
- **Goal 6:** P7 (per-lesson/per-task progress truth + evidence) — verify Phase C live first (see 012 note).
