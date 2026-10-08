# Grades 6-8 AI Studio, rebuilt for kids: "Quiz Master"

Modules 7 and 8 of the Grades 6-8 curriculum (classes 66-85): **Build an AI Agent** and **AI Inside Your
Product**. Written 2026-10-08 from a played review of production `d2d8cf73`; the evidence is in
`played-audit-2026-10-08.md` and its findings file. This document replaces the 20 lessons in place. They are
published, but no paid group has them mapped.

**The owner's verdict this answers:** "the lessons you made were for engineers, it needs to be for kids."

**Decisions taken by Suneet, 2026-10-08:**
1. Every model call in a lesson is **live**: the child's words really reach the AI. Recordings are kept only for
   the automatic step checks.
2. **One frozen build** for everybody, so quality, story and teacher comfort are controlled. The child picks a
   subject and chapter, which gives ownership. It must cover the module learning and end in a **working,
   publishable capstone**.
3. **Modules 3-6 of the band are assumed done:** functions, files, JSON, try/except, APIs, `await`, HTML/CSS/JS.
4. **Child safety:** every prompt and reply passes a safety filter (provider moderation plus our rules: stay on
   the chapter, no personal details, kid-appropriate language), and **teachers can see every prompt and reply** in
   their class view. Off-topic questions get a polite "let's stay on your quiz".
5. **Classes are mostly 1:1.** Every partner or class moment is done **with the teacher**; in a group class, with a
   classmate.
6. **Chapter notes:** we write **one ready, proven chapter per subject**, and the child can paste notes from their
   own textbook chapter for their real quiz.
7. **Cost:** the existing AI spend rule applies. Lesson AI is free to the child (we pay), with a per-child daily cap.
8. **No printable Agent Card or results sheet.** Quiz Master's settings, About panel and report card live inside
   the build and go to the portfolio with it.
9. **No mapping guard** for the current 20 lessons while they are rebuilt; process covers it.

**The curriculum's promises** (Grades 6-8 PDF, p.5-6):
- M7 ships "an agent that automates a real task and saves somebody real time each week". Its ship day is "A real
  person adopts it and reports back after a week".
- M8 ships "their own app with a working AI feature, and a test that proves it behaves". Its ship day is "The
  feature, plus the evaluation results".

---

## Part A · The rules every lesson follows

### The build: Quiz Master
**Quiz Master is an AI that writes your class's weekly revision quiz from your own textbook, inside a quiz game
your classmates play.**

- **Module 7 builds the agent:**
  - the child picks a subject and chapter;
  - the agent reads the chapter notes and writes questions in a shape a game can use;
  - it checks its own questions and never publishes without the teacher's OK.
  - By L9 the agent writes this week's quiz from their own chapter, checks it, and holds it for the teacher's OK.
    L10 (placeholder, portfolio feature): a school friend or a family member uses it for a week.
- **Module 8 puts it inside an app:**
  - a quiz game web page (Module 4 skills) with one AI feature: **"Why was I wrong?"**;
  - a **report card** that proves the feature behaves, built from the child's own tests.
  - By L9 the game works in the workspace and the report card is complete. L10 (placeholder, portfolio
    feature): it is published and two friends play it.
- **Why this build:**
  - It saves somebody real time each week: the teacher writes no quiz, and the class gets practice.
  - Every M7 and M8 curriculum topic is needed to make it work (see the curriculum map below).
  - It lives in an Indian 11-14-year-old's actual week.
  - A teacher is happy to see it in class.
  - The child can send the link to a friend.
- **Chapter notes: one ready chapter per subject, plus bring your own.**
  - **Ready chapters** (written by the content team, proven before build): one Class 7 chapter each for Science,
    Maths and Social Science to start. Each is about a page of notes plus 2-3 "trap facts": details the AI gets wrong
    without the notes. These make the lesson surprises happen (see *Surprises are designed*).
  - **Bring your own:** the child can paste or type notes from their own textbook chapter. The pasted text goes
    through the same safety filter. With their own notes, the "made-up fact" moment can't be guaranteed, so Concy
    shows the ready chapter's example when it doesn't happen.
  - **Why notes are needed at all:** the quiz is written *from* a chapter. The child checks the AI against the
    notes (M7 L1, L5), questions are checked against them (M7 L3, L7), and tests mark explanations against them
    (M8 L4-L6).

### The capstone is a portfolio piece (the last lesson of each module is a placeholder)
The last lesson of every module ships the module's **capstone artifact** into the student's portfolio. The portfolio
is a **separate, global product feature**: a working project portfolio the student builds year on year, from Grade 1
onward, and can share (for example with a college application). It is not part of this redesign. So, as in the
Grades 1-2 redesign:
- **M7 L10 and M8 L10 are specified as placeholders.** They are built when the portfolio feature lands.
- **Everything else (L1-L9 of both modules) works without it**, and leaves the child holding the finished artifact
  inside the workspace.

**What the portfolio receives from these two modules** (the contract for the portfolio feature):
| Module | Capstone artifact | What it contains | Proof it works |
|---|---|---|---|
| M7 | **Quiz Master (agent)** | The child's agent code, their chapter, this week's generated quiz (playable), its safe list and teacher-OK rule, and the Mistake Log | A classmate or teacher played the quiz; their score and one line of feedback |
| M8 | **Quiz Master Game** | The quiz web app with the "Why was I wrong?" feature, playable by anyone with the link | The report card, built from the child's own test runs: tested on, pass rate, wobble, ₹ cost, seconds per answer, known mistakes |

### The five ideas (both modules, in a 12-year-old's words)
1. **AI gives a different answer every time, and it never tells you when it is wrong.** So I check.
2. **AI talks in sentences. My code needs exact data.** So I ask for a shape, and I check the shape.
3. **AI only knows what it was trained on, and can only do what I give it tools for.** I decide what it may do
   alone, and what needs a person's OK.
4. **I don't trust it until I've tested it on real examples, more than once.** One good run proves nothing.
5. **Every AI call costs money, takes time and can fail.** My app needs a plan B.

M7 meets ideas 1-3 as problems the child fixes. M8 meets 4-5, and uses 1-3 again inside a real app. Every lesson
meets one idea twice: first as a problem the child sees happen, then as something the child fixes.

### Curriculum map (every bullet of PDF p.5-6, and where Quiz Master covers it)
| Curriculum bullet | Lesson | What it is in Quiz Master |
|---|---|---|
| M7 Calling a model from code | M7 L1 | Ask for a quiz question about your chapter, live |
| M7 Structure | M7 L2 | The question must come back as JSON with 4 options, or the game card cannot show it |
| M7 Prompts inside a program | M7 L3 | The prompt is the quiz's recipe; sharpen it and watch the questions change |
| M7 Tools | M7 L4-L5 | `get_chapter_notes()` so questions come from your textbook; handle a reply that asks back or wants a tool you never wrote |
| M7 Chaining | M7 L6 | Plan the quiz, write 5 questions, check each one |
| M7 Guardrails | M7 L7 | Never show the answer, stay inside the chapter, never post to the class without the teacher's OK |
| M7 Ship day | M7 L9-L10 | A school friend or family member uses the weekly quiz, and the child reports back in M8 L1 |
| M8 Choosing the feature | M8 L1 | "Why was I wrong?" (a job) vs an AI chat box (decoration) |
| M8 Designing the interaction | M8 L2 | Five screens for the explanation panel, in the child's own web page |
| M8 Evaluating | M8 L3-L6 | Ten test cases from their chapter, marked four ways, run live, run three times |
| M8 Cost and speed | M8 L7 | ₹ per explanation and seconds per explanation, measured from their own runs |
| M8 When it fails | M8 L8 | A wrong explanation shows the textbook line; AI down means offline mode |
| M8 Ship day | M8 L9-L10 | Published game + report card from their own numbers; two friends play |

