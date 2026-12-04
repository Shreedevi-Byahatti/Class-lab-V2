# AI02 versus the benchmark: the fact check (2026-12-04)

**Suneet's question:** is Curriculum V2's Teach the Machine the same module we already built? If the storyline and the
skills are the same, reuse it. If they differ, start from scratch.

**Sources:**
- **AI02:** the six v2 tabs, as exported to `docs/curriculum-v2/` on 2026-12-03, where they were compared cell by cell
  with the live sheet. I could not open the live sheet from this session. If the v2 tabs changed after 3 Dec, re-export
  them, and this check runs again.
- **The benchmark:** the five lesson files (`doodle-l1-meet-ai` to `doodle-l5-make-better`) and the ten decks, now in
  `docs/ai-studio/g1-2/teach-the-machine-decks/`.

## The answer

- **The spine is the same.** [Certain: the AI02 flagship row in `curriculum-master.csv` and the old module outline]
  - The child's own picture AI, trained on their own circle and triangle drawings.
  - A Tricky List.
  - An Expo stand that a visitor tries.
- **The lessons are not the same.** [Certain: `lesson-master.csv` and `skill-master.csv`, rows `AI02`]
  - 11 lessons, not 10.
  - A different place in the course: module 3, after `SAFE01` and `CT01` (15 lessons in). The old module was module 8,
    after 60 classes.
  - 4 of the 11 lessons differ from anything in the benchmark (N08 to N11).
  - One benchmark idea is missing from V2 (F3).
  - One V2 skill claims something this picture AI [Likely] does not do (F1).
- **So AI02 is authored from scratch,** as `ANSWERS-T1.md` Q1 already decided on 3 Dec.
- **What carries over:**
  - the benchmark's learning for the skills that match, as the starting point for AI02's own learning pass;
  - the engine-checked examples in the decks;
  - boards and pictures, only where they fit AI02's own words.

## Lesson by lesson

| AI02 lesson | What V2 says it teaches (new skills) | Closest in the benchmark | Same? |
| --- | --- | --- | --- |
| N01 Meet the guessing machine | S12 rules versus learned: two machines on screen, one with a visible rule card ("circle means go"), one trained from a tray; change the examples and see which one changes. S13 predict and check. S11 what people and computers do well (a sorting game). The Tricky List starts here. | L1 What Is AI? | **Partly.** Same: an AI learned from examples, can be wrong, and a person checks. New: a rule machine beside a learned one, the people-or-computer sort, and the Tricky List from the first lesson (the old module started it in L8). |
| N02 Teach your own AI | S01 the same right name every time. S03 training: add two examples and show one answer that changed. The teacher shows a drawing as a grid of filled and empty squares, the way the machine sees it. | L2 | **Mostly.** New: the grid view, and seeing an answer change after adding examples. |
| N03 Test with new drawings | S02 a fair test uses drawings it never learned from. S04 test with new and tricky drawings (turned, messy), and mark each answer right or wrong. | L3 | **Partly.** The fair test is the same. L3's main idea, "it compares and says the name of the most alike example", is not an AI02 skill (F3). |
| N04 Trick it | S05 make a drawing that fools it (turned, squashed, wobbly), and say what is different | L4 | **Mostly.** See F1. |
| N05 Fix it | S06 name the missing kind, teach it, retest | L5 | **Same.** |
| N06 The sneaky wrong card | S07 find the wrongly named card and fix it | Deck L6 (never built) | **Same idea.** |
| N07 Things it never learned | S08 for a drawing of neither kind, choose "not sure" instead of trusting its guess | Deck L7 | **Same,** if "not sure" is the child's choice, not the AI's (F2). |
| N08 Make it do something | S09 blocks use the checked answer to move the child's character to the right world | Deck L7's "a person checked" block (never built) | **Different.** A whole lesson, and it uses the child's own character from `SAFE01`. |
| N09 A friend's turn | S10 the AI does worse on a friend's drawings because its examples came from one person; fix it by adding theirs | Deck L9 (visitors; predict from the Tricky List) | **Different.** V2 is about fairness and retraining. |
| N10 Expo build | Practice lesson | Deck L10 | **Different.** The Expo is two lessons in V2. |
| N11 Expo day | Ship lesson; a classmate visitor draws, including things of neither kind | Deck L10 | **Different.** |
| (none) | (none) | Deck L8: the three reasons on the Tricky List | Not in AI02. The list is a thread from N01 instead. |

Same or mostly the same: 5 lessons (N02, N04, N05, N06, N07). Partly: 2 (N01, N03). Different: 4 (N08 to N11).

## Fact-check findings, before AI02's learning pass

**F1. "Squashed" may not fool this picture AI.**
- S05 says a turned, squashed or wobbly drawing fools it.
- The engine crops each drawing to its ink and stretches it to fill the grid (`client/src/lib/trainer/engine.ts:98-101`).
- A passing test shows that a tall, thin triangle does **not** fool either prepared AI
  (`client/src/lib/doodle/trickCards.test.ts:18-19`; 4 of 4 tests pass today).
- A squashed drawing is the same stretch in the other direction. So it [Likely] does not fool it either. This is not tested.
- Wobbly is not tested. Turned is tested, and it does fool it (`trickCards.test.ts:14-16`).
- **Do first:** run squashed and wobbly drawings on the engine. If they don't fool it, the skill's words change, through
  the curriculum's change log (`notes.csv` row 1).

**F2. "Not sure" must be the child's answer.**
- This picture AI always answers with one of its names. It takes the name with the most votes, and a tie keeps the
  first name (`engine.ts:182-189`).
- S08 fits that: the child chooses "not sure".
- The N07 piece "booth guide: neither or not sure" and the N10 piece "'not sure' kept" must not read as if the AI can
  say it.

**F3. AI02 has no "how it answers" skill.**
- The benchmark teaches it in L3: it compares a new drawing with its examples and says the name of the most alike one.
- In V2, the nearest thing is N02's grid ("the way the machine sees it").
- Without it, a child in N04 has no reason to give for "why did it say Circle?".
- **Your call:** teach it inside N03 or N04, or leave it out.

**F4. What the child already knows is different.**
- AI02 follows `SAFE01` (their own character) and `CT01` (grid maze, moves and turns).
- The benchmark's L1 assumed 60 classes of steps first.
- So AI02-N01 builds on `CT01`, and does not re-teach "a program is steps" (`BENCHMARK-BRIEF.md` R2).

**F5. Concy.** Decided (Suneet, 2026-12-04): AI02 does not introduce Concy in a lesson; the teacher does it in class.
So AI02-N01 introduces AI only, and the Concy honesty change does not block AI02.

## What AI02 needs that does not exist yet

[Certain that none was found by searching `client/src` today; this is not proof that none exists]

| Lesson | Needs | Today |
| --- | --- | --- |
| N01 | A rule machine ("circle means go") on screen beside a trained one | No such board |
| N02 | A drawing shown as a grid of filled and empty squares | No such diagram |
| N08 | The child's `SAFE01` character inside AI02, worlds, and blocks that act on a checked answer | A world stage exists (`client/src/lib/blockly/stages/WorldStage.tsx`), built for the October lessons; no character carries across modules |
| N09, N11 | Playtest mode: a friend or visitor uses the child's AI | Not built. The curriculum rows say the teacher plays it on her shared screen until it exists |
| N02 to N11 | Each lesson reads the child's earlier AI02 work | `BENCHMARK-BRIEF.md` G1-G4 (K2) |
| N01 to N11 | A Tricky List from N01, with entries added from N04 | The list exists (`client/src/lib/doodle/`); its use from N01 has not been designed |
