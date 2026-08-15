---
name: maze-generator
description: Load when authoring or editing a ClassLab maze/puzzle stage (stageType "maze") — a stealth "sneak past the cat" board, a 2-D weave staircase, a creaky-board hop puzzle, a plain grid maze, or any level that must FORCE a concept. Covers carving an evident path with real prop art, and the non-negotiable step: proving the puzzle forces its concept with a headless simulation before it ships. Use for "make a maze", "add a puzzle", "build a level", "the puzzle can be cheated", "carve the path".
---

# Maze / puzzle generator

Build ClassLab maze puzzles that are **beautiful, evident, and genuinely force the concept** — proven by simulation, never by hope. This is a live product for 6–8-year-olds; a puzzle that a wrong program can win is a broken lesson.

## The contract (where things live)
- **Schema (the truth):** `client/src/data/projects/schema.ts` → `MazeConfig`. `stageConfig` is a strict object; an unknown key fails `validate:lessons`.
- **Engine:** `client/src/lib/blockly/stages/MazeStage.tsx`. Mechanics are additive, flag-gated fields on `stageConfig`:
  - `obstacles: [{x,y, asset?, emoji?}]` — walls/hurdles. Per-obstacle `asset` (a real sprite) wins, else board `assets.wall`, else `emoji`. **Use real art (see props-catalog), not emoji.**
  - `stealth: { guard, random, lookProbability, pattern?, creakyX?, weaveStep? }` — the cat. `random`+`lookProbability` = a fresh gaze rolled each run (a hardcoded move/hold sequence can't survive → the `if cat looking` sensor is required). `creakyX` = squeaky boards (step on one = caught; `jump` hops it). `weaveStep` = a 2-D staircase where one safe step is TWO moves (right+up); the gaze is sampled once per turn so the two-move `else` is fair.
  - `requireBlockType: [...]` — the mastery gate: a win that doesn't use these blocks earns 2★ not 3★.
- **Toolboxes:** `client/src/lib/blockly/toolbox.ts` (`TOOLBOXES_BY_NAME`). Weave needs `robot-home-weave` (has `movement_up`); straight stealth uses `robot-home-stealth`.
- **Prop art:** `client/public/tiny/assets/props-catalog.json` — tagged by `themes` (livingroom/kitchen/garden) + `role` + `size`. Pick props whose theme matches the board so a maze reads as a coherent room.

## The process
1. **Design** the grid: `gridSize`, `startPos` (usually bottom-left), `targetPos` (top-right for a weave), the mechanic + its config, `toolbox`, `starterBlocks` (scaffold the loop for an intro; flag-only for a "build it yourself" finale), `requireBlockType`.
2. **Carve the path evident.** Fill every off-corridor tile with `obstacles` so the intended route is the one clear way. Assign each obstacle an `asset` from `props-catalog.json` matching the board theme (cycle a few for variety). Keep the guard OFF the path and off obstacle tiles.
3. **PROVE the forcing (do not skip).** Write a headless sim that mirrors the exact engine rules for this mechanic (gaze roll, per-turn vs per-move sampling, wall bonk, target halt) and run each candidate program ~400–500× on fresh random gazes:
   - the **intended** solution WINS 100% (test both move orders where either is valid),
   - **all-move / no-if** is CAUGHT ~100%,
   - **backwards** (act when it should hold) is CAUGHT ~100%,
   - **all-hold / do-nothing** STALLS 100%.
   Only inject the board if every case passes. Patterns to copy live in `scripts/`: `maze-check.mjs` (static board/forcing checks) and `maze-playtest.mjs` (headless run of a candidate solution).
4. **Wire + gate.** Write the `stageConfig` into the lesson JSON, then run all four:
   `pnpm typecheck && pnpm build && pnpm validate:lessons && node scripts/eval-lesson.mjs <id>`.
   `eval`'s "shortest N moves" should match your carved corridor length.

## Hard rules
- **Never ship a maze whose forcing you have not simulated.** "It should force it" is not a result — paste the sim output.
- **Real prop art, not emoji**, for hurdles (match the other board objects).
- **The path must be visually evident** — carve it with furniture; don't leave open floor a kid can wander.
- Straight mazes (no `weaveStep`) must be byte-for-byte unchanged when you touch the weave path — the mode is flag-gated; verify no regression.
- Reused engine gotcha: a positional hazard (`creakyX`) and its rendered art must cover the same tiles (the catch is `creaky.has(nx) && ny===startPos.y`).
