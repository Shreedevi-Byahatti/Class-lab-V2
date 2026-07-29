# ClassLab — Projects Page (Phase 2) Gap Audit

**Date:** 2026-07-29
**Scope:** the whole `Projects → Module → Lesson` flow for every viewer (teacher,
admin, demo student, paid student) — including the catalog, rooms/classes,
progress, routing and permissions that feed it.
**Method:** four parallel code-grounded hunts (progress/state · rooms lifecycle ·
catalog integrity · routing/permissions) plus direct verification. Every claim
cites `file:line`. Findings are deduplicated across hunts and cross-referenced.
**Branch:** `agent/projects-phase2` — the new board is live on `/projects` there;
`LandingPage.tsx` remains on disk as the rollback reference.

> **Why this exists.** Phase 2 groups lessons into *modules* inside *courses*,
> scoped by grade and entitlement. That model does not exist in the data, the
> API, or the DB — it exists only as hardcoded TypeScript. This document
> enumerates every gap between the flow we are designing and the system we
> actually have, so the build order is chosen with the real cost visible.

---

## 0. TL;DR

**46 gaps.** Five things matter more than the rest:

1. **The new board is currently worse than the page it replaced — for the only
   kind of student that exists.** `StudentBoard` reads nothing about the actual
   student and hardcodes Tiny's World, so a demo kid's first click lands on
   *"This project isn't available."* (**B1**, and it is a dead end with no link
   out — **N2**.)
2. **The board's progress numbers are wrong in the most normal cases.** It never
   loads progress from the server (**P1**) and reads a localStorage namespace
   that changes when a teacher enters a room (**P2**) — so the same teacher sees
   *0 of 9* on her laptop and *9 of 9* on the class Mac, and every lesson link
   silently drops her out of the room (**P3/B3**).
3. **Three live data-loss vectors.** An offline blip can blank a finished
   lesson's server row and clear `completed_at` (**P4**); a teacher rehearsing a
   second lesson in a room destroys the first (**P5**); and a paid student
   playing a second lesson overwrites the first, because the per-lesson primary
   key is deliberately left un-applied (**R1**).
4. **The catalog is not data.** Projects carry no course, module, or order field;
   every association is hardcoded in TypeScript (**C1**) — the root cause of ten
   further catalog gaps, including a module pointing at a project that does not
   exist (**C4**) and 11 of 14 projects having no usable cover art (**C5**).
5. **Half the design is untestable today.** No UI or script ever creates a paid
   classroom, so `students.type='paid'` is true for nobody (**R4**) — every
   locked/unlocked branch in the new board is unexercised in production.

**Three bugs ship wrong in production right now** (independent of Phase 2):
room cards report *unlocked* lessons as *completed* (**R10**), `PARKED.md` says
the flagship demo is parked (**C8**), and a student who types `/rooms` gets the
full teacher cockpit including a "Create room" button (**N4**, data is safe —
the server 401s — the surface leaks).

---

## 1. Ground truth — what the system models today

| Signal the new page needs | Where it lives | Reality |
|---|---|---|
| Who is viewing | `user_profiles.role` | admin / teacher / student only |
| Student type | `students.type` → session `studentType` | `demo` \| `paid` |
| Which lessons a student may open | `students.unlocked_projects` → `unlocked[]` | **the real gate**, enforced in one place (`play.routes.ts:146`) |
| Which room a student is in | `classes` | **exactly one `project_id`** |
| Student's grade | `students.grade` | in the roster payload only — derivable, not given |
| Which course a project belongs to | — | **does not exist** |
| Which module a project belongs to | `modules/coding-fundamentals.json` | one authored file, one-directional |
| Teacher's courses / grades | — | **does not exist** |
| Entitlement / plan / seats | — | **does not exist** |
| Course/grade on a class | — | **does not exist** |

Two facts frame everything below:

1. **The server has no concept of a course.** A repo-wide grep finds zero
   `course` references in `api/`. The only course-adjacent column in any
   migration is `classes.module_id text` — free text, no FK, no table
   (`api/migrations/012_paid_classrooms.sql:37`).
2. **Every course/module/order association is hardcoded in TypeScript** —
   `boardCatalog.ts`, `NewRoomDialog.tsx:17-21`, and id-prefix regexes
   (`ProjectWorkspacePage.tsx:72`, `toolbox.ts:726`). None of it is data.

