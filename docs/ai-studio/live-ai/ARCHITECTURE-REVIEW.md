# Live AI + tracing: architecture review

2026-10-28, G6-8 AI Studio session. A critique of `PLAN.md` (same folder) and the tracing proposal, written as a
senior architect would review it before money and migrations are spent. Two passes: the first pass's
recommendations are challenged in §6, and some changed.

---

## 1. The one-line verdict

The plan solves the right problem, but in the wrong order and with too many stores. **Design the two things that are
expensive to change now: the data model on production, and the request contract. Keep everything else thin and late.**
Tracing is not an add-on to live AI. It **is** the data model live AI needs, so it belongs in the first migration.

## 2. What the evidence says about how we've been working

| Fact (checked) | What it tells us |
|---|---|
| Three live-AI branches, none merged:<br>• `agent/qm-p1-route`, 20 days old<br>• `agent/qm-p2-migration`, 20 days old<br>• `agent/hatch-m8-buddy`, 14+ days old | Long-lived branches rot. The QM route's model (`gpt-4o-mini`) was deprecated while it waited, and its design drifted from the rule book |
| Migration `022` was written twice, for different tables | No shared registry of migration numbers or ownership. The cost of parallel sessions without a contract |
| Our safety rules scored 100% on the examples they were tuned on, and 5/8 (distress) on unseen ones | Hand-written rules don't generalise. Tuning regex until the held-out set passes, then writing a new held-out set, can loop for ever |
| The only event the browser sends is `quiz_answer`. `run`, `task_start`, `task_complete` and `crash` are allowed by the server but never sent (`play.routes.ts:301-312`) | We built the pipe and never turned the tap on. Without an owner and a reader, telemetry doesn't happen |
| Concy is live with no safety filter and "grades 9-12" instructions for every grade (`aiAssist.ts:180`) | The highest real risk today isn't the new plan; it's what's already shipped |
| CogAT's best tracing find was in the browser: 15 of 55 traces had no record from the browser, 16 had speech failures | Server-only logs miss the failures children actually feel. Most of our L1 playtest bugs were also on-screen bugs |

## 3. What to get right first (expensive to change later)

### 3.1 One record of every AI interaction: the trace

Today the plan has **four places** an AI interaction could be recorded:
- `student_events.ai_call` (cost only);
- `ai_turns` (new);
- `buddy_actions` + `buddy_turns` + `buddy_safety_events` (Buddy);
- a trace table (proposed).

That is the mistake to avoid. Every teacher view, cap, deletion job and failure count would have to read and keep all
of them in step.

**Recommendation: one trace table family for every AI surface.**
- **`ai_traces`:** one row per thing a child does that triggers AI.
  - What counts as one action differs by surface: a Quiz Master Run, a Buddy turn, a Concy message, a picture
    request.
  - The row holds:
    - ids: the student, the room, the lesson, the step, the surface;
    - the outcome and its reason code;
    - versions: the deploy, the model, a fingerprint of the system prompt, the safety-rules version, the recording
      id;
    - totals for cost and time.
- **`ai_trace_steps`:** ordered steps, each with a `parent` reference, for:
  - every safety check (in and out);
  - every model call, numbered;
  - every tool call and result;
  - the recorded check run;
  - the verdict the board showed.
  - Not CogAT's purely flat list: our agent lessons chain up to 30 calls (M8 L6: 10 tests × 3 runs), and L7's
    plan → write → check needs nesting.
  - The **browser steps** go in here too: "reply shown", "verdict shown", "child picked card 1", "Stop pressed".
- **`ai_trace_text`:** the prompt and reply text, kept in a **separate table** with its own deletion:
  - screened for personal details before it's stored;
  - visible to the teacher;
  - nulled after 30 days.
  - Ids, verdicts and reason codes stay (Buddy's D4 split, and CogAT's main lesson).
- **Ids in OpenTelemetry's shape** (32-hex trace id, 16-hex step id). They cost nothing now and let us export to a
  self-hosted viewer later without a schema change. Don't adopt the OTel SDK: serverless cold starts and Pyodide
  make it a poor fit today.

**Buddy:** its card, fact, judgment and review tables stay; they are lesson data, not AI-call records. But the
AI-call record and the spend caps should move to the shared trace and reservation, and **the cheapest moment to do
that is before `022` reaches production.** After that it is a data migration. This needs the G1-5 session's
agreement and Suneet's call (§7 Q2).

