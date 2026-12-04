# G6-8 final re-check: all ten Teach the Machine decks

10 November 2026. Verification only. No deck, test or code was edited.

**What was checked:** every deck in `class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-01..10/`, as it stands after every fix round, against both G6-8 critiques of each lesson:
- the deck critique;
- the examples critique.

The current slide HTML was read, the pinned tests were run, and the key numbers were re-probed. Three reviewers worked to G6-8's shared brief; their sections follow, unedited.

## Verdict: all ten decks CLEAR with nits

- **Every P1** from all 20 critiques is fixed, except one item that depends on product work (below).
- **No fix introduced a new P0 or P1.**
- **Wording rulings hold:** "Was it taught this name?", "No example drawn this way", "the not-sure hand", "bigger or moved", and "our example, already run".
- **No card gets two different answers on the same picture AI** in any of the ten decks.

**Tests:**

| Lessons | Result |
|---|---|
| L1 (`l1PaidFixtures` + `trickCards`) | 29/29 |
| L3 | 5/5 |
| L4-L6 (with `trickCards`, `sneakyCard`) | 28/28 |
| L7-L9 (with `friendCards`, `trickCards`, L5) | 37/37 |

- Every printed answer is asserted to win by at least 0.05.
- Near ties are pinned as near ties: the scribble, the tiny circle and `vis-triangle-1`.

## The one open item (product, not deck)

- **The Concy dependency.** L1 `meet-concy` and the L7 notes depend on the Concy prompt change.
  - That change is built and tested on a local G6-8 branch, `agent/concy-ai-honesty`, but not shipped.
  - The L7 DEPENDENCY notes must stay.
  - L1 should get one teacher-only line saying so.
  - Neither L1 nor L7 should be taught live until the change ships.

## Cross-lesson card roles (consistent)

- `l1n-debug-lumpy-circle` appears only in L2 (a person-named example).
- L3's new drawing is `l1tray-circle-1`, matched by path to the pack card. It is also L5's stayed-right control: the same drawing gets the same answer.
- `l1n-guest-triangle` is absent from L3.
- L5's "stayed wrong" drawing is exactly `practice-triangle-4` turned 270°. It is the same drawing in L9.
- Three cards change role across lessons: `l1teach-triangle-1`, `l1tray-triangle-1` and `practice-triangle-1`. The notes explain the first; the other two are harmless.

## Nits to sweep (all P2)

| Lesson | Slide or area | Nit |
|---|---|---|
| L1 | `meet-concy` | Add the teacher-only "don't teach live until the Concy change ships" line. |
| L2 | `check-ready` | The note wording is ambiguous. |
| L3 | `watch-me`, `your-turn` | Print "our example, already run" on the slide, as L5 and L9 do. |
| L3 | `real-test` | Shows both answers, colour-coded, under a question title. |
| L4 | `most-alike-why` | The title "Why did it say Circle?" gives away "same" while the class signs same-or-new. |
| L4 | `tall-thin` | The stroke is about 4.8px. |
| L5 | label | "our example, already run" is only 24px. |
| L5 | "same" sign | Both hands flat and still is easy to confuse with the not-sure hand. |
| L6 | `wobbly-ok` notes | "Drawings of one kind" uses "kind" for a name. |
| L6 | `learned` | Says "The AI can't spot it"; it should say "Your picture AI". |
| L6 | `check-2` | The "That was an example!" tip should also cover drawing 1, `practice-triangle-1`, which was an example in L2. |
| L7 | `your-turn` | The notes prompt "Did…"; the question now starts "Was…". |
| L8 | `reason-2` | The "It used" thumbnails are about 105px. |
| L9 | `remember-list` | Says "Remember Lesson 8" for an entry first shown in Lesson 5. |
| L9 | pill 3 | Shows the question, not the reason name. |
| L9 | `reason-fits` notes | Quote a test name containing "Concy's Lesson 1 AI". |
| L9 | `harder-test` | Uses a turned triangle. |
| L9 | `check-predict` | `guest-gap-2` was removed, not replaced. It now has two drawings plus a fist; this is acceptable. |
| L10 | `cover`, `learned` | Two leftover "saved" lines contradict the portfolio note. |
| L10 | `how-answers` | Still says "no example looks like it". |
| L10 | `why-reasons` | Says "reasons widened". |

## Commit state

The decks, the `deckExamplesL3-L9` tests and the root `test:client` line are all committed.
- G6-8 checked after all three reviews: commit `0bf82125` on `agent/teach-the-machine-decks`, "Teach the Machine: learning-only teaching decks L1-L10 with real, tested examples".
- `git status` is clean for `client/src/lib/doodle` and `package.json`.

Two reviewers saw the tests uncommitted earlier, before that commit landed.

---
# Final re-check: Teach the Machine decks, Lessons 1 to 3

10 November 2026, about 11:40 IST. Verification only. Nothing was edited. No Supabase, no network, no AI calls.

