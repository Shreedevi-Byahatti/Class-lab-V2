# G6-8 critique: Lesson 5 examples pass, "Can I make it better?"

10 November 2026. Review only. No deck, test or code was edited. No Supabase, no network, no AI calls.

**Read:**
- `teach-the-machine-decks/lesson-05/`: all 15 slides' text and notes (`decktext.py`), the full HTML of `after`, `check-mark`, `check-which` and `missing-kind`, and the shots of `last-time`, `missing-kind`, `check-which`, `same-drawings`, `you-pick`, `after`, `check-mark`, `not-all`.
- `EXAMPLES-BRIEF.md` (rules 1-10), `scratchpad/deck-review/REVIEW-BRIEF.md`, `EXAMPLES-REVIEW-BRIEF.md`.
- The model critiques `G68-L1-EXAMPLES-CRITIQUE-2026-11-10.md` and `G68-L10-EXAMPLES-CRITIQUE-2026-11-10.md`, and my earlier `G68-L5-DECK-CRITIQUE-2026-11-10.md`.
- `client/src/lib/doodle/deckExamplesL5.test.ts`, root `package.json:29` (`test:client`), `trainer/packs.ts:1567-1573`, `blockly/stages/DoodleBench.tsx`.

**Ran:**
- `node tsx --test src/lib/doodle/deckExamplesL5.test.ts src/lib/doodle/trickCards.test.ts` in `class-lab-doodle-l1/client`: **tests 13, pass 13, fail 0** (9 in `deckExamplesL5`, 4 in `trickCards`).
- My own re-probe, `scratchpad/l5-ex-review/probe.mts` (k=1, both prepared AIs, before / +kind-down-1 / +option A). Every number in the notes matches. Key lines:
  - `doodle-l1-teacher before upsideDown: circle via l1teach-circle-2 | C 0.471 T 0.326 gap 0.145`
  - `doodle-l1-teacher +k1 upsideDown: triangle via kind-down-1 | C 0.471 T 0.891 gap 0.420`
  - `doodle-l1-teacher +k1 pointingLeft: circle via l1teach-circle-2 | C 0.443 T 0.439 gap 0.004`
  - `doodle-practice +k1 pointingLeft: circle via practice-circle-3 | C 0.471 T 0.465 gap 0.006`
  - `doodle-l1-teacher +k1 circle: circle via l1teach-circle-1 | C 0.916 T 0.491 (kind-down-1) gap 0.425`
  - `doodle-l1-teacher +k1 tallThin: triangle via l1teach-triangle-3 | C 0.469 T 0.845 gap 0.375`
  - option A (`l1tray-triangle-1`) added: upside-down stays Circle on both (gap 0.145 / 0.238).
  - G6-8's proposed card, `practice-triangle-4` rotated 270°: Circle before AND after kind-down-1, gap 0.081 (l1-teacher) and 0.060 (practice); also stays Circle with option A (0.070 / 0.060). It is 0.925 alike to `trick-pointing-left` and 0.877 alike to `doodle-l9-friend/sam-sideways`.

**Not checked:** I did not click reveals in the viewer (builds read from `data-build-in` in the HTML). I did not play the L5 bench.

## Verdict: PASS with fixes

The pass is careful and mostly right:
- real pack drawings drawn from strokes, the same four test drawings in the same order on `same-drawings`, `check-mark` and `not-all` (rule 1);
- one new test pins every printed answer and the example it came from, on both prepared AIs, and it passes (rule 2);
- neutral answer chips and `#F6E7D2` name tags everywhere (rule 4);
- `changed-not-better` stays a labelled teaching diagram, and the "?" card on `missing-kind` is labelled a teaching picture (rule 7);
- truth blocks name pack, drawing, answer, example used, both scores and the test (rule 9);
- all four P1s from my deck critique are fixed (see the table below).

There is no P0. Four P1s:
- a near tie printed as a result (flag 1, already ruled);
- the after answer shows before the class predicts (flag 2);
- the pins are not in the client test suite and do not assert gaps;
- the "why" line is false to a child's eye.

## Deck-critique P1s: were they fixed?

| Deck P1 | Status | Evidence |
|---|---|---|
| P1-1 `check-fair` "brand new drawing" clashes with L3's "fair" | **Fixed** | Title is now "Will it show what Teach changed?"; line 1 is "After Teach, I run different drawings." revealed "No: different drawings"; the TEACHER-ONLY "(Lesson 3's word)" note reconciles it; `missing-kind` step 2 and `check-fair` warn never to teach the drawing that fooled it. |
| P1-2 the control must be a circle | **Fixed** | `you-pick` card 2 "A circle it got right", WHY A CIRCLE note; `check-mark` row 3 is `l1tray-circle-1`, Circle → Circle via `l1teach-circle-1` 0.916 (my probe agrees). |
| P1-3 name `kind-down-1` | **Fixed** | `after` and `check-mark` notes name it and say "NOT kind-down-2"; the test pins that kind-down-2 alone flips pointing-left. |
| P1-4 R6 fallback | **Fixed** | `cover` and `you-pick` FALLBACK lines. |
| Flag b test | **Done, with a gap** | `deckExamplesL5.test.ts` follows the spec, but it is not in `test:client` and does not assert gaps (P1-3 below). |

