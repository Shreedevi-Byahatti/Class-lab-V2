# Teacher-driven navigation — architect's review of the implementation brief

**Status:** REVIEW. Nothing implemented. Read against `agent/teacher-driven-nav-study` (prod
`99541ac` + the study). Tags: **[Certain]** read on this tree · **[Likely]** inference ·
**[Guessing]** no direct basis.

**Verdict.** The brief is buildable, but not as written. One of its two options for S0 is a
migration (class C, not B). Its test section assumes infrastructure that does not exist. The
follower in §2c is missing four guards without which it will either drag a class onto a blank
step or do nothing. And two of the five "settled" decisions have consequences the brief did
not price. Amend before building; the amendments are listed at the end.

---

## 1 · Things in the brief that are wrong on this tree

### 1.1 S0 option 2 is a migration, and the bug is smaller than stated
[Certain] `room_teacher_progress` has `primary key (room_id, teacher_id)` (`002_rooms.sql:35`).
"Scope the write by project id" means one row per (room, teacher, project): a PK change, applied
by hand to Supabase, plus a route change in `rooms.routes.ts:478-528`. That is class C under
CLAUDE.md §2 and triggers the release-verification protocol. The brief classifies S0 as B.

[Certain] The bug is real but not "live data corruption": `loadProject` applies the server row
only when `progress.project_id === projectId` (`store.ts:1614-1615`), so a preview of lesson B
overwrites the row and lesson A's *rehearsal* state is lost server-side; the local copy under
`class-lab-v1:room-<id>` survives. No student data is touched. Option 1 (clear room context on
the module-page links, mirroring `LandingPage.tsx:1256-1260`) is the only class-B fix and is
the right one. Say so in the brief instead of offering a choice.

### 1.2 The cited branch cannot be re-cited
[Certain] `git ls-remote --heads origin` has no `agent/paid-classes-g1-2`, and no remote branch
contains `docs/teach-the-machine-fix-plan.md` (117 heads checked). The DEV hook, `DoodleBench`
and the fix plan are therefore on an unpushed tree. Two consequences: the implementer cannot
"re-cite against the branch you are on" for those items, and when that tree merges it will add
navigation entry points (a DEV `__selectTask`, a `DoodleBench` "Next →") that are not in the
study's census and are not gated. Push the branch or list its entry points in the brief.

### 1.3 The test plan assumes infrastructure that is not there
[Certain] There are no store tests. The only client tests are `lib/catalog.test.ts` and
`lib/wipeGuard.test.ts`, both DOM-free pure modules, excluded from the client build
(`client/tsconfig.json:22`), and **not run by CI**: `ci.yml` has no `node --test` step and
`package.json` has no client test script (only `api/package.json:9`). The store cannot load under
`node --test` as it stands: its persist key reads `localStorage` at module load
(`store.ts:1988-1993`) and it imports the API client and quiz-progress modules that touch
`window`. So "gate closed → timers untouched" is not testable the way §4 describes. Options:
(a) extract `lib/stepTransition.ts` with pure `canNavigate(...)` and
`applyTransition(projectState, from, to, now)` and test those (matches the `wipeGuard` pattern);
(b) add a jsdom/store-factory harness. Pick (a) and add a CI step that runs the client tests.
Without the CI step the tests are decoration.

### 1.4 The server-merge rule in §2b is moot when it runs
[Certain] `loadProject` runs from the workspace mount effect (`ProjectWorkspacePage.tsx:458`
deps) and the presence `sync` that would populate `roomDrive` arrives later, after
`RoomAvatarStrip` has subscribed (`roomPresence.ts:58-68`). At merge time the gate is therefore
always open, the stale step is restored, and only the follower corrects it. The proposed test
("gate closed → merge does not move the child") would pass and prove nothing about that race.
The rule that matters is: **the follower runs after every hydration and wins**. Test that
ordering, not the merge in isolation. Keep the merge guard, but as belt-and-braces.

### 1.5 `system` is not "always pass"
[Certain] §2f lets every `system` source through. Two of the four `system` UI sites are
auto-advances: pick-pet (`:1476`) and image-step (`:1526`). A locked child who finishes an
image step would auto-advance past the teacher. The study marked them `system` because they
live in codeLab lessons (ages 5-8, not classroom content today); the brief should either make
them `child` or scope `system`-pass to hydration/resume/reset explicitly.

