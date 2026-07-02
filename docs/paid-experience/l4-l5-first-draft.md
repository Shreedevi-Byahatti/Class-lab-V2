# Lessons 4 & 5 — first-draft design (Events, Conditionals)

Status: **DRAFT for review.** Activity design + engine reality + asset list. No JSON
written yet — we lock the two build-forks (below) first, then build with image placeholders.

Story arc so far: L1 Commands (dark garden, draw Pib's signal) → L2 Sequence (giant
kitchen floor) → L3 Loops (climb to Pib on the landing). Tiny + Pib are now **reunited
upstairs. Act II = escape the house before sunrise, past the waking cat.**

- **L4 = Events** — *The Toy Room.* Distract the cat by tapping noisy toys.
- **L5 = Conditionals** — *Sneak Past the Cat.* Move only when the cat isn't looking.

The concept spine: L3 taught code that **repeats**; L4 teaches code that **reacts** (runs
when something happens, not just top-to-bottom); L5 teaches code that **decides** (picks a
branch from what it senses). Reacts → decides is the natural next rung after repeats.

---

## L4 — Events — "The Toy Room"

**The aha:** not all code runs from Start. Some code *waits for an event* — a tap — and
fires whenever that happens. `when green flag clicked` is the "start" rule; `when [toy]
tapped` is a rule that waits. You're writing rules, not just a to-do list.

**The game:** the cat prowls between Tiny and the door. The room is full of noisy toys.
Tap a toy at the right moment → it squeaks → the cat runs to look → Tiny slips past.
Timing + events = a real little game.

**Task ladder**

| # | Task | Activity (what the kid does) | Concept rung |
|---|------|------------------------------|--------------|
| 1 | Wake the toy | Drag `when ball tapped → squeak`. Tap the ball → it squeaks. | An event is a rule: WHEN this, DO that |
| 2 | The cat looks | `when ball tapped → cat looks here`. Tap → cat turns toward the ball. | An event can cause a reaction |
| 3 | Two toys, two rules | Ball **and** bell, each its own `when tapped` handler. | Many events, one rule each |
| 4 | Green flag = Start | Put Tiny's walk under `when green flag clicked`. Run → Tiny walks. | The start event vs. tap events |
| 5 | **Distract & sneak** (marquee) | Wire `when toy tapped → cat runs to it`, then `when flag → Tiny walks to door`. Tap the toy at the right moment to pull the cat away; Tiny reaches the door. | Events + timing = the game |
| 6 | Did it stick? | 2-question quiz on events. | recall |
| 7 | You did it! | Outcome image (Tiny + Pib at the door) + cliffhanger (cat now blocks the hall → L5). | finale |

**Engine reality:** the tap plumbing exists (`onTap` in `worker-runtime.ts`, both event
blocks in `blocks.ts` + `toolbox.ts`). **Missing = a `ToyRoomStage`** that: renders Tiny
+ tappable toy sprites + a cat; on tap posts `{type:"tap", spriteId}` to the worker;
implements a `catTo(toy)` handler + Tiny's `move` (reuse maze move semantics) + win when
Tiny reaches the door. Kid places exactly **one** block inside each handler (keep authorship
tiny). This is the one real build for L4. **← FORK A.**

**Assets** (all tile-or-sprite, no full-bleed backdrop — per the L3 lesson):
- `toy-ball.png`, `toy-bell.png` (or a wind-up robot) — small sprites
- `cat-awake.png` — sprite (reuses the L3 cat, eyes open)
- `floor-tile.png` — seamless tile for the room floor (or CSS)
- Tiny reuses `/tiny/assets/tiny.png`; door can be 🚪 emoji for the draft

---

## L5 — Conditionals — "Sneak Past the Cat"

**The aha:** the program makes a **decision** from what it senses. `if the cat is looking →
freeze, else → move.` Same shape as Robo's proven `if path clear`, re-themed as stealth —
"Red Light, Green Light" with a cat, which kids get instantly.

**Task ladder** (assuming the stealth sensor — FORK B option 1)

| # | Task | Activity | Concept rung |
|---|------|----------|--------------|
| 1 | The cat's eyes | Cat looks / looks away on a rhythm. `if cat looking → say "freeze!"`. | A sensor answers yes/no |
| 2 | Move when safe | `if cat NOT looking → move`. One safe step. | if → do one thing |
| 3 | Freeze or go | `if cat looking → wait, else → step`. | if / else = two branches |
| 4 | **The long hall** (marquee) | `repeat [ if looking then wait else step ]` until the door. Move while watched = caught. | loops + conditionals = the stealth game |
| 5 | Did it stick? | 2-question quiz on if/else. | recall |
| 6 | You did it! | **Module finale** — Tiny + Pib escape into the dawn. Big payoff. | finale |

Task 4 deliberately **combines L3 loops + L5 conditionals** — the capstone of the module.

**Engine reality — two viable ways. ← FORK B.**

- **Option 1 — stealth sensor (recommended, more fun).** Add `sensor_cat_looking` block
  (→ `rt.catLooking()`), a `catLooking` worker RPC, and a stage (extend MazeStage or a small
  `SneakStage`) that toggles the cat's gaze on a timer, answers the sensor, and **fails if
  `move` runs while the cat looks.** New primitive + fail-state — moderate build. This is the
  game-like moment.
- **Option 2 — reuse `if path clear` (ships today, zero engine).** A maze with blocked
  cells; kid uses `if path clear then move else turn`. Genuine conditionals, proven engine,
  but no stealth tension — it's another maze.

**Assets:** `cat-guard-looking.png` + `cat-guard-away.png` (two gaze sprites), hall
`floor-tile.png`, dawn/exit `escape-outcome.png` (module finale). Tiny reuses existing.

---

## Decisions needed (the only two forks)

1. **FORK A — L4 stage:** build the `ToyRoomStage` (tappable toys + reactive cat)? The
   events lesson has no point without tapping; the onTap plumbing already exists.
   *Recommend: yes.*
2. **FORK B — L5 mechanic:** stealth "freeze when the cat looks" (new `catLooking` sensor,
   game-like) vs. reuse the proven `if path clear` maze (ships now, less thematic)?
   *Recommend: stealth — it's the game, and it's a small contained primitive.*

Once these are set: I build the stage(s), then write both lesson JSONs with image
placeholders, validate, and hand you a play-testable L5 (and L4 once its stage lands).