---

## 2. Scenario coverage matrix

✅ handled · 🟡 partial/stubbed · ❌ missing or broken

| # | Scenario | Prod (`LandingPage`) | Phase-2 board |
|---|---|---|---|
| 1 | Teacher, sandbox, browsing the catalog | flat 14-card list | ✅ course × grade board |
| 2 | Teacher needs a demo for any grade | buried among 14 | ✅ Demo Module, always first |
| 3 | Teacher on a course×grade with no modules | n/a | ✅ honest "coming soon" |
| 4 | Teacher with 9–10 modules in one grade | ✗ would sprawl | ✅ scale-tested |
| 5 | Paid student sees curriculum + locks | ✅ via `unlocked[]` | ❌ gates by list position (**B2**) |
| 6 | **Demo student (1 project, no module)** | ✅ shows their project | ❌ dead end (**B1**) |
| 7 | Student in a Math room | ✅ (project-based) | ❌ hardcoded to coding |
| 8 | Student's grade drives content | n/a | ❌ never read |
| 9 | Teacher **inside a room** opens Projects | clears room → sandbox | ❌ ignored, and links leave the room (**B3**) |
| 10 | Teacher teaching 2+ grade bands | n/a | 🟡 one at a time via dropdown |
| 11 | Entitlement: math-only teacher | n/a | 🟡 hardcoded "both" |
| 12 | Entitlement: none / lapsed | n/a | ❌ undesigned |
| 13 | Paid student with **zero** unlocked lessons | dead grid | ❌ dead end, no guidance |
| 14 | Module complete → next module | n/a | 🟡 celebration, no handoff; CTA reads "Continue L9" (**P10**) |
| 15 | Course complete | n/a | ❌ |
| 16 | Loading / fetch error | n/a (static import) | ❌ required once catalog is data |
| 17 | Admin viewing any course | = teacher | 🟡 identical to teacher |
| 18 | Teacher: "how is my **class** doing on this module?" | per-student peek only | ❌ no rollup API (**R2**) |
| 19 | Same child in coding **and** math | ✗ | ❌ structurally impossible (**R7**) |
| 20 | Teacher on a second device | ✗ | ❌ shows 0 of 9 forever (**P1**) |
| 21 | New teacher, zero rooms, first login | lands on empty `/rooms` | ❌ never sees the catalog (**N5**) |

---

## 3. Gaps by layer

### 3.1 Catalog & content integrity

**C1 — Projects carry no course, module, or order field; every association is hardcoded.**
`schema.ts:955-1011` lists all 17 top-level keys: no `course`, `subject`,
`module`, `curriculum`, `grade`, `order`, or `status`. Lesson ordering is implied
by **five** independent accidents: array position in `index.json`, array position
+ `num:` in `boardCatalog.ts:73-83`, `n:` in `coding-fundamentals.json`, the
`l1`/`l2` filename substring, and the `"Lesson 3 · "` prefix inside the title.
→ *A data-driven module page cannot be built. Each new lesson means editing 4+
files; forgetting one silently drops a card.* **Root cause of C2–C7, C9–C11.**

**C2 — Two module systems with different ID spaces; the authored one is orphaned.**
`/projects/module/:moduleId` → `ModuleDetailPage` reads **code** (`boardCatalog.ts`,
ids like `module-1`). `/modules/:moduleId` → `ModulePage` reads the **JSON**
(`coding-fundamentals.json`, id `coding-fundamentals`) — and nothing in the app
links to it. The DB comment (`012:37`) names the *JSON* id.
→ *`GET /api/rooms/:id` returning `modules:["coding-fundamentals"]` cannot be
routed to the new module page.*

**C3 — The two systems disagree on shared data.** All nine tiny lessons disagree
on duration (JSON `45` vs board `25–35`); six of nine disagree on the concept
label ("Commands" vs "Sequencing"). `LandingPage.tsx:24-28` sources concepts from
the JSON, `ModuleDetailPage` from the board.
→ *The same lesson reads "Commands · 45 min" on one screen, "Sequencing · 25 min"
on another.*

