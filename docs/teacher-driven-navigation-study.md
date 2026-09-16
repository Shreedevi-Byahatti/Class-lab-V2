# Teacher-driven navigation — study report

**Status:** STUDY ONLY. No feature code was written. Branch `agent/teacher-driven-nav-study`, cut from
`origin/claude/relaxed-galileo-vspgn` at `99541ac` (2026-09-16).
**Brief:** `docs/teacher-driven-navigation-brief.md` (committed beside this file, verbatim as received).
**Method:** every claim below was re-read on this checkout. The brief's line numbers were stale
(store.ts is 2170 lines, not ~1.8k; ProjectWorkspacePage.tsx is 2962, not ~2.2k), so every
citation here is fresh. Confidence tags: **[Certain]** = read the code/output · **[Likely]** =
strong inference · **[Guessing]** = no direct basis, needs a decision or a test.

---

## 1 · Verdict

**The one-choke-point design is sound, but the choke point is not `setCurrentTask` alone.**

[Certain] `setCurrentTask` (`client/src/store.ts:1069-1073`) is a plain setter and every UI
navigation path reaches it. Gating it is correct and necessary. But three things the brief did
not account for change the shape of the build:

1. **`currentTaskId` is also written by three server merges and by reset, not only by the
   setter.** `loadProject` spreads server state over local state in all three session modes
   (`store.ts:1622` teacher-in-room, `:1667` student `/api/play/progress`, `:1787` sandbox) and
   `resetProject` replaces the row (`store.ts:1050-1052`). These are effectively an ungated
   *remote* `setCurrentTask` (full list §3c). They are all `system` and, under the follower
   design, harmless: the follower effect snaps the child back to the teacher's step right
   after hydration. But they must be named, or a future reader will assume the setter is the
   only door.
2. **The gate must wrap the whole transition, not the setter call.** Every caller does
   `stopTimer(old); setCurrentTask(new); startTimer(new)` (`ProjectWorkspacePage.tsx:605-616`).
   If only the middle call refuses, the old step's timer is closed and can never reopen
   (`store.ts:1587` no-op once `completedAt` is set) and the new step's timer opens early and
   can never restart (`store.ts:1568` guard). Time-on-task for the rest of the lesson is then
   wrong. So the choke point should be a store action that owns stop/set/start together and
   returns whether it moved. `selectTask` becomes a thin caller of it.
3. **Broadcast is not needed for v1, and neither is a migration.** Presence already carries
   the teacher's `currentTaskId` to every student (`roomPresence.ts:60-66`, `:83-89`), and a
   rejoining child receives the full presence state on `sync` (`roomPresence.ts:41-56`). The
   teacher's presence row IS the room's current step for as long as she is present, and the
   moment she is absent the lock must fail open anyway (§Q2). So "durable source of truth" and
   "is the teacher here" are the same signal. Broadcast and `room_teacher_progress` reads are
   v2 concerns (§Q3).
4. **"Teacher present" must mean "teacher has THIS lesson's workspace open", not "teacher is
   logged in".** Presence is only joined inside `/projects/:projectId` (`TopNav.tsx:24-28`,
   `:159`). A teacher on the room dashboard, the module page or the home page is not in the
   channel. That is the right semantics for driving, but it must be stated as a product rule
   (§5).

Recommended shape: one store action `goToTask(projectId, taskId, source): boolean` that runs
stop/set/start atomically, guarded by a pure predicate `canNavigate(source, roomDrive)` over a
new, non-persisted `roomDrive` slice (teacher present? teacher's step? teacher's project?), written
only by `RoomAvatarStrip` (the one place that already sees presence). The student-side follower
effect calls it with `"teacher"`. `setCurrentTask` stays as the raw setter for `system` paths.
Everything else is UI affordance.

---

## 2 · Answers

### Q1 · The gate

**Design.** Add `source: "child" | "teacher" | "system"` and make the choke point a store
action that owns the whole transition: `goToTask(projectId, taskId, source = "child"): boolean`
= `canNavigate(source, get().roomDrive)` ? (stop old timer, set, start new timer, return true)
: return false. Default `"child"` so every unclassified caller is *locked* by default
(fail-closed for the gate, the safe direction for a live class; fail-open lives in Q2's
presence detection). `setCurrentTask` keeps its signature for the `system` hydration paths,
which never pair it with timers. `canNavigate` refuses only `"child"` while
`roomDrive.active`; `"teacher"` and `"system"` always pass.

