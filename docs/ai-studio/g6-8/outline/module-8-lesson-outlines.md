# Module 8 · AI Inside Your Product · lesson outlines (v2)

v2, 2026-10-09, revised after the Codex review (`review-response.md`). Design only; not built, browser-tested or classroom-tested. The conventions, agency contract, completion levels, debug rule, evidence-composed recaps, teacher review and story turns are the same as in `module-7-lesson-outlines.md`.

## Module 8 specifics

**Runtime (your direction: JavaScript).**
- The game is the learner's JS web page (Module 4), in the codeLab web runtime. Precedent: `planner-blocks.json`, `runtime: "web"`.
- The feature calls `await ai.explain(…)` through a **web AI bridge that does not exist yet**. It must be proved first, in the M8 L2 technical slice (`implementation-sequence.md`).
- Probe J1: in JS a missing `await` still **starts** the request; the page shows the promise, not its result.

**The feature, justified against a non-AI baseline (M8 L1).**
- For a fixed question with a known wrong option, a **reviewed static explanation** written once already explains the mistake. It is consistent and costs nothing per use.
- AI adds value where no reviewed explanation exists:
  - questions the setter writes new each week;
  - follow-up requests ("say it more simply").
- So the **common starter feature** is **"Why was I wrong?": a reviewed explanation if one exists, otherwise an AI explanation, labelled, with the source line**.
- The learner's **explain policy** (reviewed-first / AI-only / both side by side) is a real setting in their game, and it changes what players see.
- The full-module feature choice will be revisited after the first slice.

**Recordings:**
- REC exercises use **prepared "new this week" questions**: three ready-made questions deliberately without reviewed explanations, with AI explanations captured for their wrong options.
- The learner's **own** questions need LIVE. In REC mode their own-question cases are listed as **planned, pending live AI**.

**Results store [New].** Each evaluation run is saved with:
- test ids and test version;
- product version (prompt, voice and code hash);
- mode;
- run number and time;
- **planned / run / unavailable** counts, with reasons.

**Late and stale replies.** Every AI request has a **request id**. Rules are introduced in L3 (Hide) and L8 (timeouts).

---

## M8 L1 (class 76) · Job or Decoration? · `m8-l1-where-ai-helps`

### A. Learning promise
**Central question:** "Where does AI genuinely help people playing my quiz, and where would a simpler, non-AI answer do better?"

**Outcomes:**
1. Apply the criteria to candidate features: someone needs this work; it costs time or fails without help; AI beats a fixed or reviewed alternative.
2. Compare a reviewed static explanation with an AI explanation across three concrete cases, and set their game's explain policy with reasons.
3. Load their M7 quiz into the JS game page.

**Misconceptions:**
- "More AI is better."
- "A chat box is an AI feature."
- "AI explanations always beat written ones."

**Evidence:**
- criteria applied;
- one hand-written reviewed explanation (unplugged);
- a per-case comparison plus the policy, with reasons (submitted, then reviewed);
- the page renders their questions (probe).

### B. Story
- **Opening:** people played the quiz at home and want a real game.
- **Turn (step 6):** Riya writes a brand-new question at night, and nobody has written an explanation for it (new image M).
- **Ending:** their quiz as a game, with a reasoned explain policy.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S5 reviewed explanation | Writing it by hand | none (DET) | none | The baseline exists and what it costs to write | n/a |
| S6 compare | Verdict per case plus the policy | Captured AI explanations for 2 prepared cases; "say it more simply" captured | AI explanations of *their* questions | How prepared AI explanations compare with reviewed ones on these cases | Own-question case pending live |
| S7 game page | Their page code | none | none | Their questions render | Ready-made quiz, labelled, if their M7 quiz is missing |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Make it a game | 3 | LC | ① Opener (O1): dinner table, printed quiz ② Mission | Next | none |
| 2 | Who played? | 4 | S | none | Reports the M7 take-home as **quiz-player feedback** (who, and what they did after a wrong answer). Nobody played is a valid answer, recorded honestly | Report |
| 3 | Job or decoration | 6 | LC→S | ① **Three questions for any AI feature** (criteria) ② Example and counterexample (explaining mistakes vs a chat box nobody asked for) ③ Let's try | Ticks criteria for 5 feature cards. There is no "right sort"; the ticks are the reasoning. **Pass:** all ticked | Criteria |
| 4 | Feature check (3Q) | 3 | Q | | | First-try |
| 5 | Write it yourself | 5 | U | ① Instructions plus materials ② Example ③ Debrief | **Writes**, on paper, a ≤30-word explanation for one wrong option of a quiz question; the teacher checks it against the excerpt. **Debrief:** reviewed, consistent, free each time it's shown, but someone must write one per option, every week. **Limit:** one example | Typed copy (submitted) |
| 6 | Reviewed or AI? | 7 | LC→S | ① **Story turn**: Riya's new question, no explanation yet ② **What each does well** ③ Let's try | Three cases side by side: (a) a ready-made question with a reviewed explanation, against an AI one (REC); (b) a brand-new question with no reviewed one (REC prepared; own question LIVE); (c) "say it more simply" (REC). Verdict per case, then **set the explain policy** for their game, with a reason (submitted). A policy that keeps AI only as a fallback is valid | Policy plus reasons |
| 7 | Your game page | 6 | LC→S | ① **Data in, page out** ② Let's try | Loads their M7 quiz (or the ready-made one, labelled); renders it; shows the question count from the data. **Pass (probe)** | Page version |
| 8 | Showing "undefined" | 5 | S (debug) | none | Own bug if their M7 keys mismatch the page; otherwise a **practice copy** reading `q` instead of `question`. Investigate with `console.log`; repair; probe. | Own fix or practice repair |
| 9 | Feature quiz (5Q) | 4 | Q | | | First-try |
| 10 | What we learned | 2 | LC | ① Payoff (R): the cousin playing on a tablet ② Evidence cards plus parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Which is work someone already does today? | Music picked by an AI | Explaining a wrong answer | A chat box in the corner | B | Teachers explain mistakes today; the others add nothing anyone was doing. |
| 2 | A feature uses AI, but a fixed rule would work just as well. Keep the AI? | Probably not; use the rule | Yes, AI is more modern | Yes, users like AI | A | A rule is cheaper, faster and predictable when it does the job. |
| 3 | A library app wants AI. Which idea best passes all three questions? | An AI that reads book titles aloud | An AI mascot that cheers you on | Suggesting books from your history | C | Librarians do this today, and a fixed list does it poorly. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | For a fixed 10-question quiz, how could wrong answers be explained without any AI? | Reviewed explanations written once per option | Players searching online by themselves | A longer list of the correct answers | A | A reviewed explanation per wrong option is the simple, reliable baseline. |
| 2 | Riya writes new questions every week. Why might AI explanations help her? | Nobody has written explanations for them yet | AI explanations are always more accurate | Written explanations cost more to show | A | AI saves writing time for new questions; it still needs checking. |
| 3 | The page shows "undefined" for every question. First thing to check? | The AI's last reply | The browser's version | The data's key names | C | Print the data; mismatched keys show `undefined`. |
| 4 | Nobody played your quiz at home. What's honest on the report? | Say two people played it | Say nobody played it yet | Leave the question blank | B | Report what happened. |
| 5 | A fitness app adds an AI chat that only repeats the menu. What is it? | A core feature | Decoration | A guardrail | B | It does no work anyone needed doing. |

