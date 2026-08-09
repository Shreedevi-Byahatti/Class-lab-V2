# B3 — Catalog taxonomy (the P2 entry gate)

**Status:** DRAFT v2 for sign-off · **Date:** 2026-08-09 · Gate for [P2](PLAN.md) (catalog-as-data).
Locks the layer model, assigns every live string a level, names where each **role** is scoped, and
enumerates the accessor v1 seam from the five real consumers. Grounded in the live data (15 project
JSONs · `index.json` · `coding-fundamentals.json`), the schema (`schema.ts:1064`), and
[ADR-001](adr/ADR-001-id-grammar.md) / [ADR-002](adr/ADR-002-catalog-architecture.md) /
[ADR-004](adr/ADR-004-learner-centric-model.md).

> **v1→v2:** the entitlement unit is **not** grade-banded. Subject and grade-band are never mixed in
> one id. **Teacher is scoped at `course` (subject); student is mapped at `curriculum` (grade-band).**

---

## 1 · The four layers

```
course  (subject)              coding                         ← TEACHER licensed here
  └ curriculum (grade band ×    coding · G1–2 · paid           ← STUDENT mapped here (by grade)
        demo|paid)              coding · G1–2 · demo             holds the modules
       └ module (ordered)       coding-fundamentals
            └ lesson (project)  tiny-l3-loops
```

| Layer | Means | Scope / role | Id | Key fields |
|---|---|---|---|---|
| **course** | subject / discipline | **teacher entitlement** | `coding`, `math` | id, title |
| **curriculum** | a grade-band program, **demo or paid** | **student mapping** (by grade) + module container | `coding-g1-2-paid`, `coding-g1-2-demo`, `math-g3-demo` | id, **course**, **gradeBand**, **audience** |
| **module** | ordered group of lessons | teachable unit / term | `coding-fundamentals` | id, curriculum, title, order |
| **lesson** | one playable project | the unit a child plays | `tiny-l3-loops` (id == filename) | the project JSON + `order` in its module |

