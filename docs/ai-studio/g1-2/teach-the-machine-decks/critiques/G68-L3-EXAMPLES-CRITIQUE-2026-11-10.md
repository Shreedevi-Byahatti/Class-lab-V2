# G6-8 critique: Lesson 3 examples pass, "How does it answer, and how do I test it fairly?"

10 November 2026. Review only. No deck, test or code was edited. No Supabase, no staging, no network or AI calls.

**Read:**
- `teach-the-machine-decks/lesson-03/project/` (`deck.json`, all 16 `slides/*.html` with notes) and all 16 `shots/*.png` (contact sheet, plus full-size `most-alike`, `taught-drawing`, `test-not-teach`, `check-2`, `watch-me`, `your-turn`, and a 2x crop of `check-2` drawings B, A and examples 2 and 6).
- `EXAMPLES-BRIEF.md` (the 10 rules), the review brief, `G68-L1-EXAMPLES-CRITIQUE-2026-11-10.md` (model), and my `G68-L3-DECK-CRITIQUE-2026-11-10.md` (P1 follow-up).
- Cross-lesson: L2 `check-agree` and `how-to-check`, L5 `check-which` and `check-mark`, L7 `last-time`, L9 `predict` notes; `client/src/lib/doodle/l1Puzzles.ts:32-47` and `l1PaidFixtures.test.ts:22-27, 54-66` (in-app L1).
- Code: `DoodleTestDesigner.tsx:122-125`, `DoodleBench.tsx:392-400`, `DoodleBenchKit.tsx:187`, root `package.json:29`.