**What the setter can and cannot see.** [Certain] The setter has no `lesson` in scope, so it
cannot tell "forward" from "backward" or "puzzle step" from "teach step"; it only sees ids. Any
policy that depends on step type (Q5's "refuse advance past an unanswered quiz") therefore
belongs on the teacher's side, not in the setter.

**Call-site census.** [Certain] `grep -rn setCurrentTask client/src` returns 8 direct callers
(3 files), plus the store definition. Six of them are in `ProjectWorkspacePage.tsx`; one of
those is the `selectTask` wrapper (`:605-615`), which itself has **12 consumers** (one of them a
prop fanned out to four sidebar components). The brief's "15" is therefore **7 raw + 1 wrapper
+ 12 wrapper consumers = 20 UI paths** (§3a-3b), plus **5 non-setter writes** the brief did not
list: three server merges, reset, and a one-off slug migration (§3c).

**Classification summary.**

| source | count | examples |
|---|---|---|
| `child` | 16 | rail ‹ › arrows, step chips/dots in four sidebars, LabConcepts ‹ › arrows, beats "Let's try!", "I did it! →", splash "Next Level", trainer "Next step →", passing Run/Check, editor tab click, character-sheet done, new-file wizard |
| `system` | 4 UI + 5 non-setter | resume-on-load (`:423`), pick-pet auto-advance (`:1476`), image-step auto-advance (`:1526`), intro overlay "Let's start" (`:2788`); server merges (`store.ts:1622`, `:1667`, `:1787`), reset (`:1050`), slug migration (`:2078`) |
| `teacher` | 0 today | the new follower effect (§Q3) is the only one |

The child/system split is a judgment call in four places (flagged `⚖` in §3): the win-splash "Next
Level" button, the trainer board's "Next step →" (`TrainerStage.tsx:1953-1960`), the
"I did it! →" CTA (`SproutSidebar.tsx:1031-1035`) and the codeLab passing-Run advance
(`ProjectWorkspacePage.tsx:979-983`). They are *triggered by* the child but *represent*
"the child finished". Recommendation: classify them as **`child`** (locked). Reason: the
product statement is "a student cannot move forward on their own"; a fast child finishing
a puzzle is exactly the case the lock exists for. Completion must still be recorded (below).

**What breaks if `system` auto-advance is refused.** [Certain] Every auto-advance site calls
`markTaskComplete` / `unlockConcepts` *before* `setCurrentTask`, and the setter is the last
call in the sequence. Read them:
- pick-pet: `markTaskComplete` `:1467`, `unlockConcepts` `:1468`, then `setCurrentTask` `:1476`.
- image steps: `:1520-1522` then `:1526`.
- maze splash next: `markTaskWon`/`markTaskComplete` happen in `handleMazeWin` (`:1655-1679`);
  `handleMazeNext` (`:1692-1712`) only navigates.
- codeLab Run: `markTaskComplete` `:665`, then `selectTask` `:673`.
So refusing the navigation **does not lose credit**: the step is marked done, XP is paid, the
concept unlocks. The child simply stays on the finished step. That is the desired behaviour.

Two things DO break and need handling:
1. **Timers (the serious one).** `selectTask` (`:605-616`) calls `stopTimer(old)` at `:608`
   *before* the setter, then `startTimer(new)` at `:611` after it. The raw sites do the same
   (`:423-424`, `:1476-1477`, `:1526`, `:1697-1699`, `:2788-2789`). `startTimer`/`stopTimer`
   (`store.ts:1565-1603`) never read `currentTaskId`; they key on the argument. So a refusal in
   the middle leaves: the *current* step's timer closed (`completedAt` set, `stopTimer` is a
   no-op from then on, `:1587`), and the *next* step's timer already open (`startTimer` returns
   early once `startedAt` exists, `:1568`), so when the teacher later moves the child the
   elapsed for the next step includes the whole wait. This is why the gate must wrap the whole
   transition (Verdict §2), and it is the reason this is class B.
2. **Splash and overlay dismissal.** `handleMazeNext` clears `mazeWinTaskId` (`:1710`) whether
   or not navigation happened, so the splash closes and the child sits on the won board. Fine.
   The intro overlay's "Let's start" (`:2778-2793`) marks task 1 done and then (`:2794-2796`)
   switches to the BlockLab tab even if the advance was refused — on a Tiny lesson that lands
   the child on the canvas of a *teach* step. Needs a guard.

**Does anything assume `currentTaskId` changed after calling it?** [Certain] Yes, indirectly,
through the step-change effect keyed on `currentTaskIdForSync` (`:1381-1433`): it swaps the
LabConcepts entry, and switches the centre tab. If the id does not change the effect does not
fire, which is correct. But two callers set UI state *outside* that effect assuming the move
happened: `handleMazeNext` `:1703` (`setActiveTabId(concepts)`) and `onLetsStart` `:2795`.
`selectTask` `:614` also does it for trainer lessons. These become "tab flips with no step
change". Harmless on maze (returns to the current step's concept), wrong on the intro overlay.
The worst one is the reader: `loadAt` calls `selectTask(n.task.id)` at `:1851` and then sets
`labConcepts` to step X explicitly at `:1852-1877`, so on refusal the reader shows step X's
slides and "X of N" (`:1936`) while the rail, board, toolbox, hints and grading target
(`:652`) stay on the old step, and every further arrow press widens the gap. The
`browsingConceptsRef` flag set at `:1850` also stays armed (consumed only by a real change at
`:1421-1424`). Both must be guarded by the action's boolean return. On the plus side, the
Blockly board is keyed on `currentTaskId` (`AppLabPanel.tsx:850`, `:861`, `:920`) and presence
re-tracks only on change (`roomPresence.ts:91`), so neither can desync; and a teacher-driven
change resets the board exactly as a click does.