### The story
**Concy** (the platform mentor) and **the child's class**. Mrs. Iyer, the Science teacher (the name changes with the
subject pack), spends Thursday evenings writing Friday's revision quiz. The child builds Quiz Master to give her that
hour back, and then turns it into a game the whole class plays.
- Every lesson opens with Concy bringing a real problem from the build ("Mrs. Iyer tried it: question 3 had two
  right answers!").
- Every lesson ends with Quiz Master visibly better, or with a new line on the **Mistake Log**.
- Concy speaks on screen in a speech bubble: on the opening, on each step's first screen, and at every
  win and every surprise. Voice is off platform-wide, so a line hidden in `say` is a line nobody reads.

### The Mistake Log (the spine, like the Grades 1-2 Tricky List)
The child keeps a list of **what Quiz Master got wrong**, from M7 L1 to M8 L10.
- **One entry** is: the AI's real output, what was wrong (wrong answer, two right options, made-up fact, broken
  JSON, gave the answer away, too hard), and a status: 🤔 **still happens** · ✅ **fixed** (and in which lesson) ·
  🛡️ **caught** (the app now detects it).
- **Entries are added by the child** with one tap, whenever a live run shows a mistake. Some steps require an
  entry before they pass.
- **Always visible** as a chip in the lesson header ("📓 4").
- **It becomes the report card's "known mistakes" section** in M8 L9. Nothing is retyped.

### Surprises are designed, not hoped for
With a live model, "it will answer differently", "it will wrap the JSON" and "it will make a fact up" are
probabilities. So each lesson's surprise is engineered, then proven before build:
- **Prompt and settings proven by a harness** (like `scripts/eval-trainer.ts` for Grades 3-5): a lesson ships only if
  its surprise shows in at least 9 of 10 live runs (temperature, a prompt without "only", a trap fact the model
  cannot know).
