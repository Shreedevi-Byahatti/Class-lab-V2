# G6-8 critique: Lesson 8 examples pass, "What confuses it, and why?"

10 November 2026. Review only. Nothing edited, no Supabase, no network or AI calls.

**Read:**
- `teach-the-machine-decks/lesson-08/`: all 18 slides and notes (`decktext.py`), the HTML of `last-time`, `tricky-list`, `hard-try`, `reason-1`, `reason-2`, `reason-3`, `check-reason`, `g2-tiny` (reveal attributes, chip colours, SVG sizes and stroke widths), and the shots `03`, `05`, `07`, `09`, `10`, `11`, `12`, `13`, `15`, `16`.
- `EXAMPLES-BRIEF.md`, the G6-8 `REVIEW-BRIEF.md` and `EXAMPLES-REVIEW-BRIEF.md`, the L1 and L10 examples critiques, and my L8 deck critique.
- For cross-lesson checks: the L5 and L6 deck text (`decktext.py`), shots `lesson-01/10-meet-picture-ai`, `lesson-05/05-check-which`, and `deckExamplesL5/L6/L7.test.ts`, `fixKinds.test.ts`.
- Code: `client/src/lib/blockly/stages/DoodleBench.tsx:570`, `client/src/lib/doodle/testQuestions.ts:41-44`, `DoodleTestDesigner.tsx:152,168`, root `package.json:29`.

**Ran:**
- `deckExamplesL8.test.ts` + `trickCards.test.ts` (tsx `--test`, in `class-lab-doodle-l1/client`): **11 of 11 pass** (7 + 4).
- My own probe, `scratchpad/l8-ex/probe.mts` and `tiny.mts`, k = 1 at the pack raster. Every number the builder reported matches:

| Drawing | AI | Says, via | Nearest Circle / Triangle | Gap |
|---|---|---|---|---|
| delivery-star | doodle-l1-teacher | Triangle, l1teach-triangle-1 | 0.429 / 0.628 | 0.199 |
| trick-tall-thin | doodle-l1-teacher | Triangle, l1teach-triangle-3 | 0.469 / 0.845 | 0.375 |
| trick-upside-down | doodle-l1-teacher | Circle, l1teach-circle-2 | 0.471 / 0.326 | 0.145 |
| trick-upside-down | teacher + kind-down-1 | Triangle, kind-down-1 | 0.471 / 0.891 | 0.420 |
| practice-triangle-3 | L6 booth, wrong name | Circle, sneaky-card | 0.902 / 0.838 | 0.064 |
| practice-triangle-1 | L6 booth, wrong name | Triangle, sneaky-triangle-2 | 0.867 / 0.959 | 0.091 |
| guest-tiny-1 | doodle-l1-teacher | Triangle, l1teach-triangle-1 | 0.644 / 0.677 | 0.033 |
| guest-tiny-1 | doodle-practice | Circle, practice-circle-1 | 0.749 / 0.714 | 0.035 |
| kind-down-1 | doodle-l1-teacher | Circle, l1teach-circle-1 | 0.486 / 0.347 | 0.139 |
| kind-down-1 | teacher + kind-down-1 | Triangle, itself (1.000) | | |
| kind-down-2 | doodle-l1-teacher | Circle, l1teach-circle-2 | 0.473 / 0.373 | 0.101 |
| kind-down-2 | teacher + kind-down-1 | Triangle, kind-down-1 (0.854) | | |
| guest-tiny-1 drawn 2x bigger | doodle-l1-teacher | Circle, l1teach-circle-2 | 0.840 / 0.563 | 0.277 |
| practice-triangle-4 turned 270° (L5's proposed sideways card) | doodle-l1-teacher, and teacher + kind-down-1 | Circle, l1teach-circle-2 (both) | 0.507 / 0.426 | 0.081 |

**Not checked:** whether any L5 slide SVG is drawn from kind-down-2's strokes (L5 notes name it only as "NOT kind-down-2"); whether the current L3 lesson still uses the "Small circles" test question; notes length in characters.

## Verdict: PASS with fixes

The pass is careful and true:
- every printed answer is a real k = 1 run, pinned, with a gap of at least 0.05;
- chips are neutral (answers `#FFFDF8` with a `#3B4A6B` border, example tags `#F6E7D2`);
- the only coloured chips are the "We checked" verdicts, which is their job;
- `check-list` reveals each answer after thumbs (`data-build-in="pop 1..3"`);
- the five "your drawing" slots stay empty;
- the drawings match L1, L4, L5, L6, L7, L9 and L10 on the same AI.

All five P1s from my deck critique are fixed (see the last section).

There is no P0 and there are four P1s:
- the check repeats the reason-1 drawing;
- the reason-2 labels can't be checked by eye;
- the tiny slide tells the teacher to run a near tie live;
- one truth note cites the wrong proof.

## P1

**P1-1 · `check-reason` reuses the `reason-1` drawing (flag 1).**
- Children answer from memory ("children saw this drawing on Reason 1", `check-reason` notes).
- The builder's swap, kind-down-1, is the wrong card. It is **example B** in Lesson 5: the class pointed to it and watched it get added ("B = doodle-l5-kinds/kind-down-1", L5 `check-which` notes; visible on `lesson-05/05-check-which.png`).
- Shown in L8 as a fresh test that comes back Circle, it contradicts L8's own `check-list` line 2: "a drawing we taught it with ... isn't a fair test". On the L5 class AI it finds itself (1.000).
- **Fix:** use `doodle-l5-kinds/kind-down-2`.
  - On `doodle-l1-teacher` it says Circle via l1teach-circle-2 (0.473 / 0.373, gap 0.101), and Circle on `doodle-practice` too (via practice-circle-1, 0.570).
  - It never appears on an L5 slide (L5 notes only).
  - It still flips to Triangle on any AI that learned an upside-down example (0.854 via kind-down-1). So:
    - the pill reads "Our example · the picture AI from Lesson 1";
    - notes: "Shown on the prepared picture AI, before Lesson 5's new example. Don't run it on a child's own picture AI: there it may say Triangle."
  - Pin kind-down-2 in `deckExamplesL8.test.ts` in place of kind-down-1.
- **Later:** if L5 adopts the sideways card (practice-triangle-4 turned 270°), move `check-reason` to it.
  - It is Circle via l1teach-circle-2 (gap 0.081) with or without kind-down-1. So it is reason 1 on every class AI, and it is the class's real L5 "stayed wrong" case.
  - It also tests transfer: "none of its triangles point **this way**", not a repeat of "point down".
  - Do not use `sam-sideways` (gap 0.066): it is L9's reveal.

**P1-2 · `reason-2` labels "most alike to it" / "most alike to another" are true but can't be checked by eye (flag 2).**
- The engine side is pinned:
  - practice-triangle-3 → via sneaky-card (0.902);
  - practice-triangle-1 → via sneaky-triangle-2 (0.959).
- But on `10-reason-2.png` all three are plain upright triangles. They are 0.831 alike to each other, and 0.902 / 0.867 alike to the wrong example.
- "Another" doesn't say another *what*, and nothing on the slide lets a child see which example each drawing reached.
- L6 handles this with a real run and "all or only some?" (L6 `check-2`), and its `reach` slide label is "Most alike: the wrong example".
- **Fix:** show what the bench really shows after a test ("It picked this card", `DoodleBench.tsx:570`).
  - Under drawing 1: a small "it used" thumbnail of sneaky-card, tagged Circle.
  - Under drawing 2: sneaky-triangle-2, tagged Triangle.
  - Replace the two labels with "It used: the wrong example" and "It used: an example named Triangle".
  - Replace the side line with L6's title: "A wrong name tricks only drawings like it."
  - Now the reason-2 picture uses the same "look at the example it used" move that `find-reason` Q2 teaches.

**P1-3 · `g2-tiny` notes: "DO: Run it on the picture AI from Lesson 1 (it says Triangle)" (flag 3).**
- guest-tiny-1 is a near tie on both AIs: 0.033 and 0.035.
- The L8 bench classifies a freshly drawn ink, not a pack card (`DoodleBench.tsx:370,411`). Guest cards run only in `DoodleTestDesigner` guest mode (`:152,168`), and whether L8 has that is not checked.
- A teacher redrawing a tiny circle can easily get Circle. Then "Two picture AIs gave it two different names" would be visibly false in class.
- **Fix:**
  - Change DO to: "Tell, don't run: this prepared drawing said Triangle on the picture AI from Lesson 1, and Circle on another picture AI."
  - Add: "A tiny circle you or a child draws may get either name. That is the point: tiny drawings are shaky."
  - Keep "no prediction asked" (it holds now).

**P1-4 · `reason-1` truth note cites the wrong proof.**
- The note says "Proven in Lesson 5 (fixKinds.test.ts, practice AI): one added upside-down Triangle example changes it to Triangle while a pointing-left triangle stays Circle".
- `fixKinds.test.ts:15` adds **two** kind cards and never checks pointing-left.
- The one-example proof is `deckExamplesL5.test.ts:40-47`, on both AIs.
- **Fix:** "Evidence for the reason: adding ONE upside-down Triangle example (kind-down-1) turns this drawing to Triangle on doodle-l1-teacher, via kind-down-1 (0.891 vs 0.471). Pinned by deckExamplesL5.test.ts." This is the evidence line the L10 critique asked for. Use the same line in `check-reason`'s truth block.

## P2

| # | Where | Problem | Fix |
|---|---|---|---|
| P2-1 | module | Root `test:client` (`package.json:29`) runs `trickCards`, `fixKinds`, `sneakyCard` and `friendCards`, but none of `deckExamplesL3..L9.test.ts`. All of them are untracked (`git status ??`). So no gate re-checks the printed answers if a pack or the engine changes. | One change at merge time: add every `deckExamplesL*.test.ts` to `test:client`. Not this builder's to make. |
| P2-2 | `hard-try` | The tall-thin triangle is a sliver about 85px tall at 1280 (about 128px at 1920) in a 254px box (`07-hard-try.png`). Same as L10 P2-2. | Scale the drawing to fill the box height. |
| P2-3 | `reason-1` | The three example triangles are about 90px inside 174px boxes, with empty space above and below. | Boxes about 200px, drawings filling them. |
| P2-4 | `check-reason` | The example it used (l1teach-circle-2) is a jagged "gear" circle (`13-check-reason.png`). A child may say "that's not a circle, so its name is wrong: 2". | Add WATCH FOR: "It's a wobbly circle. Its drawing and its name agree (Lesson 6: wobbly is fine)." The strokes are real, so keep them. |
| P2-5 | `g2-tiny` | "How could we find out? (Test the same drawing, drawn bigger.)" has no evidence line. | Pin and cite: guest-tiny-1 drawn 2x bigger → Circle on doodle-l1-teacher via l1teach-circle-2 (0.840 vs 0.563). Say it as a told G2 result only. |
| P2-6 | `hard-try` | A ⭐ emoji sits beside "It fit this one", in the lesson where a star is the never-taught drawing. | Use ✓, or drop it. |

## Builder flags

**(1) A fresh drawing for `check-reason`.**
- Yes, swap. But **not** kind-down-1: it is L5's example B, and it breaks L8's own fair-test rule (P1-1).
- Use kind-down-2 (gap 0.101) with "the picture AI from Lesson 1" on the slide and the repaired-AI warning in the notes.
- Move to the L5 sideways card if L5 adopts it.

**(2) The `reason-2` labels.**
- Engine-honest, child-uncheckable.
- Replace them with the example it used, shown, and align with L6's words (P1-2).
- No predict or which-drawing question is asked here, so rule 3 is not at stake.

**(3) The tiny near tie as the G2 case.**
- Acceptable, on G6-8's conditions:
  - "Two picture AIs gave it two different names" is true at the pack raster (Triangle 0.677 / 0.644; Circle 0.749 / 0.714);
  - it is pinned, and the test asserts both answers and that both are near ties;
  - no name is printed and no prediction is asked;
  - Grade 1 skips the slide.
- The notes fail one condition: they say to *run* it live (P1-3). Make it told-only and add the redraw caveat.
- **Outside this deck:** `testQuestions.ts:41-44` has a "Small circles" test ("Draw a small circle, as small as a coin") that uses `doodle-l3-guest-tiny`. If L3 still uses it, that conflicts with R2. Not checked.

## Deck-critique P1s: all fixed

| Deck P1 | Fixed? | Where |
|---|---|---|
| R1 "kind" used for a name | Yes. The only "kind" left is "teach that kind" (correct sense) on `three-reasons`, `reason-1` and `learned`. | grep of the slides |
| "Example it used" not stored | Yes. `find-reason` TEACHER-ONLY: "To look, the child draws the same thing again ... If it says a different name, the reason ... is 'not sure yet'". `check-reason`: "The example it used is named ___". | `find-reason`, `check-reason` notes |
| "What is it really?" before Q1 | Yes, on the slide ("First: what is it really? ___") and in the Q1 note. | `12-find-reason.png` |
| Tiny kept out of G1 | Yes. `reason-1` WATCH FOR says "Bigger or moved doesn't fool it"; `g2-tiny` says "GRADE 1: skip this slide" and "prepared drawings only"; the shape is now a circle. | `reason-1`, `g2-tiny` notes |
| Paper fallback for what the app can't list | Yes. `your-turn`: "The app can't save a reason, a hard try that fit, or a not-sure try ... write each entry on paper". | `your-turn` notes |

## What clears it

- **P1-1:** swap to kind-down-2, with the prepared-AI label and warning, and re-pin.
- **P1-2:** show the example each drawing used on `reason-2`, in L6's words.
- **P1-3:** make the tiny result told-only, with the redraw caveat.
- **P1-4:** a one-line truth-note correction.
- Then the P2 sizes.
- Module item: wire the `deckExamplesL*` tests into `test:client` when the decks merge.
