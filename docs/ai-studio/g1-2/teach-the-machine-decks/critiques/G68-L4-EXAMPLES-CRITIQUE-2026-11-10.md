# G6-8 critique: Lesson 4 examples pass, "Can I find where it goes wrong?"

10 November 2026. Review only. Nothing edited, no Supabase, no network, no AI calls.

**Read:**
- `teach-the-machine-decks/lesson-04/`: all 17 slides and notes (`decktext.py`), `deck.json`, and the shots of every changed slide (`remember`, `only-kinds`, `picture-box`, `four-drawings`, `tall-thin`, `turning`, `check-1`, `most-alike-why`, `never-saw`, `design`, `test-it`, `learned`).
- `data-build-in` in the slide HTML (grep): only `remember` (lines 16-17, the two recall lines) and `four-drawings` (lines 25-37) have builds. `tall-thin`, `most-alike-why`, `turning`, `only-kinds` and `never-saw` have none.
- `client/src/lib/doodle/deckExamplesL4.test.ts` (whole file), root `package.json:29` (`test:client`), `client/src/data/projects/doodle-l4-which-way-up.json:454-456`.
- `EXAMPLES-BRIEF.md`, my L4 deck critique, the L1 and L10 examples critiques.

**Ran:**
- `deckExamplesL4.test.ts` + `trickCards.test.ts`: **8 of 8 pass** (4 + 4).
- `deckExamplesL5.test.ts`: 9 of 9 pass (cited below for the "drawn this way" evidence).
- My probe (`scratchpad/l4-examples/probe.mts`, `doodle-l1-teacher`, k=1):
  - `trick-upside-down` → circle via `l1teach-circle-2`, C 0.471 / T 0.326. With ONE added `kind-down-1`: triangle via `kind-down-1`, T 0.891.
  - `trick-tall-thin` → triangle via `l1teach-triangle-3`, T 0.845 / C 0.469. Unchanged by `kind-down-1`.
  - `trick-pointing-left` → circle via `l1teach-circle-2`, C 0.443 / T 0.439 (near tie). Stays Circle with `kind-down-1`.
  - Scan of all 100 packs for triangle cards taller than 1.6x their width: only `doodle-l4-tricks/trick-tall-thin` (h/w 2.34, one stroke, start-to-end gap 0.029).

All numbers in the deck's truth notes match my probe.

**Not checked:** a browser playthrough of `index.html` (shots only); how the L4 `trick` stage picks its model.

## Verdict: PASS with fixes

The choices are right and honest:
- one prepared AI throughout (`doodle-l1-teacher`), named in the notes (rule 10);
- the L1 upside-down triangle carried through `remember` → `only-kinds` → `turning` → `most-alike-why`, the callback my L1 critique (c) asked for;
- tall-thin as the real "not fooled" case, with a 0.376 gap;
- pointing-left correctly kept off every slide (near tie 0.443 / 0.439);
- neutral answer chips and example tags everywhere (rule 4);
- `design` and `test-it` stay empty "your …" slots (rule 6).

All four P1s from my deck critique are fixed (see below).

There is no P0. Three P1s:
- two slides print the answer before the prediction the notes ask for;
- the `never-saw` "because" line is false to a child's eye;
- a colour cue gives away the `four-drawings` prediction.

### Deck-critique P1s: fixed

- **P1-1 tiny:** the `tiny` slide is gone. `check-1` line 5 is "Draw it upside down". `learned` card 2 is "Turning it can fool it." The G2 answers read "bigger, moved or tall and thin won't; turning might" (`check-1`, `learned`). `four-drawings` SAY is "Bigger or moved looks the same…". No slide or note says "smaller can't fool it".
- **P1-2 small:** `four-drawings.html:6` `76,166 … 164,166` and `picture-box.html:5` `28,118 … 116,118` are both 88/232 = **0.38** of the pad. The `four-drawings` truth note says so.
- **P1-3 false reason:** "it had an example like that" is gone. `test-it` now says "It wasn't fooled this time. That's an honest result. Don't explain why", and `learned` G1 says "It said the right name this time." Both are true.
- **P1-4 tiny note:** `design` WATCH FOR and `test-it` "IF A CHILD TESTS A VERY TINY DRAWING" both say it runs, treat the result as real, and don't use the sentence for it. Good.

