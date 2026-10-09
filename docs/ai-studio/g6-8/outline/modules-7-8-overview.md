# Grades 6–8 · Modules 7 and 8 · Teaching outline: overview (v2)

This is v2 (2026-10-09), revised after the Codex review. It is a design: not built, not browser-tested, not illustrated and not classroom-tested.

**The document set:**

| File | What it holds |
|---|---|
| `module-7-lesson-outlines.md`, `module-8-lesson-outlines.md` | Every lesson: steps, beats, both quizzes, unplugged and debug activities, the agency contract, story turns and composed recaps |
| `m7-l1-authoring-spec.md` | The first lesson, fully authored |
| `modules-7-8-assets-and-dependencies.md` | Art, diagrams, states, recordings and dependencies |
| `modules-7-8-pressure-test.md` | The review passes and the decisions still open |
| `review-response.md` | A response to each of the 20 Codex findings |
| `implementation-sequence.md` | The build order |
| `authoring-guide-updates.md` | Proposed changes to the shared authoring guide |
| `runtime-probes-2026-10-09.md` | What the browser Python runtime actually does |

**Labels used in this document:**
- **[Curriculum]**: required by the curriculum PDF.
- **[Keep]**: retained from earlier designs.
- **[New]**: a proposed improvement.
- **[Open]**: an unresolved dependency or decision.

## Sources used

- **Curriculum.** The Grades 6–8 curriculum PDF (`~/Downloads/d154f6d4…Senior_Champs.pdf`), pp.1–8. It gave the module names, class numbers, outcomes, topic bullets, the M1–M6 prerequisites and the rule that AI is restricted in modules 3–6.
- **Earlier designs:**
  - Quiz Master v2.1 (signed off 2026-10-08);
  - update plan v2;
  - the played audit;
  - the teardown;
  - the Phase 1 live-AI design and its PR branches.
- **Today's code:**
  - the current 20 lesson JSON files;
  - `times-table-machine.json` and `onboarding.ts`, the precedent for code lessons built from beats;
  - `cassette.ts`, `pythonShim.ts` and `recordings/`;
  - `ConceptBeats.tsx`, which shuffles quiz options;
  - `AgentDiagrams.tsx`.
- **Authoring kit:**
  - the skill;
  - the higher-grade transfer guide;
  - the Grade 1–2 authoring guide, including the framing rule;
  - the bug-bash lenses.
- **Reviews:**
  - the trial plus both reviews;
  - the slice proposal plus its review;
  - **the Codex outline review and revision brief (2026-10-09)**.
- **Runtime probes.** Pyodide 0.26.4 plus the real shim, recorded in `runtime-probes-2026-10-09.md`.

**Not in any source:**
- class duration (45 minutes is your planning default);
- class cadence (an owner decision; not invented here).

## Curriculum facts (verified)

- **M7 · Build an AI Agent** (classes 66–75).
  - Ships: "an agent that automates a real task and saves somebody real time each week".
  - Topics: calling a model from code (prompts inside a program), structure, tools, chaining, guardrails.
  - Ship day: "A real person adopts it and reports back after a week."
- **M8 · AI Inside Your Product** (classes 76–85).
  - Ships: "their own app with a working AI feature, and a test that proves it behaves".
  - Topics: choosing the feature (helps vs decoration), designing the interaction, evaluating, cost and speed, when it fails.
  - Ship day: "The feature, plus the evaluation results."

## The learning journey

**Before M7**, learners have done the following, with AI restricted throughout M3–M6:
- Python properly (M3);
- deployed JS websites (M4);
- APIs and async in JS (M5);
- storage (M6);
- judging AI-generated code (M2).

**Gap:** Python `await` is not taught before M7 (M7 L1 teaches it).

**After M7**, learners can independently:
- request and use AI replies from Python;
- build prompts from settings and compare them one change at a time;
- request structured data, then parse and validate it;
- offer tools, and run only valid, safe requests;
- chain steps with checks, reasoning about compounding and the cost of retries;
- enforce exact constraints in code;
- tell exact checks apart from goals that need judgment;
- check claims against a bounded source:
  - **supported** or **contradicted**: cite the sentence;
  - **not covered**: name the missing information.

**M8 builds on that.** The same Quiz Master moves into their web game.
- The AI feature is justified against a **non-AI baseline**: reviewed explanations.
- It is then:
  - designed for players;
  - evaluated with per-case evidence;
  - costed, with a fingerprint-keyed cache;
  - made safe against failures and late replies;
  - reported honestly.

**After M8**, learners can independently:
- decide where AI beats a simpler option;
- design states and user control;
- test varying output, with coverage records;
- mark against a reviewed reference;
- compare versions per case;
- cost and cache correctly;
- handle down, slow, odd and late replies;
- report bounded claims.

**What the capstones can show.**
- **M7:** the agent works on their settings and chapter (LIVE), and a real **product user** (a teacher making a quiz) used it.
  - If the week of use hasn't happened yet, that outcome stays **pending** and a follow-up is scheduled by the owner.
- **M8:** the feature works and is evaluated, including **one independent fresh-set result** tied to the launch version.

