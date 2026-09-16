# Teacher-driven navigation — implementation brief

**Status:** BUILD — **v2, amended** after the architect's review
(`teacher-driven-navigation-impl-brief-review.md`). Ship in slices, in the order below.
Stop and report between slices.

> **v1 of this brief was not buildable.** The review found three things wrong on the tree and
> four missing guards, and every one I spot-checked held. What changed, so nobody builds from
> a stale copy:
> - S0's "scope the write by project id" is a **primary-key change** (`room_teacher_progress`
>   is `primary key (room_id, teacher_id)`, `002_rooms.sql:35`) — class C, not B. Removed; only
>   option 1 remains.
> - The test plan assumed store tests and a client runner in CI. **CI ran no client tests at
>   all** — verified, and now fixed in a separate commit (`ci.yml` runs `pnpm test:client`).
>   The gate logic still has to be a pure module to be testable.
> - The §2b merge rule is **moot when it runs**: hydration happens on mount, before presence
>   `sync` populates `roomDrive`, so the gate is always open at that moment. The rule that
>   matters is *the follower runs after hydration and wins*. Test that ordering.
> - Four follower guards were missing (§2c below), and two "settled" decisions had unpriced
>   consequences (§1, D3 and D1).
**Prerequisite reading:** `docs/teacher-driven-navigation-study.md` (the study). This brief
assumes it and does not repeat its citations.
**Branch:** continue on the study's branch or cut a fresh `agent/*`. Never push
`claude/relaxed-galileo-vspgn` or `main`. Open a PR; only Suneet merges.

> The study corrected the previous brief on three points. All three were re-verified
> independently and are treated here as settled fact:
> 1. `setCurrentTask` is **not** the only door. Five writes bypass it.
> 2. Every caller wraps the setter in `stopTimer`/`startTimer`; gating the setter alone
>    corrupts both clocks.
> 3. `room_teacher_progress` cannot serve students — its RLS is `teacher_id = auth.uid()`
>    and students have no Supabase auth. Presence `sync` replaces it.
>
> Where the previous brief cited `DoodleBench`, a DEV `__selectTask` hook, or
> `teach-the-machine-fix-plan.md` and the study could not find them: those exist on
> `agent/paid-classes-g1-2`, not on a prod-based branch. Not fabrications, just a
> different tree. Re-cite everything against the branch you are on.

---

## 1 · Product decisions — settled, do not re-open

| # | Decision | Why |
|---|---|---|
| D1 | "Teacher present" means **she has THIS lesson's workspace open**, plus a **15s grace on a teacher already seen**. | She stays present while peeking (the strip and PeekPanel live inside the workspace). But copying a play link for a late joiner means a trip to `/rooms/:id`, and without a grace every child's arrows reappear and then snap back. v1 of this brief dropped the study's grace on "when in doubt be absent" — that was wrong reasoning: a grace on a **seen** teacher cannot invent presence from nothing, so it does not risk freezing a room. Measure the real presence-leave latency in S1 and set the number from it. |
| D2 | **Lock backward as well as forward.** | For six-year-olds, free backward navigation means a lost child. The teacher is present and can re-show. Simpler, and it is what was asked for. |
| D3 | **Lock navigation, never work.** A child who finishes keeps working the current step for as long as they like. The CTA becomes a "Done — waiting for your teacher" tick, and that tick shows on the teacher's avatar strip. | This is the decision that determines whether teachers keep the feature on. It also supplies the signal she needs to time the move. |
| **D3a** *(new)* | **`goToTask` stops a running program before it transitions.** | The review found `onStop` is wired only to the Run/Stop button (`AppLabPanel.tsx:1123`); no effect calls it on a step change. Today a child can only hit this by clicking mid-run. A teacher moving three children at once hits it every lesson, and board state held in component state (a tower mid-build, a pizza order in progress) is lost on remount. That IS work loss, so D3 requires it. Blocks are safe — stamped per step via `loadedTaskRef`. |
| **D3b** *(new)* | **Elapsed time stops at the child's "Done" tick, not at the teacher's move.** | Otherwise a child who finished in two minutes and waited six shows eight in PeekPanel, and the number a teacher uses to spot who is struggling inverts: the fastest children look slowest. Nearly free — `markTaskComplete` already runs before every auto-advance, and `stopTimer` is already a no-op once `completedAt` is set, so the later transition does nothing. |
| D4 | **Classroom (paid) rooms only.** `classes.type` already distinguishes them. | A demo child is often alone; locking them behind an absent teacher is a trial-killer. |
| D5 | **Soft quiz gate — visibility, not refusal.** | Answers persist locally and post an event on submit, so a forced advance loses nothing already answered. A hard gate lets one slow child freeze the class, which is worse than the problem. |

