# Teacher-driven navigation — implementation brief

**Status:** BUILD. Ship in slices, in the order below. Stop and report between slices.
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
| D1 | "Teacher present" means **she has THIS lesson's workspace open**. | She stays present while peeking (the avatar strip and PeekPanel live inside the workspace). If she has walked out to the room dashboard, the class is not running and fail-open costs nothing. |
| D2 | **Lock backward as well as forward.** | For six-year-olds, free backward navigation means a lost child. The teacher is present and can re-show. Simpler, and it is what was asked for. |
| D3 | **Lock navigation, never work.** A child who finishes keeps working the current step for as long as they like. The CTA becomes a "Done — waiting for your teacher" tick, and that tick shows on the teacher's avatar strip. | This is the decision that determines whether teachers keep the feature on. It also supplies the signal she needs to time the move. |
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
remote, ungated step change on **every reload** — under a lock it would silently fight the
teacher. Rule: a merge may restore `currentTaskId` **only** when the gate is open; when the
gate is closed the follower's value wins.
4. **`resetProject`** — a deliberate wipe. Treat as `system` and allow.
5. **The slug migration** — data repair, not navigation. Allow, and comment why.

A merge that quietly moves a locked child is the most likely bug in this whole feature.
Write a test for it.

### 2c · Following: presence only. No broadcast, no migration.

The teacher's `currentTaskId` is already on the room presence channel, and a rejoining
client receives the full presence state on `sync`. That covers both the live case and the
reload case, so **do not add broadcast and do not add a column.**

The follower effect, on a student client:

- read the room presence map; find the member with `kind === "teacher"`
- **check the teacher's project id matches this project** (see §2e — without this, a teacher
  previewing another lesson drags the class)
- if it differs from the child's `currentTaskId`, call `goToTask(..., "teacher")`

### 2d · Fail-open, on presence alone

No teacher member in presence → the gate is open and navigation is exactly as it is today.
Do not attempt a heartbeat fallback: the ping is student-only, `teachers` has no
`last_seen_at`, and the student's roster carries no timestamps. A false "absent" only
restores today's behaviour, which is a safe failure. A false "present" would freeze a class
with nobody able to unfreeze it — so when in doubt, be absent.

### 2e · Fix the preview-in-room bug first, separately

The study found that a teacher pressing **Preview** on the module page keeps her room
context, so she overwrites that room's teacher-progress row with the previewed lesson.
**That is a live data-corruption bug today, with or without this feature**, and it is also
the thing that would drag a locked class onto the wrong lesson. Fix it as its own commit
before the follower lands: either clear room context on preview, or scope the write by
project id. Say which you chose and why.

### 2f · The gate predicate, in one place

```
locked = inClassroomRoom && teacherPresentInThisProject && !isTeacherSelf
```

One exported helper, used by both `goToTask` and the UI. The UI must never compute its own
version of this — that is how the two drift.

---

## 3 · Build order. One slice at a time; report between them.

| # | Slice | Blast radius | Ships alone? |
|---|---|---|---|
| S0 | Preview-in-room fix (§2e) | B | Yes — do it first, it is a bug today |
| S1 | **Observe-only pips**: the avatar strip shows each child's step and a done tick (D3). No gating. | A | Yes, and it is immediately useful on its own |
| S2 | `goToTask` refactor + the five bypasses + an **inert** gate (predicate always open) + unit tests | B | Yes — behaviour identical, purely structural |
| S3 | Turn the gate on + the follower + the "waiting for your teacher" CTA | B | Yes |
| S4 | Quiz visibility (D5) | A | Yes |

S1 before S2 on purpose: it gives the teacher the "who is where" signal *before* anything
is locked, so if you stop after S1 you have shipped something useful and broken nothing.

Per the study this is **class B, client-only, no `api/` and no migration**, so the
release-verification protocol is not triggered. If any slice grows an `api/` change or a
migration, stop and re-classify — that is class C and a different review path.

---

## 4 · Tests — required, not optional

Unit (`node --test` alongside the existing store tests):
1. gate open → `goToTask(child)` returns true, `currentTaskId` moves, old timer stopped and
   new timer started exactly once.
2. gate closed → `goToTask(child)` returns **false** and **nothing** changed: not the task,
   not either timer. Assert the timer state explicitly; this is the regression the whole
   refactor exists to prevent.
3. gate closed → `goToTask(teacher)` moves the child.
4. gate closed → a server merge carrying a different `currentTaskId` does **not** move the
   child (§2b).
5. no teacher in presence → gate open (fail-open).

Manual, and it needs **two real browsers** — a teacher signed in and a student on a
`/play/<token>` link, in the same classroom room:
- teacher advances → child follows.
- child presses Next → refused, CTA reads as waiting, nothing in the console.
- child reloads mid-class → lands on the teacher's step (presence `sync`).
- teacher closes her tab → child regains navigation within the presence leave window.
- teacher opens PeekPanel → child stays locked (she is still in the workspace).
- **two children**, one fast: the fast one finishes, keeps working, shows a tick on the
  teacher's strip, and cannot move on.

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
