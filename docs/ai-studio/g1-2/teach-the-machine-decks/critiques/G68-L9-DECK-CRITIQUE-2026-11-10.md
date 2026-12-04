# G6-8 critique: Teach the Machine Lesson 9 deck, "Does it work for other people?"

Date: 10 Nov 2026. Reviewer: G6-8 session (review only, nothing edited).

## 1. What I read

- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-09/project/deck.json` and all 18 `project/slides/*.html` (text and notes via `decktext.py`; wording scan with my own script).
- All 18 screenshots in `lesson-09/shots/` (viewed as three contact sheets).
- Contract: outline row 9 and rows 8 and 10, `TEACH-THE-MACHINE-MODULE-OUTLINE.md:63-65`.
- Deck brief: `teach-the-machine-decks/BRIEF.md` (truth rules lines 50-65).
- Objectives doc: `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md` (decisions :22-28, row 9 :51, portfolio :65, build gaps :71-80).
- Code: `client/src/lib/doodle/schema.ts:100-108`, `trainer/strokes.ts:43-47` (called only from `DoodleL1Puzzles.tsx:533,538`; the L2-L10 pad, `DoodleBench.tsx:370`, refuses only a blank drawing), `trainer/packs.ts:1648-1674`, `doodle/friendCards.test.ts`, `components/.../DoodleFriendBoards.tsx:147-180`, `blockly/stages/DoodleReference.tsx:107-112`, `doodle/ledger.ts:273-276`.
- Run: `friendCards.test.ts` (6 of 6 pass, output below). Probe: `scratchpad/l9/visitor-probe.mts` (output below).

**Could not check:** how a prepared visitor drawing is fed into a child's OWN picture AI in class (not checked); whether a visitor drawing can become a Tricky List entry in the app (an `add` needs a `cardId`, `schema.ts:103`; not traced further); the shoot overflow report (not re-run; screenshots show nothing leaving the slide); any child's own picture AI.

Run output, `friendCards.test.ts`:
```
✔ Concy's practice AI: only Sam's sideways triangle fools it
✔ Concy's Lesson 1 AI: only Sam's sideways triangle fools it
✔ an AI taught Lesson 5's new kind: only Sam's sideways triangle fools it
(+3 "taught sideways fixes it" tests) ℹ pass 6 ℹ fail 0
```
Probe output (k=1, prepared AIs only):
```
doodle-l9-friend   practice+l5kinds: sam-sideways  -> circle   via practice-circle-3 (0.545)
doodle-visitor     practice:         vis-triangle-1 -> circle  via practice-circle-1 (0.505)
doodle-visitor     practice+l5kinds: vis-triangle-1 -> triangle via kind-down-2 (0.516)
doodle-visitor     all three AIs:    vis-cloud-1 (neither) -> triangle
```
So on the same prepared AI (practice + L5 kinds), one sideways triangle is fooled and another sideways triangle is not.

## 2. Verdict

**PASS with fixes.** The deck follows the outline row closely: three objectives, the G1 act and G2 sentence in the notes, and the help taken away named on `check-predict`. Truth about the engine is good: "it always says one of the names", "testing doesn't teach it", "only Teach does", "harder isn't the same as wrong". No P0. Five P1s: the prediction can be handed to the child, "hard" flips meaning on the update card, the worked "widen the entry" example breaks the lesson's own Objective 3, the build gaps (R6) are never named, and "a small drawing looks the same to it" can be contradicted live, because the L2-L10 pad accepts tiny ink.

## 3. Findings

### P0
None.

### P1-1. The prediction can be handed to the child (`predict`, `check-predict`, `what-tricks`)
- **Problem.** Two routes give the answer away.
  - The `predict` candidate uses "a circle, an upright triangle and a sideways triangle" (predict notes), which is exactly Sam's full set (`packs.ts:1651-1655`, three cards). The teacher thinks aloud "This one? Yes, it is turned too. Point to it." The `check-predict` placeholder never says its drawings must be different. If the examples pass reuses Sam's set, the teacher has already pointed to the answer one slide earlier.
  - `what-tricks` (three slides earlier) teaches the general rule "Still turned. This can trick it." The `check-predict` placeholder asks for "at least one turned drawing". A child can pick the turned one from the rule, without looking at their list.
- **Why it matters.** The outline's help taken away is "predicts from own list, with no hint" (`OUTLINE.md:64`). If every child holds up the turned one, the check cannot tell list-reading from rule-following, so it is not evidence.
- **Fix.**
  - Add to the `check-predict` PLACEHOLDER: "Use different drawings from the `predict` slide. Never reuse the modelled set."
  - Add: "Pick drawings where reading the list changes the answer. One drawing should match a common 'hard try that fit' entry, so a child who reads their list predicts NOT hard. One should be an untaught name, so a 'name it was never taught' entry points to it." `doodle-visitor` (`packs.ts:1666-1674`: wobbly circle, sideways triangle, cloud) is a candidate. Its results are not pinned, so they can only come from the live test.
  - Add a WATCH FOR: "'I picked the turned one because turned is tricky.' Say: 'Show me where YOUR list says that.'"

### P1-2. "Hard" means two things on one card (`update`, `test`, `check-update`)
- **Problem.**
  - The `harder-test` slide says "Harder does not mean it will be wrong."
  - The `update` slide then labels outcomes "Hard, like my list said" (it tricked it) and "Not hard after all. Add it too. a hard try that fit". The same card says "not hard" and "a hard try".
  - The `test` slide's "I thought: hard / not hard" sits beside "I checked: fits / does not fit", so the child has to translate between the two.
- **Why it matters.** A 6-year-old learns "hard = wrong", which is the exact misconception `harder-test` corrects. It also blurs L8's "a hard try that fit".
- **Fix.** Use "tricked it / fit" for outcomes, and keep "hard" for the prediction.
  - Update cards: "It tricked it, like my list said. Add it." · "It tricked it in a new way. Change the entry." · "It fit after all. Add it too: a hard try that fit."
  - `test` strip: "I thought: will trick it / won't".
  - `check-update` line 2: "My list said it might trick it. It fit. I leave it off."

### P1-3. The worked example breaks Objective 3 (`reason-fits`)
- **Problem.** The notes say: after one sideways test, "the entry gets wider", and it becomes "turned triangles were hard". That is the same jump `check-one-test` line 4 marks "Not sure": "One turned drawing tricked it. So every turned one will."
- **Probe evidence.** On the same prepared AI (practice + L5 kinds), Sam's sideways triangle comes back Circle, but `vis-triangle-1` (also sideways) comes back Triangle (output above). So "turned triangles were hard" is false as a general rule, even on prepared AIs.
- **Second problem (R4).** When the examples pass fills this slide with Sam's result, nothing requires the slide to say the result is from a prepared picture AI.
- **Fix.**
  - After text: "The upside-down one and the sideways one were hard." (or for G1, "Two turned triangles were hard.")
  - Change "So the entry gets wider. Now it says more." to "So the entry says one more drawing."
  - PLACEHOLDER: "Label the example 'a picture AI someone else taught' (prepared, pinned in `friendCards.test.ts`)."

### P1-4. The build gaps are never named (R6) (`check-predict`, `update`, `reason-fits`, `check-update`, `learned`)
- **Problem.** The only fallback in the whole deck is "(or the paper strip)" on `check-predict`. No note anywhere says "device" or "browser" (wording scan). The gaps:
  - A Tricky List entry stores only `tricky / fixed / outside` (`schema.ts:100`).
  - It has no reason, no "hard try that fit", and no edit event, only add, dismiss, status, star and remove (`schema.ts:102-108`). So "Change the entry" and "Why?" cannot be done in the app.
  - The child's picture AI carries in the same browser only. On a new device it silently falls back to the prepared AI (`OBJECTIVES.md:75`). The `test` slide would then be testing someone else's examples while the child believes it is "my picture AI".
- **Fix.** Add one TEACHER-ONLY line, first on `check-predict` and `update`: "BUILD GAP: the app's Tricky List can't store a reason, a hard try that fit, or a changed entry, and work stays in the same browser only. Until it is built, every child uses the paper Tricky List strip and the teacher writes the words. Before testing, check the screen says it is the child's own picture AI."

### P1-5. "Small looks the same to it" can be contradicted live (R2) (`what-tricks`, `check-1`)
- **Problem.** Three places tell children that a small drawing never fools it:
  - the `what-tricks` SAY: "So a small drawing, a big drawing, or a drawing in the corner all look alike to it";
  - the `check-1` WATCH FOR: "Big or small, it fills the box";
  - the `what-tricks` "Bigger or moved" row, whose picture shows a small house in a corner.
- **Why it matters.** The L2-L10 test pad refuses only a blank drawing (`DoodleBench.tsx:370`). `tooSmall` is used only in the L1 puzzles (`DoodleL1Puzzles.tsx:533,538`). So a child or a visitor can draw a tiny shape today, test it, and get the wrong name. That result depends on the AI: guest-tiny-1 is Triangle on `doodle-l1-teacher` and Circle on `doodle-practice`. R2 forbids "smaller never fools it".
- **Fix.**
  - SAY → "So a bigger drawing, or a drawing in the corner, looks alike to it."
  - `check-1` WATCH FOR → "Bigger or moved, it fills the box."
  - Redraw the row as a bigger house that is off-center, not a small one.
  - Use the flag d line for tiny drawings.

### P2 (polish)
- **`what-tricks`.** See P1-5 and flag d.
- **Names for the visitor.**
  - The tested drawing is "a visitor's drawing" on `predict`, `check-predict` and `test`, but "a classmate's drawing" on `harder-test`, `one-test` and `check-one-test`. Pick one: "a visitor" for prepared sets, "a classmate" only for a real classmate's live drawing. Say which in the notes.
  - The `predict` note "never by a name" is stricter than needed: the prepared pack is titled "Sam's drawings" (`packs.ts:1650`). Say "never a real child's name".
- **Checks that echo (R5).**
  - `check-1` line 3 repeats `harder-test` and line 4 repeats `what-tricks` "This can trick it".
  - `check-update` line 4 repeats the `reason-fits` title.
  - `check-one-test` line 3 repeats the `one-test` chant "We know about this one drawing".
  - Swap each for a real misconception, e.g. `check-one-test` line 3 → "It fit a classmate's drawing. So it is a good picture AI." (Not sure).
  - `check-one-test` line 1: a thumbs down ("not true", because the "so" is wrong) is sound reasoning. Accept it alongside "not sure".
- **`update` is missing cases.** "Whatever happens, update the list" does not cover "my list didn't say, and it tricked it" (an Add, but card 1 says "like my list said") or "fist, and it fit". Add one line to the notes for each.
- **`test` tense.** "It says" above the box, "It said" in the strip. Use "It said" in both.
- **`learned` layout.** The number badge on card 3 sits higher than on cards 1 and 2 (shot 17). Top-align all three.
- **`next`.** "The starred visitor case from today" is jargon said to children. Use "The drawing you starred today can be part of it." See flag e.

## 4. Rulings on the builder flags

**a) G1 "update one entry" depends on stored reasons and carry.** Apply R6. This is a dependency, not a deck defect. The app cannot store a reason, a "hard try that fit" or an edited entry (`schema.ts:100-108`), and work carries in the same browser only. The deck must say so and make paper the default (P1-4). The G1 act stays as written: the child points and chooses add / change / add-as-fit, and the teacher writes on the paper strip.

**b) The sideways triangle is proven on prepared AIs only.** The slides themselves pass. `reason-fits`, `update` and `test` show only placeholders and three even outcomes, and nothing on a slide says it will trick the child's AI. The risk is in what the examples pass will put there:
- `reason-fits` must label the result "a picture AI someone else taught";
- its "after" wording must not generalize (P1-3; my probe shows a different sideways triangle is NOT fooled on the same prepared AI);
- "write what really happened" stays in the notes.

**c) "Harder test" = "might", not "will".** Confirmed on every slide that makes a claim:
- `harder-test`: "may not look like any of them";
- `what-tricks`: "can trick it";
- `check-1`: "might" is True and "will" is Not true;
- `check-one-test` line 4: "every turned one will" is Not sure.

The only "will" left is in the prediction questions on `predict` and `check-predict` ("will be hard"). That is the content of a prediction, and the notes hedge it ("I don't know yet. Only a test will tell"). Acceptable. Optional polish: "Which one might trick it?" The real wording leak is "hard" meaning "wrong" on `update` (P1-2).

**d) G2 tiny-circle extension.** It is allowed only as a note (decision 3, `OBJECTIVES.md:26`; the outline row does not include it), and it must follow R2. The current line, "a VERY tiny drawing can also trick it … only a case that has been tried on the picture AI first", misses three things:
- the planned demo must use a prepared drawing;
- the result depends on the AI (guest-tiny-1 is Triangle on `doodle-l1-teacher`, Circle on `doodle-practice`);
- a child CAN make a tiny drawing live and test it. **Correction (coordinator, verified by me):** `tooSmall` (`strokes.ts:43-47`) is called only in the Lesson 1 puzzles (`DoodleL1Puzzles.tsx:533,538`). The L2-L10 test pad refuses only a blank drawing (`DoodleBench.tsx:370`, `const blank = strokes.length === 0 || isBlank(pixels)`). An earlier draft of this ruling said the pad refuses tiny ink. That was wrong and is withdrawn.

Replace it with: "GRADE 2 extension: a very tiny drawing can trick SOME picture AIs because it loses its detail. For the demo, use a prepared tiny drawing already run on THIS picture AI. The same tiny circle gets Triangle from one prepared AI and Circle from another. If a child or a visitor draws something tiny today and it gets the wrong name, that is an honest result. Write it on the list and don't say 'small never fools it'." It stays a told-only G2 line, never a check (R4). Because a child can test tiny ink live, the G1 copy that says small drawings look the same is now a P1 (P1-5).

**e) The starred visitor case for L10.** It belongs, as the one SAVE line, not as a slide or a checked objective. Reasons:
- L10's row needs "one real result with a person's check" (`OUTLINE.md:65`);
- the portfolio table names "The starred visitor case | L9" (`OBJECTIVES.md:65`);
- the app already stores a star, one per list: `schema.ts:107`, `ledger.ts:273-276`, and `DoodleFriendBoards.tsx:156` unstars the others;
- L10 reads that star: `DoodleReference.tsx:107-112`.

Tighten the SAVE line to: "SAVE: star ONE real tested visitor case (label it 'a visitor' or 'a classmate', never a real child's name). Same browser only; on paper, draw the star." On `next`, don't promise children the portfolio, which is unbuilt (release class C).

## 5. The seven questions

1. **Fidelity.** High.
   - Every outline cell is covered: draw differently / harder test (`draw-differently`, `harder-test`), predict-test-update (`three-steps` to `check-update`), one test (`one-test`, `check-one-test`).
   - The G1 act is in the notes of `check-predict`, `check-update` and `learned`; the G2 sentence in `reason-fits` and `learned`; builds on L3's routine (`test`), L5 (`one-test` note on re-testing after Teach), L8 (`remember-list`), and Module 9 (TEACHER-ONLY on `next`).
   - Nothing pre-teaches L10's explain-it act. Re-teaching L4 on `what-tricks` is fair recall, but it feeds P1-1.
2. **Teaches at G1 level.** Mostly yes: short lines and body text of 40-56px. The predict/test/update chant with moves (`three-steps`) is good. The "hard" muddle (P1-2) is the one place a G1 child will lose the thread.
3. **Truth.** The core engine claims are right.
   - "It always says one of the names it was taught" (`test`) and "Testing doesn't teach it" agree with the engine facts.
   - The proven case is cited correctly in the notes; the 6 tests pass.
   - Two truth breaks:
     - the generalized "turned triangles were hard" (P1-3), which the probe contradicts;
     - "small looks the same to it" (P1-5), which a live tiny drawing on the L2-L10 pad can contradict.
4. **Checks.** `check-predict` is a true act with no hint, but its evidence is weak until P1-1 is fixed. `check-update` lines 2 and 3 are the real misconceptions (good). The other checks echo a little (P2).
5. **Notes in 8 seconds.** Every note starts with a KEY line. `predict` (1398 chars) and `reason-fits` (1519 chars) bury the KEY under long CANDIDATE blocks. Move those blocks to the end (they already are) and keep them to 2 lines each.
6. **G1/G2 evidence and help taken away.** Both are present and labelled: "HELP WE TAKE AWAY" on `check-predict`, "HELP WE TOOK AWAY TODAY" on `learned`. The evidence is not yet valid (P1-1) and has no working record without paper (P1-4).
7. **Layout.** All 18 shots fit with no overflow. Placeholder footers are present, and the minimum font is 24px. Small issues: `learned` badge alignment, the `test` tense, and the `what-tricks` row picture (all P2). `next` has a sparse lower third, which is acceptable.

## 6. What clears it

Fix P1-1 to P1-5 (each is note, copy or one-picture work, with no engine dependency) and the flag d replacement line. Then re-shoot `what-tricks`, `update`, `test`, `reason-fits` and `check-update`. The P2s can go to the follow-up list (cap-review rule).
