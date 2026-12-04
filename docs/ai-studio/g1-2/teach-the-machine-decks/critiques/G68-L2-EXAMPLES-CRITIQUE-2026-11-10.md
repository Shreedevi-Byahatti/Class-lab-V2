# G6-8 critique: Lesson 2 examples pass, "What do examples teach it?"

10 November 2026. Review only. Nothing edited. No Supabase, no network, no AI calls.

**Read:**
- `teach-the-machine-decks/lesson-02/project/`: all 15 slides (text and notes via `decktext.py`, markup of `check-agree`, `check-ready`, `check-names`, `look-different`, `wrong-name`, `how-to-check`, `example-parts`, `press-teach`, `next`) and all 15 shots.
- `EXAMPLES-BRIEF.md`, the review briefs, my L1 and L10 examples critiques, and my L2 deck critique.
- For cross-lesson use: `lesson-03` text (`compare`, `most-alike`, `test-not-teach`), `lesson-07/.../last-time.html:33`, `lesson-06`/`lesson-08` notes, `lesson-01/index.html`, `client/src/lib/doodle/l1Puzzles.ts:47`, `records.test.ts:133`, `trainer/packs.ts:1542-1548,1667-1705`, `DoodleTrayReview.tsx:43,56,112-113`.

**Ran:**
- My own probe (`scratchpad/deck-review/l2-probe.mts`), k=1 on `doodle-l1-teacher`, every drawing the deck shows:
  - all gaps between 0.305 (`l1n-debug-lumpy-circle`, Circle 0.823 vs Triangle 0.518) and 0.576. That matches the builder's "smallest gap 0.305".
  - `l1n-namer-between`: 0.703 vs 0.686, gap 0.017. Rejecting it was right.
  - look-different triangles, pairwise: `l1teach-triangle-2 ~ practice-triangle-4` **0.942**, `~ practice-triangle-3` 0.814, `practice-triangle-4 ~ practice-triangle-3` 0.844.
  - `practice-circle-2 ~ practice-circle-3` 0.910.
  - ink boxes (0..1): triangles 0.41-0.58 wide, circles 0.55-0.63.