**Roles (goal #5):** a person is a **teacher of a course** (subject — all its grade bands) and/or a
**student mapped to a curriculum** (their grade band). Both are course-scoped; they're independent, so
the same person can teach `coding` and be a student in `math-g3`.

**Grade band lives only at the curriculum layer** — never in the course, never encoded in an id that
code parses (ADR-001 CF-3). `gradeBand`/`audience` are authoritative **fields**; the curriculum id
(`coding-g1-2-paid`) is just a stable, readable handle — code reads the fields, never parses the slug.

## 2 · Demo vs paid = the curriculum layer

Each `(course, grade-band)` has a **demo curriculum** and (when the paid product exists) a **paid
curriculum**. They are separate records because — in ClassLab today — demo is a *curated showcase*, not
"the first N paid lessons": the free-to-play lessons (robo, world-cup, archery, comic, pizza) are
different content from the paid `tiny-l1…l9` sequence. A student is mapped to the demo or paid
curriculum for their grade; a lesson may belong to more than one curriculum by id (e.g. `tiny-l1` is
both the G1–2 demo taster and lesson 1 of the paid module). **Demo→paid conversion (goal #2)** keeps
the same learner id and per-lesson progress (ADR-004) — shared lessons carry straight over.

**Entitlement ≠ enablement (goal #4):** a learner can be *mapped* to a paid curriculum with **no
classroom and no paid entitlement** → its lessons render **visible-but-locked**. Unlock = the learner's
`type=paid` + course entitlement (an audited conversion, never a free `UPDATE`).

## 3 · Full assignment — all 15 live lessons

| lesson (project id) | course | curriculum | audience | gradeBand | module | order |
|---|---|---|---|---|---|---|
| robo-junior | coding | `coding-gk-2-demo` | demo | K-2 | robo-adventures | 1 |
| robo-big-day-out | coding | `coding-gk-2-demo` | demo | K-2 | robo-adventures | 2 |
| tiny-l1-signal | coding | `coding-g1-2-demo` **+** `coding-g1-2-paid` | demo/paid | 1-2 | coding-taster / coding-fundamentals | 1 / 1 |
| tiny-l2-kitchen | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 2 |
| tiny-l3-loops | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 3 |
| tiny-l4-events | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 4 |
| tiny-l5-conditionals | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 5 |
| tiny-l6-variables | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 6 |
| tiny-l7-nested | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 7 |
| tiny-l8-combine | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 8 |
| tiny-l9-synthesis | coding | `coding-g1-2-paid` | paid | 1-2 | coding-fundamentals | 9 |
| world-cup-penalties | coding | `coding-g3-5-demo` | demo | 3-5 | game-makers | 1 |
| archery-game | coding | `coding-g5-6-demo` | demo | 5-6 | hero-arcade | 1 |
| comic-origin | coding | `coding-g7-8-demo` | demo | 7-8 | python-studio | 1 |
| pizza-fractions | **math** | `math-g3-demo` | demo | 3 | fractions | 1 |

**Courses (2):** `coding`, `math`.
**Curricula (7):** `coding-gk-2-demo`, `coding-g1-2-demo`, `coding-g1-2-paid`, `coding-g3-5-demo`,
`coding-g5-6-demo`, `coding-g7-8-demo`, `math-g3-demo`.
**Today only `coding-g1-2-paid` is a real paid program** (the tiny sequence); everything else is a demo
showcase. That's the honest current state — paid curricula for other bands get built later (Ten Tower
math → a `math-g3-paid`, etc.). Single-lesson demo curricula are the seams new lessons slot into.

**Excluded** (not in `index.json`): `superhero-comic`, `magic-pet`, `robot-home`,
`coding-fundamentals-lesson-1`. If revived → `status: draft`, never deleted.

## 4 · How it serves the six end-state goals

| Goal | How this model delivers it |
|---|---|
| 1 · Projects page | P3 renders course → curriculum → module → lesson from the accessor |
| 2 · demo→paid, same id + progress | learner remaps demo→paid curriculum; per-lesson progress + shared lessons carry (ADR-004) |
| 3 · map curriculum by grade | `student.grade → curriculum where gradeBand ⊇ grade` — grade lives exactly here |
| 4 · map without classroom (locked) | curriculum mapping is independent of `class_id`; unentitled paid curriculum → visible-but-locked |
| 5 · per-course teacher AND student | teacher entitled @ course; student mapped @ curriculum; both course-scoped, independent |
| 6 · per-task/step progress | lesson → tasks; progress per lesson+task on the learner (P7) |

## 5 · Critique — the trade-offs we're accepting (and my calls)

1. **Teacher = whole subject, every grade.** A `coding` teacher can teach `coding` at *any* grade band.
   Simple licensing and matches "teacher only at course level" — but it means we **cannot sell coding
   to a teacher for just G1–2**. If schools ever buy per-grade *for teachers*, that needs a
   `(course, gradeBand)` teacher entitlement later. **My call: accept course-level now** (student grade
   scoping + paid entitlement already give per-grade control on the learner side); revisit only if a
   per-grade *teacher* SKU appears. **← the one thing worth your explicit yes.**
2. **Demo/paid as separate curricula** (not an `audience` flag on one curriculum). Fits reality (demo =
   curated, not a paid prefix) and your wording ("paid curriculum has multiple modules"). Cost: a lesson
   can live in two curricula (tiny-l1), so the model is many-to-many lesson→module by id. **My call:
   worth it**; the accessor handles it and progress is per-lesson anyway.
3. **Word collision with the live JSON.** `coding-fundamentals.json` uses `curriculum:"coding"` (=our
   **course**) and `course:"coding-g1-2"` (=our **curriculum**) — the two words are swapped vs this
   model. We **reuse the id strings** (`coding`, `coding-g1-2`, `coding-fundamentals`) but relabel their
   level; `coding-fundamentals` stays the module id (matches live `classes.module_id` — **no DB change**).
   I'll rename the JSON keys during tagging so code and data agree. Flagging so no one trips on it.
4. **"curriculum" is an unusual name** for a grade-band program (it usually means the whole subject
   program). It's your term and I'll use it consistently — just noting it so docs/UI copy stay aligned.

## 6 · New authoring fields + registries
Additive to `ProjectSchema` (lenient `.object`, no runtime consumer until P3): `course` · `curriculum` ·
`module` · `order:number` · `gradeBand` · `audience:'demo'|'paid'` · `status` · `cover?`.
Registries: `client/src/data/catalog/courses.json` + `.../curricula.json` + `client/src/data/modules/*.json`,
all compiled into `catalog.generated.json`. Filterable via `lessonsFor(...)`: `course, curriculum,
module, audience, gradeBand, status`.

## 7 · Accessor v1 — `lib/catalog.ts` (from the 5 consumers)
Getters over a swappable snapshot → sync now, async/DB-overlay later, no signature change (ADR-002:43).
`getCourses()` · `getCourse(id)` · `getCurricula({course?})` · `getCurriculum(id)` · `getModules(curriculumId?)` ·
`getModule(id)` · `getLesson(id)` · `listLessons(filter?)` ·
`lessonsFor({course?,curriculum?,module?,audience?,gradeBand?,status?})` · `curriculumOf(projectId)` ·
`courseOf(projectId)` · `conceptOf(projectId)` · `canonicalId(id)`.
Replaces: LandingPage `index.json`+prefix gates (`:43,90-96`) & `CONCEPT_BY_PROJECT` (`:22-31`);
ProjectWorkspacePage `VISIBLE_PROJECT_IDS` (`:53`); ModulePage hardcoded `MODULES` (`:35-37`);
NewRoomDialog hardcoded `PROJECTS` (`:17-23`); RoomsListPage reads (`:16,212,246`).

## 8 · Tombstone rule → `validate:lessons`
Ids freeze into `classes.module_id`, `unlocked_projects[]`, `student_progress.project_id`, P6
entitlements (ADR-001:4-6). Validator: (1) maintain `catalog-ids.lock.json` of all published
course/curriculum/module/lesson ids; (2) FAIL if a locked id disappears (one-way door #1); (3) FAIL if
lesson id ≠ filename or any id ✗ `^[a-z0-9-]+$`; (4) additions always allowed, retirement = `status`
flip (+ alias if replaced), never delete; (5) import-rule lint: `catalog.generated` importable **only**
inside the accessor (ADR-002:50).

## 9 · Notes surfaced by recon
- `RoomAvatarStrip` is **already de-hardcoded** (`:61,86`) → drop from the unwind list (CLAUDE.md §6 stale).
- `PALETTE_UNLOCK_ROBO_BIG_DAY_OUT` doesn't exist; real robo hardcoding = `ROBO_STEP_ORDER`/`isRoboProject`
  (`toolbox.ts:750,1007-1051`); a data-driven per-task `toolbox` field already exists (`schema.ts:970`).
- `teacher_invites.courses[]` doesn't exist yet (`001_classroom.sql:13-17`) — P6 adds it (now keyed on `course` = subject).

## 10 · Confirmations before P2 tagging
1. **Teacher entitlement = whole `course` (subject, all grades)?** (critique #1) — the one call with P6
   weight.
2. Everything else per this doc (2 courses, 7 curricula, demo/paid split, the 15-lesson map, key rename).
   Approve, or adjust?
