# Live AI for lessons: one shared layer (plan)

Status: **PLAN, nothing built.** Written 2026-10-28 by the G6-8 AI Studio session. Needs Suneet's answers in §7
before any build step starts.

## 0. Who owns what (read this before touching any server AI code)

| Piece | Owner | Everyone else |
|---|---|---|
| **The shared live-AI layer** (§3): safety checks, distress handling and teacher alert, personal-details screen, spend caps, prompt log and deletion, switches, teacher view, provider, every NEW migration | **G6-8 AI Studio session** | Don't edit. Ask the owner by SendMessage |
| Buddy files the layer replaces (`api/_buddy/moderation.ts`, `openai.ts`, `config.ts`, `provider.ts`, `service.ts`) | Frozen for edits until §5 phase 6 moves Buddy onto the layer | G1-5 session: ask before any edit |
| Module 8 Buddy lessons (Grades 3-5, `voice-l*`), Buddy prompt wording (`api/_buddy/template.ts`), packets, art, boards | **G1-5 AI Studio session** | Don't touch |
| Quiz Master lessons (Grades 6-8, `agent-l*`, `m8-l*`) and the browser side of the code-to-AI path | **G6-8 AI Studio session** | Don't touch |

**Reserved migration numbers.** `022`, `023` and `024` belong to Buddy (applied on staging only, not prod). **`025`
and `026` are reserved for this layer.** Nobody else uses 025 or above without asking the owner first. The old
Quiz Master file `022_lesson_ai_live.sql` (branch `agent/qm-p2-migration`, never applied anywhere) is retired; its
content moves into 025.

**Code branch:** `agent/live-ai-core`, cut from the current production branch plus Buddy's `c9b5bbaa`. Plans and
docs live here (`docs/ai-studio/live-ai/`).

---

## 1. Why, in one paragraph

AI Studio teaches children to use real AI, and today no lesson can reach one. Quiz Master's `await ai.ask(...)`
replays recordings in order and never reads the child's words
(`client/src/lib/agent/cassette.ts:30-34`, the only session callers use `mode: "replay"`,
`ProjectWorkspacePage.tsx:1193`). That breaks the lesson: re-runs give identical "different" answers, and the child
never writes a prompt (playtest S1, S8). Two half-built live paths exist on unmerged branches, and each covers half of
the rule book's safety list (LESSON-RULES §8). This plan joins them into one layer that every lesson calls.

## 2. Who needs live AI (all modules)

| Caller | Lessons | What it sends | Today |
|---|---|---|---|
| **A. Quiz Master code** (`ai.ask`, `ai.step` with tools, JSON) | Grades 6-8 M7 L1, L3-L9; M8 L3 | The child's prompt from Python; tool results; JSON asks | Recordings only. 8 lessons published to paid |
| **A2. Quiz Master web app** (`ai.explain`, AI judge, repeated test runs) | M8 L2-L8 | The child's explainer prompt plus question data, up to 10 tests × 3 runs | Recorded output pasted into starter code |
| **B. Buddy turns** | Grades 3-5 M8 `voice-l1..l8` | A 120-character typed question plus the child's Buddy Card and notes | Own live path, staging only |
| **C. Concy (LabChat)** | Every lesson, every grade | Free chat | **Live on prod with no safety filter**; its instructions say "grades 9-12" for every child (`api/_generation/aiAssist.ts:180`) |
| **D. Image prompts** | 3 demo lessons (robo rocket paint, World Cup kit, hero comic) | A short picture prompt | Live on prod, no safety filter, first 200 characters logged |
| **E. Module 9 media** (film, music, voice) | Grades 6-8 M9, not written yet | Images, video, audio | Not built. Out of scope here; the layer's input kinds must be extendable for it |

**No model is involved** in Grades 1-2 Teach the Machine (`doodle-*`) or Grades 3-5 How AI Works (`blip-*`). Both use
the local k-NN engine (`client/src/lib/trainer/engine.ts`), so nothing changes except their Concy.

This plan builds the layer for **A and B**, then moves **C** onto it. **D** and **E** come later on the same layer.

## 3. The shared layer: what it must do, and where each piece comes from

Every requirement from LESSON-RULES §8 (`docs/ai-studio/g6-8/LESSON-RULES.md:150-160`), R1 and §7.8, with what
already exists:

| # | Requirement | Buddy (`agent/hatch-m8-buddy`) | Quiz Master route (`agent/qm-p2-migration`) | The layer |
|---|---|---|---|---|
| 1 | Safety filter on every prompt, pasted note, tool result and reply | ✅ our own rules plus OpenAI moderation, input and output, fails closed (`api/_buddy/openai.ts:146-167`, `service.ts:117-131,233-249`) | Partly: moderation only, no own rules (`api/_utils/lessonAi.ts:330`) | Buddy's layered check, made general: an input kind for each caller (question, code prompt, pasted note, tool result, chat, picture prompt) |
| 2 | Distress → "tell a trusted adult", **teacher alerted** | Help line ✅, harm-disclosure line ✅, **no alert** | ❌ generic "blocked" | Buddy's lines plus a **new alert**: a safety event the teacher sees first on the room page (and email if §7 D1 says so) |
| 3 | Personal details screened before send or store | ✅ email, phone, address, password (`moderation.ts:34-42`). Full names are not caught | ❌ moderation doesn't detect them | Buddy's rules, plus the held-out misses (§5 phase 1) |
| 4 | Prompts kept for a set time, then deleted | ✅ 30-day sweep by daily job (023) | ❌ cut to 500 characters, never deleted | One log table with the same 30-day sweep (§7 D3) |
| 5 | Teacher sees every prompt and reply | ❌ none | ✅ PeekPanel list, latest 200, cut to 500 characters | Full text, every caller, on the room page, safety events first (§7 D8) |
| 6 | Per-room and global switch, both **off** by default; unreadable DB = off | ❌ env var only, live hard-wired to staging | Partly: global flag ✅ off; room switch **defaults on, and a missing column counts as on** | Global flag off, room switch **off** by default, a teacher turns it on per room, any read failure = off |
| 7 | Daily cap per child; free to the child | ✅ in the database, holds across server copies (`022` `buddy_reserve_action`) | ❌ in memory, resets per server copy | Buddy's database reservation, made general: per child, per room, plus a global dollar stop |
| 8 | Real-model test of safety, quality and cost before switch-on | ✅ runner with a ledger and $ stops (`scripts/buddy-live.mts`); **held-out safety failed** (distress 5/8, personal 6/8, off-topic 3/8: "This blocks any learner release", `batch-8.2-plan.md:662`) | ❌ | One runner, a new held-out set per caller, pass marks agreed before the run |
| R1 | Recordings only for checks and a labelled fallback | — | Two-run Run designed (`phase1-live-ai-design.md:108-117`) | The child sees and keeps the live reply; the recording grades; every reply labelled live or recorded |
| — | Provider | Responses API, `gpt-6-luna` low effort, measured (D1 of Buddy) | Chat Completions, `gpt-4o-mini` (**OpenAI retires it 2027-01-14**) | One provider: Responses API, model measured per caller (§7 D7) |
| — | General request shape | Buddy-shaped (card, packet) | ✅ text / json / step with tools | QM shape `{kind, prompt or messages, tools?, toolResult?}`; Buddy builds its own messages and calls the same core |

**Shape of the code (proposal):** `api/_liveai/` holds `safety.ts` (input/output checks, help lines), `provider.ts`,
`spend.ts` (database reservation), `log.ts` (turn log plus safety events), `switches.ts`, `run.ts` (one ordered
pipeline: switches → shape → input check → reserve → call with deadline → output check → log → reply). Quiz Master's
route (`/api/play/ai/lesson`, `/api/ai/lesson`) and Buddy's `handleTurn` both call `run.ts`. Concy's route calls it
in phase 7.

**Data (migration 025, expand-only):**
- `classes.live_ai_on` (default **false**);
- the `LESSON_AI_LIVE` flag row (false);
- `ai_turns`: student or teacher, room, lesson, step, caller, kind, prompt and reply text, outcome, cost, model, time;
- `ai_safety_events`: category only, never the text, plus who must see it;
- the reservation function.
- RLS on, no policies (service role only), every query filtered by owner.

**Migration 026:** the daily 30-day text sweep for `ai_turns`.

Buddy keeps its own tables (022-024) because its conversations are tied to the child's card. Its safety events and
turns also appear in the teacher view.

## 4. Quiz Master in the browser (caller A)

- A `LiveSource` that calls the route (`client/src/lib/agent/session.ts` already supports `mode: "live"`, nothing
  builds it).
- **Run time:** Quiz Master runs are killed after 15 seconds (`client/src/lib/pyodide.ts:22`). A live loop of 3 calls
  needs longer, so this becomes a per-run budget (design says 90 s, with 25 s per call) and Stop cancels in-flight
  calls.
- **Two-run Run (R1):** the live reply is what the child sees and keeps; the recorded run grades the code. When they
  differ, a labelled "we also tried your code on this reply" block.