---

## 2 · The design

### 2a · One transition, not one setter

Add a store action that owns the whole step transition:

```ts
goToTask(projectId: string, taskId: string, source: "child" | "teacher" | "system"): boolean
```

- It performs `stopTimer(previous)` → set `currentTaskId` → `startTimer(next)` as one unit.
- It returns `false` when refused, and when refused **it changes nothing at all** — neither
  clock moves. This is the whole reason the action exists; see the study on why gating the
  bare setter strands both timers.
- `selectTask` in the workspace page becomes a thin caller.
- Keep `setCurrentTask` exported only if something outside a transition genuinely needs it;
  if nothing does, remove it so there is no second door to forget.

Classify every call site using the study's §3 table (20 UI paths; recommended split 16
`child` / 4 `system`). Re-derive it on your branch — do not trust the count blind.

### 2b · The five bypasses MUST be gated too

The study found five writes that never touch the setter. Each needs a decision, written
down in the code:

1–3. **The three server merges.** Two spread `...serverState` whole; one assigns
`currentTaskId: serverState.currentTaskId ?? local?.currentTaskId`. The student one is a
remote step change on **every reload**.
4. **`resetProject`** — a deliberate wipe. `system`, allow.
5. **The slug migration** — data repair, not navigation. Allow, and comment why.

**The ordering, not the guard, is what matters here.** Hydration runs from the workspace mount
effect; the presence `sync` that populates `roomDrive` arrives later. So at merge time the gate
is *always* open, the stale step is restored, and only the follower corrects it. A test asserting
"gate closed → merge does not move the child" would pass and prove nothing.

**Test this instead: the follower runs after every hydration and wins.** Keep a guard on the
merges as belt-and-braces, and say in the comment that it is belt-and-braces so the next reader
does not mistake it for the mechanism.

### 2c · Following: presence only. No broadcast, no migration.

The teacher's `currentTaskId` is already on the room presence channel, and a rejoining
client receives the full presence state on `sync`. That covers both the live case and the
reload case, so **do not add broadcast and do not add a column.**

**First, presence has to carry the right thing.** `RoomAvatarStrip.tsx:86-88` broadcasts
`projects[roomProjectId]?.currentTaskId`, where `roomProjectId` is the room's **active** lesson
from `apiGetRoom` — not the `/projects/:id` the teacher is actually looking at. So "check the
teacher's project id" has nothing to compare against. Add `projectId` to the tracked payload and,
for teachers, derive both `projectId` and `currentTaskId` from the route.

The follower effect, on a student client, with **four guards — all four are required**:

- read the room presence map; find the member with `kind === "teacher"`
- **G1 · same project.** Skip unless the teacher's `projectId` equals this child's. Fail open
  when they differ.
- **G2 · the task id must exist in the child's loaded lesson.** Deploy is a merge with a ~60s
  rollout, so a child on the old bundle and a teacher on the new one can disagree about step
  ids. An unknown id renders a step with no board and no way back — exactly what
  `ProjectWorkspacePage.tsx:404-427` exists to prevent. Fail open on an unknown id.
- **G3 · `currentTaskId: null` means "no instruction", not "go to null".** The teacher is
  present with a null step until whoami and the room poll land.
- **G4 · two teacher tabs.** The presence reducer takes `refs[0]` (`roomPresence.ts:45`), so a
  teacher with the lesson open on a laptop and an iPad at different steps drives
  nondeterministically. Decide and write it down: last `track` wins (needs a timestamp in the
  payload) or the strip warns when two teacher refs exist.
- then, if it differs from the child's `currentTaskId`, call `goToTask(..., "teacher")`

### 2d · Fail-open, on presence alone

No teacher member in presence → the gate is open and navigation is exactly as it is today.
Do not attempt a heartbeat fallback: the ping is student-only, `teachers` has no
`last_seen_at`, and the student's roster carries no timestamps. A false "absent" only
restores today's behaviour, which is a safe failure. A false "present" would freeze a class
with nobody able to unfreeze it — so when in doubt, be absent.

### 2e · Fix the preview-in-room bug first, separately

A teacher pressing **Preview** on the module page keeps her room context, so she overwrites
that room's teacher-progress row with the previewed lesson.

**Prescribed fix: clear room context on the `ModulePage` links**, mirroring
`LandingPage.tsx:1256-1260`. That is the class-B fix and the only one on offer.

