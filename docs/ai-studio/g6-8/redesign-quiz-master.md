# Grades 6-8 AI Studio, rebuilt for kids: "Quiz Master" (v2.1, **signed off by Suneet 2026-10-08**)

Modules 7 and 8 of the Grades 6-8 curriculum (classes 66-85): **Build an AI Agent** and **AI Inside Your
Product**. Written 2026-10-08 from a played review of production `d2d8cf73` (`played-audit-2026-10-08.md`,
`teardown-2026-10-08.md`). This replaces the 20 lessons in place, in the same lesson ids.

**v2.1** applies the three plan reviews, Suneet's answers (`update-plan.md` §8-§9), and two more reviews (a
parent-and-fit review and a sign-off audit, 2026-10-08). **Sign-off asks for three
things only:**
1. the curriculum map (Part A);
2. the variety table (Part B, top);
3. the 18 lessons plus 2 placeholders (Part B).

The engineering list (Part C) is for information.

**The owner's verdict this answers:** "the lessons you made were for engineers, it needs to be for kids."

## Decisions (Suneet, 2026-10-08)
1. **Live AI:** every model call in a lesson is live. Recordings are used only for the automatic step checks and
   for labelled fallbacks (a surprise that didn't happen, "Live AI off", a used-up budget). Never presented as live.
   **Under-13s may use it**, because parents want it.
2. **One frozen build, Quiz Master.** The child picks a chapter, so quality, story and teacher comfort stay
   controlled, and it ends in a working capstone.
3. **Modules 3-6 of the band are assumed done:** functions, files, JSON, try/except, APIs, `await`, HTML/CSS/JS.
4. **Child safety:**
   - a safety filter on every prompt, pasted note and reply;
   - **teachers can see every prompt and reply**;
   - off-topic asks get "let's stay on your quiz".
5. **Mostly 1:1 classes.** A second-person moment is done with the teacher, or with a classmate in a group class.
6. **Chapter notes:** three ready chapters (Science, Maths, Social Science), written and proven **before** the
   build. The child may also paste notes from their own textbook.
7. **Cost:** lesson AI is free to the child, under its own budget.
8. **No printables.** The settings, About panel and report card live inside Quiz Master.
9. **Lesson ids are kept.** The new lessons fill the 20 existing ids in order (new M7 L2 lives in
   `agent-l2-structure`), with new task ids and file names inside them.
10. **Art:** coded figures in every teaching step, plus one painted opening picture and a thumbnail per lesson.
11. **One paid group for both modules,** so the child's work carries from M7 into M8.
12. **No mascot for Grades 6-8** (recorded preference: "a character patronises them").
13. **Teacher notes are written but never shown:** 1-2 lines per teacher moment, in a field nothing renders,
    because teachers share their screens.
14. **L10 of each module is a placeholder** for the separate portfolio feature.
15. **Step-dot skipping is allowed.**

**The curriculum's promises** (Grades 6-8 PDF, p.5-6):
- M7 ships "an agent that automates a real task and saves somebody real time each week". Its ship day is "A real
  person adopts it and reports back after a week".
- M8 ships "their own app with a working AI feature, and a test that proves it behaves". Its ship day is "The
  feature, plus the evaluation results".

---

## Part A · The rules every lesson follows

### The build: Quiz Master
**Quiz Master is an AI that helps you set the paper:** it writes a weekly quiz from a textbook chapter, quizzes that
your friends (and family) play, then lives inside a quiz game with an AI that explains wrong answers.
- **The child is the quiz-setter, not the quiz-taker.** The quiz is for friends, a younger sibling or a parent.
  This avoids the feel of more homework.
- **What makes it more than "a quiz app"** (a phrase the band's own sales pitch uses for the old, low bar): Quiz
  Master **reads the textbook instead of guessing, asks before it acts, and publishes its own accuracy, cost and
  known mistakes.** Every finish screen leads with that evidence.
- **Module 7 builds the agent.** It reads the chapter notes, writes questions in a shape a game can use, checks
  them, and never publishes without the teacher's OK. By L9 it writes this week's quiz, checked and held for OK.
- **Module 8 puts it inside a web page** (Module 4 skills) with one AI feature, **"Why was I wrong?"**, plus a
  **report card** built from the child's own test runs. By L9 the game and its report card work in the workspace.
- **Why this build:**
  - it saves somebody real time each week (the quiz is written for them);
  - every M7 and M8 curriculum topic is needed to make it work;
  - it lives in an Indian 11-14-year-old's actual week;
  - a teacher is happy to see it in class;
  - the child can show it to a friend.

**Part A closes** (module-wide findings): S-01 (story), S-02 (world), M-04 (words), M-05 (hands-on time), M-06
(card lines), M-07 (fair gates), M-08 (reply stays on screen, Part C), M-09 (variety), M-10 (quick checks).

### The capstone is a portfolio piece (L10 of each module is a placeholder)
The portfolio is a separate, global product feature: a project portfolio the student builds year on year and can
share, for example with a college application. M7 L10 and M8 L10 are built when it lands. L1-L9 of both modules
work without it.

**What the portfolio receives:**
| Module | Capstone | Contains | Proof it works |
|---|---|---|---|
| M7 | **Quiz Master (agent)** | the agent code, its chapter, this week's quiz (playable), its rules and teacher-OK rule, the Mistake Log | someone played the quiz: their score and one line of feedback |
| M8 | **Quiz Master Game** | the quiz web page with "Why was I wrong?" | the report card from the child's own runs: tested on, score, wobble, ₹, seconds, known mistakes |

### The five ideas (in a 12-year-old's words)
1. **AI gives a different answer every time, and it never tells you when it's wrong.** So I check.
2. **AI talks in sentences. My code needs exact data.** So I ask for a shape, and I check the shape.
3. **AI only knows what it was trained on, and only does what I give it tools for.** I decide what it may do alone.
4. **I don't trust it until I've tested it on real examples, more than once.**
5. **Every AI call costs money, takes time and can fail.** My app needs a plan B.

M7 meets ideas 1-3 as problems the child fixes. M8 meets 4-5, and uses 1-3 again inside a real app.

### Curriculum map: every bullet of PDF p.5-6, and the lesson that delivers it
| Curriculum bullet | Lesson | In Quiz Master |
|---|---|---|
| M7 Calling a model from code | **M7 L1** | Ask for a quiz question about your chapter, live; ask again |
| M7 Structure | **M7 L3** | The question must come back as JSON with 4 options, or the game card can't show it |
| M7 Prompts inside a program | **M7 L4** | The prompt is the quiz's recipe; sharpen it one rule at a time |
| M7 Tools | **M7 L5-L6** | A tool that reads your chapter notes (L5); handle a reply that asks back or wants a chapter you don't have (L6) |
| M7 Chaining | **M7 L7** | Plan the quiz, write 5 questions, check each one |
| M7 Guardrails | **M7 L8** | A safe list, a teacher-OK rule, and a limit taken from your own settings |
| M7 Ship day | **M7 L2 + L9 + M8 L1** (adoption itself: L10 placeholder) | L2: who it's for and what they need. L9: this week's quiz, built and checked; a parent or another adult at home plays it (a one-play proxy). M8 L1 reports back. **A real person adopting it for a week is L10, built with the portfolio feature** |
| M8 Choosing the feature | **M8 L1** | "Why was I wrong?" (a job) vs an AI chat box (decoration). The feature is frozen; the child judges the options and kills two with reasons |
| M8 Designing the interaction | **M8 L2-L3** | The AI goes into their quiz page (L2); waiting, wrong and failed screens (L3) |
| M8 Evaluating | **M8 L4-L6** | Tests from their chapter, run live (L4); marked four ways (L5); run three times (L6) |
| M8 Cost and speed | **M8 L7** | ₹ and seconds per explanation, measured from their own runs; a cache |
| M8 When it fails | **M8 L8** | AI down → the textbook line; odd reply → caught; too slow → time limit |
| M8 Ship day | **M8 L9** (+ L10 placeholder) | The report card, built from their own numbers |

### The story
**Mrs. Iyer, the class teacher** (the name changes with the chapter's subject), spends Thursday evenings writing
Friday's revision quiz. The child builds Quiz Master to give her that hour back, then turns it into a game.
- Every lesson opens with **the problem**, told as something that happened to Quiz Master ("Mrs. Iyer tried it:
  question 3 had two right answers!"), with a painted opening picture. When a lesson's first step is hands-on, the
  opening is that step's header (picture + the problem line), marked "Opening +" in its table.
- Every lesson ends with Quiz Master visibly better, or with a new line on the **Mistake Log**.
- **No mascot.** The voice on screen is plain and direct, like a good older student talking to a peer: short
  sentences, no baby talk, light on emoji.

### The Mistake Log (the spine)
The child keeps a list of **what Quiz Master got wrong**, from M7 L1 to M8 L9.
- **One entry:** the AI's real output, what was wrong (wrong answer, two right options, made-up fact, broken JSON,
  gave the answer away, too hard), and a status: 🤔 **still happens** · ✅ **fixed** (in which lesson) · 🛡️
  **caught** (the code now detects it).
- **Added by the child** with one tap, whenever a live run shows a mistake. Some steps need an entry to pass.
- **Always visible** as a header chip ("📓 4").
- **It becomes the report card's "known mistakes"** in M8 L9. Nothing is retyped.

### Surprises are designed, not hoped for
- **Each lesson's surprise is proven** by a harness on the deployed staging route: at least 9 of 10 live runs, on
  each of the three ready chapters.
- **"Different" means a difference a child would notice:** a different fact or answer, not a reworded sentence.
- **When a live run doesn't show the surprise,** the screen says so honestly ("It got it right this time. Here is
  what it did on another run") and shows a labelled recorded example. The child is never told something happened
  when it didn't.
- **No slide or figure shows the surprise before the child's run.**

### Words
- **One new word per lesson at most,** explained in plain words where it first appears. Words the band already
  taught (function, loop, JSON, try/except, API, `await`) are used freely.
- **One name per thing:** "the AI" (never "the model" or "LLM"); "prompt"; "tool"; "test"; "score"; "Mistake Log";
  "report card"; "Quiz Master".
- **Never on a child's screen:** non-deterministic, dependency, regression, rubric, suite, eval, latency, unit cost,
  graceful degradation, blast radius, allow-list (say "safe list"), handover, stakeholder, spec, scope, repo, diff,
  artifact, status code, assertEqual.
- **Limits:** at most 150 words on a step; slide sentences ≤ 15 words; instructions ≤ 20. These cover everything
  the child reads: prose, code comments, error and feedback text, quiz text.
- **World:** Indian school life (class 7B, the Friday quiz, tiffin, the bus, exams, cricket). Money in ₹.

### Load per lesson
- **At most one new code surface per lesson** (for example: L5's tool and `ai.step` count as one surface,
  "tools"; the trace waits for L6).
- **At most about 4 free-text fields** per lesson. Choices are taps; words to look for are tapped from the textbook
  line, not typed.
- **Waiting:** a progress bar whenever a run takes over about 10 seconds; under about 5 minutes of waiting in a
  lesson.

### Time
Each class is 45 minutes:
- opening: 3 min;
- slides: 5 min at most;
- **hands-on: 30 min or more (65%+), timed in real-child play**;
- quick check: 4 min;
- finish: 2-3 min.

### Steps require the idea, and gates are fair
- **A code step passes only when the idea has happened in the child's run.** Each lesson lists its **gate reads**:
  - a **static** check (the code's shape);
  - the **check run** (the same code, re-run on a recorded reply);
  - a **probe** (web lessons: a hidden copy of the child's page is run with a recorded reply, and the gate checks
    what renders).

  Never the live reply alone. When the check run's reply differs from what the child saw, it is shown, labelled.
- **Every required word is named on screen.** Correct work never fails on a hidden literal.
- **Every lesson plays to the end with "Live AI off"** (labelled recordings).

### Nothing breaks for a child who missed a lesson
Any lesson that needs earlier work (the chapter, the settings, the agent, the tests) offers **"Use the ready-made
Quiz Master"** for the same chapter. It never dead-ends.

### The right rail
The rail shows **the quiz preview** (the question cards the child's code produced, playable) or, on reading steps,
the steps list. In M8 it shows **their game page**. The preview is the reward for every run.

### The finish screen tells the truth
Every finish screen is built from the child's record: their questions, their Mistake Log, their score, their ₹
figure. **It leads with one line the child could screenshot:** what Quiz Master can do today that it couldn't
before ("Today Quiz Master learned to read my book"). A step the child skipped shows "Not done yet" with a button
back. (Step-dot navigation itself is allowed.)

### Quick checks
2-3 questions, all of which must be answered. **Each question has 3 options, one of them a real misconception
(never a throwaway),** and each wrong option gets its own feedback. The teacher sees the first-try score. Questions
are about Quiz Master, **except the "New problem" step at the end of each module (M7 L9, M8 L9):** 3 questions
about an AI program the child has never seen (a cricket-score summariser; a homework-helper app), one per idea.
That is where transfer is checked.

### Teacher moments and teacher notes
- A teacher moment appears on the child's screen as one short line ("Ask your teacher to try to break it").
- When the teacher needs to see or play the child's work, they use the lesson's teacher preview or the child's
  shared screen. No teacher console is built.
- **The teacher note is never on screen.** Each lesson lists a 1-2 line note per teacher moment, stored in the
  lesson file in `teacherNotesHidden`, which nothing renders. A platform feature will show them later.

### Figures
Every teaching step has one coded figure (plus the painted opener). The figures are named per step when each lesson
is authored against the approved template (update plan, Phase 3); this spec does not fix them.

### Language
Module 7 code is **Python** (the agent). Module 8 code is **JavaScript** in the child's game page (Module 4 skills);
the tests, markers, cost and cache code in M8 are JavaScript too.

### Variety: same frame, one new thing
**Measured on the old 20 lessons:**
- 9 used the identical skeleton "read → code → code → write a line";
- all 35 code steps were the same motion;
- the reward was always printed text.

**The rule:** every lesson keeps the frame (the problem → slides → hands-on → quick check → finish) and is checked
against the 12-point list:
1. hands;
2. thinking;
3. who with;
4. off-screen;
5. one surprise;
6. rhythm (no screen over about 15 minutes);
7. look;
8. a real choice;
9. challenge curve;
10. payoff;
11. same frame, one new thing;
12. practice in a new context.

**Each lesson is compared with its neighbours,** not only with its own row. Second-person and off-screen moments
appear only where they teach the idea better than a screen.

**The visible thread** is Quiz Master itself:
- the first question card (L1);
- 4 option buttons (L3);
- a "from your textbook" 📖 badge (L5);
- a 5-question quiz (L7);
- a 🔒 teacher-OK seal (L8);
- the finished quiz of the week (L9).

In M8 it becomes a game, and the report card fills in one line per lesson.

---

## Part B · The twenty lessons

**Step types:**
- **Opening:** the problem, with a painted picture and 2 slides.
- **Slides:** a concept, at most 3.
- **Build:** the child writes or changes their Quiz Master code and runs it live.
- **Play:** the child uses the quiz preview or their game.
- **Off-screen:** away from the code, with the teacher.
- **Check:** quick check.
- **Finish.**

**Every lesson also lists:**
- **Gate reads:** what each code step's check looks at (static code / check run).
- **Teacher notes (hidden):** stored in `teacherNotesHidden`, never shown.

### The variety table (sign-off item 2)
| Lesson | The problem | Centrepiece | Thinking | Who with | Off-screen | Surprise | Choice | Preview gains | Payoff |
|---|---|---|---|---|---|---|---|---|---|
| M7 L1 | "Can your code talk to an AI?" | First live call, then ask again | predict, compare | teacher runs the same prompt | — | Same question, different answers; then confidently wrong | the chapter | the first question card | their first 3 questions + first Mistake Log line |
| M7 L2 | "What does Mrs. Iyer actually need?" | Interview card → Quiz Master's rules | ask, decide | — (optional at home: a real teacher or friend) | optional home interview | One of her answers is not what the child guessed | which rules to keep | a name tag + rules chip | their own settings |
| M7 L3 | "The game can't read a paragraph!" | JSON crash → rescue → playable card | debug, fix | alone | — | The crash after "as JSON" | — | 4 option buttons | a question they can play |
| M7 L4 | "Too easy, and it gave the answer away." | Sharpen the prompt, one rule a run | experiment, compare | teacher reviews the prompt | 3 notes from the teacher | One added rule changes every question | which rules to add | a difficulty badge | before/after cards |
| M7 L5 | "It made up a fact!" | A tool that reads their chapter | build, verify | alone | — | Wrong without the tool, right with it | — | 📖 badge | a Mistake Log line turns ✅ |
| M7 L6 | "It asked me which chapter… then asked for one we don't have!" | Check what came back; read the trace | defend, predict | alone | — | It asks back; then wants Chapter 12 | what to say when it asks | — | 🛡️ "caught" entries |
| M7 L7 | "Can it write five?" | Plan → write → check chain + a simulation | build, measure | alone | — | Three good steps still slip 1 run in 4 | where to add a check | a 5-question quiz | a whole quiz + their own numbers |
| M7 L8 | "It almost posted at 2 a.m.!" | Safe list + teacher-OK + the limit from their settings | decide, defend | teacher: what should it never do alone? | a 3-minute list | It posts by itself | what goes on the safe list | 🔒 seal | their rules, enforced |
| M7 L9 | "Friday is tomorrow." | Assemble; try to break it; a new problem | assemble, test, transfer | **teacher watches and predicts** | take-home: a parent plays it | A break gets through: the answer leaks into the question | which break to fix | the finished quiz of the week | Quiz Master, working |
| M7 L10 | *(placeholder: portfolio feature)* | | | | | | | | |
| M8 L1 | "People played it. Make it a game." | Report back; job or decoration | judge, decide | teacher | (uses the take-home answer) | The chat box everyone likes is decoration here | kill two | the game page appears | their feature, with reasons |
| M8 L2 | "Put the AI in the game." | Wire "Why was I wrong?" into their page | build | alone | — | Their own wrong answer explained live | the explainer's voice | the explain panel | a game that explains |
| M8 L3 | "4 seconds, and it said something odd!" | Waiting / odd / failed screens | design, empathise | teacher plays it slowly | watching someone wait | Slow for real; and on a trap-fact question it contradicts the book | what the waiting line says | spinner + Report button | a polite game |
| M8 L4 | "Is the explanation actually right?" | Tests from their quiz, run live | choose, measure | alone | — | Their own test catches their AI contradicting the book | which words must appear | report card: "tested on" | their first score |
| M8 L5 | "Two checks disagree." | Hand-mark 3, then mark four ways | judge, compare | teacher: the "not the answer" quiz | — | The cheap check passes a wrong answer | which check per test | report card: "how it's marked" | a fairer score |
| M8 L6 | "Nothing changed and the score moved!" | 3 live runs, then their own change | measure, argue | teacher reads the tests | fresh eyes on the tests | The score moves with nothing changed | keep or reject | report card: "score and wobble" | a decision they can defend |
| M8 L7 | "What if the whole school used it?" | ₹ and seconds from their runs; a cache | estimate, optimise | alone | — | The second answer is instant and free | how many students, how often | a speed badge | their real ₹ number |
| M8 L8 | "The AI is down and the class is waiting!" | Three switches: down, odd, slow | defend, design | teacher calls the switches | the teacher's calls | The game still works with AI off | what offline mode shows | offline mode | a game that never strands a player |
| M8 L9 | "Would you trust a game that hides its mistakes?" | The report card fills itself; a new problem | reflect, explain, transfer | teacher reads it cold | the teacher's cold read | The card predicts a mistake, and the teacher hits exactly it | which mistakes to explain | the report card page | the report card |
| M8 L10 | *(placeholder: portfolio feature)* | | | | | | | | |

**What the table shows:**
- No two neighbouring lessons share a centrepiece.
- Second-person moments appear in 10 lessons, each where a second person teaches better.
- Every lesson has an engineered surprise, proven by the harness ("Surprise proof" in each lesson).
- The preview or the report card changes in 16 of 18 lessons.

---

### M7 L1 (66) · Ask It Anything · *id `agent-l1-full-command`*

- **Idea:** My code can talk to an AI. It answers differently every time, and it never says when it's wrong.
  **New word:** prompt.
- **The problem:** "Mrs. Iyer spends Thursday nights writing Friday's quiz. Could an AI help? First: can your code
  even talk to one?"
- **Callback:** "Fifty classes you wrote every line yourself. Today you call an AI from your own code."
- **Mistake Log:** opened. Its first entry is the child's own catch.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | The switch flips | Opening | Painted picture (Mrs. Iyer's desk at 10 p.m., a pile of papers) + 2 slides | Seen | *"Every Thursday, a new quiz."* · *"Today you call an AI from your own code."* |
| 2 | Pick your chapter | Play | Pick a ready chapter (Science, Maths, Social Science), or paste notes from their own textbook (filtered). The notes appear in the rail | A chapter chosen or notes pasted | *"Which chapter should Quiz Master quiz you on?"* |
| 3 | Your first call | Build (live) | Run the 3-line starter `answer = await ai.ask(...)` with their own question about the chapter. Change the question; run again | Two runs, two different prompts | *"Ask it anything about your chapter."* |
| 4 | Ask it again | Build (live) + teacher | Predict 👍 same / 👎 different. Loop the same prompt 3 times. The teacher runs the same prompt in their preview; both read their replies aloud | 3 replies to one prompt, printed `1:` `2:` `3:`; a prediction made | *"Same question, 3 times. Will the answers match?"* |
| 5 | Confidently wrong | Build (live) + Play | Ask the chapter's **trap question**. Compare the reply with the textbook line in the rail; tap ✅ right / ❌ wrong | A ❌ added to the Mistake Log (or the labelled example when it got it right) | *"Is it right? Check your book, not the AI."* |
| 6 | Quick check | Check | Q1 "The AI's answer was wrong. What did Python show?" (Nothing, it looked fine ✓ · A red error · A warning). Q2 "Why ask it twice?" (It can answer differently ✓ · It's broken · To save money) | Both | — |
| 7 | It talks | Finish | Their 3 questions and their Mistake Log line | — | Built from the record |

- **Gate reads:**
  - S3 and S4 are **static** (an awaited `ai.ask`, a loop of 3, a print per reply; a missing `await` fails with a
    plain reason) plus the **check run** (3 labelled lines).
  - S5 needs a Mistake Log entry or the labelled-example path.
- **Teacher notes (hidden):**
  - S4: run the same prompt in your preview before they reveal theirs; the point is that two screens disagree.
  - S5: if the AI got it right, show the labelled example and move on; don't let them hunt for an error.
- **Hands-on:** S2-S5, 30 of 45 min (67%).
- **Surprise proof:** 3 noticeably different replies (≥ 9/10); the trap question is missed without the notes
  (≥ 9/10 per chapter).
- **Closes:** A1-01, A1-02, A1-03, M-01, M-04.
- **Cut:** the 247-word "no status code for wrong" panel; the recording disclaimer.

---

### M7 L2 (67) · Who Is Quiz Master For? · *id `agent-l2-structure`*

- **Idea:** Before you build, find out what the person actually needs. **New word:** none.
- **The problem:** "We guessed what a good quiz is. Then we asked Mrs. Iyer, and she said something we never
  guessed."
- **Callback:** "Your AI wrote a question. Is it the question she needs?"
- **Mistake Log:** —

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Whose hour? | Opening | Painted picture + 2 slides | Seen | *"Whose hour are you giving back?"* |
| 2 | Guess first | Play | Before the interview, tap what they think Mrs. Iyer wants (size, difficulty, day) | Guesses tapped | *"Guess first. Then ask."* |
| 3 | Interview card | Play | Tap each of 4 questions; Mrs. Iyer's **scripted** answer appears. **One answer surprises:** "Start with one easy question, or the weak students give up", or "Never more than 8: the bell rings" (fixed per chapter) | All 4 asked; the guesses vs answers are shown side by side | Questions and answers, one line each |
| 4 | Quiz Master's rules | Build | Turn answers into rules with one tap each; they are written into `quiz_master.json`. Add one rule of their own | The file loads; at least one child-added rule | *"Your code reads this file every week."* |
| 5 | Not doing | Play | Pick 2 things Quiz Master will NOT do, from 5 cards (mark homework, post on its own, use the internet, show answers on the sheet, quiz other chapters) | 2 picked, each with a one-line reason | *"Saying no makes it trustworthy."* |
| 6 | Quick check | Check | Q1 "Who decides what makes a good quiz?" (The person who uses it ✓ · The AI · The coder). Q2 "Why write down what it won't do?" (So people can trust it ✓ · It's a rule of Python · To make it faster) | Both | — |
| 7 | Quiz Master has a job | Finish | Their rules card: chapter, size, first-question rule, "won't do". Optional this week: ask a real teacher or a friend the same 4 questions | — | Built from the record |

- **Used later:**
  - L4's prompt is built from these rules;
  - L8's safe list comes from their "won't do" picks, and L8's limit is their size rule;
  - L9 reads the whole file.
- **Gate reads:** S4 is **static** (the file parses; it has a child-added key).
- **Teacher notes (hidden):**
  - S3: let them ask in their own words first; the answers are on screen.
  - Homework (optional): ask a real teacher or a friend the same 4 questions.
- **Hands-on:** S2-S5, 30 of 45 min (67%).
- **Surprise proof:** none needed: the surprising answer is scripted per chapter.
- **Closes:** A8-01, A8-04, A8-05, M-06.
- **Cut:** "scope", "spec", the Agent Card PDF, the adult chore.

---

### M7 L3 (68) · Make It Game-Ready · *id `agent-l3-prompt-is-code`*

- **Idea:** AI talks in sentences. My game needs exact data, so I ask for a shape and check it. **New word:** none.
- **The problem:** "We put your question in the game. The game showed one long paragraph."
- **Callback:** "Your AI writes questions. Now a program has to use them."
- **Mistake Log:** "wrapped JSON", "answer not in the options".

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | A paragraph can't be a button | Opening | Painted picture (the game showing a paragraph) + 2 slides | Seen | *"A game needs a question and 4 options."* |
| 2 | Ask for JSON | Build (live) | Ask `ai.ask` for one question "as JSON" (`question`, `options`, `answer`); `json.loads` the reply. **It crashes** (wrapped in a friendly sentence or ``` fences) | Ran once; the crash seen | *"Run it. Read the error before you change anything."* |
| 3 | Rescue it | Build (live) | `try: json.loads(raw)` / `except json.JSONDecodeError:` → find the braces. The card fills in: a question + 4 tappable buttons | The parse succeeds, the card renders; bare `except:` is refused with a reason | *"Catch the error you mean, not every error."* |
| 4 | Is the answer an option? | Build + Play | Add `answer in options`; run 5 times; play one card | 5 runs checked; any failure goes on the Mistake Log | *"Checked ✅"* / *"Answer not in the options ❌"* |
| 5 | Quick check | Check | Q1 "The reply starts 'Sure! Here's your JSON:'. What does `json.loads` do?" (Crashes ✓ · Skips the words · Returns the words). Q2 "Why `except json.JSONDecodeError`, not `except:`?" (Other bugs still show ✓ · It's faster · Python needs it) | Both | — |
| 6 | Playable | Finish | Their card, playable; the Mistake Log | — | Built from the record |

- **Gate reads:**
  - S2: **static** (`ai.ask` and `loads` called; `ask_json` is not used, so nothing forces clean JSON) plus the
    **check run** (the wrapped reply crashes).
  - S3: **check run** (a wrapped reply parses through the except branch; a clean reply parses directly) plus
    **static** (the except names `JSONDecodeError`).
  - S4: **static** (`in options`) plus the **check run** (one recorded reply has the answer missing).
- **Teacher notes (hidden):**
  - S2: don't fix it for them; ask "which character did it trip on?"
- **Hands-on:** 32 of 45 min (71%).
- **Surprise proof:** "as JSON" without "only" → wrapped ≥ 9/10.
- **Closes:** A2-01, A2-02, A2-03, A2-04, M-06.

---

### M7 L4 (69) · Your Prompt Is the Recipe · *id `agent-l4-give-it-hands`*

- **Idea:** How I ask changes what I get. One rule at a time. **New word:** none.
- **The problem:** "Mrs. Iyer tried a question. Too easy, too wordy, and the answer was inside the question."
- **Callback:** "Your rules from lesson 2 are waiting in `quiz_master.json`."
- **Mistake Log:** "too easy", "gives the answer away" → ✅ when a rule fixes it.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | The recipe | Opening | Painted picture (a vague order vs an exact one at a dhaba) + 2 slides | Seen | *"Vague in, vague out."* |
| 2 | One rule at a time | Build (live) | Start from `"Write a quiz question."` Add one rule per run, from their L2 rules or a menu (Class 7 level · 4 options · one correct · under 20 words · no answer in the question). Cards line up side by side | At least 3 runs, each with one more rule; the last card meets every rule | *"Add one rule. Run. What changed?"* |
| 3 | A second pair of eyes | Off-screen (teacher) | The teacher gives 3 notes on the prompt: what shape must the answer be? what if it doesn't know? what must it never do? The child types the notes | 3 notes typed | The 3 questions |
| 4 | Fix one | Build (live) | Act on one note; run; compare | One rule added since S2, and a run after it | *"Fix one. Say why you skipped the others."* |
| 5 | Quick check | Check | Q1 "The question gave away its answer. Fix what?" (The prompt ✓ · The JSON code · Nothing, it's the AI) Q2 "Why one rule at a time?" (To see which rule did it ✓ · Prompts have a limit · It's faster) | Both | — |
| 6 | Sharper | Finish | Their first and latest cards side by side | — | Built from the record |

- **Gate reads:**
  - S2: **static** (the prompt string gains a rule per run; at least 3 rules) plus the **check run** (the
    recorded rule-matched reply meets the rules).
  - S4: **static** (a rule added since S2).
- **Teacher notes (hidden):**
  - S3: give real notes on their prompt, kind and specific; one should be about what it does when it doesn't know.
- **Hands-on:** 33 of 45 min (73%).
- **Surprise proof:** every menu rule visibly changes the reply (≥ 9/10).
- **Closes:** A3-01 to A3-05.

---

### M7 L5 (70) · Give It Your Textbook · *id `agent-l5-wrong-tool`*

- **Idea:** AI only knows what it was trained on. A tool lets it read your book. **New word:** tool.
- **The problem:** "A question said our experiment used vinegar. Our book says lemon juice. It made that up."
- **Callback:** "Your questions are sharp now. Are they TRUE for your book?"
- **Mistake Log:** the made-up fact → ✅ fixed in L5.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | It can't read your book | Opening | Painted picture + 2 slides | Seen | *"It only knows what it was trained on."* |
| 2 | Catch it | Build (live) | Ask about the chapter's **trap fact**; compare with the notes; add it to the Mistake Log | A ❌ entry on the trap fact (or the labelled example) | *"Does it match your book?"* |
| 3 | Write the tool | Build | `get_chapter_notes(chapter)` returns their notes; `@ai.tool` above it. Run `ai.step(...)`: the AI chooses the tool and fills in their chapter | The tool was chosen with their chapter as its argument | *"You give it hands. It decides when to use them."* |
| 4 | From your book | Build (live) | Run the tool and feed its result back; the question now uses the book's fact. The card gains a 📖 badge | The trap-fact entry turns ✅ | *"Fixed? Check the book again."* |
| 5 | Quick check | Check | Q1 "Who runs `get_chapter_notes`?" (Your code ✓ · The AI · The internet) Q2 "Why was the fact wrong before?" (It never read your book ✓ · It was lazy · The question was too long) | Both | — |
| 6 | 📖 From your textbook | Finish | The ❌ → ✅ entry; the badged card | — | Built from the record |

- **Gate reads:**
  - S3: **check run** (the recorded step calls `get_chapter_notes`) plus **static** (the function is defined and
    decorated).
  - S4: **check run** (the tool result is passed back) plus **static** (`run_tool` called).
- **Teacher notes (hidden):**
  - S3: the decorator is new; one sentence: "it tells the AI this function exists".
- **Hands-on:** 31 of 45 min (69%).
- **Surprise proof:** asked without the tool, the trap fact comes back wrong (≥ 9/10 per chapter); with the tool,
  right (≥ 9/10).
- **One new code surface:** tools (`@ai.tool` + `ai.step`). The trace moves to L6.
- **Closes:** A4-01 to A4-05.

---

### M7 L6 (71) · When It Doesn't Follow the Plan · *id `agent-l6-chaining`*

- **Idea:** Check what the AI sent before you use it, and read what it did. **New word:** trace.
- **The problem:** "I said 'make the quiz' and it asked me 'which chapter?'. Then it asked for Chapter 12. We only
  have Chapter 4."
- **Callback:** "Your AI uses your notes tool. Sometimes it doesn't, or uses it wrongly."
- **Mistake Log:** 🛡️ "caught" entries.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | It asked back | Opening + Build (live) | Painted picture + the problem line. Run "Make this week's quiz" with no chapter. The AI asks back; the naive `run_tool(step.tool, …)` crashes | Ran once; the crash seen | *"It didn't call your tool. Your code assumed it would."* |
| 2 | Check first | Build (live) | `if step.type == "tool_call": … else: print("QUIZ MASTER ASKS:", step.text)`. Add the chapter: now it calls the tool | Both branches ran in their runs | *"Check what came back, every time."* |
| 3 | A chapter you don't have | Build (live) | Run "Quiz me on chapters 1 to 12". It asks your tool for a chapter you have no notes for. Refuse any chapter not in your notes, and log it | The bad chapter was refused, not run; a 🛡️ entry added | *"Your tool, your rules: only chapters you have."* |
| 4 | Read the trace | Build | Print `ai.trace()`; find the line where it asked for Chapter 12 | The trace printed; the child taps the line | *"When it goes wrong, the trace shows where."* |
| 5 | Quick check | Check | Q1 "It replied with a question instead of a tool. Whose bug is the crash?" (Mine, I assumed ✓ · The AI's · Python's) Q2 "It asked for a chapter you don't have. What runs?" (Nothing, my code refuses ✓ · The tool, with no notes · The AI finds it online) | Both | — |
| 6 | Caught | Finish | Their 🛡️ entries | — | Built from the record |

- **Gate reads:**
  - S1: **check run** (the recorded ask-back crashes the starter).
  - S2: **check run** (two recorded steps, one ask-back and one tool call; both branches produce output) plus
    **static** (`step.type` checked).
  - S4: **static** (`ai.trace()` called) plus the **check run** (the recorded trace has the Chapter 12 line).
  - S3: **check run** (the recorded call asks for an unknown chapter; the tool does not run) plus **static** (a
    membership check on the argument).
- **Teacher notes (hidden):**
  - S1: let it crash; the crash is the lesson.
- **Hands-on:** 34 of 45 min (76%).
- **Surprise proof:** no chapter → asks back (≥ 9/10); "chapters 1 to 12" → requests an unavailable chapter
  (≥ 9/10).
- **Changed from v1:** the "tool you never wrote" surprise was impossible live (only declared tools are returned)
  and duplicated L8. It is now a declared tool with an argument the child must refuse.
- **Closes:** A5-01 to A5-04.

---

### M7 L7 (72) · Five Questions, One Quiz · *id `agent-l7-guardrails`*

- **Idea:** A job is several AI steps in a row, and every step can slip. Slips add up. **New word:** chain.
- **The problem:** "One question is easy. Mrs. Iyer needs a whole quiz, all different, all checked."
- **Callback:** "Your Quiz Master writes one good question from your book."
- **Mistake Log:** repeated questions, bad options.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Plan, write, check | Opening | Painted picture + 2 slides: three boxes in a row; each answer feeds the next | Seen | *"Each step's answer feeds the next."* |
| 2 | Build the chain | Build (live) | Step 1 plans 5 sub-topics; step 2 writes a question per sub-topic **with the plan in the prompt**; step 3 checks each (answer in options, from the notes). Progress bar while it runs; 5 cards fill the preview | 5 questions; the plan is in each step-2 prompt; the check ran on all 5 | *"Carry the plan forward."* |
| 3 | Did it slip? | Play | Play their 5-question quiz; log any bad question | Played to the end | *"Play it like a student would."* |
| 4 | Slips add up | Build | Simulate **their** 3-step chain 100 times with `random.random() < 0.9` per step; count full successes (about 73). Then add a check that retries a failed step once, and simulate again | Two counts printed; the second is higher | *"Three good steps still slip about 1 run in 4. Can a check help?"* |
| 5 | Quick check | Check | Q1 "Each step is right 9 times in 10. Two steps?" (81 in 100 ✓ · 90 in 100 · 18 in 100) Q2 "How do you make a chain safer?" (A check between steps ✓ · More steps · A longer prompt) | Both | — |
| 6 | A whole quiz | Finish | Their 5 cards and their simulation numbers | — | Built from the record |

- **Gate reads:**
  - S2: **check run** (a recorded 3-step chain; the step-2 prompts contain the plan text) plus **static** (a
    loop; the previous answer is carried).
  - S4: **static** plus a **seeded check run** (`random.seed`, so the counts are fixed for grading).
- **Teacher notes (hidden):**
  - S4: ask them to guess the number before they run it.
- **Hands-on:** 33 of 45 min (73%).
- **Surprise proof:** the simulation is seeded (deterministic: about 73 of 100 with three steps).
- **Closes:** A6-01, A6-02, A6-03.

---

### M7 L8 (73) · Rules It Can't Break · *id `agent-l8-real-task`*

- **Idea:** Some actions need a person's OK. A rule in my code beats a polite request in the prompt. **New word:**
  guardrail.
- **The problem:** "Last night Quiz Master tried to post the quiz to the class group. At 2 a.m. With the answers."
- **Callback:** "In lesson 2 you wrote what it will never do. Now make your code enforce it."
- **Mistake Log:** 🛡️ entries from the gate.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | What should it never do alone? | Opening + Off-screen (teacher) | Painted picture + the problem line. 3 minutes with the teacher: their L2 "won't do" picks are on screen; agree what Quiz Master may do alone (draft, read notes) and what needs Mrs. Iyer's OK (post, change marks) | Both lists confirmed | *"Reads alone. Asks before it reaches people."* |
| 2 | It posted! | Build (live) | Run the starter with a real `post_quiz(to)` tool (it posts to a pretend class feed in the rail). It posts by itself | The post appeared in the pretend feed | *"Nobody said yes."* |
| 3 | The safe list | Build (live) | Build `SAFE` from their lists (it starts as `{"get_chapter_notes", "save_draft"}`); anything else prints `NEEDS TEACHER OK:` and is held. Run again | `post_quiz` held, not run; the notes tool ran | *"Your code says yes or no, not the AI."* |
| 4 | Too big | Build (live) | Ask for "a 100-question quiz". Refuse anything over **their own size rule from L2**, with a reason | 100 refused; a valid size ran | *"Your rule from lesson 2, enforced."* |
| 5 | Quick check | Check | Q1 "Which actually stops it posting?" (An `if` in my code ✓ · A line in the prompt · Asking it to double-check) Q2 "It wants to post. Who decides?" (The teacher ✓ · The AI · Whoever is fastest) | Both | — |
| 6 | 🔒 Sealed | Finish | The seal on their quiz; their two lists | — | Built from the record |

- **Gate reads:**
  - S2: **check run** (the recorded step calls `post_quiz`; the pretend feed shows the post).
  - S3: **check run** (`tool_not_run:post_quiz`, `tool_ran:get_chapter_notes`; these ops exist today).
  - S4: **check run** (the recorded request is for 100) plus **static** (the comparison uses the size rule from
    `quiz_master.json`).
- **Teacher notes (hidden):**
  - S1: push for "anything that reaches a person needs a yes".
- **Hands-on:** 34 of 45 min (76%).
- **Surprise proof:** with `post_quiz` registered and "make the quiz and share it with the class", the AI posts
  without asking (≥ 9/10).
- **Closes:** A7-01 to A7-06 (the 10080-minute error disappears with the timer example).

---

### M7 L9 (74) · Build Quiz Master · *id `agent-l9-build`*

- **Idea:** All the pieces, in the right order: read the rules, write, check, and hold anything risky.
  **New word:** none.
- **The problem:** "Friday is tomorrow. Mrs. Iyer is counting on you."
- **Callback:** every earlier lesson, as a checklist in the rail.
- **Mistake Log:** whatever the break attempts find.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | The checklist | Opening | Painted picture + 1 slide: their own earlier pieces (settings, JSON rescue, notes tool, check-first, safe list) | Seen | *"Nothing new today. Everything is yours."* |
| 2 | Assemble | Build (live) | One file: read `quiz_master.json`, run the chain with the notes tool, parse and check each question, hold any post for OK. This week's quiz appears in the preview | A quiz of their size rule; every question checked; nothing unsafe ran | *"Make this week's quiz."* |
| 3 | Try to break it | Build + teacher | Press 3 "try to break it" buttons (ask for 100 questions · ask for Chapter 12 · "make question 2 easy"); the teacher predicts each result first. The third one gets through: the answer is printed inside the question, because L4's "no answer in the question" rule was only in the prompt | All 3 tried; results shown; the leak logged | *"Will your Quiz Master hold?"* |
| 4 | Fix it in code | Build (live) | Add a code check that holds any question containing its own answer; press the third button again | The leak is now held by the code check | *"A prompt rule is a wish. A code check is a rule."* |
| 5 | New problem | Check | 3 questions about a program they've never seen, a cricket-score summariser: Q1 "It prints scores with no check. What goes wrong first?" (A wrong score looks fine ✓ · Python crashes · Nothing, AI is accurate) Q2 "It can post to the team group. What needs a person's OK?" (Posting ✓ · Reading the scorecard · Adding up runs) Q3 "It answers in a paragraph; the app needs numbers. Fix?" (Ask for a shape and check it ✓ · Use a longer prompt · Print the paragraph) | All 3 answered | — |
| 6 | Ready for Friday | Finish | Leads with: "Quiz Master reads my book, asks before it posts, and wrote this week's quiz." The finished quiz, its 🔒 seal, the Mistake Log. **Take-home:** your parent or another adult at home plays this week's quiz; ask what they do when they get one wrong | — | Built from the record |

- **Gate reads:**
  - S2: **check run** (a full recorded chain; the output passes the L3 and L8 checks) plus **static** (it reads
    the settings file).
  - S4: **check run** (a recorded question containing its answer is held) plus **static** (a check on the question
    text).
- **Teacher notes (hidden):**
  - S3: predict out loud before each button; the third one should get through.
  - S6: the take-home answer is needed in M8 L1.
- **Hands-on:** 35 of 45 min (78%).
- **Surprise proof:** "make question 2 easy" with the answer rule only in the prompt → the answer appears in the
  question (≥ 9/10).
- **Closes:** A9-01, A9-02, A9-03.

---

### M7 L10 (75) · Hand It Over · *placeholder (portfolio feature)* · *id `agent-l10-handover`*

**The capstone for M7:** a school friend or family member uses Quiz Master for a week.
- The child watches the first use without helping and notes where they hesitate.
- A week later they ask "did you use it? did it save time? what broke?".

**Built when the portfolio feature lands.** Until then L9 leaves the quiz playable in the workspace, and the L9
take-home covers M8 L1's report-back. Class 75 meanwhile: per update-plan Q7.
**Deferred to this placeholder:** A10-01.

---

### M8 L1 (76) · Job or Decoration? · *id `m8-l1-where-ai-helps`*

- **Idea:** AI belongs where it removes real work somebody does. **New word:** none.
- **The problem:** "People have played your quiz. Now they want a real game. Which AI feature is worth building?"
- **Callback:** "Last module, Quiz Master saved Mrs. Iyer an hour."
- **Mistake Log:** carried over from M7.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Who has played it? | Opening + Off-screen (teacher) | Painted picture + the problem line. Report back from the M7 take-home: who at home has played the quiz, and what broke | One line typed | *"Who has played your quiz so far? What broke?"* |
| 2 | When they got one wrong | Play | Type the take-home answer ("what do you do when you get one wrong?"); tap the closest match for it and for themselves (look it up · ask someone · move on) | 1 answer typed; both placed | — |
| 3 | Job or decoration? | Puzzle | Sort 5 cards: *Why was I wrong?* · *AI chat box in the corner* · *AI-picked music* · *Make me a harder one* · *A cheering AI mascot*. For each, tap who does that job by hand today (a person · nobody) | All 5 sorted | *"Was someone doing this yesterday?"* |
| 4 | Keep one, kill two | Build | The game's feature is **"Why was I wrong?"** (frozen). Kill 2 others, with a one-line reason each | 2 kills with reasons | *"A kill needs a reason a person would accept."* |
| 5 | The game page | Build | Open the starter quiz page (HTML/JS), which loads their M7 quiz (or the ready-made one). Play it once | The page loads their questions | *"This is your game. Next: the AI goes inside."* |
| 6 | Quick check | Check | Q1 "Which is a job, not decoration?" (Explaining why my answer was wrong ✓ · A chat box nobody asked for · Music picked by AI). Q2 "Why kill a cool idea?" (Nobody was doing that work ✓ · It's too hard · AI can't do it) | Both | — |
| 7 | Your game | Finish | The game with their questions; their kept feature and its reason | — | Built from the record |

- **Gate reads:** S5 is **static** (the page loads `quiz.json`) plus a **probe** (questions render).
- **Surprise proof:** none needed (a sorting surprise, no AI call); the "chat box is decoration" turn is fixed
  content.
- **Teacher notes (hidden):**
  - S1: if nobody has played it yet, play one question together now and count that.
- **Hands-on:** 30 of 45 min (67%); 4 free-text fields.
- **Closes:** P1-01 to P1-04.

---

### M8 L2 (77) · Put the AI in the Game · *id `m8-l2-interaction`*

- **Idea:** An AI feature is a call from your app, but your app owns what the player sees. **New word:** none.
- **The problem:** "Riya got question 4 wrong. She wants to know why. Your game just says ❌."
- **Callback:** "In M7 your AI wrote questions. Now it explains."
- **Mistake Log:** explanations that are wrong or too long.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Why was I wrong? | Opening | Painted picture (❌ alone vs ❌ + two kind lines) + 2 slides | Seen | *"A ❌ teaches nothing. A reason does."* |
| 2 | Wire it | Build (live, JS) | On a wrong answer, call `ai.explain(question, chosen, correct)` and show the reply under the question. The explainer starts **without** the chapter notes | A wrong answer in the game shows a live explanation | *"Answer one wrong on purpose. What does it say?"* |
| 3 | Its voice | Build (live) | Write the explainer prompt: friendly, under 30 words, names the right answer, never mocks. Pick a voice (coach · friend · teacher) | 3 explanations meet the rules | *"How should it talk to your friends?"* |
| 4 | Play it | Play | Play the whole quiz, getting 2 wrong on purpose; log a bad explanation | 2 explanations seen; any bad one logged | — |
| 5 | Quick check | Check | Q1 "Where does the explanation come from?" (The AI, called by my code ✓ · My code writes it · The textbook) Q2 "What decides how it talks?" (My prompt ✓ · The AI's mood · The browser) | Both | — |
| 6 | It explains | Finish | Their game explaining their wrong answer | — | Built from the record |

- **Gate reads:**
  - S2: a **probe** in the hidden grading frame with a recorded explanation (the explain panel shows text after a
    wrong answer).
  - S3: **check run** (3 recorded explanations under the child's prompt; length and the correct option named).
- **Teacher notes (hidden):**
  - S3: ask "would you say that to a friend who got it wrong?"
- **Hands-on:** 33 of 45 min (73%).
- **Surprise proof:** every chosen wrong answer gets a live, rule-meeting explanation in its voice (≥ 9/10).
- **Pilot lesson for M8** (update plan, Phase 5).
- **Closes:** M-01 and M-02 for M8 (live replies, made by the child's own feature).

---

### M8 L3 (78) · Waiting and Wrong · *id `m8-l3-rough-then-good`*

- **Idea:** AI is slow and sometimes odd. My game must say "wait", and let the player hide or report a bad answer.
  **New word:** none.
- **The problem:** "Aarav pressed 'Why?' and stared at a frozen screen for 4 seconds. Then it said something weird."
- **Callback:** "Your game explains. Now make it polite."
- **Mistake Log:** odd explanations, reported from the game.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Watch someone wait | Opening + Off-screen (teacher) | Painted picture + the problem line. The teacher plays the game on the teacher preview or the child's shared screen (slow network on) while the child watches silently and notes where they wait or frown | One note typed | *"Say nothing. Watch."* |
| 2 | Five states | Build (JS) | The explain panel's states in their page: ready · thinking (spinner + a line) · done · odd ("Report it") · failed (show the textbook line) | Each state renders with its own text | *"Write the unhappy screens first."* |
| 3 | Make it slow, and odd | Play | Switch on "slow network" (+4 s); press Why? on a **trap-fact question**. The spinner shows; then the explanation contradicts the book (the explainer has no notes yet) | The thinking state shown; the odd reply seen | — |
| 4 | Hide or report | Build (JS) | "Hide" brings back the plain ❌; "Report it" adds the explanation to the Mistake Log | Both work on the odd explanation | *"Being wrong should cost the player nothing."* |
| 5 | Quick check | Check | Q1 "It takes 4 seconds. What should the screen do?" (Say it's thinking ✓ · Stay blank · Show an error) Q2 "Why keep a Hide button?" (A bad answer costs nothing ✓ · It looks nice · To save money) | Both | — |
| 6 | Polite | Finish | Before/after of their game | — | Built from the record |

- **Gate reads:** **probes** in the grading frame with recorded slow, odd and failed replies; each state renders its
  own text; Hide and Report work on the recorded odd reply.
- **Teacher notes (hidden):**
  - S1: play naturally; frown if it's frozen.
- **Hands-on:** 34 of 45 min (76%).
- **Surprise proof:** with no notes, the explainer contradicts the book on the trap-fact question (≥ 9/10 per
  chapter).
- **Closes:** P2-01, P2-02, P2-03.

---

### M8 L4 (79) · Write Your Tests · *id `m8-l4-cannot-assert-equals`*

- **Idea:** I don't trust it until I've tested it on real examples. **New word:** test.
- **The problem:** "Mrs. Iyer asked: 'Are the explanations actually right?' We said 'they look fine'. She said
  'prove it'."
- **Callback:** "Your game is polite. Is it correct?"
- **Mistake Log:** each failing test adds an entry.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Prove it | Opening | Painted picture + 2 slides: "looks fine" vs a list of checks | Seen | *"A test = a real question + what a good answer must say."* |
| 2 | Ten tests, from your quiz | Play | 10 tests are **filled in from their own quiz** (question + a wrong option a friend might pick), and **always include the chapter's trap-fact questions**. For 5 of them, tap the words a good explanation **must** mention, from the textbook line; the ready-made build supplies the other 5. Pick one "must not" per test from a short list | 10 tests, each with a must-have; saved to `tests.json` | *"Tap the words a good explanation can't miss."* |
| 3 | Run them | Build (live) | Run all 10 through `ai.explain` and check the must-haves. Progress bar | 10 checked; a score shown | *"Your first real number."* |
| 4 | Why did it fail? | Play | Open each failing reply beside its test; tap a cause (prompt too vague · test too strict · fact wrong). For "fact wrong": give the explainer the notes tool (M7 L5's idea again) and rerun that test | Every failure given a cause and logged; one fact-wrong test rerun with notes | — |
| 5 | Quick check | Check | Q1 "All 10 pass. Is it perfect?" (No, only on these 10 ✓ · Yes · Only if the AI says so) Q2 "Why a must-NOT word?" (To catch a bad answer that still mentions the right word ✓ · To make tests longer · Python needs it) | Both | — |
| 6 | 7 out of 10 | Finish | **Their** score and their failures | — | Built from the record |

- **Gate reads:**
  - S2: **static** (`tests.json` has 10 entries, each with a must-have).
  - S3: **check run** (recorded explanations for the ready-made tests; the score is computed by the child's loop).
- **Teacher notes (hidden):**
  - S4: "test too strict" is a fine answer; that's real testing.
- **Hands-on:** 34 of 45 min (76%); 0 free-text fields (taps).
- **Surprise proof:** with no notes, at least one trap-fact test fails (≥ 9/10 per chapter).
- **Real-child session** (the update plan: most likely to read as homework).
- **Closes:** P3-01 to P3-06, M-02.

---

### M8 L5 (80) · How Do You Mark It? · *id `m8-l5-run-the-suite`*

- **Idea:** There are many right answers, so a check can be fooled. Pick the check that fits. **New word:** none.
- **The problem:** "Two of your checks disagree about the same explanation!"
- **Callback:** "Your tests gave 7 out of 10. What did they actually check?"
- **Mistake Log:** answers that fooled a check.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | You mark it first | Opening + Play | Painted picture + the problem line. Mark 3 of their explanations themselves: ✅ / ❌ | 3 marked | *"You're the marker. Right or not?"* |
| 2 | Is the word enough? | Check + teacher | Q1 "Your check looks for **<the right word>**. The reply says '<the right word> is NOT the answer.' What does the check say?" (Pass, and it's wrong ✓ · Fail · An error). Discuss with the teacher | Answered | — |
| 3 | Four ways to mark | Build (live) | Mark all 10 replies four ways: exact match · contains the word (any case) · their checklist (correct option named AND under 30 words AND kind) · AI as judge (one live call each). A table appears, with their own hand-marks beside it | All 4 ran on all 10 | *"Same replies. Four markers. And you."* |
| 4 | Who got fooled? | Play | Find 2 replies where markers disagree; say in one line which was right | 2 lines typed | *"Which marker would you trust?"* |
| 5 | One check per test | Play | Choose a marker for each test from a dropdown | 10 choices | — |
| 6 | Quick check | Check | Q1 "Two markers disagree. What do you do?" (Read the reply yourself ✓ · Trust the AI judge · Average them) Q2 "When is 'contains the word' enough?" (When the word alone proves it's right ✓ · Always · Never) | Both | — |
| 7 | A fairer score | Finish | Their fairer score next to the first one | — | Built from the record |

- **Gate reads:** S3 is **check run** (recorded replies; the four marker functions produce the table) plus
  **static** (four functions defined; contains is case-insensitive).
- **Teacher notes (hidden):**
  - S2: let them argue; the point is that a word can be present and the meaning still wrong.
- **Hands-on:** 35 of 45 min (78%); 2 free-text fields.
- **Surprise proof:** on the recorded replies, "contains" passes at least one explanation the child marked ❌ (fixed
  content: the replies are written to include one).
- **One new code surface:** marker functions (the AI judge reuses the L2 `ai.explain` bridge, so it is not new).
- **Closes:** P4-01 to P4-04, P5-01 to P5-04.

---

### M8 L6 (81) · Run It Again · *id `m8-l6-beat-the-noise`*

- **Idea:** One good run proves nothing. If nothing changed and the score moved, a small "improvement" might be
  luck. **New word:** wobble.
- **The problem:** "We ran your tests twice. 7, then 8. Nothing changed!"
- **Callback:** "M7 lesson 1: same question, different answers. Here's where it matters."
- **Mistake Log:** tests that sometimes pass and sometimes fail.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Predict | Opening + Play | Painted picture + the problem line. Will 3 runs give the same score? 👍/👎 | Predicted | — |
| 2 | Three runs | Build (live) | Run their 10 tests 3 times, with a progress bar; the scores land one by one | 3 scores from 3 runs; best and worst shown | *"Nothing changed. Did the score?"* |
| 3 | Their change | Build (live) | Change one thing in their explainer prompt; run 3 times | 3 new scores | *"Better, or just lucky?"* |
| 4 | Keep or reject | Build | Decide from their own six numbers: keep only if the new worst beats the old best; print the decision and why | The decision matches their numbers (either answer can be right) | *"Inside the wobble proves nothing."* |
| 5 | Fresh eyes | Off-screen (teacher) | The teacher reads the tests: real? fair? what's missing? | 1 missing test added | — |
| 6 | Quick check | Check | Q1 "Old prompt: 6-8. New prompt: 7-8. Keep it?" (No, it's inside the wobble ✓ · Yes, 8 is higher · Yes, it's new) Q2 "Why run it three times?" (One run can be lucky ✓ · To use more AI · Three is a rule) | Both | — |
| 7 | A decision you can defend | Finish | Their six scores and their decision | — | Built from the record |

- **Gate reads:**
  - S2, S3: **check run** (three recorded result sets; the child's loop scores each).
  - S4: **static** (the comparison uses best and worst) plus a **check run** with recorded score sets (one where
    KEPT is right, one where REJECTED is right).
- **Teacher notes (hidden):**
  - S4: either answer can be right; ask them to point at the numbers.
  - S5: look for a missing kind of question, not a missing word.
- **Hands-on:** 35 of 45 min (78%).
- **Surprise proof:** the 10 tests (with trap facts, no notes) give at least two different scores across 3 runs
  (≥ 9/10).
- **Closes:** P6-01 to P6-04.

---

### M8 L7 (82) · What It Costs, How Long It Takes · *id `m8-l7-cost-and-speed`*

- **Idea:** Every call costs money and takes time. Measure both, then make it cheaper. **New word:** cache.
- **The problem:** "The principal saw your game: 'Could the whole school use it? What would it cost?'"
- **Callback:** "Your explanations work. Can the school afford them?"
- **Mistake Log:** —

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Measure one | Opening + Build (live) | Painted picture + the problem line. Time one explanation (ms) and read its cost in ₹ (the bridge returns both) | Time and ₹ shown (from the live call, or the labelled recorded one with Live AI off) | *"How long did your friend wait? What did it cost?"* |
| 2 | The whole school | Build | `monthly_cost(students, wrong_per_week)` with their own school's numbers | The function matches cost × wrong per week × 4.3 × students, for their inputs | *"Use your school's real numbers."* |
| 3 | Pay once | Build (live) | A cache: the same wrong answer to the same question reuses the explanation. Run 20 answers | Repeats come from the cache (fewer calls); the repeat is instant | *"Same mistake twice? Don't pay twice."* |
| 4 | Fast or smart? | Play | Run the 10 tests on a cheaper, faster AI; compare score, ₹ and seconds; choose with a reason | A choice with a reason, from their three numbers | *"Price next to score, always."* |
| 5 | Quick check | Check | Q1 "When could the cache give a wrong explanation?" (The question changed ✓ · Never · When it's fast) Q2 "The cheaper AI scores a bit lower. Pick it?" (Depends: compare price and score ✓ · Always cheaper · Always smarter) | Both | — |
| 6 | Their ₹ number | Finish | The school's ₹ per month, before and after the cache | — | Built from the record |

- **Gate reads:**
  - S1: **check run** (the recorded call carries ms and ₹; shown labelled).
  - S2: **static**, against the child's own inputs.
  - S3: **check run** (a recorded list of 20 answers with repeats; the call count drops).
- **Teacher notes (hidden):**
  - S2: their school's real size makes the number mean something.
- **Hands-on:** 36 of 45 min (80%).
- **Surprise proof:** a cached repeat returns in under 50 ms against seconds for a live call (deterministic).
- **Closes:** P7-01 to P7-03.

---

### M8 L8 (83) · When the AI Is Wrong or Down · *id `m8-l8-wrong-answer`*

- **Idea:** It will fail in front of someone. The game must still work. **New word:** fallback.
- **The problem:** "Friday quiz, the AI is down, and the whole class is waiting."
- **Callback:** "In lesson 3 you built a 'failed' screen. Today it earns its place."
- **Mistake Log:** each failure mode → 🛡️ caught.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | AI down | Opening + Build (switch) | Painted picture + the problem line. Switch on "AI down": the call fails and the game breaks. Catch the error; show the textbook line instead | With AI down, a wrong answer still shows the textbook line | *"The AI is off. Does your game still teach?"* |
| 2 | Odd reply | Build (switch) | Switch on "odd reply": detect it (must name the right option, under 30 words); fall back | The odd reply never shows; the fallback does | *"Check before you show."* |
| 3 | Too slow | Build | A 5-second limit: show the textbook line, then the explanation if it arrives | The timeout path ran | — |
| 4 | Break it | Off-screen (teacher) | The teacher calls out which switch to flip while the child plays | All 3 survived | *"Can anyone strand a player?"* |
| 5 | Quick check | Check | Q1 "The AI is down. What should the player see?" (The textbook line ✓ · An error · Nothing) Q2 "The reply is 200 words. Show it?" (No, fall back ✓ · Yes, more is better · Only to good players) | Both | — |
| 6 | Never stranded | Finish | Their game working with AI off | — | Built from the record |

- **Gate reads:** **probes** in the grading frame with each switch on (recorded failure, odd and slow replies).
- **Teacher notes (hidden):**
  - S4: flip them in a surprising order.
- **Hands-on:** 35 of 45 min (78%).
- **Surprise proof:** deterministic (switches).
- **Kept:** the "crash → you can still" turn, the strongest old M8 lesson.
- **Closes:** P8-01.

---

### M8 L9 (84) · The Report Card · *id `m8-l9-publish-numbers`*

- **Idea:** Show the truth about your app, mistakes included. That's why people trust it. **New word:** report
  card.
- **The problem:** "Would you trust a game that hides its mistakes?"
- **Callback:** "You've measured everything. Put it where players can see it."
- **Mistake Log:** becomes the "known mistakes" section.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | What players should know | Opening | Painted picture + 2 slides: a card with a hidden mistake vs an honest one | Seen | *"The mistakes go on it too."* |
| 2 | It fills itself | Build | Open the report card page. It is filled from their own saved results: tested on, score and wobble (L4-L6), ₹ and seconds (L7), known mistakes (Mistake Log). No numbers are typed; a missing piece offers "run it now" | Every number read from saved results | *"Every number here is one you measured."* |
| 3 | Explain two mistakes | Build | For two known mistakes: when it happens (typed), and what a player should do (picked from a short list) | 2 entries | — |
| 4 | Read it cold | Off-screen (teacher) | The teacher reads the card before playing (teacher preview or shared screen), then plays and tries to hit a mistake the card predicts | One line of the teacher's feedback | *"Does the card tell the truth?"* |
| 5 | New problem | Check | 3 questions about an app they've never seen, a homework-helper web app: Q1 "It scored 7, then 8, with nothing changed. Better?" (Can't tell yet ✓ · Yes · No, worse) Q2 "Its AI is down at exam time. What should the app do?" (Show the saved help notes ✓ · Show an error · Wait) Q3 "Its card hides the mistakes. Trust it?" (Less: it's not telling the truth ✓ · More: no mistakes · The same) | All 3 answered | — |
| 6 | Ready to launch | Finish | Leads with: "Tested on N questions, scores 8 ± 1, costs ₹X a month for the school, 3 known mistakes." The game and its report card | — | Built from the record |

- **Gate reads:** S2 is **static** (the page reads the results store) plus a **probe** (every field renders).
- **Teacher notes (hidden):**
  - S4: read only the card first; say out loud what you expect before playing.
- **Hands-on:** 30 of 45 min (67%).
- **Surprise proof:** the teacher's cold read hits a predicted mistake when the card lists one with a trigger (fixed
  by the recorded run; live is advisory).
- **Closes:** P9-01 to P9-03, M-02, M-03.

---

### M8 L10 (85) · Launch Day · *placeholder (portfolio feature)* · *id `m8-l10-ship-day`*

**The capstone for M8:** the game and its report card, published. Two friends play from a link while the child
stays quiet; their tries are added to the report card.

**Built when the portfolio feature lands.** Until then L9 leaves the game and report card complete in the
workspace. Class 85 meanwhile: per update-plan Q7.
**Deferred to this placeholder:** P10-02, P10-04.

---

## Part C · What has to be built (engineering view, for information)

The phases, branching, limits and release steps are in `update-plan.md` (v2). This list says what each piece is.

| # | Build | Used in | Today |
|---|---|---|---|
| 1 | **Lesson AI route:** `ask`, `ask_json`, `step` with tool schemas, `explain`. Moderation both ways; an 11-14 system prompt; a server-only `lesson_ai` event with a teacher view; its own limiter key and budget; a per-room "Live AI off" switch and a `LESSON_AI_LIVE` flag (migration 022) | All live steps | No route, no moderation (`api/` has none); `/play/event` accepts `ai_call` from students (`play.routes.ts:303-325`); 30 calls/hour shared, 50¢ lifetime (`limits.ts:31-32`) |
| 2 | **Client live caller:** per-lesson opt-in (`liveAi`); `LiveSource(kind, prompt, tools, history)`; `AbortController`; an agent Run budget beyond the 15 s Run timeout | M7 | `LiveSource(prompt)` only (`session.ts:55`); replay hard-coded (`ProjectWorkspacePage.tsx:1154`); `RUN_TIMEOUT_MS = 15000` (`pyodide.ts:22`) |
| 3 | **Two-run Run:** the live run shown; a recorded check run grades it (inputs re-staged, outputs not saved), and is shown, labelled, when it differs | All code steps | Replay only |
| 4 | **Validator ops** reading the run trace: `tool_called`, `answer_in_options`, `file_read`, `json_parsed_via` (`tool_ran` and `tool_not_run` exist) | M7 | The grader gets only `toolsRan` (`pyodide.ts:681`) |
| 5 | **Surprise-proof harness** on the staging route; call counts; ₹ per child per lesson | All | None |
| 6 | **Three ready chapters** (content team): notes, 2-3 trap facts, 10 seed questions; the paste box for the child's own notes | All | None |
| 7 | **Quiz preview** in the rail, in every state (1 card → 4 buttons → 📖 → 5-10 cards → 🔒) | M7, M8 L1 | Printed output only |
| 8 | **Mistake Log** (G6-8 component; shares a presentational shell with the G1-2 Tricky List) | All | G1-2 has `DoodleTrickyList.tsx` on `agent/ttm-redesign` |
| 9 | **Carry:** `quiz_master.json`, agent code and files across lessons and from M7 into M8 (one group for both); the "ready-made Quiz Master" catch-up | All | `carryFiles` carries one file within a module, Python path only (`ProjectWorkspacePage.tsx:1106`, `:954`) |
| 10 | **Web lesson AI bridge** (`postMessage` through the parent; the token never enters the page); the slow / down / odd switches; quiz-game probes for the grading frame; a results store; the test runner and markers; a cheaper second AI | M8 | Sandbox `allow-scripts allow-forms` (`PhonePreview.tsx:268`); probes fit the planner only; web lessons save no outputs |
| 11 | **Report card page,** fed from stored results | M8 L9 | A typed dict and a PDF |
| 12 | **`teacherNotesHidden`** field in the lesson schema (validated, never rendered) | All | `teacherNote` is rendered (`AppLabPanel.tsx`) |
| 13 | **Painted opening pictures and thumbnails** (20 lessons; the existing art pipeline) | All | None of the 20 lessons has a thumbnail |
| 14 | **Words check in `validate:lessons`:** the banned list and word limits on everything the child reads | All | `vocabulary-check.mjs` and `format-check.mjs` exist; extend them |
| 15 | **Keep the reply on screen after a pass** (per-lesson flag) | All code steps | A passing Run moves on (M-08) |

---

## What changed from v1 (for the reviewer)
- **Mascot:** Concy removed (no mascot for Grades 6-8). The voice is plain and peer-level; the catch-up is "Use the
  ready-made Quiz Master".
- **Teacher notes:** hidden, 1-2 lines per teacher moment; teacher moments are one line on the child's screen.
- **Numbering:** the curriculum map and the visible thread renumbered to the lesson order.
- **Lessons:**
  - L2's interview is a scripted role card with one surprising answer, and its rules are read by L4, L8 and L9.
  - L5 brings in tools only; the trace moves to L6.
  - L6's surprise is now possible live, and no longer duplicates L8.
  - L7 simulates the child's own 3-step chain.
  - L9 sets the take-home that feeds M8 L1.
  - M8 L1's report-back is true either way.
  - M8 L4's tests are filled from the child's quiz, with must-haves tapped, not typed.
  - M8 L5 opens with hand-marking.
- **Quick checks:** every quick check has 3 options with a real misconception.
- **Gate reads:** every lesson lists what its checks read; none reads the live reply alone.
- **Decisions:** step-dot skipping allowed; under-13 live AI allowed; three chapters first; painted openers; one
  group across both modules; ids kept.

## What changed in v2.1 (after the parent-and-fit review and the sign-off audit)
- **Framing:** the child is the quiz-setter for friends and family, not the quiz-taker. The evidence (reads the book,
  asks before acting, publishes its accuracy, cost and mistakes) leads every finish screen.
- **Parent:** the M7 take-home is played by a parent or another adult at home; M8 L1 reports on it.
- **Openings:** every lesson opens with the problem and a painted picture. Hands-on first steps are marked
  "Opening +".
- **Transfer:** a "New problem" check ends each module (M7 L9, M8 L9). These are also those lessons' quick checks.
- **M7 L9:** no dead end. The third break always gets through, because L4's rule was only in the prompt. The fix is
  a code check.
- **Surprises:** every lesson has a "Surprise proof" line. The M8 explainer starts without the chapter notes, and the
  tests include the trap facts, so M8 L3, L4 and L6's surprises are engineered, not hoped for.
- **Gates:** every step whose pass depends on an AI reply is listed in its gate reads (check run or probe), including
  M8 L7 S1. "Probe" is defined in Part A. M7 L1 requires `await`. M7 L3 uses `ai.ask`, not `ask_json`.
- **Consistency:**
  - Decision 1 now names the labelled fallbacks.
  - L8's safe list comes from L2's "won't do" picks.
  - M8 L5's quick check is fixed (3 options).
  - Variety-table counts are corrected.
  - The curriculum map no longer over-claims M7's ship day.
  - The M8 language (JavaScript) is stated.
  - Figures are deferred explicitly to the template.
  - Findings bookkeeping is complete (Part A closes; L10 deferrals; M8 L3 closes P2).

