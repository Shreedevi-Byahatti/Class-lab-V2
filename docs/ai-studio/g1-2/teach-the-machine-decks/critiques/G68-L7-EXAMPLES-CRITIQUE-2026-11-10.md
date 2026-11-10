# G6-8 critique: Lesson 7 examples pass, "What about things it was never taught?"

10 November 2026. Review only. No deck, test or code was edited. No network, no AI calls, no Supabase.

**Read:**
- `teach-the-machine-decks/lesson-07/`: all 16 slides as text (`decktext.py`), the notes, and the shots `03-last-time`, `04-predict`, `06-why-a-name`, `07-check-1`, `08-concy-not-sure`, `11-the-question`, `12-teacher-first`, `13-your-turn`, `14-grade-2`.
- `EXAMPLES-BRIEF.md` (rules 1-10), `REVIEW-BRIEF.md`, the L1 and L10 examples critiques, and my `G68-L7-DECK-CRITIQUE-2026-11-10.md`.
- `client/src/lib/doodle/deckExamplesL7.test.ts`, `client/src/lib/trainer/packs.ts:1636-1646` (`doodle-l7-delivery`), `:350` (`HALF_SHAPE`), `:774` (`queue2-unclear`), `:1135` (`belt-heart-1`), `:1585-1592` (`doodle-l6-sneaky`).
- Cross-lesson: `lesson-06/project/slides/wobbly-ok.html` (TEACHER-ONLY line), `lesson-08/project/slides/last-time.html:26` and `reason-3.html:25`, `deckExamplesL8.test.ts:46-51`, lesson-01 slide text ("People gave it…").
- `TEACH-THE-MACHINE-MODULE-OUTLINE.md:62-63`; root `package.json:29` (`test:client`).

**Ran:**
- `deckExamplesL7.test.ts`: **7 of 7 pass** (`tsx --test`, in `class-lab-doodle-l1/client`, 74 ms).
- My probe `scratchpad/l7ex/l7ex-probe.mts` (k = 1). Every number in the notes matches:

| Drawing | `doodle-l1-teacher` | `doodle-practice` |
|---|---|---|
| delivery-star | Triangle via l1teach-triangle-1, 0.628 vs Circle 0.429, gap 0.199 | Triangle, gap 0.183 |
| delivery-heart | Circle via l1teach-circle-1, 0.584 vs 0.389, gap 0.195 | Circle, gap 0.304 |
| delivery-triangle | Triangle via l1teach-triangle-1, 0.924 vs 0.469, gap 0.455 | Triangle, gap 0.267 |
| delivery-circle | Circle via l1teach-circle-2, 0.954 vs 0.441, gap 0.512 | Circle, gap 0.482 |
| belt-heart-1 | Circle via l1teach-circle-1, 0.564 vs 0.379, gap 0.185 | Circle, gap 0.295 |
| queue2-unclear | Triangle 0.479 vs Circle 0.435, **gap 0.043** | Circle 0.504 vs 0.499, **gap 0.006** |
| delivery-half | Circle via l1teach-circle-1, 0.630 vs 0.428, gap 0.202 | Circle, gap 0.224 |
| delivery-cloud | Triangle via l1teach-triangle-1, 0.704 vs 0.548, gap 0.156 | Triangle, gap 0.154 |

- `scratchpad/l7ex/star-robust.mts` (probe only): 40 re-drawn copies of delivery-star (turned up to ±0.25 rad, squashed 0.8-1.2, jittered) all say Triangle on `doodle-l1-teacher` (smallest gap 0.145). On `doodle-practice` they all say Triangle too, but the smallest gap is 0.048. The same for delivery-heart: 40 of 40 Circle (smallest gap 0.125).
- `scratchpad/l7ex/measure.py` on the shots (1280 wide, ×1.5 for 1920): ink size and stroke of every drawing.

**Not checked:** how `delivery-cloud` and `delivery-half` look at slide size (I only saw a coarse text render); whether the app can run "Lesson 1's picture AI" live in class; what a teacher's own hand-drawn star or scribble gives.

## Verdict: PASS with fixes

The examples are well chosen and true:
- every printed answer is a real k = 1 run, pinned, with a gap far above 0.05 (smallest 0.195);
- the near-tie scribble is never printed and never predicted, and its near tie is itself pinned (`deckExamplesL7.test.ts:61-70`);
- answer chips are neutral (`#1E2A44` on `#FFFDF8`, `4px solid #3B4A6B`), and the predict answer is a separate build (`predict.html:20`, `data-build-in="pop 1"`);
- drawings are drawn from strokes at about 6px stroke at 1920;
- the star is used the same way, with the same numbers, in L8 (`lesson-08/.../last-time.html:26`, `reason-3.html:25`).

