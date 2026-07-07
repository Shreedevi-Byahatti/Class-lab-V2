# Lesson 5 Redesign — "Tiny's Midnight Rescue" (Conditionals)

## Why
The shipped L5 was broken: `hold still` was unconditionally safe *and* advanced, so the
if/else was decorative (all-tiptoe crossed; a do-nothing if completed). And it was one
repeated block, jumping straight to the cat. This rebuild makes conditionals **genuinely
required**, and turns the level into an exciting, varied **rescue arcade** with a real arc.

## Concept
**Conditionals (if/else): sense → decide → act**, combined with **loops** (L3) and
**sequencing** (L1–L2). Forcing is real — you cannot cross by mashing one block; every
step needs a true decision or you get caught / stall.

## Story (no climbing — floor navigation, freezes, hops)
Tiny is back in the dark living room. Pib is trapped under a rug on the far side; a huge
ginger cat dozes between them, and the old floorboards creak. Tiny must cross the room,
making a smart decision at every step, reach Pib, free him, and escape into the night.

## Two "senses" (the variety engine) — same skill, different problems
1. **👀 cat is looking?** → `if looking → 🙈 hold still (freeze, stay put), else → ➡️ move`.
   Moving while watched = CAUGHT.
2. **🎵 board creaks?** → `if creaky → ⤴️ hop over, else → ➡️ move`.
   Stepping on a creaky board wakes the cat = CAUGHT.

## Blocks
- 🟢 when green flag (seeded)
- 🔁 **keep going** — loops until Tiny reaches Pib (bounded). *NEW*
- ❓ **if / else** (controls_if)
- 👀 **cat is looking?** (sensor_cat_looking) — exists
- 🎵 **board creaks?** (sensor_board_creaky) — *NEW*
- 🙈 **hold still** — freeze, no advance. *CHANGED* (was: advanced a tile)
- ➡️ **move**
- ⤴️ **hop over** (movement jump) — reused from L1

## Engine changes
1. **Freeze mechanic** — MazeStage `wait`: hold-still stays put (no step), consumes one gaze
   beat. This is what makes the decision real (must move to progress; must freeze to survive).
2. **Keep-going loop** — a `tiny_keep_going` block generating a bounded loop (~40 iters);
   the worker already halts on `isSolved` (Pib reached). Framed "keep going until you reach
   Pib." Replaces `repeat N` for the sneak (the random cat means you can't pre-count turns).
3. **Creaky boards** — MazeStage `creakyTiles: number[]` config; stepping onto a creaky tile
   → caught; `hop` skips over it (2 tiles); `sensor_board_creaky` returns true if the tile
   ahead is creaky.

## The lesson — 11 steps, all mazes built from scratch
1. **Story hook — "The Rug and the Cat"** — Pib trapped under the rug, the dozing cat, the mission.
2. **Unplugged — "Red Light, Green Light"** — embodied conditional (freeze on red, go on green).
3. **Concept — "What's a decision?"** — sense → decide → act; the if/else shape.
4. **Puzzle 1 — "The First Step"** (guided · cat · SINGLE if/else): 2–3 tiles; one `if looking
   → hold still, else → move`, no loop yet. Learn the if/else. Reliable gaze so it always works.
5. **Puzzle 2 — "The Long Floor"** (practice · cat · LOOP): wide stretch;
   `keep going [ if looking → hold still; else → move ]`. The real sneak, random gaze.
6. **Puzzle 3 — "Creaky Floorboards!"** (practice · NEW sense · hop): squeaky boards;
   `keep going [ if creaky → hop; else → move ]`. Different decision, reuses L1 jump. Cat asleep here.
7. **Puzzle 4 — "The Home Stretch"** (practice · combine): cat watching + a creaky board or two —
   the gauntlet. (Kept un-nested for G1–2: mostly the cat sneak with a creak to hop; tune in build.)
8. **Debug — "The Backwards Plan"** (debug): sneak is backwards (moves when watched) → caught.
   Find + swap the branches. Seeded broken program.
9. **Create — "Free Pib!"** (create · the rescue): final crossing; kid builds the full sneak,
   lifts the rug, frees Pib. Climax + payoff.
10. **Reflect — "What we learned"** — sense → decide, loop it, check every step.
11. **Celebrate — "Into the night"** — Tiny + Pib escape into the moonlit garden. Cliffhanger.

## Concept-beat visuals
The teaching beats (steps 2–3 + demo beats) currently use emoji-CSS scenes the user disliked.
Upgrade as a sub-pass once the mechanics land — I'll bring image-vs-polished-graphic options;
the interactive "your turn" beats stay interactive.

## Verification (forcing must be PROVEN)
Per maze, headless sim mirroring the stage: intended if/else **wins**; **all-move** (no check)
→ caught; **all-freeze / all-hop** → stalls (never reaches Pib); a **do-nothing if** → fails.
Then gate (typecheck · build · validate · eval L5), re-register L5, view each maze.

## Build phases
1. **Engine**: freeze mechanic + `keep going` block + creaky sensor/hop. Gate: typecheck+build.
2. **Mazes**: 5 stage configs from scratch (layouts, gaze, creaky tiles).
3. **Content**: story, instructions, concept demos, onboarding, blocks-in-toolbox unlock order.
4. **Verify**: sims prove forcing; re-register L5; full gate.
5. **Concept-beat visuals**: separate sub-pass.

Ship on its own branch (`agent/ship-l5`) → separate PR when done.
