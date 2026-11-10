# Brief: the examples pass (Lessons 2–10)

The teaching decks are final (`BRIEF.md` still applies in full). This pass replaces each deck's
**"Placeholder: … chosen in the examples pass"** items with **real drawings and real picture-AI
answers**. Lesson 1 is done and is the model. Look at these lesson-01 slides:
- `meet-picture-ai`: the prepared AI's 6 real examples, drawn from their strokes;
- `it-answers`: a real right answer;
- `check-2`: a real wrong answer;
- `can-be-wrong`;
- `meet-concy`: a real screenshot.

Read the L1 examples critique first:
`~/Documents/ChatGPT/CogAT/artifacts/classlab-module-redesign-2026-11-04/G68-L1-EXAMPLES-CRITIQUE-2026-11-10.md`.

## Rules (each one was a critique finding)

1. **Real drawings only.**
   - Every drawing shown as an example, a test drawing or a visitor drawing is a real pack card. Draw it from its strokes as an SVG path.
   - Pack cards are in `client/src/lib/trainer/packs.ts` (`getPack(id).cards[].doodle`, strokes in a 0..1 box). Probe template: `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-paid-classes-grade-1-2-b56b95/98f24270-1742-4c96-95a0-ccaf32c04043/scratchpad/l1-examples-probe.mts`. Copy it to your own scratch file and run it with `cd /Users/suneetjagdev/class-lab-doodle-l1/api && ./node_modules/.bin/tsx <file>`.
   - It prints each drawing's real k = 1 answer, the example it used, and the nearest example of each name.
2. **Every AI answer printed on a slide is a real run AND pinned in a test.**
   - Use an existing test where one covers it, e.g. `trickCards.test.ts` (L4 tricks), `friendCards.test.ts` (L9), `sneakyCard.test.ts` (L6), `fixKinds.test.ts` (L5), and the truth script.
   - Otherwise write ONE new test file for your lesson: `client/src/lib/doodle/deckExamplesL<N>.test.ts`. Copy the shape of `trickCards.test.ts`: `node:test`, `classify(…, 1)`.
   - Run it and paste the result in your report. Find the client's test command in `client/package.json`; running only your file is fine.
   - Don't edit other tests or any non-test code.
3. **No near ties.** For every predict item or printed answer, the gap between the nearest example of the answer's name and the nearest of the other name must be at least **0.05**. Otherwise pick another drawing. Never use an in-between drawing as a predict item.
4. **Answer chips are neutral.** Every AI answer and every example name uses ONE plain style: `color:#1E2A44; background:#FFFDF8` (answers, with `border:4px solid #3B4A6B`) or `#F6E7D2` (example name tags). **Never colour a name** blue or orange: the fits / does-not-fit buttons use those colours, and matching colours gives the answer away.
5. **Readable drawings.** Example and test drawings are at least about **180px**, with a stroke of about **5px on screen**. A small thumbnail is OK only beside a big copy.
6. **The child's own work stays the child's.**
   - Slots for a child's own drawings, examples, Tricky List entries or results are NOT filled with invented work.
   - Label them clearly for the class, e.g. "your drawing" or "your entry".
   - If the teacher needs a model, show a real PREPARED example marked "our example" (it comes from a prepared AI, not a child).
   - Remove the "Placeholder: … examples pass" footer once nothing on the slide is a placeholder.
7. **Teaching pictures stay teaching pictures.** Generic diagrams that aren't AI results (the dogs, the picture box, arrows) may stay. Make sure their notes say they're teaching pictures.
8. **Visitors** are never named on slides ("a visitor", "a classmate"). Pack ids like `sam-*` appear only in teacher-only notes.
9. **Truth notes.** For each printed result, add a TEACHER-ONLY line: the pack, the drawing id, what it says, the example it used, the two nearest scores and the test that pins it.
10. **Use only the prepared AI the lesson's story uses.** Default is `doodle-l1-teacher` (the one shown in L1). Use `doodle-practice` or others only where the critiques or proven cases say so. Name it in the notes.

## Process

1. Read your lesson's deck, its critique (`G68-L<N>-DECK-CRITIQUE-2026-11-10.md`) and this brief.
2. List every placeholder. For each, choose the real example that best teaches the slide's idea. Probe it, and pin it in a test.
3. Edit the slides. Run `node build-viewer.mjs lesson-NN` and `node shoot.mjs lesson-NN`, and look at every changed screenshot.
4. Report back:
   - **a table:** slide | what's shown | pack / drawing id | real answer | via example | nearest scores | pinned by;
   - the test file and its passing output;
   - placeholders you kept, and why (child's own work, or no truthful example exists);
   - anything you think is wrong.

Don't commit, push, run `pnpm dev`, or touch other lessons, `lesson-01` or the shared scripts.