**C4 — Module→project pointers are unvalidated, and one is already dangling.**
`coding-fundamentals.json:145` points at `tiny-l10-capstone`, which exists as
neither file nor registry entry. It survives only because two guards check
`status`, not existence (`ModulePage.tsx:174`, `RoomDetailPage.tsx:632`) — while
`ModulePage.tsx:47` **already counts it** in `readyCount`/`doneCount`.
→ *Flipping `status` to `"open"` ships a live Play button into the
`VISIBLE_PROJECT_IDS` reject path — a dead end for a child mid-class, with
nothing in CI to catch the commit.*

**C5 — 11 of 14 registered projects have no usable cover art, and `thumbnail` is dead data.**
Nine have no `thumbnail` (tiny-l3…l9, pizza-fractions, world-cup-penalties);
three carry junk (`robo-big-day-out` → `/pets/cat.png`, a *cat* on a robot
project; both comics → `/fallbacks/cover.png`). No component renders
`.thumbnail`: `LandingPage.tsx:42` reads it, then `:361-367` draws a progress
sticker instead.
→ *An image-forward catalog has nothing for ~79% of the library. Real art exists
only as `art:` fields on hand-listed `boardCatalog` entries, so it disappears the
moment cards are generated from `index.json`.*

**C6 — `ageBand` is free-form with five incompatible formats, and `K-2` isn't selectable.**
`schema.ts:958` is `z.string().optional()`; live values are `K-2`, `1-2`, `3`,
`3-5`, `7-8` (+ `1-3`, `9-12` unregistered). `LandingPage.tsx:407` renders it raw
("Grade K-2" beside "Grade 3-5"). `GRADE_BANDS` (`boardCatalog.ts:63-70`) omits
`K-2`; the only parser is a first-character regex returning a boolean
(`gradeMode.ts:16`).
→ *A grade filter cannot be built, and the flagship demo matches no dropdown value.*

**C7 — Registry drift in every direction.**
*Filed but unregistered (4):* `coding-fundamentals-lesson-1.json` — a **true
orphan**, in neither `index.json` nor `PARKED.md` — plus 3 parked.
*In-module but unregistered (1):* `tiny-l10-capstone` (C4).
*Registered but in no module (5):* robo, pizza, world-cup, comic-lab, comic-demo.
*Referenced in UI but unregistered (3):* `robo-big-day-out-copy`
(`SproutSidebar.tsx:603`), `robo-big-day-out-v2` (`store.ts:1605-1617`),
`tiny-l10-capstone`.
Every surface shows a different subset: NewRoomDialog 3/14, `DEMO_MODULE` 4/14,
`MODULE_1_LESSONS` 9, concept index 13/14.

**C8 — `PARKED.md` contradicts the registry on the flagship project.**
`PARKED.md:12` lists `robo-big-day-out` as a parked v1; `index.json:2` registers
it and it is the flagship demo. → *The only human-readable catalog doc tells the
next author the live demo is dead.* **Wrong in production today.**

**C9 — `comic-lab` appears in no navigation surface.** Registered
(`index.json:14`), absent from `DEMO_MODULE`, `NewRoomDialog`, and every module —
reachable only by URL. It shares its exact title with parked `superhero-comic`.

**C10 — `pizza-fractions` teaches zero registered concepts.** All 11 tasks have
empty `conceptIds`, so `gen-concept-index.mjs:46` drops it — the one registry
entry missing from `concept-index.generated.json`. → *Any "what this teaches" UI
renders empty for the only Math lesson.*

**C11 — Validation cannot see any of this.** `validate-lessons.ts:54` iterates
`index.json` only: it never opens `client/src/data/modules/`, so a dangling
module pointer stays green; unregistered files are never parsed; `id != slug` is
a **warning only** (`:110-114`); and `scripts/check-assets.mjs` — which does
check lesson thumbnails — **is not wired into any `package.json` script**. There
is no module schema and no module registry (`ModulePage.tsx:34-36` hardcodes the
single module).

### 3.2 Rooms, classes, students

**R1 — `student_progress` can hold only ONE lesson per student.** PK is
`(student_id)` alone (`001_classroom.sql:51-52`); the migration making it
`(student_id, project_id)` is deliberately commented out
(`012_paid_classrooms.sql:70-75`) with its own warning: *"a paid student who
plays a 2ND lesson OVERWRITES the first lesson's row."* Every read already
assumes per-lesson rows (`play.routes.ts:127`, `rooms.routes.ts:215/409`).
→ **Data loss.** *Latent only because of R4.* **Needs human verification: was
Phase C applied by hand to prod?**

