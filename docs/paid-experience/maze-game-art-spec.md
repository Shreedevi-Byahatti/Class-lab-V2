# Maze "Game Board" Renderer — Art Asset Spec

The renderer (Konva, already in the repo) will draw a **top-down tile board** with
real sprites instead of emoji-on-divs. This is the asset list it consumes. Get
these made, drop them at the paths below, and the renderer build is plug-and-play.

> The library is the engine; **these assets are what make it look like a real game.**

## Minimum set to see a real board (just 4 images)
Author each as a **transparent PNG**, **128×128 px** (2× the on-screen tile for crisp scaling).

| File | What | Notes |
|---|---|---|
| `floor.png` | one floor tile (top-down) | the renderer tiles + checkerboards it (alternating tint) |
| `wall.png` | one obstacle/wall tile | the "clutter"/ledge/stove block |
| `tiny.png` | the character, Tiny the mouse | top-down or ¾ view, facing down, anchored bottom-center, ~90% of the tile |
| `target.png` | the goal (e.g. 🧀 cheese) | glows in-engine; one per lesson goal |

Drop them in: **`client/public/game-assets/<theme>/`** — e.g. `client/public/game-assets/kitchen/floor.png`.

## Full set for polish (per theme)
| File | What |
|---|---|
| `floor.png` + `floor_alt.png` | two floor tones (nicer checkerboard than auto-tint) |
| `wall.png` | obstacle tile (kitchen = clutter, cliff = stone ledge, etc.) |
| `tiny.png` | idle character |
| `tiny_walk1.png`, `tiny_walk2.png` | optional 2-frame walk (else we just tween + bob) |
| `target.png` | goal sprite (cheese / bowl 🥣 / mouse-hole door) |
| `crumb_bread.png`, `crumb_cheese.png`, `crumb_tomato.png` | collectibles (gather game) |
| `shadow.png` | soft round shadow under sprites (optional, adds depth) |

Themes to cover eventually: `kitchen` (L2), `cliff` (L3), and one per land.

## Two ways to source the art

**A. Generate in your Tiny style (recommended — matches existing art).** Use your
image pipeline. Prompts (request **transparent background, square, top-down**):
- *Floor tile:* "seamless top-down game floor tile, warm wooden kitchen plank, soft storybook 3D render, even lighting, 128x128, tileable edges, transparent corners none"
- *Wall/clutter:* "top-down game tile, a pile of kitchen clutter / a stone ledge, storybook 3D, 128x128, transparent background"
- *Tiny sprite:* "cute grey mouse with a tiny brown satchel, top-down three-quarter view, facing the camera, full body, game character sprite, transparent background, soft storybook 3D, matches the Tiny character"
- *Cheese target:* "a wedge of cheese, top-down game item sprite, glowing softly, transparent background, storybook 3D, 128x128"
- *Crumbs:* "a small bread crumb / cheese bit / tomato piece, top-down game item, transparent background, 128x128"

**B. Kenney.nl (CC0, free, fast — generic look).** On kenney.nl, the packs that fit a
top-down tile maze: **"Tiny Dungeon"**, **"Roguelike/RPG Pack"**, **"Tiny Town"**
(tiles + characters), and **"Generic Items"** / a food pack (collectibles). CC0 =
free for commercial use, no attribution required. *Downside:* won't match Tiny's
storybook style, so the character will look "borrowed." Good for a quick proof.

## What I build once the assets land
1. `KonvaMazeStage.tsx` — same `MazeStageRef` contract as `MazeStage`, selected per-lesson via a data flag (e.g. `stageConfig.renderer: "konva"`), **lazy-loaded** so it only ships on game lessons.
2. A tiny per-theme **manifest** mapping `theme → asset folder` so a lesson just says `theme: "kitchen"` and gets the right sprites.
3. Render: checkerboard floor, walls as raised tiles, soft shadows, a **glowing target**, and the character **hopping cell-to-cell with a squash/bob** on each move. Collectibles + fog + crash all already work (logic is unchanged).
4. Wire it into `SproutSidebar` next to the existing `MazeStage` / `PixelMazeStage` branch (line ~452), keyed off the data flag instead of the hardcoded `robo-big-day-out-copy` id.

## Constraints to know
- Author at **2× tile size** (128px for a 64px tile) so it stays crisp on retina.
- **Transparent backgrounds** on everything except the floor/wall tiles.
- Keep the character **anchored bottom-center** and ~90% of a tile so it reads on the grid.
- I can't visually verify the render here (prod-only env) — it gets built in a copy and **you review it live**.
