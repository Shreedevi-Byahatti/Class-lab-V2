# 02 — Operating Model: the business you run vs the product you built

**Verified read-only, 2026-08-05.** Code claims cite `file:line`; usage claims
come from `01-production-reality.md`.

---

## 0. The one-sentence finding

**BrightChamps runs ~20 scheduled 1:1 trial classes a day. ClassLab is built as
permanent group classrooms with no concept of time, no concept of a session, and
no concept of a trial outcome.** Every operational pain below descends from that.

---

## 1. `classes` is one table doing four different jobs

This is the deepest structural issue in the codebase, and it explains why every
fix so far has felt like a patch:

| Job it performs | What that job actually needs |
|---|---|
| **Sales artifact** (the trial class) | an outcome, a follow-up owner, an ops view |
| **Recurring cohort** (weekly paid class) | a schedule, a session log, attendance |
| **1:1 relationship** (75% of reality) | a learner link, continuity, light UI |
| **Access-control scope** for play tokens | stability — tokens must never break |

Because it is one row, the lifecycles collide: archiving a *trial* (a sales
action) instantly destroys a *student's permanent bookmark* (an access action);
a *1:1* inherits a group roster UI; a *recurring class* is sorted by creation
date because that is all a *sales artifact* needs.

Two previous attempts to split this exist and both stalled: `classes.kind`
(`'group'|'one_on_one'`, `001_classroom.sql:31`) — **dead, never read**; and
`classes.type` (`'demo'|'classroom'`, `012_paid_classrooms.sql:29-31`) — live but
only splits demo from paid. The split the operation needs — **session vs
enrollment vs room** — has never been attempted.

---

## 2. Time does not exist

**Verified:** grep for `schedul|session|calendar|start_time|starts_at|timeslot|
booking|recurr` across all 18 migration files returns **three hits, none of them
scheduling** (two comments, one prose mention).

Yet the client already *models* the scheduled world:

- `api.ts:501-503` — `scheduledAt?: string | null` — *"the scheduled class time,
  stored UTC, set by the backend"*
- `api.ts:541-548` — `RoomSession = { id, at, projectId, attendeeIds }` — *"One
  past teaching session, auto-logged when the teacher enters a room."*
- `devRoomsMock.ts:268-322` populates a realistic day (5:00 PM, 6:30 PM,
  tomorrow 4:00 PM…)

**Neither is rendered anywhere.** Grep across `client/src/pages` and
`components`: zero references to `scheduledAt` or `.sessions`. `GET /api/rooms`
(`rooms.routes.ts:79-103`) returns no time field. `enterRoom()` — which the type
comment says auto-logs a session — is a `localStorage.setItem` plus a page
navigation (`roomContext.ts:20-23`) and calls no API.

**The design was drawn, mocked, typed, and never built.**

### The symptom you can see in the UI

`NewRoomDialog.tsx:128-134` — the room-name placeholder is `"Saturday Demo ·
11 AM"`. The product is *teaching teachers to hand-encode the schedule into a
free-text string* because there is no field for it. The mock's seed names show
the convention took hold: `"Thursday Demo · 6 PM"`, `"Myra · 1:1"`.

That string is unvalidated, unsearchable, unsortable — and **there is no rename
route** (full route enumeration in `rooms.routes.ts`: no PATCH/PUT on the room),
so a typo is permanent until archive.

---

## 3. What a teacher with 51 rooms actually faces

One teacher has 51 rooms; 11 have 21+; 33 have 6+ (`01-production-reality.md`).

- **Sort:** `created_at DESC` (`rooms.routes.ts:59`) — the only sort in the
  product. A room you reuse weekly sinks lower every week; brand-new trials
  float to the top.
- **Search / filter / sort controls:** none. `RoomsListPage.tsx` (403 lines)
  contains no `<input>` element at all. The only control is a demo/classroom
  toggle (client-side `.filter()`).