**Ran:**
- The pinning test (brief's tsx recipe): `deckExamplesL3.test.ts` **5 pass, 0 fail**.
- My probe `scratchpad/l3ex/probe.mts` (doodle-l1-teacher, k = 1; all six similarities per drawing):
  ```
  l1n-debug-lumpy-circle: circle via l1teach-circle-3 0.823 | c1 .714 c2 .778 c3 .823 t1 .432 t2 .518 t3 .449
  l1n-find-triangle:      triangle via l1teach-triangle-1 0.939 | t1 .939 t2 .823 t3 .931 (circles <= .489)
  guest-coloured-1:       circle via l1teach-circle-2 0.705 | c .692/.705/.647  t .639/.600/.652
  l1n-intro-circle:       circle via l1teach-circle-2 0.900 | nearest triangle .479
  l1tray-triangle-1:      triangle via l1teach-triangle-1 0.852 | t3 .832, nearest circle .463
  each l1teach-* example: finds itself, 1.000, its own name
  doodle-practice: lumpy -> circle .776; find-triangle -> triangle .866; intro-circle -> circle .880; tray-triangle-1 -> triangle .735
  ```
- My candidate probe `scratchpad/l3ex/cands.mts`: `doodle-l1-tray/l1tray-circle-1: says circle via l1teach-circle-1 0.916 | C 0.916 T 0.444 gap 0.472`.
- `scratchpad/l3ex/sizes.py`: measured every drawing's ink box, stroke and chip style from the slide HTML (figures below are at 1920).
- Path check: A's and D's SVG paths are the pack strokes of `l1teach-triangle-3` and `l1teach-circle-1`, scaled with the aspect kept (A: start x computed 104.1, drawn 104.4; aspect 1.233 in both). B's path is `l1n-find-triangle`.

**Not checked:** whether any L3 board can run a named pack drawing for the class (I found no path; not exhaustive, not played). Projected legibility at the back of a real room.

## Verdict: PASS with fixes

The examples are well chosen and true. Every printed answer matches my probe and is pinned. Chips are neutral (`#FFFDF8` + `#3B4A6B` border for answers, `#F6E7D2` for example names). The `taught-drawing` slide finally SHOWS the same drawing in the test box and in the example grid. `check-2` meets all three of my deck-critique conditions. All four deck-critique P1s are fixed (one small residual, P2-4).

No P0. Two P1s:
- the "new drawing" on three slides is a drawing children already saw as a person-named example card in Lesson 2;
- `your-turn` tells the teacher to "run the drawing" with no way to run it, so the pinned answer never reaches the class.

## Deck-critique P1s: fixed?

| Deck P1 | Status | Evidence |
|---|---|---|
| P1-1 one 3-link chain, testing as one unnumbered line, check-3 cut | **Fixed** (residual P2-4) | `today` and `learned` shots: cards 1-2-3 with arrows; card 2 "So a taught drawing gives back the name we gave it."; `learned` sub-line "Right name or wrong name."; "Testing does not teach it. Only Teach does." unnumbered under both. `check-3` is gone from `deck.json`; `check-1` line 4 carries it. s4 no longer says "Objective 3". |
| P1-2 everyone shows a guess before the run | **Fixed** | `your-turn` DO 1 "Show me with your hands. Hold it. 3, 2, 1, show!" before DO 2; partner talk, walk and listen to 5; paper mat. |
| P1-3 no "re-test a class example live" | **Fixed** | `taught-drawing` TEACHER-ONLY "NEVER redraw one of the class's examples"; `learned.html:32` uses the prepared picture. Pinned: all six find themselves. |
| P1-4 new-device note first, with a fallback | **Fixed** (wording P2-5) | `cover.html:9`, second line of the first slide's notes, with "Don't let them press the practice button alone" and the paper mat. |

## P0

None.

## P1

**P1-1 · `compare`, `most-alike`, `test-not-teach`: the "new drawing" was an example card in Lesson 2.**
- L3 shows `l1n-debug-lumpy-circle` as "a new drawing" on three slides.
- In L2 `check-agree` the same drawing is card 2, named Circle by a person, checked as an example before Teach. It sits next to card 1, `l1teach-triangle-1`, which IS one of this picture AI's six examples (L2 `check-agree` TEACHER-ONLY). L7 `last-time` shows it again as an example named Circle.
- It is truthfully new to `doodle-l1-teacher` (best 0.823, not one of its six). But this is the lesson whose Grade 1 act is "taught with or new to try?" A child who remembers L2 card 2 can fairly say "we taught that one". The deck gives the teacher no line for it.
- **Fix (preferred):** swap to `doodle-l1-tray/l1tray-circle-1` on all three slides.
  - It says Circle via `l1teach-circle-1` 0.916. Nearest Triangle 0.444, gap 0.472. Not a near-copy.
  - It is not in the L1 or L2 decks (grep).
  - It keeps one role everywhere: L5 `check-mark` uses it as a never-taught test drawing with the same answer ("before and after Circle via l1teach-circle-1 (0.916"). The in-app L1 offers it as a drawing to check (`l1Puzzles.ts:40`).
  - The star moves to example slot 1. Re-pin `deckExamplesL3.test.ts` ("compare / most-alike").
- **Fix (minimum, if you keep it):** a WATCH FOR on `compare`: "'We saw that one!' Yes, last time we checked its name. We never taught it to THIS picture AI. Look at its six examples. Is it one of them? No. So it is new to this picture AI."

**P1-2 · `your-turn`: "Run the drawing" has no way to run it, so the pinned answer never reaches the class.**
- `your-turn.html:32`: "2. Run the drawing." `your-turn.html:42`: "The slide prints no answer: run it live."
- The deck is slides. Box 2 is a blank "___" with no reveal. I found no L3 path that runs a named pack drawing (not exhaustive). A teacher who redraws the triangle on the pad makes a NEW drawing: probably still Triangle, but not the pinned result. On a teacher device with no AI of its own, it runs on `doodle-practice` (`DoodleTestDesigner.tsx:122-125`).
- **Why it matters:** this is the Grade 1 act. The teacher stalls at step 2, or improvises a run whose answer the notes cannot vouch for.
- **Fix:** give box 2 a click reveal, like `watch-me`. Use a neutral answer chip "Triangle" with `data-build-in="pop 1"`, and put this in DO 2: "Only when every hand is up, click: it said Triangle." Replace "run it live" with "Click to show its answer (a prepared, real result)." The children's own runs stay live in the activity.
- Same wording fix on `watch-me.html:23` (P2): "Click to show what it said."

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `most-alike`, `taught-drawing` | The starred example is drawn smaller than its siblings: 100 x 101 px and 101 x 89 px of ink, against 126 px for the others (svg 132 vs 162). On `taught-drawing` this weakens "same one!": the identical drawing looks smaller than both its neighbours and the 181 px test copy. | Draw the starred one the same size as its siblings. Move "same one!" / "most alike" outside the card or make that card taller. |
| P2-2 | `compare`, `most-alike`, `taught-drawing`, `check-2` | Example ink is 126-138 px with a 5 px stroke, in 162-185 px cards. That is under rule 5's ~180, but close to the L1 bar (cards about 190). The jagged `l1teach` circles read as "gears" at this size. | Grow the cards where there is room. All four slides have free space below the grid. |
| P2-3 | `test-not-teach` | Thumbnails: 104 px svg, ink about 79 px, stroke **4**. | See ruling (2). Raise the stroke to 5. The panels can grow about 20% into the free vertical space. |
| P2-4 | `real-test`; order | Deck P1-1 residual. `test-not-teach` + `check-1` still sit between chain link 2 (`taught-drawing`) and link 3 (`real-test`). `real-test.html:18` still says "OBJECTIVE 2" and "This follows straight from the last idea", which is now two slides back. | Change it to "Chain link 3. This follows from the taught-drawing slide: a taught drawing gives back our name, so ...". Moving `test-not-teach` later stays optional. |
| P2-5 | `cover` notes | `cover.html:9` says "If it shows 'No AI yet' or the prepared picture AI". The screen says **"Concy's AI"** (`DoodleBenchKit.tsx:187`). The fallback button installs `doodle-practice` (4 + 4), not the deck's `doodle-l1-teacher`. | Write "If it says 'No AI yet' or 'Concy's AI', that child uses the practice picture AI today." Truth line: every deck drawing gives the same name on `doodle-practice` (probe above), so the deck still holds. |
| P2-6 | `learned` notes | `learned.html:32`: "(from the examples pass)" is builder jargon in a teacher note. | Write "(the 'What if we test a drawing it was taught?' slide)". |
| P2-7 | test file | `deckExamplesL3.test.ts` is **not** in `test:client` (`package.json:29`; no `deckExamples*` file is). A pack or engine change would silently break the printed answers. `watch-me` and `your-turn` pin the name and the gap, not the "via" examples the notes cite. `check-2`'s A/D identity is checked by eye only. | Add the file to `test:client`. Assert `nearestId` `l1teach-circle-2` and `l1teach-triangle-1`, or drop "via" from those notes. |
| P2-8 | `check-2` B | B really is a different drawing. Its top corner is open: by my path maths, a gap of about 10 px centre to centre with a 6 px stroke at 1920. The 2x crop shows it clearly; from the back of a room it is faint. `l1teach-triangle-1`'s top is closed with a small tick, so the cue is real. | Say "its top corner is open" (not "the left line stops short"). Teacher walks to the screen and points if needed. No redraw needed. |
| P2-9 | `check-2`, `check-1` reveals | The reveal chips use the sign colours: "Taught with" and "No" are orange `#FFE2C7`; "New to try" and "Yes" are blue `#DCE8FB`. Nothing is given away, because each pops only after the class calls it (`pop 1-4`). | Optional: make them neutral, so "taught" never reads as "does not fit". |

Checked and fine:
- Visitors are unnamed. The `last-time` slots are empty child slots. `test-not-teach` is labelled a teaching picture. No placeholder footer remains.
- Every truth note gives the pack, the id, the answer, the via example, two scores and the test, and comes last.
- No answer appears before its prompt on the predict slides (`watch-me` pops 1-2-3).

## Rulings on the builder's flags

**(1) "Most alike to the AI" stays a told teacher line. Agree.**
- No truthful non-turned divergent case exists in the packs I probed. The only candidate is turned (L4's).
- The slide prints "Most alike to the AI. Maybe not the one you'd pick." (`most-alike.html:23`). That is the one hedged signpost my deck critique ruling (b) allowed. It claims "maybe", not a result, and the notes say "Told today, not shown. Lesson 4 shows a real case."
- It is not printed as a fact and no check tests it, so it is fine under R4. Keep "Do NOT ask which one would you pick".

**(2) `test-not-teach` thumbnails (104 px svg, ink about 79 px). Acceptable as a teaching picture, with one change.**
- There is no big copy on this slide, so rule 5's exception does not apply literally.
- But no child judges any single thumbnail here. The act is "count six and six, the same", and the same six were just shown at about 126-138 px on the three slides before. The notes label it a teaching picture.
- Raise the stroke from 4 to 5, and grow the panels if possible (P2-3).

**(3) `your-turn` triangle leans. Fine.**
- It is an upright triangle, apex up, leaning more than the examples: its apex sits at 27% across, against 47% for `l1teach-triangle-1`.
- It is far from L4's turned cases (upside-down, pointing-left), and it answers Triangle with a 0.389 gap. It cannot be mistaken for L4's lesson. If anything, "a little lean is still Triangle" is true and compatible with L4.
- Add one WATCH FOR: "'It's tipped over!' It leans a little. Let's see what it says." Don't explain turning.

**(4) Drawings shared with the in-app L1 and L3 cards. No answer conflict; one role conflict, and it is with L2's deck, not the app.**
- The in-app L1 pins the same three drawings on the same AI with the same answers (`l1PaidFixtures.test.ts:22, 24, 27`):
  - `l1tray-triangle-1` gives triangle via `l1teach-triangle-1` (Puzzle B);
  - `l1n-find-triangle` gives triangle via `l1teach-triangle-1` (Puzzle C);
  - `l1n-debug-lumpy-circle` gives circle via `l1teach-circle-3` (the checker's false "does not fit").
- In the app all three are test drawings, which matches L3's "new" role, so the L1 rebuild can keep or drop them without breaking L3.
- The in-app L1 test also keeps the debug circle out of the L3/L4 guest packs (`:54-66`). The deck does not add it to any pack, so nothing breaks.
- The real conflict is L2 `check-agree` (P1-1). Swapping to `l1tray-circle-1` removes it.
- Repeat use is mild: a child who did in-app L1 Puzzle B may remember that `l1tray-triangle-1` came back Triangle. That makes the `your-turn` prediction easier, not false. Acceptable.
- `guest-coloured-1` is used only here, and never run. That is correct: on this AI it is a near tie (0.705 vs 0.652, gap 0.053). Keep "Don't run the drawings" in the notes.

## What clears it

1. **P1-1:** swap the `compare` / `most-alike` / `test-not-teach` drawing to `l1tray-circle-1` and re-pin it, or at minimum add the "new to THIS picture AI" WATCH FOR.
2. **P1-2:** add a click reveal for box 2 on `your-turn` (neutral "Triangle", after every hand is up) and replace "run it live".
3. Re-run `deckExamplesL3.test.ts`, and add it to `test:client` (P2-7).

The other P2s can go on the follow-up list. None blocks.