All three P1s from my deck critique are fixed:
- **R1 "name":** "kind" is gone from every slide. It remains only in `data-shape-kind` attributes, the teacher definition at `the-question.html:42`, and stale `deck.json` section text (P2-7).
- **R8 check before "use it":** fixed on `the-question`, `teacher-first` (step 2 "Yes? Check it. Does it fit?"), `your-turn` (fits / does not fit / not sure, and "Use it (only if it fits)"), `learned`, `today`, and the outline's G1 act (`MODULE-OUTLINE.md:62`).
- **R3 Concy:** `concy-not-sure` now shows "Some AIs that talk" with no Concy picture, and carries the DEPENDENCY line; the same goes for `check-2` line 3 and `learned` card 2.

There is no P0. Three P1s: the last-time cards are not L6's; "we" is false for the prepared AI; and the pins run in no gate.

## P1

**P1-1 · `last-time` shows the wrong "wobbly" card (builder flag 4).**
- The notes (`last-time.html:33`) name `doodle-l1-name-check / l1n-debug-lumpy-circle`. L6 shows `doodle-l6-sneaky / sneaky-circle-3` as the wobbly-right example (`lesson-06/.../wobbly-ok.html`, TEACHER-ONLY line).
- `l1n-debug-lumpy-circle` is a Lesson 2/3 card (`lesson-02/check-agree`, `lesson-03/compare`, `most-alike`, `test-not-teach`). A "Last time" slide that shows a drawing children saw two lessons earlier breaks the recall.
- **Fix:** the left card becomes `sneaky-circle-3`, drawn from its strokes. Keep `sneaky-card` on the right (L6 shows it on `check-2`, `find-fix` and `wrong-name`). Update the TEACHER-ONLY line, and delete its "If the Lesson 6 deck's examples pass picks different examples, swap these" sentence.
- While there: the right-hand triangle is about 140x132px at 1920. Make both drawings about 180px.

**P1-2 · "Did we teach it this name?" is false for the prepared AI (builder flag 2).**
- The class never taught `doodle-l1-teacher`. Lesson 1 says "People gave it these six examples" (lesson-01 slides; "people gave it" appears 11+ times).
- `your-turn.html:43` expects "drawing 2: yes, we taught Triangle". A literal 6-year-old says "No, we never taught it anything," then chooses "Ask a person" for a right, taught answer. The act stays safe, but the G1 evidence for the one new question becomes unreadable.
- `teacher-first.html:44` tries to patch this: "'we' means the examples it was given". That sentence does not make sense, and the teacher cannot say it to a child.
- **Fix:** one question, true for every AI. See the flag ruling below for the exact words. Delete `teacher-first.html:44`.