- `deckExamplesL3.test.ts`: **5 of 5 pass** (it pins the lumpy circle as L3's "new drawing"). No L2 test exists, and none is needed (below).

**Not checked:** how the gear-edged circles read on a real classroom projector.

## Verdict: PASS with fixes

- **"No slide prints an AI answer": verified.**
  - No slide uses the answer-chip style (`4px solid #3B4A6B`: no matches).
  - The only "says" on a slide is "The name says 'cat'" (`wrong-name.html:20`), which is a person's name.
  - So rule 2 needs no new test, and the 0.05 rule is met anyway.
- Every drawing is a real pack card. No "Placeholder" text is left. `press-teach` keeps four empty "your drawing" slots.
- Every name tag is neutral (`#F6E7D2` / `#1E2A44`, e.g. `check-agree.html:6,10,14,18`). Blue and orange appear only on the verdicts, and each verdict is its own `data-build-in` pop after the names (`check-agree.html:20-23`, `check-ready.html:11-14`, `check-names.html:7-9`).
- **All four P1s from my deck critique are fixed** (table below).
- One new P1, across lessons: the lumpy circle is an example here and "a new drawing" in L3. No P0.

## Deck-critique P1s: were they fixed?

| P1 | Now | Status |
|---|---|---|
| P1-1 `check-ready` giveaways | Line 1 "I checked the first two. The rest look fine." Line 3 is a 4-card tray, "These four?", with no words naming the error. Line 4 "I checked every one. I fixed one name." | Fixed |
| P1-2 `check-names` | Printed names removed (ASK FIRST in notes). Lines are now "fish, if I say fish to it", "Circle", "house, if I draw a house". | Fixed |
| P1-3 "dog" collision | `check-agree` uses Circle/Triangle with both traps. "dog" is off `check-names`. `wrong-name` keeps the dog, with an honest note. | Fixed. One notes-only leftover (P2-4) |
| P1-4 teacher-enforced review | TEACHER-ONLY bench line in `check-before` and `how-to-check`. | Fixed |

My deck-critique P2s are also done: "kind" removed, "doesn't know" removed, "the names you picked for them", one G2 sentence everywhere, the take-it-out route, shorter KEY lines.

## P1

**P1-1 · `check-agree` card 2 is L3's "new drawing" (builder flag 2).**
- Here `l1n-debug-lumpy-circle` is shown big (240px box) as an example card named Circle. The class discusses it as trap 1: "Is it still a circle?"
- One lesson later, L3 makes the same drawing its centrepiece "new drawing" on `compare`, `most-alike` and `test-not-teach` (`lesson-03` notes: "The new drawing is doodle-l1-name-check / l1n-debug-lumpy-circle"; pinned in `deckExamplesL3.test.ts`).
- L3's whole idea is "taught with" vs "new to try". L7 `last-time.html:33` also calls this drawing a "prepared example, named Circle".
- It is the one smooth, distinctive circle in the module, so children will remember it. A child who says "we had that one last time" is half right.
- The engine is not wrong: it is not one of `doodle-l1-teacher`'s six examples. But to a child it now reads as "taught" in L2 and L7 and "new" in L3.
- **Fix (pick one):**
  - (a) Cheapest: add one WATCH FOR line to L3 `compare`: "If a child says 'we saw that one in Lesson 2': yes, we checked its name there. We never gave it to THIS picture AI, so it's new to it." That turns the memory into the L3 point.
  - (b) Or swap L2 card 2 for a card no later lesson uses as "new". Every distinctive circle is already claimed (oval by L3/L5/L9, `vis-circle-1` by L9, coloured and tiny by L3/L8), so (b) loses the visible trap. I prefer (a).

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `look-different` (flag 1) | The three triangles look like copies of one triangle: all upright, similar size (shot 07). The engine agrees: `l1teach-triangle-2 ~ practice-triangle-4` is 0.942. So the caption "They look different" is carried only by the dogs. The note calls `practice-triangle-4` "tall", but its ink is 0.58 wide by 0.52 high. | Use the most visibly different real triangles: `l1teach-triangle-3` (flattest, 0.50 x 0.41), `practice-triangle-4` (biggest) and `practice-triangle-2` (smallest, 0.41 x 0.37), each at its real size. Fix "tall" in the note. Don't use L4/L5/L9 trick, kind or sideways cards. |
| P2-2 | `check-ready` line 3 | It repeats `check-agree` card 3: a near-identical gear circle (`practice-circle-3 ~ practice-circle-2` 0.910), named Triangle, in slot 3 both times. Children can find it by position and pattern, not by checking. | Move the wrong card to slot 2 or 4, and make it the other mistake: a triangle named Circle (e.g. `practice-triangle-2` named Circle). |
| P2-3 | `look-different`, `check-agree`, `check-ready` | Ink, not box, is below about 180px at 1920. The pack strokes fill only about 55% of their box, so look-different triangles are about 108px, check-agree triangle about 122px, and check-ready triangles about 78-87px. Stroke is right (about 5px). | Crop each drawing to its ink and fill the box. That is truthful, because the engine crops to ink too (`engine.ts` `embed`). |
| P2-4 | `only-examples` notes | WATCH FOR still says "it can never say 'dog'", two slides before three tags named "dog" (`look-different`). | Use "house", as `check-names` does. |
| P2-5 | `check-agree` cards 3-4, `check-ready` | The practice circles have jagged "gear" edges (KID_HAND jitter in the data, not the stroke). It is the same look as L1 `meet-picture-ai`, so no swap is possible inside the packs. | Accept. If a child asks "is that a circle?", the existing line covers it: "Today we check one thing: does the name match what you drew?" |
| P2-6 | `remember`, `only-examples` | The six example cards are about 140px boxes with less ink, and there is no big copy on the slide. | Acceptable as recall of L1's big slide. Optional: enlarge to the L1 size. |

## Builder flags

1. **Three triangles in `look-different`.** OK in principle. The idea "different drawings share a name" does not depend on which name, and the pack circles are all the same jittered template. But the three chosen look alike (0.942 for two of them). Pick the spread in P2-1. `check-agree` card 2 still carries the circle version of the idea.
2. **`l1n-debug-lumpy-circle` reused from the old paid L1.**
   - It is not a spoiler for L1: the new L1 deck does not use it (`lesson-01/index.html`: 0 matches).
   - The in-app old L1 seeds "does not fit" and corrects to "fits" (`records.test.ts:133`, `l1Puzzles.ts:47`), which is the same verdict as L2 card 2, so it is no contradiction even for children who played it.
   - The real conflict is L3, not L1. See P1-1.
3. **Dog named "cat" stays as a teaching picture.** Honest.
   - The note labels it a teaching picture. Its claim, "On the bench a child can't write 'cat'", is true: the review only offers "Move to [the other tray]" or "Take it out" (`DoodleTrayReview.tsx:112-113`, `other()` at `:43`), and neither file has a text input (grep: none).
   - Slides 11 and 13 practise the real other-tray mistake, as the note says.

## What clears it

- P1-1: one WATCH FOR line in L3 `compare`, or a card swap here.
- P2-1, P2-2 and P2-4 are small slide and notes edits. P2-3 is a crop to ink.
- No re-review needed. The P1-1 line can be checked by eye.
