# G6-8 critique: Doodle Lesson 1 core learning (child's first-time view)

10 November 2026. Review only: no code, no edits, no staging.

**Reviewed:** G1-5's proposed L1 core (its four ideas and the exit sentence), as sent by message today.

**Against:**
- the Grades 1-2 curriculum PDF (`~/Downloads/…Curriculum__Grades_1-2_(Little_Champs).pdf`, text extracted today);
- manuscript 19;
- the engine and packs in `~/class-lab-doodle-l1`;
- `docs/ai-studio/g1-2/lesson-1-concy-grounding.md`;
- `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md` (10 Nov decisions).

## Verdict: PASS with fixes (one P0 decision first)

The restart is right.
- The curriculum's own first topic for Module 8 is "What is a machine that learns? No jargon, lots of examples." (PDF p.6).
- The grade theme is "machines follow instructions, and they are the one giving them" (p.1).
- The bridge from 60 classes of giving steps to a machine that learned from examples is the correct first move. The closest-card mechanism was too much for a first meeting.

Four things need fixing before examples and story are written:
1. Decide what Concy is (P0).
2. "Lots of examples" plants a misconception that L5 later has to undo (P1).
3. "Guess" does not cover the AIs in M9 and M10 (P1).
4. "Like I do" contradicts "doesn't think like a person" (P1).

## P0

