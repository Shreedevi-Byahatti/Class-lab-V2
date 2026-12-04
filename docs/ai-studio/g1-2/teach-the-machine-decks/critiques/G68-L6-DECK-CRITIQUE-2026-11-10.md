# G6-8 critique: Lesson 6 deck "Can an example mislead it?" (16 slides)

10 November 2026. This is a review only; the deck is unedited.

**Read:**
- `class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-06/`: `deck.json`, 16 slides with their notes, and all 16 shots;
- the L6 row of `TEACH-THE-MACHINE-MODULE-OUTLINE.md` (line 61).

**Engine probes (read-only, k = 1)** were run on the `doodle-l6-sneaky` tray against every drawing in seven packs:
- `scratchpad/probe/l6-probe.mts`: the reach of the wrong name, before and after the fix;
- `scratchpad/probe/l6-wobbly.mts`: wobbly examples that carry the right name.

## Verdict: PASS with fixes

This is the strongest deck so far.
- It is faithful to the L6 row.
- The order teaches: dogs first (nobody's own drawing is judged), then the picture AI, then the reach, then find and fix.
- All three checks are acts or misconception statements, not recall.
- The help taken away is stated precisely on `your-turn`.

**No P0.** There are two P1s:
1. the app has a separate shape checker that *does* say "that name looks wrong";
2. `reach` / `check-2` need a pinned set. The probe found one, and it is better than near-copies.

## P1

**P1-1 · `cant-notice` says the AI "never says 'that name looks wrong'". That is true of the picture AI, but the app's tray board says almost exactly that.**
- `DoodleCheckTrays.tsx:188,197` runs `shapeLooks`, a geometry check (`shapeLooks.ts:1-9`, "never by the child's AI"). It shows: "This looks like a clear triangle. Keep it?"
- A 6-year-old who sees that prompt will conclude "the AI spotted it", which is the opposite of today's objective 3.
- **Fix:**
  - On the slide: "**Your picture AI** never says 'that name looks wrong'. It just uses it."
  - Teacher-only note: "The app has a separate shape check that may ask 'Keep it?' about a very clear shape. That check is not the picture AI, and it only knows circles and triangles. Your picture AI still uses whatever name it is given."
  - Activities pass: don't use the tray prompt in L6, or voice it as "the app's shape check".
- **Not checked:** whether L2's example board also refuses contradicting names. If it does, most children's own audit on `your-turn` will be "none found". The deck already treats that as a good answer.

**P1-2 · `reach` / `check-2`: the pinned set exists, and it fixes the "near-copies only" weakness (builder flag b).**

Probe output on the sneaky tray (wrong name in place → fixed):

| Drawing | Wrong name in place | Fixed | Reached? |
|---|---|---|---|
| `doodle-l6-silly` silly-1/2/3 (near-copies) | circle, via sneaky-card (0.92-0.96) | triangle | yes |
| **`doodle-practice:practice-triangle-3`** (an ordinary practice triangle, not a copy) | **circle, via sneaky-card (0.902)** | **triangle** | **yes** |
| `doodle-l1-teacher:l1teach-triangle-1` | triangle, via sneaky-triangle-3 (0.961) | triangle | no |
| `doodle-practice:practice-triangle-1` | triangle, via sneaky-triangle-2 (0.959) | triangle | no |
| `doodle-l9-friend:sam-triangle` | triangle, via sneaky-triangle-1 (0.922) | triangle | no |
| `doodle-l4-tricks:trick-upside-down` | **circle**, via sneaky-circle-2 (0.484) | **circle** | no; wrong for **another** reason |

- **Fix:** pin it in a test.
  - **"Like it" (reached):** one silly drawing plus `practice-triangle-3`. That shows an ordinary triangle can be reached, not just a copy.
  - **"Not like it" (not reached):** `l1teach-triangle-1` or `practice-triangle-1`.
  - **The upside-down triangle** is the ready-made case for `reach`'s note ("it can still be wrong for another reason"). Keep it teacher-only; turning is L4's idea, and L6 should not re-teach it.
- `check-2` then becomes: one wrong example, three new drawings (two reached, one not). "All of them" is shown wrong by a real run.

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `wobbly-ok`, `today`, `learned` | "Wobbly is OK" is true for normal wobble. Probe: three wobbly copies of an ordinary triangle named Triangle, at jitter 0.04 and 0.08, changed **no** answer across 27 pack drawings, and every drawing that used them got Triangle. At an extreme 0.12 scribble, two drawings switched, one of them wrong (`guest-tiny-2`, a tiny circle → triangle). Children will push "wobbly" to scribble. | "Wobbly is OK **if you can still tell what it is**." This also hands L7 its "can we tell what was drawn?" question. Pin one jitter-0.08 example for the examples pass. |
| P2-2 | `check-1`, `wobbly-or-wrong` | In the shots, the wobble on suns 1 and 3 and on dog A is slight. At classroom distance, the trap (thumbs down because it's messy) may never fire, so the check doesn't test objective 1's misconception. | Make the wobbly drawings obviously wobbly (uneven rays, a lumpy outline) while staying clearly a sun or a dog. |
| P2-3 | `check-3` | Three "not true" lines and one "true" line. A child who learns "the answer is usually thumbs down" scores 3/4 without thinking. | Make it 2 true and 2 not true. Add a true line: "A wrong name only tricks drawings like it." |
| P2-4 | `reach`, `check-2` | "Like it" means like it **to the AI**. The tiny circle `guest-tiny-1` is reached by the triangle example (0.727), which no child would call "like it". | Keep every L6 drawing clear and normal-sized (flag a). Then a child's "looks like it" matches the AI's. Add the teacher line on `reach`: "like it, the way the AI compares". |
| P2-5 | Notes on `reach`, `check-2`, `find-fix` | 9-12 lines each. The KEY line comes first (good), but the placeholder and probe paragraphs bury the WATCH FOR lines. | Move the "Candidate (proven)" and probe paragraphs to one teacher appendix line ("examples pass: see the L6 probe"). |

## Builder flags

- **a) Keep L6 free of tiny drawings? Yes (R2).**
  - Confirmed: `guest-tiny-1` (a tiny circle) says **Circle while the wrong name is in place and Triangle after the fix**. Fixing the name made it worse.
  - That is the only real "changed, and worse" case I have seen in any pack. It is a good teacher-only note on `find-fix` (already there) and a candidate for L8's Grade 2 tiny extension. It must not appear in L6's demo.
- **b) A drawing the wrong name doesn't reach:** found. See P1-2. Pin `l1teach-triangle-1` or `practice-triangle-1`, and use `practice-triangle-3` as a reached drawing that is not a copy.
- **c) "Wobbly with the right name is fine" is probed now:**
  - normal wobble changes nothing;
  - extreme scribble can reach other drawings.

  Keep "it teaches the right name" and add "if you can still tell what it is" (P2-1).
