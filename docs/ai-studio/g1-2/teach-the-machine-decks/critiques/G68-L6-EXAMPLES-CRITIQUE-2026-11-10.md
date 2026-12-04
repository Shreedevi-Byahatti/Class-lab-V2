# G6-8 critique: Lesson 6 examples pass "Can an example mislead it?"

10 November 2026. Review only. Nothing was edited.

**Read:**
- the examples brief (`teach-the-machine-decks/EXAMPLES-BRIEF.md`) and the review briefs;
- the L6 deck: `deck.json`, all 16 slides with notes, and all 16 shots (`lesson-06/shots/`);
- G6-8's L6 deck critique (`G68-L6-DECK-CRITIQUE-2026-11-10.md`) and its probe `scratchpad/probe/l6-probe.mts`;
- the new test `client/src/lib/doodle/deckExamplesL6.test.ts`;
- `client/src/data/projects/doodle-l6-mystery.json:264-290` (the app's L6 sneaky step);
- root `package.json:29` (`test:client`);
- for cross-lesson checks, the L1 `meet-picture-ai`, L2 `remember` / `look-different` / `check-ready`, and L5 `last-time` / `missing-kind` shots, plus a grep of every deck for the drawing ids.

**Ran:**
- `node …/tsx/dist/cli.mjs --test src/lib/doodle/deckExamplesL6.test.ts src/lib/doodle/sneakyCard.test.ts` from `client/`. Result: **tests 10, pass 10, fail 0.** That is 7 from the L6 file and 3 from `sneakyCard.test.ts`.
- My own probe, `scratchpad/probe/l6-examples-review.mts`, on `doodle-l6-sneaky` at k = 1. It records the wrong-name and fixed states, the nearest circle-named and triangle-named examples, how alike the shown drawings are to each other, and who uses the wobbly example.

**Not checked:**
- whether `deckExamplesL6.test.ts` is committed;
- whether L2's example board also asks "Keep it?" (`shapeLooks`).

## Verdict: PASS with fixes

The examples are real, pinned and well chosen:
- Every printed answer matches my probe to three decimals.
- Every name chip is neutral (`#FFFDF8` / `#3B4A6B`, tags `#F6E7D2`).
- The answers on `check-2` reveal one per click (`pop 1-3`), after the arms-wide / one-finger sign.
- No placeholders remain.
- The deck critique's P1-1 and P1-2 are fixed, and so are P2-1 to P2-4.

**There is one P1:** the notes tell the teacher to *test* the three drawings live, but the app's L6 booth can't run them. Its tray is the near-tie silly set. Everything else is P2.

## P1

**P1-1 · `check-2`, `find-fix`: the notes narrate a live run that the app can't do, so the result is shown as if live while it is really prepared (R4).**
- The notes say:
  - `check-2.html:29`: "Then test each one on the practice picture AI. CLICK 1, 2, 3 to show what it said."
  - `find-fix.html:32`: "test drawing 2 from the last check again. It now says Triangle."
- The app's L6 sneaky step tests `"tray": "doodle-l6-silly"` (`doodle-l6-mystery.json:276-277`), not `practice-triangle-1/3` or `l1teach-triangle-1`.
- A teacher who obeys the note will hand-draw a triangle. That gives an unpinned answer, which may not be Circle, so it may contradict the slide in front of 25 children.
- Worse, the app's own tray is exactly the set this pass ruled out. With the wrong name in place, the silly drawings are near ties (probe below).
- **Fix (copy):**
  - On `check-2`, add a small label above the chips: "We tested them:".
  - Replace line 29 with: "DO: These are prepared results: we tested the three drawings on the practice picture AI. CLICK 1, 2, 3 to show what it said. Children sign fits / does not fit for each."
  - Replace `find-fix.html:32` with: "DO: Prepared result: after the name was fixed and Teach was pressed, drawing 2 says Triangle. In class, fix the name on the practice booth and press Teach to show the steps."
- **Dependency for the activities pass (R6):** the app booth's tray should hold these three pinned drawings, or the deck must stay prepared-only.

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `check-2` | All three new triangles look alike to a child. Only drawing 2 gets Circle, and by eye it is not more like the wrong example (drawings 1 and 3 are just as plain). A sharp child will ask "why not 1 and 3? they look like it too". The notes only handle the opposite remark (`check-2.html:32`). | Add: "WATCH FOR: 'They ALL look like it.' Say: 'To us they do. The AI compares in its own way, and drawing 2 came out most alike to the wrong one. That's why we test instead of guess.'" |
| P2-2 | `reach.html:31`, `your-turn.html:37`, `learned.html:24` | The G2 lines say "drawings that **look like** that example". Two slides earlier, two drawings that look like it were not tricked. | Use "drawings **most alike to** that example (the way the AI compares)". Keep "could". |
| P2-3 | `check-2` | Drawings render about 106-115 px wide at 1280, so about 160-172 px at 1920. That is a little under the about-180 bar. The stroke (1.5 × 240/70 = 5.1 px) is fine. | Tighten the `viewBox` to the ink box, or make the SVGs 280 px. The cards are 392 × 340, so 280 fits under the numeral. |
| P2-4 | `check-2` | After the run, nothing is acted. The right option "Only some" also echoes the chant "tricks only drawings like it" (R5, borderline). | After CLICK 3, add an act: "How many did it trick? Show me with fingers." (One.) |
| P2-5 | `wobbly-ok` truth note | It proves the wobbly circle harms nothing, but not that "it teaches the right name". The probe has the evidence. | Add: "`l1teach-circle-3` and `practice-circle-3` both use sneaky-circle-3 as their most alike example (0.928, 0.921) and get Circle." Pin it in the same test. |
| P2-6 | root `package.json:29` | `deckExamplesL6.test.ts` is not in `test:client`, which is an explicit list. `deckExamplesL8.test.ts` isn't either. "Pinned" holds only if someone runs the file by hand. | Owner adds `deckExamplesL*.test.ts` to `test:client` (the builder was barred from editing it). |
| P2-7 | `reach`, `check-2` notes | Still 11 lines each. The deck critique's old P2-5 is only partly done. | Fold the `trick-upside-down` aside and the probe numbers into one TEACHER-ONLY line. |
| P2-8 | `next.html:11` | The KEY says "a drawing of a **kind** we never taught it". That breaks R1: "kind" is used for an untaught name. Not an examples-pass item. | "…a drawing of something we never taught it a name for?" |
| P2-9 | `cant-notice` | The body was fixed ("Your picture AI never says…"), but the title still says "The AI can't spot a wrong name." | "Your picture AI can't spot a wrong name." This is optional: the teacher note already separates the app's shape check. |

## Rulings on the builder's flags

**(1) Only `practice-triangle-3` passes the gap rule among the reached drawings; silly-1/2/3 are near ties. Confirmed.**
- Probe, wrong name in place (the gap is between the nearest circle-named and the nearest triangle-named example):

  | Drawing | Answer | Nearest Triangle | Gap |
  |---|---|---|---|
  | silly-1 | Circle via sneaky-card 0.960 | sneaky-triangle-4 0.933 | **0.027** |
  | silly-2 | Circle 0.964 | sneaky-triangle-4 0.957 | **0.008** |
  | silly-3 | Circle 0.919 | sneaky-triangle-2 0.884 | **0.035** |
  | practice-triangle-3 | Circle 0.902 | sneaky-triangle-1 0.838 | **0.064** |

- The silly drawings must never be printed answers. (Once the name is fixed, their gaps are 0.36-0.44, but the "tricked" state is the one that matters.)
- This also means the app's live L6 tray demos near ties (see P1-1).

**(2) `check-2` as "all of them, or only some?" Honest, and the right call.**
- By eye, drawing 2 is no more like the wrong example than drawings 1 and 3. In my matrix, practice-triangle-3 is the *least* like the other shown triangles (0.827-0.834), but only 0.902 to the sneaky card. So a pointing act would reward guessing.
- The act still tests objective 2's real misconception ("all of them"), and a real run refutes it.
- It no longer tests the "like it" half by act. The outline's G2 evidence ("explains which drawings that wrong name will affect") is carried by the recited G2 line here and on `your-turn` / `learned`. That is acceptable once P2-1, P2-2 and P2-4 are done.

**(3) A wobbly circle, because no pack triangle is visibly wobbly. OK.**
- The pairing is stronger for it. `wobbly-ok` and `wrong-name` both carry the tag "Circle": one fits and one doesn't. That is exactly objective 1.
- The slide carries "Wobbly is OK if you can still tell what it is."
- sneaky-circle-3 reads spiky rather than lumpy, but it is plainly round. It is no wobblier than its booth siblings (0.92 alike to each).
- Add the evidence line in P2-5.

**(4) `l1teach-triangle-1`: keep it, and add one teacher line. Don't swap to `l1teach-triangle-2`.**
- It is the module's most-shown triangle: by my grep, about 20 slides across L2-L10, including L5 `last-time` and `missing-kind`.
- It was only ever shown as a roughly 70 px thumbnail among six. At 240 px, a plain triangle is hard to tell from the others, so most children won't recognise it.
- The risk is real but small: a child who does may expect it to "find itself" (L3). It won't here, because the booth never learned it, and it still says Triangle, so the answer doesn't mislead.
- **`l1teach-triangle-2`:** reject it. It was also an L1 example, and it is a near-copy of drawing 1 (practice-triangle-1 ↔ l1teach-triangle-2 = **0.961**).
- **`practice-triangle-2`** (gap 0.107) is the fallback if you want more margin. But it is 0.946 to drawing 1, so 1 and 3 would look like twins, and it was also shown in L2 `check-ready`.
- `l1teach-triangle-1` is the most distinct from drawing 1 (0.861) and passes at 0.053.
- **Add to the `check-2` notes:** "If a child says 'that was an example!', say: 'It was, for a different picture AI. This practice one never learned it.'"
- The other candidates fail the gap rule anyway: `l1teach-triangle-3` 0.040, `practice-triangle-4` 0.030.

## What the deck critique asked, and whether it was done

| Item | Status |
|---|---|
| P1-1: shapeLooks | Done. `cant-notice.html:9` says "Your picture AI never says…", and the teacher-only note names `DoodleCheckTrays.tsx:188,197` and "the app's shape check". |
| P1-2: pinned set | Done. `deckExamplesL6.test.ts` pins reached / not-reached, both states, and gap ≥ 0.05. |
| P2-1: "if you can still tell what it is" | Done on `today`, `wobbly-ok` and `learned`. |
| P2-2: visible wobble on `check-1` | Done. Sun 1 is lumpy with uneven rays; house 3 has wobbly walls. |
| P2-3: `check-3` balance | Done: 2 true and 2 not true. |
| P2-4: "the way the AI compares" | Done on `reach`. |
| P2-5: note length | Partly done (see P2-7). |

## What clears it

1. P1-1: the "prepared" wording on `check-2` and `find-fix`.
2. The flag (4) teacher line, and the P2-1 WATCH FOR line.
3. P2-2 to P2-5 (copy, plus one assertion added to the test).
4. Not a deck defect, but a dependency on the owner: add the `deckExamples*.test.ts` files to `test:client`; and in the activities pass, swap the app's L6 tray off the near-tie silly set.
