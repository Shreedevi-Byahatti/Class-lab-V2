# Phase 1 design: live AI in lessons

Amends `adr-003-live-model-calls.md` P1-P3, as `update-plan.md` v2 §5 Phase 1 requires. Written before code, per
CLAUDE.md ("when a decision changes the contract … write it down before coding"). Release class **C + AI**.

## What Phase 1 delivers
A lesson whose JSON says `liveAi: true` can make **live** model calls from the child's Python (`ai.ask`, `ai.ask_json`,
`ai.step` with the child's own tools), safely, with a teacher view, its own budget, a kill switch, and a deterministic
check run that grades the step. **Lessons without `liveAi` are untouched.** All 20 current lessons have no `liveAi`,
so nothing on prod changes behaviour.

## The pieces, in PR order (each into `agent/quiz-master`)

### PR 1 · The lesson-AI route (server) [C + AI]
- **Routes** (one shared handler, `api/_utils/lessonAi.ts`):
  - `POST /api/play/ai/lesson` for students (`requireStudent`);
  - `POST /api/ai/lesson` for teachers and the teacher preview (`requireAuth`).
- **Request:**
  - `{ projectId, taskId, kind: "text" | "json" | "step", prompt (≤ 4000 chars), tools?: [{ name, params[], doc? }] (≤ 8), toolResult?: { tool, args, value } }`.
  - `toolResult` is the "feed the result back" follow-up (M7 L5 S4).
- **Response:** a `CassetteResponse`, the exact shape the replay player already returns (`client/src/lib/agent/cassette.ts:42`):
  - `{ kind: "text", text }` | `{ kind: "json", raw }` | `{ kind: "tool_call", tool, args }` | `{ kind: "error", status, message }`;
  - plus `meta: { ms, costMicroUsd, model }`.

  So the client changes nothing about how a step is read.
- **What the server does, in order:**
  1. **Who and what.**
     - A student must be paid with the project unlocked, or demo on their own project (the existing pattern in
       `play.routes.ts`).
     - `projectId` must match `/^(agent|m8)-l\d+/`: the server only serves live AI to the Quiz Master lessons. This
       is a guard, not a catalog.
  2. **Switches.**
     - **Students:** `LESSON_AI_LIVE` must be on (`platformFlags.ts`; absent row = off), and the room's
       `live_ai_off` must be false (read separately and tolerantly, so the code works before migration 022). When
       off, the route returns `{ kind: "error", status: 503, message: "live AI is off" }`, and the client runs the
       recorded check run only, labelled.
     - **Teachers:** not gated by the flag, so lessons can be previewed live before launch.
  3. **Budget**, its own, never counted in the existing `ai_call` caps:
     - per student: `LESSON_AI_CALLS_PER_HOUR` (default 120, in-memory) and `LESSON_AI_CALLS_PER_DAY` (default 400,
       counted from `lesson_ai` events, so it holds across serverless instances);
     - per teacher: `LESSON_AI_TEACHER_CALLS_PER_HOUR` (default 200).
     - **The defaults are placeholders.** Phase 2 measures per-lesson call counts and sets them (DoD: max calls × 2
       fits).
     - Over budget → `{ kind: "error", status: 429, message: "You've used today's AI. The recorded run still
       works." }`.
  4. **Moderation in:** OpenAI `omni-moderation-latest` on the prompt and on `toolResult.value`. Flagged →
     `{ kind: "error", status: 400, message: "blocked by the safety filter" }`. The program sees an error step it
     can handle, and the event is logged.
  5. **The call:**
     - `chat.completions` (`OPENAI_MODEL`, default `gpt-4o-mini`) with a fixed 11-14 system prompt: Class 6-8 level;
       stay on the quiz and chapter; no personal data; politely refuse anything else ("let's stay on your quiz").
     - `kind: "text"`: no tools.
     - `kind: "json"`: **no** `response_format`. The wrapped-JSON surprise (M7 L3) depends on the model being
       free to wrap it.
     - `kind: "step"`: the child's tools as function tools, `tool_choice: "auto"`.
     - `temperature` defaults to 1.0, so "different every time" can happen (L1).
     - A tool call that names an **undeclared** tool cannot occur. That is the reason the M7 L6 surprise was
       redesigned.
  6. **Moderation out** on the reply text and the tool arguments. Flagged → the same error step.
  7. **Deadline** 20 s (`withDeadline`, `aiCharge.ts`). On timeout: an error step (504), logged.
  8. **Log** (students): `student_events` row, `type: "lesson_ai"`.
     - **Server-only:** `lesson_ai` is not in `POST /play/event`'s `EventBody` enum (`play.routes.ts:300-312`),
       so a student cannot forge one.
     - Payload `{ projectId, taskId, kind, prompt (≤ 500 chars), reply (≤ 500 chars), flagged, ms,
       costMicroUsd, model }`.
     - Teachers: a structured console line (teachers have no `student_events` row).
- **Teacher view:** `GET /api/rooms/:id/students/:studentId` also returns `lessonAiEvents` (latest 200, the same
  pattern as `quizEvents`, `rooms.routes.ts:447-455`). The room page's student panel lists prompt → reply,
  collapsed by default (teachers share screens).
- **Retention:** prompts and replies are truncated to 500 characters at write time. A 90-day cleanup of `lesson_ai`
  rows is recorded as a follow-up (not built in Phase 1).
- **Tests:**
  - `lessonAi.test.ts` (unit, faked OpenAI): gate order, every error shape, truncation, budget, moderation both ways,
    the json kind never sets `response_format`;
  - route tests in the `playCredits.test.ts` style.
- **verify-release:** `/api/play/ai/lesson` unauthenticated → 401, and `/api/ai/lesson` unauthenticated → 401.

