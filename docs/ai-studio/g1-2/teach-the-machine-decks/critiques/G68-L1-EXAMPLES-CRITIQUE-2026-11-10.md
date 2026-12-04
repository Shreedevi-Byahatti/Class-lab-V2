# G6-8 critique: Lesson 1 examples pass, "What is AI?"

10 November 2026. Review only.

**Read:**
- `teach-the-machine-decks/lesson-01/`: the four example slides (`meet-picture-ai`, `it-answers`, `check-2`, `can-be-wrong`), their notes and the shots.
- The pin for the first answer, `learnTriangle`: `scripts/doodle-l1-name-check-truth.mts:28,40`.

**Probes I ran earlier today (re-used here):**
- `l1n-guest-triangle` → triangle via `l1teach-triangle-2`, 0.976.
- `trick-upside-down` on `doodle-l1-teacher` → circle via `l1teach-circle-2`, 0.471.
- Not re-checked by me: the "nearest other name" figures in the notes (0.473, 0.326).

**New:** an offline capture of where Concy lives in a lesson, saved next to this file:
- `G68-L1-labchat-tab-2026-11-10.png`
- `G68-L1-labchat-open-2026-11-10.png`

The capture was taken from the local rebuild on `127.0.0.1:5191`, with every non-local and `/api` request aborted.

## Verdict: PASS with fixes

The choices are right:
- the prepared AI's six real examples, which carry O1;
- one real answer that fits, then one real wrong answer that children **see** before it is named (O2, which fixes my L1-deck P1-2);
- the near-tie `pointing-left` rejected (correct);
- both answers pinned in tests.

There is no P0. Two P1s:
- the colours give the second check away;
- the "why" line is false to a child's eye for this exact drawing.

The Concy screenshot exposed three product problems (P1-3).

## P1

**P1-1 · The answer chip's colour gives `check-2` away.**
- Names are colour-coded: Circle is orange, Triangle is blue (`meet-picture-ai` labels).
- The sign buttons use the same two colours: "Fits" is blue, "Does not fit" is orange.
- So on `it-answers` the blue "Triangle" chip matches the blue Fits button, and on `check-2` the orange "Circle" chip matches the orange "Does not fit" button.
- A child can sign correctly by matching colours, without looking at the drawing. This is the R5 failure in a new form.
- **Fix:** give the answer chip one neutral style for every name (white with a dark border), and keep the name colours off the answer. Or make the three sign buttons all neutral. Either way, no answer may share a colour with a sign.

**P1-2 · On `can-be-wrong`, "A drawing that isn't like them can trick it" is false to the child's eye for this drawing.**
- The upside-down triangle plainly *is* like the three triangle examples to a 6-year-old: three corners, straight sides.
- Read with this picture, the slide tells them their own eyes are wrong. It also hints at the reason, which L4 owns.
- **Fix (true, no mechanism):** "It only has the examples people gave it. Sometimes it gets a new drawing wrong." Keep "It doesn't think or know like you."
- Optional hook, as a teacher question only: "Look at its triangles on the earlier slide. Do any of them point down?" Children can check that by looking, and it hands L4 its question without answering it.

**P1-3 · The Concy screenshot shows three problems the deck must not paper over (product items, not deck copy).**
1. **Where it is:** the "💬 LabChat" tab is top left, about 13px text in a strip of four tabs (LabChat, LabBoard, LabConcepts, Studio).
   - For `meet-concy`, use `G68-L1-labchat-tab-…png` with a big arrow on that tab.
   - Say "the LabChat tab, top left".
2. **Two different Concys:**
   - the deck's `meet-concy` shows the coral Concy;
   - LabChat opens on a **different, teal avatar** ("Hey, I'm Concy.", `ChatPanel.tsx` uses `/labchat-avatar.png`).

   A child told "this is Concy" meets another face. Either the deck shows the LabChat avatar, or the product uses one Concy everywhere. That is Suneet's call on art; I am not changing it.
3. **The suggestion chips are for older learners:** "How do I crop an image in Python?", "Explain this error to me", plus "ask me anything".
   - That contradicts the L1 rules for a 6-year-old who can barely read or type.
   - Product fix: age-banded chips for Grades 1-2, e.g. "I'm stuck on this step" and "What does this word mean?". This touches the same live-AI layer as the pending prompt change.

Also visible: the 9 Nov in-app Lesson 1 still opens on "Concy's booth has a picture AI." with Concy as narrator (first screenshot). It is out of step with correction B and with this deck. Expected for now, but it must be rebuilt before release (D3).

## P2

| # | Slide | Problem | Fix |
|---|---|---|---|
| P2-1 | `meet-picture-ai` | Cards are 130px. The circles render as thin, jagged outlines that look like gears at projection distance. The right half of the slide is empty. | Cards about 190px, with the stroke at least 5px, matching the pad's pen weight. |
| P2-2 | `it-answers` | The "new drawing" is almost a copy of example 5 (0.976). Fine for L1, but it makes "new" look the same as "taught". | Keep it (a clean first "fits"). L3's deck must not reuse this drawing as a "new" one. |
| P2-3 | `can-be-wrong` | The drawing is about 70px, smaller than on `check-2`. | Same size as `check-2`, so children recognise it as the drawing they just checked. |
| P2-4 | `check-2` note | The expected answer "it's a triangle upside down" is fine to accept. Make sure the teacher doesn't echo "upside down" as the reason. | The note already says "Don't explain turning today". Keep it. |

## The five questions

- **(a) Best carriers?** Yes.
  - **O1:** the six real examples, mixed order.
  - **O2:** fits, then a wrong answer that is seen and checked.
  - **O3:** the child signs every answer.

  The only weakness is the colour cue (P1-1).
- **(b) Truth:**
  - Both answers are real, pinned, and match my probes.
  - The notes' "never says maybe" and "this picture AI can't say 'I'm not sure'" are engine-true and correctly scoped.
  - The one overclaim is the "isn't like them" line (P1-2).
- **(c) L4:** a good hook, provided L1 stays at "it was wrong; we checked" (P1-2).
  - L4's `last-time` should call it back: "Remember the upside-down triangle it called Circle? Today we find out why."
  - L4 must show the same drawing on the same prepared AI for the callback to be honest. `trickCards.test.ts` already pins it.
- **(d) Readability:** borderline at 130px (P2-1).
- **(e) Missing:**
  - the Concy screenshot, which is provided now (P1-3);
  - nothing else for L1's examples.

## What clears it

- **Deck:** P1-1 (neutral chips), P1-2 (one line), P2-1 and P2-3 sizes, and `meet-concy` using the provided screenshot.
- **Product, separately:**
  - one Concy face (an art decision for Suneet);
  - Grade 1-2 chips;
  - the L1 rebuild away from "Concy's booth".

  The chips go with my pending Concy prompt change, which still needs Suneet's go-ahead.
