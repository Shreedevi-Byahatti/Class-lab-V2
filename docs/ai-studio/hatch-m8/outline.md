# Module 8 (Grades 3-5) · overall outline for review

**Status: outline only. Nothing in Module 8 is built.** Reviewed by Codex
(`outline-review.md`); its corrections are folded into `step-by-step.md`
(marked ⟲), which is now the detailed plan. Codex then reviewed that plan
(`step-by-step-review.md`, 2026-10-13); its corrections are marked ⟲R2, and
Suneet decided D4 (30-day retention, need-to-see), D6 (bounded typing) and
**D7 (single user only: L8 becomes "The Learner Test", a labelled
self-review)**. Where this overview differs, `step-by-step.md` wins. Suneet, 2026-10-12: write
the overall outline first; Codex reviews it; Module 8 starts only after that.
Module 7 (My Hatch, L1-L9) is finished on `agent/hatch-m7-slice` before then.

Sources:
- the Codex kit: `module-8-detailed-plan.txt` (8 lessons, stems and keys),
  `implementation-contract.txt` §3-5, `acceptance-evals.txt`, `00-START-HERE.txt`
  (batches 2, 5, 6);
- a read-only survey of this repo on 2026-10-12. The claims marked ✓ below were
  re-checked in code.

---

## 1. What a child makes

A **Buddy Card**: a small, constrained study buddy for a classmate. It is a
real language model reached only through our server and shaped by the child's
card. It grows lesson by lesson. ⟲ The v0/v1/v2 labels below are milestones
only: real revisions are minted when the card's content changes
(`step-by-step.md` Part B).

| Lesson | Question | The card after it |
|---|---|---|
| L1 Hatch's Voice | How is a talking AI different from our picture model? | v0: learner role, subject, question-first job; one saved, labelled conversation |
| L2 Say What You Need | What makes a request useful for one learner? | v1: specific task and observable success criteria; two compared replies |
| L3 Give It Context | What information helps, and what stays private? | v2: vetted source notes (sentence ids) and boundaries; no personal data |
| L4 Check It | How can I check a claim I cannot answer myself? | Check Log: supported / contradicted / not in notes, tied to sentence ids |
| L5 Sounds Right? | How can convincing words hide an unsupported claim? | Warning-sign checklist and two checked claims |
| L6 Set the Rules | How do we make it help without taking over? | Rule card (prompt guidance) kept apart from app-enforced limits |
| L7 Break and Repair | Do the rules hold when requests change? | Rule-test log, one diagnosed practice repair, fresh tests |
| L8 The Classmate Test | Does it help another learner think? | Final card, a real (or labelled self-review) observation, family line. **Capstone: portfolio feature, see `BACKLOG.md`** |

Each lesson keeps the M7 shape:
- three painted slides;
- one unplugged step;
- LabConcepts teaching;
- three Studio boards: Try and observe (prepared), Find and repair (prepared)
  and My project (owned);
- a crew-check quiz of 3 and a big-check quiz of 5;
- a recap that reads only saved work.

## 2. The owned record (mirrors My Hatch)

A new append-only, per-lesson **buddy ledger**, built like `lib/hatch` and in
its own slot: fold, union-by-id merge, and nonce ids.

- **Facts:**
  - card versions (role, subject, job, criteria, source packet id and
    version, rules), each with a fingerprint;
  - conversations, each bound to one exact card version and template version;
  - checks (claim → verdict → sentence ids);
  - rule-test runs;
  - observations.
- **The same honesty rules as M7:**
  - a check or test belongs to one card version;
  - a new version makes old checks history;
  - repeated runs are repeats, not new tests;
  - a recording plays only for the exact request it was recorded for.
- **Persistence:** the slot needs its own merge rule on load. Today
  `...serverState` would overwrite it (survey: store.ts:1880-1912).

## 3. Runtime: a NEW server route, not Concy

What exists today (✓ checked):
- **Concy's persona is fixed at grades 9-12** (`api/_generation/aiAssist.ts:180`).
- Client-sent `context.extra` goes into the SYSTEM prompt (`aiAssist.ts:178`).
- Client-sent assistant turns are passed straight to the model
  (`messages.slice(-12)`, `aiAssist.ts:209`), so a client can forge history.
