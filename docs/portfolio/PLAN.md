# Portfolio + learner-record plan

Status: **DRAFT, planning only. No code, no migration.** Branch `agent/portfolio-vision`
(cut from prod `3adc1b8`, 2026-10-22). Decisions come from the 2026-10-22 discussion with
Suneet. Open questions are marked **OPEN**; nothing marked OPEN gets built.

This plan replaces nothing yet. When it is agreed, the decisions below become an ADR, and
`BACKLOG.md` ("every module's final lesson delivers a shareable portfolio artefact") points
here.

---

## 1. What problem we are solving

The portfolio has to show a child's approved work on a public page that lasts. Today
nothing a child makes is stable enough for that:

- The child's work is one live blob per (student, lesson), overwritten on every save
  (`api/_routes/play.routes.ts:266`).
- A reset empties that blob and clears the completion date (`play.routes.ts:241-264`).
- Archiving a room stops every child's link from working (`api/_utils/playAuth.ts:81`).
- Deleting a teacher deletes their rooms, then their students, then the students'
  progress: `teachers → auth.users` (`api/migrations/001_classroom.sql:20`),
  `classes → teachers` (`:29`), `students → classes` (`:42`), `student_progress →
  students` (`:52`), all `on delete cascade`. No API route deletes a room or a teacher
  today (grep of `api/_routes` for `.delete()` on `classes`: none), so this only happens
  through a manual DB action, but a single one wipes a whole class's record.

So the plan is four workstreams that share one idea: **what a child made is a record
that outlives the live lesson state, the room, and the reset button.**

---

## 2. Decisions closed (2026-10-22)

| # | Decision | Notes |
|---|---|---|
| D1 | A reset is a **new attempt**. The old attempt is kept, not erased. | Workstream B |
| D2 | Resets are **limited per lesson**. | Limit size: OPEN (Q3) |
| D3 | The teacher dashboard showing only the room's active lesson is **not a blocker**: the teacher is in the room and guides kids to the right lesson. | Deferred. See §6 |
| D4 | Fix the "completed lessons" count on the classroom card. | Workstream A |
| D5 | Two devices overwriting each other (home + class) is **deferred**. | Re-open when home practice becomes a supported feature |
| D6 | A child's work and portfolio **survive the room** (archive, and the delete cascade). | Workstream C |
| D7 | Submit → teacher review → publish. The public page is a showcase of approved pieces, laid out like a profile, never the child's real full name in the URL. | Workstream D |

### Corrections to the earlier discussion

- **Students cannot reset a lesson today.** Reset in Settings returns nothing for a student
  session (`client/src/components/settings/SettingsModal.tsx:260-263`). The comment there
  explains why: a student reset would "re-grant the per-project credit/attempt budget,
  letting them bypass every usage cap." So D1/D2 add a new student ability, and the
  design has to keep that protection (§4, B3).
- The archive check is at `playAuth.ts:81`, not `:42` as quoted earlier.

---

## 3. Workstream A: honest lesson count (class B, no migration)

**Today.** The classroom card shows `room.completedLessons` (`client/src/pages/RoomsListPage.tsx:235`),
which the server sets to the number of **unlocked** lessons
(`api/_routes/rooms.routes.ts:89-93`). Clicking through five lessons with nobody finishing
reads as "5 completed."

**Plan.**
- A1. Rename what exists: the server keeps sending the unlock count, under a name that
  says so (`unlockedLessons`). The card says "5 lessons opened". This step needs no data.
- A2. Add a real number from rows that already exist: for each unlocked lesson, how many
  of the room's students have `completed_at` set. The room list already loads every
  progress row for the teacher's students (`rooms.routes.ts:68-73`); it needs
  `completed_at` added to that select, not a new query.
- A3. The card shows both: "5 opened · 3 finished by the whole class" (exact wording
  OPEN, Q1).

**Contract change.** `completedLessons` changes meaning. The only readers are
`RoomsListPage.tsx:235`, `client/src/lib/api.ts:745` (type) and
`client/src/lib/devRoomsMock.ts:450`. Ship the new fields alongside the old one, move the
client over, then drop the old one (expand/contract).

**Independent of B-D.** Can ship first.

---

## 4. Workstream B: reset = new attempt, limited (class C)

**Today.** One row per (student, lesson) (`012_paid_classrooms.sql` Phase C, applied per
`docs/platform-foundations/STATUS.md:174`). Reset on the client replaces the lesson state
with an empty one and saves it through the normal autosave PUT
(`client/src/store.ts:1243-1291`), which clears `completed_at` on the server.

**Plan.**
- B1. **History table, not a primary-key change.** A new append-only table
  `student_progress_attempts (student_id, project_id, attempt_no, state jsonb,
  completed_at, started_at, ended_at)`. `student_progress` stays the *current* attempt
  and gains one nullable column, `attempt_no` (default 1). The primary key does not change,
  so there is no second one-way-door migration after Phase C.
- B2. **Reset is a server action, not an empty save.** A new `POST
  /api/play/progress/:projectId/new-attempt`: in one transaction it checks the limit,
  copies the live row into history, clears the live row, and increments `attempt_no`. The
  client calls this instead of PUTting an empty blob. That also removes the student
  path's dependence on the wipe-guard reset intent (`client/src/lib/wipeGuard.ts`).