Also fixed: deck P2-1 (`check-2` now 2 Yes / 3 No, no echo), P2-3 ("How were its examples drawn?"), P2-4 ("drawn on its side"), P2-5 (no placeholders left; grep finds none) and P2-6 (`learned` cards now have pictures).

## P1

**P1-1 · `tall-thin` and `most-alike-why` show the answer before the class predicts (the recurring reveal-order finding).**
- Neither slide has a `data-build-in`. On load the class sees the box, "In its box: same" and "It says **Triangle**" (`tall-thin.html:16`), or the example and "It says **Circle**" (`most-alike-why.html:21`).
- The notes script a prediction first: `tall-thin.html:22` "Children predict first", and `:24` "So what will the picture AI say? (Take guesses. Then show the answer…)"; `most-alike-why.html:26` "ASK first: … What will it say?".
- The `tall-thin` title also states its own answer: "Tall and thin looks the same in its box".
- For a 6-year-old, guessing with the answer on screen is reading, not predicting.
- **Fix:**
  - **`tall-thin`:** build 1 = the box and "In its box: same"; build 2 = "It says Triangle". Retitle it as a question, in the `four-drawings` style: "Does tall and thin look the same in its box?"
  - **`most-alike-why`:** build 1 = the "It says Circle" chip, after the hands; build 2 = the example card and its arrow. See flag 1 for the ASK.

**P1-2 · `never-saw.html:4` "No example looks like it, so the most alike one had the wrong name." (builder flag 2)**
- See the ruling on flag 2. To a child's eye, the upside-down triangle looks like a triangle, and the slide's own ASK (`never-saw` notes, "It did! It never saw one drawn THIS way") contradicts the subline.
- **Fix:**
  - Slide: "**No example is drawn this way**, so the most alike one had the wrong name."
  - Use the same words in the notes:
    - `never-saw.html:7` ("No example looks like it");
    - `turning.html:30`;
    - `most-alike-why.html:31` ("It had no example drawn this way");
    - `not-broken.html:22`;
    - `only-kinds.html:45`.
  - Add one TEACHER-ONLY evidence line to `never-saw` and `most-alike-why`: "Why 'drawn this way' is the reason: add ONE upside-down Triangle example (`doodle-l5-kinds` kind-down-1) and this drawing says Triangle via kind-down-1 (0.891). Add one more UPRIGHT triangle instead and it stays Circle. Pinned by `deckExamplesL5.test.ts:40` and `:51`."

**P1-3 · `four-drawings`: the "Turned" label is orange, and the other three are blue, before the thumbs prediction.**
- The labels are outside the builds: `four-drawings.html:5,10,15` are blue (`#1D4FA3` on `#DCE8FB`) and `:20` "Turned" is orange (`#8F3E07` on `#FFE2C7`). The orange "Different!" reveal is at `:39`.
- The notes ask children to predict "same / different" for each one before the click. A child can match colours: the odd colour out is the different one.
- This was carried over from the deck pass, but it is the same failure as my L1 examples P1-1.
- **Fix:** all four top labels in one neutral style (e.g. `#1E2A44` on `#F6E7D2`). Keep the blue / orange only on the revealed "Same" / "Different!".

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `remember` | "It said **Circle**" (`remember.html:13`) is on screen during "What did the picture AI say?". | Put the chip on build 1 and shift the two lines to builds 2 and 3. |
| P2-2 | `only-kinds` | The stroke is fine (2.8 x 1.8 = 5px), but each example's ink is only about 100px at 1920 inside a 180px card, and the circles read as jagged "gears" in `04-only-kinds.png`. | Scale each card's strokes to their ink box, so the ink fills about 85% of the card (about 150px). Same real strokes. |
| P2-3 | `tall-thin` | The little "x" at the apex (builder flag 3). | See flag 3. |
| P2-4 | test | `deckExamplesL4.test.ts` is not in `test:client` (`package.json:29`). Neither are L3 or L5-L9. So the via-example, gap and points-up pins never run in CI. The printed answers are still covered in CI by `trickCards.test.ts`, which IS listed. Also, the `tall-thin` truth note says "via l1teach-triangle-3", but the test (lines 45-49) does not assert `nearestId`. | Add every `deckExamplesL*.test.ts` to `test:client` in one module PR. Add `assert.equal(run(d).nearestId, "l1teach-triangle-3")` to the tall-thin test. |
| P2-5 | `most-alike-why`, `test-it` | A dependency (R6). "DO: Run it" and "test the same drawing on the prepared picture AI" both need `doodle-l1-teacher` inside L4. Today only `doodle-l1-two-jobs.json`, `DoodleExampleWorkshop.tsx` and `DoodleGuidedPractice.tsx` reference it; the L4 project runs a `trick` tray (`doodle-l4-which-way-up.json:454-456`). | Note the dependency in `most-alike-why`: "If you can't run it, this slide IS the real result; say so." |

