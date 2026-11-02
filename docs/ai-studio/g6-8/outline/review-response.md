# Response to the Codex outline review (2026-10-09)

This answers `review-and-revision-brief.txt` one finding at a time. Each finding below gives:
- **Change:** what changed, and where;
- **Open:** what remains unresolved;
- **Basis:** for runtime facts, the probe.

Line references point to the v2 documents. Nothing has been built or browser-played; the only runtime evidence is the probe (`runtime-probes-2026-10-09.md`).

## Subject truth and evaluation

### 01 · A code check was presented as preventing answer leakage
**Change:**
- Exact constraints and semantic goals are now taught as different things:
  - M7 L3 step 6 ("Exact or judgment?");
  - M7 L9 step 6 ("What a code check can promise").
- The leak check is a **literal, case-insensitive containment check that holds questions for review**. It is taught with three counterexamples:
  - a literal leak (caught);
  - a paraphrase (missed);
  - a harmless use of the word (false alarm).

**Quizzes and parent lines:**
- M7 L3 final Q5 now says what code *can* do: "Hold hints containing the exact word".
- M7 L9 final Q4 now asks what an exact name check guarantees.
- M7 L10 final Q5 now asks for a literal check plus a person.
- Parent lines say "can't catch every hint".

**Open:** none.

### 02 · The retry simulation was underspecified, with wrong numbers
**Change:** M7 L7 now has a precise model.
- **The chain:** 3 independent stages at p = 0.9.
- **Detection:** the stage-3 validator detects stage-3 failures only.
- **Policy B:** retry stage 3 once.
- **Expected values:** 0.729 vs **0.8019**; calls 3 vs **3.1** per trial.
- **Pairing:** both policies read one **pre-generated outcome table** `[trial][stage][attempt]` from `random.Random(7)`. The lesson explains why the same seed alone drifts when retries draw extra numbers (the Python docs reference).
- Sampled counts are shown separately from the expected values, labelled SIM.
- **The gate:** the learner's counts equal the reference on the same table. It is not "higher".
- The 729 → 891 example has been removed.

**Open:** none.

### 03 · Three-run ranges were used as an answer key
**Change:**
- The M8 L6 decision gate is removed. The learner submits keep / reject / **not decided**, with a reason citing per-case outcomes, regressions, severity and uncertainty. It is teacher-reviewed against a rubric.
- Totals are labelled "observed in these 3 runs".
- **Quizzes:**
  - M8 L6 final Q1 key: "Higher here, but not shown better".
  - New Q4 on severity.
  - M8 L9 mid Q1 key: "the best run hides the variation seen".
- **Parent line:** "compared repeated results".

**Open:** none.

### 04 · The fresh set became tuning data after the fix
**Change:** M8 L10.
- The first fresh run is the **independent result tied to the launch version**.
- Post-fix reruns are labelled **"regression after tuning"**.
- The launch note must say "No independent evaluation of the fixed version was done".
- No extra assessment cycle was added.
- **Quizzes:** module review Q3; mid Q1.

**Open:** none.

### 05 · Human marks were treated as the reference
**Change:** M8 L5.
- A 3-criterion rubric with cited sentences, and "uncertain" allowed.
- The teacher marks the same set independently.
- Disagreements are settled against the source → **reviewed reference v1**, versioned.
- Before review, the table is called "agreement with your marks (not yet reviewed)"; after, "agreement with reviewed reference v1".
- **Quizzes:** mid Q2 key "Check both against the source"; final Q1 and Q2 rewritten.

**Open:** a teacher view for the marks (D11).

### 06 · "Not covered" required a sentence
**Change:** a separate evidence route, with its own completion rule. The learner picks the missing words in the claim **and** ticks "I read every sentence (vN)"; no sentence is required.
- Worked examples for all three routes: spec §3 and beat 6③.
- Feedback strings for each route.
- State tables updated.
- **Excerpt:** card 3 of v0.1 is deliberately outside the excerpt, so the route is exercisable without forcing anything.

**Open:** none.

## Product purpose, agency and recordings

### 07 · The feature hadn't beaten a non-AI baseline
**Change:** M8 L1 now compares a **reviewed static explanation** (hand-written by the learner in the unplugged step and checked against the excerpt) with AI explanations, across three cases:
- a fixed question that already has a reviewed explanation (static can win);
- a brand-new weekly question (none exists; AI saves writing time);
- "say it more simply" (adaptation).

