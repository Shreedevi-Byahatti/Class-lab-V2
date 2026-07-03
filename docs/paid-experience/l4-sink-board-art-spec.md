# Lesson 4 — Sink board (the "maze"): sprite + tile art spec

This is the playfield Tiny walks across in L4 (`SinkStage`). Everything below is
data-driven from each puzzle's `stageConfig` + swappable PNGs, so you can change
any piece. Sizes are in **container units**: `cqmin` = % of the board's shorter
side, `cqh` = % of its height, `%` = % of width/height. All art is optional —
a missing file falls back to an emoji/CSS shape.

## Board layout (side-on view)

```
 col:  0%        13% ┄┄┄┄┄┄┄┄ the walk LANE ┄┄┄┄┄┄┄┄ 100%
       ┌───────────────────────────────────────────────┐
  100% │   WALL (kitchen tile)         🌙               │  ← wall: top 0, height 56%
       │   ══════ pipe ══════  (only if drips)          │  ← pipe: bottom 56%
   56% │        ▽leak   ▽leak      (above each drip)    │  ← leak: bottom 50.5%
       │  ╔══╗                                          │
       │  ║🚰║ faucet          💧 drip (falling)         │  ← faucet: bottom 43% · drip: bottom 47%
   44% ├──╨──┬──────┬──────┬──────┬──────┬──────┬───────┤  ← COUNTER top
       │ tile0│ tile1│ tile2│ ...  │      │ exit │       │  ← lane tiles: bottom 20%, height 24%
   20% ├──────┴──────┴──────┴──────┴──────┴──────┴───────┤  ← COUNTER bottom
       │   CABINET (wood)                               │  ← cabinet: bottom 0, height 20%
    0% └───────────────────────────────────────────────┘
```

- **Left 0–13%** is reserved for the faucet — the walk **lane** is `13%→100%`.
- **Tiles** are lane-aligned: tile `x` sits at `13 + (x/length)·87 %`, width
  `87/length %`. A puzzle with `length: 7` shows **7 tiles**, Tiny starts on
  tile 0, the **exit is the last tile** (`length-1`). Hazards live on tiles
  `1 … length-2`.

## Sprites & tiles (each swappable via `assets.<key>`)

| Key | What it is | Current file | Render size / spot | Notes for the artist |
|---|---|---|---|---|
| `robot` | **Tiny** — walks L→R, hops/jumps | `pib-robot-mouse.png` | ~`8cqh` (26–46px); bottom **26%** walk · **40%** hop · **48%** jump | Side-on, facing right; readable at ~40px. A walk sheet (`robotSheet`) can animate steps. |
| `exit` | **The goal** at the last tile | `pib-target-flag.png` ⚠️ | `13cqmin`, bottom 26% | Currently a *flag* — swap to a **door** (`pib-target-door.png` exists) so "reach the door" reads. |
| `drip` | **Drip hazard** (falling water) | `pib-sink-drip.png` | `5cqmin`, bottom 47%, falls (anim) | A single water droplet; falls onto the drip tile. |
| `clutter` | **Clutter hazard** (jump over) | ⬜ **none → emoji 🪥** | `9cqmin`, bottom 30%, tilted −8° | **NEW — needs art.** A toothbrush / bar of soap / bottle lying across the tile. See prompt below. |
| `faucet` | The tap at the lane's left end | `pib-sink-faucet.png` | `21cqmin`, bottom 43%, left 0.5% | Stands on the counter's left end, feeds the pipe. |
| `pipe` | Leaky supply pipe on the wall | `pib-sink-pipe.png` | height `5.5cqmin`, bottom 56%, repeat-x | Only shown when a puzzle has drips. |
| `leak` | Leak clamp above each drip | `pib-sink-leak.png` | `9×11cqmin`, bottom 50.5% | One per drip tile, so each drop has a visible source. |
| `ledge` | **Counter tile** Tiny walks on | `pib-sink-ledge.png` | band bottom 20%, height 24%, repeat-x | Horizontally tileable counter surface. |
| `wall` | Backdrop above the counter | `pib-floor-kitchen.png` | top 0, height 56%, `11cqmin` tile | Kitchen wall, tiles seamlessly. |
| `cabinet` | Under-counter cupboards | `pib-floor-wood.png` | bottom 0, height 20%, `13cqmin` tile | The counter "stands" on this. |
| `dressing[]` | Décor clutter behind the lane | `pib-sink-sponge.png`, `pib-sink-plates.png` | `11cqmin`, ~17% & 88% | Purely decorative (not a hazard). |

## Tile washes (CSS, no art needed)
Each tile lightly tints so the danger reads on the counter too: **drip → blue**,
**clutter → amber**, **exit → gold**, plain → clear, with dashed dividers.

## The one asset to create: `clutter`
Drop a PNG and add `"clutter": "/tiny/assets/pib-sink-clutter.png"` to each
puzzle's `assets`. Prompt (matches the other pixel props — or do a 3D render to
match the story slides):

> A single piece of bathroom-sink clutter lying across the counter — a
> toothbrush (or a bar of soap / a fallen bottle) — cute, chunky, kid-friendly,
> clean silhouette on transparent background, readable at ~40px, lit to match
> the other `pib-sink-*` props. No text.

## What you can change per puzzle (in `stageConfig`)
- `length` — number of tiles (also sets where the exit is).
- `drips: [ … ]` / `clutter: [ … ]` — which tiles carry each hazard.
- `robotEmoji` / `dripEmoji` / `clutterEmoji` / `exitEmoji` — emoji fallbacks.
- `assets: { … }` — swap any sprite/tile above.

*(Reminder: hazards on tiles `1…length-2` only — never tile 0 (start) or the
exit tile, or Tiny fails/wins on top of a hazard.)*