- B3. **What a new attempt does NOT reset**, which is what keeps the cap protection in
  `SettingsModal.tsx:260-263`:
  - AI spend and rate limits: already server-side and per student, not per attempt
    (`api/_utils/limits.ts:4-5`). Unchanged.
  - Credits and lesson unlock charges: server ledger with a per-lesson idempotency key
    (`api/migrations/021_student_credits.sql:17-21`). A new attempt is not a new unlock.
    Unchanged.
  - Per-task attempt counters (`client/src/store.ts:219`) live inside the lesson blob and
    *would* reset. They must be carried into the new attempt.
  - The child's concept profile: today's teacher reset scrubs concepts
    (`store.ts:1245-1272`). For a student attempt, concepts earned stay earned.
- B4. **Limit is enforced by the server**, counted from `attempt_no`. The size of the
  limit, and who can raise it, is OPEN (Q3).
- B5. **Completion means "finished at least once."** The teacher's "finished" (A2) and the
  portfolio read "any attempt completed", so a new attempt never un-finishes a lesson.
- B6. **Teacher reset stays as it is** for the teacher's own sandbox and room rehearsal.
  The student flow is new.

**Gate C items.** Migration dry-run on staging, schema diff vs prod, an expand-only
migration with a rollback written, a backup before applying, an adversarial review, and a
test that a new attempt does not restore any budget.

---

## 5. Workstream C: work survives the room (class C)

**Plan.**
- C1. **Archive = read-only, not locked out.** `playAuth.ts:81` rejects archived rooms
  outright. Change it to let the token in as read-only: the child can open "My work" and
  their portfolio. Every write route (`PUT /progress`, AI, uploads, submit) still refuses.
- C2. **Portfolio entries do not cascade-delete.** Published entries keep their own frozen
  copy (§6, step 2), and their link to the student is `on delete restrict`. Deleting a room
  or teacher that has published work then **fails loudly** instead of silently erasing it.
- C3. **Deletion still has to be possible**, on purpose: a parent's or school's request to
  remove a child. That becomes an explicit, audited action (unpublish, then delete), not a
  side effect of a cascade.
- C4. **Next year / a second room** (the same child as two `students` rows,
  `001_classroom.sql:42`) is **not** solved here. Handles are designed so they can later
  point to a cross-room learner identity without changing the URL. OPEN (Q5).

---

## 6. Workstream D: portfolio (class C for data, B for UI)

**Flow.**
- D1. At a lesson's end the child presses **Send to my teacher** and writes one line:
  "I made…".
- D2. Submitting takes a **frozen copy** of that attempt (`portfolio_submissions`): the
  artefact, the line, attempt number and lesson. The live lesson can keep changing; the
  submission cannot.
- D3. The teacher sees submissions in the room, previews, and either **approves** or
  **sends back a note**. Approve publishes it to the wall. Teacher (and later a parent)
  can unpublish at any time.
- D4. A new attempt after approval does not touch the published piece. Submitting again
  creates a new submission; the teacher chooses whether it replaces the old one.

**Public page `/p/<handle>`.** Profile header (avatar, handle, grade, "N things I made"),
up to 3 pinned pieces, the wall of approved pieces by module, and a page per piece (try
or view it, "I made…", optional teacher note, a snapshot of the blocks). No activity
graph, no likes or followers, no comments, no search, `noindex`.

**Child safety (fixed rules, not options).** No surname in the handle or on the page. Never
the play token in any public URL. Unpublish always works. Nothing public without an adult
approving.

**The hard part is the viewer, not the wall.** Each kind of lesson needs a read-only way
to show what was made. Today only web lessons export a file (`client/src/lib/webDownload.ts`)
and Module 7 prints a report (`client/src/components/workspace/GhostMapModal.tsx`); the
`/u/:handle/a/:slug` player returns 404 (`BACKLOG.md`, "Public link: does not exist").
v1 scope is OPEN (Q4).

---

## 7. Order

1. **A** (lesson count): independent, small, ships first.
2. **B + C + D data model, designed together, reviewed together**: attempts, archive
   read-only, submissions and published entries reference each other. One design review;
   separate migrations and PRs, each expand-only.
3. **B** ships (new attempt endpoint + child button).
4. **C** ships (archive read-only, restrict on published work).
5. **D** ships behind a flag: submit and review first, the public page last.
6. **Layout mockup of the public page** comes before D's UI code and after Q2/Q4 are
   answered.

---

## 8. Open questions (nothing below gets built until answered)

- **Q1.** Card wording: "finished by the whole class", or "finished by most" (and what is
  most)?
- **Q2.** Who can open a public page: anyone with the unlisted link, or only after a
  parent turns sharing on? Recommended: sharing off until a parent agrees once.
- **Q3.** How many new attempts per lesson (recommended: 2 after the first, so 3 in all),
  and can the teacher grant more for one child?
- **Q4.** What can be published in v1: only each module's final piece (bounds the
  viewers to build), or any lesson? Recommended: final pieces only.
- **Q5.** Profile per room (cheap, resets each term) or one lasting profile (needs a
  learner identity across rooms)? Recommended: per room in v1, handle built to move.
- **Q6.** Approval: teacher only, or teacher per piece plus parent once? Recommended:
  both.

## 9. Deferred, with the reason

- Teacher dashboard limited to the active lesson: D3, teacher guides in person.
- Two devices overwriting each other: D5, waits for supported home practice.
- AI at home and its budget: not decided; comes with home practice.
- Per-child unlock: not needed while unlocked lessons are reachable at home.
- Merging the three copies of the progress merge (`client/src/store.ts:1898`, `:1948`,
  `:2110`): a code-health refactor, not needed by this plan.