**The common starter feature** is "reviewed first; AI where none exists; labelled; with the source line".
- The learner's **explain policy** is a real setting in their game.
- The full-module choice is revisited after the slice.
- The killing of two feature ideas is now explicitly advisory.

**Open:** revisit the feature choice after the slice (your direction).

### 08 · Free-form work conflicted with the exact-recording contract
**Change:** every AI activity now has an agency row:
- what the learner controls;
- which recording matches;
- what needs LIVE;
- what it shows;
- what happens if it can't run.

**Rules:**
- REC tests code handling and prepared cases.
- **Learner-authored** prompts, settings, break attempts and comparisons need LIVE, or are saved as **"planned, pending live AI"**.

**Where it applies:**
- M7 L9's own break attempts are no longer promised recordings. The prepared attempts run on REC; their own run live, or are listed "not run".
- M7 L3 offers a **prepared rule ladder** labelled "not your prompt".
- M8 L6 offers a **prepared version pair**.
- The pre-call check applies only in REC and never gates live work.
- Ready-made parts are recorded as provenance.

**Open:** D1 (live AI) for the own-experiment level.

### 09 · Recorded-only completion fell short of the shipping outcomes
**Change:** three completion levels (overview):
1. prepared practice;
2. own experiment;
3. curriculum outcome evidence.

Recorded-only work is never counted as 2 or 3. Live authoring and real-user milestones are on the delivery plan (`implementation-sequence.md`, phases 5 and 7).

**Open:** D1, D15.

### 10 · No-failure paths were trapped
**Change:**
- **The rule:** debug uses the learner's own defect if one exists, otherwise a **labelled planted practice fault** in a practice copy, with the learner's product untouched.
- **Recaps** say "practice repair" vs "fixed my …".
- **Valid paths:** "no issue observed", all held, identical replies and all-supported are all valid.
- **Lessons changed:** M8 L4 (too-strict test), M7 L10 and M8 L10.

**Open:** none.

### 11 · Partial evaluation lacked a coverage record
**Change:**
- Results show **planned · ran · unavailable (reason) · passed of ran**, per case.
- Unavailable cases stay in the table and are neither passed nor failed.
- **Minimum evidence** for M8 L4's outcome is defined: own tests run LIVE.
- **Quiz:** M8 L4 final Q4.
- The report card shows coverage.

**Open:** none.

## Implementation and state contracts

### 12 · The cache key omitted editable content
**Change:** M8 L7 uses a **request fingerprint**:
- question text, options, correct answer and chosen option;
- excerpt id and version;
- prompt and voice version;
- **mode namespace** (LIVE / REC / SIM);
- model plus settings.

**Tests:**
- a text edit with the same id → miss;
- a voice change → miss;
- REC and LIVE kept separate.

**The debug step:** an id-only key serving a stale reply.

**Quizzes:** final Q1 and Q4.

**Open:** none.

### 13 · Late responses could hit the wrong screen
**Change:** M8 L8 gains a late-reply policy:
- **Request ids.**
- **On timeout:** the fallback plus "still coming".
- **A late reply is used only if:**
  - its id is current;
  - the panel isn't hidden;
  - the question and answer are unchanged.

  It is then checked, and **offered** ("show it?"), never replacing the source line on screen.
- **Otherwise it is ignored.**
- **Repeat taps** don't send a second request.
- **The helper:** `withTimeout` returns `{timedOut}` or `{value}`, and the caller keeps the original promise (`Promise.race` settles once).
- **Probes:** timeout→late, timeout→next question, Hide→late, changed answer→late, double tap.
- **Also:** M8 L3 makes Hide final for its request id.

**Open:** D5, which must implement it; proved in the M8 L2 slice.

### 14 · Teacher judgment had no workflow
**Change:**
- Items are **submitted**, then **reviewed** against the lesson's mini-rubric in the teacher's room view.
- The view shows: guidance (`teacherNotesHidden`), rubrics, unresolved judgments, own-experiment status, attempts and first-try.
- The student canvas stays clean.
- Shared-screen review is allowed for the M7 L1 slice if specified and tested (spec §8).

**Open:** D11 (build).

### 15 · Runtime-dependent teaching wasn't proved
**Change:** probes ran on Pyodide 0.26.4 with the real shim (fake bridge). Results:
- **Missing `await`:** 0 requests, plus a coroutine printout, plus a `RuntimeWarning … never awaited` (P2).
- **`ask()` on an error step:** TypeError (P3).
- **`step()`:** returns `type == "error"` (P4).
- **Tool args:** the shim preserves the type the bridge supplies: a string stays a string, a number stays a number (P5a/P5b, rerun 2026-10-10). This doesn't show what real models send.
- **`run_tool` on a text step:** TypeError (P6).
- **Unknown tool:** KeyError (P7).
- **`tool_result=`:** does not exist (P8).
- **JS:** a missing `await` still *starts* the request (J1).

