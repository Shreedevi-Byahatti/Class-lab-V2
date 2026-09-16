# Line Lab — canvas activity layout spec (designer handoff)

One-page description of the Grade 8 "Line Lab" board layout. Share with a
screenshot; enough to recreate or redesign the layout.

## Frame

- Fixed design canvas **1200 × 720**, scaled uniformly to fit its container
  (never reflowed). Landscape, two columns: **graph left, work rail right**.
- Background: a dark, quiet "night lab" (deep indigo gradient + faint dot
  grid + two slow-moving soft glows). The background never carries
  information except one element: a **progress strip** (see below).

## Zones, top to bottom

| Zone | Position / size | Content |
|---|---|---|
| 1. Progress strip | full width, very top (y≈10, h≈5) | 12 LED segments. Data-bound: a block of segments lights per completed round; all of them chase on the final win. |
| 2. Chrome bar | y≈24–64, full width | LEFT: a small pill naming the scene or round ("Challenge 1 of 4"). RIGHT: the live equation tag (white chip, `Plan A · y = 2x + 10`), always visible, updates as the child works. NO instruction text lives here. |
| 3. Graph panel | left 24, top 72, **440 × 636** (~37% width, full height) | White rounded panel with soft glow shadow. The interactive graph: line(s), draggable handles named for their parameters (● b · y-intercept, ▲ m · slope), tappable points, axis labels inside the panel. The grid draws unit cells on BOTH axes: one month and one dollar are the same physical length on every board. |
| 4. Stepper | right column top (x 488, y≈72) | Chip row showing the board's internal phases (e.g. Predict → Tap months → Lock → The fee → Answer). Three states: done (green ✓), current (indigo, glowing), upcoming (dim). |
| 5. Action block | right column (x 488, w 688), **vertically centered** between stepper and coach | THE core rule — one block holds the instruction AND its controls. Two modes, visually distinct: (a) **white action card** when the child acts here: question as the card's headline (≈21px bold), one small sub-hint, answer chips / buttons directly beneath — question and options are never separated; (b) **glass banner with a pulsing 👈** when the child must act on the graph ("Drag the line until it IS Plan B") — deliberately looks un-tappable. Evidence (live value table, status chips) stacks quietly below the block. The banner flips into a green card with a button the moment the child earns an action (e.g. the line matches). |
| 6. Coach | pinned bottom of the right column | Ria (small character) + one white speech bubble. **Reactions and feedback only, never instructions.** Green tint on success, yellow shake on a miss. |

## Hierarchy rules (the redesign must keep these)

1. **One instruction voice.** Exactly one sentence on the whole canvas says
   what to do right now, and it lives inside the action block, in the same
   block as its controls. Nothing else instructs.
2. **One glowing target.** Whatever the child must touch now is the only
   glowing/pulsing element (card border, handle pulse, or banner).
3. **Stable geography.** Graph always left; progress always top; the action
   always center-right; feedback always bottom. Phases change the content of
   the blocks, never their positions.
4. **Status attaches to objects.** The equation lives in its tag, the table
   values in their card, progress in the strip — no floating text on the
   background.
5. **The 3-second test.** A static screenshot of any moment must answer
   "what do I do right now?" in one read.

## Type & colour system

- Ink `#1e293b` on white panels; headline 21/900, body 15/700, sub 13.5/700.
- Lesson tint indigo `#4f46e5` (line, current-step glow); slope/rate amber
  `#d97706` (▲ m); y-intercept/initial-value blue `#2563eb` (● b); success green
  `#16a34a`. m and b always get glyph + letter + colour, never colour alone.
  The words on the board are the Grade 8 words (slope, y-intercept, rate of
  change, initial value); "tilt" and "slide" never appear.
- Dark world: `#2b2a5e → #1b1c44 → #101432`; glow text `#c7d2fe`/`#a5b4fc`.

## Motion (all slow, staggered)

Two drifting background glows, LED twinkle on lit segments, breathing base
line, pulsing 👈 on the banner, pulse on the current graph target, character
idle bob + blink. On a win: banner stamp (rotated green sticker), golden
sweep along the winning line, LED chase, ~2s hold before the level-complete
popup.