**What they cannot show:**
- reliability beyond the samples tested;
- measured time saved (it is self-reported);
- future cost;
- an independent evaluation of a version fixed after the fresh test;
- anything live, when the run used recordings.

## Three completion levels (new)

1. **Prepared practice complete.** Recorded, constructed and simulated paths are done. This needs no live AI.
2. **Own experiment complete.** The learner's live prompts, settings, break attempts, comparisons and own-question tests are done.
3. **Curriculum outcome evidence.**
   - Live authoring of their agent and feature.
   - M7: a real adoption, possibly as a scheduled follow-up.
   - M8: the evaluation, including the independent fresh result.

**Recorded-only completion is never reported as level 2 or 3.**

## Design decisions (v2)

1. **[Keep] Quiz Master, the progression and the kept ids.** No mascot; hidden teacher notes; step-dot skipping allowed.
2. **[New → Required] The structure of a standard lesson:**
   - illustrated onboarding;
   - LabConcepts teaching, at most 5 meaningful beats per step;
   - "Let's try" into Studio;
   - a "Review the example" link that keeps the learner's work;
   - unplugged and debug activities;
   - native 3- and 5-question quizzes;
   - an evidence-composed illustrated recap;
   - **a story turn inside the lesson**, not only at the ends.
3. **Capstones:** the standard structure by default. The quiz exception is **pending your decision**; unplugged and debug activities stay either way.
4. **AI modes and the agency contract.** Every reply is labelled LIVE / REC / SIM / DET / CON.
   - Recordings test code handling and prepared cases.
   - Recordings **never** stand in for the learner's own prompt, setting, attempt or comparison; those need LIVE, or are saved as "pending live".
   - No silent switching between modes.
5. **Evidence honesty:**
   - **Exact checks vs semantic goals:** a leak check catches literal text only.
   - **The retry simulation is paired** through a pre-generated outcome table.
   - **Ranges are observations, not guarantees.**
   - **Rubric plus reviewed reference** for marking.
   - **"Not covered" has its own route.**
   - **Fresh result vs regression:** after a fix, a rerun on the fresh set is labelled a regression check.
   - **Coverage records:** planned / run / unavailable.
6. **Every valid path works:**
   - identical replies, all-correct runs and "no issue observed" are allowed;
   - debug activities use the learner's own defect or a **labelled planted practice fault**, and recaps say which.
7. **M8 is JavaScript** (your direction). The web AI bridge is proved early. The feature is "reviewed explanation first, AI where none exists", and the learner's explain policy is a real setting.
8. **Teacher workflow.**
   - **Where:** guidance, rubrics and "submitted → reviewed" items live in the teacher's room view (needs building). Shared-screen review is allowed for the first slice, if it is specified and tested.
   - **Status:** software marks text as submitted, never as good.

## Overview table (v2)

⟳ = a deliberate revisit.

