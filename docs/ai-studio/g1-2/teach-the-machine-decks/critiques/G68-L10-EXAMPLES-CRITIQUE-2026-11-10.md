# G6-8 critique: Lesson 10 examples pass, "Ship day"

10 November 2026. Review only.

**Read:**
- `teach-the-machine-decks/lesson-10/`: the `watch-me` slide text and notes, and the shots of `watch-me`, `how-learned`, `how-answers`, `one-result`, `still-tricks`, `why-reasons`, `next-test`, `your-turn`, `portfolio` and `last-time`;
- `EXAMPLES-BRIEF.md`.

**Ran:** `trickCards.test.ts` passes 4 of 4 (`node tsx --test`, run in `class-lab-doodle-l1/client`).

**Numbers re-used from my own probes:**
- upside-down → Circle via `l1teach-circle-2`, 0.471;
- one added upside-down example (`kind-down-1`) flips it to Triangle on `doodle-l1-teacher` (`scratchpad/probe/table-probe.mts`).
- Not re-checked by me: tall-thin's 0.845 / 0.469.

## Verdict: PASS with fixes

It follows the brief well:
- real pack drawings, drawn from their strokes (rule 1);
- both printed answers are pinned (rule 2), and both gaps are far above 0.05 (rule 3);
- neutral answer chips (rule 4);
- every child slot reads "your …" and is empty (rule 6);
- the "It fit every drawing I tried…" fallback is now **on** `still-tricks` and `your-turn` (my deck-critique P1-1);
- `portfolio` invents nothing;
- the prepared AI is `doodle-l1-teacher` and is named in the notes (rule 10).

There is no P0 and there are two P1s:
- the reveal order announces the check before the class makes it;
- card 4's "because" needs truer words and its evidence.

## P1

**P1-1 · `watch-me` cards 3 and 4 show the verdict in the same reveal as the answer (builder flag 2).**
- Card 3 reveals "Triangle" **and** "we checked: it fits" at once.
- Card 4 opens with "This one still tricks it." before the class has seen the answer.
- The slide is meant to model *a person checks*, but children are told the result before they sign.
- **Fix:** two builds per card.
  - **Card 3:** first the drawing and "On this drawing it said **Triangle**". The class signs. Then "and we checked: it fits."
  - **Card 4:** first the drawing and "It said **Circle**". The class signs. Then "This one still tricks it, because …".

**P1-2 · Card 4's "because no example is like it" (builder flag 1).**
- To a 6-year-old's eye, the upside-down triangle *is* like the triangle examples. This is the same problem as my L1 examples P1-2.
- By L10 the reason has been taught (L4 turning, L8 reason 1), so the claim is fair here. It needs its exact words and its evidence.
- **Fix:**
  - Slide: "because none of its examples is drawn this way." This matches manuscript 19's reason 2, "we had no card drawn this way", and children can check it by looking at card 1.
  - Use the same words on `why-reasons` ("No example drawn this way") and in L8's reason 1, so the module has one phrase for one reason.
  - Add to the TEACHER-ONLY truth line: "Evidence for the reason: adding ONE upside-down Triangle example (`doodle-l5-kinds` kind-down-1) turns this drawing's answer to Triangle on `doodle-l1-teacher` (G6-8 probe, 10 Nov). Pin it with L5's one-example test." That makes the "because" engine-backed, not inferred.

## P2

| # | Where | Problem | Fix |
|---|---|---|---|
| P2-1 | `watch-me` notes | About 2,300 characters (builder flag 3). | Visible core of six lines: KEY, the reveal rule, the four sentences, the look-check, "sign before I say it". Move the "Did that make my explanation worse?" ASK, the GRADE 2 line and the copy note under one "if time" heading. The TRUTH block stays last. |
| P2-2 | `watch-me` drawings | Strokes are about 2-3px at 1920 (rule 5 asks for about 5px). The tall-thin triangle on card 3 is a thin sliver about 100px tall inside its box. A Grade 1 child may read it as a stick. | 5px stroke. Scale card 3's drawing to fill its box height. |
| P2-3 | `watch-me` card 1 | The example circles render as jagged "gear" outlines (thin pack strokes). | The thicker stroke (P2-2) mostly fixes it. Same as the L1 `meet-picture-ai` fix, for consistency. |

## Builder flags

1. **Card 4 depends on the look-check.** Yes, and that's good. Make the look-check part of the visible notes core, and use the "drawn this way" wording (P1-2).
2. **Card 3's "it fits" is written on the slide.** OK only after the class signs (P1-1).
3. **The notes are too long.** See P2-1.

## What clears it

- Split the reveals (P1-1).
- One wording change, used across L8 and L10, plus a truth line (P1-2).
- Shorter notes and thicker strokes.
