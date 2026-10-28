# Grades 6-8 Quiz Master: the lesson rule book

**Read this before you build or change any Grades 6-8 AI lesson.** It is the single rule book for Module 7
("Build an AI Agent") and Module 8 ("AI Inside Your Product"). Where another document disagrees with this one,
this one wins, and the disagreement is listed in §9.

Written 2026-10-27 from: the 18 live paid AI lessons on production (Grades 1-2 Teach the Machine L1-L9, Grades 3-5
My Hatch L1-L9, measured from `origin/claude/relaxed-galileo-vspgn` at `3adc1b8a`), the authoring kit and its
contract checker, the Grades 3-5 authoring guide, Suneet's saved rules, the signed-off redesign
(`redesign-quiz-master.md` v2.1) and `update-plan.md`.

---

## 1. How we work on this module

- **Two Claude sessions build this module. Nobody else.**
  - The local Claude (Suneet's machine) builds and polishes **Lesson 1** first.
  - Suneet plays Lesson 1 end to end. When he is satisfied, it is the **template**.
  - Only then does the browser Claude (claude.ai/code) build the next lessons, from this rule book and the approved
    Lesson 1.
- **Branch:** `agent/qm-l1-slice` for now. Never push `claude/relaxed-galileo-vspgn` or `main`, never open or merge a
  PR into them, never deploy. Only Suneet merges.
- **One person per branch at a time.** The two sessions never commit to the same branch at the same time.
- **Anything that would change the template goes back to Suneet.** It is never patched lesson by lesson.

## 2. The module story and the portfolio project

**Every module ends in a portfolio project.** The last lesson of each module (L10) is the portfolio project. It is
a placeholder until the global portfolio feature is built (the same as Grades 1-2 and 3-5 today). Every other lesson
must build one real piece of that project, so that by L9 the child owns a working thing.

**The rule:** no lesson stands alone. Each lesson answers "what did Quiz Master gain today?", the child's saved work
carries forward, and the next lesson starts from it.

### Module 7: the child builds Quiz Master, an AI agent that writes a real weekly quiz from their own chapter

| Lesson | Title (signed off) | What Quiz Master gains | What carries forward |
|---|---|---|---|
| L1 | Ask It Anything | It can talk to an AI from your code. You find out it answers differently every time and never says when it's wrong | The child's chapter choice, their first questions, their first Mistake Log entry |
| L2 | Who Is Quiz Master For? | Its rules, from asking the person who will use it (Ms. Carter) | `quiz_master.json` (the rules file) |
| L3 | Make It Game-Ready | Its question comes back as an exact shape (JSON, 4 options) that a game can show | The first playable question card |
| L4 | Your Prompt Is the Recipe | A prompt sharpened one rule at a time | The prompt recipe |
| L5 | Give It Your Textbook | A tool that reads the child's chapter notes | The notes tool |
| L6 | When It Doesn't Follow the Plan | It copes when the AI asks back or wants a chapter you don't have | The fallback handling |
| L7 | Five Questions, One Quiz | Plan the quiz, write 5 questions, check each one | A 5-question quiz |
| L8 | Rules It Can't Break | Guardrails: a safe list, teacher OK before posting, a limit from its own settings | The guardrails |
| L9 | Build Quiz Master | All the pieces in one program; "this week's quiz", built, checked and tried to break | **The finished Quiz Master and this week's quiz** |
| L10 | Hand It Over | **Portfolio project (placeholder):** a real person uses Quiz Master for a week | Goes into the portfolio |

### Module 8: Quiz Master becomes a quiz game with an AI feature

M8 L1-L9 turn the M7 quiz into a quiz game web app with one AI feature ("why was I wrong?"), tests, failure
handling, cost, and a report card built from the child's own numbers. **M8 L10 "Launch Day" is the portfolio
project (placeholder).** One paid group spans M7 and M8, so the child's saved work carries across.

### What "the story" means on screen
- Ms. Carter's Friday quiz is the problem in every lesson. The opener names today's piece; the recap shows the piece
  the child really made.
- The child's Quiz Master (their saved questions, rules, quiz) is visible on the main board whenever a step uses it,
  and in every recap.
- A lesson's cliffhanger, if any, points at the next lesson's piece, and must be true for this child (see §7).

---

## 3. Rulings (where the sources disagreed)

Agreed 2026-10-27 (Suneet: document these rules, then improve Lesson 1). The principle: **when the documents
disagree, follow what the live Grades 1-5 lessons do**, because that is what has worked in real classrooms.

| # | Topic | Ruling |
|---|---|---|
| R1 | Live AI | **Live.** The child's own words reach the AI (decision of 2026-10-08). Recordings are only for automatic checks and for a clearly labelled fallback when live AI is off. No child uses live AI until the safety work in §8 is done |
| R2 | Right rail | **The rail is the step list, unless the rail itself shows something live.** Instructions and the step list never show together. See §9.7. Every question, prediction, choice, text box and check the child answers sits on the **main board**, as in all 18 live lessons |
| R3 | Quizzes | **Two native quizzes:** 3 questions near the middle, 5 questions as the second-to-last step. The 5 includes exactly one "use it somewhere new" (transfer) question |
| R4 | Unplugged | **One unplugged step, early (step 1-3)**, with a real reason to be off-screen: materials, what the child does, the teacher as partner (classes are 1:1), and a debrief |
| R5 | Debug | **One debug step** where the child must see the fault, say why, fix it and re-run. It cannot be passed without seeing the fault |
| R6 | Last step | **"What we learned" is the last step**, built only from what this child really did (§7) |
| R7 | Log name | **One log, the Mistake Log.** No "Check Log" |
| R8 | Teacher notes | Short, in code, never shown on the child's screen. Use the existing `teacherNote` field until a hidden field exists. Teacher keys follow the teacher-key skill |
| R9 | Pictures | A coded figure on every teaching slide (**0 text-only slides**, as in the live lessons), a painted opener, a painted recap picture, and a lesson thumbnail |

---

## 4. Lesson shape

1. One central question, one new ability, one thing the child makes. The opener says what the child already knows;
   the end says the next lesson's question.
2. **Hard shape rules (Suneet, 2026-10-28). Every lesson, no exceptions:**
   - **Onboarding: 4-5 story slides, always** (painted pictures; the problem, the idea, the twist, the mission).
     Every live lesson measured has 4 or 5 (§11).
   - **Steps: 9-12.** 45 minutes.
   - **Hands-on: at least 4 steps** where the child does the work: coding steps, or a required related
     activity (an unplugged paper activity, a board the child must complete). Story, quiz and recap steps
     don't count.
   - **Exactly 2 quiz checkpoints: 3 questions, then 5 questions** (R3).
   `node scripts/check-lesson-shape.mjs <lesson-id>` checks all four; run it before calling a lesson done.
3. Step types: story · learn · unplugged · build/practice · debug · quiz · recap. Order: story first, unplugged by
   step 3, quiz of 3 near the middle, quiz of 5 second-to-last, recap last.
4. **1-5 slides per step**, one idea per slide. If it needs more, make another step.
5. Learn on the slides (example → explanation → worked example → "Let's try"), then do it on the board or in the
   code. The last teaching slide opens the work.
6. **Step titles at most 23 characters**, and the slide heading never repeats the step title.
7. **Hands-on at least 65% of the lesson**, timed with real children before the lesson is approved.
8. **At most one new code surface** and **about 4 typed text boxes** per lesson. The child writes real code: a
   starter must never already be the solution.

## 5. Words (ages 11-13)

1. **At most one new word per lesson**, explained with an example the first time it appears. Every word a quiz uses
   must be taught before the quiz.
2. **One name per thing.** "The AI", never "the model", "LLM", or a model name like "gpt-4o-mini". No platform
   counters on the child's screen ("new model requests", "recording replayed", version numbers).
3. **Limits:** a step at most 150 words, a slide sentence at most 15 words, an instruction at most 20 words. This
   counts everything the child reads: slides, instructions, code comments, errors, feedback, quiz text.
4. **US school life** (Ms. Carter, an American middle-school teacher; Grade 6-8, not "Class 7"; dollars, not rupees; US spelling), a peer's voice, light on emoji, **no mascot** in Grades 6-8. Every painted picture shows American people in an American school. (Suneet, 2026-10-27: the lessons are US-focused.) The real class teacher is often an Indian ESL teacher, so teacher-facing words stay plain English (§5.7).
5. No em dashes in anything the child reads.
6. Honest about how AI works: no "the AI thinks", no guarantees.
7. Teacher-facing words are plain English for ESL teachers.

## 6. Quizzes

1. Native question slides on the main board (LabConcepts), never in the rail and never a code-step quiz.
2. 3 options per question, one of them a real misconception. Every option has its own feedback that explains the
   specific mistake.
3. No giveaways: options balanced in length and tone, the right answer not uniquely the longest, varied key
   position, no emoji that hint at the answer.
4. Only ideas already taught in this lesson. Never test how the platform works (e.g. "what does practice mode do?").
5. A question that changes after shipping gets a new step `revision` and a matching teacher key.

## 7. Honesty, gates and the child's work

1. **Nothing claims work the child didn't do.** Celebrations, recap lines, parent lines and recap pictures are built
   only from saved work. Test with an empty learner: a skipped step shows "Not done yet" and a button back.
2. **A gate checks the thinking, not a click.** A wrong answer is refused every time; a second tap cannot pass.
3. A prediction is a guess and is never marked. Keep it visible next to the result.
4. **Never say "not marked" and then mark it.**
5. Changing an answer, card or question clears the old feedback and the old pass, without deleting saved evidence or
   paying XP twice.
6. Selected answers stay visible and look neutral until checked. Right, wrong and pending differ by words or icons,
   not only colour.
7. Every valid path ends truthfully, including identical replies, all-correct replies and empty lists. When the
   expected surprise doesn't happen, say so and show a labelled example.
8. Label where every AI reply came from (live or recorded). A recording can never pretend to answer the child's own
   question.
9. **The Mistake Log only takes real mistakes**: a reply that is really wrong, or the labelled example. Never offer
   to log a correct reply.
10. Saved or reopened work shows the same evidence the child saw.
11. Replay never overwrites saved work or pays XP twice.

## 8. Live AI and safety (must be done before any child uses live AI)

1. A safety filter on every prompt, pasted note and reply.
2. **A distressed child is pointed to a trusted adult, and the teacher is alerted.** Never "try asking about your
   quiz" for distress or harm. Reuse the Buddy work's distress / harm / personal-data handling.
3. Personal details (names, phone numbers, addresses) are screened before anything is sent or stored.
4. Children's prompts are kept for a set time and then deleted.
5. The teacher can see every prompt and reply, in any lesson the child is in.
6. A per-room switch and a global switch; both default off; if the database can't be read, treat the room as off.
7. A daily cap per child; lesson AI is free to the child (see the AI spend rules).
8. A real-model test of safety, quality and cost before switching on.

## 9. Pictures and layout

1. Story slides: a full painted picture with 1-2 short lines; the teaching goes on the next slide.
2. Open every picture and check it against the words of every slide that uses it. No decorative tallies or ticks
   the child didn't earn.
3. Coded figures agree exactly with the slide's words and numbers; their text is never cut off.
4. A rewrite includes its pictures. **Ask Suneet before generating or repainting any art** (it costs money).
5. No avoidable scrolling, dead space or cut-off text at 1366×768, 1024×768 and 1180×820.
6. The left Files panel appears only in lessons that use files. The block tab is always called "BlockLab".
7. **How the right rail is designed** (Suneet, 2026-10-27, checked against the live lessons):
   - **The rail shows an instruction only when the rail itself shows something live** for that step: an
     output (the comic lesson's run output), a preview (the planner's phone preview) or something interactive
     (the Times-Table Machine's sheet, a game). Then it is the instruction plus that live thing.
   - **Otherwise the rail is just the steps:** the step tracker, the whole step list (current step highlighted
     and kept in view) and the standard bottom bar: ← · one action · →. The action is "Read, then Continue" /
     "Answer, then Continue" on slides and quizzes, a locked "Finish this step first" while a work step is
     unfinished, and "Next step →" once it is done. This is the live Blip and Doodle rail.
   - **Instructions and the step list never show together.** When the work happens on the main board (Quiz
     Master's code steps), the instruction is the board's headline, not a rail item.
   - Picking a step in the rail, or its Next, opens that step's slides, never the previous step's work.

## 10. Before a lesson is called done

1. Write the outline first (steps, slides, minutes, all 8 quiz questions, pictures, what is saved). Pressure-test it
   three times (learning, classroom, build) and write down what changed.
2. `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons`, `pnpm test:client` pass; gate proofs saved in
   `client/src/data/projects/proofs/`.
3. Play the whole lesson three times in fresh browsers at 1366×768, 1024×768 and 1180×820, answering wrong first,
   breaking and repairing, and replaying.
4. The 8-lens bug bash: child, teacher, learning designer, subject expert, visual designer, storyteller, parent,
   sceptical tester. Write the findings down.
5. Played on staging as a paid 1:1 student, with screenshots.
6. A timed session with real children (Lesson 1 and one lesson per batch).
7. Suneet plays it and approves.

---

## 11. What the live lessons look like (measured)

| | Grades 1-2 (live) | Grades 3-5 (live) |
|---|---|---|
| Onboarding slides | 4-5 | 4-5 (L1, L2: 5; L3-L9: 4) |
| Steps | 10-13 | 11-12 (measured 2026-10-28; the old "9" here was wrong) |
| Unplugged | step 2 (or 3) | step 1 or 3 |
| Debug | one step | one step (L7-L9 use a "Fix the ..." step) |
| Quiz of 3 | middle | step 4 |
| Quiz of 5 | second-to-last | step 8, with 1 transfer question |
| Last step | "What we learned", from the child's real work | "What We Learned", from the child's saved work |
| Text-only slides | 0 | 0 |
| Coded figures per lesson | 22-32 | 14-18 |
| Right rail | the step list (instructions only beside a live rail output or game, §9.7) | the step list + ← action → bar |
| Questions and predictions | main board | main board |

## 12. Disagreements between older documents (resolved by §3)

- Quiz format: the kit's 3 + 5 vs the redesign's one check of 2-3 questions → R3.
- Unplugged and debug in every lesson vs "never add an unplugged moment just because a rule says so" → R4, R5 (the
  unplugged step must have a real reason).
- Right rail: quiz preview (redesign) vs "step activity only" (a later reviewer) vs the step list (live lessons) → R2.
- Live vs recorded (the 2026-10-08 decision vs the later authoring kit) → R1.
- Mistake Log vs Check Log → R7.
- Teacher notes field (`teacherNotesHidden` was named but never built) → R8.
- "The model" wording prescribed by the L1 authoring spec vs "never 'the model'" → §5.2.
- Selection shown with a ✓ before checking (L1 spec) vs neutral until checked (live guide) → §7.6.