| # (class) · title · id | Story problem · role | Central goal | Prereqs | New | Makes / investigates | Evidence | Story turn (in-lesson) | Next |
|---|---|---|---|---|---|---|---|---|
| M7 L1 (66) · Ask It, Then Check It · `agent-l1-full-command` | Thursday-night quiz writing · builder + checker | Request, see what repeats show, judge claims | M3 Python; M2 judging AI | Model call; Python `await`; 3 evidence routes | First request; 3 replies; Check Log entry | Awaited run; prediction plus result; verdict with evidence | Mrs. Iyer: "is it true?" | Needs → L2 |
| M7 L2 (67) · Who Is It For? · `agent-l2-structure` | Mrs. Iyer's real needs · interviewer | Needs → validated settings | L1; M3 files, exceptions | Needs-finding; settings as data | Settings file; validator; 2 "won't do" picks | Valid file; reviewed reasons | The clock: "never more than 8" | Prompt from settings → L3 |
| M7 L3 (68) · Your Prompt Is the Recipe · `agent-l3-prompt-is-code` | Too easy; answer leaked · prompt engineer | Prompt from settings; one-change comparison; exact vs judgment | L2 | Prompt construction; controlled comparison | Prompt versions; length check | Own (LIVE) or prepared comparison with descriptions | A student answers too fast | Data → L4 |
| M7 L4 (69) · Make It Game-Ready · `agent-l4-give-it-hands` | Game shows prose · data engineer | Parse, rescue, validate | L3; M5 JSON | Structured output; validation | Parser; validator | Check run on captured shapes | Riya taps four wrong buttons | Truth → L5 |
| M7 L5 (70) · Give It Your Textbook · `agent-l5-wrong-tool` | Not from our book · tool builder | Offer and run tools; before/after per question | L1 ⟳; L4 | Tools; Step types incl. error | Notes tool; paired entries | Code runs a recorded request; linked entries | "Use this." (the textbook) | Ask-back → L6 |
| M7 L6 (71) · When It Doesn't Follow the Plan · `agent-l6-chaining` | Asked back, then crashed · loop builder | Branch, refuse, feed back, trace | L5 | Agent loop (feed-back API pending) | Branching; refusal; trace repair | All shapes handled; ch. 12 refused | Chapter 12 vs a shelf of 6 | Five → L7 |
| M7 L7 (72) · Five Questions, One Quiz · `agent-l7-guardrails` | A whole quiz · pipeline builder | Chain; paired retry simulation with cost | L4 ⟳; L6 | Chaining; compounding; pairing | 5-card chain; SIM counts | Counts match the reference on a shared table; expected vs sampled | Riya and Aarav at tiffin | Posting → L8 |
| M7 L8 (73) · Rules It Can't Break · `agent-l8-real-task` | 2 a.m. post · safety designer | Exact guardrails in code | L2 ⟳; L6 | Safe set; approval; limits | Safe set; refusal | `tool_not_run`; reviewed reasons | "Approve this post?" | Assemble → L9 |
| M7 L9 (74) · Build Quiz Master · `agent-l9-build` | Friday is tomorrow · integrator + red-teamer | Assemble; break tests with coverage; bounded leak check | L2–L8 | Integration; literal-check limits | Agent; break table; leak check | Planned/run/unavailable; per-case table; transfer quiz | The teacher tries to break it | Adoption → L10 |
| M7 L10 (75) · Hand It Over · `agent-l10-handover` · capstone | Did it help? · maintainer | User evidence by type; own fix or practice; honest handover | L9 | (consolidation) | Report; observation; note | User types kept distinct; adoption complete **or pending** | (observation scene) | Game → M8 L1 |
| M8 L1 (76) · Job or Decoration? · `m8-l1-where-ai-helps` | People want a game · product advisor | AI vs a reviewed non-AI baseline; set policy | M7; M4 JS | Feature criteria; baseline comparison | Reviewed explanation (paper); policy; game page | Per-case verdicts; policy in the game | Riya's new question, no explanation | Wire it → L2 |
| M8 L2 (77) · Put the AI in the Game · `m8-l2-interaction` | Just ❌ · feature builder | JS call via bridge; voice; exact vs judgment | L1; M5 async ⟳ | Bridge; feature prompt | Panel; voice; checks | Probe; marks | "Say it like a friend" | Waiting → L3 |
| M8 L3 (78) · Waiting and Wrong · `m8-l3-rough-then-good` | Frozen screen · interaction designer | States; Hide/Report; request id | L2 | States; user control | States; controls | Probes incl. Hide → late | Aarav taps Hide | Prove it → L4 |
| M8 L4 (79) · Prove It: Write Tests · `m8-l4-cannot-assert-equals` | "Prove it" · tester | Tests for varying output with coverage | M3 testing ⟳ | Must/must-not; coverage; test versions | `tests.json`; results | Coverage table; causes; versioned fix | "AI wrong, or your test?" | Markers → L5 |
| M8 L5 (80) · How Do You Mark It? · `m8-l5-run-the-suite` | Markers disagree · examiner | Rubric marks; reviewed reference; agreement | L4 | Reference review; marker blind spots | Rubric marks; reference v1; table | Agreement with reviewed reference | Two stamps, one sheet | Variation → L6 |
| M8 L6 (81) · Run It Again · `m8-l6-beat-the-noise` | 7 then 8 · experimenter | Observed variation; per-case version comparison | L4–L5; M7 L1 ⟳ | Regressions; severity; uncertainty | Grids; comparison; decision | Per-case table; reviewed reasoning | "Is the new one better?" | Cost → L7 |
| M8 L7 (82) · What It Costs · `m8-l7-cost-and-speed` | The principal asks · planner | Cost model; fingerprint cache | M5 ⟳; L6 | Request fingerprint | Model; cache | Fingerprint tests pass | Canteen counter | Failure → L8 |
| M8 L8 (83) · When the AI Is Wrong or Down · `m8-l8-wrong-answer` | Down on Friday · reliability engineer | Fallbacks; timeouts; late-reply policy; bounded checks | L3 ⟳; M5 ⟳ | Request ids; late policy | Fallback paths | Probes for all late cases | Bell, spinner still turning | Trust → L9 |
| M8 L9 (84) · The Report Card · `m8-l9-publish-numbers` | "Can we trust it?" · reporter | Report with coverage, mode, observed ranges | L4–L8 | Honest reporting | Report card; claims | Every field traced; transfer quiz | The teacher picks up the card | Launch → L10 |
| M8 L10 (85) · Launch Day · `m8-l10-ship-day` · capstone | Launch · launcher | Independent fresh result; fix as regression; honest note | L9 | (consolidation) | Fresh result; note | Independent vs regression kept apart | Players at the screen | Portfolio [Open]; Module 9 |

## Directions you gave, and their status

| Topic | Your direction | Status |
|---|---|---|
| M8 runtime | JavaScript | Planned; the bridge is proved early |
| Feature | One common feature for the first slice, justified against a baseline | Done in M8 L1 |
| Recordings | For development and prepared practice; live is a separate requirement | Done; completion levels |
| Hands-on | 55–65% is provisional | Not a target; provided and written work are now marked separately |
| Excerpts | One first, for subject review | Science v0.1 drafted in the M7 L1 spec |
| Art | A small sample first | 3 images for M7 L1; story-turn plan in the assets doc |
| Cadence, pilots, capstone quiz exception | Owner decisions | **Still open** |
