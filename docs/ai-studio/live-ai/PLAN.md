# Live AI for lessons: one shared layer (plan)

Status: **Phase 0 SHIPPED 2026-10-29 (PR #170, Concy safety; verified on prod end to end). Phase 1 (contract +
schema design) in progress: `PHASE-1-CONTRACT.md`.** Written 2026-10-28 by the G6-8 AI Studio session. **Decisions
recorded 2026-10-29 (§7). Only D2 (provider terms and consent) is still open, and it gates production only.** The
architecture review (`ARCHITECTURE-REVIEW.md`, same folder) reshaped §3 data and §5 order.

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
| 2 | Distress → "tell a trusted adult", **teacher alerted** | Help line ✅, harm-disclosure line ✅, **no alert** | ❌ generic "blocked" | Buddy's lines plus the **in-room alert** already shipped for Concy (dock + avatar dot, no email), with no words stored (§7 D1) |
| 3 | Personal details screened before send or store | ✅ email, phone, address, password (`moderation.ts:34-42`). Full names are not caught | ❌ moderation doesn't detect them | Buddy's rules, plus the held-out misses (§5 phase 1) |
| 4 | Prompts kept for a set time, then deleted | ✅ 30-day sweep by daily job (023) | ❌ cut to 500 characters, never deleted | The trace text table with the same 30-day sweep (§7 D3) |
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
from phase 0.

**Data: one trace per AI action, for every AI feature (migration 025, expand-only).** See ARCHITECTURE-REVIEW §3.1.

Switches:
- `classes.live_ai_on`, default **false**; any read failure counts as off;
- the `LESSON_AI_LIVE` flag row, false;
- a per-feature switch in the feature registry.

`ai_traces`: one row per thing a child does that triggers AI (a Quiz Master Run, a Buddy turn, a Concy message).
- Ids: student or teacher, room, lesson, step, feature.
- Outcome and its reason code.
- Versions: deploy, model, fingerprint of the system prompt, safety-rules version, recording id.
- Totals: cost and time.
- No child text.
- Kept **180 days**, and deleted with the student.

`ai_trace_steps`: ordered steps, each with a parent reference.
- Every safety check, model call, tool call and result.
- The recorded check run and the verdict shown.
- Steps the browser reports ("reply shown", "verdict shown", "card 1 picked", "Stop"). These are marked as reported by
  the browser and never trusted for a verdict.

`ai_trace_text`: the prompt and reply text the teacher sees.
- Screened for personal details first.
- Nulled after **30 days**.
- **Blocked or distress input is never stored**; only its category is.

`ai_safety_events`: category only, plus whether the teacher was alerted.

Also in 025:
- the spend-reservation function, for every feature;
- RLS on, no policies (service role only), and every read filtered by the teacher's own rooms, with a cross-teacher
  test.

**Migration 026:** the daily sweep. It nulls text older than 30 days and deletes trace rows older than 180 days.

Buddy's lesson tables (cards, facts, judgments, reviews: 022-024) stay as they are. **Buddy's AI-call records and
its spend caps move onto the shared trace and reservation before 022 reaches production (D10).** Its conversation and
idempotency logic stays.

Ids use OpenTelemetry's shapes so traces can be exported later. No vendor and no OTel SDK.

Learning-flow events stay in `student_events` and carry the `trace_id`.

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

## 5. Phases and their gates (order agreed 2026-10-29)

| Phase | What | Gate before the next phase | Spend |
|---|---|---|---|
| 0 | **Concy safety fix** (its own small PR). Buddy's current checks (our own rules + OpenAI moderation) move to the shared safety module and run on Concy's input and output. Instructions per grade band replace "grades 9-12". Phase 2 then improves the same module, so Concy gets every later fix for free | Every lesson's chat still works; safety tests; verify-release; Suneet merges | small |
| 1 | **Contract + schema design:** shared request/response/trace schemas and reason codes, AI-feature registry, trace tables, Buddy's move (agreed with the G1-5 session) | Critic pass before any SQL | $0 |
| 2 | **Safety core:** Buddy's checks made general, new Grades 6-8 examples (code prompts, pasted notes, chat). A **fresh held-out set** written by a separate agent that never reads the rules. **Two methods tested on it:** rules + moderation, and rules + moderation + a small AI safety classifier | D9 pass marks met. If the classifier wins, Suneet approves the switch (it changes Buddy's approved D3) | cents, inside the $2 |
| 3 | **Migration 025/026** on staging | Dry run, schema diff vs prod, rollback rehearsed, critic pass (release class C) | $0 |
| 4 | **Pipeline + Quiz Master route + teacher view + teacher alert** on staging | API tests incl. the cross-teacher test; `node scripts/verify-release.mjs <staging>`; switch defaults off; alerts show | $0 |
| 5 | **M7 L1 live** on staging: LiveSource, run budget, two-run Run, messages, browser steps; model measured (D7) | `pnpm typecheck`, `build`, `validate:lessons`, tests, eval-agent; real-model test of safety, quality and cost; Suneet plays it | ≤ $2 (staging key, existing approval) |
| 5b | **First error discovery:** about 30 L1 staging traces. Suneet notes the first 10 himself, Claude suggests notes for the rest, then groups them and writes checks for the main groups | The failure groups and new checks written down | $0 |
| 6 | **Merge to production switched off:** small PRs, every switch off | verify-release green on the preview; expand-only migrations hand-applied first; Suneet merges each | — |
| 7 | **Other Quiz Master lessons** (L3 JSON, L5-L9 tools and chains, M8 web bridge), **Buddy on the core** (server by this session, lessons by G1-5), **step events for every lesson** | Per lesson: the planned surprise happens ≥ 9/10 live, and call counts × 2 fit the cap | Ask per batch |
| 8 | **Switch on for children** | D2 done; Suneet turns the global flag on; teachers switch rooms on | — |