### 1.6 S1 is not purely class A and its "done tick" is wrong before the lock
[Certain] The study derived "done" as `completedCount >= teacherStepIndex + 1`, valid only
under a lock. S1 ships before the lock, children roam, and a child who skipped ahead has the
same count as one who finished in order. S1 needs each child's own
`completedTaskIds.includes(currentTaskId)` in presence, which is a new field on
`PresenceMember` (`roomPresence.ts:16-19`) and a change to `RoomAvatarStrip.tsx:88-92`. Small,
but it touches the realtime module, so classify B.

### 1.7 `inClassroomRoom` is not directly observable on the student side
[Certain] The student session carries `type?: "demo" | "paid"` (`studentSession.ts:21`), which
is `students.type`, not `classes.type`. They are equal by construction ("inherited from the
room; no mixing", `012_paid_classrooms.sql` Phase B), but the field is optional and absent on
cached sessions that predate it. The predicate must treat `undefined` as **not locked**.

---

## 2 · Gaps the brief does not address

### 2.1 The teacher's presence does not say which lesson she has open
[Certain] `RoomAvatarStrip.tsx:86-88` broadcasts `projects[roomProjectId]?.currentTaskId`, where
`roomProjectId` is the room's *active* lesson from `apiGetRoom` (`:61`), not the `/projects/:id`
she is looking at. §2c's "check the teacher's project id matches" has nothing to check. Required:
add `projectId` to the tracked payload and, for teachers, derive both `projectId` and
`currentTaskId` from the route. Not in the brief's file list.

### 2.2 Task-id validity
[Certain] The follower must verify the teacher's `taskId` exists in the child's loaded lesson
before calling `goToTask`. Deploy = merge with a ~60s rollout; a child whose tab loaded the old
bundle and a teacher on the new one can disagree on step ids (renamed/merged steps). An unknown
id renders a step with no board and no way back, which is precisely what
`ProjectWorkspacePage.tsx:404-427` exists to prevent. Fail open on unknown ids.

### 2.3 Teacher `currentTaskId: null` during the first seconds
[Certain] The teacher's `me` needs `store.userId` (set after whoami, `AuthGate.tsx:138`) and
her step needs `roomProjectId` from a poll (`RoomAvatarStrip.tsx:57-72`). Until both land she is
present with `currentTaskId: null`. The follower must treat `null` as "no instruction", not
"go to null". Under 2.1's fix the window shrinks but does not vanish.

### 2.4 Two teacher tabs or two devices
[Certain] Presence key is `teacher:<id>` and the reducer takes `refs[0]` (`roomPresence.ts:45`).
A teacher with the lesson open on a laptop and an iPad at different steps drives the class
nondeterministically. Decide: last `track` wins (needs a timestamp in the payload), or the
strip warns when two teacher refs exist.

### 2.5 Spoofing is trivial and must be written down as accepted
[Certain] The channel is public (`roomPresence.ts:36-38` sets only a presence key; no
`private: true`), students join with the anon key and no session (`supabase.ts:11-13`), and
`kind` is client-asserted. Anyone holding the room UUID can `track({ kind: "teacher", … })` and
drive or unfreeze the class. Not a six-year-old's threat, but a curious ten-year-old sibling's.
Supabase Realtime Authorization cannot fix it here because students have no auth. Accept for v1
in writing; the v2 answer is a server-minted, short-lived presence token checked on the teacher
side, or moving "who is teacher" to a server-written source.

### 2.6 A forced move mid-run does not stop the running program
[Certain] `onStop` (`AppLabPanel.tsx:713`) is wired only to the Run/Stop button (`:1058`); no
effect calls it on `currentTaskId` change. The step-change effects reset the stage (`:861`) and
the maths/trainer boards remount via `key={mathBoardTask?.id}` (8 sites, e.g. `:2066`), while
the worker keeps RPC-ing moves. Today a child can only cause this by clicking mid-run; a teacher
forcing 20 children at once will hit it every lesson. `goToTask` should stop the run first.
Board state held in component state (pizza order in progress, tower mid-build) is lost on
remount: that *is* work loss, and D3 says "never work". Blocks are safe: they are stamped per
step via `loadedTaskRef` (`AppLabPanel.tsx:473-477`, `:898`).

### 2.7 The LabConcepts reader is absent from the brief
[Certain] The reader's ‹ › cross step boundaries through `loadAt` (`:1830-1878`), which calls
`selectTask` at `:1851` and then sets the reader to the new step explicitly at `:1852-1877`. On
refusal the reader shows step X while everything else stays on the old step (study Q1). D2
("lock backward") must still allow paging *within* a step (`ConceptBeats.tsx:741-752` moves the
slide index only). The UI rule is "hide the boundary arrows, keep the slide arrows", and the
brief needs to say it.

### 2.8 D3 changes what the timer means
[Certain] `goToTask("teacher")` stops the child's current-step clock at the *move*. Under D3 a
fast child finishes in two minutes and waits six; PeekPanel then shows eight
(`PeekPanel.tsx:228-285` renders `timings[id].elapsedMs`). Either stop the clock at the "Done"
tick and let the transition be a no-op for an already-stopped timer, or document that elapsed
now means "time until the class moved". This is a product call the brief has already implicitly
made without saying so.

### 2.9 Late joiner and the progressive toolbox
[Likely] A child who opens the lesson while the teacher is on step 7 is jumped to 7 with steps
1-6 uncompleted. `roboLockedCategoryLabels(currentTaskId, completedTaskIds)`
(`AppLabPanel.tsx:788`) and the toolbox unlock by step index (`toolbox.ts:1156-1162`) may
present a toolbox that assumes earlier steps were done. Not checked per lesson; needs a
playthrough on a Tiny lesson with a late join before S3 ships.

### 2.10 Navigation out of the lesson is still free
[Certain] Nothing in the design stops a locked child from tapping the home link and opening
another unlocked lesson from `/projects` (`LandingPage`). The brief's "cannot move forward or
backward" is within one lesson. State the scope so nobody files it as a bug.

### 2.11 D1's flicker
[Certain] Presence is joined only under `/projects/:projectId` (`TopNav.tsx:24-28`, `:159`).
A teacher who tabs to `/rooms/:id` to copy a play link for a late joiner, or to `/portfolio`,
releases the lock; every child's arrows reappear; she comes back and they vanish and the
follower snaps everyone. The brief dropped the study's grace window on the grounds of "when in
doubt be absent", but a grace window and a heartbeat fallback are different things: a 10-15s
grace on a *seen* teacher does not create a false "present" from nothing. Reinstate it, or
accept the flicker explicitly.

### 2.12 The staging test needs an admin-provisioned classroom room
[Certain] D4 locks classroom rooms only, and classroom creation is admin-only
(`rooms.logic.ts:6-11`, `classroomCreateGate`). CLAUDE.md §4 says staging seeds "a demo room + a
student". The two-browser test in §4 cannot run until someone provisions a classroom room on
staging. Plan it now, not at S3.

### 2.13 Unmeasured numbers used as acceptance criteria
[Guessing] "within the presence leave window" is a test criterion with no number. Supabase's
presence timeout is not configured in this repo. Measure it on staging in S1 (it costs nothing
there) and write the number into the S3 acceptance test.

### 2.14 Synthetic task ids
[Certain] `NewCodeFileModal.tsx:45`, `:121` set `currentTaskId` to `code:<name>.<ext>`, not a
lesson step. Routing those through `goToTask` starts a timer on a non-step and pollutes
`taskTimings`. Keep the raw setter for them, or skip timers when the id is not in `lesson.tasks`.

### 2.15 S2 is one PR touching 20 sites in a 2,962-line file
[Likely] Split: S2a introduces `goToTask` and reroutes `selectTask` (12 consumers move for
free); S2b reroutes the five raw sites and adds the reader/splash/overlay guards. Each is
reviewable in one sitting; together they are not.

---

## 3 · Amendments before build

1. S0: prescribe option 1 (clear room context on `ModulePage` links). Drop option 2 or reclassify C.
2. §1.2: push `agent/paid-classes-g1-2` or enumerate its navigation entry points in the brief.
3. §4: replace "alongside the existing store tests" with the pure-module plan (1.3) and add a
   CI step. Replace the merge test with the "follower after hydration wins" ordering test (1.4).
4. §2f: `system` passes only for resume, hydration, reset, migration; auto-advances are `child` (1.5).
5. §2c: add `projectId` to presence and derive the teacher's payload from the route (2.1); add
   the unknown-id and null-id guards (2.2, 2.3); decide the two-tab rule (2.4).
6. §2d: reinstate a short grace window on a *seen* teacher, or accept the flicker in D1 (2.11).
7. New: `goToTask` stops a running program before transitioning (2.6); the reader keeps
   within-step paging and hides boundary arrows (2.7).
8. New decision for Suneet: what elapsed time means under D3 (2.8).
9. New prerequisite: a classroom room on staging (2.12); measure presence leave latency in S1 (2.13).
10. Write the spoofing limitation into the brief as accepted (2.5) and the lesson-scope limit (2.10).
11. Split S2 (2.15). Treat `code:` ids as non-steps (2.14).

## 4 · What I did not check
- Whether the toolbox actually locks a late joiner (2.9): needs a playthrough, not a read.
- Supabase presence leave latency and the Realtime Authorization setting on the project.
- Anything on `agent/paid-classes-g1-2`: not on the remote.
