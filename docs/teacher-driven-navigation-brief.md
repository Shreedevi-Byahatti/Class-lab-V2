# Teacher-driven navigation — investigation brief

Status: STUDY ONLY. Do not implement. Report back first. Author of brief: the session that verified §2. Audience: a fresh session doing the deep study. Branch: cut a new `agent/*` branch. Never push `claude/relaxed-galileo-vspgn` or `main`.

> Committed verbatim as received on 2026-09-16, beside the study it commissioned
> (`teacher-driven-navigation-study.md`). Several of its line numbers were stale by the time
> the study ran; the study re-cites everything.

## 1 · What we want to build (the product statement)

Today every ClassLab client drives its own step. In a live room the teacher talks and hopes three six-year-olds are on the same slide; nothing in the product keeps them there, and nothing stops a child clicking ahead to step 9 while the teacher is teaching step 3.

The change: when a teacher is present in a room, she drives the lesson. Students follow. A student cannot move forward or backward on their own. Outside a room (standalone / sandbox / a child practising at home) nothing changes — everyone navigates freely, exactly as today.

This is platform-wide, every lesson and every stage type — not one module.

Two halves of a live class, and they are different:

* Teaching steps — the teacher moves everyone together.
* Puzzle / quiz steps — the child works alone at their own pace while the teacher watches (avatar → PeekPanel). The teacher still decides when the class moves ON, but she must be able to see who has finished before she does.

## 2 · Ground truth already verified — do NOT re-derive this

Every line below was read in this repo. Cited so you can spot-check, not repeat.

### 2a · There is no slide sync today, and no mechanism for one

* One realtime file only: `client/src/lib/realtime/roomPresence.ts`. Four channels: `room:<roomId>` (presence, `:36`), `stu-progress:<studentId>` (`:113`), `room-progress:<roomId>` (`:148`), `stu-events:<studentId>` (`:179`).
* The room channel is presence-only: `ch.on("presence", …)` at `:41`, `ch.track(…)` at `:60-66` and `:83-89`. There is no `.on("broadcast")` and no `.send({type:"broadcast"})` anywhere in the repo for rooms.
* Presence already carries `currentTaskId` from every client (`:60-66`). Its only consumer is an avatar tooltip (`RoomAvatarStrip.tsx:159-161`), which does not even name the step.
* No room-level "active step" exists in the schema. `classes` gains only `type`, `unlocked_projects`, `module_id` (`api/migrations/012_paid_classrooms.sql:42-50`).

### 2b · The socket we need is ALREADY open on both sides

* `TopNav.tsx:159` mounts `<RoomAvatarStrip />` whenever `inWorkspace` — teacher AND student.
* `RoomAvatarStrip.tsx:78-81` tags the member `kind: "teacher" | "student"`; `:92` joins `useRoomPresence`.
* So both parties are already subscribed to `room:<roomId>`, already authenticated, already publishing their step. Broadcast is the right primitive. A webhook is not (server→server HTTP; you would still need this socket at the end of it).

### 2c · There is ONE choke point for navigation — this is the crux

