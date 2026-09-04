# G8 Line Lab — canvas art direction ("The Evidence Wall")

*A CCGS-style mini-GDD for the LinearStage repaint. Interaction logic, phases,
testids and geometry windows are OUT of scope — this is the world pass.*

## Overview

The Line Lab's five boards currently render as white worksheet cards floating
on a pastel wash with four sparse desk props — the exact anti-pattern the G7
review named ("a white card pasted on wallpaper"). This pass rebuilds the
canvas as ONE coherent place: **Ria's plan investigation, pinned to the wall
above a study desk at night** — the same room the lesson's onboarding art
already established (walnut desk, brass lamp, dusk window, phone propped on
books, graph on paper).

## Player fantasy

"I'm the family's numbers person. My cousin texted me her phone-plan problem,
and I'm cracking it the way an investigator would — evidence pinned to the
wall, receipts on the desk, lamp on, city asleep. When the line proves it,
I send her the answer."

The lesson's own checkpoint names ("Evidence Check: slope", "Evidence Check:
use it") already speak this fantasy; the canvas finally matches it.

## The world (back to front)

1. **Dusk wall** — muted warm slate, darker at the top, warmed low by the lamp.
2. **Window** (upper left) — dusk sky, blurred city lights (twinkle loop),
   curtain edge (sway loop).
3. **Bookshelf** (upper right) — books, a small clock, a trailing plant (sway).
4. **Corkboard** — the hero surface, framed, spanning the interactive zone.
   Everything the child touches is ON this board:
   - the **graph = a pinned sheet of graph paper** (corner pushpins, paper
     tone, soft shadow on cork) — same 440×644 slot as today;
   - task text = a **pinned index card**; tables/controls = pinned cards and
     sticky-note chips; the equation readout = a **paper tag**;
   - the win banner = a **stamped sticker** ("Plan A, cracked ✓").
5. **Fairy lights** along the corkboard's top edge — KEPT, still **data-bound**
   (segments light per completed round; celebrate = full chase). One element
   of the world always shows lesson state.
6. **Desk** (bottom band) — walnut grain, edge highlight; props: book stacks,
   calculator, mug with steam (loop), pens, and **the phone leaning on books
   showing the two plan cards** (indigo/teal — the onboarding image, quoted).
7. **Lamp** (left) — arm reaching in, warm light pool over the desk (breath
   loop).
8. **Ria** — the existing coded SVG coach, grounded at the desk edge with a
   shadow; her chat bubble is the coach line (unchanged contract).

## Rules

- Fixed 1200×720 design space, uniform scale (unchanged).
- Every readout attaches to an object (equation → paper tag on the cork;
  bill → the receipt card; progress → the fairy lights). No floating chrome.
- ≥ 20 distinct scenery elements; ≥ 5 always-on ambient loops (city bokeh,
  curtain, plant, steam, lamp pool, Ria blink) — the ladder's 4–6 band.
- Interactive geometry, testids, phases, coach strings: byte-identical
  behaviour. The headless walk (g8-workspace-walk.mjs) must pass unchanged.
- Palette: extend `PL` with world tokens (wall/cork/paper/desk/lamp); no
  scattering of raw hex through the JSX beyond the token set.
- Paper surfaces keep today's ink colours — contrast is unchanged where the
  child reads.

## Tuning knobs

Wall darkness vs. workspace chrome; cork saturation; lamp pool opacity;
bokeh count; prop count on the desk (start ~8, trim if noisy).

## Acceptance criteria

- Side-by-side screenshot with Candy/Bridge: the Line Lab no longer reads as
  the worksheet of the set.
- A still screenshot visibly contains ≥ 5 things that would move on screen.
- The five boards + ambient scene all sit in the same room (one world).
- Full 12-step real-workspace walk passes; margin probe unchanged; gates green.


---

## REVISION 2 (shipped) — clarity first, "the Line Lab at night"

The Evidence Wall shipped and failed its real test: a PM and a teacher looked
at a board and could not tell what to do. Root cause was never the art — the
board spoke with THREE voices at once (task card + question card + coach all
instructing differently) and the current action never visually dominated.
The cork ephemera added noise on top of that.

The rebuild that replaced it:

1. **One instruction voice — the MISSION BAR.** A single bold line at the top
   says exactly what to do RIGHT NOW, phase by phase ("Tap month 3 on the
   graph", "Flip the $10 fee. Watch what moves."), with an optional one-line
   sub. It is the only place instructions live.
2. **The STEPPER.** A chip row (done ✓ / current glowing / next dim) shows
   where the child is inside the board: Predict → Tap months → Lock → The
   fee → Answer. The handles' four challenges are its stepper.
3. **One action card.** The rail renders only the current phase's controls,
   with an accent border; duplicated question text was deleted from every
   card (the mission asks; the card only offers the buttons).
4. **Ria only reacts.** Her opening line is story voice ("That is my plan,
   live. Watch what it does to my money."); every instructional tail was cut.
5. **The world got quiet and premium**: deep indigo night-lab gradient, faint
   dot grid, two slow aurora washes, a DATA-BOUND LED progress strip (segment
   per round, chase on celebrate), a glowing base line. White panels float
   with soft glow shadows. No cork, no props, no ephemera.

Acceptance test that now passes: a static screenshot of any phase answers
"what do I do right now?" in one read — one dominant sentence, one glowing
target.