- **d) "Wobbly" vs the not-sure sign: yes, module-wide.**
  - Call the sign **"the not-sure hand"** in every lesson, starting with L1. L1's deck currently teaches it as a "flat wobbly hand" on `it-answers`.
  - Use "wobbly" only for drawings.
- **e) The objectives doc's L6 row is stale.** The outline wins (R7). The objectives row needs an update.

## The 7 questions

1. **Fidelity:** matches the L6 row exactly.
   - wobbly vs wrong: `wobbly-or-wrong`, `wobbly-ok`, `wrong-name`;
   - only drawings like it: `reach`;
   - the AI can't notice, a person finds and fixes: `cant-notice`, `find-fix`.

   The G1 and G2 acts and the help taken away are all present. No pre-teaching of L7: `next` says "Don't reveal".
2. **Teaches at G1 level:** yes.
   - The dog contrast is concrete.
   - The reach is shown left versus right.
   - `last-time` is recall, not filler.
3. **Truth:** sound.
   - "It learns the name you give. Even a wrong one" is engine-true (`engine.ts` k = 1).
   - The `find-fix` note correctly refuses to promise that nothing else changes.

   The exceptions are P1-1 (the app's checker) and P2-1 (extreme wobble).
4. **Checks:**
   - `check-1` is a sign act with the real trap; it needs visible wobble (P2-2).
   - `check-2` is a point act; its wrong choice ("all of them") is the real misconception, and it is followed by a real run.
   - `check-3` uses misconception statements but the answers are unbalanced (P2-3).

   None echo a title as the right answer.
5. **Notes in 8 seconds:** the KEY line first works. Three notes are too long (P2-5).
6. **G1/G2 and help:**
   - G1: point to the example whose name doesn't agree (`check-1`, `your-turn`).
   - G2: which drawings it affects (`reach`, `check-2`, `your-turn`).
   - Help taken away: `your-turn` says exactly what the teacher stops doing.
   - The R6 caveat about the child's own AI loading is on `your-turn`.
7. **Layout (shots):**
   - Clean, with no overflow visible.
   - `check-2` (61 words) and `reach` (56) are dense, but mostly 24px placeholder labels that the examples pass replaces.

## What clears it

1. P1-1 copy plus a teacher note.
2. P1-2 pinned set (one test).
3. The P2 copy edits.
4. The module-wide "not-sure hand" rename (flag d), which also touches the L1 deck.
