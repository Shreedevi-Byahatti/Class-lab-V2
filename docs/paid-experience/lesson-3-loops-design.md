# Lesson 3 — Loops · "Up to the Landing" (mixed maze + stairs)

**Headline concept:** loops (`repeat`). Supporting: counting, sequencing, jump (from L1).
**Decision (locked with Suneet):** use BOTH engines, each for the job it's good at.

## Why two engines
| Job | Engine | Why |
|---|---|---|
| Long corridors, 2-D paths, **looping a *pattern*** (`repeat [right, up]`), jump, themed art | **Maze** (top-down) | The path *shows* the repeating unit; rich + varied; renders reliably |
| **Land on the exact count** (overshoot must fail) + the ascent payoff | **Stairs** (side-view, SkyStage) | Runs every step; the maze halts on target so it *can't* enforce exactness |

The story carries the switch: **cross the floor (maze) → climb the stairs (stairs).** Each "so many blocks → one loop!" beat lands twice.

## Story
Deep night. Tiny + Pib have crossed the kitchen. To reach the moonlit **landing with the open window** (the way home) they must cross the wide cluttered living-room floor, then climb the **grand staircase** — while the cat sleeps at its foot. Loops make the long, repetitive journey possible without a hundred blocks. Clock: before sunrise.

## Step plan (engine per step)
| # | id | engine | teaches | shape / config |
|---|---|---|---|---|
| 1 | long-floorboard | **maze** | tedium (stack ~6) | straight corridor len 6 |
| 2 | the-repeat-block | teach | loops reveal | reuse loops scenes |
| 3 | loop-the-rug | **maze** | `repeat [move]`, **count tiles** (too few = don't reach) | straight corridor len 7 |
| 4 | the-chair-legs | **maze** | **loop a PATTERN** `repeat [right, up]` | staircase *channel* (obstacles leave only a right/up zig-zag) |
| 5 | loops-check | teach | quiz (clap) | reuse |
| 6 | the-staircase | teach/story | the stairs appear; transition floor→stairs | new beat |
| 7 | count-the-steps | **stairs** | **exact count** `repeat N` (land on top step) | target ~6, no gaps |
| 8 | the-tall-climb | **stairs** | exact count, bigger | target ~8 |
| 9 | the-short-way | teach | efficiency | reuse |
| 10 | broken-step | **stairs** | loop **+ jump** | target ~9, gap[5] |
| 11 | almost-there | **stairs** | loop + jump | target ~9, gap[6] |
| 12 | your-own-climb | **stairs** (free) | player expression | free |
| 13 | did-it-stick | teach | quiz | reuse |
| 14 | you-did-it | teach | celebrate | reuse |

Maze does floor (1,3,4): tedium → count → **pattern**. Stairs do climb (7,8,10,11,12): **exact count** + jump. Teach bridges (2,5,6,9,13,14).

## The crux step (4) — loop a *pattern*
Top-down maze, obstacles fill everything except a right→up→right→up staircase channel from start (bottom-left) to cheese (top-right). The only solution is the repeated unit **[Move right, Move up]** inside a `repeat`. The kid *sees* the staircase in the board and loops its building block — deeper than "repeat one move," and impossible to fake by random stacking.

## Stairs render — fixes before reuse (the bugs Suneet caught)
1. **Cheese clipped at top** → reserve headroom: cap the top tread at ~68–70% height; draw the cheese sitting *on* the top step, inside the frame.
2. **"Just a diagonal line / mouse drifts diagonally"** → draw **real connected steps**: each step = tread (horizontal) + riser down to the previous tread → a solid staircase silhouette, not floating bars. Mouse **feet sit on the tread** (fix the bottom offset so it doesn't hover between steps).
3. **Make the switchback obvious** → runs of 4, wider horizontal travel, a clear landing at each turn, so it reads as 2-D stairs, not one slope.

## Toolbox — resolved
Toolbox is **per-project** (verified: `ProjectWorkspacePage.tsx:804` → `AppLabPanel.tsx:212`), not per-task. So the whole lesson uses **one cumulative toolbox**: ⚡Start + 🏃Move(up/right/down/left) + ⤴️Jump + 🔁Loops. This matches the cumulative-toolbox directive. Trade-off: on the stairs steps the horizontal moves are *distractors* (the kid must pick up/jump/loops) — acceptable per "always enable learned blocks," and a mild bonus skill. (Future option: add a per-task `toolbox` override so stairs steps show only up/jump/loops — small change in AppLabPanel; not needed for v1.)
NOTE: on stairs, Move right/down/left are currently **inert** (SkyStage handles only up + jump). To avoid truly dead blocks, either (a) accept them as distractors, or (b) give SkyStage a tiny "can't go that way" wobble. Pick (a) for v1.

## Build checklist
- New lesson `tiny-l3-loops.json` (the real one); keep `tiny-l3-climb` (maze) + `tiny-l3-climb-stairs` as A/B until approved, then retire the losers from the module slot.
- One cumulative toolbox (above) — add as a named toolbox or reuse/extend `robot-home-loops` (+ jump).
- Stairs render fixes in `SkyStage.tsx` (3 above).
- Maze steps 1/3/4: BFS-verify solvable; step 4 verify the ONLY path is the [right,up] channel.
- Stairs steps 7/8/10/11/12: simulate exact + gap solutions; verify fall/overshoot guards.
- Gates: `validate:lessons` + `typecheck` + `build`.
- Honest caveat to carry: both renders verified by logic/simulation, not pixels — Suneet eyes the stairs fix + the maze channel.
