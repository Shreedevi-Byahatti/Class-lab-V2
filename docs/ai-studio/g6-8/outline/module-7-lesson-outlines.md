# Module 7 · Build an AI Agent · lesson outlines (v2)

v2, 2026-10-09: revised after the Codex review (`review-response.md`). This is a design, not built, browser-tested or classroom-tested. M7 L1's full authoring specification is `m7-l1-authoring-spec.md`, which governs where it differs from the summary below. Runtime facts come from `runtime-probes-2026-10-09.md`.

## Conventions (all lessons)

**Where:** **LC** LabConcepts beats (≤5 meaningful beats per step) · **LC→S** beats ending in **Let's try** into Studio for the same step · **S** Studio/editor · **Q** native quiz · **U** unplugged. Each Studio step has a "Review the example" link that reopens its teaching beat without touching the editor.

**AI modes:**
- **LIVE**: a real call.
- **REC**: a captured real reply, with its capture date shown. Keys are written after capture.
- **SIM**: a simulation.
- **DET**: no AI.
- **CON**: constructed test data, labelled "made-up test example".

No step switches modes silently.

**Agency contract.** Every AI activity has a row saying what the learner controls, which recording matches, what needs LIVE, what the result shows, and what happens if it can't run.
- **REC can test the learner's code handling** on prepared replies. It can also show a prepared case for analysis.
- **REC can't show the effect of a prompt, setting or attempt the learner wrote.** Those need LIVE.
- When LIVE isn't available, the learner's own experiment is saved as **planned, pending live AI**, and the prepared case (REC) runs as labelled practice.

**Card contract (REC prompts):**
- The selected card fixes the canonical prompt.
- A scoped pre-call check refuses any other prompt string, with an explanation.
- Re-runs say "Same recorded reply: no new request."
- It never applies in LIVE mode.

**Three completion levels:**
1. **Prepared practice complete:** REC, CON and SIM paths done.
2. **Own experiment complete:** the learner's LIVE experiment done.
3. **Curriculum outcome evidence:** live authoring plus, for M7, real adoption (L10 follow-up).

Recorded-only work never counts as level 2 or 3.

**Debug rule:**
- If the learner's own work has a real defect in that area, they debug it.
- Otherwise they debug a **labelled planted fault in a practice copy**.
- Recaps say "repaired a practice program", never "fixed my code", unless it was theirs.

**Evidence-composed recaps.** Capability statements are static. Accomplishment statements and the parent line are assembled from saved evidence, including identical replies, no failure found, prepared components and REC-only mode.

**Teacher review:**
- Free-text reasons are saved as **submitted**, then become **reviewed** when the teacher marks them against the lesson's mini-rubric in the room view (teacher-only; the student canvas stays clean).
- Software never certifies reasoning quality.

**Check Log entries:**
- kinds: supported · contradicted · not covered · failed check · caught by code · fixed (Lx) · practice repair;
- each tied to run, reply hash and source version;
- passes count.

**Story turns.** Each lesson has a full-bleed story beat at a real turn (discovery, consequence, new request or payoff) inside a teaching step, not only at the bookends. It uses at most two lines; the teaching sits on the next beat.

**Quizzes:**
- native, with display order shuffled (`ConceptBeats.tsx:1628-1645`);
- every distractor is a real misconception; no joke options;
- one defensible key, with the scenario constraints stated in the stem.

**Times** include reading, typing, thinking, feedback and recovery. "Provided" means given to the learner; "writes" means learner-authored.

---

## M7 L1 (class 66) · Ask It, Then Check It · `agent-l1-full-command`

**Summary.** Full detail is in `m7-l1-authoring-spec.md`.
- **Central question:** "My program got an answer from an AI. How do I know it's true?"
- **Outcomes:**
  - write and run an awaited request;
  - say what repeated requests showed, varied or identical;
  - judge a claim as supported, contradicted or not covered, each with its evidence route.
- **New:** model call from code; Python `await`; source-checked claims.

**Steps (45 min):**
| # | Step | Min | Where |
|---|---|---|---|
| 1 | Meet Quiz Master | 3 | LC (includes the onboarding deck O1, O2, mission) |
| 2 | Your first request | 8 | LC→S |
| 3 | Ask it again | 6 | S, with prediction |
| 4 | Two answers on paper | 5 | U |
| 5 | Request check (3Q) | 3 | Q |
| 6 | Is it true? | 8 | LC→S; story beat **S**; three verdict routes |
| 7 | The request that never left | 5 | S, debug: **practice program** |
| 8 | Check-it quiz (5Q) | 4 | Q |
| 9 | What we learned | 3 | LC; image **R**; evidence-composed |

**Agency:** own question = LIVE (otherwise "own question: pending live"). The cards are REC; identical replies are valid.

**Debug:** missing `await` in a practice program (probe P2: 0 requests plus a RuntimeWarning).

---

## M7 L2 (class 67) · Who Is It For? · `agent-l2-structure`

### A. Learning promise
**Central question:** "What does Mrs. Iyer actually need, and how does my program remember it?"

**Outcomes:**
1. Separate a user's stated needs from your guesses by asking questions.
2. Turn needs into a settings file that Python loads and validates.
3. Choose two things the agent must not do, with reasons (teacher-reviewed).

**Misconceptions:**
- "I already know what a good quiz is."
- "More questions is better."
- "Code will cope with any setting."

**Convincing evidence:**
- their valid `quiz_master.json` with a rule of their own;
- a validator rejecting a bad file clearly;
- two reviewed "won't do" reasons.

**New:** needs-finding; settings as checked data (⟳ M3 files and exceptions).

### B. Story
- **Opening:** Mrs. Iyer read L1's question: "Fine, but it's not what Friday needs."
- **Turn (step 4):** she points at the classroom clock. "Never more than 8. The bell rings."
- **Ending:** Quiz Master has a job description it can read.