**What I read**
- Decks as they stand now: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-0{1,2,3}/project/` (`deck.json` and every `slides/*.html`, notes included). Last slide edits: L1 02:56, L2 03:11, L3 03:18. Shots are from the same minutes (L1 02:56, L2 03:11, L3 03:18), so they match the HTML.
- All six prior critiques in `/Users/suneetjagdev/Documents/ChatGPT/CogAT/artifacts/classlab-module-redesign-2026-11-04/` (G68-L1/L2/L3 DECK and EXAMPLES, 10 Nov).
- REVIEW-BRIEF.md and EXAMPLES-REVIEW-BRIEF.md.

**What I ran**
- `deckExamplesL3.test.ts`: **5 pass, 0 fail.**
- L1's pins, `l1PaidFixtures.test.ts` + `trickCards.test.ts`: **29 pass, 0 fail.**
- `scratchpad/deck-review/match-cards.mts`: matches every drawing path on every L1 to L3 slide to its pack card by shape. Every drawing matched a real pack card. The card list in section 4 comes from this output, not from the notes.
- `scratchpad/deck-review/final-probe.mts` (doodle-l1-teacher, k = 1). Every printed number in the notes matches:
  ```
  l1n-guest-triangle: triangle via l1teach-triangle-2 0.976 | nearest circle 0.473
  trick-upside-down:  circle via l1teach-circle-2 0.471 | nearest triangle 0.326
  l1tray-circle-1:    circle via l1teach-circle-1 0.916 | circle-2 0.909 | nearest triangle 0.444
  l1n-intro-circle:   circle via l1teach-circle-2 0.900 | nearest triangle 0.479
  l1tray-triangle-1:  triangle via l1teach-triangle-1 0.852 | nearest circle 0.463
  l1n-debug-lumpy-circle: circle via l1teach-circle-3 0.823 | nearest triangle 0.518
  ```
- A grep of all three decks for: "lots of examples", "wobbly hand", "secret", "mom", "Concy's", "did we teach", "kind", "like it", "smaller", "tiny" and "already run".

**Not checked**
- Whether the Concy prompt change has landed (it is G6-8's item).
- The Slides player's own rendering of `x-shape` and `/_blob/` images. I judged layout from the shots only.

---

## Lesson 1 "What is AI?": CLEAR with nits

All eight P1s are fixed in the deck. One release gate stays open outside the deck: the Concy prompt change (L1-deck P1-6). It still blocks teaching this deck live, and the deck notes do not mention it.

| Critique | P1 | Status | Evidence (current HTML) |
|---|---|---|---|
| Deck | P1-1 checks give answers away | FIXED | `check-1`: "A People gave it examples" vs "B A person wrote every step for it" (real misconception). `check-2` is now a hand-sign act: "Another drawing. It didn't say "maybe". Does it fit?". `check-3` is the thumbs/stop quick-fire, with answers on `data-build-in` pops 1-4. |
| Deck | P1-2 "can be wrong" told, not seen | FIXED | `it-answers` shows Triangle (fits), then `check-2` shows the upside-down triangle answered "Circle". Both are pinned (tests above). |
| Deck | P1-3 "why" contradicts the dog | FIXED | `can-be-wrong`: "It only has the examples people gave it." / "Sometimes it gets a new drawing wrong." / "It doesn't think or know like you." |
| Deck | P1-4 definition of "example" | FIXED (P2 nit) | `learned` card 1: "An example is something people show an AI so it can learn." `example` KEY scopes it: "Here: a picture plus its right name." The TEACHER-ONLY line has the general meaning. Nit below. |
| Deck | P1-5 "lots of examples" | FIXED | `ai-learns` note: "They give it examples: something, plus its right name." "Lots of words" survives only for the talking AI (`ai-jobs`, `meet-concy`), where it is true. |
| Deck | P1-6 Concy readiness | PARTLY | Deck side fixed. `meet-concy` has the LabChat-tab screenshot with an arrow and "The LabChat tab, top left". Its TEACHER-ONLY line admits the avatar differs and the chips are for older students. The prompt-change gate is still open, and no note says so (grep "prompt": 0 hits). |
| Examples | P1-1 answer chip colour matches sign colour | FIXED | `it-answers`, `check-2`, `can-be-wrong` answer chips: `background:#FFFDF8;border:4px solid #3B4A6B`. `meet-picture-ai` name tags: `#F6E7D2`. No answer is blue or orange. |
| Examples | P1-2 "isn't like them" false to the eye | FIXED | Same `can-be-wrong` lines as deck P1-3. The optional hook is a look only: "Do any of its triangles point down?" |
| Examples | P1-3 Concy screenshot problems | FIXED (deck part) | Screenshot used. The avatar and chips are flagged in the notes. The one-face art decision and Grade 1-2 chips are product items, not deck items. |

**New problems** (no P0, no P1)
- **P2 `meet-concy` notes.** Add a TEACHER-ONLY line: "Do not teach this slide live until the Concy Grade 1-2 prompt change is live (G6-8 / Suneet)." Without it, the gate lives only in a critique file.
- **P2 `example`.** The chorus "A picture, plus its right name, is an example" is said twice, as the definition. Two slides later, `ai-jobs` shows a talking AI that "learned from lots of words people wrote". Optional on-slide fix: "For a picture: a picture + its right name = an example".
- **P2 `dog` note.** The expected answer is "my mom told me". Use "someone told me", per the "a grown-up at home" rule.
- **P2 `it-answers` note.** "The picture AI has never seen it" sounds person-like, and the drawing is a 0.976 near-copy of example 5. Say: "It is not one of its examples." Also name the card id in the truth line (doodle-l1-name-check / l1n-guest-triangle). Today it cites only the fixture name `learnTriangle`, so a cross-deck grep for the id finds nothing.
- **P2 `it-answers` / `check-2`, provenance.** The printed answers say "real result on the prepared picture AI" only in the notes. L5 `check-mark` and L9 `check-predict` print "our example, already run" on the slide. Consider the same small on-slide tag here for parity.

Rulings checked:
- "the not-sure hand" is used (`it-answers`, `check-2`).
- No "secret" (`concy-rules` says "Don't say 'secret'").
- Concy is the helper only (`meet-concy`).
- "a grown-up at home" appears (`in-charge`).
- No tiny drawings, and no "Was it taught" or "drawn this way" content (both belong to later lessons).
- Reveals: verdicts are not printed on the predict slides. `can-be-wrong` names the wrong answer only after the `check-2` signs.

---

## Lesson 2 "What do examples teach it?": CLEAR with nits

| Critique | P1 | Status | Evidence |
|---|---|---|---|
| Deck | P1-1 `check-ready` giveaways | FIXED | Line 1: "I checked the first two. The rest look fine." Line 3: a four-card tray, "These four?", with practice-triangle-2 tagged "Circle" in slot 2. Line 4: "I checked every one. I fixed one name." Verdicts on pops 1-4. |
| Deck | P1-2 `check-names` | FIXED | No printed names. Notes "ASK FIRST (nothing printed)". Lines: "…"fish", if I say "fish" to it?", "…"Circle"?", "…"house", if I draw a house?". |
| Deck | P1-3 "dog" collision | FIXED | `check-agree` uses Circle/Triangle with both traps. The `only-examples` WATCH FOR now uses "house": "If we never give it the name 'house', it can never say 'house'." |
| Deck | P1-4 bench does not enforce "every" | FIXED | `check-before` TEACHER-ONLY: "the bench does not enforce this…". `how-to-check` TEACHER-ONLY: "'Every name checked before Teach' is YOUR job, not the bench's." |
| Examples | P1-1 lumpy circle reused as L3's "new drawing" | FIXED (in L3) | L2 keeps `l1n-debug-lumpy-circle` as `check-agree` card 2, a person-named example ("Circle"). L3 no longer uses it: path match shows L3 uses `l1tray-circle-1`. Grep of all ten decks' slides: `l1n-debug-lumpy-circle` appears only in `lesson-02/.../check-agree.html`. |

The examples-critique P2s are also done:
- `look-different` now uses l1teach-triangle-3, practice-triangle-4 and practice-triangle-2, and the note says "open at the top", not "tall".
- `check-ready`'s wrong card moved to slot 2 and is now the opposite mistake.
- `check-agree` and `check-ready` drawings are cropped to ink (viewBox crop, stroke about 5px at 1920).

No slide prints an AI answer. Name tags are neutral `#F6E7D2`. Blue and orange appear only on the verdict pops.

**New problems** (no P0, no P1)
- **P2 `check-ready` note.** "The mistake is the opposite one to slide 11 (a triangle named Circle)" reads as if slide 11 had the triangle. Write: "Slide 11 had a circle named Triangle; here a triangle is named Circle, in a different slot."
- **P2 (observation, no fix needed).** practice-triangle-2 appears named Triangle on `look-different` and named Circle on `check-ready` line 3. A child who remembers it is still doing the right thing: checking the name.

Rulings checked:
- "the not-sure hand" (`check-agree`, `how-to-check`).
- No "kind", no "secret", no Concy, no tiny drawings.
- "mom" grep hits are "moment" only.
- The `wrong-name` "for drawings like it" is an accepted child answer, not a "because" line.

---

## Lesson 3 "How does it answer?": CLEAR with nits

| Critique | P1 | Status | Evidence |
|---|---|---|---|
| Deck | P1-1 one chain; testing as one line; cut check-3 | FIXED | `today` cards: "It finds the most alike example. It says its name." → "So a taught drawing gives back the name we gave it." → "So a fair test is a new drawing." Under them, unnumbered: "Testing does not teach it. Only Teach does." `learned` has the same cards with "Right name or wrong name." `check-3` is gone from `deck.json`. `real-test` notes: "CHAIN LINK 3. This follows from the taught-drawing slide". |
| Deck | P1-2 routine evidence invisible | FIXED | `your-turn` DO 1: "Show me with your hands. Hold it. 3, 2, 1, show!" before any click. DO 4 is partner talk ("listen to 5"). PAPER FALLBACK is the three-box mat. |
| Deck | P1-3 live demo of a taught drawing | FIXED | `taught-drawing` TEACHER-ONLY: "NEVER redraw one of the class's examples to show this live." `learned` IF line: "Never redraw one of their examples". Pinned: `deckExamplesL3.test.ts` "taught-drawing" (all six find themselves). |
| Deck | P1-4 device check last, no fallback | FIXED | `cover` notes, line 2: "BEFORE CLASS: open each child's test board… Don't let them press the practice button alone… Paper fallback: the three-box mat." |
| Examples | P1-1 new drawing was an L2 example | FIXED | Path match: `compare`, `most-alike`, `test-not-teach` show `doodle-l1-tray/l1tray-circle-1`. `compare` truth note: "never shown as an example in Lessons 1 or 2" (true by path match). Re-pinned: "compare / most-alike" test passes (Circle via l1teach-circle-1, gap ≥ 0.05, < 0.95). |
| Examples | P1-2 "run the drawing" with no way to run it | FIXED | `your-turn` box 2 is "___" with a neutral "Triangle" chip on `data-build-in="pop 1"`. DO 2: "Only when EVERY hand is up, click… (This is our example, already run on this picture AI: a prepared, real result. You don't run it in class.)" `watch-me` DO 2: "Click to show what it said (a prepared, real result: this drawing already run on this picture AI)." |

Also confirmed:
- `l1n-guest-triangle` does not appear anywhere in L3 (path match).
- `test-not-teach` stroke is now 5.
- `deckExamplesL3` is wired into root `package.json` `test:client` (examples P2-7).
- `learned` note no longer says "from the examples pass".
- `check-1` line 3 is now "We gave a drawing the wrong name. It says the right one."
- `next` notes: "Don't give hints about what tricks it or doesn't (bigger, moved, turned)". No "smaller" anywhere.
- Tiny drawings are handled honestly in `your-turn` ACTIVITY: "A very tiny drawing can get a surprising answer: record it honestly."
- No Concy on any slide. The cover note says "a picture AI that is not the child's own" rather than repeating the app's "Concy's AI" label.

**New problems** (no P0, no P1)
- **P2 `watch-me`, `your-turn`, on-slide provenance.** "our example, already run" is in the notes only. The child-facing title "You test a new drawing" suggests the class's own AI is being run. L5 `check-mark` and L9 `check-predict` print the tag on the slide. Fix: a small tag under box 2, "our example, already run". Optionally, title `your-turn` "What will it say?".
- **P2 `real-test` (deck P2-1 carry-over).** It still shows both answers under the question title "Which one is a fair test?". The taught card is orange with a warning icon ("We already know its answer.", `#8F3E07`); the new card is blue. Make the title a statement, or reveal the second card on click.
- **P2 `check-2` note (examples P2-8 carry-over).** It still says "the left line stops short" next to "its top corner is open". Keep only "its top corner is open".
- **P2 `most-alike`, `taught-drawing` (examples P2-1/P2-2 carry-over).** The starred example is still drawn smaller than its siblings (shot `06-taught-drawing.png`). Example ink is about 128px at 1920.
- **Blind spot (not a deck defect).** In `/Users/suneetjagdev/class-lab-doodle-l1`, `git status` shows these untracked or modified:
  - all ten decks (`?? docs/ai-studio/g1-2/teach-the-machine-decks/`);
  - `deckExamplesL3.test.ts` and its siblings;
  - the `package.json` wiring.

  None of this work is committed yet. Commit it to the feature branch before anything else touches the worktree.

---

## Card roles across L1 to L3 (from path matching, not from the notes)

Prepared AI is doodle-l1-teacher unless stated. "Printed answer" means an AI answer shown on a slide. "Name tag" means a name a person gave.

| Lesson / slide | Card id | Role | Printed answer / tag |
|---|---|---|---|
| L1 `meet-picture-ai`; L2 `remember`, `only-examples`; L3 `compare`, `most-alike`, `taught-drawing`, `test-not-teach` (twice), `check-2` | doodle-l1-teacher / l1teach-circle-1, -2, -3; l1teach-triangle-1, -2, -3 | taught example | tags Circle / Triangle; no answer |
| L1 `it-answers` | doodle-l1-name-check / l1n-guest-triangle | new test drawing ("A new drawing"); a near-copy of l1teach-triangle-2 (0.976) | **Triangle** (via l1teach-triangle-2 0.976; Circle 0.473). Not used in L2 or L3. |
| L1 `check-2`, `can-be-wrong` | doodle-l4-tricks / trick-upside-down | new test drawing | **Circle** (via l1teach-circle-2 0.471; Triangle 0.326). Wrong; class signs "does not fit". |
| L2 `example-parts` | l1teach-circle-1 | taught example | tag Circle |
| L2 `look-different` | l1teach-triangle-3; doodle-practice / practice-triangle-4, practice-triangle-2 | taught examples (of their packs) | tag Triangle |
| L2 `how-to-check` | l1teach-triangle-2 | "our example" (taught example) | tag Triangle |
| L2 `check-agree` card 1 | l1teach-triangle-1 | taught example | tag Triangle (fits) |
| L2 `check-agree` card 2 | doodle-l1-name-check / l1n-debug-lumpy-circle | person-named example (L2 only, all ten decks) | tag Circle (fits) |
| L2 `check-agree` cards 3, 4 | doodle-practice / practice-circle-2 | wrong-name, then the same drawing right-named | tags Triangle (does not fit), Circle (fits) |
| L2 `check-ready` line 3 | practice-circle-1, practice-triangle-2, practice-triangle-1, practice-circle-3 | examples; slot 2 is wrong-name | tags Circle, **Circle (wrong)**, Triangle, Circle |
| L2 `wrong-name` | dog teaching picture (not a pack card) | wrong-name teaching picture | tag "cat" |
| L3 `compare`, `most-alike`, `test-not-teach` | doodle-l1-tray / l1tray-circle-1 | new test drawing (never taught, never shown in L1 or L2) | **Circle** (via l1teach-circle-1 0.916; next l1teach-circle-2 0.909; Triangle 0.444). No answer on `test-not-teach`. Also in L5 `not-all`, `same-drawings`, `check-mark` (L5 notes: same answer). |
| L3 `taught-drawing` | l1teach-triangle-2 (as the tested drawing) | taught example tested again | **Triangle** (itself, 1.000) |
| L3 `check-2` A | copy of l1teach-triangle-3 | taught with | no answer |
| L3 `check-2` B | doodle-l1-name-check / l1n-find-triangle | new (looks like l1teach-triangle-1, 0.939) | no answer |
| L3 `check-2` C | doodle-l3-guest-coloured / guest-coloured-1 | new; never run (near tie 0.705 vs 0.652) | no answer |
| L3 `check-2` D | copy of l1teach-circle-1 | taught with | no answer |
| L3 `watch-me` | doodle-l1-name-check / l1n-intro-circle | new test drawing (teacher's model) | **Circle** (via l1teach-circle-2 0.900; Triangle 0.479) |
| L3 `your-turn` | doodle-l1-tray / l1tray-triangle-1 | new test drawing ("our example, already run", notes) | **Triangle** (via l1teach-triangle-1 0.852; Circle 0.463), hidden until every hand is up |
| L2 `press-teach`, L3 `last-time` | none | the child's own examples: empty "your drawing" slots | none |

- **Visitors:** none in L1 to L3.
- **For G6-8's ten-lesson check:**
  - `trick-upside-down` reappears in L4 (`remember`, `most-alike-why`, `only-kinds`, `turning`), L5, L6 `reach`, L8 `reason-1` / `check-reason` and L10 `watch-me`. I did not open those slides. Each should print Circle on doodle-l1-teacher, unless a kind-down example has been added.
  - `l1n-guest-triangle` is named by id in no deck's notes, so only path matching finds it.
# Final re-check: Teach the Machine L4, L5, L6 (10 Nov 2026)

Verification only. Nothing edited. No Supabase, no network, no AI calls.

**Read:**
- the current HTML and notes of every slide in `lesson-04`, `lesson-05` and `lesson-06` (`decktext.py`, plus grep of `data-build-in`, colours, fonts and drawing points);
- the shots, as three contact sheets. The shots are newer than the HTML (for example `lesson-04/shots/07-tall-thin.png` 03:13:03 vs `tall-thin.html` 03:12:03);
- both G6-8 critiques per lesson (`G68-L4/L5/L6-DECK-` and `-EXAMPLES-CRITIQUE-2026-11-10.md`);
- the three `deckExamplesL*.test.ts` files, and root `package.json:29`.

**Ran:**
- `node …/tsx/dist/cli.mjs --test` on `deckExamplesL4`, `deckExamplesL5`, `deckExamplesL6`, `trickCards` and `sneakyCard`, from `client/`. Result: **tests 28, pass 28, fail 0**. That is 4 (L4) + 9 (L5) + 8 (L6) + 4 (trick) + 3 (sneaky).
- Gap ≥ 0.05 is asserted for every printed answer:
  - L4: `deckExamplesL4.test.ts:42,49`. Pointing-left is asserted to be a near tie (`:54`), so it is never printed.
  - L5: the `printed()` helper (`deckExamplesL5.test.ts:46-51`), used for every row, before and after, on both AIs.
  - L6: `deckExamplesL6.test.ts:52-56`, for both states, and `:66` for the wobbly evidence.
- My probe `scratchpad/deck-review/rot-probe.mts`: `practice-triangle-4` turned 270° starts at `18.9 44.3 | 68.4 24.1 | 63.7 81.6 | 16.0 49.9`. That is exactly the drawing-2 path on L5 `check-mark`, `same-drawings` and `not-all`, and on L9 `remember-list` and `predict` (`scratchpad/deck-review/pathcmp.py`).

**Dependency, not a deck defect:**
- `test:client` (`package.json:29`) now lists `deckExamplesL3`-`L9`.
- But `git status` shows all seven test files as untracked (`?? client/src/lib/doodle/deckExamplesL*.test.ts`) on `agent/teach-the-machine-decks`.
- They must be committed together with the decks. If they are not, `test:client` breaks on a fresh checkout.

---

## Lesson 4: CLEAR with nits

### P1 table (deck critique P1-1..4, examples critique P1-1..3)

| P1 | Status | Slide id and current text |
|---|---|---|
| D P1-1 tiny taught in L4 | FIXED | There is no `tiny` slide (order in `deck.json`). `check-1` line 5: "Draw it upside down" → "Might fool it". `learned`: "Turning it can fool it." G2 answers: "Bigger, moved or tall and thin won't. Turning might." No slide or note says "smaller can't fool it". |
| D P1-2 small drawings engine-tiny | FIXED | `four-drawings.html:6` `76,166 120,78 164,166` and `picture-box.html:5` `28,118 72,30 116,118`: both 88/232 = 0.38. Note: "about 0.38 of the pad, never tiny". |
| D P1-3 false not-fooled reason | FIXED | `test-it`: "It wasn't fooled this time. That's an honest result. Don't explain why it wasn't fooled." `learned` G1: "It said the right name this time." |
| D P1-4 no tiny script | FIXED | `design` WATCH FOR: "it will run on the pad (only a blank drawing is refused)… treat the result as real". `test-it`: "IF A CHILD TESTS A VERY TINY DRAWING… don't use 'It never saw one drawn this way' for it". |
| E P1-1 answer before predict (`tall-thin`, `most-alike-why`) | FIXED | `tall-thin` title: "Does tall and thin look the same in its box?". Builds: box + "In its box: same" = pop 1, the line = pop 2, "It says Triangle" = pop 3 (`tall-thin.html:7,14,21`). `most-alike-why`: "It says Circle" = pop 1, then the example = pop 2, after the same-or-new fingers. |
| E P1-2 "looks like it" | FIXED | `never-saw`: "None of its examples is drawn this way, so the most alike one had the wrong name." The chant is "It never saw one drawn this way." Evidence line present (kind-down-1, 0.891). |
| E P1-3 orange "Turned" label | FIXED | All four top labels are `#F6E7D2` (`four-drawings.html:5,10,15,20`). Blue/orange appear only on the revealed Same / Different! (pop 1-4). |

Other key decisions:
- "bigger or moved" is used throughout (`four-drawings` SAY, `learned`).
- "Smaller doesn't fool it" appears nowhere.
- Answer chips are neutral (`#FFFDF8` / `#3B4A6B`).
- `remember`: the Circle chip is now pop 1 (old P2-1, fixed).

### New problems
- **P2 · `most-alike-why` title "Why did it say Circle?"** It sits on screen during the same-or-new fingers. "Circle" is what L1 said, so the title answers "same". The earlier flag-1 ruling let the title stay, but strictly it is a giveaway. Optional fix: "Why did it say that?" until build 1.
- **P2 · `tall-thin` box stroke** is still 3.4 units (about 4.8px at 1920). The suggested 8px was not taken. The teacher line about the little cross is there, so this is cosmetic only.

No new P0 or P1. Words: "thinks" and "knows" appear only inside WATCH FOR rebuttals. Concy, "secret", "lots of examples" and "mom/dad" do not appear.

---

## Lesson 5: CLEAR with nits

### P1 table

| P1 | Status | Slide id and current text |
|---|---|---|
| D P1-1 "fair" vs L3 | FIXED | `check-fair` title: "Will it show what Teach changed?". Line 1 is revealed as "No: different drawings". The "(Lesson 3's word)" note is present. `missing-kind` step 2: "Don't teach the drawing that fooled it: then it would just find itself". |
| D P1-2 control must be a circle | FIXED | `you-pick` card 2: "A circle it got right", plus a WHY A CIRCLE note. `check-mark` row 3: `l1tray-circle-1`, Circle → Circle via `l1teach-circle-1` (0.916). |
| D P1-3 name kind-down-1 | FIXED | `after` and `check-mark` notes: "exactly ONE example: doodle-l5-kinds/kind-down-1… NOT kind-down-2: it also flips the pointing-left trick card". Pinned at `deckExamplesL5.test.ts:67-70`. |
| D P1-4 R6 fallback | FIXED | `cover` and `you-pick` FALLBACK: "use the prepared upside-down drawing, or draw a new upside-down triangle and run it first". |
| E P1-1 near-tie pointing-left row | FIXED | Row 2 is `practice-triangle-4` turned 270°, "not yet a pack card". Gaps 0.081 (l1-teacher) and 0.060 (practice), pinned (`deckExamplesL5.test.ts:28-30, 59-66`). It is the same drawing on `same-drawings` and `not-all`. Slide label: "our example, already run". Notes: "Say 'We already ran this one.' Never 'let's run it'", and "a live class run must NOT include a stayed-wrong drawing". |
| E P1-2 after answer before predict | FIXED | `after`: Before is visible, "It says Triangle" = pop 1. Notes: sign Before, then "will it say the same, or change? Show me", then CLICK. `check-mark`: rows build in pairs (drawing + Before = pop 1/3/5/7, After = pop 2/4/6/8). The DO text matches. |
| E P1-3 pins not in suite, no gap assert | FIXED (commit pending) | Gap ≥ 0.05 is asserted on every printed row (`:46-51`). The file is listed in `test:client`, but it is untracked (see the dependency note above). |
| E P1-4 "never had one like that" | FIXED | `check-which` reveal: "B! None of its examples is drawn that way. Then we test." `last-time` chant: "It never saw one drawn this way." SAY: "None of its examples was drawn this way. Look: they all point up." |

Other key decisions:
- The stayed-right control is a CIRCLE.
- kind-down-1 is named as the one example.
- Answer chips are neutral.
- Identity borders are purple / green / teal / grey (`check-mark.html:4,17,30,43`), no longer blue/orange.
- The A/B chips on `check-which` are neutral `#E9E2D4`.
- `changed-not-better` stays a labelled teaching diagram: "No real 'got worse' case is pinned yet".
- No tiny drawings.

### New problems
- **P2 · `check-mark` label "our example, already run" is 24px** (`check-mark.html:19`). That is under the deck's 28-32px floor, and it is the one label the rule depends on. Fix: 28px, or put it under the row number as its own line.
- **P2 · `check-mark` SIGNS: "same = both hands flat and still".** This is very close to "the not-sure hand" (the old flat wobbly hand) in the same line. Six-year-olds may mix them up. Fix: "same = hands together, palms touching".
- **P2 · `learned` card 3 "It can stay wrong or get worse."** Got-worse is told-only (no pinned case). As a chorus card it is fine for the teacher's summary. Just make sure the G1 exit check (`learned` notes) stays on same/changed and right/wrong only, which it does today.
- **P2 · `after` "Right or wrong now?" pill** is in the fits blue (`#DCE8FB`). It is a question, not a verdict, so this is harmless. Neutral purple would match "Same or changed?".

No new P0 or P1.

---

## Lesson 6: CLEAR with nits

### P1 table

| P1 | Status | Slide id and current text |
|---|---|---|
| D P1-1 app's shape check | FIXED | `cant-notice` title: "Your picture AI can't spot a wrong name." Body: "Your picture AI never says 'that name looks wrong'. It just uses it." Teacher note: "the app's example board has a separate shape check (DoodleCheckTrays.tsx:188,197, shapeLooks) that may ask 'This looks like a clear triangle. Keep it?'. That check is geometry, not the picture AI… call it 'the app's shape check'." |
| D P1-2 pinned reach set | FIXED | `check-2` uses three drawings. 1: `practice-triangle-1` gets Triangle (0.959 / 0.867). 2: `practice-triangle-3` gets Circle via sneaky-card (0.902 / 0.838, gap 0.064). 3: `l1teach-triangle-1` gets Triangle (0.961 / 0.908). `find-fix`: practice-triangle-3 gets Triangle after the fix. All pinned (`deckExamplesL6.test.ts:33-56`). silly-1/2/3 and `doodle-l6-silly` appear on no slide (grep: 0 hits). |
| E P1-1 narrated live run | FIXED | `check-2` shows the label "We tested them:" (28px). DO: "These are prepared results: we tested the three drawings on the practice picture AI." TEACHER-ONLY: "The app's L6 booth tests a different tray, so don't run these live." `find-fix` DO: "Prepared result: after the name was fixed…". |

Other key decisions:
- `wobbly-ok`: "Wobbly is OK if you can still tell what it is." The same line is on `today` and `learned`.
- `check-3` has 2 True and 2 Not true (pop 1-4).
- The answers on `check-2` reveal one per click (pop 1-3), after the arms-wide / one-finger act. "How many did it trick? Show me with fingers" is added.
- Chips and tags are neutral.
- The WATCH FOR "They ALL look like it!" is present.
- The G2 lines say "most alike to that example, the way the AI compares" (`reach`, `check-2`, `your-turn`, `learned`).
- The `next` KEY no longer uses "kind" for an untaught name.
- The `check-2` drawings are now 280px (old P2-3, fixed).

### New problems
- **P2 · R1 slip in the `wobbly-ok` notes (`wobbly-ok.html:24`).** The line is "Drawings of one kind can look a bit different and still share a name. You learned that in Lesson 2." Here "kind" means a name group. But L4 and L5 teach that a kind is a way of drawing a name, and L2 `look-different` never uses the word "kind" (grep: 0 hits). Fix: "Drawings with the same name can look a bit different. You learned that in Lesson 2."
- **P2 · `learned` card 3 "The AI can't spot it."** The exit sentence in the `today`/`learned` notes says the same. This is the same shape-check issue the title fix solved. Fix: "Your picture AI can't spot it."
- **P2 · `check-2` WATCH FOR "That was an example!" covers drawing 3 only.** Drawing 1 (`practice-triangle-1`) was also shown as a named example in L2 `check-ready` (notes: "practice-triangle-1 (Triangle)"). Fix: "(drawing 1 or 3)", with the same answer: "It was, for a different picture AI. This practice one never learned it."

No new P0 or P1. "lying" appears only in a WATCH FOR rebuttal (`cant-notice`). The not-sure hand is named on `cover` and `check-1`. Concy and "secret" do not appear.

---

## Cross-lesson card roles (pack cards drawn on L4-L6 slides)

Each entry gives the AI, the printed answer (or the role if nothing is printed) and the other lessons that use the card.

**`doodle-l4-tricks/trick-upside-down`**
- On `doodle-l1-teacher` it says **Circle** via `l1teach-circle-2` (0.471 / 0.326): L4 `remember`, `most-alike-why`; L5 `last-time`, `check-which` ("Fooled it"), `after`/`check-mark` before.
- On l1-teacher + kind-down-1 it says **Triangle** via kind-down-1 (0.891): L5 `after`/`check-mark` after.
- L4 `only-kinds` and `turning` show it with no answer (the box only).
- L6: notes only ("Circle either way" on the sneaky booth, via sneaky-circle-2 0.484).
- Also used in: L1 `check-2`, L8 `reason-1`, L10 `watch-me`. All of them say Circle on l1-teacher. Consistent.

**`doodle-l4-tricks/trick-tall-thin`**
- On l1-teacher it says **Triangle** via `l1teach-triangle-3` (0.845 / 0.469): L4 `tall-thin`; L5 row 4, before and after.
- Also used in: L8 `hard-try`, L10 `watch-me`, with the same answer. Consistent.

**`doodle-l1-teacher/l1teach-circle-1..3`, `l1teach-triangle-1..3`**
- Role: the prepared AI's examples, with name tags only and no answers. Shown on L4 `only-kinds` (all six) and `turning` (the three triangles), and on L5 `missing-kind` (all six).
- `l1teach-circle-2` is also shown as "its most alike example" on L4 `most-alike-why`. That matches L3, L5 and L8.

**`doodle-l1-teacher/l1teach-triangle-1`** (role change)
- In L6 `check-2` it is a NEW test drawing on the sneaky booth: **Triangle** via sneaky-triangle-3 (0.961 / 0.908).
- Everywhere else (L2, L3, L4, L5, L7-L10) it is an example of l1-teacher.
- The notes handle this ("for a different picture AI").

**`doodle-l1-tray/l1tray-circle-1`**
- In L5 row 3 (the control): **Circle** via `l1teach-circle-1` (0.916), before and after.
- In L3 `compare`/`most-alike` it is the new drawing, with the same answer and AI. Consistent role (a test drawing).

**`doodle-l1-tray/l1tray-triangle-1`** (role change)
- In L5 `check-which` it is option A, a candidate EXAMPLE to add (tag Triangle). No answer is printed.
- In L3 `your-turn` it was a TEST drawing (Triangle via `l1teach-triangle-1`, 0.852).
- This is harmless: L5 never claims it is new.

**`doodle-l5-kinds/kind-down-1`**
- In L5 `check-which` it is option B, the example added (tag Triangle), and it is the via-example on `after`.
- L4: notes only (evidence).
- Also used in: L8 and L9 notes, and L10. Always "the one example added". Consistent.

**`doodle-l5-kinds/kind-down-2`**
- Not on any L4-L6 slide. L5 notes say not to use it.
- L8 `check-reason` uses it as a TEST drawing (Circle on l1-teacher, 0.473 / 0.373). That is a different role, but it was never shown in L5. OK.

**`practice-triangle-4` turned 270°** (not a pack card)
- In L5 row 2, "our example, already run": **Circle** via `l1teach-circle-2` (0.507 / 0.426) before and after, on l1-teacher. On practice: 0.535 / 0.475.
- The same strokes appear in L9 `remember-list`/`predict` as the Tricky List entry, with the same answer. Consistent.
- The unrotated `practice-triangle-4` is an upright example on L2 `look-different`.

**`doodle-l6-sneaky/sneaky-circle-3`**
- In L6 `wobbly-ok` it is the wobbly example named Circle (right). No answer is printed.
- In L7 `last-time` it plays the same role. Consistent.

**`doodle-l6-sneaky/sneaky-card`**
- In L6 `wrong-name` and `check-2` it is the wrong example (a triangle named Circle).
- Also used in L7 `last-time` and L8 `reason-2`, in the same role. Consistent.

**`doodle-practice/practice-triangle-3`**
- In L6 `check-2`, drawing 2: **Circle** via sneaky-card (0.902 / 0.838) with the wrong name in place. In `find-fix`: **Triangle** after the fix.
- L8 `reason-2` has the same numbers. In L8 `g2-tiny` it appears only as doodle-practice's nearest Triangle example (notes). Consistent.

**`doodle-practice/practice-triangle-1`** (role change)
- In L6 `check-2`, drawing 1: **Triangle** via sneaky-triangle-2 (0.959 / 0.867).
- In L2 `check-ready` it is a named EXAMPLE (Triangle). In L8 `reason-2` it has the same L6 answer.
- See the L6 P2 about the WATCH FOR.

**Not drawn on any slide (notes only):**
- `trick-pointing-left`: a near tie on l1-teacher, asserted unprinted in `deckExamplesL4.test.ts:52-55`;
- `l1teach-circle-3` and `practice-circle-3`: the wobbly evidence in L6;
- `silly-1/2/3`.

**No card gets two different answers on the same AI anywhere in the ten decks** (from the grep above of L1-L3 and L7-L10 notes).
# Final re-check: Teach the Machine decks L7, L8, L9, L10

10 November 2026. Verification only. No deck, test or code edited. No Supabase, no network.

**Read:** every slide's HTML and `<aside>` notes in `lesson-07` to `lesson-10` (`decktext.py` dumps, plus my own `showhtml.py` for markup, `data-build-in`, chip colours, stroke widths); contact sheets of the shots (`final-l7-sheet.png`, `final-l8-sheet.png`, `final-l9-sheet.png`, `final-l10-sheet.png` in this folder; shot timestamps are at or after the slide files, and they agree with the HTML); both G6-8 critiques per lesson (8 files); `REVIEW-BRIEF.md`, `EXAMPLES-REVIEW-BRIEF.md`.

**Ran:**
- Pinned tests, in `class-lab-doodle-l1/client`:
  `tsx --test deckExamplesL7 deckExamplesL8 deckExamplesL9 friendCards trickCards deckExamplesL5` → **tests 37, pass 37, fail 0**
  (L7 7, L8 8, L9 4, friendCards 6, trickCards 4, L5 8).
- Gap asserts read in the tests:
  - L7: `GAP = 0.05`, `assert.ok(r.gap >= GAP)`, and both nearest scores pinned to 2 decimals (`deckExamplesL7.test.ts:12,44-46`); scribble pinned as a near tie (`:57`).
  - L8: `gap >= 0.05` on reason 1, hard-try, reason 3, both reason-2 drawings, check-reason (`deckExamplesL8.test.ts:38-80`); tiny pinned as near ties on both AIs (`:74`). The reason-2 fix and check-reason warning are notes-only and have no gap assert (fine: nothing printed).
  - L9: `printed()` asserts name, example used and a signed gap ≥ 0.05 (`deckExamplesL9.test.ts:38-45`) for the L5 entry, all three visitor-set cards, vis-circle-1 and vis-cloud-1; vis-triangle-1 pinned as a near tie (`:66`).
- Root `package.json` now lists `deckExamplesL3` to `L9` in the client tests; `git status` on `client/src/lib/doodle/` is clean (all tracked).
- My probe `firstpts.mts`: the first stroke points of 19 pack cards match the SVG paths on the slides (sneaky-circle-3, sneaky-card, sneaky-triangle-2, kind-down-2, l1teach-circle-2, practice-triangle-1/3, vis-triangle-1, vis-circle-1, vis-cloud-1, sam-sideways/triangle/circle, trick-upside-down, trick-tall-thin, delivery-heart, belt-heart-1, queue2-unclear, guest-tiny-1).
- Word scan (`wordscan.py`) of slides and notes for: Sam, Concy, secret, lots of examples, mom/dad, kind, "Did we teach", "no example like it", thinks/knows/wants/lying/born, em dash, small/tiny.
  - No hits for secret, lots of examples, mom/dad, em dashes, "Did we teach" or "No example like it" on any slide.

**Not checked:** live classroom timing; how the app's L9 `trick` mode picks tray cards.

---

## Lesson 7: CLEAR with nits

### P1 table

| Critique | P1 | Status | Evidence (current text) |
|---|---|---|---|
| Deck | P1-1 "kind" for an untaught name | FIXED | `the-question` h2 "Was it taught this name?"; No row "None of its names is right." → "Ask a person". `grade-2` "Taught this name / Never taught this name". "kind" survives only in the TEACHER-ONLY definition on `the-question`. |
| Deck | P1-2 check before "use it" | FIXED | `teacher-first` "1 Was it taught this name? · 2 Yes? Check it. Does it fit? · 3 Use it or Ask a person"; `your-turn` "Taught this name? Check: Fits / Does not fit / Not sure" and "Use it (only if it fits)"; `learned` card 3 "Was it taught this name? Check it. Use it, or ask a person."; `today` exit "If yes, check it. If not, ask a person." |
| Deck | P1-3 Concy "I'm not sure" | FIXED | `concy-not-sure` right card "Some AIs that talk · Can say 'I'm not sure'. · Can still be wrong.", no Concy picture; notes "DEPENDENCY (R3): Concy saying 'I'm not sure' needs a Concy change that is not made yet…". Same DEPENDENCY on `check-2` (line 3 "An AI says…") and `learned` card 2. Must stay until the G6-8 Concy change ships. |
| Examples | P1-1 last-time cards | FIXED | Left card path = `doodle-l6-sneaky/sneaky-circle-3` (probe match), right = `sneaky-card`; boxes 300 / 340px; notes "Both are the exact cards Lesson 6 shows." |
| Examples | P1-2 "we" false for the prepared AI | FIXED | One question everywhere: "Was it taught this name?" (`predict` h2 "It was never taught this name."). The "'we' means the examples" line is gone from `teacher-first`. |
| Examples | P1-3 pins run in no gate | FIXED | Root `package.json` lists deckExamplesL3..L9; files tracked. |

### New problems

- **P2 · `your-turn` notes:** "If still stuck, mouth only the first word: 'Did…'." The question now starts with "Was". Fix: "mouth only the first word: 'Was…'."
- **P2 (carried) · `your-turn`:** drawing 3 and its answer show at the same time as drawing 2. Optional second build.

Truth, giveaways and wording all hold: answer chips neutral (`#FFFDF8`, `4px solid #3B4A6B`); `predict` answer in `pop 1`; `check-1` options "Circle / Triangle / Heart / 'I don't know'"; `check-2` answers `pop 1-3`; "the not-sure hand" used; "a grown-up" only; no "secret".

---

## Lesson 8: CLEAR with nits

### P1 table

| Critique | P1 | Status | Evidence (current text) |
|---|---|---|---|
| Deck | P1-1 "kind" for a name | FIXED | `last-time` pill "Was it taught this name?"; `reason-3` "A name it was never taught". Only "teach that kind" (the right sense) remains. |
| Deck | P1-2 example used not stored | FIXED | `find-reason` TEACHER-ONLY "The Tricky List does not keep it for saved cases… If it says a different name, the reason for the saved case is 'not sure yet'". `check-reason` "The example it used is named ___." |
| Deck | P1-3 which name Q1 means | FIXED | `find-reason` slide "First: what is it really? ___"; note "'This name' means what the drawing really is, not what it said." |
| Deck | P1-4 tiny leaks to G1 | FIXED | `reason-1` WATCH "Bigger or moved doesn't fool it… Turning can fool it."; `g2-tiny` "GRADE 1: skip this slide." |
| Deck | P1-5 paper fallback | FIXED | `your-turn` "Build needed. The app can't save a reason, a hard try that fit, or a not-sure try… write each entry on paper". |
| Examples | P1-1 check-reason card | FIXED | kind-down-2 (path match); pill "Our example · the picture AI from Lesson 1"; notes "Never run it on a child's own or repaired picture AI: there it may say Triangle (… via kind-down-1, 0.854)". Pinned with gap (`deckExamplesL8.test.ts:77-81`) and the warning (`:83-88`). |
| Examples | P1-2 reason-2 uncheckable labels | FIXED | Thumbnails under each drawing: sneaky-card tagged Circle, sneaky-triangle-2 tagged Triangle; labels "It used: the wrong example" / "It used: a Triangle example"; side line "A wrong name tricks only drawings like it." |
| Examples | P1-3 tiny run live | FIXED | `g2-tiny` "DO: Tell, don't run: this prepared drawing said Triangle on the picture AI from Lesson 1, and Circle on another picture AI." plus "never run it live". |
| Examples | P1-4 wrong proof cited | FIXED | `reason-1` and `check-reason` truth: "adding ONE upside-down Triangle example (kind-down-1) turns this drawing to Triangle on doodle-l1-teacher, via kind-down-1 (0.891 vs 0.471). Pinned by deckExamplesL5.test.ts." |

Also: "No example drawn this way" on `three-reasons`, `reason-1`, `find-reason`, `check-reason`; the hard-try ⭐ is gone; the tall-thin triangle fills its box (stroke about 5.5px).

### New problems

- **P2 · `reason-2`:** the two "It used" thumbnails are about 70px at 1280 (about 105px at 1920), with 26px labels. They carry the key "look at the example it used" move. Fix: thumbnails about 150px, labels 30px; or DO: "Point to each small picture."

No colour cue on answers (example tags `#F6E7D2`, answers neutral; only the "We checked" verdict chips are coloured, which is their job).

---

## Lesson 9: CLEAR with nits

### P1 table

| Critique | P1 | Status | Evidence (current text) |
|---|---|---|---|
| Deck | P1-1 prediction handed over | FIXED | `check-predict` uses vis-circle-1 and vis-cloud-1, neither in the modelled set, neither turned; SAY "A visitor drew these two: a circle and a cloud." Nothing more. WATCH FOR "Show me where YOUR list says that." |
| Deck | P1-2 "hard" two meanings | FIXED | `update` "It tricked it, like my list said. / It tricked it in a new way. / It fit after all. Add it too."; `test` "I thought: will trick it / won't"; `check-update` line 2 "My list said it might trick it. It fit. I leave it off." |
| Deck | P1-3 widened entry | FIXED | `reason-fits` entry "Both sideways ones tricked it."; SAY "We write these two drawings, not 'all sideways ones'"; NEVER GENERALIZE note; labelled "the picture AI someone else taught". |
| Deck | P1-4 build gaps unnamed | FIXED | BUILD GAP lines on `check-predict`, `test`, `update`, `reason-fits`, `check-update`, `learned`; paper strip by default; own-AI screen check. |
| Deck | P1-5 "small looks the same" | FIXED | `what-tricks` "So a bigger drawing, or a drawing moved to one side, looks the same to it."; `check-1` WATCH "Bigger or moved, it fills the box"; note "Never say small drawings look the same to it". |
| Examples | P1-1 "drawn this way" | FIXED | `remember-list` and `reason-fits` "No example drawn this way"; reason-fits EVIDENCE cites friendCards. |
| Examples | P1-2 one list story | FIXED | L5 entry used throughout: `remember-list` (the L5 sideways drawing, Circle) → `predict` "The sideways one tricked it." → number 2 → `reason-fits` "It tricked it, like our list said." → `update` card 1 → `one-test`. |
| Examples | P1-3 harder-test primes check-predict | FIXED | `harder-test` now shows vis-triangle-1 (no answer, "Don't describe how it is different"); it is not on `check-predict`. See P2 below. |
| Examples | P1-4 guest-gap-2 an L3 repeat | FIXED (removed, not swapped) | `check-predict` now has two drawings plus a fist ("My list doesn't say"). Still three outcomes, and no L3 card. |
| Examples | P1-5 answer and verdict in one reveal | FIXED | `reason-fits`: number 2's "Circle" is `pop 1`; "It tricked it, like our list said.", the new entry and "Why?" are `pop 2`. Notes: "CLICK 1 … ASK: Does it fit?" then "CLICK 2". |
| Examples | P1-6 deck vs app tray | FIXED as a named dependency | `check-predict` / `test` BUILD GAP: "the app's Lesson 9 tray is still the visitor set from the predict slide (doodle-l9-friend), so these two can't be run live in class. They are our examples, already run." |

Also confirmed: `check-predict` eyebrow "our examples, already run"; answers `pop 1` / `pop 2` after the 3-2-1 show; visitors unnamed on every slide; remember-list pills are now neutral.

### New problems

- **P2 · `remember-list` eyebrow:** "Remember Lesson 8 · our example" shows an entry first seen in Lesson 5. It was never on an L8 slide; L8's examples sit on the Lesson 1 AI. Fix: "Remember our Tricky List · our example". The SAY already says "stayed wrong in Lesson 5".
- **P2 · `remember-list` reason pill 3:** reads "Was it taught this name?" (the question) where L8 and L10 name the reason "A name it was never taught". Fix: use the reason name on the pill. Keep the question in the ASK.
- **P2 · `reason-fits` truth note:** quotes the friendCards test name "Concy's Lesson 1 AI: … all of Sam's drawings are right". That makes Concy an owner of a picture AI, and puts a child's name in a line a teacher may read out. Fix: "friendCards.test.ts (the Lesson 1 AI, with the sideways drawing taught: all three visitor drawings right)". Renaming the test titles is a separate code nit, outside the deck.
- **P2 · `harder-test`:** the "harder" picture is a turned triangle (vis-triangle-1). That primes "turned = hard" just before `what-tricks` and `predict`. It cannot leak into `check-predict` (nothing there is turned), so it is not a P1. Optional: use an upright, squashed visitor drawing.
- **P2 (dependency, carried) · in-app tray:** the app's Lesson 9 tray is the set the teacher just modelled, so the in-app predict is primed. It is already named in the notes; a tray change is product work.

---

## Lesson 10: CLEAR with nits

### P1 table

| Critique | P1 | Status | Evidence (current text) |
|---|---|---|---|
| Deck | P1-1 fallback frame on slides | FIXED | `still-tricks` and `your-turn` show "'It fit every drawing I tried, so next I would test ___.'"; `next-test` "optional for Grade 1, unless it is their Part 4." |
| Deck | P1-2 "a cat is a kind" | FIXED | `check-1` LINE 3 "Cat is a name we never taught. It still says one of our names." |
| Deck | P1-3 picking a fixed entry | FIXED | `still-tricks` "Pick an entry that STILL tricks it, not one you fixed." |
| Deck | P1-4 portfolio promise | FIXED on `portfolio`, with 2 leftovers (P2) | `portfolio` "IF THE PROJECT SCREEN IS NOT BUILT YET (true today): skip the save step… Do NOT say 'saved' or 'you can open it again'."; SHIP DAY SHEET in four parts; title now "My project keeps these parts". |
| Deck | P1-5 own work on another device | FIXED | `one-result` "CHECK THE SCREEN FIRST…"; `your-turn` "FIRST, CHECK THE SCREEN"; `how-learned` CHECK; `cover` PREPARE. |
| Deck | P1-6 reason not on screen | FIXED | `still-tricks` PAPER, `why-reasons` "The product does not store a reason, so don't look for one on screen." |
| Examples | P1-1 verdict in same reveal | FIXED | `watch-me` card 3: drawing + "Triangle" `pop 3`, "and we checked: it fits." `pop 4`; card 4: "It said Circle" `pop 5`, the verdict `pop 6`. REVEAL RULE in notes: "the class signs before you say each check". |
| Examples | P1-2 card 4 "because" | FIXED | `watch-me` "This one still tricks it, because none of its examples is drawn this way."; truth "Proof of card 4's reason: adding ONE upside-down Triangle example (doodle-l5-kinds / kind-down-1) turns this drawing's answer to Triangle on doodle-l1-teacher… Pinned by deckExamplesL5.test.ts". |

Also confirmed: the R3 "like Concy" line is gone from `check-1`; `check-3` line 3 "changed isn't always better… We only know about the drawings we tried again"; `honest` "Every picture AI can be wrong, even where we haven't found it yet."

### New problems

- **P2 · leftover "saved" lines (P1-4 residue):**
  - `cover` TEACHER-ONLY: "What each child explains today is saved as their portfolio project."
  - `learned` WATCH FOR, said to children: "It's saved, not perfect."
  - Both contradict `portfolio` "Do NOT say 'saved'". Fix: cover "Until saving exists, it goes on the paper ship day sheet."; learned "It's finished for today, not perfect."
- **P2 · `how-answers` TEACHER-ONLY:** "Turning can fool it, because no example looks like it." Fix: "because none of its examples is drawn this way."
- **P2 · `why-reasons` GRADE 2:** "(Some reasons widened in Lesson 9.)" L9 now teaches the opposite: the entry gets one more drawing, and never "all sideways ones". Fix: "(In Lesson 9 some entries got one more drawing. Does the reason still fit?)"
- **P2 · `watch-me` stroke:** 4.2 units × 1.8 = about 7.6px at 1920. That is heavier than the ~5px rule and L7-L9 (5.5-6px). It reads fine and smooths the gear circles. Optional trim to about 3 units.

---

## Cross-lesson card roles (slides only)

AI names: **L1T** = `doodle-l1-teacher`; **L1T+k1** = `doodle-l1-teacher` + `doodle-l5-kinds/kind-down-1` (the AI as Lesson 5 left it); **L6 booth** = `doodle-l6-sneaky` with sneaky-card filed as Circle. Every printed answer is k = 1 and pinned.

| Card (pack/id) | Lesson · slide | Role | Printed answer (AI) |
|---|---|---|---|
| doodle-l1-teacher / l1teach-circle-1..3, l1teach-triangle-1..3 | L7 `why-a-name`; L10 `watch-me` card 1 (L8 `reason-1` shows the 3 triangles) | taught examples, right names | none (example tags only) |
| doodle-l6-sneaky / sneaky-circle-3 | L7 `last-time` | wobbly example, right name | none (tag Circle) |
| doodle-l6-sneaky / sneaky-card | L7 `last-time`; L8 `reason-2` (big + "It used" thumbnail) | wrong-name example (a triangle filed as Circle) | none (tag Circle) |
| doodle-l6-sneaky / sneaky-triangle-2 | L8 `reason-2` thumbnail | example it used, right name | none (tag Triangle) |
| doodle-practice / practice-triangle-3 | L8 `reason-2` drawing 1 | new drawing like the wrong example (reason 2) | Circle via sneaky-card (L6 booth), gap .064 |
| doodle-practice / practice-triangle-1 | L8 `reason-2` drawing 2 | new drawing not reached by it | Triangle via sneaky-triangle-2 (L6 booth), gap .091 |
| doodle-l7-delivery / delivery-star | L7 `predict`, `why-a-name`, `teacher-first`, `grade-2` C (not printed); L8 `last-time`, `tricky-list`, `reason-3` | never-taught name (reason 3) | Triangle via l1teach-triangle-1 (L1T), gap .199 |
| doodle-l7-delivery / delivery-triangle | L7 `your-turn` drawing 2 | taught name, fits | Triangle (L1T), gap .455 |
| doodle-l7-delivery / delivery-heart | L7 `your-turn` drawing 3 | never-taught name | Circle (L1T), gap .195 |
| doodle-l7-delivery / delivery-circle | L7 `grade-2` B | taught name, sort item | not printed (Circle, L1T, gap .512) |
| blip-l1-conveyor / belt-heart-1 | L7 `check-1` | never-taught; children play the AI | not printed (teacher-only Circle, L1T, gap .185) |
| hatch-l2-queue / queue2-unclear | L7 `grade-2` A | "can't tell what it is"; near tie | never printed or predicted |
| doodle-l4-tricks / trick-tall-thin | L8 `hard-try`; L10 `watch-me` card 3 | hard try that fit | Triangle via l1teach-triangle-3 (L1T), gap .375 |
| doodle-l4-tricks / trick-upside-down | L8 `reason-1`; L10 `watch-me` card 4 | reason 1 (no example drawn this way) | Circle via l1teach-circle-2 (L1T), gap .145 |
| doodle-l5-kinds / kind-down-2 | L8 `check-reason` | reason 1, fresh check (never on an L5 slide) | Circle via l1teach-circle-2 (L1T), gap .101; notes: Triangle on L1T+k1, never run on a repaired AI |
| doodle-l1-teacher / l1teach-circle-2 | L8 `check-reason` "The example it used" | example it used, right name | none (tag Circle) |
| doodle-l3-guest-tiny / guest-tiny-1 | L8 `g2-tiny` | G2 tiny; told only | no name printed; "Two picture AIs gave it two different names" (Triangle L1T, Circle practice, both near ties) |
| practice-triangle-4 turned 270° (derived, not a pack card) | L9 `remember-list`, `predict` entry, `reason-fits` before + after | our L5 list entry, "stayed wrong" (reason 1) | Circle via l1teach-circle-2 (L1T+k1), gap .081 |
| doodle-visitor / vis-triangle-1 | L9 `harder-test` | "harder test" picture; near tie | never printed or run |
| doodle-l9-friend / sam-triangle | L9 `predict` 1 | visitor, unnamed | not printed on slides (notes: Triangle, L1T+k1) |
| doodle-l9-friend / sam-sideways | L9 `predict` 2, `reason-fits` after, `one-test` | visitor, matches the entry; does not fit | Circle via l1teach-circle-2 (L1T+k1), gap .066 |
| doodle-l9-friend / sam-circle | L9 `predict` 3 | visitor, unnamed | not printed on slides (notes: Circle, L1T+k1) |
| doodle-visitor / vis-circle-1 | L9 `check-predict` 1 | visitor hard try that fit | Circle via l1teach-circle-2 (L1T+k1), gap .254 |
| doodle-visitor / vis-cloud-1 | L9 `check-predict` 2 | visitor, never-taught name | Triangle via l1teach-triangle-1 (L1T+k1), gap .117 |

**Consistency notes for the module check:**
- delivery-star, trick-upside-down and trick-tall-thin get the same answer on L1T in every lesson that shows them.
- sneaky-card is "Circle, wrong name" in both L7 and L8.
- L8 stays on L1T (before Lesson 5's example) and says so. L9 moves to L1T+k1 and says so.
- trick-upside-down is never shown on L1T+k1 in L7-L10, so its flip to Triangle there never contradicts a slide.
- vis-cloud-1 is about 0.955 alike to L7's delivery-cloud. The cloud is not on an L7 slide, but it is in the L7 app pack (`doodle-l7-make-it-do.json` uses `doodle-l7-delivery`), so L9's "easy to match a Lesson 7 cloud entry" note holds.

## Bottom line

Every P1 from all eight critiques is fixed in the current HTML. No new P0 or P1. The new items are P2 wording leftovers, listed above per lesson. The L7 Concy DEPENDENCY notes must stay until the G6-8 Concy change ships.