## Builder flags

**(1) `most-alike-why` reuses the L1 drawing as a recall "prediction". Ruling: good continuity, but not a prediction. Re-frame it.**
- The drawing is right: it is the only fooled case that is pinned and not a near tie on this AI. It is what L1's `can-be-wrong` set up, and seeing the same answer again is real evidence for "testing didn't teach it" (`check-2` line 2).
- But "What will it say?" is answered three times before it is asked: in L1, on `remember` three slides earlier, and in this slide's own title. Don't count it as the lesson's prediction.
- **Change the ASK** to the question it can really test: "We run it again. Will it say the same as in Lesson 1, or something new?" (hands) → run → "Same. Testing didn't teach it." Then go straight to the why.
- The title "Why did it say Circle?" can stay, since the hands are about same or new, not the name.
- The lesson's real predictions are `tall-thin` (once P1-1 is fixed) and the child's own guess on `design` step 3.

**(2) `never-saw` "No example looks like it…". Ruling: true to the AI, false to a child's eye. Change it to "drawn this way" (P1-2).**
- A 6-year-old sees three corners and straight sides, just like the examples. "Looks like" asks them to deny what they see.
- "No example is drawn this way" is something they can check by looking at `only-kinds` and `turning` ("None of its triangles point down").
- It is also the precise engine cause:
  - one `kind-down-1` flips the answer (T 0.891);
  - one more upright triangle does not (`deckExamplesL5.test.ts:51`).
- The second half, "the most alike one had the wrong name", is true for every k=1 wrong answer. Keep it.
- Keep the chant "It never saw one like this" as the module's G1 sentence; the subline now carries the meaning.

**(3) `tall-thin` "x" at the apex. Ruling: it hurts a little, and only in the box. Keep the card and add one teacher line.**
- **Why there is an x:** the card's single stroke ends 0.016 above its start, so the closing line crosses the first one (probe: start `0.483,0.276`, end `0.506,0.260`). The box stretches the ink about 4.7x wide, which turns that tiny overshoot into a cross about 27px wide at 1920 (`tall-thin.html:13`, `scale(1.68)` in a 340px box).
- **Why it can't be swapped:** there is no other pinned card to use. Across all 100 packs, `trick-tall-thin` is the only triangle taller than 1.6x its width. A new card would mean a `packs.ts` change and a new pin, which is out of scope here.
- **Why it can't be cleaned:** trimming the stroke would make it no longer the real card (rule 1). A thicker stroke alone (e.g. 3.5 units, about 8px, round caps) turns the cross into a small nub, but does not hide it.
- **Fix:**
  - raise the box stroke to about 8px;
  - add to the notes: "The little cross at the top is where the pen went past the start. Real drawings do that. The box stretched it wider, like the rest of the drawing."

  That makes the mark a real-drawing detail, and quietly more evidence of "stretches it wide".

## What clears it

- **P1-1:** builds on `tall-thin` (and its question title) and on `most-alike-why`, with the re-framed ASK from flag 1.
- **P1-2:** "drawn this way" on `never-saw` and in five note lines, plus the evidence line.
- **P1-3:** neutral top labels on `four-drawings`.
- **P2s** at the builder's discretion. P2-4 (add the deck tests to `test:client`) is a module-wide item for whoever owns `package.json`.