### PR 2 · Migration 022 [C]
```sql
alter table public.classes add column if not exists live_ai_off boolean not null default false;
insert into public.platform_flags (key, enabled, note)
  values ('LESSON_AI_LIVE', false, 'Quiz Master: student live AI calls (off = recorded check run only)')
  on conflict (key) do nothing;
```
- **Expand-only**, hand-applied, staging first, schema-diff, and a backup note.
- **Code tolerates its absence:**
  - a missing flag row means off;
  - a missing column means "not off" (the room switch reads in its own query, with the error swallowed).
- A teacher toggle on the room page ("Live AI: on/off") writes it through a small rooms route (owner-filtered).
- `FLAG_DEFAULTS` gains `LESSON_AI_LIVE: false`.

### PR 3 · Client live caller [B]
- **`LiveSource` becomes `(req: { kind, prompt, tools, toolResult? }) => Promise<CassetteResponse>`.**
  - Replay ignores it.
  - `session.step(prompt, kind)` passes the kind, plus the registered tools (name, params, doc).
- **`pythonShim`:**
  - `ask` → kind `text`; `ask_json` → `json`; `step` → `step`;
  - `ai.tool` records parameter names via `inspect.signature`;
  - `ai.step(prompt, tool_result=...)` is the explicit follow-up form.
  - **No auto-history:** each call is independent unless the child passes the result. Keep the child in charge.
- **Abort and timing:**
  - every live call gets an `AbortController`, registered with the Run, so **Stop** aborts in-flight calls;
  - an agent lesson's Run budget is 90 s (`RUN_TIMEOUT_MS` stays 15 s for everything else);
  - the per-call client timeout is 25 s (> the 20 s server deadline);
  - the existing `maxCalls` (12) stays, raised per lesson only where the spec needs it (M7 L7 chain).
- **Opt-in:** `liveAi?: boolean` in the lesson schema; only lessons with it construct a live session.

### PR 4 · Two-run Run [B]
- **On Run, for `liveAi` lessons:**
  1. the **live run** executes and its output is shown;
  2. then the **check run** executes the same code against the step's recording, in a fresh session, with input
     files re-staged and outputs **not** saved;
  3. the grade comes from the check run.
- **When the check run's replies differ from the live ones,** the output panel shows a second, labelled block: "We
  also tried your code on this reply". The fail message only refers to what is on screen.
- **Live off (flag, room or budget):** only the check run executes, under a banner: "Live AI is off: this run used a
  recorded reply."

### PR 5 · Validator ops [B]
- The grader gets the run's trace (today only `toolsRan`, `pyodide.ts:681`).
- New ops:
  - `tool_called:<name>[=<argkey>:<value>]` (trace);
  - `answer_in_options` (a parsed JSON card);
  - `file_read:<name>` (a read hook, mirroring the existing write hook);
  - `json_parsed_via:except` (AST: the `loads` call sits inside an `except JSONDecodeError` body, and the check run
    executes that branch).
- `gate_before_action` and `decision_matches` are dropped. The spec now expresses them as check-run outcomes
  (`tool_not_run` exists; M8 L6's decision gate is a check run with two recorded score sets).

## Changes after the adversarial critic pass (2026-10-08)
- **Moderation in** also covers the replayed tool args, the tool names and the child's tool descriptions; tool args
  are capped at 2000 characters.
- **Only calls that reached the model are `billable`** and count toward the daily budget. Refused presses (live off,
  over budget, blocked before the call) never extend a lock-out. The teacher's list hides off/budget/busy rows.
- **The teacher route** uses the same gate as every other teacher AI route (`reserveTeacherAi`: the shared hourly
  brake and the account's daily $ cap), settled with the real cost. A missing key is an error step, not a 500.
- **One tool call per step** (`parallel_tool_calls: false`). An undeclared tool name, if the model ever produces
  one, is passed through unchanged, like the recordings: the runtime never repairs the model's output, and the
  child's safe list handles it.
- **The OpenAI client** has no retries (a retried call keeps billing after our deadline). Moderation has its own
  8-second deadline. The model is `LESSON_AI_MODEL`, not the shared `OPENAI_MODEL`, so prices and model change
  together.
- **A follow-up turn** declares the replayed tool even when the client sends no tool list; parameter names are
  de-duplicated.
- **Route tests:** no token → 401; a non-Quiz-Master project → 400; a foreign demo lesson → 403; none reach a
  provider.

## Confidence block

**Verified (with source):**
- `AgentSession` has a live mode; `LiveSource(prompt)` (`session.ts:55`); replay hard-coded
  (`ProjectWorkspacePage.tsx:1154`).
- The OpenAI SDK is already used (`aiAssist.ts:2`, model `gpt-4o-mini`, `:4`).
- `student_events.type` is free text, with no check constraint (`001_classroom.sql:79`).
- `platform_flags` reads absent rows as off (`platformFlags.ts`).
- The existing caps sum only `ai_call` (`limits.ts`).
- `EventBody` accepts `ai_call` from students (`play.routes.ts:308`).
- Run timeout 15 s (`pyodide.ts:22`).

**Inferred (believed, not yet checked):**
- `omni-moderation-latest` is reachable with the existing `OPENAI_API_KEY`.
- The chat completions tool-calling shape works with `gpt-4o-mini` in the installed SDK version.
- `inspect.signature` works in Pyodide on the child's functions.

All three are checked in PR 1 / PR 3 before relying on them.

**Guessing (needs Phase 2 data):**
- The budget defaults (120/hour, 400/day);
- temperature 1.0 producing noticeably different answers;
- the 90 s Run budget.

The harness sets all of these.