Do **not** "scope the write by project id" — v1 of this brief offered that and it is a
primary-key change (`primary key (room_id, teacher_id)`, `002_rooms.sql:35`) applied by hand
to Supabase plus a route change. Class C, release-verification protocol, for no v1 benefit.

Scope it honestly when you write the commit message: `loadProject` applies the server row only
when its project matches, so what is lost is **the teacher's own rehearsal state for the other
lesson**, server-side. No student data is touched. It is worth fixing because it is cheap and
because it is the thing that would drag a locked class onto the wrong lesson — not because it
is corrupting children's work.

### 2f · The gate predicate, in one place

```
locked = inClassroomRoom && teacherPresentInThisProject && !isTeacherSelf
```

One exported helper, used by both `goToTask` and the UI. The UI must never compute its own
version of this — that is how the two drift.

Three things the predicate must get right:

- **`system` is not "always pass".** Two of the four `system` UI sites are auto-advances
  (pick-pet, image-step). A locked child finishing one would move past the teacher. Either
  reclassify those two as `child`, or scope the `system` pass explicitly to
  **hydration · resume · reset · migration** and nothing else. Prefer the explicit scope.
- **`inClassroomRoom` is not directly observable on the student side.** The session carries
  `students.type`, not `classes.type` (`studentSession.ts:21`). They are equal by construction,
  but the field is **optional and absent on cached sessions that predate it**, so the predicate
  must treat `undefined` as **not locked**.
- **`code:` task ids are not steps.** `NewCodeFileModal` sets `currentTaskId` to
  `code:<name>.<ext>`. Routing those through `goToTask` starts a timer on a non-step and
  pollutes `taskTimings`. Skip the timer when the id is not in `lesson.tasks`.

### 2g · Scope, stated so it is not filed as a bug

The lock is **within one lesson**. Nothing here stops a locked child tapping home and opening
another already-unlocked lesson from `/projects`. Say so in the PR.

### 2h · Spoofing is accepted for v1, in writing

The channel is public, students join with the anon key and no session, and `kind` is
client-asserted. Anyone holding the room UUID can `track({ kind: "teacher" })` and drive or
unfreeze a class. Not a six-year-old's threat; a curious older sibling's. Supabase Realtime
Authorization cannot fix it while students have no auth. **Accepted for v1.** The v2 answer is a
server-minted short-lived presence token, or moving "who is the teacher" to a server-written
source. Put this paragraph in the PR description, not just here.

### 2i · The LabConcepts reader

The reader's ‹ › cross step boundaries through `loadAt`, which calls `selectTask` and then sets
the reader to the new step **explicitly**. On refusal the reader shows step X while the rail,
board, toolbox and hints stay on the old one, and every further press widens the gap. The rule:
**hide the boundary arrows, keep the within-step slide arrows.** D2 locks steps, not slides.

---

## 3 · Build order. One slice at a time; report between them.

| # | Slice | Blast radius | Ships alone? |
|---|---|---|---|
| S0 | Preview-in-room fix (§2e, option 1 only) | B | Yes — do it first |
| S1 | **Observe-only pips**: each child's step and a done tick on the avatar strip. No gating. **Also: measure the presence leave latency on staging** — D1's grace and S3's acceptance test both need that number, and S1 is where it costs nothing. | B | Yes, and useful on its own |
| S2a | `goToTask` introduced; `selectTask` rerouted (12 consumers move for free). Inert gate. Unit tests. | B | Yes — behaviour byte-identical |
| S2b | The five raw sites + the five non-setter writes rerouted; the reader / splash / intro-overlay refusal guards | B | Yes |
| S3 | Turn the gate on + the follower (all four guards) + the "waiting for your teacher" CTA | B | Yes |
| S4 | Quiz visibility (D5) | A | Yes |

**S1 is B, not A.** Its done tick needs each child's own
`completedTaskIds.includes(currentTaskId)` in presence — a new field on `PresenceMember` and a
change to the realtime module. The count-based version (`completedCount >= teacherStepIndex + 1`)
is valid only **under a lock**, and S1 ships before the lock: a child who skipped ahead has the
same count as one who finished in order, so it would show a tick that is a lie.

**S2 is split.** v1 had twenty sites in one PR against a 2,962-line file. S2a and S2b are each
reviewable in one sitting; together they are not.

### Prerequisite — plan it now, not at S3
D4 locks classroom rooms only, and classroom creation is admin-only (`rooms.logic.ts:6-11`).
Staging seeds a demo room and a student. **Somebody has to provision a classroom room on
staging** before the two-browser test can run at all.