**Events stay for learning-flow facts** (step start and complete, quiz answers, runs) and progress stays in
`student_progress`. The link: a `run` event carries the `trace_id`. Three stores, three jobs, one key:
- **progress** is where the child is;
- **events** are what happened, for counting;
- **traces** are why it happened, for reviewing.

### 3.2 One contract, versioned

There is no shared package between `client/` and `api/` (`pnpm-workspace.yaml` lists only those two). Today the request
shape would be written twice and drift.

**Recommendation:** a small `shared/` workspace package (or one file both import) holding:
- the zod schemas for the request, the response and the trace steps;
- the reason-code list;
- a contract version.

Every lesson, Buddy, Concy and future M9 media all speak it. A reason code added in one place appears everywhere.

### 3.3 AI surfaces as data, not new plumbing

Each caller is one entry in a typed registry, in code, not the database. An entry holds:
- an id;
- the allowed kinds (text, JSON, tool step, chat, image later);
- input limits;
- the system prompt file and its fingerprint;
- the grade band;
- the caps profile;
- the retention class;
- the safety profile;
- an on/off switch.

Then adding Module 9 film, or a new module's AI feature, is a registry entry, a prompt and an eval set. No new route,
table or cap. This is the content-velocity north star applied to AI: **AI features become authorable like lessons
are.** It also gives a third switch the plan lacked: **per surface** (turn Concy off without touching Quiz Master),
alongside global and per room.

### 3.4 Write path on serverless

- Each `ai.ask` is its own HTTP request.
  - The browser makes a `trace_id` when a Run starts and sends it with every call.
  - The server appends its own steps per call.
  - The browser sends its steps in one batch when the Run ends, with `sendBeacon` if the tab closes.
- **The server never trusts the browser for anything safety-relevant.** Verdicts, costs and safety results come only
  from server steps. Browser steps are marked as reported by the browser.
- **Tracing is fail-soft:** a failed trace write never blocks a child's Run. **Safety is fail-closed:** a failed
  safety check always blocks. Keep the two code paths separate so one can't inherit the other's behaviour.
- **Security:** the server uses the service-role key, which bypasses RLS, so every trace read filters by the
  teacher's own rooms. Add a test that one teacher can't read another's trace.

## 4. How this pays off in the long run