**Teaching corrected to match:**
- the M7 L1 debug clue;
- errors as a Step type (M7 L5, L6);
- M7 L6 step 6 **blocked** until the follow-up API exists;
- the M8 L2 debug says "the request was sent; the promise was displayed".

**Open:** the real worker bridge, the request count and console stderr display (D14) are not probed; verify before freezing the M7 L1 debug copy.

## Classroom, assessment and story

### 16 · Answer lengths were balanced, but giveaways remained
**Change:** all 154 questions reread for plausible misconceptions, one defensible key and accurate feedback. Changed:
- **Joke distractors removed:** "Only on Tuesdays", "The AI disliked the notes", "The AI was tired", "The AI will get upset", "Prompts can't contain numbers", "Python needs a comment there", "Kindness can't be written down", "Your recipe database password", "Force a re-ask forever".
- **Ambiguities fixed:**
  - M7 L8's door question now states that the action is needed (a delivery locker), and its feedback notes that not offering the tool is safer when the action isn't needed;
  - M7 L3 mid Q3 now states the rule was printed;
  - M7 L5 final Q1 no longer attributes the change to the notes from one run.
- **Keys or feedback changed** for findings 01, 03, 05, 11, 12 and 13.
- **Wording:** M7 L1 final Q3 now uses a plausibly true claim that the excerpt doesn't cover.
- **Lint:** the 35% length check passes on both files and is treated as a warning only.

The per-lesson list is in `modules-7-8-pressure-test.md` §4.

**Open:** a second human review of the quizzes is still advisable.

### 17 · Story art sat mostly at the bookends
**Change:**
- Every lesson now has a **story-turn beat inside a teaching step** (discovery, consequence or new request), mapped in assets §2: 15 new and 5 reused scenes.
- Teaching sits on the next beat.
- No image quota is imposed on diagrams.
- **A 3-image sample** (M7 L1: O, M, R) is approved before any batch.

**Open:** art direction approval; generation needs your approval.

### 18 · Parent and story claims contradicted valid outcomes
**Change:**
- Parent lines and recap accomplishment text are **composed from saved evidence**, with bracketed variants per lesson: identical replies, no failure, practice repair, REC-only, pending live, pending adoption.
- Capability statements stay static.

**Open:** none.

### 19 · 45-minute totals don't prove feasible pacing
**Change:**
- Every step marks **provided** vs **writes**.
- The busiest steps were reduced:
  - the M7 L7 relay is now dice-only, 4 minutes;
  - the M8 L4 learner writes 3 tests (7 are provided);
  - M8 L5 marks 5 items and settles at most 2 disagreements in class;
  - M7 L2 uses a starter file with blanks;
  - M7 L9 has a ready-made fallback after 12 minutes.
- Hands-on time is no longer a target.
- **A teacher rehearsal of M7 L1** comes before any child pilot (the implementation sequence).

**Open:** real timing (pilots: your decision).

### 20 · A first observed use is not a week of adoption
**Change:** M7 L10 separates three kinds of user:
- **product user:** a teacher used the agent to make a quiz;
- **quiz player:** a family member played a quiz it made;
- **classroom substitute:** a teacher tried it in class while observed.

**Other changes:**
- The L9 take-home is now quiz-player feedback.
- The adoption invitation goes to a teacher, using a teacher-run mode (D15).
- If a week hasn't happened, the outcome is **pending** with an owner-set follow-up; completion is never claimed.

**Open:** cadence (your decision); D15.

## Your nine recommended decisions: status

| # | Decision | Status |
|---|---|---|
| 1 | M8 in JavaScript | Adopted |
| 2 | One common feature, with the baseline | Adopted (M8 L1) |
| 3 | Recordings for development and practice; live separately | Adopted |
| 4 | Don't invent cadence | Left open |
| 5 | Hands-on percentage provisional | Adopted |
| 6 | One excerpt first | v0.1 drafted for subject review |
| 7 | Art sample first | 3 images specified |
| 8 | Pilots after a usable slice | Teacher rehearsal is planned first |
| 9 | Capstone quiz exception | **Pending**; standard structure by default, variant described |