The deck-critique P2s on `check-claims` line 2, the KEY lines, the thumbs-up meaning, the `you-pick` icon (now a magnifier) and the `learned` SAVE note are fixed too.

## P1

**P1-1 · `check-mark` row 2: pointing-left is a near tie (builder flag 1, already ruled by G6-8).**
- It prints Circle → Circle at 0.443 / 0.439 (gap 0.004) on `doodle-l1-teacher` and 0.471 / 0.465 (0.006) on `doodle-practice`. Rule 3 asks for at least 0.05 on every printed answer, not only predict items. The note's "NEVER as a predict-the-name item" does not save it: a near tie can flip with pen width or a live re-run, which is why rule 3 exists.
- **Fix:** use G6-8's authored card as the "stayed wrong" row (ruling under Flag 1). My probe confirms its numbers: gap 0.081 / 0.060 before and after kind-down-1, and it also stays Circle with option A.
- Also update `same-drawings`, `not-all` and the `you-pick` "Another turned one" example to the new drawing so all three slides show the same four.

**P1-2 · `after` and `check-mark`: the after answer shows before the class predicts (builder flag 2).**
- Neither slide has a single `data-build-in` (grep of both files: no matches). On `after`, "It says Triangle" (`after.html:14`) is on screen while the teacher is still saying "Run it". On `check-mark`, all four After chips (`check-mark.html:15,28,41,54`) show at once. So "same or changed?" is read off the slide, not predicted, and the DO order in the notes ("Before … Right or wrong? Show! Then: After …") can't be followed.
- **Fix, `after`:** build 1 = drawing + Before chip. The class signs right/wrong for Before, then predicts with hands: "Will it say the same, or change?" Build 2 = the After chip pops. Then "Right or wrong now?".
- **Fix, `check-mark`:** one row per click. Each row opens with the drawing and Before chip only. The class signs Before, predicts same/changed, then the After chip pops and they sign After. Rewrite the DO line to that order.
- I checked every other before/after slide: `same-drawings` and `not-all` show no answers, `last-time` shows only a before answer, `changed-not-better` is a diagram. Only these two need it.

**P1-3 · The pins don't run with the client tests and don't assert gaps.**
- `deckExamplesL5.test.ts` is **not** in root `package.json:29` `test:client`. Neither are `deckExamplesL3`, `L4`, `L6`, `L7`, `L8`, `L9` (none appear in that list). So a pack or engine change could silently falsify printed answers.
- The test asserts names and `nearestId`, never the gap. That is why a 0.004 near tie passed it.
- **Fix:** add the module's `deckExamplesL*.test.ts` files to `test:client` (a config change; G6-8 or Suneet, not the examples builder). In L5's test, add a gap assertion (≥ 0.05) for every printed row, and pin the new authored card the same way.

**P1-4 · `check-which` reveal and `last-time`: the "why" is false to a child's eye.**
- `check-which.html:19` reveals "B! It never had one like that." and the GRADE 2 sentence repeats it. `last-time` SAY: "None of its examples looked like this drawing." To a 6-year-old the upside-down triangle *does* look like the triangle examples. This is the same finding as L1 P1-2 and L10 P1-2.
- **Fix:**
  - `check-which` reveal: "B! None of its examples is drawn that way. Then we test." GRADE 2: "I pick B because none of its examples is drawn that way."
  - `last-time` SAY: "None of its examples was drawn this way. Look: they all point up." (Children can check that on `missing-kind`.)
  - The chorus "It never saw one like this." is Lesson 4's (`lesson-04/.../never-saw.html:7`). Change it to "It never saw one drawn this way." in L4 and L5 together, so the recall stays word for word. This matches L8's "no example drawn this way" (`lesson-08/.../learned.html:13`).
  - Evidence for the reason is already in the notes: adding ONE kind-down-1 turns it to Triangle (0.891), pinned. Keep that line.

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `missing-kind`, `check-which`, `check-mark` | Stroke is right (about 5px at 1920), but the ink is small. `missing-kind` examples are about 100px of ink in 170px boxes, and the circles are jagged "gears" (`missing-kind.html:7-12`). On `check-which`, B (kind-down-1), the answer card, is the smallest drawing on the slide: about 86px of ink against 140px for "Fooled it" (`check-which.html:7,16`). On `check-mark` the ink is about 90-110px, and tall-thin is a 38 × 88px sliver (`check-mark.html:46`). | Scale each path to its own ink box so it fills about 180px. Make B the same size as "Fooled it". |
| P2-2 | `same-drawings`, `check-mark`, `not-all` | Drawing identity borders are orange (1) and blue (2): `check-mark.html:5,18`. The sign legend on the same slide uses blue for "Right (fits)" and orange for "Wrong" (`:61-62`). Drawing 2 is blue and wrong. This misleads rather than gives the answer away, but it breaks rule 4's intent. The option-A letter chip on `check-which` is also the "fits" blue (`check-which.html:11`). | Identity borders in purple, green, teal and grey. Neutral A/B letter chips. |
| P2-3 | `missing-kind` notes | SAY "Our picture AI only learned from the kinds we showed it." But `doodle-l1-teacher` is "the prepared picture AI someone else taught" (`last-time` notes). | "It only learned from the kinds it was shown." (matches the `last-time` slide text). |
| P2-4 | `check-mark` notes | 2,956 characters; 1,674 before the truth block. | Visible core: KEY, the signs, the DO order (from P1-2), EXPECTED. Move SHORT ON TIME, the two LOOKs and GRADE 2 under "if time". Truth block stays last. |

