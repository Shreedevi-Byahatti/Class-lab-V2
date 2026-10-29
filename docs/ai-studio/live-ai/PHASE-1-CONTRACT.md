# Live AI, phase 1: the contract and the schema (design, no code)

Status: **DRAFT for the critic pass.** Nothing here is built or applied. Gate (PLAN §5): a critic pass before any SQL.
Owner: the G6-8 AI Studio session (PLAN §0). Buddy's part (§8) needs the G1-5 session's agreement.

Facts this design is built on (read 2026-10-29, `file:line` on the named branch):
- Buddy (`agent/hatch-m8-buddy`): no AI-call table; model, usage and cost live in `buddy_actions.outcome` jsonb or the
  console (`service.ts:262-270`). Caps are a database reservation with advisory locks (`022_buddy.sql:264-325`), summed
  over the day. Retention nulls text at 30 days by `pg_cron` at 03:17 UTC (`023`, `022:444-480`).
- Old Quiz Master route (`agent/qm-p1-route`, `agent/qm-p2-migration`): body `{projectId, taskId, kind:text|json|step,
  prompt≤4000, tools≤8, toolResult}` (`lessonAi.ts:29-55`); hourly cap in memory (`limits.ts:44`), daily cap counted
  from `student_events`; turn log in `student_events` type `lesson_ai`; room switch `live_ai_off` **default false = ON**
  (`022_lesson_ai_live.sql:31`), which PLAN §6 overrules.
- Concy, production since phase 0 (`api/_liveai/trace.ts`): one `student_events` row type `ai_trace` per turn, text
  redacted and cut to 2000 characters, `alert` = any input flag.
- Production has **`pg_cron` available but not enabled** (checked 2026-10-29). Migration 026 needs it.

## 1. The AI-feature registry (one list, in code)

`api/_liveai/features.ts`. Every live AI call names a feature; nothing calls a model without one.

| Feature id | Caller | Input kinds | Default per child per day | Deadline | Model (D7: measured) |
|---|---|---|---|---|---|
| `qm.ask` | Quiz Master `ai.ask` / `ai.ask_json` | `code_prompt` | shares the `qm` budget | 25 s per call | measured |
| `qm.step` | Quiz Master `ai.step` with tools | `code_prompt`, `tool_result` | shares the `qm` budget | 25 s | measured |
| `qm.explain` | M8 web app explainer / judge | `code_prompt`, `pasted_note` | shares the `qm` budget | 25 s | measured |
| `buddy.turn` | Grades 3-5 Buddy | `question` | 40 turns, 60¢ (Buddy D5) | Buddy's | `gpt-6-luna` low (Buddy D1) |
| `concy.chat` | LabChat, every lesson | `chat` | no turn cap today; cost cap only | 27 s (phase 0) | current Concy model |
| `image.prompt` | 3 demo picture steps | `picture_prompt` | later (PLAN §2 D) | — | — |

Budgets: `qm` = 400 calls and 100¢ per child per day (D6). Each feature also has a per-room daily total and a switch.
A global daily dollar stop (one number, matching the OpenAI project limit Suneet sets) covers every feature.

## 2. The request into the shared pipeline (internal, `api/_liveai/run.ts`)

```ts
type LiveAiRequest = {
  feature: FeatureId;
  who: { kind: "student"; studentId: string; classId: string } | { kind: "teacher"; userId: string; classId?: string };
  where: { projectId: string; taskId: string; grade?: number | null };
  idempotencyKey: string;          // client-made, one per Run step; a retry with the same key never pays twice
  runId?: string;                  // groups the calls of one Quiz Master Run (a loop of 3 = 3 calls, one run)
  input:
    | { kind: "text"; prompt: string }
    | { kind: "json"; prompt: string; schema?: unknown }
    | { kind: "step"; prompt: string; tools: ToolSpec[]; toolResult?: ToolResult }
    | { kind: "chat"; messages: { role: "user" | "assistant"; content: string }[] }   // Concy
    | { kind: "buddy"; messages: ProviderMessage[] };                                 // Buddy builds its own
  browserSteps?: BrowserStep[];    // reported by the client; stored, never trusted for a verdict
};
```