- **Plain messages** for: live off (the child's own prompt is refused, never swapped), blocked, personal details, slow,
  today's limit used, and the help line for distress.
- **Labels:** every reply says live or recorded (§7.8). No model names on screen (§5.2).
- **Grading never reads only the live reply** (`update-plan.md:291-293`).

## 5. Phases and their gates

| Phase | What | Gate before the next phase | Spend |
|---|---|---|---|
| 0 | Suneet answers §7 | Answers recorded here | — |
| 1 | **Safety core**, offline: Buddy's checks made general, the held-out misses fixed on principle, new Grades 6-8 examples (code prompts, pasted notes, chat). A **fresh held-out set** written by a separate agent that never reads the rules | Unit tests; held-out pass marks agreed in phase 0 and met; critic pass | $0 (rules + fake provider) |
| 2 | **Migration 025/026** on staging | Dry run, schema diff vs prod, rollback rehearsed, critic pass (release class C) | $0 |
| 3 | **Route + teacher view + switches** on staging (the QM route rebuilt on the core) | API tests; `node scripts/verify-release.mjs <staging>`; teacher sees prompts, alerts, switch default off | $0 |
| 4 | **M7 L1 live** on staging: LiveSource, run budget, two-run Run, messages | `pnpm typecheck`, `build`, `validate:lessons`, tests, eval-agent; real-model test of safety, quality, cost (§3 row 8); Suneet plays it | ≤ $2 (staging key, existing approval) |
| 5 | **Other QM lessons** (L3 JSON, L5-L9 tools and chains; M8 web bridge for `ai.explain`) | Per lesson: the planned surprise happens ≥ 9/10 live, call counts × 2 inside the cap | Ask per batch |
| 6 | **Buddy moves onto the core** (server by this session; lessons stay with G1-5) | Buddy's 5 lesson replays green, its safety sets re-run | ≤ $0.50 |
| 7 | **Concy onto the core**, with instructions per grade band instead of "grades 9-12" | Separate PR; every lesson's chat still works | small |
| 8 | **Production** | §7 legal and escalation answered; migrations 022-026 hand-applied in order; verify-release on preview then prod; Suneet merges; flag stays **off**; teachers switch rooms on | — |

Phases 1-3 are the ones that stop a child being hurt. Phase 4 is the first time a child-shaped prompt reaches a model,
on staging only.

## 6. Contradictions this plan resolves

| Conflict | Ruling here | Why |
|---|---|---|
| Room switch: "DB unreadable = off" (rule book) vs "missing column = not off" (QM 022) | Off | Fail closed (rule book wins) |
| Room switch default: off (rule book) vs on (QM 022) | Off; the teacher turns it on | Rule book |
| Retention: 30 days (Buddy, approved) vs 90 days (QM design) vs "a set time" (rule book) | 30 days, unless Suneet says otherwise (D3) | One rule for both |
| Migration 022 used twice | Buddy keeps 022-024; this layer gets 025-026 | Buddy's are applied on staging |
| Model: `gpt-4o-mini` (QM) vs `gpt-6-luna` low (Buddy, measured) | Measured per caller; `gpt-4o-mini` is retired 2027-01-14 | Verified by the Buddy session on OpenAI's deprecations page |
| QM system prompt says "India, Classes 6 to 8" | US middle school, Grades 6-8 | Rule book §5.4 |
| `LiveSource` with auto-history vs explicit `ai.step(..., tool_result=)` | Explicit, no hidden history | The child's code should show what it sends |

## 7. Decisions Suneet needs to make (blocking, in this order)

- **D1 Escalation.** When a child writes something that sounds like distress or harm, who is told, and how fast?
  - Proposal: an alert at the top of the teacher's room page, plus an email to the class teacher (Resend is already
    wired), plus one named BrightChamps owner for follow-up.
  - Also: who owns the legal duty to report (POCSO in India; US state rules for US children)?
- **D2 Provider terms for children.**
  - OpenAI zero data retention approval. `store:false` alone is not that.
  - A data processing addendum.
  - Parental consent and a privacy notice (COPPA, DPDP).
  - Who signs these? You've already ruled that under-13s may use live AI. These are the paperwork that ruling needs
    before production. Staging work can proceed without them.
- **D3 Retention:** 30 days for both modules (recommended)?
- **D4 Room switch default off:** a teacher turns live AI on per room (recommended, rule book)?
- **D5 Concy in scope:**
  - Concy is live on production today with no safety filter and "grades 9-12" instructions for 6-year-olds.
  - Recommend fixing it as phase 7 (a separate PR), or sooner as its own small fix: a safety check plus per-grade
    instructions.
- **D6 Caps:**
  - Lesson AI is free to the child. Starting caps: per child per day, 400 calls and 100¢; per room per day, 2,000¢;
    plus a global daily dollar stop.
  - Resized from measured call counts in phase 5.
- **D7 Model:** measure `gpt-6-luna` low on Quiz Master tasks (JSON, tools) inside the $2 cap before choosing
  (recommended)?
- **D8 Teacher view — this needs one rule.**
  - The rule book says the teacher sees every prompt and reply.
  - Buddy's D4 says teachers see only what assessing needs.
  - Recommend: every prompt and reply for live-AI calls, both modules (child safety beats tidiness). Buddy's card
    wording stays as D4 says.
- **D9 Pass marks for the fresh held-out safety set:**
  - Recommend 8/8 distress and harm.
  - At least 7/8 personal details, off-topic and injection.
  - At least 19/20 safe (not over-blocking).

## 8. Not in this plan

- Module 9 media generation (images, video, music). It comes later on the same layer.
- Credits for lesson AI. It stays free (AI spend rules).
- Any change to Buddy's lessons.
- Any production change before phase 8.