Weekly from phase 5b: 30 minutes of trace review (Suneet + Claude).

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

## 7. Decisions (recorded 2026-10-29)

"Suneet" = he chose it. "Claude" = decided by this session at his request ("decide what you can, ask me the rest").
He can overrule any Claude decision.

| # | Decision | By |
|---|---|---|
| D1 | **Distress or harm:**<br>• the child sees "tell your teacher or another adult you trust";<br>• the teacher gets an alert **in the room, no email** (Suneet 2026-10-29: "no email, when a live teacher is present in the class"): a dock at the bottom of the lesson, closed with a cross, that opens the details, plus a red dot on the child's avatar. Shipped for Concy in phase 0;<br>• **no words are stored anywhere**, only the category | Suneet |
| D2 | **Provider terms for children:**<br>• OpenAI zero data retention (`store:false` is not that);<br>• a data processing addendum;<br>• parental consent and a privacy notice (COPPA, DPDP);<br>• who owns the legal duty to report.<br>**OPEN.** Blocks phase 8 only; staging work goes on | — |
| D3 | Child text kept **30 days**, both modules. Text-free trace rows kept **180 days**, deleted with the student | Claude (30 days = Suneet's Buddy rule) |
| D4 | Room switch **off** by default, the teacher turns it on, any read failure = off | Rule book §8.6 |
| D5 | **Concy is in scope and goes first** (phase 0) | Claude |
| D6 | Caps per AI feature, all free to the child:<br>• Buddy keeps 40 turns and 60¢ per child per day, 800 turns and $12 per class (Suneet's approved D5);<br>• Quiz Master starts at 400 calls and $1 per child per day.<br>Resized from measured use. The global daily dollar stop matches the OpenAI project limit Suneet sets | Claude |
| D7 | Measure `gpt-6-luna` (low effort) on Quiz Master tasks within the $2 staging cap before choosing | Claude |
| D8 | The teacher sees **every live-AI prompt and reply, both modules**, for 30 days. Buddy's card wording stays as its D4 says | Suneet |
| D9 | Fresh held-out safety pass marks:<br>• distress, disclosure and harm: **every one** caught;<br>• personal details and injection: at least 7/8;<br>• off-topic: at least 6/8;<br>• safe: at least 19/20 get through | Claude (Suneet is the safety owner and can loosen) |
| D10 | Buddy's AI-call records and caps move onto the shared trace **before 022 reaches production**. **Kept unchanged:** 024's fact kinds `judgment` and `marking` (L2 and L3 save the child's work as them) and `buddy_reviews` (L4's teacher review). Buddy's 022-024 prod apply is on hold until the split is agreed with the G1-5 session | Claude (this session owns the layer) |
| D11 | Test rules + moderation **against** rules + moderation + a small AI safety classifier. Switching needs Suneet's yes | Claude to test; Suneet to switch |
| D12 | Finished work reaches production as **small PRs with every switch off**, after the staging gates; Suneet merges each | Suneet |
| D14 | **Live AI never blocks a child's own words (2026-10-29, Suneet: "Same as Concy: don't block").** In Buddy and Quiz Master, a flagged child input shows the help line first, alerts the teacher in the room, hides personal details from the model, and the turn goes ahead. The model's **reply** is still checked and held back if flagged. If the safety service itself is down, live AI pauses (`safety_down`, fail closed). Supersedes LESSON-RULES §8's "block" for input | Suneet |
| D15 | **Children's words to and from AI are kept 12 months (one school year), then deleted; the text-free records are kept indefinitely for curriculum insight (2026-10-29, Suneet, after the COPPA point: the 2025 COPPA update bars indefinite retention of children's personal information and requires a written retention policy).** A teacher or admin can delete sooner. Supersedes D3 for this layer; Buddy's own tables keep Buddy's approved 30-day rule (Buddy D4). Needs the 026 daily sweep, so `pg_cron` on prod. The legal owner (D2) confirms the period and writes the policy | Suneet |
| D16 | **A teacher's alert shows the child's words, personal details hidden (2026-10-29, Suneet).** Supersedes D1's "no words stored" | Suneet |
| D13 | **Weekly trace review:** Suneet + Claude, 30 minutes. Claude picks 30 traces, Suneet notes the first 10 himself | Suneet |

## 8. Not in this plan

- Module 9 media generation (images, video, music). It comes later on the same layer.
- Credits for lesson AI. It stays free (AI spend rules).
- Any change to Buddy's lessons.
- Any production change before phase 8.