Limits (Zod at the route edge, same as the old QM body where it existed): `prompt` ≤ 4000, `tools` ≤ 8, tool names
`^[A-Za-z_][A-Za-z0-9_]{0,63}$`, `toolResult.args` JSON ≤ 2000, `messages` ≤ 20, each ≤ 4000, `idempotencyKey` ≤ 80.

## 3. The reply (every feature, one shape)

```ts
type LiveAiReply =
  | { ok: true; kind: "text" | "json" | "tool_call"; content: unknown; source: "live"; traceId: string;
      notice?: "help_line" | "private_hidden" }                 // shown above the reply, never instead of it (monitor)
  | { ok: false; reason: ReasonCode; message: string; traceId: string; retry?: { sameKey: boolean; afterMs?: number } };
```

`source` is always shown to the child as a label (PLAN §4 "every reply says live or recorded"); recorded replies come
from the client's own `ReplaySource` and carry `source: "recorded"`, so the server never claims one.

### Reason codes (one list; old codes map onto it)

| Code | HTTP | Child sees (plain) | Was |
|---|---|---|---|
| `off_global` / `off_room` / `off_feature` | 200 | "Live AI is off in this class right now." Their prompt is never swapped for a recording | QM `off`, Buddy `BUDDY_OFF` |
| `blocked_input` | 200 | the safety line for the category | QM `blocked_in`, Buddy `blocked/help/redirect` |
| `blocked_output` | 200 | "The AI's answer was held back. Try asking a different way." | QM `blocked_out`, Buddy `refused` |
| `limit_child` / `limit_room` / `limit_global` | 200 | "Today's AI limit is used up." | QM `budget`, Buddy `LIMIT_REACHED` |
| `in_flight` | 409 | (client waits) | Buddy `ACTION_IN_FLIGHT` |
| `duplicate` | 200 | the first reply again (replay by key) | Buddy idempotency replay |
| `timeout` | 200 | "The AI is slow right now. Try again." `retry.sameKey` | QM `timeout`, Buddy `timeout` |
| `safety_down` | 200 | "AI help is paused for a moment." (fails closed for live AI) | QM/Buddy `moderation_unavailable` |
| `provider_error` | 200 | "No answer this time. Try again." | QM `provider_error`, Buddy `error/malformed/rate_limited` |
| `invalid` | 400 | (developer error) | both `INVALID_REQUEST` |
| `locked` | 403 | (lesson not unlocked) | QM `lesson_locked` |

Concy keeps phase 0's **monitor** behaviour (never blocks the child; `CONCY_SAFETY_MODE=enforce` exists). Quiz Master
and Buddy are **fail closed** (`blocked_input`, `safety_down`), as LESSON-RULES §8 requires for code that calls AI.
Error replies are 200 with `ok:false` so the child's Python sees a readable error, not a network failure.

## 4. The pipeline order (`run.ts`, one order for every feature)

1. **Switches:** global flag `LESSON_AI_LIVE` → feature switch → room `classes.live_ai_on`. Any read failure = off.
2. **Shape:** Zod, feature-specific limits.
3. **Replay by key:** an existing trace with this `idempotencyKey` returns its stored reply (no new call, no new spend).
4. **Input check:** `safety.ts` (phase 0's module) on every input part (prompt, pasted note, tool result, tool docs,
   chat history as replies). Distress/disclosure → help line + teacher alert (D1, in-room). Personal details → hidden
   from the model and the stored text.
5. **Reserve:** `ai_reserve(...)` (§5.4) takes the worst-case cost and checks child, room, feature and global caps in
   one locked transaction.