### F. Ending
**Parent line (composed):** "I compared a written explanation with an AI one, chose when my game uses each ([policy]), and turned my quiz into a web page."

**Teacher notes (hidden):** S5: check their explanation against the excerpt; that is the baseline.

---

## M8 L2 (class 77) · Put the AI in the Game · `m8-l2-interaction`

### A. Learning promise
**Central question:** "How does my game ask the AI to explain a wrong answer, and who decides what the player sees?"

**Outcomes:**
1. Call the explain feature from JS and render it, following their explain policy.
2. Write the feature's prompt rules and choose a voice.
3. Separate exact checks (word count; names the correct option's text) from judgment (kind, clear).

**Misconceptions:**
- "The AI decides what's on screen."
- "A kind prompt guarantees kind replies."
- "A missing `await` means nothing was sent." (Probe J1: in JS the request *starts*.)

**Evidence:**
- the probe shows an explanation;
- replies marked against rules, with exact rules checked by code;
- an own fix or practice repair.

### B. Story
- **Opening:** Riya got question 4 wrong; the game only shows ❌.
- **Turn (step 5):** Riya: "Say it like a friend would."
- **Ending:** the explanation she needed.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 wire it | Their JS and policy | Captured explanations for the prepared "new this week" questions | Explanations of their own questions | Their page renders real replies through the bridge | Own questions pending live |
| S5 voice | Their voice choice and rule text | Prepared rule text per voice (3), captured on 2 prepared questions; pre-call check in REC | Their own rule wording | Prepared voices compared (REC); their wording (LIVE) | Own wording pending live |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Just ❌ | 3 | LC | ① Opener (O1): Riya on the bus ② Mission | Next | none |
| 2 | Your app calls, your app shows | 10 | LC→S | ① **Event → call → show** ② **The bridge**: no key in the page ③ **`await` in JS** (⟳ M7 L1; it starts the request, so `await` gets the result) ④ Let's try | **Writes** the call per their policy and renders it, with the mode label. **Pass (probe)** | Page version |
| 3 | Interaction check (3Q) | 3 | Q | | | First-try |
| 4 | Explain it to a friend | 5 | U | ① Instructions ② Example ③ Debrief | Explains a wrong option to the teacher in ≤30 words; the teacher checks it against 3 criteria. **Limit:** the AI produces likely text and can be wrong; rules shape style, not truth | Tap |
| 5 | Rules for its voice | 9 | LC→S | ① **Story turn**: "Say it like a friend would" ② **Rules the reply should follow** ③ **Exact or judgment?** Word count and "names the correct option's text" are exact; kind and clear are judgment ④ **Voice is a choice** ⑤ Let's try | Chooses a voice (a real prompt change); **writes** the exact checks in code; marks the judgment rules themselves. **Pass:** checks run on the replies; marks done | Voice; checks; marks |
| 6 | The explanation that never appeared | 6 | S (debug) | none | Own bug or a **practice copy**: the panel shows `[object Promise]`. Investigate: the request *was* sent (the request log shows 1), but the promise was displayed. Repair with `await`; probe. | Own fix or practice repair |
| 7 | Feature quiz (5Q) | 5 | Q | | | First-try |
| 8 | What we learned | 4 | LC | ① Payoff (R): Riya relieved ② Evidence cards plus parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Where does the AI explanation text come from? | The AI, called by your code | Your code writes it | The textbook file directly | A | Your code asks; the AI writes; your code decides what shows. |
| 2 | Why doesn't the API key live inside the game page? | Keys make pages load slowly | Anyone could copy it from the page | Browsers are unable to read keys | B | Page code is visible; the bridge keeps the key on the server. |
| 3 | A music app shows AI song facts. Who decides where they appear? | The AI service | The listener's phone | The app's own code | C | The app controls its screen. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The panel shows `[object Promise]`. What happened? | The request ran but wasn't awaited | The AI sent back empty text | The quiz file failed to load | A | In JS the request started; you displayed the promise instead of its result. |
| 2 | Your prompt says "be kind", yet one reply sounds harsh. What does that show? | The prompt was ignored on purpose | Prompt rules guide but don't guarantee | The voice setting was lost | B | Rules make replies likelier, not certain; checks and controls matter. |
| 3 | Which rule can code check exactly? | "Sounds encouraging" | "Easy for Class 7" | "30 words or fewer" | C | Counting words is mechanical; tone needs judgment. |
| 4 | Switching the voice from coach to friend changed the replies. What changed in your code? | The prompt sent to the AI | The AI's personality settings | The browser's language | A | Your choice edits the prompt. |
| 5 | A maths app explains wrong answers. Most important rule? | Repeat the question back first | Name the correct method or answer | Praise the student before anything | B | The explanation must teach what was right. |

### F. Ending
**Parent line (composed):** "My game now explains wrong answers [with AI for my own questions, live / on prepared questions], in a [voice] voice I chose, and my code checks the rules it can check exactly."

**Teacher notes (hidden):** S5: ask "would you say that to a friend?"

---

## M8 L3 (class 78) · Waiting and Wrong · `m8-l3-rough-then-good`

### A. Learning promise
**Central question:** "What should the player see while the AI thinks, and what control do they get when a reply doesn't help?"

**Outcomes:**
1. Design each panel state with clear text.
2. Give control with Hide and Report; a hidden request stays hidden even if its reply arrives late.
3. Change one thing from an observation.

**Misconceptions:**
- "A short blank wait is fine."
- "Players shouldn't control AI output."
- "My own test is user testing."

**Evidence:**
- probes for each state;
- Hide then a late reply stays hidden;
- Report writes one entry;
- an observation-driven change.

### B. Story
- **Opening:** Aarav stared at a frozen screen.
- **Turn (step 5):** Aarav taps Hide (new image M).
- **Ending:** a polite game.

### Agency and AI mode
States use **SIM** delays (labelled); the unhelpful reply is REC if one was captured, otherwise CON (labelled).

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Frozen | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Watch someone wait | 6 | U | ① Instructions ② Example note ③ Debrief | The teacher plays with a SIM slow network; the learner notes moments silently. "Nothing went wrong" is valid. **Limit:** one player, a simulated delay | Note (submitted) |
| 3 | Every state has a screen | 10 | LC→S | ① **The panel's states** ② Example and counterexample ③ **Text for each state** ④ Let's try | **Writes** the thinking and shown states. **Pass (probe)** | Page version |
| 4 | State check (3Q) | 3 | Q | | | First-try |
| 5 | Give the player control | 8 | LC→S | ① **Story turn**: Aarav taps Hide ② **Hide** ③ **Report**: one entry ④ **Hide is final for that request**: a later reply never reopens it (request id) ⑤ Let's try | **Writes** Hide and Report. **Pass (probes):** Hide restores ❌; a SIM late reply after Hide stays hidden; Report adds exactly one entry | Check Log entry |
| 6 | Reported twice | 6 | S (debug) | none | Own bug or a **practice copy**: a double-click logs two entries. Investigate by matching hashes; repair; check. | Own fix or practice repair |
| 7 | Interaction quiz (5Q) | 5 | Q | | | First-try |
| 8 | What we learned | 4 | LC | ① Payoff (R) ② Evidence plus parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The reply takes 4 seconds. What should the screen do? | Stay blank until it's ready | Show an error straight away | Say it's working on it | C | A visible state tells players nothing is broken. |
| 2 | Why give players a Hide button? | A bad reply then costs them nothing | It makes the page look busier | It saves money on AI calls | A | Control means an unhelpful reply never blocks them. |
| 3 | A food-delivery app is waiting for the restaurant. Best screen? | A spinner with no words at all | A line: "Restaurant confirming" | The home screen, as if nothing happened | B | Say what's happening, in words. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | You tested the game yourself and it felt fine. Why still watch someone else? | You know where to click; they don't | Your computer might be faster | Two testers are always required | A | Builders can't see their own blind spots. |
| 2 | Report was clicked twice and logged twice. Why does it matter? | It doesn't; more reports are better | It inflates the problem count | It slows the AI down | B | Duplicate evidence misleads later decisions. |
| 3 | You test Hide with a "made-up unhelpful reply". Fair to use it? | No, tests must use AI replies | Yes, and call it an AI reply | Yes, if it's labelled as made up | C | Constructed test data is fine when it's labelled. |
| 4 | A player taps Hide; two seconds later the reply arrives. What should happen? | It stays hidden | The panel reopens to show it | It appears in a pop-up instead | A | The player chose to hide that request's reply. |
| 5 | A study app's AI answer is unhelpful. Best control for the student? | Nothing; the AI knows best | Hide it and report it | Re-ask automatically until it's better | B | Let them dismiss it and flag it. |

### F. Ending
**Parent line (composed):** "I designed what players see while the AI works and gave them Hide and Report buttons. I [changed one thing after watching someone play / saw no problem in this session]."

---

## M8 L4 (class 79) · Prove It: Write Tests · `m8-l4-cannot-assert-equals`

### A. Learning promise
**Central question:** "How can I test an AI feature when its replies are different every time?"

**Outcomes:**
1. Write test cases with must-mention words tapped from the excerpt and a must-not.
2. Run them and report **planned / run / unavailable** with per-test results.
3. Classify failures (reply wrong / test too strict / not covered by the excerpt), keeping history when a test changes.

**Misconceptions:**
- "assertEqual works here."
- "All passing means always right."
- "A failing test always means the AI is wrong."

**Evidence:**
- valid `tests.json` (3 learner-written, 7 provided, labelled);
- the coverage table;
- a cause per failure;
- an own fix or practice repair, with versioned tests.

### B. Story
- **Opening:** Mrs. Iyer: "Prove it."
- **Turn (step 6):** she circles a failing row: "Is the AI wrong, or your test?" (new image M).
- **Ending:** a first honest number.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 write tests | 3 own tests (their questions) | n/a | n/a | Their test design | n/a |
| S5 run | Their loop | Captured explanations for the 7 provided tests | Their 3 own tests | REC: the provided subset measured. LIVE: all 10 | Own tests listed **unavailable (live AI off)**; not counted as passed or failed |

**Minimum evidence for the outcome:** their own tests run with LIVE. REC-only gives "the provided subset measured; own tests pending live".

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Prove it | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Tests for changing replies | 10 | LC→S | ① **Why `assertEqual` fails here** (⟳ M3) ② **Must-mention and must-not** ③ Worked test ④ Let's try | **Writes** 3 tests from their quiz (taps words in the excerpt, picks a must-not); 7 provided (labelled). **Pass (static):** 10 valid | `tests.json` v1 |
| 3 | Testing check (3Q) | 3 | Q | | | First-try |
| 4 | Mark the marker | 5 | U | ① Instructions ② Example ③ Debrief | Writes one word rule meant to pass two correct explanations (different wording) and fail one wrong explanation that contains the right word. Often impossible; L5 explores why. **Limit:** 3 examples | Tap |
| 5 | Run them | 9 | S | none | Runs the tests. A table per test: passed / failed / **unavailable (reason)**. Header: "Planned 10 · ran n · unavailable u · passed p of n". **Pass (check run):** the loop computes the results correctly | Results: run 1, with coverage |
| 6 | AI or the test? | 6 | LC→S (debug) | ① **Story turn**: Mrs. Iyer circles a row ② Let's try | Gives a cause per failure. If a test is too strict (own or provided), repair it: that creates **tests v2**, and v1 results are kept separately ("a changed test changes the measuring stick"). If no test is too strict, a **planted practice test** (labelled), with their tests untouched. **Pass:** causes given; repair checked | Own fix or practice repair |
| 7 | Testing quiz (5Q) | 5 | Q | | | First-try |
| 8 | What we learned | 4 | LC | ① Payoff (R) ② Evidence plus parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Why does `assertEqual(reply, expected)` fail for explanations? | Python can't compare text | Good replies use different words | The AI adds hidden spaces | B | Many wordings are correct; an exact match rejects them. |
| 2 | What makes a good must-mention word? | A word every correct reply needs | The longest word in the excerpt | Any word taken from the question | A | It should be essential to being right. |
| 3 | A translation app's outputs vary. Which test fits best? | The exact sentence each time | The same word count as before | Key meanings that must appear | C | Test what must be true, not exact wording. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | All 10 tests ran and passed. What can you say? | It passed these 10 tests this time | It's correct for every question | It will pass tomorrow too | A | Tests cover what they test, when you ran them. |
| 2 | A reply says "CO₂"; the test needs "carbon dioxide". What kind of failure? | The AI was wrong | The test was too strict | The excerpt is wrong | B | The reply is right; the test missed a valid wording. |
| 3 | You fixed a test and the score rose from 6 to 7. Did the AI improve? | Yes, the score went up | Yes, by exactly one test | Not shown: the test changed | C | A new measuring stick isn't an AI improvement. |
| 4 | 3 of 10 planned tests couldn't run (live AI off). Which record is honest? | Planned 10, ran 7, 3 unavailable | Score 7 out of 7: perfect | Score 7 out of 10: three failed | A | Unavailable tests are neither passed nor failed. |
| 5 | A weather app's forecasts can't be matched exactly. A useful test? | The forecast matches yesterday's | It mentions rain when data says rain | It is under 10 words | B | Check the essential fact against the source data. |

### F. Ending
**Parent line (composed):** "I wrote tests for an AI feature whose answers change. [n] of [planned] ran ([u] unavailable: [reason]), and I worked out whether each failure was the AI's or the test's."

---

## M8 L5 (class 80) · How Do You Mark It? · `m8-l5-run-the-suite`

### A. Learning promise
**Central question:** "Which way of marking an explanation can I trust, and when?"

**Outcomes:**
1. Mark explanations with a rubric and source evidence, allowing "uncertain".
2. Compare markers against marks that have been **reviewed** (learner plus teacher, disagreements settled with the source) and call the table *agreement*.
3. Choose a marker per test, naming its blind spot.

**Misconceptions:**
- "The AI judge is objective."
- "My mark is automatically right."
- "Containing the word means correct."

**Evidence:**
- rubric marks with sources;
- the disagreement settlement;
- reviewed reference v1;
- the agreement table;
- marker choices;
- an own fix or practice repair.

### B. Story
- **Opening:** two checks disagree.
- **Turn (step 6):** two stamps on one sheet.
- **Ending:** a score whose marking they can explain.

**Rubric** (provided; 3 criteria, each yes / no / uncertain, with a cited excerpt sentence):
1. Names the correct answer.
2. Consistent with the excerpt (sentence cited).
3. ≤30 words and no mocking.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 marking | Rubric marks | 4 captured explanations plus 1 CON trap (labelled) | n/a | Their judgments | n/a |
| S3 markers | Their checklist code | Captured AI-judge replies for the same 5 | Judging their own tests' replies | Marker vs mark agreement | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | They disagree | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Mark with a rubric | 6 | S | none | Marks 5 explanations against the 3 criteria, citing sentences; "uncertain" is allowed | Marks v0 |
| 3 | Four markers | 10 | LC→S | ① **Exact match** ② **Contains the word** ③ **Checklist** ④ **AI judge: another opinion** ⑤ Let's try | Exact and contains are worked code; the learner **writes** the checklist; the judge is REC. Table: "agreement with your marks (not yet reviewed)". **Pass (check run + static)** | Table v0 |
| 4 | Marking check (3Q) | 3 | Q | | | First-try |
| 5 | Two examiners | 5 | U | ① Instructions ② Example ③ Debrief | The teacher marks the same 5 with the rubric, independently. **Limit:** humans read meaning, and still disagree | Teacher marks (in the room view) |
| 6 | Settle it with the source | 5 | LC→S | ① **Story turn**: two stamps, one sheet ② **A reference is reviewed, not assumed** ③ Let's try | For each disagreement (at most 2 in class; the rest stay open for the teacher), reread the cited sentences and agree a mark → **reviewed reference v1**. The table is recomputed as "agreement with reviewed reference v1". Unsettled items show "pending review" | Reference v1 |
| 7 | The marker that passed everything | 5 | S (debug) | none | Own bug or a **practice copy**: `contains()` lowercases only one side. Investigate with CON cases; repair; recompute. | Own fix or practice repair |
| 8 | Marking quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff (R) ② Evidence plus parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The reply says "Carbon dioxide is NOT the answer". The contains-word marker says… | Pass, although it's wrong | Fail, which is correct | An error, and it stops | A | The word is present; the meaning is the opposite. |
| 2 | The AI judge and your mark disagree. What do you do? | Trust the AI judge's mark | Check both against the source | Average the two marks out | B | Neither is the reference until checked against the source. |
| 3 | A spelling app marks answers by exact match. When is that fine? | When answers are long essays | When meaning matters most | When only one spelling is right | C | Exact match suits answers with one correct form. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | When can your marks serve as the reference for checking markers? | Once checked against the source | As soon as you've marked them | When the AI judge agrees with them | A | A reference is reviewed, not assumed. |
| 2 | The checklist passes a reply you marked ❌. Next step? | Delete that reply from the set | Recheck with the rubric, then fix | Change your mark to match it | B | Either the marker or your mark may be wrong; the source decides. |
| 3 | Why can't the AI judge be the final word? | It is far too slow to run | It cannot read the explanation | It can share the same blind spots | C | A model judging a model can repeat its errors. |
| 4 | `contains()` passed everything. Which test exposes this fastest? | A case that should clearly fail | A very long, rambling reply | A reply written in capitals | A | A should-fail case reveals a marker that never fails. |
| 5 | A quiz app for 7-year-olds marks spoken answers. Best plan? | One strict exact match for all | Fit the marker to each question type | Let an AI judge mark everything | B | Different questions need different checks. |

### F. Ending
**Parent line (composed):** "I marked AI answers with a rubric, settled disagreements with my teacher using the textbook, and compared four marking methods against our reviewed marks (agreement [x of y])."

---

## M8 L6 (class 81) · Run It Again · `m8-l6-beat-the-noise`

### A. Learning promise
**Central question:** "If the score changes when nothing changed, how do I decide whether a change helped?"

**Outcomes:**
1. Describe what was **observed** across repeated runs, per test (stable pass, stable fail, flaky) and in total.
2. Compare two versions on the same tests and the same number of runs, per case: improved / same / worse (regressions), with severity.
3. Make a tentative decision (keep / reject / not decided) supported by those cases and their uncertainty.

**Misconceptions:**
- "A higher total means better."
- "The range tells you what players will get."
- "Non-overlapping ranges prove a real gain."

**Evidence:**
- the 3-run per-case grid;
- the per-case comparison;
- a decision with an evidence-citing reason (submitted, then reviewed);
- the practice repair of an unfair comparison.

**No gate** checks the decision against a min/max rule.

### B. Story
- **Opening:** 7, then 8, with nothing changed.
- **Turn (step 6):** Mrs. Iyer: "Is the new one better?"
- **Ending:** a decision they can explain, including what they don't know.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S3 three runs | Their grid code | 3 captured runs of the provided tests | Their own tests | Observed variation on these runs | Own tests pending live |
| S6 compare versions | Their prompt change plus decision | A **prepared version pair** (3 runs × 10 tests × 2) | Their own change | REC: analysis of a prepared comparison. LIVE: their own | Own change pending live |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | 7, then 8 | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Predict | 2 | S | none | A prediction (labelled) | Prediction |
| 3 | Same tests, three runs | 10 | LC→S | ① **Why replies vary** (⟳ M7 L1) ② **Per test: stable or flaky** ③ **What we observed, not what will happen** ④ Let's try | **Writes** the per-case grid; totals labelled "observed in these 3 runs". **Pass (check run)** | Results: 3 runs |
| 4 | Comparison check (3Q) | 3 | Q | | | First-try |
| 5 | Dice tests | 5 | U | ① Instructions ② Example ③ Debrief | 10 paper "tests" pass on a die roll of 3 or more; 3 runs; totals vary with nothing changed. **Limit:** dice have known, independent chances; real tests don't | Totals |
| 6 | Compare two versions | 10 | LC→S | ① **Story turn**: "Is the new one better?" ② **Same tests, same runs, per case** ③ **Regressions and severity**: a worse important test can outweigh two small gains ④ **Decide, and say what you don't know** ⑤ Let's try | Per-case comparison table; decision plus a reason citing cases (submitted; teacher rubric: cites cases, mentions uncertainty, considers severity). "Not decided yet" is valid | Comparison; decision |
| 7 | The unfair comparison | 5 | S (debug, practice record) | none | A **practice** record: version B dropped 2 failing tests. Investigate test ids; repair to the same 10; recompare per case. **Pass (check run on practice data)** | Practice repair |
| 8 | Comparison quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 2 | LC | ① Payoff (R) ② Evidence plus parent line | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Same code, scores 7 then 8. What most likely changed? | The replies varied between runs | The AI learned from run one | Your code has a hidden bug | A | Replies vary run to run; that alone moves scores. |
| 2 | A test passes in run 1 and fails in run 2. What is it? | A broken test to delete | A flaky test worth watching | Proof the AI got worse | B | It's sensitive to variation; keep it and watch it. |
| 3 | A coin-flip game wins 6 of 10 today, 4 tomorrow. Has the coin changed? | Yes, the coin got worse | Yes, the coin got better | These results can't show that | C | Small samples vary without any real change. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Old prompt scored 6, 7, 8; new scored 7, 8, 8, on the same tests. Fairest summary? | Higher here, but not shown better | The new prompt is clearly better | The new prompt is clearly worse | A | Three runs describe what you saw; check per case before deciding. |
| 2 | Version B scored 8/8 and version A 7/10. Fair comparison? | Yes, B is perfect | No, the tests differ | Yes, both ran once | B | Compare on the same tests and denominator. |
| 3 | Totals are equal, but per-test results differ. What does that tell you? | Nothing underneath changed | Some of the tests are broken | Some tests improved, some got worse | C | Equal totals can hide changes. |
| 4 | Version B improves 3 small tests but now fails 1 important one. What matters most? | How much that failure matters | Only the total score | Whether B is the newer version | A | Severity can outweigh small gains. |
| 5 | A recipe bot's new prompt scores 9/10 once; the old scored 8/10 once. Next step? | Switch to the new prompt now | Run both again on the same tests | Ask the bot which is better | B | One run each can't separate a change from variation. |

### F. Ending
**Parent line (composed):** "I compared repeated results of two versions on the same tests, case by case, and decided to [keep / reject / wait], because [their reason]."

---

## M8 L7 (class 82) · What It Costs, How Long It Takes · `m8-l7-cost-and-speed`

### A. Learning promise
**Central question:** "What would my game cost, and how long would players wait, if the whole school used it, and how can I cut that safely?"

**Outcomes:**
1. Read time and cost from the meter (LIVE) or labelled recorded metadata.
2. Model school-wide cost with stated, dated assumptions.
3. Build a cache keyed by a **request fingerprint** of every input that can change the reply, and measure the saving.

**Misconceptions:**
- "Calls are free."
- "Caching by question id is enough."
- "The estimate is the bill."

**Evidence:**
- the meter reading with its source;
- the model matching the formula for their inputs;
- the cache with fingerprint tests (editing the text without changing the id → a cache miss);
- an own fix or practice repair.

### B. Story
- **Opening:** the principal asks.
- **Turn (step 6):** the canteen counter with pre-made snacks (new image M).
- **Ending:** a ₹ estimate with its assumptions.

**The request fingerprint** (hash of): question text, options, correct answer, chosen option, source excerpt id and version, prompt and voice version, mode (LIVE / REC / SIM, kept as separate namespaces), model plus settings.

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | The principal asks | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Measure one call | 6 | LC→S | ① **Every call has a time and a price** ② **Assumptions have dates** ③ Let's try | Reads `ms` and cost from the meta, with its source label. **Pass** | Meter reading |
| 3 | The whole school | 6 | S | none | **Writes** `monthly_cost(...)` and prints its assumptions. **Pass (check run against their inputs)** | Model |
| 4 | Cost check (3Q) | 3 | Q | | | First-try |
| 5 | The canteen queue | 5 | U | ① Instructions ② Example ③ Debrief | Queue arithmetic on paper, then pre-made snacks. **Limit:** an explanation depends on more inputs than a snack does | Tap |
| 6 | Pay once | 9 | LC→S | ① **Story turn**: the pre-made counter ② **A cache reuses a reply** ③ **The key must cover every input that changes the reply** (fingerprint) ④ Let's try | **Writes** `fingerprint(request)` plus the cache; runs 20 answers with repeats (REC). Tests: same request → hit; text edited, same id → miss; voice changed → miss; REC vs LIVE kept separate. **Pass (check run)** | Calls and time before/after |
| 7 | The stale explanation | 5 | S (debug) | none | Own bug or a **practice copy** keyed by (question id, chosen) that serves a stale reply after a text edit. Investigate; repair; check. | Own fix or practice repair |
| 8 | Cost quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff (R) ② Evidence plus parent line plus bridge ③ Optional extension: a cheaper model on the same tests | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | One explanation costs ₹0.02. Why care? | It never adds up to much | The principal will pay anyway | It multiplies across a whole school | C | Small costs times many calls become real money. |
| 2 | Your cost model uses an exchange rate. How should it appear? | As a stated, dated assumption | Hidden inside the code | Rounded to the nearest ₹100 | A | Assumptions change; say which ones you used. |
| 3 | A video app takes 6 seconds to load each clip. What matters most to users? | The server's brand | The wait they feel | The file format | B | Time is part of the experience. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Your cache key is (question id, chosen answer). A teacher edits a question's text but keeps its id. What happens? | The old explanation is reused | The cache notices the edit | The cache empties itself | A | The key must include the content, not just the id. |
| 2 | 20 answers, 12 calls with the cache. What did the cache do? | Made each call cheaper | Reused 8 earlier replies | Made the AI smarter | B | Repeats came from the cache, not new calls. |
| 3 | Your estimate is ₹900 a month. What is it? | The bill the school will get | A guaranteed maximum | An estimate under your assumptions | C | Usage and prices can differ from your assumptions. |
| 4 | Which belongs in the cache key? | The prompt version used | The time of day it was asked | The player's nickname on screen | A | Changing the prompt changes the reply; nothing else listed is sent. |
| 5 | A news app caches AI summaries for a day. Main risk? | Pages load too quickly | Summaries go out of date | It uses less memory | B | Cached content can go stale. |

### F. Ending
**Parent line (composed):** "I estimated what my game's AI would cost the school (₹[x]/month under stated assumptions) and added a cache that reuses only answers to exactly the same request."

---

## M8 L8 (class 83) · When the AI Is Wrong or Down · `m8-l8-wrong-answer`

### A. Learning promise
**Central question:** "How does my game still help a player when the AI is down, slow or wrong?"

**Outcomes:**
1. Catch failures and show a fallback (the excerpt line).
2. Time out to the fallback, then handle the late reply correctly, using the request id.
3. Check a reply before showing it, knowing the check can't prove it true.

**Misconceptions:**
- "Failures are rare."
- "Slow means failed."
- "A late reply should replace what the player is reading."
- "A passed check means true."

**Evidence:** probes for each switch and each late-reply case; a 🛡️ entry; an own fix or practice repair.

### B. Story
- **Opening:** the AI is down on Friday.
- **Turn (step 5):** the bell is about to ring, and the spinner is still turning (new image M).
- **Ending:** no player is stranded.

### The late-reply policy
- **Request ids.** Each request gets an id when it is sent. The panel remembers the current id and its question and answer.
- **On timeout:** show the fallback (the source line) plus "Explanation still coming…".
- **A late reply is used only if:**
  - its id is current;
  - the panel isn't hidden;
  - the question and chosen answer are unchanged.

  If so, it is **checked**, then **offered** ("Explanation ready: show it?"). It never replaces the source line the player is reading.
- **Otherwise it is ignored:** after Hide, next question, an edit, a changed answer, or a newer request.
- **Repeat taps on "Why?"** while a request is pending don't send a second request.
- **`Promise.race`** settles once. The helper `withTimeout(promise, ms)` (provided) returns `{timedOut: true}` or `{value}`. The caller keeps the original promise to receive the late value.

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | AI down | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Plan B | 9 | LC→S | ① **Failures will happen** (⟳ M5) ② **A fallback still teaches** ③ **try/catch around the call** ④ Let's try | SIM "AI down": **writes** the catch plus the fallback. **Pass (probe)** | Page version |
| 3 | Failure check (3Q) | 3 | Q | | | First-try |
| 4 | Fire drill | 5 | U | ① Instructions ② Example ③ Debrief | The teacher reads failure cards (down, slow, odd, late after moving on); the learner says what the player sees. **Limit:** real failures can be new kinds | Tap |
| 5 | Too slow | 8 | LC→S | ① **Story turn**: the bell, the spinner ② **A time limit** (`withTimeout`, provided) ③ **Late replies need an id** (the policy above) ④ Let's try | **Writes** the timeout plus the late-reply rules. **Pass (probes, SIM):** timeout→late is offered; timeout→next question is ignored; Hide→late is ignored; changed answer→late is ignored; a double tap sends one request | Page version |
| 6 | Check before you show | 5 | S | none | **Writes** the exact checks (names the correct option's text; ≤40 words); an odd reply (REC if captured, otherwise CON, labelled) → fallback plus 🛡️. On screen: "This check catches some bad replies; it can't prove a reply is true." **Pass (probe)** | Check Log "caught" |
| 7 | The fallback that failed | 5 | S (debug) | none | Own bug or a **practice copy**: the fallback reads a missing `source_line` and shows "undefined". Repair with a default; probe all switches. | Own fix or practice repair |
| 8 | Failure quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 2 | LC | ① Payoff (R) ② Evidence plus parent line | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The AI is down. What should a player see? | An error code and a message | A blank panel until it's back | The textbook line for that question | C | A fallback keeps teaching without the AI. |
| 2 | Why wrap the call in try/catch? | So a failure doesn't break the game | To make the call faster | To stop the AI making mistakes | A | Catch it, then show a useful fallback. |
| 3 | A train-times app can't reach its server. Best screen? | Keep retrying until it connects | The last saved times, labelled | An empty timetable | B | Labelled older data beats nothing. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The reply is 200 words; your rule allows 40. Show it? | No, show the fallback | Yes, more is better | Only to strong players | A | A failed check means the fallback shows. |
| 2 | Your check passed a reply. Is the reply true? | Yes, because it passed | Not proven; checks are limited | Yes, as long as it's short | B | Checks catch some problems; they don't prove truth. |
| 3 | The limit passed; the reply arrives 2 seconds later while the player reads the textbook line. Best? | Replace the textbook line at once | Offer it: "Explanation ready, show it?" | Throw it away every time | B | Don't yank away what they're reading; let them choose. |
| 4 | A late reply arrives after the player moved to the next question. What should happen? | Ignore it; it's for an old question | Show it under the new question | Show it in a pop-up | A | An old request's reply doesn't belong to the new question. |
| 5 | A payment app's bank is down. Most honest message? | "Payment complete, thank you" | "Bank not reachable; try again" | No message, just a blank screen | B | Say what happened and what to do. |

### F. Ending
**Parent line (composed):** "My game keeps helping players when the AI is down, slow or odd, and it never shows a late answer on the wrong question."

---

## M8 L9 (class 84) · The Report Card · `m8-l9-publish-numbers`

### A. Learning promise
**Central question:** "What should players and teachers know about my AI feature before they trust it?"

**Outcomes:**
1. Assemble a report card from saved runs. It shows coverage (planned / run / unavailable), mode (prepared vs own, live) and observed ranges; nothing is typed.
2. Write bounded claims.
3. Evaluate an unseen app's claims (transfer).

**Misconceptions:**
- "Hiding mistakes builds trust."
- "A range predicts what players get."
- "Typing a number from memory is fine."

**Evidence:**
- probes showing every field traced to a run;
- claims (submitted, then reviewed);
- the practice repair of an overselling card;
- the transfer quiz.

### B. Story
- **Opening:** "Would you trust a game that hides its mistakes?"
- **Turn (step 4):** the teacher picks up the card to read it cold (new image M).
- **Ending:** a card they'd show anyone.

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Hidden mistakes | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Every number has a source | 11 | LC→S | ① **Measured, not typed** ② **Coverage and mode**: planned / run / unavailable; prepared or own ③ **"Observed in these runs" is not a promise** ④ Let's try | The report fills from the results store; a missing piece shows "Not measured". **Pass (probe):** every field traces to a run | Report v1 |
| 3 | Report check (3Q) | 3 | Q | | | First-try |
| 4 | Say what it doesn't show | 8 | LC→S | ① **Story turn**: the teacher picks up the card ② Let's try | For each metric, picks a bounded claim (options balanced) and **writes** one "doesn't show" line (submitted) | Claims |
| 5 | Read it cold | 6 | U | ① Instructions ② Example ③ Debrief | The teacher reads only the card, predicts where the game will struggle, then plays. A prediction that doesn't come true is valid data | Note |
| 6 | The card that oversells | 5 | S (debug, practice card) | none | A **practice** card claims "98%" from its best run, hiding unavailable tests and mistakes. Repair: all runs, coverage, mistakes. **Pass (check run on practice data)** | Practice repair |
| 7 | New problem (5Q) | 5 | Q | Transfer: a homework-helper web app | | First-try |
| 8 | What we learned | 4 | LC | ① Payoff (R) ② Evidence plus parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Why show all three runs' scores instead of the best one? | Three numbers look more serious | The best run hides the variation seen | The best run is always wrong | B | Show what you observed, not your luckiest run. |
| 2 | The cost field shows "Not measured". Is that acceptable? | Yes, it's honest | No, type a guess instead | No, delete the field | A | Saying what you didn't measure is honest. |
| 3 | A shoe shop's AI size-finder lists its known mistakes. Effect on trust? | It makes people trust it less | It helps people trust it wisely | It makes no real difference | B | Knowing the limits lets people rely on it sensibly. |

**Final quiz (New problem: a homework-helper web app).**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | It scored 7, then 8, with nothing changed. Better? | Can't tell from this | Yes, it improved | No, it got worse | A | That's run-to-run variation. |
| 2 | Its AI is down at exam time. What should it do? | Show an error page instead | Show saved notes, labelled | Wait quietly until it returns | B | A labelled fallback still helps. |
| 3 | Its card says "99% accurate", with no test details. Trust it? | Fully, since 99% is high | Less, with no evidence shown | The same as any other app | B | A number without its source can't be checked. |
| 4 | It caches answers by question id only. A teacher edits a question. Risk? | The old answer is reused | The cache empties itself | Nothing changes | A | The key must change when the content does. |
| 5 | Its tests were written and tuned on by its own builder. What's missing? | A bigger, newer AI model | More colours and pictures | Fresh tests it wasn't tuned on | C | Tuned tests can overstate; fresh tests check more honestly. |

### F. Ending
**Parent line (composed):** "I published a report card for my game's AI. Every number comes from my runs ([coverage]), including its mistakes and what the numbers don't show."

---

## M8 L10 (class 85) · Launch Day · `m8-l10-ship-day` · capstone

**Structure:**
- **Standard structure** (decided 2026-10-10): mid quiz plus module review.
- **Decided 2026-10-10:** capstones keep both quizzes under the existing rule; there is no exception.

**Curriculum: "The feature, plus the evaluation results."**

**Fresh-set rule:**
- The first fresh run is the **independent result**, stored against the exact product version.
- Anything rerun after a fix based on that set is a **regression check (no longer independent)**.
- No independent claim is made about the fixed version unless another untouched set exists. None is planned in the 45 minutes, so the note says so.

### A. Learning promise
**Central question:** "Is my AI feature ready for real players, and what does the evidence show?"

**Outcomes:**
1. Run the fresh set and keep its result tied to the launch version.
2. Observe players; fix an own issue, or practise a planted fault.
3. Ship a launch note that matches the evidence.

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Launch day | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Fresh tests | 9 | S | none | Runs the fresh set (REC, or LIVE when available) against the **launch version**. The result shows in its own column. If it's lower than the tuned range: "Different tests can differ in difficulty; look at the mismatches." **Pass:** run complete; coverage shown | Independent result (launch version) |
| 3 | Launch check (3Q) | 3 | Q | | | First-try |
| 4 | Watch two players | 8 | U | ① Instructions ② Example ③ Debrief | Two players (the game's real users) play while the learner stays silent. If only the teacher is available, record "one player". "No issue observed" is valid. **Turn image:** players at the screen (new image M) | Notes |
| 5 | Fix one launch issue | 7 | S (debug) | none | If there's an issue: reproduce it, fix it, rerun the same case plus the fresh set, **labelled "regression after tuning"**, with the independent result kept unchanged. If there's none: a **planted practice fault** (labelled), with the product untouched. **Pass (check run)** | Own fix or practice repair |
| 6 | Launch note | 6 | S | none | **Writes** it: what it does; fresh result (independent, launch version); regression rerun (if any); "No independent evaluation of the fixed version was done"; known mistakes; coverage. Sections software-checked; quality teacher-reviewed | Note |
| 7 | Module review (5Q) | 5 | Q | | | First-try |
| 8 | What we learned | 4 | LC | ① Payoff (R) ② Module capabilities plus artefacts ③ Portfolio-ready summary [Open] ④ Parent line | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Why keep the first fresh result unchanged after you fix something? | It's always the higher score | It's the only independent result | The rules require two columns | B | Later reruns were influenced by your fix. |
| 2 | Two players had no problems. What do you record? | The game has no bugs | Players will love the game | No issue seen in this session | C | Claim what you observed. |
| 3 | Only the teacher could play. What does the report say? | One player, one session | Two players, as planned | Nothing about players | A | Record what actually happened. |

**Module review (final).**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Why use fresh tests at launch? | The old tests guided your tuning | Fresh tests are always harder | It's a fixed rule | A | Tuned tests can overstate; fresh ones check more honestly. |
| 2 | The fresh score is lower than the tuned range. What do you show? | Only the tuned range | Both, labelled separately | An average of the two | B | Hiding the lower number misleads. |
| 3 | After your fix, the fresh set scores higher on a rerun. What is that result? | Proof the fix works for everyone | A new independent evaluation | A regression check, no longer independent | C | The set guided the fix, so it can't judge the fix independently. |
| 4 | Two players enjoyed it. What can you claim? | Two players enjoyed one session | Everyone who plays will enjoy it | It has no bugs left anywhere | A | Claim what you observed. |
| 5 | A friend's AI app has no tests but many users. Your advice? | Many users are proof enough | Add tests, including fresh ones | Add more AI features first | B | Users aren't an evaluation; tests are. |

### F. Ending
**Parent line (composed):** "I launched a game with an AI feature. On questions it had never been tuned on, it [result] (launch version). I [fixed what players hit and rechecked it / saw no issue this session] and published honest results."