**R2 — No API returns per-lesson progress for a module.** All three teacher reads
pin to the room's single active lesson (`rooms.routes.ts:213-215`, `:408-409`,
`:92-101`); `GET /api/rooms/:id` returns `completed: []` **hardcoded** (`:231`).
The client's `apiCompleteLesson` targets `/api/rooms/:id/complete` — **a route
that does not exist** (`api.ts:651-658`), reachable only via `DEV_ROOMS_MOCK`.
→ *"Module 1 · 4 of 9 done, Diya on lesson 3" is unanswerable from the API.*

**R3 — `module_id` is dead and caps a room at one module.** Written by exactly one
path from a body field the teacher UI never sends (`rooms.routes.ts:144`;
`NewRoomDialog.tsx:70-74`); the read side fakes an array from the scalar
(`:228-230`).
→ *"Which module am I scoped to?" is `null` on every production row.*

**R4 — Paid classrooms are unreachable through any UI.** `NewRoomDialog` never
sends `type`; the server defaults to `demo` (`:131`) and derives `studentType`
from it (`:154`). No admin route, no script.
→ *`students.type='paid'` is true for **nobody**. Every paid branch —
`play.routes.ts:146`, `ProjectWorkspacePage.tsx:83-88`, and all of the new
board's locked states — is unexercised and untestable without hand-inserted rows.*

**R5 — Unlock is append-only, unvalidated, irreversible.** `POST /:id/lesson` and
`/:id/unlock` only append (`rooms.routes.ts:336-357`, `:361-383`); no re-lock
endpoint exists, no check that the id is real, no check that it belongs to the
room's module. The FKs that would catch a bogus slug are unapplied
(`006c_tighten.sql:63-79`). Ids are stored raw while progress is canonicalised
(`play.routes.ts:222`).
→ *A typo'd id becomes a permanently-unlocked ghost lesson nothing can render and
no one can undo; a mis-taught lesson can never be taken back.*

**R6 — Lock state is stale by design; enforcement is incomplete.** The session is
captured once at link-open (`PlayPage.tsx:21-31`); the only refresh was
`LandingPage.tsx:56-81` — **the page the new board replaced** (see N-note in B1).
Server-side, `unlockedProjects` is checked in exactly one place
(`play.routes.ts:146-148`): `GET /api/play/progress` and **both AI endpoints**
(`ai.routes.ts:307`, `:409`) do not check it.
→ *A mid-class unlock never reaches an open tab, and a paid student who
deep-links a locked lesson can still burn AI spend against the teacher's cap.*

**R7 — One student is hard-wired to one class.** `students.class_id` is a single
NOT NULL scalar (`001_classroom.sql:40-48`); no learner/person table, no
uniqueness on `(class_id, name)`. The browser session is two fixed keys
(`studentSession.ts:21-22`) overwritten unconditionally.
→ *The same child in coding + math = two identities, two token trees, two
disjoint progress stores, two unrelated people in the teacher's view — and the
device holds only one session, so opening the math link evicts coding. XP,
credits and badges fork per token (`store.ts:1507-1517`).*

**R8 — No course or grade on a class.** Complete `classes` columns: `id,
teacher_id, name, kind, project_id, created_at, archived_at, deleted_at,
deleted_by, organization_id, type, unlocked_projects, module_id`. No `course`, no
`grade`, no `grade_band`. `students.grade` is nullable and the dialog lets it
stay blank (`NewRoomDialog.tsx:240`).
→ *A mixed-grade room has no representable answer.*

**R9 — Archive is a hard cliff for students, a no-op for teachers.**
`playAuth.ts:77` rejects archived classes → 401 → the client wipes the session
and bounces to "This link doesn't work anymore" (`api.ts:403-410`,
`PlayPage.tsx:47-52`). But `ownedRoom` never filters `archived_at`
(`rooms.routes.ts:38-48`), so a teacher can still unlock lessons into an archived
room, and there is **no unarchive endpoint**.
→ *A child mid-lesson loses the tab to an error screen, work stranded in a
localStorage key nobody can reach.*