S1 before S2 on purpose: it gives the teacher the "who is where" signal *before* anything
is locked, so if you stop after S1 you have shipped something useful and broken nothing.

Per the study this is **class B, client-only, no `api/` and no migration**, so the
release-verification protocol is not triggered. If any slice grows an `api/` change or a
migration, stop and re-classify — that is class C and a different review path.

---

## 4 · Tests — required, not optional

**There were no store tests, and CI ran no client tests at all** — verified, and fixed in a
separate commit that adds `pnpm test:client` to `ci.yml`. Two consequences:

- The store **cannot** load under `node --test` as it stands: its persist key reads
  `localStorage` at module load and it imports modules that touch `window`.
- So the gate logic must be extracted into a **pure, DOM-free module** —
  `lib/stepTransition.ts` with `canNavigate(...)` and
  `applyTransition(projectState, from, to, now)` — following the `wipeGuard.test.ts` pattern.
  Test those. A gate that can only be tested by hand is a gate that will silently rot.

Unit (`node --import tsx --test`; **add the new file to the `test:client` script** or it will
not run):
1. gate open → `goToTask(child)` returns true, `currentTaskId` moves, old timer stopped and
   new timer started exactly once.
2. gate closed → `goToTask(child)` returns **false** and **nothing** changed: not the task,
   not either timer. Assert the timer state explicitly; this is the regression the whole
   refactor exists to prevent.
3. gate closed → `goToTask(teacher)` moves the child.
4. **ordering:** after a hydration that restores a stale step, the follower runs and wins
   (§2b). This replaces v1's "merge does not move the child", which would have passed while
   proving nothing — at merge time the gate is always open.
5. no teacher in presence → gate open (fail-open).

Manual, and it needs **two real browsers** — a teacher signed in and a student on a
`/play/<token>` link, in the same classroom room:
- teacher advances → child follows.
- child presses Next → refused, CTA reads as waiting, nothing in the console.
- child reloads mid-class → lands on the teacher's step (presence `sync`).
- teacher closes her tab → child regains navigation within the presence leave window.
- teacher opens PeekPanel → child stays locked (she is still in the workspace).
- **two children**, one fast: the fast one finishes, keeps working, shows a tick on the
  teacher's strip, and cannot move on. Check PeekPanel's elapsed reads time-to-finish, not
  time-until-the-class-moved (D3b).
- **mid-run move:** child presses Run, teacher advances → the program stops, nothing is left
  RPC-ing into a remounted board (D3a).
- **late join:** a child opens the lesson while the teacher is on step 7 — they land on 7 with
  steps 1-6 uncompleted. Check a Tiny lesson's progressive toolbox still offers what step 7
  needs. Must be played, not read.

`.env` points at PRODUCTION (CLAUDE.md §4). Use staging or `.env.staging`; do not "be
careful with prod".

---

## 5 · Report back with
1. The re-derived call-site table for your branch, with the `source` you gave each.
2. What you did about each of the five bypasses, and the test that proves the merge case.
3. Which fix you chose for the preview-in-room bug.
4. Anything in §1 that turned out to be wrong when you built it — those decisions are
   settled, not sacred. If the code says otherwise, say so with file:line.
5. What you could not determine.

## 6 · Rules
- Read `CLAUDE.md` in full first.
- Slice by slice. Do not build S3 before S2 is reviewed.
- Cite file:line. "It should work" is not a result; paste real output.
- Never delete a thing to make a gate pass.

---

## 7 · This branch's navigation entry points (`agent/paid-classes-g1-2`)

The review flagged that this branch is not on the remote and that its entry points would
"arrive ungated". Enumerated so they can be gated whether or not it is pushed — and it is
smaller than feared:

| site | what it is | classification |
|---|---|---|
| `ProjectWorkspacePage.tsx:2055` | `DoodleStage onAdvance` → `selectTask(next.id)`, fired by the doodle bench's "Next →" button (`DoodleBench.tsx:97`) | a **13th `selectTask` consumer** — gated for free by S2a. `child`. |
| `ProjectWorkspacePage.tsx:141` | `window.__selectTask` DEV hook | **not a production path**: the effect returns early on `!import.meta.env.DEV` and is tree-shaken from the build. Used by the headless playtests. Leave ungated. |

That is the whole list. The branch adds **one** new UI navigation path and it routes through the
wrapper, so no extra raw site appears in the census.

## 8 · What is still open for Suneet
Both product calls from the review are now decided in §1 (D3b elapsed-time, D1 grace window).
Nothing else in this brief is waiting on him. If the implementer disagrees with either, say so
with file:line — those decisions are settled, not sacred.