1. **Lessons improve from real children, not my simulations.**
   - Traces plus a weekly review of 30 (the article's error discovery) show which step confuses which children.
   - Today that comes from me pretending to be a Grade 6 child. The article's point: real users beat simulated ones.
2. **Real failures become permanent tests.**
   - A trace that went wrong can be turned into a recording, which then runs in `eval-agent` in CI for ever.
   - Our recording design already stores provenance, so a trace is one step from being a recording.
   - Privacy rule: child text never goes into git. Promote only replies, with the prompt rewritten or synthetic.
3. **Model changes become measured, not hoped.**
   - `gpt-4o-mini` is retired on 2027-01-14. With the prompt fingerprints and inputs in traces, we can re-run the last
     N real prompts on the new model and compare before switching.
   - Without traces, every model change is a guess on live classrooms.
4. **Caps and prices come from data.** Per-lesson cost and call counts come straight from traces, so caps (D6) and
   any future credit price are set from what children actually do.
5. **Safety and trust.**
   - "What did my child see?" has an answer: for a parent, a teacher, or a safeguarding review.
   - Distress events are counted by type, so we can see whether the filter is missing a pattern.
6. **One story for every AI surface.** Concy, Quiz Master, Buddy, pictures and later film and music all share one
   safety path, one cap, one teacher view, one deletion rule. Fixing safety once fixes it everywhere.

**The honest cost:**
- **People, not code.** The value comes from someone reading 30 traces a week and writing notes. Without a named
  reviewer and a fixed slot, traces become a data graveyard, as the unused event types already show. Decide the owner
  before building the review tool, and build the review tool last (CogAT: theirs mostly saw synthetic data).
- **Data duties.** Child text for 30 days, and pseudonymous metadata for longer, must appear in the privacy notice and
  the consent (D2).

## 5. Revised order (replaces PLAN.md §5 when agreed)

| # | What | Why here |
|---|---|---|
| **Now, in parallel** | **Concy safety fix:** the shared safety check plus per-grade instructions, as a small PR | It's the live risk on production today |
| **Now, in parallel** | **Non-code track:** escalation owner (D1), provider terms and consent (D2), the reviewer for weekly traces | These gate production and take the longest. Start them before code, not after |
| 1 | **Contract + schema design:** shared package, reason codes, surface registry, the trace tables, Buddy's move (agreed with the G1-5 session) | The expensive-to-change part. Critic pass before any SQL |
| 2 | **Safety core** (§6.1 decides how) | Measured on a fresh held-out set |
| 3 | **Migration 025** (traces + caps + switches) on staging | Release class C: dry run, schema diff, rollback |
| 4 | **Pipeline + Quiz Master route + teacher view** reading traces | The teacher view is the first reader of traces, so they're tested by use |
| 5 | **M7 L1 live** on staging (browser steps included) | ≤ $2 |
| 5b | **First error discovery:** Suneet and I read about 30 L1 staging traces, write notes, group them, and only then write new checks | The article's method, on our first real traces |
| 6 | **Merge to production dark** (all switches off) after the verify-release gates | Stops branch rot. Code on production but off, so nothing reaches a child |
| 7 | Other Quiz Master lessons, Buddy on the core, step events for every lesson, review tool | Each a small PR on the same contract |

## 6. Second pass: challenging the first pass

**6.1 "Fix the held-out safety gap on principle" (PLAN.md phase 1).**
- First pass kept regex plus moderation (Buddy's D3, which Suneet approved).
- Challenge: the evidence says hand-written rules don't generalise.
- **A second viable approach exists and must be discussed (Truth Contract 4):** add a small AI safety classifier for
  distress, disclosure and personal details, with regex as the floor and vendor moderation as the second layer.
  - Cost: one extra cheap call per child message, about a second of delay.
  - Choose by measuring both on the same fresh held-out set, not by preference.
  - This changes an approved decision, so it's Suneet's call.

**6.2 "Merge to production dark" (§5 step 6).**
- Challenge: production is sacred, and the 2026-08-08 outage came from new server code passing every static gate.
- Answer: merging dark still adds code that loads on every request. It is only acceptable with:
  - `verify-release` green on the preview;
  - an expand-only migration applied first;
  - the switches off.
- Weighed against the measured branch rot, merging dark is the lower risk, but it's a trade-off, not a free win.

**6.3 "One trace table family for everything, including Buddy" (§3.1).**
- Challenge: Buddy's `022` has careful idempotency and reservation tied to its conversation head. Moving its caps is
  real work, and its session has rehearsed `022` on staging.
- Answer: keep Buddy's idempotency and conversation logic. Move only the cap math and the AI-call record.
- If the G1-5 session or Suneet judges even that too much before Buddy ships, the fallback is that Buddy's tables stay
  and the teacher view reads both. That is acceptable only if we accept two deletion jobs and two cap counters. Decide
  before `022` reaches production; after that the cheap option is gone.

**6.4 "Surface registry" (§3.3) — is this over-design?**
- Memory says I've over-designed before and Suneet cut it back.
- Kept, because it's a typed object in one file, no database and no UI, and it removes per-surface plumbing for every
  future module.
- **Dropped from the first pass:** a review app, an AI judge, and a vendor viewer. All are later and only if real
  traces justify them.

**6.5 "Keep text-free metadata 180 days."**
- Challenge: pseudonymous ids are still personal data under DPDP and COPPA.
- Kept as a proposal, but it must go into the privacy notice, and the deletion of a student must delete their traces
  too (CogAT's household cascade).

**6.6 What I'd not do at all.**
- An outside trace vendor (children's data, a new contract).
- Storing blocked text (Buddy stores the category only).
- Trusting browser steps for any verdict.
- Building the review UI before 30 real traces exist.

## 7. Questions for Suneet

1. **Order:** start the Concy safety fix and the non-code track (D1, D2, the weekly reviewer) now, before the build?
2. **Buddy's AI records:** move Buddy's AI-call record and caps onto the shared trace before `022` reaches production
   (recommended), or keep two stores?
3. **Safety method:** measure "rules + moderation" against "rules + moderation + a small AI safety classifier" on a
   fresh held-out set before choosing (recommended)?
4. **Production:** merge dark after the staging gates (recommended), or keep the work on branches until the legal
   track is done?
5. **Who reads traces weekly**, and when?
6. **Distress text:**
   - A teacher alert with no text says only "something sounded like distress at 10:42".
   - Should a named safeguarding owner see the actual text, kept short and restricted?
   - Part of D1.