- **No app-level input/output moderation was found** in the surveyed `api/`
  and `client/src` paths. Provider-side behaviour was not established by this
  review (⟲ narrowed after Codex's review).
- Caps: 30 calls per student per hour, 50¢ lifetime per student, 600¢ per
  teacher per day (`api/_utils/limits.ts:30-36`). Hourly counts live in
  memory.
- The credits ledger (migration 021) charges only when the client sends a
  credit key (survey: `aiCharge.ts:35-41`).
- Cassettes (`client/src/lib/agent/cassette.ts`) are recorded replies with
  provenance, and fixtures are refused at ship time. They are client-side
  replay only, with no live path wired.

Proposed route: `POST /api/play/buddy/turn` (student token).
- **Prompt.** The server builds it from a fixed, age-appropriate template plus
  the card's **validated fields**. Free-text fields are length-capped and
  treated as untrusted content, never as instructions.
- **History.** The server keeps the conversation. The client sends only the
  new learner message.
- **Sources.** Notes are looked up by packet id and version on the server,
  never sent by the client.
- **Mode on every reply:** `live`, `recording` (a real recorded reply for this
  exact request) or `simulation` (labelled development data).
- **Logging per contract §3:** conversation id, card, template, source and
  model versions, mode, request id, latency, status and cost. No personal data;
  retention and teacher visibility to be decided.
- **Safety.** Input and output moderation plus an age-appropriate redirect for
  off-topic requests. Refusals, timeouts and rate limits are their own statuses,
  never a "failed answer".
- **Caps.** The existing per-student and per-teacher caps, plus a per-lesson
  turn cap. Whether a turn costs credits is a decision (§7).
- **Release.** Release Gate class C and AI: tests, an adversarial review,
  preview `verify-release`, and a child-safety and cost eval before any live
  child use.

**Before any live call, the build uses a fake provider**, labelled
`simulation` everywhere. The kit is explicit that a simulation can never clear
"a learner-built working study buddy".

## 4. Content preflight (before boards)

- Three teacher-reviewed **source packets**, short and on grade-level topics.
  Each has stable sentence ids and traceable references. Claude drafts and
  fact-checks; a person reviews. No uploads and no browsing.
- **Prepared conversations** for the Try and Find boards are real recorded
  model output, labelled as recordings. They include the planted faults the
  plan needs:
  - an answer-dump;
  - a self-contradicting request;
  - conflicting notes;
  - a wrong evidence pointer;
  - an invented citation id;
  - "wait" against "continue";
  - a missing waiting rule.
- Quiz options and misconception feedback for the 64 items, scanned like M7's.

## 5. Proposed batches (from the kit, adjusted)

| Batch | What | Needs before it starts |
|---|---|---|
| 8.0 | Buddy ledger + fake provider + route skeleton with template, moderation hooks and logging; unit tests; no live calls | Codex review of this outline; Suneet: provider and model |
| 8.1 | L1 slice end to end on `simulation`, browser-verified | 8.0 green |
| 8.2 | Live certification of the route on staging | Suneet: spend authorisation, moderation provider, retention policy |
| 8.3 | L2-L4 (packets, Check Log) | packets reviewed |
| 8.4 | L5-L7 (warning signs, rules, stress tests) | prepared recordings captured |
| 8.5 | L8 capstone in lesson (portfolio entry waits for the platform feature) | as M7 L9 |

## 6. What carries from Module 7

- The checking habits: report = one version + one tray + one run; repeats are
  not new evidence; claim only what was tested.
- The story: the Eye (classifier) and the Voice (language model) are
  **different machines**. M7 L7 already says a chatbot can be wrong, unsure or
  decline.
- No model data is reused. My Hatch stays a picture sorter.

## 7. Decisions needed (Codex = curriculum and risk; Suneet = product and spend)

1. **Provider and model** for the buddy route. OpenAI `gpt-4o-mini` is wired
   today; an Anthropic key is present but unused.
2. **Live in class, or recordings only, for the first release?** (For G6-8,
   Suneet said "live calls REQUIRED for experience" on 2026-09-24. Does that
   apply to G3-5?)
3. **Moderation:** which service, and what a refusal looks like to a child.
4. **Retention and teacher visibility** of children's typed questions.
5. **Credits:** are buddy turns lesson AI (free, we pay) or media (credits)?
   The 2026-10 spend model says lesson AI is free.
6. **Free text.** Children must type questions, and that is the main privacy
   and safety surface. Allow typing with moderation, or pick from prompts in
   L1-L2?
7. **Same-device peer mode (L8)** hides builder controls; is that enough, or
   does the classmate need a separate play token?

## 8. Risks

- Live replies vary, so lessons must teach from **recorded** cases and treat
  live replies as evidence, never as guaranteed demonstrations (kit rule).
- Prompt injection through card fields or source text. Mitigated by the
  server template and validated fields; needs an adversarial test set.
- Cost runaway in a full class. Per-lesson turn caps, plus caps that hold
  across serverless instances (the hourly counts are in-memory today).
- Children over-trusting a fluent voice. L4-L5 exist for this, but the
  boards must never reward a pass that wasn't checked.