- **Per-room label:** the *creation* date (`RoomsListPage.tsx:333-337`) —
  archaeologically irrelevant to "which class is next".
- **Pagination:** none. `GET /api/rooms` has no `.limit()` or `.range()`, and it
  fires an unbounded second query with an `IN (...)` list of every student id
  (`rooms.routes.ts:62-70`). Post per-lesson-PK this pulls *every lesson row for
  every student* and discards all but the active one.
- **Rendering:** all rooms at once, no virtualization, and **each card
  dynamically imports the lesson JSON (1,100-2,400 lines) just to read
  `title`** (`RoomsListPage.tsx:22-32`). 200 rooms = 200 JSON imports on mount.
- **Bulk operations:** none. Every write is singular.
- **Archive:** two-click, **irreversible** (no unarchive route exists), and it
  *"kills every play link instantly"* (`RoomDetailPage.tsx:579-582`) — breaking
  the same bookmark the share text calls *"forever"* (`playLink.ts:11`).

**Verdict: not ready for 1:1 at scale.** The database can hold 10,000 rooms
(`classes_teacher_idx` makes the owner filter fast); the product cannot.

---

## 4. The 1:1 tax (75% of your rooms pay it)

`kind='one_on_one'` is **dead schema** — two hits repo-wide, both non-code. Every
room is written `kind:"group"` (`rooms.routes.ts:141`), including the 547
single-student rooms.

Consequences for the majority case:

- **Layout tax:** `RoomDetailPage.tsx:199` hard-commits to two columns
  (`minmax(260px, 320px) 1fr`) — 300px of screen given to a roster of one,
  showing a name already in the page title.
- **Polling tax:** `RoomAvatarStrip` polls `GET /api/rooms/:id` every **15s**
  (`:69`) *from TopNav on every page*, while `RoomDetailPage` polls the same
  endpoint every **9s** (`:55`), plus a realtime channel (`:65-76`). **Three
  live mechanisms to show one green dot** for a child who is on a video call
  with the teacher.
- **Wrong cockpit:** the live view is a scan-20-kids-for-the-stuck-one surface
  (`ReadOnlyBlocklyMirror` + *"Click a student on the left…"*), solving a problem
  a 1:1 does not have.
- **Empty signal:** the card reads `"Ready · 1 kid"` (`RoomsListPage.tsx:321`).

---

## 5. The daily loop costs ~10 interactions per class

Counted from code (`NewRoomDialog.tsx` + `RoomsListPage.tsx`): click Create →
type room name (no default) → pick project → type student name → pick grade →
Create → **Copy link (once per student)** → paste into WhatsApp → Enter room.

**~10 interactions, 3 of them free-text typing, per 45-minute class. A six-class
day is ~60 interactions of pure setup.** There is no bulk link copy.

### Room reuse is possible and completely unsupported

Everything technically supports it (permanent room, permanent token, persistent
progress, and `POST /:id/lesson` advances the active lesson in place). What
blocks it:

1. **No record a session ever happened** — `RoomSession` has no table, no
   endpoint, no writer.
2. **No attendance** — `attendeeIds` exists only in the mock.
3. **The list fights reuse** — creation-date sort sinks reused rooms; there is
   no `last_taught_at`.
4. **Demo rooms cannot advance lessons in the UI** — `LessonSelector` renders
   only for `type === "paid"` (`RoomDetailPage.tsx:159-161`). To teach the same
   child a second lesson, a teacher must create a *second room*.

**That last point is the engine of the 724-room list**, and it re-severs
continuity every time: new room → new student row → new token → progress at zero.
It is also the mechanism behind the 122 duplicate names in
`01-production-reality.md`.

---

## 6. No handoff, no ops, no trial outcome

- **Ownership is a non-transferable FK.** `classes.teacher_id ... on delete
  cascade` (`001_classroom.sql:29`). No route updates `teacher_id`. Substituting
  a sick teacher, or reassigning a student when a gig teacher churns, requires a
  manual SQL `UPDATE` against production. **And deleting a teacher account
  cascades away every room, student, token, and progress row.**
