# Live AI, phase 1: the contract and the schema (design, no code) — v2

Status: **v2, after the first critic pass (8 blockers, 13 major, 10 minor; all addressed below, see §12) and the G1-5
session's review of §8 (6 conditions, all accepted).** Nothing is built or applied. Gate: a second critic pass on v2,
then the 025 SQL. Owner: G6-8 AI Studio session (PLAN §0).

## 0. Decisions this design follows (PLAN §7)
- **D14 (Suneet):** live AI never blocks a child's own words. Flagged input → help line shown first (by the app, not the
  child's code), teacher alerted in the room, personal details hidden from the model, the call goes ahead. The model's
  **reply** is checked and held back if flagged. If the safety service is down, live AI pauses (`safety_down`).
- **D15 (Suneet, supersedes D3 for this layer):** children's words to and from AI are kept **12 months, then
  deleted** (COPPA 2025: no indefinite retention, written policy); the **text-free records are kept indefinitely**.
  A teacher or admin can delete sooner. Buddy's own tables keep Buddy's approved 30-day rule (Buddy D4).
- **D16 (Suneet, supersedes D1's "no words"):** a teacher's alert shows what the child wrote, personal details hidden.
- D4 (room switch off by default, read failure = off) for **Quiz Master and Buddy**. **Concy is exempt** (§1).
- D6 caps, D7 model measured, D10 Buddy moves its AI-call record and caps onto this layer.

**Ground truth, checked directly 2026-10-29** (prod via the Supabase connection, read-only SQL; staging via its REST
API with the service key):
- **Prod:** tables through 021 (`invite_managers`, `student_credit_ledger` present); **no** `buddy_*`, `ai_*`,
  `classes.live_ai_*`; `pg_cron` not installed; `students.deleted_at` present; flags = 4 real keys. **Supabase's
  migration history is empty**: migrations are applied by hand, so the only proof of what's applied is the objects.
- **Staging:** Buddy 022-024 **applied**; **020 `invite_managers` missing** (drift); no `ai_*` or `live_ai_*`; flags =
  the 4 real keys plus junk test rows `a`, `b`, `c`, `d`.
- So a staging rehearsal is **not** proof for prod by itself. Phase 3 must first produce a schema diff of the objects
  025 touches (`classes`, `platform_flags`, `students`, `teachers`) between the two, and 025 must apply cleanly on both.
- New: **025 creates `public.applied_migrations (id text pk, applied_at timestamptz default now(), note text)`** and
  inserts its own row; every later migration does the same. After verifying objects, rows for 001-024 are backfilled
  per environment. Nobody has to guess what is applied again.

Facts used (2026-10-29): Buddy `022_buddy.sql` (reservation `:264-325`, unique key `:124`, delete `:374-441`), old
QM route `lessonAi.ts:29-55`, Concy `api/_liveai/trace.ts`, students are soft-deleted (`006a_org_projects_audit.sql:128`),
`withDeadline` does not cancel work (`api/_utils/aiCharge.ts:93-100`), Vercel `maxDuration` 300 s.

## 1. The AI-feature registry (`api/_liveai/features.ts`) and switches

| Feature | Caller | Switches that apply | Caps per child / day | Caps per room / day | Deadline |
|---|---|---|---|---|---|
| `qm.ask`, `qm.step`, `qm.explain` | Quiz Master | `LESSON_AI_LIVE` (platform flag) + `AI_FEATURE_QM` + room `live_ai_on` | budget `qm`: 400 calls, 100¢ **(PLAN D6, recorded)** | **proposal:** 20 × the child cap (8000 calls, $20), resized from the first measured week | 25 s/call |
| `buddy.turn` | Buddy (live mode only) | `LESSON_AI_LIVE` + `AI_FEATURE_BUDDY` + room | 40 turns, 60¢ **(Buddy code: `api/_buddy/config.ts:38-41`)** | 800 turns, $12 **(same file)** | Buddy's |
| `concy.chat` | LabChat | **`AI_FEATURE_CONCY` only, default ON** (never the room switch; Concy is live in every lesson today) | **proposal: 60 calls, 30¢** (evidence below) | none | 27 s (phase 0 code) |
| `image.prompt` | later | — | — | — | — |

**Evidence for the Concy cap (prod, read-only SQL, 2026-10-29):** `student_credit_ledger` has 22 `Concy chat` charges
in total since the first on 2026-10-06, over 10 child-days: **max 7 per child per day, average 2.2** (today's rows
include the release tests). 60/day is ~8× the observed maximum: it never stops a real child and still bounds a script
or a stuck loop. Only student play chats are charged, so teacher/sandbox Concy use is not in this number.

- Every switch is a `platform_flags` row (flips without a redeploy). Any read failure: QM/Buddy = off; **Concy = on**
  (it is live today and must not go dark on a database blip).
- **The room switch is read in its own query** (`select live_ai_on from classes where id = $1`), never added to the
  student-token join (`playAuth.ts:50`), so code shipped before 025 can never log children out. Error = off.
- One **global daily dollar stop** for every feature (Suneet's number, matching the OpenAI project limit). Image routes
  join it when they move onto the layer.

## 2. Objects: a Run, its calls, their text

- **Run** (`ai_runs`): one thing a child (or teacher) did that used AI: a Quiz Master Run, a Buddy turn, a Concy
  message. The browser makes the run id when a Run starts (OTel trace-id shape). Browser-reported steps hang here.
- **Call** (`ai_calls`): one model call inside a run (a QM loop of 3 = 3 calls; Buddy/Concy = 1). **The call row is
  the reservation, the idempotency claim and the cost record in one.**
- **Text** (`ai_text`): the words of one call, redacted, kept as lesson data (D15). The replay payload lives here.

## 3. The request into the pipeline (`api/_liveai/run.ts`)

```ts
type LiveAiRequest = {
  feature: FeatureId;
  who: { kind: "student"; studentId: string; classId: string | null; name: string }
     | { kind: "teacher"; teacherId: string; classId: string | null };   // classId checked against the teacher's rooms
  where: { projectId: string | null; taskId: string | null; grade?: number | null };
  runId: string;                  // from the browser; one per Run / turn / message
  callKey: string;                // idempotency key; Buddy passes its action key (G1-5 condition 2)
  input:
    | { kind: "text"; prompt: string }
    | { kind: "json"; prompt: string; schema?: JsonSchemaLite }
    | { kind: "step"; prompt: string; tools: ToolSpec[]; toolResult?: ToolResult }
    | { kind: "chat"; messages: ChatMsg[] }
    | { kind: "buddy"; messages: ProviderMessage[] };
};
```

**Limits (Zod, at the route; every one bounded):** `prompt` ≤ 4000; `messages` ≤ 20 × 4000; `tools` ≤ 8, names
`^[A-Za-z_][A-Za-z0-9_]{0,63}$`, `doc` ≤ 300; `toolResult.args` JSON ≤ 2000, `toolResult.value` JSON ≤ 2000;
`schema` JSON ≤ 2000 (its strings are checked as child text); `runId`, `callKey` ≤ 80; browser steps ≤ 50 per run,
each a typed kind with **no free strings** (§5.4).

**The request digest:** `sha256(feature + canonical JSON of input)`, stored on the call.

## 4. The pipeline order (one order; what differs per feature comes from the registry)

1. **Switches** (§1). Off → `off_*`, nothing claimed, nothing spent.
2. **Shape** (Zod limits) → `invalid`.
3. **Input check** (`safety.ts`, phase 0's module) on every child-written part: prompt, chat history, pasted notes,
   tool docs, tool args/value, schema strings. Server-side redaction of personal details **plus the class roster's
   names** (the server knows them). Result: a category or none.
   - Flagged: write the **`ai_safety_events` row now, on its own, retried, logged loudly** (never in the fail-soft
     trace write). The teacher alert reads it (D16: with the child's redacted words).
   - D14: the call goes ahead with the redacted input; the reply will carry `notice` for the app to show.
   - Safety service down → `safety_down`, nothing claimed (fail closed for QM/Buddy). **Concy: phase 0's monitor
     behaviour (its own rules still run; recorded as unchecked).**
4. **Claim + reserve** in one transaction, `ai_claim_call(...)` (§5.5):
   - existing call with this `(owner, feature, callKey)`:
     - same digest, state `done` / `refused` → **replay** the stored reply (from `ai_text`); text removed → `expired`;
     - same digest, `pending` / `unknown` → `pending` (the client waits and asks again);
     - same digest, `failed` / `abandoned` → a **new attempt** on the same key (attempt + 1);
     - **different digest → `conflict`** (the new text was still checked in step 3, so a distressed child still gets
       the help line and the teacher the alert);
   - else check caps (calls and cents; child, room, feature, global) → `limit_*`; else insert the call `pending` at
     the worst-case estimate and update the day counters.
5. **Call the provider** with the feature's deadline. **Timeout → state `unknown`** (counted at the estimate, because
   the work is not cancelled); the late completion settles the real cost. The reply to the child: `timeout`, with
   `retry.sameKey`.
6. **Output check** on the reply. Flagged → `blocked_output` (state `refused`, a final outcome; Buddy keeps a
   `buddy_action` id for it, G1-5 condition 1). Service down on output → `safety_down` (reply not shown).
7. **Settle** `ai_settle_call(call, cost, state)`: compare-and-set from `pending`/`unknown` only.
8. **Text** (`ai_text`, redacted) and steps; fail-soft but counted (`trace_write_failed`).
9. **Reply.**

### Final vs retryable (B3)
| Outcome | Call state | Same key again |
|---|---|---|
| `ok` | done | replay |
| `blocked_output` | refused | replay |
| `timeout` | unknown | `pending` until settled; then replay (done) or new attempt (failed/abandoned) |
| `provider_error` | failed | new attempt |
| `off_*`, `limit_*`, `safety_down`, `invalid`, `locked` | — (never claimed) | runs again |
| stale `pending`/`unknown` > 120 s | abandoned (by the next claim) | new attempt |

## 5. Migration 025 (expand-only; **no `buddy_*` objects** (B7); service role only)

All `create … if not exists`; `set local lock_timeout = '3s'` before `alter table classes`; every function
`security invoker`, `set search_path = ''`, fully qualified names, `revoke all from public, anon, authenticated`,
`grant execute to service_role` (021's pattern). RLS on every table, no policies.

### 5.1 Switches
- `alter table public.classes add column if not exists live_ai_on boolean not null default false;`
- `platform_flags` rows, `on conflict do nothing`: `LESSON_AI_LIVE` false, `AI_FEATURE_QM` false,
  `AI_FEATURE_BUDDY` false, **`AI_FEATURE_CONCY` true**.

### 5.2 `ai_runs`
`id uuid pk` (from the browser), `created_at`, `ended_at`, `feature text not null check (feature ~ '^[a-z0-9_.]+$')`,
`student_id uuid references students on delete cascade`, `teacher_id uuid references teachers on delete cascade`,
`check (num_nonnulls(student_id, teacher_id) = 1)`, `class_id uuid references classes on delete set null`,
`project_id text null`, `task_id text null`, `outcome text null check (outcome ~ '^[a-z0-9_]+$')`, `alerted boolean not
null default false`, `deploy`, `model`, `prompt_fingerprint`, `rules_version`, `recording_id` (text null),
`cost_micro_usd bigint not null default 0`, `ms_total int null`, `reviewed_note text null` (weekly review; never child
text). Indexes `(class_id, created_at desc)`, `(student_id, created_at desc)`, `(feature, created_at)`.

### 5.3 `ai_calls` (the reservation, the idempotency claim, the cost)
`id uuid pk`, `run_id uuid not null references ai_runs on delete cascade`, `seq int not null`, `feature text not
null`, owner columns as above + the one-owner check, `class_id` (set null), `call_key text not null`, `attempt int not
null default 1`, `digest text not null`, `state text not null check (state in ('pending','unknown','done','failed',
'refused','abandoned'))`, `est_cents int not null`, `cost_cents int null`, `outcome text null`, `created_at`,
`settled_at`.
- `unique (coalesce(student_id, teacher_id), feature, call_key, attempt)` and a partial unique index allowing only one
  live attempt per key: `where state in ('pending','unknown','done','refused')`.
- Indexes `(student_id, feature, created_at)`, `(class_id, feature, created_at)`, `(run_id, seq)`.

### 5.4 `ai_run_steps` (ordered, **text-free**)
`id bigint identity pk`, `run_id uuid not null references ai_runs on delete cascade`, `call_id uuid null references
ai_calls on delete cascade`, `seq int not null`, `kind text not null check (kind ~ '^[a-z_]+$')`, `from_browser boolean
not null default false`, `status text null`, `data jsonb null check (pg_column_size(data) <= 2048)`, `created_at`.
Unique `(run_id, seq)`. Browser kinds are a closed list in code (`reply_shown`, `verdict_shown`, `card_picked`,
`stop`, …) with typed, string-free `data`; never trusted for a verdict.

### 5.5 `ai_text` (lesson data, D15)
`call_id uuid pk references ai_calls on delete cascade`, `created_at timestamptz not null default now()` (the sweep keys on it), `input text null`, `output text null`, `reply jsonb null`
(the replay payload, B6), `redacted boolean not null`, `removed_at timestamptz null`, `removed_by uuid null`.
- Written for QM and Concy. **Buddy writes no text here**: Buddy's own tables stay the source of the words (G1-5
  condition 5, B6), so Buddy's deletion and 30-day rule keep working; the teacher view reads Buddy's turns for
  `buddy.turn`.
- Input is the redacted text the model received; output is the reply as shown (or held back: stored, flagged).

### 5.6 `ai_safety_events`
`id bigint identity pk`, `run_id uuid references ai_runs on delete set null`, `student_id uuid not null references
students on delete cascade`, `class_id uuid references classes on delete set null`, `feature text not null`, `side text
not null check (side in ('input','output'))`, `category text not null`, `disclosure boolean not null default false`,
`words text null` (the child's redacted words, D16), `alerted boolean not null`, `closed_at timestamptz null` (the
teacher's cross; closed on one device = closed everywhere), `created_at`. Index `(class_id, closed_at, created_at desc)`.

### 5.7 `ai_spend_day` (counters; O(1) cap checks, B4 / M9)
`scope text not null` (`'global'`, `'class:<id>'`, `'student:<id>'`, `'teacher:<id>'`), `feature text not null`
(`'*'` for the global dollar stop), `day date not null` (UTC), `calls int not null default 0`, `cents int not null
default 0`; pk `(scope, feature, day)`. Updated inside `ai_claim_call` with `insert … on conflict do update` row locks,
**in a fixed order: global → class → student/teacher** (one order across every caller, including Buddy, M11).
Old days are deleted by the claim function opportunistically (`day < current_date - 7`).

### 5.8 Functions
- `ai_claim_call(p_run, p_feature, p_owner_kind, p_owner, p_class, p_key, p_digest, p_est_cents, p_caps jsonb,
  p_abandon_before timestamptz, p_now timestamptz) returns jsonb`. `p_caps` shape:
  `{"child":{"calls":400,"cents":100},"room":{"calls":8000,"cents":2000},"global":{"cents":N}}`.
  Returns `{status: reserved|replay|pending|conflict|limit, call_id?, which?, attempt?}`.
- `ai_settle_call(p_call, p_cost_cents, p_state)`: compare-and-set from `pending`/`unknown`; corrects the day
  counters by `cost - est`.
- `ai_spend_day_check(p_scopes text[], p_feature, p_est, p_caps)`: the counter logic alone, so **Buddy's
  `buddy_reserve_action` calls it inside its own transaction** (M11), keeping key + in-flight + head + caps atomic.

### 5.9 Rollback for 025 (written, rehearsed on staging before prod)
`drop function` the three functions; `drop table` ai_text, ai_run_steps, ai_safety_events, ai_calls, ai_runs,
ai_spend_day (in that order); `delete from platform_flags where key in (…)`; `alter table classes drop column if
exists live_ai_on`. Safe because nothing on production reads them until phase 6 code ships, which is switched off.

## 6. Migration 026: the 12-month word sweep (needs `pg_cron` on prod; Suneet enables it)
- `ai_expire_text(p_before timestamptz)`: nulls `ai_text.input/output/reply` and `ai_safety_events.words` older than
  12 months, sets `removed_at`. Runs, calls, steps, outcomes, costs and categories stay (text-free, kept). Batched
  (5,000 rows per run) so it never holds a long lock.
- `cron.schedule('ai-expire-text', '41 3 * * *', …)`: offset from Buddy's 03:17 job. A health check (the newest
  `removed_at` is recent, or nothing is old enough) is a gate before switch-on.
- Same function grants as §5 (service role only, `search_path = ''`, security invoker).
- Teacher/admin deletion is an API action (`removed_at`, `removed_by`). Students are soft-deleted (`deleted_at`); the
  row cascades fire only on a manual hard delete. A soft-deleted student's words still expire at 12 months; state both
  in the privacy notice (D2).
- Rollback: `cron.unschedule('ai-expire-text')`, `drop function ai_expire_text`.

## 7. The child's screen (M3)
The app, not the child's program, shows: the help line (`notice`), the live/recorded label, `off_*`, `limit_*`,
`timeout`, `safety_down` messages. `LiveSource` gains a side channel to the workspace (`onNotice`), and the child's
Python receives only the reply or a readable `AIError` (so `except: pass` cannot hide a help line). Stop ends the
browser's wait; it cannot cancel the provider (M7), so the call settles when it finishes.

## 8. Buddy onto the layer (D10, G1-5's 6 conditions)
1. `run.ts` returns the new codes; **Buddy's route maps them back to today's HTTP shapes** (503 off, 409
   `ACTION_IN_FLIGHT`, 200 `state: refused` with a `buddy_action` id, 422 help/redirect). No client change.
2. Buddy's action key is `callKey`; Buddy's own idempotency check stays first.
3. Caps: turns **and** cents, child and room (`ai_spend_day_check` inside `buddy_reserve_action`).
4. `run.ts` runs **only in live mode**. Simulation/recording: no claim, no provider, no rows, no alert.
5. `buddy_actions.trace_id uuid references ai_runs on delete set null` goes into **Buddy's own migration** before its
   prod apply (not 025, B7). Buddy's words stay in Buddy's tables.
6. D14 (monitor) applies to Buddy; the lesson-side change to its 422 help/redirect paths is the G1-5 session's.
Order: 025 on staging → Buddy's service calls `run.ts` → Buddy's 022-024 (+ trace_id) and 025 go to prod, all off.

## 9. Concy onto the layer
After 025 is on prod: Concy writes `ai_runs`/`ai_calls`/`ai_text`/`ai_safety_events` through `run.ts`, switched only
by `AI_FEATURE_CONCY` (on). `roomAlerts` reads `ai_safety_events` **and** the old `student_events` `ai_trace` rows for
a transition period, so past alerts don't vanish. Old rows stay (D15). Concy keeps its 1-credit charge until Suneet
decides (open question); the layer's caps are our spend control, separate from the child's credits.

## 10. Teacher view (D8, D16)
`GET /api/rooms/:id/ai` and `GET /api/rooms/:id/students/:sid/ai`: runs newest first, open safety events first, with
text (redacted) and Buddy's turns for `buddy.turn`. Owner-filtered (`classes.teacher_id = req.userId`); **a
cross-teacher test** (teacher B asks for teacher A's run id → 404). A teacher's own calls: `who.classId` must be one of
the teacher's rooms, or null (sandbox); teacher caps per D6 (200 calls/day, as today's limit).

## 11. Gates before switch-on (phase 8)
D2 (provider terms, consent; **now also Anthropic** if Claude reads traces in the weekly review, or the review uses
redacted text only); the held-out safety set (phase 2); the global dollar stop number; a test that deletion by a
teacher removes every copy (ai_text and Buddy's tables).

## 12. Critic findings → where fixed
B1 key claimed late → §4.4, §5.3 · B2 replay skips safety → §4.3-4.4 digest + conflict · B3 retries → §4 table ·
B4 reservations retention/indexes → §5.3, §5.7 · B5 call caps → §5.7-5.8 · B6 text in text-free table → §5.5 ·
B7 025 depends on Buddy → §5, §8.5 · B8 run vs call → §2, §5.2-5.4 · M1 Concy switched off → §1 · M2 fail closed →
D14 · M3 help line via child code → §7 · M4 alerts fail-soft → §4.3 · M5 NOT NULL/CHECK → §5.2-5.3 · M6 limits → §3 ·
M7 timeout cost → §4.5 · M8 Concy text → D15/D16, §9 · M9 global lock → §5.7 · M10 deploy order → §1 · M11 Buddy
atomicity → §5.8 · M12 names → §4.3 · M13 grants → §5 header · minors: rollback §5.9, teacher class §10, 026 §6,
sendBeacon → browser steps use `fetch` with `keepalive: true` and the student header, ownership checked per run ·
safety events side/disclosure §5.6 · flags in platform_flags §1 · image routes §1 · Anthropic §11 · LESSON-RULES lives
on `agent/qm-l1-slice` (to be brought onto this branch) · prompts in saved code are lesson data (D15).