### Q2 · Fail-open

**Detection.** [Certain] Presence already distinguishes teacher from student by key:
`kind: "teacher"` is set in `RoomAvatarStrip.tsx:81` and tracked in `roomPresence.ts:60-66`.
`teacherPresent = Object.values(peers).some(p => p.kind === "teacher")` is computable today
from the value `useRoomPresence` returns (`:92`). Presence `sync` fires on every join and
leave, so a closed teacher tab is observed within Supabase's presence timeout (not configured
in the repo; Supabase default is on the order of seconds — **[Guessing]** the exact figure,
verify on staging).

**Where it should live.** The gate is in the store and cannot call a hook. The only component
that sees presence is `RoomAvatarStrip` (mounted for both roles, `TopNav.tsx:159`). So:
add a small store slice `roomDrive: { teacherPresent: boolean; teacherTaskId: string | null;
teacherProjectId: string | null }` plus a setter, written from an effect in `RoomAvatarStrip`
whenever `peers` changes. The gate reads `roomDrive`; the sidebar reads the same slice to
render the "your teacher is driving" state (Q4). One writer, two readers, no new channel.

**Is presence alone enough, or is `last_seen_at` needed?**
[Certain] The `last_seen_at` fallback in `RoomAvatarStrip.tsx:109` is **student-only**:
- the heartbeat in `App.tsx:76-85` pings only when `isStudentSession()` is true (`:78`);
- `/api/play/ping` is `requireStudent`-gated (`play.routes.ts:123`) and `touchLastSeen` writes
  `students.last_seen_at` (`playAuth.ts:96-104`, `:113`);
- the `teachers` table has no `last_seen_at` — the only such column is on `students`
  (`001_classroom.sql:46`);
- the student's roster comes from `/api/play/hello` with no timestamps (`play.routes.ts:100-108`,
  `studentSession.ts:16-17`), so the student side has nothing to fall back to even if one existed.
Conclusion: **for the lock, presence is the only signal available, and that is acceptable
because the failure mode of a false "absent" is fail-open** (children navigate freely, which
is today's behaviour). The dangerous direction — a false "present" freezing a room — cannot
happen with presence: when the socket drops the child's own client leaves the channel and
sees zero peers.

One real risk [Likely]: **socket flap.** If the *child's* socket drops for a few seconds, the
lock releases, the child can click ahead, and when it reconnects the follower effect drags
them back to the teacher's step. Mitigation: a short grace (e.g. keep `teacherPresent` true
for ~10s after last seen) before releasing, and the follower snapping back is actually the
correct end state.

### Q3 · Rejoin

**Recommendation: presence, not a table, and no migration.**
[Certain] On (re)subscribe the `presence sync` handler rebuilds the whole map from
`ch.presenceState()` (`roomPresence.ts:41-56`), which includes the teacher's `currentTaskId`.
A child who reloads mid-class therefore learns the teacher's step within one presence round
trip, with nothing fire-and-forget involved. The "durable source" is the teacher's live client,
and the moment there is no teacher there is no lock to restore.

**Why not `room_teacher_progress`.** It already holds `current_task_id` and is written by the
teacher on every debounced save (`store.ts:1950-1958`, `rooms.routes.ts:478-528`), and it is in
the realtime publication (`002_rooms.sql:50`). But:
- [Certain] its RLS is `teacher_id = auth.uid()` select-only (`002_rooms.sql:45-47`), and
  students have no Supabase auth at all (`supabase.ts:11-13` anon key; `001_classroom.sql:38-39`
  "students have NO auth account"). A student cannot subscribe to it via `postgres_changes`.
- The only student-reachable path would be a new REST field on `/api/play/hello` or a new
  `/api/play/room-step` polled endpoint. That is a deploy-affecting `api/` change (release-
  verification protocol) for a value presence already delivers.
- Its `current_task_id` is the teacher's step **in the room's project only** (`saveProject`
  writes whatever project she is on, `rooms.routes.ts:522`; upsert key is `(room_id, teacher_id)`,
  so a preview of another lesson overwrites it, `:517-520`). Presence has the same scope
  (`RoomAvatarStrip.tsx:86-88` broadcasts `projects[roomProjectId]`), so neither is worse, but
  the table adds no truth presence lacks.