## Builder flags

**Flag 1 · pointing-left is a near tie (0.004 / 0.006), breaking rule 3. G6-8 ruling (binding): do NOT keep it.**
- G6-8 searched every triangle in every pack (`scratchpad/probe/l5-stays-wrong.mts`). Only `trick-pointing-left` (0.004 / 0.006) and `sam-sideways` (0.066 on doodle-l1-teacher, 0.038 on doodle-practice; L9's visitor) stay Circle after kind-down-1. Neither passes on both models.
- G6-8 then probed rotated real pack triangles (`scratchpad/probe/l5-author.mts`). `practice-triangle-4` rotated 270° stays Circle before AND after kind-down-1, with gap 0.081 (doodle-l1-teacher) and 0.060 (doodle-practice). 150° also passes (0.065 / 0.053) but is too close to the upside-down family, so not that one.
- **Recommendation:** author ONE new pack card = `practice-triangle-4`'s strokes rotated 270° about the box centre (a sideways triangle). Add it to `packs.ts` as a small separate content change, with its own pinned assertions in `deckExamplesL5.test.ts`, and use it as the "stayed wrong" row.
- A near tie may flip with pen width or a live re-run, which is why rule 3 exists.
- Not a spoiler for L9: a sideways case that stays wrong becomes a real Tricky List entry that L9's visitor test can then predict from.
- Editing `packs.ts` is non-test code, outside the examples-pass builder's remit. It needs to be done as its own change (G1-5 or G6-8) with Suneet's OK on scope.
- My re-probe confirms the 0.081 / 0.060 numbers. Two facts for whoever authors it: the card is 0.925 alike to `trick-pointing-left`, so the slide will look almost the same; and it is 0.877 alike to `sam-sideways`, which is consistent with the L9 reasoning above. Its source, `practice-triangle-4`, is a taught example in `doodle-practice`, but the rotated card is below 0.6 against it, so it does not find itself.

**Flag 2 · `after` shows "After: Triangle" before the teacher runs it; builder plans a click-reveal. Agree.**
- The reveal must come only after the class predicts or marks same-or-changed.
- I checked every before/after slide. `check-mark` has the same issue (all four After chips at once). Both need builds (P1-2).

**Flag 3 · pack titles say "Concy's upside-down triangles". Confirmed; goes on the D3 rename list; not a deck blocker.**
- Confirmed at `packs.ts:1573` (also "Concy's practice AI" `:1543`, "Concy's tricky cards" `:1560`, "Concy's trays…" `:1587`, "Concy's guest drawings" `:1610,1618,1626`). Concy = LabChat only, so all go on the D3 rename list.
- Do pack titles render in the child UI? I found no render of a pack's `.title` in `client/src`. A grep for pack/seed/tray/kinds `.title` found only unrelated `packet.title` hits, and the Doodle stage files use `title` only for thumbnail tooltips.
- **But the same ownership does reach the child**, through hard-coded strings in `DoodleBench.tsx`. These belong on the same D3 list:
  - `:288` "Or choose one of Concy's new examples" (the L5 card picker, which offers kind-down-1, this deck's example B);
  - `:325` "Concy's cards:";
  - `:103` "Ready-made by Concy";
  - `:400` "Use Concy's practice AI";
  - `:706` "What will Concy's AI say?";
  - `:681` thumbnail tooltip `Concy's ${classId}`.
- Not a deck blocker: no slide says it.

## What clears it

1. **Content change (G1-5 or G6-8, Suneet's OK on scope):** the authored sideways card in `packs.ts` with pinned assertions. Then swap it into `check-mark` row 2, `same-drawings`, `not-all` and the truth notes (P1-1).
2. Builds on `after` and `check-mark`: the After chip only after the predict (P1-2).
3. Add `deckExamplesL*.test.ts` to `test:client` and assert gaps of at least 0.05 in the L5 test (P1-3).
4. "drawn this way" on `check-which` and `last-time`, with the L4 chorus changed in step (P1-4).
5. P2s: ink size, identity colours, "it was shown", shorter `check-mark` notes.
6. Outside the deck: the Concy strings in `packs.ts` and `DoodleBench.tsx` go on the D3 rename list.