### Agency and AI mode
No AI calls in this lesson (DET). Their settings are **really theirs**, and from L3 their prompt is built from them; seeing what *their* settings produce needs LIVE (see L3).

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Not what Friday needs | 3 | LC | ① Opener scene (O1) with 2 lines ② Mission card (coded) | Next | none |
| 2 | Guess first | 2 | S | none | Taps guesses (size, first question, day, type), labelled "Prediction, not marked" | Guesses |
| 3 | Interview a real teacher | 7 | U | ① Instructions plus materials (paper, pen) ② Example question ③ Debrief | Writes 4 questions and asks their live teacher about *their own* quizzes. **Debrief:** what surprised you? **Limit:** one teacher's needs aren't every teacher's. **Pass:** "Interview done" | Tap |
| 4 | Needs become settings | 9 | LC→S | ① **Story turn**: Mrs. Iyer at the clock ("Never more than 8.") ② **A need becomes a setting** (diagram) ③ **Settings live outside the prompt, so code can check them** ④ Let's try | Rail: Mrs. Iyer's interview card (provided; one answer differs from the common guess). They fill a **provided** `quiz_master.json` (4 keys, blanks) and **write** one rule of their own; then run the provided `load_settings()`. **Pass (static + run):** parses; required keys with valid types; one learner-added key | File version |
| 5 | Settings quiz (3Q) | 3 | Q | | | First-try |
| 6 | Won't do | 6 | LC→S | ① **Saying no builds trust** ② Counterexample: a "won't do" nobody can check ③ Let's try | Picks 2 of 5 actions and **writes** a reason for each. **Pass:** 2 picks plus non-empty reasons (submitted). **Teacher mini-rubric:** names who is protected or what could go wrong (reviewed later). The picks feed L8's safe list (a real effect) | Picks, reasons (submitted) |
| 7 | The settings that broke Friday | 7 | S (debug, practice file) | none | A **practice** settings file with `"size": "eight"` crashes the loop. Investigate the traceback and `type()`. Repair the value, then **write** `check_settings(s)` raising a clear `ValueError`. Check: practice file gives a clear message; their own file passes. **Pass (check run on both files)** | Validator code |
| 8 | Settings check (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff image (R): rules card on the staffroom board ② Central question ③ Evidence cards (their file, picks, validator message) ④ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | You guessed 10 questions. Mrs. Iyer says 8, because the bell rings. What goes in the settings? | 10, your original plan | 8, her limit | 9, as a compromise | B | Her limit has a reason; 9 still breaks it. |
| 2 | Why keep her needs in `quiz_master.json`, not only inside the prompt text? | Code can read and check each one | The AI reads files more carefully | Prompts are hidden from your code | A | Settings in a file can be validated and reused by later code. |
| 3 | You're building a reminder bot for your cousin. What do you do first? | Pick the best reminder time yourself | Remind every hour to be safe | Ask what they forget, and when | C | Needs come from the user, not the builder's guess. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | `size` is `"eight"` and `range(s["size"])` fails. Best fix? | Wrap the loop in try/except and skip it | Store 8 as a number and validate it | Remove the size setting | B | Skipping hides the problem; validation catches it at load time. |
| 2 | Which is a "won't do" rule rather than a quiz setting? | Never post without the teacher's OK | Start with one easy question | Use chapter 4 this week | A | It limits an action, not the quiz's content. |
| 3 | A canteen app's settings say `max_orders: -5`. What should the program do? | Use -5 as written | Quietly change it to 0 | Stop with a clear message | C | A quiet "fix" hides a mistake someone needs to know about. |
| 4 | Mrs. Iyer's answer differed from your guess. What does that show? | Users know needs that builders miss | Mrs. Iyer is an unusual teacher | Guessing first was a waste of time | A | One surprise shows why you ask; guessing first made it visible. |
| 5 | Why write a reason for each "won't do"? | The reason makes the AI obey it | Others can judge and trust the rule | The reason stops the code running it | B | A reason lets a person check the rule. Neither the AI nor the code is bound by it. |

### F. Ending
**Parent line (composed):** "I interviewed a teacher, turned what Mrs. Iyer needs into a settings file my program checks, and chose two things my AI must never do. My reasons are [submitted / reviewed by my teacher]."

**Bridge:** "Next: build the prompt from these settings."

**Teacher notes (hidden):** S3: answer as yourself; your real quiz habits are the data.

---

## M7 L3 (class 68) · Your Prompt Is the Recipe · `agent-l3-prompt-is-code`

### A. Learning promise
**Central question:** "How do I write a prompt that gets the question Mrs. Iyer needs?"

**Outcomes:**
1. Build the prompt in code from their settings and print exactly what is sent.
2. Compare prompts one rule at a time and describe what changed in *those* replies.
3. Back up an **exact** constraint (word count) with code, and name which goals still need a person.

**Misconceptions:**
- "Longer prompts are better."
- "One good reply proves a rule works."
- "The AI follows rules like a person."
- "A code check can enforce any rule."

**Evidence:**
- the prompt built from the file;
- comparisons with their own descriptions;
- a working length check, plus a written line on what code can't check (submitted).

### B. Story
- **Opening:** Mrs. Iyer's test question was too easy, and its answer was inside it.
- **Turn (step 6):** a student answered before she finished reading.
- **Ending:** the cards line up from vague to sharp.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 build the prompt | Their settings → their prompt string | none for their own settings | Seeing the reply to *their* prompt | REC: the printed prompt is theirs (DET); a reply is shown only for the **prepared settings** (REC, labelled) | Own reply: pending live |
| S3 one rule at a time | Which rule to add and their descriptions | **Prepared rule ladder**: 6 captured prompts in a fixed order | Their own rule sequence | REC: analysis of a prepared comparison ("not your prompt"). LIVE: their own comparison | Own comparison: pending live; the prepared ladder completes practice |
| S6 exact vs judgment | Their length check code | 5 captured replies to the prepared full prompt | Checking replies to their own prompt | Their code measures word counts on real replies (code handling) | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Too easy | 3 | LC | ① Opener (O1): a question card on the class screen ② Mission | Next | none |
| 2 | Code builds the prompt | 7 | LC→S | ① **Your code writes the prompt** (f-string from settings) ② **Print what you send** (worked example with output) ③ Let's try | **Writes** an f-string from their settings, then prints and sends it. **Pass (static + run):** the printed prompt contains their file's chapter and size | Prompt v1; mode |
| 3 | One rule at a time | 9 | LC→S | ① **Change one thing**: why two changes hide the cause ② Worked example: two replies one rule apart, the difference circled ③ Let's try | LIVE: **writes** rules one per run and describes each change ("changed: …" / "no visible change"). REC: steps through the **prepared ladder**, predicting before each rung and then describing. **Pass:** ≥3 rungs or runs, each one rule apart, each with a description (submitted) | Versions plus descriptions; mode |
| 4 | Recipe check (3Q) | 3 | Q | | | First-try |
| 5 | Recipe for a stranger | 5 | U | ① Instructions plus materials ② Example rounds ③ Debrief | Writes a vague request; the teacher answers it in the least helpful valid way; adds one rule per round (3 rounds). **Limit:** the teacher understood intent and could ask back; for the AI a rule makes a reply likelier, not certain | Tap |
| 6 | Exact or judgment? | 7 | LC→S | ① **Story turn**: a student answers before Mrs. Iyer finishes reading ② **Exact constraints vs goals**: code can check word count exactly; "Class 7 level" and "doesn't give the answer away" need judgment ③ Let's try | **Writes** `len(q.split()) <= 20` and runs it on 5 replies; marks "Class 7 level?" themselves; **writes** one line naming a rule code can't check (submitted). **Pass:** the check runs on all 5; line non-empty | Check results; line (submitted) |
| 7 | The rule that never arrived | 5 | S (debug, practice program) | none | A **practice** program appends a rule after building the prompt. Investigate by printing the prompt. Repair the order. Check that the printed prompt includes the rule. **Pass (static + run)** | Practice repair |
| 8 | Recipe quiz (5Q) | 4 | Q | | | First-try |
| 9 | What we learned | 2 | LC | ① Payoff (R): first and latest cards side by side ② Evidence cards ③ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | You added two rules at once and the question improved. What can't you tell? | Which rule caused the change | Whether the reply changed | Whether the prompt was sent | A | Two changes together hide which one mattered. |
| 2 | Why print the prompt before sending it? | So the AI receives it twice | To see exactly what was sent | Python needs it for f-strings | B | Printing shows what your code actually built. |
| 3 | Your printed prompt includes "under 20 words", yet one reply has 26. What does that show? | The rule never reached the AI | Your word counter is broken | The rule asked, but didn't force | C | It was sent (you printed it); a prompt rule makes a reply likelier, not certain. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Which rule can code check exactly by itself? | "Under 20 words" | "Interesting for Class 7" | "Not too easy" | A | A word count is measurable; the others need judgment. |
| 2 | One reply after a new rule looks better. What do you know? | The rule will work every time now | It helped this once; run it again | The old prompt never worked at all | B | One reply is one sample. |
| 3 | A friend's 300-word prompt gives worse replies than a short one. Most likely cause? | Prompts must stay under 100 words | The AI ignores long prompts completely | Its rules conflict or are unclear | C | Length alone isn't the problem; unclear or conflicting rules are. |
| 4 | A rule is in your list but not in the printed prompt. Where's the bug? | In how your code builds the prompt | In how the AI understood the rule | In the settings file you loaded | A | If it isn't in what was sent, the AI never saw it. |
| 5 | A study bot's hint must never contain the exact answer word. What can a code check do? | Guarantee no hint ever gives it away | Hold hints containing the exact word | Make every hint correct and kind | B | Code can catch the exact word. A paraphrase or strong hint can still give it away, so a person reviews those. |

### F. Ending
**Parent line (composed):** "I built my AI's instructions in code from my settings, compared [my own prompts / a prepared set of prompts] one rule at a time, and added a code check for word count, a rule code can check exactly."

**Bridge:** "The game needs data, not sentences."

**Teacher notes (hidden):** S5: answer literally but fairly.

---

## M7 L4 (class 69) · Make It Game-Ready · `agent-l4-give-it-hands`

### A. Learning promise
**Central question:** "How does my program turn the AI's words into a question card a game can use?"

**Outcomes:**
1. Ask for a JSON shape and parse it.
2. Handle `JSONDecodeError` specifically, with a rescue.
3. Validate the card (keys, 4 distinct options, answer among them) and reject failures.

**Misconceptions:**
- "Asked for JSON, so it is JSON."
- "A bare `except:` is safer."
- "Parsed means correct."

**Evidence:**
- the learner's parser passes the check run on wrapped and clean replies;
- validator verdicts on the card set;
- a practice repair.

**New:** structured output; validation of AI data.

### B. Story
- **Opening:** the game showed a paragraph.
- **Turn (step 6):** Riya taps all four buttons; none is right.
- **Ending:** a playable card.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 ask for a shape | Their prompt addition | Prepared prompt: 1 wrapped and 1 clean captured reply | Their own JSON request | REC: their parse code meets real replies | Own request: pending live |
| S4 rescue | Their try/except plus rescue code | The same 2 captured replies | none | Their code handles both shapes (code handling) | n/a |
| S6 validate | Their validator | 5 captured cards; a CON card only if none of the 5 is invalid | Validating cards from their own prompt | Their validator on real cards plus labelled test cards | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | A paragraph is not a button | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Ask for a shape | 6 | LC→S | ① **Sentences vs data** ② **The shape you ask for** ③ Let's try | **Writes** "as JSON with …" into the prompt; calls `json.loads(reply)`. If it parses first time: "It parsed this time; step 4 tests your code on a reply that didn't." **Pass:** loads attempted | Run; mode |
| 3 | Fill the form | 5 | U | ① Instructions plus materials ② Example ③ Debrief | The teacher reads a reply aloud ("Sure! Here's…"); the learner fills a hand-drawn form. **Limit:** people infer; parsers need exact format | Tap |
| 4 | Catch the error you mean | 7 | LC→S | ① **Read the error first** ② **Catch the specific error** ③ Worked rescue ④ Let's try | **Writes** try/except plus the rescue. **Pass (check run + static):** both captured replies parse; the except names `JSONDecodeError`; a bare `except:` is refused with a reason | Code version |
| 5 | Data check (3Q) | 3 | Q | | | First-try |
| 6 | Parsed is not valid | 7 | LC→S | ① **Story turn**: Riya taps all four buttons, none right (new image M) ② **Valid means usable** ③ Let's try | **Writes** `validate(card)`; runs it on the card set. Failing real cards go to the Check Log as "failed check". **Pass (check run):** verdicts correct on all cards | Per-card results |
| 7 | The card that crashed the game | 6 | S (debug) | none | If their validator mishandles a string `options`, they debug their own code; otherwise a **practice copy** with the planted `len()` on a string. Investigate with `type()`; repair; check on the CON string case. **Pass (check run)** | Own fix or practice repair |
| 8 | Data quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff (R): a neat card with 4 buttons ② Evidence cards ③ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The reply starts "Sure! Here's your JSON:". What does `json.loads` do with it? | Skips the friendly words | Raises a JSONDecodeError | Returns the words as text | B | It needs the exact format from the first character. |
| 2 | Why `except json.JSONDecodeError` instead of a bare `except:`? | Other bugs still show up | It runs a little faster | Python requires a named error | A | A bare except also hides typos and real faults. |
| 3 | A weather API returns `{"temp": "hot"}` where you expected a number. Best response? | Use "hot" in the sum anyway | Stop the whole app | Reject it and name the field | C | Validate data you didn't create, and say which field failed. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | A card parsed fine, but its answer isn't one of the options. Usable? | Yes, because it parsed | No, it fails validation | Yes, if the question is good | B | Parsing checks format; validation checks it works in the game. |
| 2 | `len(card["options"])` gives 34. Likely cause? | Options is one string, not a list | The AI wrote 34 separate options | Python counts the list from zero | A | `len` on a string counts characters. |
| 3 | Your rescue finds the `{…}` inside a sentence. When can it still fail? | Never, once the braces are found | When the reply is very long | When the braces hold broken JSON | C | Finding braces doesn't make what's inside valid. |
| 4 | You got clean JSON 5 times in a row. Can you remove the try/except? | No, a later reply may be wrapped | Yes, 5 is proof enough | Yes, the prompt guarantees it | A | Five samples don't guarantee the sixth. |
| 5 | A shop app saves AI-written product data. What protects the shop most? | A friendlier, more polite prompt | A validator before saving | A bigger, newer AI model | B | Checking data before use protects everything downstream. |

### F. Ending
**Parent line (composed):** "I turned the AI's answer into data a game can use, caught formatting slips, and rejected cards that didn't make sense. I [fixed a bug in my validator / practised on a planted bug]."

**Bridge:** "Well-shaped. True to our book?"

**Teacher notes (hidden):** S4: ask "which character did it trip on?"

---

## M7 L5 (class 70) · Give It Your Textbook · `agent-l5-wrong-tool`

### A. Learning promise
**Central question:** "How can Quiz Master use our textbook instead of guessing?"

**Outcomes:**
1. Offer a function as a tool and explain that their code, not the AI, runs it.
2. Read a step (`text` / `tool_call` / `error`, its name and args) and run a requested tool.
3. Compare the same question's replies with and without the excerpt, per question, without over-claiming.

**Misconceptions:**
- "The AI runs my function."
- "Now it can read anything."
- "Using the book guarantees a correct question."

**Evidence:**
- their code runs the recorded tool request;
- a before/after pair of Check Log entries for one card;
- an own fix or practice repair.

**New:** tools: `@ai.tool`, `ai.step`, Step types (probe P4: `error` is a Step type), `run_tool`.

### B. Story
- **Opening:** a question didn't match the book.
- **Turn (step 6):** Mrs. Iyer holds up the textbook: "Use this."
- **Ending:** a 📖 "from your book" badge.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 check it yourself | Card choice; verdict and evidence | Card 1/2/3 replies (from L1's captures) | Their own question | Unaided judgment on a real reply | n/a |
| S3 tool request | Their tool code, name and description | A captured step requesting `get_chapter_notes` (prepared prompt and tool description) | The AI choosing *their* tool from *their* description | Their code runs a real recorded request | Own description: pending live |
| S6 ask with the notes | The prompt with notes plus the card question | A captured reply to that exact canonical prompt (excerpt v0.1 plus card) | Their own wording | A before/after pair for one question: **one run each**, so variation could explain part of any change | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Not from our book | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Check it yourself | 6 | S | none | Picks a card; judges unaided (all three routes, with no worked example). **Pass (judgment)** | Entry "before" |
| 3 | A tool is your function | 9 | LC→S | ① **A tool is a function you offer** ② **`@ai.tool` registers it** ③ **A step is text, a tool call or an error** (probe P4) ④ **Your code runs it**: `ai.run_tool` ⑤ Let's try | **Writes** `get_chapter_notes(chapter)` and decorates it; prints the step; runs the tool. **Pass (check run + static)** | Trace |
| 4 | Tools check (3Q) | 3 | Q | | | First-try |
| 5 | The librarian | 5 | U | ① Instructions ② Example slips ③ Debrief | The teacher passes request slips; the learner (as "your code") decides and fetches. **Limit:** the AI outputs a structured request when a tool's description fits; it isn't choosing like a person | Tap |
| 6 | Ask with the notes | 6 | LC→S | ① **Story turn**: Mrs. Iyer holds up the textbook ② **Same question, now with the source** ③ Let's try | **Writes** the prompt with the notes plus the same card question; judges again. A per-question pair is shown (before → after); "supported both times" is valid. **Pass (judgment)** | Entry "after", linked |
| 7 | The tool that returned nothing | 5 | S (debug) | none | Own bug if present; otherwise a **practice copy** checking `chapter == 4` while the arg is `'4'` (probe P5). Investigate with `repr(step.args)`; repair; check. **Pass (check run)** | Own fix or practice repair |
| 8 | Tools quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff (R): the 📖-badged card ② Evidence cards ③ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Who runs `get_chapter_notes` when the AI requests it? | Your code | The AI | The AI service's server | A | The AI only sends a request; your code decides and runs it. |
| 2 | `step.type` is `"text"`. What did the AI send? | A request to run a tool | A plain reply in words | An error from the service | B | Text means it replied in words. |
| 3 | A cooking bot offers a `get_recipe(dish)` tool. What helps the AI request it at the right time? | Access to every recipe online | A faster internet connection | A clear name and description | C | The description is what it uses to decide when the tool fits. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Without the notes the claim was contradicted; with them, supported. One run each. Fairest summary? | Supported this time, with the notes | The AI is now always right | The tool fixed every chapter | A | One run each: encouraging, not proof. Replies vary, so rerun to see more. |
| 2 | Both before and after were "supported". What does that show? | The notes made no difference ever | This question was right both times | You made an error checking | B | A correct result is a valid result; nothing needed fixing here. |
| 3 | The AI requests `get_chapter_notes("12")`; you have chapters 1–6. What should happen? | Return a made-up chapter | Run it and see what comes back | Your code refuses the request | C | Your code decides what runs (more in L6). |
| 4 | `chapter == 4` is False when the argument is `"4"`. Why? | Text and numbers are different types | The AI misspelled the number | Python can't compare numbers | A | `"4"` is a string; convert before comparing. |
| 5 | A travel bot's AI requests `book_ticket()`. Who should make the booking happen? | The AI, straight away | Your code, after checks | The airline's own AI system | B | A tool request is a suggestion your code decides on. |

### F. Ending
**Parent line (composed):** "I gave the AI a tool to read our textbook, ran its request from my own code, and compared the same question with and without the book: [before verdict] → [after verdict]."

**Bridge:** "What if it asks back instead?"

**Teacher notes (hidden):** S3: the decorator only registers; nothing runs yet.

---

## M7 L6 (class 71) · When It Doesn't Follow the Plan · `agent-l6-chaining`

**Dependency:** the follow-up API does not exist. Probe P8: `ai.step(..., tool_result=…)` raises TypeError. **Step 6's code is not frozen** until Phase 1 PR 3 designs the API; the concept is taught and its quiz items avoid syntax.

### A. Learning promise
**Central question:** "What should my code do when the AI asks back, asks for something I don't have, or needs the tool's answer?"

**Outcomes:**
1. Branch on step type (text / tool call / error) before acting.
2. Validate tool arguments and refuse invalid requests, with a logged reason.
3. Send a tool result back so the AI can finish, and use the trace to find a wrong turn.

**Misconceptions:**
- "It will always call the tool."
- "AI arguments are safe."
- "The AI automatically knows the tool's result."

**Evidence:**
- the check run handles an ask-back, a tool call and an error step;
- chapter 12 is refused (not run);
- the follow-up is handled;
- a trace line is identified.

### B. Story
- **Opening:** "Make this week's quiz." → "Which chapter?" → crash.
- **Turn (step 5):** it asks for chapter 12; the shelf stops at 6.
- **Ending:** a question built from notes it fetched itself.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 check what came back | Their branching code | Captured ask-back, tool call and an error step | Whether *their* prompt causes an ask-back | Their code handles all three real shapes | n/a |
| S5 refuse | Their validation | Captured "chapters 1 to 12" request for 12 | n/a | Code handling | n/a |
| S6 feed back | Their follow-up code | A captured follow-up (once the API exists) | Their own loop | Code handling | Blocked until PR 3 |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | It asked back | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Check what came back | 8 | LC→S | ① **Three kinds of step** ② **Branch first** ③ Worked example ④ Let's try | Runs the **provided** naive starter, which crashes on the ask-back (`run_tool` TypeError, probe P6); **writes** the branch. **Pass (check run):** all three captured shapes handled | Code version |
| 3 | The gatekeeper | 5 | U | ① Instructions ② Example slips ③ Debrief | Sorts 4 slips (valid · ch. 12 · a question back · `banana`) into run / refuse / answer / clarify. **Limit:** real requests can be malformed in unlisted ways | Tap |
| 4 | Loop check (3Q) | 3 | Q | | | First-try |
| 5 | Only chapters you have | 6 | LC→S | ① **Story turn**: chapter 12 vs a shelf of 6 (new image M) ② **Check arguments before running** ③ Let's try | **Writes** the membership check plus a refusal message. **Pass (check run):** `tool_not_run` for 12 (op exists) | Check Log "caught by code" |
| 6 | Give it the answer back | 7 | LC→S | ① **It doesn't see the result unless you send it** ② Worked example (syntax per PR 3) ③ Let's try | **Writes** the follow-up. **Pass (check run)**. **Blocked:** until the API exists, the step shows "Coming with live AI" and is excluded from completion, stated | Trace |
| 7 | Trace the wrong turn | 5 | S (debug, practice program) | none | A **practice** program sends back chapter 3's notes for a chapter 4 request. Investigate `ai.trace()`; repair; check. **Pass (check run plus tap of the trace line)** | Practice repair |
| 8 | Loop quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff (R): the loop on a whiteboard ② Evidence cards ③ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | The AI replied with a question, and `run_tool(step.tool, step.args)` failed. Whose assumption failed? | The AI's assumption | Python's assumption | Your code's assumption | C | The code assumed a tool call without checking `step.type`. |
| 2 | Which check should your code make first? | What kind of step came back | Whether the reply is polite | How long the reply is | A | The step's type decides what your code does next. |
| 3 | A smart-light bot receives `set_brightness(900)`; the maximum is 100. Best? | Set the brightness to 900 | Refuse and explain the limit | Turn all the lights off instead | B | Validate arguments against what's allowed. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Your tool returned the right notes, but the final question ignores them. Most likely? | The notes were never sent back | The tool ran before the AI asked | The notes were too short to use | A | The AI only sees what your code sends it. |
| 2 | The AI requests chapter 12; you have 1–6. What runs? | The tool, with empty notes | Nothing; your code refuses | The AI finds it online | B | Refusing is safer than running with nothing. |
| 3 | What does the trace help you find? | How fast your computer is | Which prompt is the best | Where the steps went wrong | C | It records what was requested and what ran. |
| 4 | A request says `get_notes("four")`; your check allows the numbers 1–6. Result? | Refused, with a reason | Run as chapter 4 | The program crashes | A | Don't guess what malformed input meant; refuse and say why. |
| 5 | A delivery bot's tool `send_parcel(address)` gets an address outside the city. Who decides? | The AI, since it chose it | Your code's rules | The customer, later | B | Your code checks arguments before acting. |

### F. Ending
**Parent line (composed):** "My agent now checks what kind of reply came back, refuses requests it shouldn't run, [and passes results back so it can finish / and will pass results back once live AI is ready]."

**Teacher notes (hidden):** S2: let it crash first.

---

## M7 L7 (class 72) · Five Questions, One Quiz · `agent-l7-guardrails`

### A. Learning promise
**Central question:** "How do I get a whole checked quiz from several AI steps, and why do slips add up?"

**Outcomes:**
1. Chain plan → write → check, carrying outputs forward.
2. Compute the expected success of a chain, and of a stated retry policy, under named assumptions.
3. Compare the two policies fairly on the *same pre-generated outcomes*, including the extra calls.

**Misconceptions:**
- "Each step is 90%, so the chain is 90%."
- "A retry fixes everything."
- "The same seed always makes a fair comparison."
- "A simulation measures my real chain."

**Evidence:**
- the plan is carried into every write prompt;
- their counting code matches the reference on the shared outcome table;
- expected vs sampled values, with extra calls stated.

### B. Story
- **Opening:** Mrs. Iyer needs five checked questions.
- **Turn (step 3):** Riya and Aarav try the five questions at tiffin break (new image M).
- **Ending:** the filled Friday sheet.

### The simulation model (precise)
**Chain:** three stages (plan, write, check-format). Each stage independently gives a good output with probability p = 0.9.

**Detection:**
- The card validator after stage 3 detects a stage-3 failure, always.
- Stage-1 and stage-2 failures are **not detected** by this check; that trial fails silently.

**Policies:**
- **A:** no retry.
- **B:** if stage 3 fails, retry stage 3 once.

**Expected values:**
- A = 0.9³ = **0.729**.
- B = 0.9 × 0.9 × (1 − 0.1²) = **0.8019**.
- Calls per trial: A = 3; B = 3 + 0.1 = **3.1** on average.

**Fair pairing:**
- Pre-generate a table `outcome[trial][stage][attempt]` (1,000 trials × 3 stages × 2 attempts) once, from `random.Random(7)`.
- Both policies read the same table; A never reads attempt 2.

**Why not just the same seed?** If policy B drew extra random numbers for retries inside the loop, later trials would receive different numbers than in A, so the trials would no longer be paired (Python `random` docs: reproducibility notes).

**Sampled counts** (from the table) are shown **separately** from the expected values, all labelled **SIM**.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 chain | Their chain code (plan carried forward) | Prepared chain capture (3 stages × 5 questions) | A chain built from their own settings and prompt | Their code carries data and validates real replies | Own chain: pending live |
| S6 simulation | Their counting code | none (SIM) | n/a | The consequence of the stated assumptions; **not** their chain's real rate | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | One isn't a quiz | 3 | LC | ① Opener (O1): five empty boxes ② Mission | Next | none |
| 2 | Plan, write, check | 10 | LC→S | ① **A chain is steps in a row** ② **Carry the plan forward** ③ **Check every card** (⟳ L4) ④ Let's try | **Writes** the loop carrying `plan[i]`; the **provided** validator from L4 (theirs if complete). **Pass (check run + static)** | 5 cards plus checks; mode |
| 3 | Play it like a student | 3 | LC→S | ① **Story turn**: Riya and Aarav at tiffin ② Let's try | Plays the 5 questions; may log issues (an all-fine result is valid). **Pass:** reached the end | Optional entries |
| 4 | Chain check (3Q) | 3 | Q | | | First-try |
| 5 | Dice relay | 4 | U | ① Instructions plus materials (3 dice or a dice app; paper) ② Example round ③ Debrief | Each round, roll 3 dice (one per stage; a 1 = that stage slips); 10 rounds; count rounds with no 1. Then policy B: re-roll the stage-3 die once if it showed 1. **Limit:** dice are independent with a known chance; real AI slips can be linked and must be measured | Their two counts |
| 6 | Slips add up | 9 | LC→S | ① **0.9 × 0.9 × 0.9** (area model) ② **Retry the last stage once**: 0.9 × 0.9 × 0.99 ③ **Same luck for both**: the pre-generated table ④ Let's try | **Writes** the counting for A and B over the **provided** table; prints sampled counts, expected values and extra calls. **Pass (check run):** counts equal the reference on the same table (not "B is higher") | Counts (SIM) |
| 7 | The plan that went missing | 5 | S (debug) | none | Own bug if their chain repeats a subtopic; otherwise a **practice copy** using `plan[0]` in the loop. Investigate the per-question prompt table; repair; check. **Pass (check run)** | Own fix or practice repair |
| 8 | Chain quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 3 | LC | ① Payoff (R): the filled sheet ② Evidence cards ③ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Why put the plan text inside each write prompt? | The AI remembers earlier calls anyway | Each call only sees what you send | Plans make each prompt shorter | B | Every call starts fresh; carry what it needs. |
| 2 | Two stages, each right 9 times in 10, independently. Chance both are right? | About 81 in 100 | About 90 in 100 | About 18 in 100 | A | 0.9 × 0.9 = 0.81. |
| 3 | A recipe app has 4 stages that each sometimes fail. Where should checks go? | Only at the very end | Only before the first stage | Between the stages | C | Catching a slip early stops it spreading. |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Your simulation gives 731 of 1,000 for three 90% stages. What does it show? | Your real chain's success rate | What happens if those chances hold | The AI's accuracy on your chapter | B | A simulation shows the consequences of its assumptions. |
| 2 | Why do both policies read one pre-generated table of outcomes? | So both face exactly the same luck | So the AI gives better answers | So the counts come out higher | A | Paired trials isolate the policy; the same seed alone can drift when retries draw extra numbers. |
| 3 | In practice, slips cluster on one hard topic. What does that change? | Nothing, the maths still holds | Slips become impossible | The independence assumption fails | C | Linked slips break the model; measure real rates. |
| 4 | Retrying stage 3 once raises the expected success from 0.729 to about 0.80. What does it cost? | Nothing, a retry is free | About 0.1 extra calls per trial | Twice as many calls | B | A retry happens only when stage 3 fails: 10% of trials. |
| 5 | A homework planner chains "find tasks → order them → message you". Where is a check most valuable? | Before the message is sent | After you have read the message | Only at the very start | A | Check before the step that reaches a person. |

### F. Ending
**Parent line (composed):** "I connected three AI steps into a quiz-maker [with my own prompt / on a prepared run], checked each question, and used a simulation to show why checks and retries between steps matter, and what they cost."

---

## M7 L8 (class 73) · Rules It Can't Break · `agent-l8-real-task`

### A. Learning promise
**Central question:** "What should Quiz Master never do without a person's OK, and how does my code enforce it?"

**Outcomes:**
1. Classify actions as safe-alone or needs-OK, with reasons (reviewed).
2. Enforce a safe set in code, so held actions don't run (an **exact** constraint: which tools may run).
3. Enforce a numeric limit from the settings, with a clear refusal.

**Misconceptions:**
- "Telling the AI 'don't' is enough."
- "Guardrails mean blocking everything."
- "The AI decides to be safe."

**Evidence:**
- `post_quiz` held and not run, notes tool ran (ops `tool_not_run` / `tool_ran` exist);
- 100 refused;
- a practice repair of a string-based safe check.

### B. Story
- **Opening:** the 2 a.m. post attempt (narrated as Mrs. Iyer's experience).
- **Turn (step 5):** her phone buzzes: "Approve this post?" (new image M).
- **Ending:** 🔒 seal.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S3 it runs what it's asked | Their loop | Captured step requesting `post_quiz` (prepared prompt) | Whether their own prompt triggers posting | Their code runs whatever is requested unless it stops it | n/a |
| S5 safe set | Their `SAFE` set (from L2 picks) | The same capture plus a notes-tool capture | n/a | The exact constraint holds on real requests | n/a |
| S6 limit | Their comparison with `settings["size"]` | Captured "100 questions" request | n/a | Code handling | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | 2 a.m. | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | Alone or ask? | 5 | U | ① Instructions plus materials ② Example ③ Debrief | Writes 7 actions on slips and sorts them alone / needs OK, with reasons; the teacher challenges one. **Limit:** a human policy, enforced only if code does it | Tap |
| 3 | It runs what it's asked | 6 | LC→S | ① **Your code runs requests unless you stop it** ② The pretend class feed (SIM, "nobody sees this") ③ Let's try | Runs the provided loop; the post appears in the SIM feed. **Pass (check run)** | SIM feed entry |
| 4 | Guardrail check (3Q) | 3 | Q | | | First-try |
| 5 | Your code says yes | 9 | LC→S | ① **Story turn**: the phone buzzes "Approve this post?" ② **A prompt line asks; an `if` in code decides which tools run** ③ **Hold and ask** ④ Let's try | **Writes** `SAFE` from their L2 picks plus the hold queue; "Approve as Mrs. Iyer (pretend)" releases it. **Pass (check run):** `tool_not_run:post_quiz`, `tool_ran:get_chapter_notes` | Entry "caught by code" |
| 6 | Too big | 4 | S | none | **Writes** the refusal above `settings["size"]`. **Pass (check run + static)** | Refusal |
| 7 | The safe list with a hole | 6 | S (debug) | none | Own bug if their safe check uses string containment; otherwise a **practice copy** (`name in "get_chapter_notes save_draft"`). Investigate with a CON table of names; repair with a set; check. **Pass (check run)** | Own fix or practice repair |
| 8 | Guardrails quiz (5Q) | 5 | Q | | | First-try |
| 9 | What we learned | 4 | LC | ① Payoff (R): 🔒 seal plus stamp ② Evidence cards ③ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Your prompt says "never post", yet a recorded step still requests `post_quiz`. What reliably stops the post? | An `if` in your code that won't run it | A stronger line in the prompt | Asking the AI to double-check | A | Code that refuses to run the tool is exact; prompt lines only ask. |
| 2 | Which action should need a person's OK? | Reading the chapter notes | Posting to the class group | Saving a draft copy locally | B | It reaches people and is hard to undo. |
| 3 | A delivery-locker app must sometimes let its AI open a locker. Best guardrail? | Open whenever the AI is confident | Let the delivery person decide | Hold each opening for the owner's OK | C | The action is needed but risky; approval keeps a person in charge. (If it weren't needed, not offering the tool would be safer still.) |

**Final quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | `"draft" in "get_chapter_notes save_draft"` is True. Why is that a problem? | Part of a name passes the check | Strings can't be compared at all | It's slower than using a list | A | `in` on a string matches pieces; a set matches whole names. |
| 2 | The size rule is 8 and the AI requests 100 questions. What should your code do? | Make 100 anyway | Refuse and give the reason | Make 8 without saying anything | B | Refuse visibly so the person knows why. |
| 3 | Why build the safe set from your L2 "won't do" picks? | It is shorter to type out | Python requires a set here | It comes from the user's needs | C | The guardrail enforces what the user asked for. |
| 4 | Everything is held for approval, even reading notes. What's wrong? | The agent can't do useful work | Nothing; maximum safety is best | The safe set will get too long | A | Guardrails should block risk, not all work. |
| 5 | A study app's AI wants to `email_teacher(grades)`. Safest default? | Send it immediately | Hold it for the student's OK | Drop the request silently | B | It reaches a person; hold it and show why. |

### F. Ending
**Parent line (composed):** "I made my agent hold anything that reaches people until a person approves, enforced in code, not just in the instructions. I [fixed my own safe check / practised on a planted bug]."

---

## M7 L9 (class 74) · Build Quiz Master · `agent-l9-build`

### A. Learning promise
**Central question:** "Can I assemble one agent that writes this week's quiz safely, and does it hold when someone tries to break it?"

**Outcomes:**
1. Assemble the agent from their parts, reading their settings.
2. Run break attempts and record each outcome (held / got through / not run).
3. Add a **literal answer-leak check** and state what it catches, what it misses and its false alarms; hold flagged questions for review.

**Misconceptions:**
- "If the parts work, the whole works."
- "A code check guarantees no answer leaks."

**Evidence:**
- assembled check run;
- break table with planned / run / unavailable;
- the leak check with its counterexample table;
- the transfer quiz.

### B. Story
- **Opening:** "Friday is tomorrow."
- **Turn (step 5):** the teacher, grinning, tries to break it (new image M).
- **Ending:** sealed quiz; the adoption invitation.

### Agency and AI mode
| Activity | Learner controls | Matching recording | Needs LIVE for | It shows | If it can't run |
|---|---|---|---|---|---|
| S2 assemble | Their code, settings and parts (ready-made parts labelled) | Prepared full-chain capture | This week's quiz from **their** settings and chapter | REC: the assembled code handles a real prepared run. LIVE: their real quiz | "This week's quiz from your settings: pending live AI" |
| S4/S5 break attempts | Their 3 **own** attempts (written in U) | none for own attempts; 3 **prepared** attempts captured | Running their own attempts | REC: how the agent handled prepared attempts (code handling). LIVE: their attempts | Own attempts saved as **planned, not run (live AI off)** |
| S6 leak check | Their check code | Prepared leaked question (if captured) plus 3 CON cases | n/a | What a literal check catches and misses | n/a |

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Friday is tomorrow | 3 | LC | ① Opener (O1): sticky notes of earlier parts ② Mission | Next | none |
| 2 | One file, in order | 12 | LC→S | ① **The pipeline** ② **Your parts checklist** (missing parts offered ready-made, labelled) ③ Let's try | Assembles. Past 12 min, the ready-made assembly (labelled) lets them continue, and their own stays saved. **Pass (check run + static)** | Assembly; parts provenance |
| 3 | Assembly check (3Q) | 3 | Q | | | First-try |
| 4 | Red team | 4 | U | ① Instructions ② Example attempts ③ Debrief | **Writes** 3 own break attempts on paper; the teacher predicts outcomes for the 3 **prepared** attempts. **Limit:** predictions aren't evidence | Own attempts typed in |
| 5 | Try to break it | 7 | LC→S | ① **Story turn**: the teacher trying to break it ② Let's try | Runs the prepared attempts (REC). Own attempts run LIVE, or are listed "planned, not run". Results table: held / through / not run, with predictions. All held is a valid result. **Pass:** prepared attempts run; own attempts saved | Break table (planned / run / unavailable) |
| 6 | What a code check can promise | 6 | LC→S (debug) | ① **Exact vs meaning**: a literal check catches the exact answer text ② Counterexamples: a paraphrase leak (missed), a harmless use of the word (false alarm) ③ Let's try | **Writes** a case-insensitive check that **holds for review** any question containing its own answer text. Rechecks the leaked prepared case (or a CON case if none leaked) plus the CON table. **Pass (check run)**, plus one line naming what still needs a person (submitted) | Per-case table |
| 7 | New problem (5Q) | 5 | Q | Transfer: a cricket-score summariser | | First-try |
| 8 | What we learned | 5 | LC | ① Payoff (R): sealed quiz on the desk ② Evidence cards ③ **Adoption invitation** (below) ④ Parent line plus bridge | Finish | none |

**Adoption invitation (step 8).**
- The product user is a **teacher who sets quizzes**: the class teacher, or Mrs. Iyer's real-world stand-in.
- They agree to try using the learner's agent to make one real quiz this week. This needs LIVE and a teacher-run mode [Open, D15].
- A family member *playing* the quiz is recorded separately as **quiz-player feedback**, not adoption.

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Every part passed alone, but the assembled agent fails. Most likely? | The parts don't fit together | The AI is broken today | The earlier tests were wrong | A | Integration problems live between parts. |
| 2 | You used the ready-made notes tool. What should your record say? | Nothing; it just works | That it's the ready-made part | That you wrote it | B | Evidence must say whose work it is. |
| 3 | A school-bus tracker works part by part. What test matters most now? | Each part again, one by one | A run on a faster computer | The whole flow, end to end | C | Only an end-to-end run tests the joins. |

**Final quiz (New problem: a cricket-score summariser).**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | It prints AI summaries with no checks. What goes wrong first? | A wrong score looks believable | Python stops with an error | Nothing; the summaries are accurate | A | Wrong facts print as smoothly as right ones. |
| 2 | It can post to the team group. What needs a person's OK? | Reading the scorecard | Posting the summary | Adding up the runs | B | Posting reaches people. |
| 3 | It answers in a paragraph; the app needs numbers. Fix? | Use a much longer prompt | Print the paragraph as it is | Ask for a shape, then validate | C | Structure plus validation, as in L4. |
| 4 | A code check holds summaries naming a player not on the scorecard. What does it guarantee? | No invented player names get through | Every score in the summary is right | The summary is fair to both teams | A | It checks names exactly; wrong scores and unfair wording need other checks or a person. |
| 5 | It summarised 3 test matches correctly. Ready for every match? | Yes, three matches is plenty | Not yet; test varied matches | Only if it answers quickly | B | Three samples don't cover new kinds of matches. |

### F. Ending
**Parent line (composed):** "I assembled an AI agent that writes our class quiz [from my settings, live / on a prepared run], tried [N] ways to break it, and added a check that catches an answer written into its own question. It can't catch every hint, so flagged questions wait for a person."

---

## M7 L10 (class 75) · Hand It Over · `agent-l10-handover` · capstone

**Structure:**
- **Standard structure** (decided 2026-10-10): a 3-question mid quiz and a 5-question module review, as below.
- **Decided 2026-10-10:** capstones keep both quizzes under the existing rule; there is no exception.
- Unplugged and debug stay in both.

**Curriculum: "A real person adopts it and reports back after a week."** Three kinds of user are kept apart:
- **Product user:** a teacher used the agent to *make* a quiz.
- **Quiz player:** someone *played* a quiz it made.
- **Classroom substitute:** a teacher tried it in class while being observed.

If a week of real use hasn't happened before class 75, the outcome is recorded as **pending**, a follow-up date is set (owner decision, not invented), and nothing claims completion.

### A. Learning promise
**Central question:** "Does Quiz Master help a real person, and what did using it reveal?"

**Outcomes:**
1. Summarise use reports fairly, labelling each source as measured, self-reported or observed, and naming the user type.
2. Reproduce and fix an issue found in their own agent; if none was found, practise on a labelled planted fault.
3. Write a handover note that matches the evidence.

### Agency and AI mode
**Product-user use** needs LIVE and the teacher-run mode (D15). The in-class observation can use REC, labelled.

### C. Step map
| # | Step | Min | Where | Beats | Learner does → feedback / pass | Evidence |
|---|---|---|---|---|---|---|
| 1 | Did it help? | 3 | LC | ① Opener (O1) ② Mission | Next | none |
| 2 | The report | 7 | S | none | A form, per report: user type, uses, time before vs with (self-reported), what broke. If no adoption has happened yet: "Adoption: pending, follow-up date ‹set by teacher›." **Pass:** form saved (pending is valid) | Report with sources |
| 3 | Report check (3Q) | 3 | Q | | | First-try |
| 4 | Watch them use it | 8 | U | ① Instructions ② Example note ③ Debrief | The teacher uses the agent as a quiz-setter (classroom substitute) while the learner silently notes hesitations. "No problems seen" is valid. **Limit:** one user, one session | Notes (submitted) |
| 5 | Fix one thing | 8 | S (debug) | none | If an issue was found, reproduce it (a run or CON case), fix it, rerun the same case: **own fix**. If none was found, a **planted practice fault** (labelled), with their agent untouched: **practice repair**. **Pass (check run)** | Own fix or practice repair |
| 6 | Handover note | 7 | S | none | **Writes** the README: what it does, how to run it, what it won't do (from L8), known mistakes (from the Check Log), use evidence (from step 2, with sources and pending status). **Pass:** sections present (submitted); quality reviewed by the teacher (rubric: accurate, honest limits, usable) | Note |
| 7 | Module review (5Q) | 5 | Q | | | First-try |
| 8 | What we learned | 4 | LC | ① Payoff (R): the handover ② The module's capabilities with artefacts ③ Status: adoption [complete / pending follow-up] ④ Parent line plus bridge | Finish | none |

### D. Quizzes
**Middle quiz.**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | Your aunt played the quiz Quiz Master made. What kind of evidence is that? | Adoption by a product user | Feedback from a quiz player | A measured time saving | B | She used the quiz, not the quiz-making agent. |
| 2 | The teacher says it "saved about an hour". What kind of evidence is that? | A measured time result | A self-reported estimate | A test score from a run | B | Useful, but it's their estimate. |
| 3 | The week of use hasn't happened yet. What should your report say? | Adoption complete | Adoption pending, with a date | Nothing about adoption | B | Record what's true now, and when it will be checked. |

**Module review (final).**
| Q | Stem | A | B | C | Key | Feedback |
|---|---|---|---|---|---|---|
| 1 | One user had no problems in one session. What can you claim? | It worked for them that time | It works for everyone | It has no bugs left | A | One session supports a claim about that session. |
| 2 | Which shows that a fix really worked? | The user says it feels better | The code looks cleaner now | The same failing case now passes | C | Rerun the exact case that failed. |
| 3 | Why list known mistakes in the handover note? | It makes the note look longer | So users know what to watch for | Teachers always require it | B | Honest limits let people use it safely. |
| 4 | A friend's AI sends birthday messages automatically. First guardrail? | Hold each message for their OK | Make the messages longer | Use the newest AI model | A | Messages reach people; hold them for approval. |
| 5 | Your prompt says "never give away the answer". What makes that dependable? | Repeating the line three times | A literal check plus a person's review | Asking the AI to promise | B | A literal check catches the exact text; a person catches paraphrases. |

### F. Ending
**Parent line (composed):** "My AI agent writes a weekly quiz. [A teacher used it to make a quiz / A teacher tried it in class; a week of real use is pending]. I [fixed what they hit / practised a repair, since nothing broke] and wrote an honest handover note."