**R10 — Room cards over-report progress.** `rooms.routes.ts:87-91` returns
`unlocked_projects.length` under the name `completedLessons`, rendered as
`${doneLessons}/${totalLessons} lessons` (`RoomsListPage.tsx:214,251`).
→ *Unlocked ≠ completed: a room where the teacher unlocked 5 lessons reads "5/10
done" on day one.* **Ships wrong in production today.**

**R11 — The "backend-managed roster" invariant is JSX-only.** ADR-001 §2.5 says a
teacher cannot add students to a classroom; the UI hides the button
(`RoomDetailPage.tsx:223`) but `POST /api/rooms/:id/students` (`:251-282`) has no
type guard.

**R12 — Smaller structural gaps.** `kind` is always written `"group"` and never
selected (`one_on_one` unreachable); `organization_id` is never written by any
route; `scheduled_at`/sessions appear in client types and the mock but in **no
migration** — "next class" is unbackable.

### 3.3 Progress & state

**P1 — The board never loads progress from the server.** `loadProject()` has
exactly one caller in the entire client: the workspace
(`ProjectWorkspacePage.tsx:190`). The board and module detail read the raw
Zustand map (`ProjectsBoardPage.tsx:43-53`), which is hydrated **only** from
localStorage.
→ *A teacher who taught L1–L5 on the class Mac opens the board at home and sees
**"0 of 9 · Start here"**. Permanently — not a flash. Same for any kid on a
second device, a cleared cache, or a private window.*

**P2 — Sandbox, room, and student are separate localStorage namespaces; only
`profile` is bridged.** Persist key: `store.ts:1508-1518`; the bridge copies the
profile only, deliberately (`:1539-1557`) — `projects` is not copied.
→ *Teacher completes 9 lessons in her sandbox, clicks "Enter room" → board reads
**0 of 9**; leaves the room → **9 of 9 🎉**. Same human, same day. With 3 rooms
she has 4 different module numbers and no explanation on screen.*

**P3 — Every board lesson link drops the teacher out of her room.**
`clickClearsRoom` (`ProjectsBoardPage.tsx:36-40`) is applied to the hero CTA
(`:372`), the student play card (`:173`), every path node (`:215`), and both
module-detail CTAs — a helper written for the old flat page.
→ *A room's module counter is architecturally unable to move from this page: the
teacher clicks "Start Lesson 1" inside Room A and is silently in her sandbox, so
progress lands in the wrong namespace.*

**P4 — First load can DESTROY server progress.** `loadProject` calls
`ensureProject` **before** awaiting the network (`store.ts:1328-1329`), creating
an empty row with `completedAt: null`; that `set()` arms the 500 ms autosave
(`:1665-1673`); `saveProject` then reports `completed: p.completedAt !== null`
(`:1497-1501`) — and `completed:false` is **destructive** server-side, clearing
`completed_at` and overwriting `state` (`state.routes.ts:131-145`). The load's
failure path only logs (`store.ts:1455-1458`).
→ **Data loss.** *Three seconds of bad school wifi + a kid opening a lesson she
finished last week on a fresh device = the server row blanked and the lesson
flips from ✓ to "Not started" everywhere, with no recovery path. Multiply by 9 if
the board prefetches a module.*

**P5 — `room_teacher_progress` stores one project per (room, teacher).** PK is
`(room_id, teacher_id)` (`002_rooms.sql:35`); read with `.maybeSingle()`
(`rooms.routes.ts:431-437`); the PUT upserts on the same PK (`:482-490`).
Acknowledged in-tree at `012_paid_classrooms.sql:77-80`.
→ **Data loss.** *A teacher who rehearses L1 to completion in Room A and then
opens L2 loses L1's completions from the server permanently. A 9-lesson module
can never show more than 1/9 of server truth inside a room.*

**P6 — "Completed" is a CTA side-effect, not "all tasks done".**
`markProjectComplete` has no task check (`store.ts:1217-1239`) and three
callsites with three different rules: counts tasks
(`CodeLabSidebar.tsx:175`), positional only (`ProjectWorkspacePage.tsx:1061`),
and unconditional (`:636`). `unmarkTaskComplete` never clears `completedAt`
(`store.ts:925-938`).
→ *A kid can stamp a lesson ✓ with 2 of 12 tasks done; the module bar jumps and
"next lesson" skips a lesson she never played. Un-checking a step leaves it green
forever.*