6. **Call** the provider with the feature's deadline; the run budget (90 s per Quiz Master Run) is the client's.
7. **Output check** on the reply.
8. **Settle:** `ai_settle(reservation, actual cost, outcome)`; a failed or timed-out call settles at actual cost, never
   at zero (a provider may have billed).
9. **Trace:** one `ai_traces` row, its steps, its text (redacted), any safety event. Fail-soft: a trace write failure
   never changes the child's reply, but it is counted (`trace_write_failed` in the log).
10. **Reply.**

## 5. Migration 025 (expand-only; all `create … if not exists`; service role only)

### 5.1 Switches
- `alter table classes add column if not exists live_ai_on boolean not null default false;` (D4: off by default).
- `insert into platform_flags (key, enabled, note) values ('LESSON_AI_LIVE', false, '…') on conflict do nothing;`
- The old QM column `live_ai_off` was never applied anywhere, so nothing to drop.

### 5.2 `ai_traces` (one per AI action; **no child text**; 180 days)
| Column | Type | Note |
|---|---|---|
| `id` | uuid pk default gen_random_uuid() | also the OTel trace id (32 hex, stored as uuid) |
| `created_at` | timestamptz not null default now() | |
| `feature` | text not null check (registry ids) | |
| `student_id` | uuid null references students(id) on delete cascade | one of student/teacher |
| `teacher_id` | uuid null references teachers(id) on delete cascade | |
| `class_id` | uuid null references classes(id) on delete set null | the room; teacher views filter on it |
| `project_id`, `task_id` | text not null | |
| `run_id` | text null | groups a Quiz Master Run |
| `idempotency_key` | text not null | unique per (coalesce(student_id, teacher_id), feature, idempotency_key) |
| `outcome` | text not null check (reason codes + `ok`) | |
| `reason_detail` | text null | short machine code, never child text |
| `safety_input`, `safety_output` | text null | category or null |
| `alerted` | boolean not null default false | teacher alert raised (D1) |
| `model`, `deploy`, `prompt_fingerprint`, `rules_version`, `recording_id` | text null | versions for the weekly review |
| `est_cents`, `cost_micro_usd` | int / bigint | |
| `ms_total`, `ms_model` | int null | |
| `reply` | jsonb null | the stored reply for idempotent replay; **nulled with the text at 30 days** |
| `reviewed_note` | text null | Suneet/Claude weekly notes (D13); never child text |

Indexes: `(class_id, created_at desc)`, `(student_id, created_at desc)`, `(feature, created_at)`, the unique key above.

### 5.3 `ai_trace_steps` (ordered; text-free)
`id bigint identity pk`, `trace_id uuid not null references ai_traces on delete cascade`, `seq int not null`,
`parent_seq int null`, `kind text not null check (input_check | reserve | model_call | tool_call | tool_result |
output_check | settle | browser)`, `from_browser boolean not null default false`, `status text`, `data jsonb` (codes,
timings, token counts; never text), `created_at`. Unique `(trace_id, seq)`.

### 5.4 `ai_trace_text` (what the teacher sees; 30 days)
`trace_id uuid pk references ai_traces on delete cascade`, `input text null`, `output text null`, `redacted boolean`,
`removed_at timestamptz null`. **Blocked or distress input is never written** (only `ai_traces.safety_input`). Text is
`redactPersonal` output, cut to 4000 characters.