* `store.ts:1079` `setCurrentTask(projectId, taskId)` is a plain setter.
* Every navigation path goes through it: rail prev/next (`SproutSidebar.tsx:1043-1055`, `:1187-1199`), the progress dots (`:477`), the step drawer, and `ProjectWorkspacePage.tsx:578` (the rail's `onSelectTask`).
* Auto-advance after winning also goes through it — `ProjectWorkspacePage.tsx:1436`, `:1486`, `:1658`, `:2795`. If these are not gated, a fast child still jumps ahead of the class without clicking anything.
* Also through it: resume-on-load (`:408`) and the DEV hook (`:141`).
* Consequence: gate at the setter and no UI entry point can bypass it. Gating in `SproutSidebar` instead means patching entry points forever — the hand-maintained-list trap (CLAUDE.md §7).

### 2d · Student navigation today is genuinely free

* Prev/Next are bounded only by list ends: `disabled={!prevTask}` / `disabled={!nextTask}` (`SproutSidebar.tsx:1043-1055`, `:1187-1199`).
* The progress dots jump to ANY step unconditionally (`:477`).
* The only gate is a content gate on the centre CTA: `canProceed = isDone || !requiresWin || wonHere` (`:1124`).
* The 🔒 badges on the iPad strip tiles (`:430-443`) are decoration — their onClick just opens the drawer.

### 2e · What the teacher CAN push today (lesson-level, not live)

* `POST /api/rooms/:id/lesson` sets `classes.project_id` + appends to `unlocked_projects` (`api/_routes/rooms.routes.ts:365-388`). One-way, permanent.
* It reaches the student only via `/api/play/hello`, called at link-open (`PlayPage.tsx:20`) and landing-page mount (`LandingPage.tsx:284-308`). A child sitting inside a lesson does not move until they reload — the limitation is documented in the code at `LandingPage.tsx:272-276`.

### 2f · What the teacher sees now

* Avatar strip: roster polled 15s (`RoomAvatarStrip.tsx:56-73`), merged with live presence (`:100-111`); online = presence OR `last_seen_at < 35s` (`:109`). Clicking a student opens PeekPanel, teacher only (`:117`, `:126-130`).
* `PeekPanel.tsx`: REST snapshot (`:80`) + live `student_progress` (`:89`) + live `quiz_answer` (`:102`); per-step ✓ / live dot / elapsed (`:228-285`).
* `room_teacher_progress` table exists (`api/migrations/002_rooms.sql:24-35`) and the teacher's own step is already written to it (`store.ts:1971-1978`). Nothing in `client/src` reads it. It is the obvious durable home for "the room's current step".

### 2g · Relevant product docs

* `docs/paid-experience/differentiation-and-checkpoints.md:11-24` — "linear list of steps", "no adaptive pacing", "teacher-led + content-scaffolded"; lanes are "a teacher move, not an app feature".
* `docs/paid-experience/build-requirements.md:36` — teacher "paces slow/med/fast … ⚠️ partial (pacing UI thin)"; `:24-31` — "Mixed pace in every cohort".
* Room size: docs state live 1:3 (`docs/teach-the-machine-fix-plan.md:97`) but no such constant exists in code; the API caps bulk student create at 60 (`rooms.routes.ts:129`).

## 3 · Your assignment — investigate and report. Do not write feature code.

Answer each with file:line. Where something does not exist, say so and cite what you checked to conclude it. Mark anything uncertain as uncertain.

**Q1 · The gate.** Design the change to `setCurrentTask` that adds a `source` (`"child" | "teacher" | "system"`). Enumerate every call site and classify it. Which of the 15 are child-initiated, which are system (resume, auto-advance, dev), which become teacher-initiated? What breaks if `system` is blocked — specifically, what happens to a child who wins a puzzle when auto-advance is refused? Does any code assume `currentTaskId` changed after calling it?

**Q2 · Fail-open.** If the teacher's socket drops or she closes her tab, a hard lock leaves children frozen with no adult able to unfreeze them. Work out the detection (presence gives it — `RoomAvatarStrip.tsx:109` already computes online from presence OR a 35s heartbeat). Where should "is a teacher present in this room right now" live so that BOTH the gate and the UI can read it? Is presence alone reliable enough, or is the `last_seen_at` heartbeat needed as the fallback (and whose heartbeat — is the teacher even pinging? check `App.tsx:76-85`)?

**Q3 · Rejoin.** Broadcast is fire-and-forget. A child who reloads mid-class hears nothing. Propose the durable source of truth for "the room's current step". Is `room_teacher_progress` (§2f) the right home, or does `classes` need a column? State the migration cost either way (migrations are applied BY HAND to Supabase — CLAUDE.md §3). Prefer the option that needs no migration if it is honest.

**Q4 · Mixed pace — the hard one.** With a hard lock, the fast child idles and the slow child is dragged off unfinished work. We do NOT want a weaker lock; we want the teacher to have the information to time the move. Presence already carries `completedCount`. What is the smallest change that tells the teacher, at a glance on the avatar strip, who has finished the current step? What does a child see while waiting — and what should a child see when their Next is inert, so it reads as "your teacher is driving" and not as a broken button?

**Q5 · Checkpoints.** If the teacher advances past a quiz before a child has answered, the answer is lost. `quiz_answer` events already flow (`roomPresence.ts:179-190`, consumed at `PeekPanel.tsx:102`). Should a checkpoint step refuse a forced advance until everyone has answered, or should the teacher simply see who has? Recommend one and say why.

**Q6 · Scope and risk.** List every file that must change. Classify blast radius per CLAUDE.md §2 (A/B/C). Identify every lesson/stage type that could behave oddly under a lock — in particular any stage that calls `onAdvance` itself (e.g. `DoodleBench`'s "Next →", `MazeStage`, workshop/create steps). What is the test plan? Note that two real browsers are needed (teacher + student) and that `.env` points at PRODUCTION — read CLAUDE.md §4 before running anything.

**Q7 · Standalone must be untouched.** Prove which code path distinguishes "in a room" from "not". Is `getRoomContext()` sufficient and reliable, and what is it for a teacher previewing a lesson from the module page while a room exists?

## 4 · Report format

A single markdown document:

1. Verdict — is the one-choke-point design sound? If not, what instead?
2. Answers to Q1–Q7, each with file:line evidence.
3. The call-site table for Q1: file:line · current purpose · proposed source.
4. Recommended build order, smallest shippable slice first.
5. Open decisions for Suneet — anything that is a product call, not an engineering one, stated as a question with options and a recommendation.
6. What you could NOT determine, explicitly.

## 5 · Rules

* Read `CLAUDE.md` first, in full. It is the operating constitution.
* Do not implement. No feature code. Reading, and a report.
* Do not run anything that writes to Supabase or calls an AI provider without `--staging` (CLAUDE.md §4). `typecheck`, `build`, `validate:lessons` and reading are safe.
* Cite file:line for every claim. "It should work" is not a result.