**P7 — There is no module or course dimension in the progress model.** The full
persisted shape (`store.ts:93-184`) has no `moduleId`, `courseId`, ordinal, or
module-level `completedAt`; store-wide state is `projects: Record<string, …>` and
nothing above it. The module→lesson mapping lives in three unreconciled places
(`boardCatalog.ts`, `coding-fundamentals.json`, `classes.module_id`).
→ *"She finished Module 1 on March 3rd" is unrepresentable.*

**P8 — Module percentage has no honest denominator.** Today's derivation is
binary per lesson (`ModuleDetailPage.tsx:37-43`). Real percentages need
`tasks.length`, which lives only in per-lesson JSON loaded by dynamic import
inside the workspace. Worse, `completedTaskIds` is never reconciled against the
live task list — `markTaskComplete` only appends (`store.ts:912`) and
`loadProject` **unions** local + server (`:1414`).
→ *Orphaned ids persist forever, so `completedTaskIds.length / tasks.length` can
exceed 1 → **"11 of 9 steps · 122%"**. A 0-task project yields `NaN%` while also
reading "done".*

**P9 — No bulk progress read for 2 of 3 contexts.** Sandbox has `GET /api/state`
(used only by `PortfolioPage.tsx:25`); room is single-row
(`rooms.routes.ts:427`); student is one lesson per call
(`play.routes.ts:116-129`).
→ *A naive module board does 9 sequential serverless round-trips and renders a
visible 0/9 → 1/9 → 4/9 staircase, while `ensureProject` creates nine empty rows
and fires nine debounced writes (see P4).*

**P10 — "Active module" and "next lesson" mislead.** `started` fires on
`completedTaskIds.length > 0` (`ProjectsBoardPage.tsx:46-52`), and *teach* steps
mark complete on a mere read (`ProjectWorkspacePage.tsx:1056-1058`) — so
previewing a lesson marks the module active. `next` is the *first not-done*
lesson (`:51`), not the furthest reached: a teacher who demos L9 first sees "next
up: L1", and on a finished module `next` silently becomes L9, so the CTA reads
**"Continue L9 →"** on a complete module.

**P11 — Smaller but load-bearing.** `completed_at` is **not returned** by the
room or student progress reads (`rooms.routes.ts:433`, `play.routes.ts:125`) —
the column the server carefully stamps is never read back. `totalElapsedMs` uses
`Math.max(local, server)` (`store.ts:1351,1380,1420`), so multi-device time
always undercounts. `startedAt` is set at row creation, so every *previewed*
lesson looks started (`store.ts:397`). Room/student merges spread `...serverState`
wholesale (`:1342-1344`, `:1371-1373`), clobbering client-only celebration flags
that the sandbox branch preserves. `profile.concepts` is a parallel progress
truth (`store.ts:852-876`) that the module page's "TEACHES ✓" pills don't use
(`ModuleDetailPage.tsx:120-128`). And reset/refresh can leave a stale
server `completed_at` — a known bug already worked around in
`ProjectCompletionCelebration.tsx:46-52`.

### 3.4 Routing, entry points, permissions

**N1 — TopNav decides "am I in a workspace?" with a hardcoded string.**
`TopNav.tsx:23-32` matches `/projects/:projectId` and excludes exactly one
literal, `"demos"`. `inWorkspace` swaps the entire global nav for a breadcrumb
(`:104-150`).
→ *`/projects/module` (id omitted) matches `:projectId` → workspace → "This
project isn't available", breadcrumb stuck on **"Loading…"**, **all nav links
gone**. The only escape is the logo, which for a teacher goes to `/rooms` — never
back to the board. Every future static segment under `/projects` must be added to
this one-off exclusion.*

**N2 — The "not available" screen is a terminal dead end, and "locked" is
indistinguishable from "broken".** `ProjectWorkspacePage.tsx:907-917` says *"Head
back to the home page"* and provides **no link**. The same screen serves a
garbage URL, a parked project, and a legitimately locked lesson — the last of
which loads the real title, so it reads as a bug rather than a lock. Server-side
the counterpart is a silent `403 lesson_locked` (`play.routes.ts:142-148`).
→ *Combined with N1 (nav hidden), a stuck child has one control on screen: the
logo.*