**P1-3 · The pins run in no gate (affects the builder flag 3 premise).**
- `deckExamplesL7.test.ts` is untracked (`git status`: `??`). It is not in root `package.json:29` `test:client`, and neither is any `deckExamplesL3`-`L9` file (`grep -c deckExamples package.json` = 0).
- So "a change in those packs fails the test" is true only if someone runs the file by hand. Rule 2's "pinned" means little until the test runs in a gate.
- **Fix (outside the builder's allowed scope):** whoever owns `package.json` adds `../client/src/lib/doodle/deckExamplesL3.test.ts` … `L9` to `test:client` and commits them. Until then, cross-module cards (`belt-heart-1`, `queue2-unclear`) are pinned in name only.

## P2

| # | Where | Problem | Fix |
|---|---|---|---|
| P2-1 | `deckExamplesL7.test.ts:27-28` | Comment drift. `delivery-heart` is labelled "grade-2 sort", but grade-2 uses circle, star and the scribble. `delivery-cloud` is labelled "check-1 (teacher-only)", but `check-1` uses `belt-heart-1`, and no slide uses the cloud. | Correct the comments. Drop the cloud case, or label it "spare, unused". |
| P2-2 | test, all cases | Only the name, the example and gap ≥ 0.05 are pinned. The notes print 0.628 / 0.429 / 0.924 and so on, so a pack tweak could change those numbers while the test still passes. | Assert the two nearest scores to 2 decimals, or drop the numbers from the notes. |
| P2-3 | `grade-2` A | The scribble is a thin sliver, about 135x82px at 1920, in a box built for 240px. | Scale it to fill the box height. `embed` crops and stretches the ink, so the near tie does not change. Re-run the test anyway. |
| P2-4 | `why-a-name` | The six examples are about 100px at 1920, and the circles are jagged "gear" outlines (same as L1 P2-1). | About 150px or larger, with a smoother stroke join. This is a teaching grid, so the big star beside it carries readability. |
| P2-5 | `your-turn` | "Fits" has a border the other two signs lack (`your-turn.html:24`, `border:3px solid #9DB6CF`). It looks pre-selected. The triangle is about 164x148px. Drawing 3 and its answer show at the same time as drawing 2. | Style the three signs the same. Triangle about 180px. Optionally make drawing 3 a second build. |
| P2-6 | `predict.html:27` | "You can also run the star live…; it gives the same answer." A star the teacher draws is not `delivery-star` and is not pinned (R4). My probe says re-drawn copies stay Triangle, but on `doodle-practice` the gap falls to 0.048. | "You can also draw a star live. It will still say one of its names." The same applies to `grade-2.html:28`, the scribble live run, which is already correct ("Never ask which name"). |
| P2-7 | `deck.json` sections | s2 "even for a kind it was never taught", s3 "like Concy", s4 "Did we teach this kind?". | Match the slides. |
| P2-8 | `next` slide | "No example like it". The module phrase is "no example drawn this way" (`MODULE-OUTLINE.md:63`, L10 examples P1-2). | "No example drawn this way". |
| P2-9 | `teacher-first` think-aloud | "This name" can be read as the AI's answer ("Triangle"), which is always a taught name. The Yes branch's check still catches it, so the outcome is safe. | Add to the think-aloud: "This name means the drawing's name. This drawing is a star." |
| P2-10 | `MODULE-OUTLINE.md:62` | The learns column still says "Some AIs, like Concy, can say they're not sure" with no R3 flag. | Doc item (R7): "Some AIs can say…" plus the dependency. |

## Builder flags

**(1) Star instead of square: confirmed.**
- No pack has a square card, and the outline names "a square" only as an example.
- The star reads clearly as a five-point star: 220x213px at 1920 on `predict`, 204px on `teacher-first`, 189px on `grade-2`. There is a small tick at the top point where the stroke closes. It is harmless.
- The gap is 0.199 on `doodle-l1-teacher` (0.183 on `doodle-practice`). It is robust to re-drawing (40 of 40 copies say Triangle), and it matches L8's use of the same drawing.

**(2) "we" is false for the prepared AI: agreed on the problem, pushback on the fix.**
- Two forms ("people" for the prepared AI, "I" for the child's own) give Grade 1 two routine questions. That breaks the deck's "ONE new question" (`your-turn` G1 line), and it breaks the chant that carries into L8 and L9 (`lesson-08/check-reason`, `find-reason`, `lesson-09/test`, `check-predict`, `remember-list`).
- Use ONE phrase that is true for any AI:
  - **"Was it taught this name?"** It is the lesson's own title and `predict`'s heading ("It was never taught this name").
  - Or "Did people teach it this name?", which echoes L1's "People gave it examples" and is still true when the child is the one who taught it.
- Keep "name" (R1). Change it in L7, L8, L9, `MODULE-OUTLINE.md:62` and `BRIEF.md` in one pass. Never use two forms.

**(3) Cross-module cards: acceptable, with conditions.**
- `belt-heart-1` is teacher-only on `check-1` (the children play the AI) and is never printed.
- Swapping in `delivery-heart` would make `your-turn` drawing 3 a repeat of the exact drawing just answered, so the Blip heart is the better choice.
- `queue2-unclear` has no L7-pack substitute.
- `delivery-half` cannot be the unclear case. It is stable (Circle 0.630 / 0.428, gap 0.202), but it is an arc that a child can name ("half a circle", "a smile"). That makes "We can't tell what it is" an arguable right answer, which fails R5. At most it is a G2 talk item.
- The condition is P1-3: the test must run in `test:client`, or the "pinned" claim is hollow.

**(4) `last-time` must match L6: confirmed.** See P1-1. Use `sneaky-circle-3` and `sneaky-card`, exactly as L6 shows them.

**Near-tie scribble A: the deck obeys the rule.**
- `grade-2` has no answer chip, and A is not on `predict`.
- The notes say "Never ask which name it will say" and give no number on the slide.
- The tie (0.043 and 0.006) is pinned as a tie (`deckExamplesL7.test.ts:61-70`).

## What clears it

1. Swap the `last-time` wobbly card to `sneaky-circle-3` and resize both cards (P1-1).
2. One routine question, true for any AI, applied across L7-L9, the outline and BRIEF; delete `teacher-first.html:44` (P1-2).
3. Add `deckExamplesL3`-`L9` to root `test:client` and commit them (P1-3; owner of `package.json`).
4. P2s as time allows. P2-1, P2-5 (the "Fits" border) and P2-8 are one-line fixes.

Once 1 and 2 are done, a quick look at the shots of `last-time`, `teacher-first` and `your-turn` is enough. No new review round is needed.
