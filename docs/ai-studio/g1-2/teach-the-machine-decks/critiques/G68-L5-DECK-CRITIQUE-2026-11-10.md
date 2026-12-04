# G6-8 critique: Teach the Machine Lesson 5 deck, "Can I make it better?"

Date: 10 Nov 2026. Reviewer: G6-8 session (review only; no deck, doc or code was edited; no Supabase, no staging, no AI calls).

**What I read**
- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-05/project/deck.json` and all 15 `slides/*.html` (text and notes via `decktext.py`).
- All 15 screenshots in `lesson-05/shots/`, viewed as two contact sheets.
- Contract: L4, L5 and L6 rows of `TEACH-THE-MACHINE-MODULE-OUTLINE.md:59-61`; deck `BRIEF.md`; `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md` decisions (`:22-28`) and the L5 row (`:47`).
- Engine and build: `client/src/lib/trainer/engine.ts:150-190`, `trainer/packs.ts:1524-1583`, `trainer/strokes.ts:28,43-47` (called only in the L1 puzzles; the L2-L10 pad refuses only blank ink, `DoodleBench.tsx:369-370`), `doodle/fixKinds.test.ts`, `doodle/trickCards.test.ts`, `doodle/ledger.ts:175-189`, `blockly/stages/DoodleBench.tsx:288`, `blockly/stages/DoodleBenchMore.tsx:1-13`.
- My own probes (scratchpad, not pinned): `probe/l5-worse-probe.mts`, `probe/l5-worse-focus.mts`, `probe/l5-worse-smooth.mts`, `probe/l5-circle-control.mts`.

**What I could not check**
- I did not run the deck in the viewer or click reveals; I judged layout from the shots.
- I did not play the L5 bench. Whether the "compare" mode re-runs a child's Lesson 4 drawing in Lesson 5 is inferred from `DoodleBenchMore.tsx:6-9` ("the probes this lesson tested on the OLD model are tried again on the NEW one") (not checked live).
- Speaker-note lengths were read by eye, not measured. All look well under 4000 characters.

## Verdict: PASS with fixes

The deck is honest and well built. It never prints an AI result. It keeps "got worse" as a told-only teaching diagram, and its notes say so. It uses turned cases only. The three objectives map cleanly onto the outline row. The checks are acts, and their wrong options are real misconceptions.

Four P1s block shipping. Two are truth gaps in the notes ("fair" now means the opposite of Lesson 3's word, and the "one it got right" control can't change if it is a triangle). One is which single example the set needs (it only holds for `kind-down-1`). The last is a missing fallback for a child whose Lesson 4 drawing isn't on this device. None is P0.

## Findings

### P1-1 `check-fair` and `same-drawings`: "fair" now sounds like the opposite of Lesson 3
- **Problem.** Lesson 3 taught "A fair test is a new drawing" (`OUTLINE.md:58`). Here line 1, "After Teach, I try a brand new drawing.", is revealed as **"Not fair"**. Neither slide's notes reconcile the two meanings.
- A related gap: nothing warns against teaching the very drawing that fooled it. `missing-kind` step 2 says "Draw one like it" but never says why not the same one. If a child teaches the fooling drawing itself, the after-test finds itself at similarity 1.0 (engine fact: a taught example finds itself). The child gets a fake "got better", which is exactly the unfair test Lesson 3 warned about.
- **Why it matters.** A 6-year-old who learned "new drawing = fair" will sign thumbs up on line 1. They are then told they are wrong about a word they were taught to use. Separately, a child can "fix" their AI with a self-match and believe it improved.
- **Fix.**
  - Retitle `check-fair` to **"Can we see what Teach changed?"**. Use reveals "Can't tell / Can tell" in place of "Not fair / Fair".
  - Or keep the word and add to the `same-drawings` notes: "TEACHER-ONLY: In Lesson 3, fair meant a drawing it was never taught. That is still true here: we never teach these drawings. Today we also use the SAME ones before and after."
  - Add to the `missing-kind` notes, step 2: "Draw a NEW one like it. Don't teach the drawing that fooled it: then it would just find itself, like in Lesson 3."

### P1-2 `you-pick` (and the demo set in `check-mark` notes): the "one it got right" control can be one that cannot change
- **Problem.** The slide says "One it got right / Is it still right?". The planned demo control is an upright triangle (`check-mark` notes: "Drawing 3, upright triangle: Triangle, then Triangle").
- Teach in L5 only **adds** one example named **Triangle**. With k=1 (`engine.ts:161-190`, Doodle passes k=1), a drawing's answer can only change if the new example becomes its most alike example. So the answer can only change **to Triangle**.
- So a triangle it already got right can never change. Only a circle it got right can "get worse". The upright-triangle control is vacuous.
- This is the same flaw as `fixKinds.test.ts:19-22` (flag a below).
- **Why it matters.** A G1 child who obeys the slide and picks a triangle has a check that cannot show the thing it is meant to watch for. The teacher learns nothing from it.
- **Fix.**
  - `you-pick` card 2 subtitle: **"A circle it got right"** with "Is it still right?" kept.
  - Notes line: "Pick a drawing with the OTHER name. Our new example is a Triangle, so a triangle it got right can't change. A circle it got right could."
  - Demo set: make drawing 3 a NEW circle. Probe result: `doodle-l1-tray/l1tray-circle-1` stays Circle on both models (practice: via practice-circle-3, 0.938 before and after; l1-teacher: via l1teach-circle-1, 0.916 before and after; `l5-circle-control.mts`).
  - Keep the upright triangle only if it is clearly labelled "stayed right".

### P1-3 `after` and `check-mark` notes: the set only holds for ONE specific example, and the notes don't name it
- **Problem.** Both notes say "add ONE upside-down Triangle example" without naming which one. My probe shows the outcome depends on which card is added (`l5-worse-probe.mts`):

| Added example | upside-down | pointing-left | tall-thin (upright) |
|---|---|---|---|
| `kind-down-1` | Circle → **Triangle** (0.891) | **stays Circle** (practice 0.471, l1-teacher 0.443) | stays Triangle |
| `kind-down-2` | Circle → **Triangle** (0.886) | **Circle → Triangle** (0.493, via kind-down-2) | stays Triangle |

- The bench offers both cards: "Or choose one of Concy's new examples", listing every card in `doodle-l5-kinds` (`DoodleBench.tsx:288`).
- **Why it matters.** If the examples pass or a teacher picks `kind-down-2`, the printed "pointing-left stays wrong" row is false on screen. The "stayed wrong" outcome the lesson relies on would vanish.
- **Fix.**
  - Name `kind-down-1` in both notes: "ONE example: kind-down-1 (doodle-l5-kinds) named Triangle. Not kind-down-2: it also flips pointing-left."
  - Add a TEACHER-ONLY line to `check-mark`: "A child's own upside-down drawing may or may not also change the pointing-left one. Report what really happened."

### P1-4 `cover`, `you-pick`: no fallback when the child's Lesson 4 drawing isn't there (R6)
- **Problem.** `cover` DO says: "Have each child's Lesson 4 drawing that fooled it ready to open." `you-pick` says children pick "from their own saved drawings and Lesson 4 cases".
- Work carries over in the same browser only (R6). There is no fallback in the notes.
- **Why it matters.** A child on a different device or with cleared storage has nothing to fix. The whole lesson hangs on that drawing.
- **Fix.** Add to the `cover` DO: "If a child's Lesson 4 drawing isn't there, they draw a new upside-down triangle and test it first, or use the prepared upside-down drawing. Note on paper which they used."

### P2s
- **`check-claims` line 2 echoes the slide before it (R5).** The line is "A drawing can stay wrong after Teach." (True). `changed-not-better` reads: "A drawing can stay wrong, or even get worse." Replace line 2 with: **"Teach can change one drawing and not another."** (True; it is what the pinned set will show.)
- **KEY lines that are stage directions.** `today` "KEY: Show the three goals. Children repeat them." and `learned` "KEY: Children say the three ideas back." Make them the idea: e.g. "KEY: Teach the missing kind, test the same drawings, changed is not always better."
- **Thumbs-up meaning drifts.** In one lesson, thumbs up means "fair" (`check-fair`), "true" (`check-claims`) and "right" (`check-mark`). In L1 it meant "fits". Pick one: thumbs up = "yes / it fits". Have `check-mark` say "Right (it fits): thumbs up", which the `after` notes already bridge.
- **`you-pick` card 1 icon.** "One that fooled it" carries a warning sign. That fights the deck's own "Fooled is not broken" (`last-time` notes). Use the Search or Star icon.
- **`learned` SAVE note.** "It is real work for their portfolio later": the portfolio is unbuilt (R6). Add "Until it exists, keep the before/after on paper." The before/after record itself does exist (`ChangeRecord`, `ledger.ts:175-189`, summary derived, never typed), same browser only.
- **Build, outside this deck (R3).** The L5 bench labels the cards "Concy's new examples" (`DoodleBench.tsx:288`) and the pack title is "Concy's upside-down triangles" (`packs.ts:1573`). Concy must not own picture-AI examples. This is a build item for the activity pass, not a deck defect.

## Rulings on the builder flags

**a) "Got worse" (R4).** Keep it told-only; the deck already does this correctly (`changed-not-better` TEACHER-ONLY: "This slide is a teaching diagram... No real 'got worse' case is pinned yet").
- Correction to the premise: `fixKinds.test.ts:19-22` does **not** show that circles don't break. It tests the AI's own taught circles, which always find themselves at similarity 1.0. The test cannot fail. It should test circles that were NOT taught.
- My probe, adding ONE `kind-down-1`, both models:
  - **Smooth child circles: no "got worse" case.** That covers 1500 `vary(CIRCLE, s, KID_HAND)` circles (0 flips each), 4000 smooth lumpy, egg, gapped and overshooting circles (0 flips), and every non-taught pack circle (0 flips).
  - **Only spiky circles flip.** With jitter 0.09, 15 of 1329 flip on practice and 45 of 1249 on l1-teacher. Examples, both models: `vary(CIRCLE, 63, {rot:0.5, scale:[0.5,1], jitter:0.09, shift:0.08})` goes Circle (practice 0.607 / l1-teacher 0.498) to Triangle via kind-down-1 (0.742). Seeds 62 and 100 also flip on both. One milder case: `vary(CIRCLE, 952, {rot:0.35, scale:[0.6,1], jitter:0.06, shift:0.07})` on l1-teacher only, 0.673 → 0.688 (thin margin).
  - I rendered these. They look like spiky scribbles: a person would answer "not sure", not "circle". So they cannot be an honest "right before, wrong after" demo.
  - From the coordinator, not re-probed by me: a real "fix made it worse" case exists in L6's tray. `guest-tiny-1` (a tiny circle) is Circle with the wrong name in place and Triangle after the fix (`doodle-l6-sneaky`). It is tiny, and it comes from a different change (fixing a name, not adding a kind), so R2 keeps it out of L5.
- **Result: got-worse is real in the engine but only for messy or tiny drawings. There is no honest pinnable case. Stay told-only, teacher/G2 line, never a G1 check.** Also fix `fixKinds.test.ts:19-22` to use held-out circles.

**b) Pin the one-example set before L5 ships.** Add a test (e.g. `client/src/lib/doodle/fixOneKind.test.ts`) that does the following for **both** `doodle-practice` and `doodle-l1-teacher`, with k=1:
- **Base:** the pack's own cards.
- **After:** base plus exactly ONE example, `doodle-l5-kinds` **`kind-down-1`** named triangle.
- **Assert before → after:**
  - `trick-upside-down`: circle → triangle;
  - `trick-pointing-left`: circle → circle;
  - a NEW upright triangle (e.g. `trick-tall-thin`, or `vary(TRIANGLE, 99001, …rot 0.08)`): triangle → triangle;
  - a NEW circle (`l1tray-circle-1`): circle → circle.
- **Also assert** that `kind-down-2` alone DOES flip pointing-left. That locks in why the card is named.
- **Rule:** no name goes on `after` or `check-mark` until this is green.

**c) "The child picks" with the `you-pick` menu.** The scaffold is acceptable for G1. Six-year-olds will not invent a control, and the outline's help-taken-away is still met: the child chooses the actual drawings and says why. Two fixes:
- **Order the reveal.** Make the three cards reveal (pop) only after the teacher asks "Which drawings will you run again?" and hears a first pick.
- **Withhold more for G2.** Hide card 2 until the child is asked "What else should you check?"

Card 2 must also become "A circle it got right" (P1-2), or the scaffold teaches a check that can't fail.

**d) Turned cases only (R2).** Applied and passing.
- A grep of every slide for tiny/small/smaller found no slide copy.
- `last-time` names turning only ("A turned drawing can fool it"), and its ASK uses "bigger, or move it".
- One gap remains in `you-pick`. The L2-L10 test pad refuses only a blank drawing (`DoodleBench.tsx:369-370`). `tooSmall` is called only in the Lesson 1 puzzles (`DoodleL1Puzzles.tsx:533,538`). So a child CAN have a tiny Lesson 4 case and pick it as "Another tricky one". A tiny drawing that is wrong for lost detail won't be fixed by an upside-down example, and that muddies "teach the missing kind". Add to the `you-pick` notes: "Pick turned ones. If a child's tricky one is very small, ask them to pick a turned one today." (P2)

## Answers to the 7 questions

1. **Fidelity.** It matches the outline row (`OUTLINE.md:60`):
   - missing kind on `missing-kind` and `check-which`;
   - same drawings before and after on `same-drawings`, `check-fair` and `after`;
   - changed is not better on `changed-not-better` and `check-claims`;
   - not every drawing on `not-all`;
   - G1 act on `check-mark`; G2 sentence on `not-all`; help taken away on `you-pick`.

   It does not pre-teach L6: `next` notes say "Don't answer the question today".
2. **Teaches at G1 level.** Yes. Short lines, one idea per slide, hand-sign acts. `check-mark` asks for 9 signs (3 rows × 3). Consider G1 doing rows 1 and 3 only.
3. **Truth.** No false slide claim. The engine statements in the notes are correct:
   - k=1 most-alike (`after` notes);
   - only Teach changes it;
   - worse is possible in principle (my probe confirms, messy drawings only).

   The gaps are P1-1 (self-match), P1-2 (vacuous control) and P1-3 (which card).
4. **Checks.** These are good acts with real misconceptions:
   - `check-which`: A is "one more of what it has";
   - `check-fair`: line 3 is redrawing neater;
   - `check-claims`: lines 1, 3 and 4.

   Faults: `check-claims` line 2 echoes the slide before (P2), and `check-fair`'s "Not fair" on a new drawing collides with L3 (P1-1).
5. **Notes in 8 seconds.** Mostly yes: the KEY line comes first and the labels are clear. `today` and `learned` KEYs are directions, not ideas (P2). `check-mark` notes are long but scannable.
6. **G1/G2 evidence and help taken away.** Present and correct:
   - G1: `check-mark` notes and `learned` EXIT CHECK;
   - G2: `not-all` and `learned`;
   - help taken away: `you-pick` "WHAT YOU NO LONGER DO".

   They need the R6 fallback (P1-4) and the circle control (P1-2).
7. **Layout.** All 15 shots are clean: no overflow, readable 24px+ placeholders, good fill. `next` and `cover` are sparse by design, matching L1.

## What clears it
1. P1-1: reconcile "fair" with Lesson 3, and warn against teaching the fooling drawing itself.
2. P1-2: make the control "a circle it got right" in the `you-pick` card and the demo set (`l1tray-circle-1`).
3. P1-3: name `kind-down-1` in the `after` and `check-mark` notes.
4. P1-4: add the missing-L4-drawing fallback to the `cover` notes.
5. Flag b: the `fixOneKind` test (spec above) is green before any name is printed on `after` or `check-mark`.
6. Fix `fixKinds.test.ts:19-22` to test held-out circles (G6-8/engine item, not the deck).

P2s can follow in the examples pass.