**Why not a `classes` column.** Migration by hand (CLAUDE.md §3), a new write route, and it
would still need a push mechanism to reach an open tab (`LandingPage.tsx:272-276` documents that
today's `/hello` refresh only happens on landing). Cost: C-class change for no v1 benefit.

**The student's server merge is already a "rejoin" path.** [Certain] On every workspace mount
a student's `loadProject` spreads `/api/play/progress` state over local (`store.ts:1667`), so a
reload restores the step the child last saved, then the follower effect (presence `sync`)
moves them to the teacher's step. Order is fine; just do not add a second competing restore.

**When a table becomes necessary** [Likely]: if Suneet wants the lock to survive the teacher
being *absent* (e.g. "class stays on step 4 while I step out"), or wants a step-move history.
Then `room_teacher_progress.current_task_id` surfaced through `/api/play/hello` (+ a poll) is the
no-migration route; `classes.active_task_id` is the migration route.

### Q4 · Mixed pace

**What the teacher needs at a glance.** [Certain] Presence already carries `completedCount`
(`roomPresence.ts:18`, `:65`, `:88`), merged per member in `RoomAvatarStrip.tsx:106`, and the
teacher knows her own `currentTaskId` and the lesson order. But `completedCount` is a *count*,
not a set: a child who skipped step 3 and did step 4 has the same count as one who did 3 and
not 4. Under a lock skipping cannot happen, so count is enough for v1 **[Likely]**, and the
smallest change is:
- teacher side: `doneCurrent = m.completedCount >= indexOf(teacherTaskId) + 1` per student pip;
  render a ✓ ring on the pip (`AvatarPip`, `RoomAvatarStrip.tsx:146-211`) and a "3/5 done"
  pill beside the strip. Zero new data; one derived boolean.
- More exact but one field more: have the student also track `currentDone: boolean`
  (`completedTaskIds.includes(currentTaskId)`) in presence. Still no schema, no API.

**What the child sees while waiting.** Today's iPad strip already has a 🔒 badge vocabulary on
locked tiles (`SproutSidebar.tsx:438-451`) and a disabled centre CTA with a lock label
(`:1015-1029`). Reuse that exact pattern: when `roomDrive.active` and the child's Next would be
refused, render the centre CTA disabled with the teacher's avatar and a line such as
"Wait for [Teacher name]" instead of a greyed "→". [Certain] The teacher's name is available on
the student side from `studentInfo.teacher.name` (`studentSession.ts:16`, filled at
`PlayPage.tsx:26`). The ‹ › arrows (`:956-965`, `:1075-1087`) should be hidden, not merely
disabled, so there is nothing to mash. What must NOT happen: the current "🔒 Run your program
first" label (`:1011-1013`), which would tell a child who has already won that they have not.

**What the fast child does.** Nothing changes on the board: a won maze stays interactive
(`handleMazeNext` leaves the program in place, `:1704-1708` comment). The "Great work, wait for
the class" state is the same idle state a child sits in today after a win with the splash
dismissed. [Guessing] whether a "try it again" affordance is wanted; that is a product call (§5).

### Q5 · Checkpoints

**Recommend: the teacher sees who has answered; no refusal.** Reasons:
1. [Certain] Nothing is lost on advance. Quiz answers are written to localStorage on submit
   (`quizProgress.ts:9-13`, `:54-80`) and posted as a `quiz_answer` event on submit
   (`ConceptBeats.tsx:255-271`, `LabConceptsPanel.tsx:647-660`). A forced advance discards only
   the *opportunity* to answer, never an answer.
2. [Certain] Quizzes are not steps. In the 29 registered lessons the `task.quiz` (QuizModal)
   field is used **zero** times; every quick-check is a beat inside a `teach` step (`beatQ`
   column in §3c) or a `theory.check` on a codeLab step. A "checkpoint step" the setter could
   recognise does not exist, and the setter cannot see beats anyway (Q1).
3. A refusal that blocks the teacher on one absent or disengaged child is the same freeze
   Q2 exists to prevent, moved to the teacher's side.

What to build instead: the PeekPanel already shows per-step quiz results live
(`PeekPanel.tsx:99-108`, `subscribeStudentQuizEvents` `roomPresence.ts:172-193`). The gap is
*at a glance*: a per-pip "answered current check" mark needs the student to include
`answeredCurrent: boolean` in presence (derived from `quizProgress` for the current step's
beats). Same channel, one more field. Show a soft warning on the teacher's Next
("2 of 3 answered — move on?") rather than a hard stop.

### Q6 · Scope and risk

**Files that must change (v1, presence-only).**

| file | change | class |
|---|---|---|
| `client/src/store.ts` | `goToTask(source)` action owning stop/set/start; `roomDrive` slice (not in `partialize`); pure `canNavigate` | **B** |
| `client/src/pages/ProjectWorkspacePage.tsx` | `selectTask` → `goToTask`; 5 raw stop/set/start sites → `goToTask("system"/…)`; guard `loadAt` `:1850-1877`, `handleMazeNext` `:1703-1710`, `onLetsStart` `:2794-2796`, trainer tab flip `:614` on refusal | B |
| `client/src/components/rooms/RoomAvatarStrip.tsx` | derive `teacherPresent`/`teacherTaskId` from `peers` → store; follower effect (student); ✓/count pills (teacher) | B |
| `client/src/components/workspace/SproutSidebar.tsx` | "teacher is driving" CTA state; hide ‹ › | A→B (logic on a presentational file) |
| `client/src/components/workspace/ShellSidebar.tsx` | same for the ‹ › and dots (`:92`, `:128`, `:146`) | A |
| `client/src/components/workspace/LessonSidebar.tsx` | same for the step list (`:530`) | A |
| `client/src/components/workspace/CodeLabSidebar.tsx`, `StepTracker.tsx` | same for `:224`, `:45`, `:112` (codeLab only) | A |
| `client/src/components/tools/NewCodeFileModal.tsx` | pass `"child"` (`:45`, `:121`) — codeLab only | A |
| `client/src/lib/realtime/roomPresence.ts` | optional: `currentDone`/`answeredCurrent` fields | B |
| `client/src/lib/blockly/stages/TrainerStage.tsx` | none if PWP's `onAdvance` (`:2073`) is gated; label only if the strip's "Next step →" should read differently | A |

No `api/`, no migration, no `vercel.json`: the release-verification protocol is **not** triggered
in v1. Overall blast radius **B** (store logic + workspace state), with one C-adjacent caveat:
`store.ts` is the persisted god-object; a `roomDrive` slice must be excluded from `partialize`
(`store.ts:1994-2003`) so a stale "teacher present" is never rehydrated from localStorage.

**Stage / lesson types that behave oddly under a lock.** [Certain, from the registry table §3c]
- `trainer` (5 Blip lessons): the board has its own "Next step →" (`TrainerStage.tsx:1953-1960`)
  wired to `onAdvance` → `selectTask` (`ProjectWorkspacePage.tsx:2073-2081`). Under a lock the
  button is a no-op; the strip should hide it when `roomDrive.active`.
- `maze`/`sink`/`shootout`/`archery`/`pizza`/`candy`/`tower`/`bridge`/`coord`/`probability`/
  `linear`: all advance through the splash's "Next Level" (`:2862` → `handleMazeNext`) or the
  rail CTA. `quietWin` steps (`schema.ts:1684`) skip the splash and rely on the rail; same gate.
- `workshop` (robo, world-cup): suppresses the splash (`:1657`), advances only through the rail
  "I did it!" — clean.
- `teach` (every Tiny/maths/Blip lesson): the LabConcepts ‹ › arrows advance steps via `loadAt`
  (`:1819-1852`) — gated through `selectTask` `:1851`, but `browsingConceptsRef` `:1850` is set
  first and consumed by the next real step change (`:1421-1424`): a refused move leaves the flag
  armed, so the teacher's next push will land the child on the concepts tab instead of the
  canvas. Needs a reset on refusal.
- `codeLab` (comic, planner-blocks, hero-comic-studio; ages 5-8, not the K-2 target): the
  passing-Run advance (`:979-983`), the `next` CTA (`:1130-1140`), tab clicks (`:2349-2353`) and
  the new-file wizard. All `child`. Lowest priority: these are not classroom lessons today.
- **`DoodleBench` does not exist** in this repo (`grep -rln DoodleBench client/src` is empty);
  the brief's example is stale.
- **The `StageType` union has 15 members, not 13** (`registry.tsx:18`).

**Test plan.**
1. Static (safe, CI already runs them, `.github/workflows/ci.yml:26-48`): `pnpm typecheck`,
   `pnpm build`, `pnpm validate:lessons` (untouched content, but §5 gate), headless playtests.
2. Unit: the gate predicate is pure; test it under `node --import tsx --test` the way
   `client/src/lib/wipeGuard.test.ts:1-5` does (DOM-free module). Cases: no room → allow all;
   room + teacher absent → allow all; room + teacher present → allow `teacher`/`system`,
   refuse `child`; grace window.
3. Two-browser on **staging** (never `.env`, CLAUDE.md §4): the pattern exists in
   `scripts/blipcarry-staging.mjs:1-30` (spawns the API with `.env.staging`, signs a throwaway
   teacher in through the real AuthGate, drives Chromium via Playwright `1.56.1`,
   `package.json:37`). Extend it: context A = teacher enters the seeded demo room and opens the
   lesson; context B = `/play/<token>` for the seeded student. Assert: (a) B's ‹ › are hidden
   and the CTA reads "wait"; (b) A clicks Next → B's `currentTaskId` follows within N s;
   (c) close A → B's arrows return; (d) reload B mid-class → B lands on A's step; (e) B wins a
   maze → step marked complete, `currentTaskId` unchanged.
4. Manual on the staging Vercel app with a real iPad for the child side (Safari suspends
   sockets in background tabs, `App.tsx:74-76` comment) — the flap case in Q2.

### Q7 · Standalone untouched

**The discriminator.** [Certain] There are two, one per role, and they are independent:
- Teacher: `getRoomContext()` = `localStorage["classlab_room_id"]` (`roomContext.ts:10-15`),
  set by `enterRoom` (`:17-20`, called from `RoomDetailPage.tsx:175` and `RoomsListPage`),
  cleared by `leaveRoom`. Read at persist-key time (`store.ts:1988-1990`) and in
  `RoomAvatarStrip.tsx:36`.
- Student: `isStudentSession()` + `studentInfo.classId` (`studentSession.ts:44-46`, `:8`;
  `RoomAvatarStrip.tsx:36`). A student is *always* in a room; there is no student sandbox.

**Is `getRoomContext()` sufficient?** For the teacher's *namespace*, yes — it is already the
persist-key switch. For the *lock*, the right predicate is not "room context set" but
"`roomDrive.teacherPresent` (from presence) and I am a student". A teacher is never locked
(she is the driver), so the teacher-side value of `getRoomContext()` only decides whether she
*broadcasts*, which it already does. Sandbox = `getRoomContext() === null` = no presence channel
joined (`useRoomPresence` returns early at `roomPresence.ts:35`) = `roomDrive` never set =
gate allows everything. Standalone is untouched by construction, provided `roomDrive` defaults
to inactive and is not persisted.

**Teacher previewing from the module page while a room exists.** [Certain] `ModulePage.tsx:191-197`
renders a plain `<Link to="/projects/<id>">` and never touches room context (no `roomContext`
import in that file). `LandingPage.tsx:1256-1260` is the only place that clears the room on a
project click. So a teacher who entered a room, navigated to `/modules/...`, and pressed
"▶ Preview" is **still in the room**: her store namespace is `class-lab-v1:room-<id>`, her
presence broadcasts, and her `saveProject` overwrites `room_teacher_progress` for that room
with the *previewed* project (`rooms.routes.ts:517-522`, keyed only by room+teacher). Two
consequences for this feature:
- presence `currentTaskId` is read from `projects[roomProjectId]` (`RoomAvatarStrip.tsx:86-88`),
  i.e. the room's active lesson, **not** the previewed one. Students on the active lesson would
  keep following her *last stored step in their lesson*, which is stale but not wrong-lesson.
  Recommend the follower effect additionally checks `teacherProjectId === my projectId`
  (add the teacher's live `projectId` to presence) and fails open when they differ.
- [Likely] the "Leave room" pill (`TopNav.tsx:181-200`) is the only way out; a teacher who
  forgets is silently driving from another lesson. Worth a visible "driving room X" indicator.

---

## 3 · Call-site tables

### 3a · Direct `setCurrentTask` callers (8) — `grep -rn setCurrentTask client/src`

| # | file:line | current purpose | proposed `source` |
|---|---|---|---|
| 1 | `pages/ProjectWorkspacePage.tsx:423` | resume-on-load when stored step no longer exists (falls forward to first incomplete) | `system` |
| 2 | `pages/ProjectWorkspacePage.tsx:610` | inside `selectTask` wrapper — see 3b | passthrough (default `child`) |
| 3 | `pages/ProjectWorkspacePage.tsx:1476` | pick-pet auto-advance after pet sprite exists (App Lab lessons) | `system` |
| 4 | `pages/ProjectWorkspacePage.tsx:1526` | image-step auto-advance once `cta.saveAs` asset exists (comic lessons) | `system` |
| 5 | `pages/ProjectWorkspacePage.tsx:1698` | win-splash "Next Level" (`handleMazeNext`, wired at `:2862`) | ⚖ `child` (child-pressed; credit already recorded at `:1655-1679`) |
| 6 | `pages/ProjectWorkspacePage.tsx:2788` | intro overlay "Let's start": credits the video step, advances | `system` (first entry; but see Q1 tab-flip guard) |
| 7 | `components/tools/NewCodeFileModal.tsx:45` | new code file → becomes current task (codeLab) | `child` |
| 8 | `components/tools/NewCodeFileModal.tsx:121` | same, wizard variant | `child` |

Also: `pages/ProjectWorkspacePage.tsx:141` (brief's "DEV hook") — **not found**; `grep -n
"import.meta.env.DEV" ProjectWorkspacePage.tsx` returns nothing. The brief's citation is stale.

### 3b · `selectTask(taskId)` consumers (12) — `grep -n selectTask ProjectWorkspacePage.tsx`

| # | file:line | trigger | proposed `source` |
|---|---|---|---|
| 9 | `:673` | web-runtime ✓ Check passes → advance | ⚖ `child` |
| 10 | `:983` | codeLab passing Run → advance | ⚖ `child` |
| 11 | `:1140` | `handleTaskCta("next")` — planner-blocks "Continue" | `child` |
| 12 | `:1851` | LabConcepts ‹ › arrows / dots (`loadAt`) crossing a step boundary | `child` |
| 13 | `:1979` | beats "Let's try!" on a teach step → complete + advance | `child` |
| 14 | `:2008` | beats end on a non-teach step → complete + advance | `child` |
| 15 | `:2080` | Trainer board "Next step →" (`onAdvance`, `TrainerStage.tsx:1953`) | ⚖ `child` |
| 16 | `:2353` | editor tab click on a task-named tab (codeLab) | `child` |
| 17 | `:2572` | `CodeLabSidebar onSelectTask` → step list `CodeLabSidebar.tsx:224`; `StepTracker.tsx:45`, `:112` (codeLab) | `child` |
| 18 | `:2604` | `ShellSidebar onSelectTask` → dots `:92`; ‹ `:128`; › `:146` (embedded-stage layout) | `child` |
| 19 | `:2636` | `SproutSidebar onSelectTask` → chips `:259`,`:485`; ‹ `:956`; "I did it! →"/"Next step →" `:1034`; › `:1077` | `child` |
| 20 | `:2674` | `LessonSidebar onSelectTask` → step list `:530` | `child` |
| 21 | `:2730` | character-sheet FAB done → advance | `child` |

### 3c · Non-setter writes to `currentTaskId` (from the background sweep)

[Certain] From a delegated read-only sweep of `client/src` (every `currentTaskId:` inside
`set(`, every `useStore.setState(`, every `...serverState` spread), cross-checked by me at
`store.ts:1660-1670`.

| file:line | mechanism | trigger | moves the child? | proposed `source` |
|---|---|---|---|---|
| `store.ts:1622` | `...serverState` spread, teacher-in-room `loadProject` (`room_teacher_progress.extra`) | workspace mount | yes (teacher only) | `system` |
| `store.ts:1667` | `...serverState` spread, student `loadProject` (`/api/play/progress`) | every workspace mount / reload | **yes — the classroom one** | `system` (follower corrects it) |
| `store.ts:1787` | `currentTaskId: serverState.currentTaskId ?? local` (sandbox `/api/state`) | mount | yes (teacher sandbox, out of scope) | `system` |
| `store.ts:1050-1052` | `resetProject` replaces row with `newProject()` → `undefined` | Settings "Reset…" (`SettingsModal.tsx:317`); **teacher-only** (`SettingsModal.tsx:263` returns null for students) | teacher only | `system` |
| `store.ts:2078-2091` | slug migration `robo-big-day-out-v2` → `robo-big-day-out` moves the row | boot, once | one lesson, once | `system` |
| `store.ts:2044`, `:2093-2096` | persist rehydrate | boot | restores local only | n/a |
| `store.ts:473` via `ensureProject` `:1015-1016` and ~30 `?? newProject()` fallbacks | creates a row with `currentTaskId: undefined` | first touch | no (guarded) | n/a |
| `preview-rail.tsx:47`, `:61`; `preview-blipcarry.ts` | dev harness `setState` | never in the product bundle | no | n/a |

No production component writes `projects` via `useStore.setState` (the only hit,
`ProjectWorkspacePage.tsx:601`, writes `leftSidebarOpen`). No stage under
`lib/blockly/stages/` reads `currentTaskId` (zero grep hits); stages are driven by props and
React `key` from the workspace page. Server-side, nothing originates a step change:
`play.routes.ts:261` writes `current_task_id` from the client blob; `rooms.routes.ts` only
reads it. There is no "push a step" endpoint today.

### 3d · Registered lessons (29) — `index.json` walked with node

| lesson | tasks | mode | stage | age | stageTypes | beat quizzes | theory.check | self-advance path |
|---|---|---|---|---|---|---|---|---|
| robo-big-day-out | 12 | stepFocus | maze | K-2 | maze 10 · workshop 1 · none 1 | 0 | 0 | splash |
| robo-junior | 7 | stepFocus | maze | K-1 | maze 5 · teach 1 | 3 | 0 | splash |
| tiny-l1 … l9 (9 lessons) | 12–14 | stepFocus | maze / sink | 1-2 | teach 6 · maze/sink 6-8 | 8 each | 0 | splash + beats |
| pizza-fractions | 11 | stepFocus | pizza | 3 | teach 6 · pizza 5 | 13 | 0 | splash |
| candy-shop-combos | 10 | stepFocus | candy | 1 | teach 4 · candy 6 | 11 | 0 | splash |
| maya-tower-crew | 11 | stepFocus | tower | 2 | teach 5 · tower 6 | 11 | 0 | splash |
| bridge-builder | 13 | stepFocus | bridge | 4 | teach 7 · bridge 6 | 16 | 0 | splash |
| world-cup-penalties | 13 | stepFocus | shootout | 3-5 | teach 4 · shootout 8 · workshop 1 | 7 | 0 | splash / rail |
| archery-game | 12 | stepFocus | archery | 5-6 | teach 4 · archery 8 | 8 | 0 | splash |
| coord-city-g5 / g6 | 12 | stepFocus | coord | 5 / 6 | teach 5-6 · coord 6-7 | 10-11 | 0 | splash |
| probability-claims-g7 | 10 | stepFocus | probability | 7 | teach 7 · probability 3 | 16 | 0 | splash |
| linear-plans-g8 | 11 | stepFocus | linear | 8 | teach 6 · linear 5 | 22 | 0 | splash |
| blip-l1 … l5 (5 lessons) | 11–12 | stepFocus | trainer | 3-5 | teach 6 · trainer 5-6 | 9-10 | 0 | board "Next step →" |
| comic-origin | 9 | codeLab | – | 7-8 | none | 7 | 0 | Run / image / arrows |
| hero-comic-studio | 10 | codeLab | – | 7-8 | none | 0 | 7 | Run / arrows |
| planner-blocks | 13 | codeLab | – | 5-7 | none | 0 | 6 | `next` CTA / Run |

`task.quiz` (QuizModal, `ProjectWorkspacePage.tsx:2799-2806`): used by **0** lessons.

---

## 4 · Recommended build order (smallest shippable slice first)

1. **Slice 0 — observe only (class A, one PR).** Teacher pips gain the ✓ ring / "n of m done"
   from `completedCount` (`RoomAvatarStrip.tsx:106`). No lock. Ships value to the teacher
   today and validates that presence is timely enough in a real room. Also fixes the tooltip
   that says "currently on a step" without naming it (`:159-160`).
2. **Slice 1 — the gate (class B, one PR).** `goToTask(source)` + `roomDrive` slice +
   pure predicate + unit test; all 21 UI sites classified per §3; the four refusal guards
   (reader `loadAt`, splash, intro overlay, trainer tab flip). Shipped **inert**: `roomDrive`
   is never written yet, so behaviour is byte-identical. Revert = one commit.
3. **Slice 2 — student follows (class B).** `RoomAvatarStrip` writes `roomDrive` from `peers`
   and runs the follower effect (`setCurrentTask(p, teacherStep, "teacher")`) with the
   same-project check. Sidebars render the "wait for your teacher" CTA and hide ‹ ›. Behind a
   platform flag (`api/_utils/platformFlags.ts` exists — `flag()` is imported at
   `rooms.routes.ts:15`; confirm a client-readable equivalent before relying on it) or a room
   `type === "classroom"` check so demo rooms are untouched first.
4. **Slice 3 — quiz visibility (class B).** `answeredCurrent` in presence; soft warning on the
   teacher's Next. Optional.
5. **Deferred — durable step (class C).** Only if §5 decides the lock must outlive the
   teacher's presence.

Every slice is client-only; none triggers the release-verification protocol. Slice 1 is the
one that touches the god-object and needs the confidence block + test.

---

## 5 · Open decisions for Suneet (product, not engineering)

1. **Does "teacher present" mean "teacher has this lesson open"?** With presence as the
   signal, a teacher on the room dashboard or module page is *absent* and children roam.
   Options: (a) accept — she drives only from inside the lesson [recommended: it is honest,
   and it is what presence can prove]; (b) treat "logged in anywhere" as present [needs a
   teacher heartbeat that does not exist, Q2]; (c) durable lock that survives absence
   [migration/route, Q3].
2. **Backward too?** The brief says "cannot move forward or backward". The LabConcepts ‹ ›
   also page *slides within a step* (`:1938`), which stays free. Confirm that re-reading the
   *previous step's* concept during a puzzle is forbidden. Recommendation: lock both for v1,
   simplest rule for a six-year-old.
3. **What does the fast child do while waiting?** Options: idle on the won board
   [recommended for v1: zero new UI]; a "play again" reset of the current puzzle; a
   Challenge-Bank extra (the doc at `differentiation-and-checkpoints.md:21` names this as
   authored content, not built).
4. **Demo rooms or classroom rooms only?** `classes.type` exists (`012_paid_classrooms.sql:43-45`)
   and reaches the student as `studentInfo.type` (`studentSession.ts:21`). Recommendation:
   classroom rooms first; demo rooms (the free funnel) keep free navigation until it has been
   seen live.
5. **Quiz gate: soft warning vs hard refusal** — recommendation in Q5 is soft.
6. **Should a teacher's own Next carry a confirmation when n < m are done?** Cheap, and it
   is the "information to time the move" the brief asks for.

---

## 6 · What I could NOT determine

- **Supabase presence leave latency and heartbeat interval.** Not configured in the repo
  (`roomPresence.ts:36-38` only sets the presence key); the value governs how long children
  stay locked after a teacher tab dies. Measure on staging before choosing a grace window.
- **Whether Realtime "private channels / RLS authorization" is enabled on the Supabase
  project.** The client never passes `private: true`, and students join with the anon key and
  no session, so today's presence must be working on public channels — but I cannot see the
  dashboard setting. If it were flipped on, presence (and this design) would break for students.
- **The brief's `docs/teach-the-machine-fix-plan.md:97` (live 1:3 ratio).** The file does not
  exist on this branch (`sed` returned "No such file"); the 60-student cap at
  `rooms.routes.ts:129` is the only size constant. I did not find a 1:3 constant anywhere
  (`grep -rn "1:3" docs/` hits only an unrelated audit row).
- **Whether `flag()` platform flags are readable client-side.** Seen only in `api/`.
- **Real-device behaviour** of Safari background-tab socket suspension on the child's iPad
  (documented as a known issue at `App.tsx:74-76`; that comment is why the student heartbeat
  exists). The lock's flap behaviour under it is untested.
- **The brief's `ProjectWorkspacePage.tsx:141` DEV hook** — not present in this checkout.

No `pnpm` gate was run: this PR adds documentation only (no source, content, or `api/` change),
so `typecheck`/`build`/`validate:lessons` are not exercised by it.