### 5.5 `ai_safety_events` (category only)
`id bigint identity pk`, `trace_id uuid references ai_traces on delete cascade`, `student_id uuid references students
on delete cascade`, `class_id uuid`, `category text not null`, `alerted boolean not null`, `closed_at timestamptz null`
(the teacher's cross), `created_at`. Index `(class_id, closed_at, created_at desc)` for the room's open alerts.

### 5.6 Spend reservation (Buddy's design, made general)
`ai_reservations`: `id uuid pk`, `trace_id uuid`, `feature`, `student_id`, `teacher_id`, `class_id`, `est_cents int`,
`cost_cents int null`, `state text check (pending, settled, failed, abandoned)`, `created_at`, `settled_at`.

`ai_reserve(p_feature, p_student, p_teacher, p_class, p_trace, p_est_cents, p_caps jsonb, p_day_start, p_abandon_before,
p_now) returns jsonb`:
- advisory locks: global, then class, then child (fixed order, as Buddy's `022:276-277`);
- abandons this child's `pending` older than `p_abandon_before`;
- sums `coalesce(cost_cents, est_cents)` since `p_day_start` for child/feature, class/feature and global; returns
  `{status:'limit', which}` or inserts `pending` and returns `{status:'reserved', id}`.

`ai_settle(p_id, p_cost_cents, p_state)`: compare-and-set from `pending` only.

### 5.7 Grants and RLS
RLS enabled on every new table, **no policies**; `revoke all … from public, anon, authenticated`; functions granted to
`service_role` only (Buddy's `022:482-499` pattern). Every teacher read in the API filters by rooms the teacher owns
(`classes.teacher_id = req.userId`), with a **cross-teacher test** (teacher B cannot read teacher A's traces by id).

## 6. Migration 026 (the daily sweep; needs `pg_cron` on prod, Suneet enables it)
- `ai_expire_text(p_before timestamptz)`: nulls `ai_trace_text.input/output` and `ai_traces.reply` older than 30 days,
  sets `removed_at`. Ids, outcomes, costs and safety categories stay.
- `ai_delete_old(p_before timestamptz)`: deletes `ai_traces` older than 180 days (steps/text/events cascade).
- `cron.schedule('ai-expire-text', '41 3 * * *', …)` and `('ai-delete-old', '51 3 * * *', …)`: offset from Buddy's
  03:17 job.
- Rollback: `cron.unschedule` both, drop the two functions.

## 7. Concy onto the shared trace (after 025 is on prod)
Phase 0 writes `student_events` type `ai_trace`. After 025: Concy writes `ai_traces` + text + safety events through
`run.ts`'s trace step; the room alert read (`roomAlerts`) moves to `ai_safety_events` (with `closed_at` replacing the
browser-only "dismissed" list, so a closed alert stays closed on another device). Old `student_events` rows stay
(they are lesson data, Suneet 2026-10-29); no backfill.

## 8. Buddy onto the shared layer (D10; agree with the G1-5 session before code)
- Stays Buddy's: cards, conversations, turns, facts (incl. 024 `judgment`/`marking`), `buddy_reviews`, idempotency and
  head-turn logic, `buddy_expire_text` for Buddy's own text.
- Moves: the AI-call record (`buddy_actions.outcome` model/usage/cost) → `ai_traces` (add `buddy_actions.trace_id uuid
  null`); caps → `ai_reserve` with `feature='buddy.turn'` and Buddy's D5 numbers; `buddy_safety_events` → `ai_safety_events`.
- Order: 025 on staging → Buddy's service calls `run.ts` for check/reserve/call/trace (G1-5 lessons unchanged) →
  022-024 + 025 go to prod together, all switched off.

## 9. Teacher view (D8)
`GET /api/rooms/:id/ai` → the room's traces newest first with their text (if not expired), safety events first.
`GET /api/rooms/:id/students/:sid/ai` for the child's panel. Both owner-filtered; both tested cross-teacher.

## 10. Open for the critic and for Suneet
1. Is one shared `idempotencyKey` uniqueness across features right, or per feature only (chosen: per feature)?
2. Storing the reply in `ai_traces.reply` for replay vs re-deriving it: chosen store-and-null-at-30-days.
3. Concy has no turn cap today; should `concy.chat` get one in the registry now (cost cap only is the default)?
4. **Credits:** Concy currently charges 1 credit per message (`creditCosts.ts`, PR #152); the spend model says lesson AI
   is free. This layer's reservation is OUR spend cap, separate from the child's credits. Suneet decides whether Concy
   stays chargeable.
5. The global dollar stop needs Suneet's number (the OpenAI project limit).