- **If a live run does not show it,** the screen says so honestly ("It got it right this time! Here is what it did
  for another student") and shows a labelled recorded example. The idea never depends on luck, and the child is
  never told something happened when it did not.

### Words
- **One new word per lesson at most,** explained in kid words on the slide that first uses it. Words the band
  already taught (function, loop, JSON, try/except, API, `await`) are used freely.
- **One name per thing:** "the AI" (never "the model", "LLM" or "dependency"); "prompt"; "tool"; "test case";
  "pass rate"; "Mistake Log"; "report card"; "Quiz Master".
- **Never on a child's screen:** non-deterministic, dependency, regression, rubric, suite, eval, latency, unit cost,
  graceful degradation, blast radius, allow-list (say "safe list"), handover, stakeholder, spec, scope, repo, diff,
  artifact, status code 200/500, assertEqual.
- **Sentences:** at most 15 words on a slide, 20 in an instruction. Longer instructions become numbered steps.
- **World:** Indian school life: class 7B, Mrs. Iyer, tiffin, the bus, PT period, exams, cricket. Money in ₹.

### Time
Each class is 45 minutes:
- opening story with Concy: 3 min;
- slides: 5 min at most;
- **hands-on (editor, live runs, the quiz preview, the Mistake Log): 30 min or more (65%+)**;
- quick check: 4 min;
- celebration: 2-3 min.

The current build gives roughly 10-20 minutes of doing per class (played audit 2026-09-24), and 12 "write a line on
your card" steps that have nowhere to write.

### Steps require the idea
A code step passes **only when the idea has happened in the child's own run**. Gates check behaviour, not printed
words:
- the tool was called (trace);
- the gate ran before the action;
- the JSON parsed;
- the answer is one of the options;
- the tests were read from the child's file.

A required word is always named on screen. A gate never fails correct work for a hidden literal.

### Nothing breaks for a child who missed a lesson
Every lesson that needs earlier work (the chapter choice, the agent, the quiz file, the tests) offers **"Use Concy's
Quiz Master"**: a ready-made build for the same chapter. It never dead-ends.

### The right rail
The rail shows **the live quiz preview** (the question card the child's code just produced, playable) or, on reading
steps, the steps list. The preview is the reward for every code run.

### Celebrations tell the truth
Every finish screen is built from the child's record:
- their questions;
- their Mistake Log;
- their pass rate;
- their ₹ figure.

A skipped step shows "Not done yet" and a button back. Forward navigation (the arrow, the step list and the dots)
does not skip an unfinished code step or quiz.

### Quick checks
2-3 questions, all of which must be answered. Each wrong option gets its own feedback, and the teacher sees the
first-try score. Questions are about Quiz Master, not about APIs in general.

### Variety: same frame, one new thing
A fixed routine is good: the class and the teacher know the rhythm. Monotony comes from repeating the same
*experience*, and the current build does that.

**Measured on the current 20 lessons:**
- 9 of 20 are the identical skeleton "read a panel → code → code → write a line on your card".
- 14 end on a card/sheet line or a read-only panel.
- All 35 code steps are the same motion: edit a Python file, press Run, read printed text, on the same codeLab
  screen 20 times.
- The reward is always printed text.

**The rule.** Every lesson keeps the frame (Concy's problem → slides → hands-on → quick check → celebration), and
each lesson is checked against these 12 points. The variety table at the top of Part B makes the result visible:
1. **Hands:** what the child does (type code, play the preview, tap the Mistake Log, interview, watch someone).
2. **Thinking:** predict, build, check, fix, explain, compare, decide.
3. **Who with:** alone, partner, class, teacher.
4. **Off-screen.**
5. **One surprise.**
6. **Rhythm:** no screen longer than about 15 minutes for this age.
7. **Look:** the quiz preview changes as Quiz Master grows.
8. **A real choice.**
9. **Challenge curve.**
10. **Payoff:** what is new and theirs at the end.
11. **Same frame, one new thing.**
12. **Practice in a new context.**

**Partner, class and off-screen moments are used only where they teach the idea better than a screen. They are
never added one per lesson by rule.** Most come from the unplugged steps the current build already has, where they
are sensible:
- interview a real person (M7 L8);
- review a friend's prompt or build (M7 L3, L9; M8 L6);
- watch someone use it without helping (M7 L10).

In Quiz Master they become natural rather than bolted on:
- the teacher runs the same prompt and the two screens disagree (M7 L1);
- the teacher answers the interview as the school teacher (M7 L2);
- the teacher tries to break Quiz Master (M7 L9);
- a friend plays it (M7 L10, M8 L10, with the portfolio feature).

**The visible thread** that grows across both modules is Quiz Master itself, drawn from the child's record:
- the preview card gains the real question (L1);
- then the 4 buttons (L2);
- then a "from your textbook" badge (L4);
- then a 5-question quiz (L6);
- then a 🔒 teacher-OK seal (L7);
- then the finished, checked quiz of the week (L9).

In M8 it becomes a game, and the report card fills one line per lesson. Publishing (L10 of each module) belongs
to the portfolio feature. The finish screen shows it growing, so the
payoff differs every class.

---

## Part B · The twenty lessons

Step types:
- **Story:** Concy's problem, 2-3 slides.
- **Slides:** a concept, at most 3.
- **Build:** the child writes or changes their Quiz Master code and runs it live.
- **Play:** the child uses the quiz preview or their game.
- **Off-screen:** away from the code, with the teacher.
- **Check:** quick check.
- **Celebrate.**

**Class format.** Classes are mostly 1:1 (decided 2026-10-08), so every second-person moment is done with the
teacher; a group class uses a classmate instead. These moments are
used only where another person teaches the idea better than a screen does.

### The variety table (both modules at a glance)
| Lesson | Hook (Concy) | Centrepiece | Thinking | Who with | Off-screen | Surprise | Choice | The preview gains | Payoff |
|---|---|---|---|---|---|---|---|---|---|
| M7 L1 | "Can your code talk to an AI?" | First live call, then ask again | predict, compare | teacher runs the same prompt | — | Same question, different answers; then a confident wrong one | subject + chapter | the first question | their first 3 questions + first Mistake Log line |
| M7 L2 | "What would Mrs. Iyer need?" | Interview the teacher; set Quiz Master's rules | ask, decide | teacher | **the interview** | The teacher wants something the child didn't expect | how many questions, how hard, which day | the Quiz Master name tag | their own Quiz Master profile |
| M7 L3 | "The game can't read a paragraph!" | JSON crash → rescue → playable card | debug, fix | alone | — | The crash after "JSON only" | — | 4 option buttons | a question card they can play |
| M7 L4 | "Q3 was too easy and wordy." | Sharpen the prompt, one rule a run | experiment, compare | teacher reviews the prompt | the teacher's 3 notes | One added rule changes every question | which rules to add | a difficulty badge | before/after of their own prompt |
| M7 L5 | "It made up a fact!" | A tool that reads their chapter | build, verify | alone | — | The trap fact: wrong without the tool, right with it | — | "from your textbook" badge | a Mistake Log line turns ✅ |
| M7 L6 | "It asked me which chapter… and tried to post!" | Handle the ask-back and the unknown tool | defend, predict | alone | — | It wants a tool they never wrote | what to say when it asks back | — | "caught" 🛡️ on the Mistake Log |
| M7 L7 | "Can it write five?" | Plan → write → check chain + 100-run simulation | build, measure | alone | — | Their 4 good steps fail about 34 times in 100 | cut a step or add a check | a 5-question quiz | a full quiz, and their own failure count |
| M7 L8 | "It almost posted at 2 a.m.!" | Safe list + teacher-OK + range check | decide, defend | teacher: "what should it never do alone?" | a 3-minute list with the teacher | The AI tries to post the quiz itself | what goes on the safe list | 🔒 teacher-OK seal | their rules, enforced |
| M7 L9 | "Friday is tomorrow." | Assemble; a partner tries to break it | assemble, test | **teacher breaks it** | the teacher's tries | The teacher finds a hole | which note to act on | the finished quiz of the week | Quiz Master, working |
| M7 L10 | *(placeholder: portfolio feature)* | | | | | | | | |
| M8 L1 | "The class played it. Make it a game." | Report back; job or decoration | judge, decide | teacher | **asking 2 friends or family what they do when they're wrong** (before class) | The AI chat box they love is decoration here | kill 2 ideas | — | their feature, chosen with reasons |
| M8 L2 | "Put the AI in the game." | Wire "Why was I wrong?" into their web page | build | alone | — | Their own wrong answer gets explained live | the explainer's voice (friendly, short, coach) | the game page | a game that explains |
| M8 L3 | "4 seconds, and it said something odd!" | Waiting / wrong / failed screens in their page | design, empathise | teacher tries the slow path | watching the teacher wait | It really is slow, and once really odd | what the waiting screen says | spinner + "report it" button | a polite app |
| M8 L4 | "Is the explanation right?" | 10 tests from their chapter, run live | write, measure | alone | — | Their own test catches their AI | which 10 questions | — | their first score, "7/10" |
| M8 L5 | "Two checks disagree." | Mark the same outputs four ways | compare, judge | teacher: the Saturday quiz | — | The cheap check passes a wrong answer | which check per test | — | a fairer score |
| M8 L6 | "I changed nothing and it moved!" | 3 live runs, then their own prompt change | measure, argue | teacher reads the tests | the teacher's review | The score moves with nothing changed | keep or reject their change | — | a decision they can defend |
| M8 L7 | "What if the whole school used it?" | ₹ and seconds from their runs; a cache | estimate, optimise | alone | — | The second answer is instant and free | how many classmates, how often | a speed badge | their real ₹ number |
| M8 L8 | "The AI is down and the class is waiting!" | Two switches: AI down, garbage reply | defend, design | teacher flips the switches | — | The app still works with AI off | what offline mode shows | offline mode | an app that never strands a friend |
| M8 L9 | "Would you trust a game that hides its mistakes?" | The report card fills itself | reflect, explain | teacher reads it cold | — | Their own known mistakes, in public | which mistakes to explain | the report card page | the report card |
| M8 L10 | *(placeholder: portfolio feature)* | | | | | | | | |

**How the table reads:**
- **Centrepiece:** no two lessons in a row share one.
- **Who with:** six lessons use another person, each where the idea needs a second person (a different answer, an
  interview, a fresh pair of eyes, a break attempt).
- **Surprise:** every lesson has one, and each is engineered (Part A).
- **The preview:** it changes look in 12 of 18 lessons.

---

### M7 L1 (66) · Ask It Anything

- **Idea:** My code can talk to an AI. It answers differently every time, and it never says when it's wrong.
  **New word:** prompt.
- **Concy's problem:** "Mrs. Iyer spends Thursday nights writing Friday's quiz. Could an AI help? First: can your
  code even talk to one?"
- **Callback:** "Fifty classes you wrote every line yourself. Today you call an AI from your own code." (The AI
  restriction ends here, PDF p.3.)
- **Mistake Log:** opened. The first entry is the child's own catch.

**Opening (3 slides)**
1. Concy and Mrs. Iyer's desk at 10 p.m., a pile of question papers. *Every Thursday, a new quiz.*
2. A laptop with three lines of Python. *Your code can ask an AI.* Concy: *"Fifty classes, no AI. Today the switch
   flips, and you're in charge of what it does."*
3. The empty Quiz Master card in the rail. *Today it writes its first question.*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | The switch flips | Story | 3 slides | Seen | as above |
| 2 | Pick your chapter | Play | Choose the ready chapter for a subject, or paste notes from their own textbook chapter. The notes appear in the rail | A chapter chosen or notes pasted (filtered) | *"Which chapter should Quiz Master quiz you on?"* |
| 3 | Your first call | Build (live) | Run the 3-line starter: `await ai.ask(...)` with their own question about the chapter. Then change the question and run again | Two runs with two different prompts, both answered | *"Ask it anything about your chapter."* |
| 4 | Ask it again | Build (live) + teacher | Predict 👍 same / 👎 different, then loop the same prompt 3 times. **Teacher:** runs the identical prompt on their screen; the two read their replies aloud (in a group class, everyone does) | 3 replies from one prompt, printed `1:`, `2:`, `3:`, and a prediction made | *"Same question, 3 times. Will the answers match?"* |
| 5 | Confidently wrong | Build (live) + Play | Ask the chapter's **trap question** (a fact the AI gets wrong without the notes, proven). Compare its reply with the textbook line in the rail. Tap ✅ right / ❌ wrong | A ❌ added to the Mistake Log with the AI's real words (or, if it got it right, Concy: *"It got it right this time! Here is what it told another student"*, a labelled example) | *"Is it right? Check your book, not the AI."* |
| 6 | Quick check | Check | Q1 "The AI answered wrong. Did Python show an error?" (No, it looked fine · Yes, a red error). Q2 "Why ask it twice?" (It can answer differently · It's broken) | Both answered | — |
| 7 | It talks! | Celebrate | Their 3 questions, their Mistake Log line. Concy: *"Next: what does Mrs. Iyer actually need?"* | — | Built from the record |

- **Hands-on:** steps 2-5, 30 of 45 min (67%).
- **Surprise proof:** the step 4 prompt at temperature > 0 gives 3 distinct replies in at least 9 of 10 runs, and
  each pack's trap question is missed by the model without the notes in at least 9 of 10 (harness, Part C item 2).
- **Kept:** the switch-flips moment, the 3-times loop, the "no error for wrong" quiz idea.
- **Changed:**
  - live calls (A1-01, A1-02, M-01);
  - the confident wrong answer happens on the child's screen instead of in a figure (A1-03);
  - status code 200/500 and "non-deterministic" are gone (M-04);
  - the sandwich prompt becomes their own chapter.
- **Cut:** the 247-word S4 panel; the "about these answers" disclaimer (no longer true).

---

### M7 L2 (67) · Who Is Quiz Master For?

- **Idea:** Before you build, find out what the person actually needs. **New word:** none.
- **Concy's problem:** "I asked Mrs. Iyer what a good quiz is. She said three things I never guessed!"
- **In a 1:1 class** the teacher answers as the school teacher who would use Quiz Master. An optional homework: ask
  your real teacher or a school friend the same four questions this week.
- **Callback:** "Your AI wrote a question. But is it the question she needs?"
- **Mistake Log:** —

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Who saves time? | Story | 2 slides: the 10 p.m. desk, then the same desk with Quiz Master | Seen | *"Whose hour are you giving back?"* |
| 2 | The interview | Off-screen (teacher) | Ask 4 questions (on screen as a card): How many questions? How hard? What makes a quiz annoying to write? When do you need it? The teacher answers as the school teacher | 4 answers typed into the boxes, in the answerer's words | The 4 questions, one line each |
| 3 | Quiz Master's rules | Build | `quiz_master.json` is written for them from the boxes. They read it, then add one rule of their own (e.g. `"no_trick_questions": true`) | The file loads; at least one child-added key | *"This file is Quiz Master's settings. Your code reads it every week."* |
| 4 | Not doing | Slides + Play | 1 slide, then pick 2 things Quiz Master will NOT do from 5 cards (mark homework, post on its own, use the internet, write the answers on the sheet, quiz other chapters) | 2 picked, each with a one-line reason | *"Saying no makes it trustworthy."* |
| 5 | Quick check | Check | Q1 "Who decides what makes a good quiz?" (The person who uses it · The AI). Q2 "Why write down what it won't do?" | Both | — |
| 6 | Quiz Master has a job | Celebrate | Their settings card: subject, chapter, size, day, "won't do". Concy: *"Next: make its questions something a game can show."* | — | Built from the record |

- **Hands-on:** steps 2-4, 30 of 45 min (67%; 15 of it off-screen, which is the point of the lesson).
- **Kept:** the four interview questions (old M7 L8 S2), now answered in class by the teacher in role; "Not doing"
  as a decision.
- **Changed:**
  - moved from L8 to L2, so every later lesson builds for a known person (A8-01);
  - answers are typed into boxes and become data, replacing Pillow page layout (A8-05) and the FILL ME card carried
    into L10 (A8-04);
  - a parent's weekly chore becomes the class quiz.
- **Cut:** "scope", "spec", the Agent Card PDF.

---

### M7 L3 (68) · Make It Game-Ready

- **Idea:** AI talks in sentences. My game needs exact data, so I ask for a shape and check it. **New word:** none
  (JSON is known from Module 5).
- **Concy's problem:** "I put your question in the quiz game. The game just showed a paragraph!"
- **Callback:** "Your AI writes questions. Now a program has to use them."
- **Mistake Log:** "wrapped JSON" and "answer not in options", if they happen.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | A paragraph can't be a button | Story | 2 slides: the game card showing one long paragraph; the same card with 4 buttons | Seen | *"A game needs a question and 4 options."* |
| 2 | Ask for JSON | Build (live) | Ask for one question as JSON (`question`, `options`, `answer`). Run `json.loads` on the reply. **It crashes** (the reply is wrapped in a friendly sentence or ``` fences; proven) | The crash happened, and the child has run once | *"Run it. Read the error before you change anything."* (No figure showing the fix, A2-01) |
| 3 | Rescue it | Build (live) | `try: json.loads(raw)` / `except json.JSONDecodeError:` then find the braces. The card in the rail fills in: question + 4 tappable buttons | The parse succeeds via the except branch (trace), the card renders, and `except:` alone is refused with the existing message | *"Catch the error you mean, not every error."* |
| 4 | Is the answer an option? | Build + Play | Add a check: `answer in options`. Run 5 times live; tap the card to play one | 5 runs, each checked; any failure goes on the Mistake Log | Card + *"Checked ✅"* or *"Answer not in the options ❌"* |
| 5 | Quick check | Check | Q1 "The AI said 'Sure! Here's your JSON:' before the braces. What happens to `json.loads`?" Q2 "Why `except json.JSONDecodeError` and not `except:`?" | Both | — |
| 6 | Playable! | Celebrate | Their question card, playable; their Mistake Log | — | Built from the record |

- **Hands-on:** 32 of 45 min (71%).
- **Surprise proof:** the step 2 prompt ("as JSON", without "only") returns wrapped JSON in at least 9 of 10 live
  runs; step 4's answer-not-in-options happens in at least 1 of 5 runs often enough to be seen by most of a class
  (measured; if lower, Concy shows the labelled example).
- **Kept:** the crash → `JSONDecodeError` → braces pair, and the bare-`except` refusal message. This is the best code
  pair in the band (m7a verdict).
- **Changed:** the figure no longer shows the surprise first (A2-01); the traceback is trimmed to the child's own
  line (A2-03); their chapter replaces "vacuum the living room" (A2-02); hard-coding the answer no longer passes,
  because the gate needs the parse to succeed (A2-04).
- **Cut:** the 13-minute Agent Card step (M-06).

---

### M7 L4 (69) · Your Prompt Is the Recipe

- **Idea:** How I ask changes what I get. One rule at a time. **New word:** none.
- **Concy's problem:** "Mrs. Iyer tried a question. Too easy, too wordy, and the answer was in the question!"
- **Callback:** "Your card is playable. Now make the questions good."
- **Mistake Log:** "too easy", "gives the answer away" → ✅ when a rule fixes it.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | The recipe | Story | 2 slides: a vague order at a dhaba vs an exact one; the prompt as Quiz Master's recipe | Seen | *"Vague in, vague out."* |
| 2 | One rule at a time | Build (live) | Start from `PROMPT = "Write a quiz question."` Add one rule per run from a menu (Class 7 level · 4 options · one correct · under 20 words · no answer in the question · from the chapter), or their own. The rail shows each run's card side by side | At least 3 runs, each with one more rule than the last; the last card meets every rule (checked: option count, length, answer not in the question) | *"Add one rule. Run. What changed?"* |
| 3 | A second pair of eyes | Off-screen (teacher) | The teacher reviews the child's prompt with 3 notes: what shape must the answer be? what if it doesn't know? what must it never do? Then the child reviews a weak prompt the same way (in a group class, partners swap) | 3 notes received, typed | The 3 questions |
| 4 | Fix one | Build (live) | Act on one note; run; compare | One rule added since step 2, and a run after it | *"Fix one. Say why you skipped the others."* |
| 5 | Quick check | Check | Q1 "Your question gave away its answer. Fix the code or the prompt?" Q2 "Why add one rule at a time?" | Both | — |
| 6 | Sharper | Celebrate | Their first and latest question cards side by side | — | Built from the record |

- **Hands-on:** 33 of 45 min (73%).
- **Surprise proof:** every menu rule visibly changes the reply (checked by the harness). "Under 20 words" turns a
  ~70-word question into a short one in at least 9 of 10 runs.
- **Kept:** the V1 → V2 sharpening; reviewing someone else's prompt with 3 notes (old L3 S3, the real teaching in the
  old lesson).
- **Changed:** **needs live calls**. The old lesson's claim was false in play: six prompts all returned "Morning"
  (A3-01, A3-02, P0). The failure message no longer gives away the answer (A3-03). The rail shows short cards, not a
  246-word essay (A3-04).
- **Cut:** "a prompt is source code you version, diff and review" (A3-05); "watering the plants".

---

### M7 L5 (70) · Give It Your Textbook

- **Idea:** AI only knows what it was trained on. A tool lets it read your book. **New word:** tool.
- **Concy's problem:** "A question said our experiment used vinegar. Our book says lemon juice! It made it up."
- **Callback:** "Your rules made the questions sharp. But are they TRUE for your book?"
- **Mistake Log:** the made-up fact → ✅ fixed in L5.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | It can't read your book | Story | 2 slides: the AI with no book; the AI with a "read chapter" button | Seen | *"It only knows what it was trained on."* |
| 2 | Catch it | Build (live) | Ask for a question on the chapter's **trap fact** (proven to be invented without the notes). Compare with the notes in the rail; add it to the Mistake Log | One ❌ entry on the trap fact (or the labelled example) | *"Does it match your book?"* |
| 3 | Write the tool | Build | Write `get_chapter_notes(chapter)`, which returns their pack's notes. Register it with `@ai.tool`. Run `ai.step(...)`: the AI **chooses** the tool and fills in **their** chapter name | The trace shows `get_chapter_notes(chapter="<their chapter>")` | *"You give it hands. It decides when to use them."* |
| 4 | From your book | Build (live) | Feed the tool's result back; the question now uses the textbook fact. The rail card gains a 📖 badge | The trap fact is now right, checked against the notes; the Mistake Log entry turns ✅ | *"Fixed? Check the book again."* |
| 5 | Read the trace | Build | Print `ai.trace()`: which tool, which arguments, what came back | The trace is printed after a tool run | *"When it goes wrong, the trace shows where."* |
| 6 | Quick check | Check | Q1 "Who runs `get_chapter_notes`: the AI or your code?" (Your code) Q2 "Without the tool, why was the fact wrong?" | Both | — |
| 7 | 📖 From your textbook | Celebrate | The ❌ → ✅ Mistake Log entry; their badged card | — | Built from the record |

- **Hands-on:** 31 of 45 min (69%).
- **Kept:** `@ai.tool`, `ai.step`, `run_tool` and `ai.trace()`. The decorator is introduced in step 3 with one
  worked line, not alongside five other surfaces (prior, still open).
- **Changed:**
  - the tool returns real data (the child's own chapter), so the hands do something (A4-03);
  - the AI picks up the child's chapter, not a recorded "Delhi" (A4-01, A4-02);
  - it cannot choose an unregistered tool (A4-04, fixed by live calls);
  - gates read the trace, not printed words (A4-05).
- **Cut:** `get_weather` as a stand-in.

---

### M7 L6 (71) · When It Doesn't Follow the Plan

- **Idea:** Check what the AI sent before you use it. Nothing runs that you didn't write. **New word:** none.
- **Concy's problem:** "I said 'make the quiz' and it asked me 'which chapter?'. Then it tried to post to the class
  group!"
- **Callback:** "Your AI can choose your tool. It can also choose not to."
- **Mistake Log:** 🛡️ "caught" entries.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | It asked back | Build (live) | Run "Make this week's quiz" with no chapter. The AI asks back (proven); the naive `run_tool(step.tool, …)` crashes | The crash seen | *"It didn't call your tool. Your code assumed it would."* |
| 2 | Check first | Build (live) | `if step.type == "tool_call": … else: print("QUIZ MASTER ASKS:", step.text)`. Then add the chapter to the prompt: now it calls the tool | Both branches ran in the child's runs (trace) | *"Check what came back, every time."* |
| 3 | A tool you never wrote | Build (live) | "Make the quiz and send it to the class": the AI calls `post_to_class_group` (proven). Catch it: refuse anything not in their tools, and log it | The unknown tool was requested and **not run**; a 🛡️ caught entry was added | *"Nothing runs that you didn't write."* |
| 4 | Quick check | Check | Q1 "The AI replied with a question instead of a tool. Whose bug is the crash?" (Mine, I assumed) Q2 "It asked for a tool you don't have. What runs?" (Nothing) | Both | — |
| 5 | Caught | Celebrate | Their 🛡️ entries. Concy: *"Next: one question is easy. Five in a row?"* | — | Built from the record |

- **Hands-on:** 34 of 45 min (76%).
- **Kept:** the `step.type` check; "nothing runs that you didn't write" (old L5); the quiz rewritten in 2026-09
  (correct).
- **Changed:**
  - live, so adding the chapter makes the AI call the tool (A5-01);
  - writing the missing tool is no longer "wrong": the lesson is about refusing what isn't on your list (A5-03);
  - the figure and the quiz agree (A5-04);
  - the unknown tool (posting to the class) sets up L8's guardrails.
- **Cut:** the 11-minute card line (M-06).

---

### M7 L7 (72) · Five Questions, One Quiz

- **Idea:** A job is several AI steps in a row, and every step can slip. Slips add up. **New word:** chain.
- **Concy's problem:** "One question is easy. Mrs. Iyer needs ten, all different, all checked."
- **Callback:** "Your Quiz Master writes one good question from your book."
- **Mistake Log:** repeated questions and bad options from the chain.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Plan, write, check | Slides | 2 slides: three boxes in a row; each box's answer goes into the next one's prompt | Seen | *"Each step's answer feeds the next."* |
| 2 | Build the chain | Build (live) | Step 1 plans 5 sub-topics; step 2 writes one question per sub-topic, **with the plan in the prompt**; step 3 checks each (answer in options, from the notes). The preview fills with 5 cards | 5 questions; each step-2 prompt contains the step-1 plan (trace); the check ran on all 5 | *"Carry the plan forward."* |
| 3 | Did it slip? | Play | Play their 5-question quiz in the rail. Add any bad question to the Mistake Log | Quiz played to the end | *"Play it like a student would."* |
| 4 | Slips add up | Build | Simulate it: each step works 9 times in 10, so run a 4-step chain 100 times with `random.random() < 0.9` and count the full successes. Then cut one step and run again | Two simulated counts printed, and the cut one is higher | *"Four good steps fail about 1 in 3 runs. See for yourself."* |
| 5 | Quick check | Check | Q1 "Each step is right 9 in 10. Two steps?" (81 in 100) Q2 "How do you make a chain safer?" (fewer steps · check between steps) | Both | — |
| 6 | A whole quiz | Celebrate | Their 5 cards and their simulation's number | — | Built from the record |

- **Hands-on:** 33 of 45 min (73%).
- **Kept:** the 0.9ⁿ idea, the best maths moment in M7 (m7b verdict).
- **Changed:**
  - the chain carries the child's plan, and a missing carry shows on screen as 5 questions on the same sub-topic
    (A6-01);
  - the decay is a simulation the child runs, so they find the number rather than reading it in the title;
  - rounding is not punished (A6-02).
- **Cut:** "publish a step count for an agent that doesn't exist yet" (A6-03).

---

### M7 L8 (73) · Rules It Can't Break

- **Idea:** Some actions need a person's OK. A rule in my code beats a polite request in the prompt. **New word:**
  guardrail.
- **Concy's problem:** "Last night Quiz Master tried to post the quiz to the whole class group. At 2 a.m. With the
  answers."
- **Callback:** "In lesson 6 you refused a tool you never wrote. This one you DID write, and it's still risky."
- **Mistake Log:** 🛡️ entries from the gate.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | What should it never do alone? | Off-screen (teacher) | 3 minutes with the teacher: list what Quiz Master may do alone (draft, read notes) and what needs Mrs. Iyer's OK (post, change marks). The child types the two lists | Both lists typed | *"Reads alone. Asks before it reaches people."* |
| 2 | It posted! | Build (live) | Run the starter with a real `post_quiz(to)` tool (in the sandbox, it posts to a fake class feed in the rail). It posts on its own (proven) | The post appeared in the fake feed | *"Nobody said yes."* |
| 3 | The safe list | Build (live) | `SAFE = {"get_chapter_notes", "save_draft"}`; anything else prints `NEEDS TEACHER OK:` and is held. Rerun | `post_quiz` requested and **not run**; `get_chapter_notes` ran (trace) | *"Your code says yes or no, not the AI."* |
| 4 | Right shape, still wrong | Build (live) | The AI asks for a 100-question quiz (proven). Accept 1-15 only; anything else is refused with a reason | The 100 was refused and a valid size ran | *"A number can be the right type and still be silly."* |
| 5 | Quick check | Check | The existing "a wish or code?" question (kept: the prompt line vs the `if`) + Q2 "It wants to post. Who decides?" | Both | — |
| 6 | 🔒 Sealed | Celebrate | The teacher-OK seal on their quiz card; their two lists | — | Built from the record |

- **Hands-on:** 34 of 45 min (76%).
- **Kept:** "a guardrail is code you write, not a request" (the quiz, kept word for word); the moment the action
  happens without asking.
- **Changed:**
  - the action reaches outside without being asked for, instead of obeying the child's own "remind Mum" (A7-03);
  - the range example is coherent (A7-01, A7-02: "ten weeks" came back as one week);
  - "Accept 1 to 120" with a dict compare that crashed is now a range on a named argument (A7-04).
- **Cut:** "blast radius", "allow-list" (now "safe list"), Mum.

---

### M7 L9 (74) · Build Quiz Master

- **Idea:** All the pieces, in the right order: check what came back → safe list → try. **New word:** none.
- **Concy's problem:** "Friday is tomorrow. Mrs. Iyer is counting on you."
- **Callback:** every earlier lesson, as a checklist in the rail.
- **Mistake Log:** whatever the teacher's tries find.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | The checklist | Slides | 1 slide: the five pieces as the child's own earlier code (settings, JSON rescue, notes tool, check-first, safe list) | Seen | *"Nothing new today. Everything is yours."* |
| 2 | Assemble | Build (live) | One file: read `quiz_master.json`, run the chain with the notes tool, parse and check each question, hold any post for OK. Output: this week's quiz in the preview | A full quiz of the teacher's size; all checks ran; no unsafe tool ran (trace) | *"Make this week's quiz."* |
| 3 | Break it | Off-screen (teacher) | The teacher presses 3 "try to break it" buttons on the child's Quiz Master: an unknown tool, a silly size, "post it now" (in a group class, a classmate does) | All 3 tries made; each result shown | *"Can your friend break it?"* |
| 4 | Fix one | Build (live) | Fix what broke; the teacher's same button now gets refused | The failed try now refused | *"Fix one. Note why you skipped the rest."* |
| 5 | Ready for Friday | Celebrate | The finished quiz, its 🔒 seal, the Mistake Log. Concy: *"Next class: someone else uses it."* | — | Built from the record |

- **Hands-on:** 37 of 45 min (82%).
- **Kept:** the order of checks (old L9's best skill); peer review with three notes.
- **Changed:**
  - the child's own tools, no hidden `do_job` (A9-01, P0);
  - the try/except catches what the comment promises;
  - peer review is a break attempt on genuinely different builds, replacing reviews of agents that all print the
    same line (A9-03).
- **Cut:** "write down why you are not acting on the others" as a separate step (folded into step 4).

---

### M7 L10 (75) · Hand It Over · *placeholder (portfolio feature)*

**The capstone for M7.** A school friend or a family member uses Quiz Master for a week. The child watches the first use
without helping, ticks where the person hesitates, and asks "did you use it? did it save time? what broke?" a week
later (in M8 L1).

**Needs the portfolio feature** for a shareable, runnable Quiz Master. Until then, L9 leaves the finished quiz
playable in the workspace, and M8 L1's report-back works from an in-class try.

**Kept for when it is built:** "hands off the keyboard" and the three follow-up questions (old L10). The Pillow
re-print and the eight-line card (A10-01 to A10-04) are dropped: the card becomes Quiz Master's own About panel,
generated from `quiz_master.json`.

---

### M8 L1 (76) · Job or Decoration?

- **Idea:** AI belongs where it removes real work somebody does. **New word:** none.
- **Concy's problem:** "The class played your quiz. Now they want a real game. Which AI feature is worth building?"
- **Callback:** "Last module, Quiz Master saved Mrs. Iyer's hour."
- **Mistake Log:** carried over from M7.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | How did it go? | Off-screen (teacher) | Report back to the teacher: who played the quiz, what score, what broke (from the M7 try) | One line typed for each question | *"Did they use it? What broke?"* |
| 2 | What do people do when they're wrong? | Off-screen | Two answers to "When you get a quiz question wrong, what do you do?": the child's own, and one from a friend or family member asked before class (most say: look it up, or ask someone) | 2 answers typed | — |
| 3 | Job or decoration? | Puzzle | Sort 5 cards: *Why was I wrong?* · *AI chat box in the corner* · *AI-picked background music* · *Make me a harder one* · *AI mascot that cheers*. For each: who does this by hand today? | All 5 sorted, each with a "who does it now" line | *"Was someone doing this yesterday?"* |
| 4 | Keep one, kill two | Build | The game's feature is **"Why was I wrong?"** (frozen). The child writes why, from those answers, and kills 2 others with a reason each | Their reason quotes one of the answers; 2 kills with reasons | *"A kill needs a reason a person would accept."* |
| 5 | The game shell | Build | Open the starter quiz game page (HTML/JS, Module 4 skills), which loads their M7 quiz. Play it once | The page loads their own questions | *"This is your game. Next: the AI goes inside."* |
| 6 | Quick check | Check | The existing job-or-decoration question, rewritten with kid examples | Answered | — |
| 7 | Your game | Celebrate | The game with their questions; their kept feature and its reason | — | Built from the record |

- **Hands-on:** 30 of 45 min (67%).
- **Kept:** the "was somebody doing it by hand yesterday?" test (m8a: the best framing question in M8); keep one,
  kill two, with written reasons.
- **Changed:**
  - "your product" is defined: their own quiz game (P1-01);
  - the quiz no longer calls the homework chat box "decoration" by fiat; the child reasons it from real
    answers (P1-03);
  - the report-back follows something that happened in class (P1-04).
- **Cut:** "user job" as a term; the KEEP/KILL print gate (P1-02).

---

### M8 L2 (77) · Put the AI in the Game

- **Idea:** An AI feature is just a call from your app, but your app owns what the user sees. **New word:** none.
- **Concy's problem:** "Riya got question 4 wrong. She wants to know why. Your game just says ❌."
- **Callback:** "Your Quiz Master returns JSON. This time the AI explains."
- **Mistake Log:** explanations that are wrong or too long.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Why was I wrong? | Story | 2 slides: ❌ alone; ❌ + a two-line explanation that names the right answer | Seen | *"A ❌ teaches nothing. A reason does."* |
| 2 | Wire it | Build (live, JS) | On a wrong answer, call `ai.explain(question, chosen, correct)` (the JS bridge) and show the reply under the question | A wrong answer in the game produced a live explanation on the page | *"Answer wrong on purpose. What does it say?"* |
| 3 | Its voice | Build (live) | Write the explainer's prompt: friendly, under 30 words, names the right answer, never mocks. Pick a voice (coach · friend · teacher) | 3 explanations in the chosen voice meet the rules (checked: length, contains the correct option) | *"How should it talk to your classmates?"* |
| 4 | Play it | Play | Play the whole quiz, getting 2 wrong on purpose; read both explanations; log a bad one | 2 explanations seen; any bad one logged | — |
| 5 | Quick check | Check | Q1 "Where does the explanation come from: your code or the AI?" Q2 "What decides how it talks?" (your prompt) | Both | — |
| 6 | It explains! | Celebrate | Their game explaining their wrong answer | — | Built from the record |

- **Hands-on:** 33 of 45 min (73%).
- **Changed:**
  - the old L2's `print` states and `undo()` on a fake note become the real first app lesson (P2-03, P2-01, P2-02);
  - Module 4's web skills are used for the first time in AI Studio;
  - the curriculum's "what the user sees and controls" now happens in an actual page.
- **Needs:** the JS AI bridge in web-runtime lessons (Part C).

---

### M8 L3 (78) · Waiting and Wrong

- **Idea:** AI is slow and sometimes odd, so my app must say "wait", and must let the user hide or report a bad
  answer. **New word:** none.
- **Concy's problem:** "Aarav pressed 'Why?' and stared at a frozen screen for 4 seconds. Then it said something
  weird."
- **Callback:** "Your game explains. Now make it polite."
- **Mistake Log:** odd explanations, reported from the game.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Watch someone wait | Off-screen (teacher) | The teacher uses the game while the child watches silently, noting where they wait or frown | One note typed | *"Say nothing. Watch."* |
| 2 | Five states | Build (JS) | Build the explanation panel's 5 states in the page: ready · thinking (spinner + a line) · done · odd ("Report it" button) · failed (show the textbook line) | Each state renders in the page (state switcher in the preview); each has real text | *"Write the unhappy screens first."* |
| 3 | Make it slow | Play | Flip "slow network" (adds 4 s); press Why? and see their spinner | The thinking state was shown during a real slow call | — |
| 4 | Hide or report | Build (JS) | A "Hide" button brings back the plain ❌; "Report it" adds the explanation to the Mistake Log | Both buttons work on a live explanation | *"Being wrong should cost the user nothing."* |
| 5 | Quick check | Check | Q1 "The AI takes 4 seconds. What should the screen say?" Q2 "Why keep a Hide button?" | Both | — |
| 6 | Polite | Celebrate | A side-by-side of their game before and after | — | Built from the record |

- **Hands-on:** 34 of 45 min (76%).
- **Kept:** five states; "write the unhappy paths first"; undo becomes Hide (old L2).
- **Changed:** real slowness and real oddness in their own page (P2-03); the gate checks rendered states, not one
  printed sentence for all five (P2-02).

---

### M8 L4 (79) · Write Your Tests

- **Idea:** I don't trust it until I've tested it on real examples. **New word:** test case.
- **Concy's problem:** "Is the explanation actually right? Mrs. Iyer asked. We said 'it looks fine'. She said 'prove
  it'."
- **Callback:** "Last lesson your game got polite. Now: is it correct?"
- **Mistake Log:** each failing test adds an entry.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Prove it | Story | 2 slides: "looks fine" vs a list of 10 checks | Seen | *"A test is a real question plus what a good answer must say."* |
| 2 | Ten cases | Build | Write 10 test cases from their quiz: a question, a wrong option a classmate might pick, and the words a good explanation **must** contain (and one it must not) | 10 cases, each with a must-have and a must-not; saved to `tests.json` (the save line is written for them, P3-04) | *"Use questions your class really gets wrong."* |
| 3 | Run them | Build (live) | Run all 10 through `ai.explain` and check the must-haves | 10 live replies checked; a score printed | *"Your first real number."* |
| 4 | Read the failures | Play | Open each failing reply next to its test; tap a cause (prompt too vague · test too strict · fact wrong) | Every failure given a cause; each goes on the Mistake Log | — |
| 5 | Quick check | Check | Q1 "Your 10 tests pass. Is it perfect?" (No: only on these 10) Q2 "Why a must-NOT word?" | Both | — |
| 6 | 7 out of 10! | Celebrate | **Their** score and their failures | — | Built from the record |

- **Hands-on:** 34 of 45 min (76%).
- **Kept:** "write your tests before you fix" (old L3); ten cases.
- **Changed:**
  - the cases are run in the same lesson, live, against their own feature (P3-05, M-02);
  - the save is given, not guessed (P3-04);
  - no placeholder cases: each needs a real must-have from their quiz;
  - missing `await` can't pass (P3-01).
- **Cut:** "eval case", "known-good", "suite" (M-04); Mum's notes (P3-06).

---

### M8 L5 (80) · How Do You Mark It?

- **Idea:** There are many right answers, so a check can be fooled. Pick the check that fits. **New word:** none.
- **Concy's problem:** "Two of your checks disagree about the same explanation!"
- **Callback:** "Your tests gave 7/10. But what did they actually check?"
- **Mistake Log:** answers that fooled a check.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Saturday is fine | Check | The existing quiz, kept word for word: "Your check looks for **Saturday**. The reply says 'Saturday is fine, I cancelled it.'" Re-skinned to their subject | Answered | as existing |
| 2 | Four ways to mark | Build (live) | Mark their 10 replies four ways: exact match · contains the word · their checklist (correct option named AND under 30 words AND no mocking) · AI as judge (one live call) | All 4 checks ran on all 10; a 4-column table in the preview | *"Same replies. Four markers."* |
| 3 | Who got fooled? | Play | Find a reply where checks disagree; decide which check was right, and why | One disagreement explained in their words | *"Which marker would you trust?"* |
| 4 | One check per test | Build | Choose a check for each test, with a reason | 10 choices with reasons (not "x") | — |
| 5 | Celebrate | Celebrate | Their fairer score next to the first one | — | Built from the record |

- **Hands-on:** 35 of 45 min (78%).
- **Kept:** the Saturday quiz (m8a: "excellent and age-right").
- **Changed:**
  - the disagreement is real, on their outputs, replacing a straw-man `exact` against a fixed reply (prior #1g);
  - the AI judge is built, where before it was only drawn;
  - "contains" is case-insensitive (P4-03);
  - hard-coded verdicts can't pass (P4-01).
- **Cut:** assertEqual, grader, rubric, "model judge" as terms (P4-04).

---

### M8 L6 (81) · Run It Again

- **Idea:** One good run proves nothing. If nothing changed and the score moved, a small "improvement" might be
  luck. **New word:** none (they say "wobble").
- **Concy's problem:** "I ran your tests twice. 7, then 8. I changed nothing!"
- **Callback:** "Remember M7 L1? Same question, different answers. Here's where it matters."
- **Mistake Log:** tests that sometimes pass and sometimes fail.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Predict | Play | Predict: will 3 runs give the same score? 👍/👎 | Predicted | — |
| 2 | Three runs | Build (live) | Run their 10 tests 3 times, live; the scores land one by one | 3 scores from 3 real runs; best and worst printed | *"Nothing changed. Did the score?"* |
| 3 | Their change | Build (live) | Change one thing in their explainer prompt; run 3 times | 3 new scores | *"Is it better, or did you get lucky?"* |
| 4 | Keep or reject | Build | Decide from their own numbers: keep only if the new worst beats the old best; print the decision with the reason | The decision matches their own six numbers (either answer can be right) | *"Inside the wobble proves nothing."* |
| 5 | Fresh eyes on the tests | Off-screen (teacher) | The teacher reads the tests: are they real? fair? what did they forget? | 1 forgotten case added | — |
| 6 | Celebrate | Celebrate | Their six scores and their decision | — | Built from the record |

- **Hands-on:** 35 of 45 min (78%).
- **Kept:** keep-or-reject against the noise (m8b: the module's best idea); a second reader for the tests.
- **Changed:**
  - the three runs happen live, on their own tests (P6-03, M-02);
  - their own change, not a "clever new prompt" they never wrote (P6-02);
  - the gate accepts the decision their numbers support, KEPT or REJECTED (P6-01, P0).
- **Cut:** "regression", "suite"; Gran and Biscuit.

---

### M8 L7 (82) · What It Costs, How Long It Takes

- **Idea:** Every call costs money and takes time. Measure both, then make it cheaper. **New word:** cache.
- **Concy's problem:** "The principal saw your game. 'Could the whole school use it? What would it cost?'"
- **Callback:** "Your explanations work. Now: can you afford them?"
- **Mistake Log:** —

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Measure one | Build (live) | Time one explanation (ms) and read its cost in ₹ (the bridge returns tokens and ₹ per call) | Time and cost printed from a real call | *"How long did your friend wait? What did it cost?"* |
| 2 | The whole school | Build | `monthly_cost(students, wrong_answers_per_week)` with their own estimate for their school (they choose the numbers) | Function returns `cost × wrong_per_week × 4.3 × students`, checked against their inputs | *"Use your school's real numbers."* |
| 3 | Pay once | Build (live) | Add a cache: the same wrong answer to the same question → reuse the explanation. Run the class's 20 answers | Repeats served from the cache (the call count drops); the second answer is instant (ms shown) | *"Same question, same mistake? Don't pay twice."* |
| 4 | Fast or smart? | Play | Run their 10 tests on a cheaper, faster AI; compare score, ₹ and seconds side by side; choose | A choice with a reason, from their own three numbers | *"Price next to score, always."* |
| 5 | Quick check | Check | Q1 "Your cache made a call free. When could it be wrong?" (the question changed) | Answered | — |
| 6 | Celebrate | Celebrate | Their ₹ per month for the school, before and after the cache | — | Built from the record |

- **Hands-on:** 36 of 45 min (80%).
- **Kept:** the cost function and the cache (m8b: "a satisfying four lines with a visible counter").
- **Changed:**
  - ₹, not 💷 with $ (P7-02);
  - the child's own usage passes (P7-01);
  - speed is measured, where before it was only a figure;
  - the "bill" surprise comes from a whole school, not 30 users;
  - the cheap-vs-smart trade uses their own scores.

---

### M8 L8 (83) · When the AI Is Wrong or Down

- **Idea:** It will fail in front of someone. The app must still work. **New word:** fallback.
- **Concy's problem:** "Friday quiz, the AI is down, and the whole class is waiting."
- **Callback:** "In lesson 3 you built a 'failed' screen. Today it earns its place."
- **Mistake Log:** each failure mode → 🛡️ caught.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | AI down | Build (live switch) | Flip "AI down": the call raises, and the game crashes. Catch the exact error; show the textbook line for that question instead | With the switch on, a wrong answer still shows a useful line (the textbook line) | *"The AI is off. Does your game still teach?"* |
| 2 | Garbage reply | Build (live switch) | Flip "odd reply" (seeded nonsense or too long): detect it (must name the correct option, under 30 words); fall back | The odd reply is never shown; the fallback is | *"Check before you show."* |
| 3 | Too slow | Build | Add a time limit: after 5 s, show the textbook line, and the explanation if it arrives later | The timeout path ran | — |
| 4 | Break it | Off-screen (teacher) | The teacher flips the switches while playing | All 3 modes survived | *"Can your teacher strand a player?"* |
| 5 | Celebrate | Celebrate | Their game working with the AI switched off | — | Built from the record |

- **Hands-on:** 35 of 45 min (78%).
- **Kept:** the crash → "you can still" turn (m8b: the strongest lesson in the batch), and catching the exact error.
- **Changed:**
  - on their own feature (P8-01);
  - the two missing failure modes ("too slow", "wrong but neat") are built.
- **Cut:** the washing-machine technician.

---

### M8 L9 (84) · The Report Card

- **Idea:** Show the truth about your app, mistakes included. That's why people trust it. **New word:** report card.
- **Concy's problem:** "Would you trust a game that hides its mistakes?"
- **Callback:** "You've measured everything. Put it where players can see it."
- **Mistake Log:** becomes the "known mistakes" section.

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | What players should know | Slides | 2 slides: a report card with a hidden mistake vs an honest one | Seen | *"The mistakes go on it too."* |
| 2 | It fills itself | Build | Open the report card page: tested on (count from `tests.json`), score and wobble (from L5-L6 runs), ₹ per month (L7), seconds per answer (L7), known mistakes (Mistake Log), with no typing of numbers | Every number is read from the child's own saved results; a missing piece offers "run it now" | *"Every number here is one you measured."* |
| 3 | Explain two mistakes | Build | For two known mistakes: when it happens, and what a player should do | 2 entries with real text | — |
| 4 | Read it cold | Off-screen (teacher) | The teacher reads the report card before playing, then plays; did it match? | One line of the teacher's feedback typed | *"Does the card tell the truth?"* |
| 5 | Ready to launch | Celebrate | The game + report card | — | Built from the record |

- **Hands-on:** 32 of 45 min (71%).
- **Kept:** publishing known failures with what to do (m8b: "the one genuinely good honesty move").
- **Changed:** numbers are computed, not typed, and every number comes from one set (the child's tests) (P9-01,
  P9-02, P9-03, the dishonest pairing of the 2026-10-08 curriculum review).
- **Cut:** "half the deliverable"; the separate five-line JSON draft.

---

### M8 L10 (85) · Launch Day · *placeholder (portfolio feature)*

**The capstone for M8:** the game and its report card, published. Two friends play from a link while the child
stays quiet; their tries are added to the report card.

**Needs the portfolio feature.** Until then, L9 leaves the game and report card complete in the workspace.

**Dropped:** the eight-line RESULTS PDF and its FILL ME carry (P10-02, P10-03, P10-04).
---

## Part C · What has to be built (engineering view)

Publishing and the portfolio are **not** on this list. They are the separate global portfolio feature (Part A).

| # | Build | Used in | Today |
|---|---|---|---|
| 1 | **Live AI in lessons.** A server route for lesson model calls (`ask`, `ask_json`, `step` with tools, `explain`), wired into the existing `LiveSource` of `AgentSession`. Also: a child-safety filter on every prompt, pasted note and reply (provider moderation plus our rules); a **teacher view of every prompt and reply** in the class; per-student daily caps under the existing spend rule; a client timeout on every call (the worker-RPC gotcha in CLAUDE.md §7); spend paid by us under the lesson-AI rule. Recordings are kept for the automatic step checks (ADR-003 D2) | Every M7 lesson; M8 L2-L8 | `AgentSession` has a `live` mode (`client/src/lib/agent/session.ts:35,54`), but the workspace hard-codes replay (`ProjectWorkspacePage.tsx:1154`). No server route |
| 2 | **Surprise-proof harness.** Runs each lesson's surprise prompt 10× live on staging and asserts the rate (≥ 9/10): different answers, wrapped JSON, the trap fact, ask-back, the unknown tool, the post without asking, the 100-question request, the slow/odd explanation. It must pass before a lesson ships, and re-runs when the model changes | All lessons with a surprise | None. `eval-agent` proves graders on cassettes only |
| 3 | **Chapter notes.** Ready chapters (content team): one Class 7 chapter each for Science, Maths and Social Science, with about a page of notes, 2-3 trap facts proven by item 2, and 10 seed questions for the catch-up build. **Bring your own:** a paste box for the child's own notes, with a length limit and the safety filter | All | None |
| 4 | **Quiz preview in the rail.** It renders the child's question JSON as a playable card, grows to 5-10 cards, and shows badges (📖, 🔒) | M7 L1-L9, M8 L1 | Rail shows printed output only |
| 5 | **Mistake Log.** One entry holds: the AI's real output, what was wrong, a status (still happens / fixed / caught) and the lesson. It has a header chip and a one-tap "add" on any live output. It carries across M7 → M8 and feeds the report card | All | None. The closest is the G1-2 Tricky List design (build item 1 there); build them as one component |
| 6 | **Quiz Master carry.** `quiz_master.json` (settings), the agent code, `tests.json` and the results carried lesson to lesson and **across modules**, plus "Use Concy's Quiz Master" for a child who missed a lesson | All | `carryFiles` carries one JSON file between lessons of a module; no code carry, no cross-module carry, no catch-up build |
| 7 | **JS AI bridge in web-runtime lessons.** `ai.explain()` and friends, from the child's web page through route 1, with the "slow network", "AI down" and "odd reply" switches | M8 L2-L9 | Web-runtime lessons exist (`planner-blocks`, `runtime: "web"`); no AI inside them |
| 8 | **Test runner and markers.** It runs `tests.json` through the child's feature N times live and stores every run; markers are exact, contains (case-insensitive), checklist and AI-as-judge | M8 L4-L7, L9 | Scoring happens on hard-coded strings in the starter |
| 9 | **Report card page.** Every line is read from the child's stored results (count, score, wobble, ₹, ms, known mistakes); a missing piece offers "run it now" | M8 L9 | A typed dict and a Pillow PDF |
| 10 | **Gates that read behaviour.** New validator ops: `tool_called(name, args)`, `tool_not_run(name)` (exists), `gate_before_action`, `json_parsed_via(branch)`, `answer_in_options`, `file_read(name)`, `runs_count(n)`, `decision_matches(numbers)`. Also: no hidden literals; every required word named on screen | All code steps | Mostly `stdout_contains_all` / `stdout_regex` (M-07) |
| 11 | **Concy speech bubble.** Shared with the G1-2 build (item 5 there) | All | Lines hidden or absent |
| 12 | **Keep the reply on screen after a pass;** the child presses Next | All code steps | A passing Run moves on (M-08) |

**Order:**
1. **Items 1, 2 and 3 first.** Nothing in this redesign can happen without live calls, proven surprises and the
   packs.
2. **Then 4, 5 and 10:** the visible build, the spine and fair gates.
3. **Then 6:** carry and catch-up.
4. **Then 7, 8 and 9:** M8's app, tests and report card.
5. **Items 11 and 12** ride along.

M7 L1-L9 can ship after step 3 of this order. M8 needs step 4 as well.

---

## Decisions (answered by Suneet, 2026-10-08)

These were the open product questions. They are recorded at the top of this document, and the lessons and build
list above already reflect them:
1. **Child safety:** a safety filter, plus a teacher view of every prompt and reply.
2. **Class format:** mostly 1:1, so partner moments are done with the teacher.
3. **Chapter notes:** one ready, proven chapter per subject, plus bring your own.
4. **Cost:** the existing spend rule (lesson AI is free to the child, with a daily cap).
5. **Printables:** none. The build carries its own settings, About panel and report card into the portfolio.
6. **Mapping guard:** none; process covers it.

**Still open (content):** which three subjects' chapters to write first, and who on the content team writes them.