**P0-1 · Class 61 is not the child's first contact with AI in our product. Concy is.**
- The curriculum says "AI is switched off for the first 45 classes … introduced supervised from module 8" (PDF p.3).
- Suneet overrode that on 3 Nov: Concy stays on across all grades. This is recorded in our QA decision notes; verify it in code before writing copy.
- Concy's chat is a live model call (`lesson-1-concy-grounding.md:52`, `api/_generation/aiAssist.ts chat()`).
- So a Grade 1 child arriving at class 61 has had an AI helper on screen since class 1. The first thing a 7-year-old will ask when told "today we meet AI" is: **"Is Concy an AI?"**
- The core does not answer that. If L1 then says "AI guesses and can be wrong", it silently covers the helper the child already trusts.
- **Fix (Suneet's decision).** Recommended answer: **yes, and use it.**
  - "Concy is an AI helper. Concy learned from lots and lots of words people wrote. Concy can be wrong too, so you check Concy too."
  - This turns the child's 60 classes of experience into the anchor, which is better than any made-up example.
  - It sets up M9 (talking to an AI) directly.
  - It does not break manuscript 19's rule. That rule says Concy is not *the picture classifier*; it never said Concy is not an AI.
  - The character's face is drawn by people. The AI is the computer behind its words.
  - Required alongside: Concy must stop sounding like a person who knows things. Grounding doc §2 already bans "thinks".

## P1

**P1-1 · "Lots of examples" is false for our own AI and plants L5's misconception.**
- Concy's prepared picture AI has **6** cards (`packs.ts:1525-1534`, 3 Circle + 3 Triangle). The child's own model has 8.
- The engine does not "learn" in a training run. It keeps the examples and compares against them (`engine.ts:161-166`: "The trained model IS the example set").
- The table already lists "More cards always make it better" as L5's misconception to correct. An exit sentence of "learned from **lots** of examples" teaches the opposite of that in lesson 1.
- **Fix:**
  - Exit sentence: "AI is a computer that learned from **examples** people gave it."
  - Size belongs to a teacher line only: "Big AIs like Concy got huge piles of examples. Our picture AI got a few cards. You'll make some for yours."

**P1-2 · "Guess" is honest for the picture AI but wrong-shaped for M9 and M10.**
- A name for a drawing is a guess with a right answer. M9's story machine and M10's picture making produce **new things**. A story is not a guess, and a generated picture cannot be "wrong" in the same way; it can be not what you asked for.
- M9's real risk is different again: an answer that is false but **sounds sure**. M9's curriculum topic is "Checking the answer. Is this true? How would I know?"
- **Fix:** idea 3 becomes "AI gives its best try. A try can be wrong, even when it sounds sure."
  - Keep **"guess"** as the word for the picture AI inside M8; there it is exact.
  - The module-spanning truth is "can be wrong, even when it sounds sure". That carries to Concy (now), M9 (answers) and M10 ("not what I asked for, so I change my words or pick another").

**P1-3 · The dog analogy contradicts idea 3 in the child's own words.**
- Idea 2's child sentence is "It learned from lots of examples, **like I do**."
- Idea 3 says "It doesn't think or know like a person."
- A 6-year-old cannot hold both. The analogy also hides the part that matters: you learned "dog" because **someone showed you dogs and said "dog"**.
- **Fix:**
  - Keep the analogy, pointed at that part: "Someone showed you dogs and said 'dog'. People showed the AI examples and gave them names." That plants L2's "picture + its right name" for free.
  - Drop "like I do".
  - Add the contrast a child can see: "You still know a dog that's upside down or in a costume. The AI can get mixed up." Say this as a teacher line, without demoing it; L4 owns that demo.

**P1-4 · Idea 4 ("I'm the boss. I check.") is the wrong safety frame for age 6-7 on its own.**
- Strength: it matches the grade theme and gives the child agency.
- Problem 1: a Grade 1 child cannot verify most AI answers alone, especially M9's facts.
- Problem 2: the curriculum makes AI **supervised** (p.3). M15 teaches "Something feels wrong: spotting it and telling an adult."
- Problem 3: "boss" also suggests the AI must obey. M9 "Setting rules" will show that it doesn't always.
- Problem 4: for Concy, the child did not give the examples, so "people give the examples" must not read as "*I* gave Concy its examples".
- **Fix:**
  - The idea: "**People are in charge.** People made it and gave it examples. People check what it says and decide what to do."
  - Child sentence: "**I check, and I ask a grown-up.**"
  - "Boss" can stay as a classroom chant if Suneet likes it, but not as the concept.

**P1-5 · The core has no observable evidence, and no requirement that the child meets a real AI in L1.**
- Each idea ends in a sentence to repeat. Repeating a sentence is weak evidence for a 6-year-old.
- An L1 that only *talks about* AI fails the AI Studio bar ("What's the point of AI Studio if AI is off", Suneet, 28 Oct).
- It also risks the opposite failure to the one Suneet rejected: an abstract lecture instead of the same lesson in slides.
- **Fix:** add one evidence line per idea to the core. These are acts, not activities.
  - **Idea 1/2:** sort "someone wrote the steps" (their own block program) from "it learned from examples" (an AI naming a drawing).
  - **Idea 3:** see a real AI answer once and say fits / does not fit / not sure.
  - **Idea 4:** choose "I check" or "ask a grown-up" for a case.
- Add a requirement: **the child sees Concy's prepared picture AI answer a real drawing at least once** (no mechanism shown). That also hands L2 its question: "Could we make our own?"

## P2

- **P2-1 · Give the child the shape of the whole AI Studio track in one line,** because L1 opens it.
  - Suggested line: "AIs do different jobs. Some name pictures, some answer questions, some make pictures and voices. All of them learned from examples."
  - That is the hook for M9-M11, at no extra concept cost.
- **P2-2 · Naming collision ahead.** Today's decision makes M8's recognizer "the picture AI". M10's tool *makes* pictures, and children will call it "the picture AI" too.
  - **Fix:** lock M10's name now, e.g. "the picture maker", so the two never share a name.
- **P2-3 · Concy as a character.** Children may believe Concy is alive. L1 must not add to that.
  - No "Concy feels / Concy knows".
  - Teacher line if asked: "People drew Concy. A computer makes Concy's words."
- **P2-4 · Privacy.** Since Concy chat is already open to the child (P0-1), the teacher's notes for L1 should carry one hold line if a child asks what to tell Concy: "Never tell an AI private things like where you live." It should not be a learning goal; M9 and M15 own safety.

## Answers to the six questions

1. **Right first lesson?** Yes in emphasis: bridge, examples, can be wrong, people in charge.
   - "One idea" is really four, but three of them are short supports for the central contrast "steps someone wrote vs examples". Assess that contrast; treat the rest as framing.
   - "Too little" only if L1 never shows a real AI (P1-5). "Too much" only if "lots" and "guess" stay (P1-1, P1-2).
2. **Truth.** These are true:
   - "learned from examples": classifier, chat and picture generation all are;
   - "doesn't only follow steps someone wrote": the "only" keeps it true, since it still runs on code;
   - "doesn't think or know like a person".

   These are false or misleading:
   - "lots" for our 6-card AI;
   - "guess" as the word for generative output;
   - "like I do".
3. **Setup for later modules.**
   - **M8 L2-L10** needs from L1: examples carry **names** (P1-3 fix), the picture AI met once (P1-5), and the fits / does not fit / not sure words, which L3's mat reuses.
   - **M9** needs "sounds sure, can be wrong" (P1-2) and "Concy is an AI" (P0-1).
   - **M10** needs "it makes a try, and you can ask again or pick" (P1-2), plus a distinct tool name (P2-2).
   - **M11** needs nothing beyond "the words come from you". Its curriculum line "Writing it themselves first" fits idea 4.
   - Nothing in the core contradicts M8-M11 once the P1 fixes are in.
4. **"I'm the boss."** Not on its own; see P1-4. Use "people are in charge; I check, and I ask a grown-up."
5. **Where "how it picks an answer" lands.** Recommend the **start of L3**, before fair testing, because it creates a causal chain a child can follow in one class:
   1. It says the name of the card most like your drawing.
   2. So a card you taught it finds itself.
   3. So a fair test is a new drawing.

   **Prerequisites:**
   - L2 must not depend on the mechanism. Its first try after Teach is read at L1 level: it gave a name, you check. Its Grade 2 goal ("a wrong name could cause a wrong guess later") only needs "it uses the names you gave".
   - L4 ("the card it used explains the name") and L6 depend on it, and both come after L3.

   **Fallback:** the second half of L2, on the child's own cards. That adds load to the heaviest drawing lesson; consider 3+3 cards there (manuscript line 71: 4+4 is a scaffold, not a rule).

   Either way, L1's "How we teach" and "Learning goal" cells in the objectives table must be rewritten together. The L3 row then gains the mechanism, and its "help we take away" cell needs re-checking.
6. **Not in a first lesson:**
   - the jargon words "model", "training data", "algorithm", "neural network";
   - similarity numbers or bars;
   - making, testing or tricking (L2-L4);
   - typing to a chat AI (M9, and Grade 1 cannot type);
   - "AI is smarter than you" or "AI will take over" in either direction, including failure gags played for laughs, which teach "AI is dumb";
   - "Concy feels";
   - drawings or details about the child's own family or home;
   - a quiz that tests the definition sentence word for word instead of the sorting act in P1-5.

## What clears it

1. Suneet decides P0-1, what Concy is. Recommendation: Concy is an AI helper and the L1 anchor.
2. The core is rewritten with P1-1 to P1-5. Suggested exit sentence:

   > "AI is a computer that learned from examples people gave it. It can be wrong, even when it sounds sure. People are in charge: I check, and I ask a grown-up."

3. The objectives table's L1 and L3 rows are updated together (Q5).

Then the examples pass can start.