- **`org_memberships` / `organizations` are fully unused** — real tables
  (`006a_org_projects_audit.sql:24-42`), `classes.organization_id` backfilled,
  and **zero references in any route or client file.**
- **No ops surface exists.** Every `classes` query in the entire API is
  `.eq("teacher_id", …)` — verified across all 8 call sites. The mounted route
  table has no admin room roster. Ops asking *"how many trials ran yesterday and
  how many converted?"* must query production Postgres directly — and even then
  the best proxy counts *rooms created*, not *classes taught*.
- **Trial outcome is recorded nowhere.** Grep for
  `trial|convert|conversion|lead|follow.up|outcome` returns zero product hits.
  There is no disposition, no no-show flag, no notes.
- **Conversion orphans the trial.** Making a paid classroom means a *new* room,
  new student rows, new tokens, and **fresh progress**. Nothing links it to the
  trial; there is no `converted_from_room_id`. The kid's trial history — the
  single most persuasive asset in a renewal conversation — is abandoned.

---

## 7. Content velocity: what a lesson really costs

Measured, not estimated:

| Cost | Reality |
|---|---|
| Lesson JSON size | 800-2,441 lines |
| **Hand-written child prose** | **55-71% of every lesson (~20,000 characters)** |
| **Revision cycles** | **median ~28 commits per lesson JSON** |
| Art | 16-36 files, 1.3-4.5 MB per lesson (`public/tiny/` is 100 MB) |
| New stage engine (new world) | **311-2,608 LOC** + blocks file + toolbox variants + a bespoke playtest harness (shootout's is 40 KB) |
| Same-world lesson | **0 new stage code** — 8 of 9 Tiny lessons ride MazeStage |
| Hardcoding tax | **84 project-id references across 16 files** outside the data dir |

**The curve is bimodal and that is the strategic fact:** *within* a world the
marginal lesson is data-only (proved by Tiny L5-L9); *across* worlds it is a new
engine (proved by Pizza 2,608, Shootout 1,890, Archery 1,066, Sky 311, Sink 339).
So "10 modules × 9 lessons" is **not** 90 × lesson-1. It is ~10 engine builds
plus ~90 prose-and-art authorings.

Tooling is better than expected — 23 scripts including `eval-lesson.mjs`
(pedagogical eval with maze BFS solvability and "does this puzzle actually force
its concept" checks) — but **it scales with engines, not lessons**, and there is
**no scaffolder**: every lesson starts by copy-pasting a 1,300-line sibling.

**Bottleneck ranking:** 1) prose authoring (the true floor, ~20k chars × 28
revisions, zero automation) · 2) bespoke engines at world boundaries · 3) art
generation + style consistency · 4) the 84-reference hardcoding tax (turns a
content drop into a code review) · 5) no scaffolder · 6) slides files.

---

## 8. What this implies for the strategy

1. **Model the session.** A `sessions` table (room × scheduled_at × taught_at ×
   attendees × outcome) is the single highest-leverage schema addition for the
   operation — it makes "today's classes", reuse, attendance, trial outcomes,
   and ops reporting all possible at once. The client types for it already exist.
2. **Make rooms durable and reusable, not disposable.** Let demo rooms advance
   lessons; sort by `last_taught_at`; add rename; make archive reversible.
3. **Ship a 1:1 view.** 75% of usage deserves its own shape — and it's mostly
   *removal* (roster column, one of the three pollers, the scan-the-class
   cockpit).
4. **Give ops a read-only cross-teacher surface** before the teacher fleet grows
   past 100 (it's about to — see `invite-infra`).
5. **Content velocity is a world problem, not a lesson problem.** Plan module
   roadmaps around *reusing existing worlds*; treat each new world as a
   deliberate engine investment with its own budget.
6. **Kill the hardcoding tax** as part of catalog-as-data (D2) — otherwise every
   one of the next 90 lessons drags a code review.