**N3 — Lesson exits never return to the module.** Three destinations, none of them
the module: teach-flow → `navigate("/projects")` with an inline comment saying
"never the module page" (`ProjectWorkspacePage.tsx:1061`), codeLab →
`/portfolio` (`:1082`, `:637`), and **the last maze level exits nowhere** —
`handleMazeNext` only advances when a next task exists (`:875-895`), and
`LevelCompleteSplash` contains no navigation at all.
→ *A kid who finishes the last level of a lesson sits in a finished workspace.*

**N4 — `/rooms` and `/rooms/:roomId` have no student guard.** `App.tsx:126,133`
render them unguarded — compare the guard added for `/whats-new` (`:130-131`).
`RoomsListPage` swallows the 401 (`:50-52`, `setRooms([])`).
→ *A student who types `/rooms` gets the teacher cockpit — heading, subtitle, and
a live **"+ Create room"** button. Data is safe (server 401s); the surface leaks.*
**Ships in production today.** Four different guard mechanisms now coexist:
route-level `isStudentSession` (`/whats-new`), page-level `isStudentView`
(`/projects/demos`), page-level `isStudentSession` (`/modules/:moduleId`), and
nothing (`/rooms`, `/rooms/:id`, `/projects/module/:id`).

**N5 — A new teacher never meets the catalog.** `App.tsx:114-120` sends teachers
to `/rooms`; with zero rooms she sees an empty page and a "+ Create room" button
that asks her to pick a project she has never seen. No onboarding path routes to
`/projects` or `/projects/demos`.
→ *In a module world the funnel is inverted: a teacher should meet the course
catalog ("what can I teach?") before the room cockpit ("who am I teaching it
to?").*

**N6 — Legacy `/modules/:moduleId` is orphaned and semantically collides.**
Zero inbound links (`App.tsx:125` is the only reference). It renders the same
Module 1 content from a different data source, and — ironically — is the only
module page with a correct student guard (`ModulePage.tsx:39-46`). Its data is
still used by the room lesson selector (`RoomDetailPage.tsx:18`), so the *page*
should be retired, not the JSON.

**N7 — Two orphaned pages on disk.** `LandingPage.tsx` is unrouted but is the
**only** place the demo/paid split (`:85-96`), the `isLocked` helper (`:96`), and
the re-hello (`:60-82`) still exist — treat it as the spec for B1/B2/R6 before
deleting. `ProjectBriefPage.tsx` is referenced by no route and no import, and it
imports project JSON with **no `VISIBLE_PROJECT_IDS` check** (`:59-63`) — a
loaded gun for whoever wires up a detail view.

*Route-ranking verdict (verified):* React Router 6.30.3 scores static segments
above dynamic ones, so `/projects/demos` and `/projects/module/:moduleId` are
safe regardless of declaration order. The real collision is the 2-segment
`/projects/module` with no id (N1).

### 3.5 The Phase-2 board itself

**B1 — `StudentBoard` reads nothing about the actual student.** Its only session
import is `isStudentSession` (`ProjectsBoardPage.tsx:22`); it never calls
`getStudentInfo`. It hardcodes `world = MODULE_1_LESSONS` and
`worldName = "Tiny's World"` (`:100-101`).
→ *A **demo** student — the only kind that exists (R4) — in a Robo/Pizza/World-Cup
room is shown a coding module they are not enrolled in, and the first click hits
`ProjectWorkspacePage.tsx:907-911`. **Dead end on the first screen**, with no way
back (N2).* The page it replaced did branch correctly (`LandingPage.tsx:92`).

**B2 — The board gates on list position, not `unlocked[]`.**
`ModuleDetailPage.tsx:143` uses `i > currentIdx`; the workspace gates on the
server-issued list (`ProjectWorkspacePage.tsx:84-88`).
→ *Teacher has unlocked only L1; kid finishes L1; the board promises "▶ Play
Mission 2" and the workspace refuses it.*

**B3 — Room context is ignored, and links actively leave the room.** See P3.

**B4 — A placeholder module URL crashes the app.**
`ModuleDetailPage.tsx:48` computes `currentIdx` from `next.projectId`
**above** the `lessons.length > 0` branch at `:114`; for `module-2`…`module-10`
`mod` is found, `lessons` is `[]`, `next` is `undefined` → TypeError →
ErrorBoundary *"Something didn't load"*. The coming-soon panel at `:156-163` is
unreachable dead code.
→ *Not clickable today (placeholders have no link), but bookmarkable, guessable
and shareable — which is exactly how a teacher explores.*

**B5 — Entitlement, catalog and counts are fiction.** `GRADE_BANDS` hardcodes
both courses; `modulesFor()` returns content for one pair
(`boardCatalog.ts:116-119`); `lessonCount` is a hand-typed number with no lessons
behind it, so the board announces **"10 modules · 94 lessons"** when nine lessons
exist (`ProjectsBoardPage.tsx:265`, `:397-399`). There are no loading or error
states because the catalog is a static import — both become mandatory the moment
it is data.

---

## 4. The blocking decisions

**D1 — Where does course/grade tagging live?**

| Model | Tagging lives in | Cost | Consequence |
|---|---|---|---|
| A. Class-only | `classes.course` + `grade_band` | smallest | Board can't personalise before a room exists |
| B. Teacher-tagged ⭐ | new `teacher_courses(teacher_id, course, grade_band)` | one table | Board opens on what they teach |
| C. Org-entitled + teacher-assigned | `org_course_entitlements` + `teacher_courses` | two tables | Sales controls what's bought; teacher controls what they teach |

*Recommendation: build **B's shape, aiming at C**.* `organizations` /
`org_memberships` already exist unused (`006a`), so the org layer is additive
later with no rewrite. Students inherit scope from their class.

**D2 — Does the catalog become data?** C1–C11 all reduce to this: a `courses/` +
`modules/` registry with a Zod schema, a `course`/`module`/`order` field (or a
module-owned lesson list) as the single source of truth, and `validate:lessons`
extended to cover modules and asset existence.

**D3 — Is per-lesson progress applied (R1/P5)?** Required before any paid
classroom runs a second lesson, and before a room can show module progress.
Class C, hand-applied, with the Phase-C guardrails already written in `012`.

**D4 — Is the board room-aware or always-sandbox (P2/P3)?** The current code chose
"always sandbox" implicitly, via a helper inherited from the old page. This must
be a deliberate decision — it determines which namespace the module counter reads.

**D5 — Does a learner exist independently of a class (R7)?** Only needed when one
child takes two courses. Deferring is fine; deciding late is expensive.

---

## 5. Recommended sequence

1. **Stop the bleeding in the board** (Class A/B, this branch) — B1, B2, B3, B4
   and the re-hello from R6. Without these the new board is *worse* than the page
   it replaced for the only student type that exists.
2. **Fix what ships wrong today** (Class A) — R10 (unlocked counted as
   completed), C8 (`PARKED.md`), N4 (`/rooms` student guard).
3. **Close the data-loss vectors** — P4 (don't autosave an empty pre-fetch row),
   then D3/R1 and P5 as a reviewed Class-C migration.
4. **Make the catalog data** (D2) — unblocks everything visual and kills C1–C7,
   C9–C11.
5. **Tagging model** (D1) — `teacher_courses` migration + API + board wiring.
6. **Then** R2 (module rollup API), P9 (bulk progress read), R5/R6 (unlock
   correctness), N3/N5 (return paths and first-run funnel), R9, R7.

---

## 6. Open questions requiring a human

1. **Was `012_paid_classrooms.sql` Phase C applied by hand to production?**
   Everything about student module progress depends on the answer and it is not
   knowable from the repo (R1).
2. **Which module catalog is canonical** — `boardCatalog.ts` or
   `data/modules/*.json`? They already disagree on every lesson's duration (C3).
3. **Should the board be room-aware?** (D4)
4. **Is `/modules/:moduleId` retired or redirected?** (N6)

---

## Appendix — what "green" does not currently prove

`pnpm typecheck && pnpm build && pnpm validate:lessons` all pass while: a module
points at a nonexistent project (C4), four project files are never parsed (C7), a
project has no cover art (C5), a UI list has drifted from the registry (C7),
`id != slug` (C11), a room card mis-reports progress (R10), a student can reach
the teacher cockpit (N4), and a bookmarked module URL white-screens the app (B4).
Any Phase-2 work should extend the gates alongside the features.
