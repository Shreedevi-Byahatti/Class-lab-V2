# ClassLab integration — dressed scene for the maze stage

Everything needed to make Lesson 1's first activity (and every maze task)
render as a full game scene inside your right-hand activity panel: tiled
floor edge-to-edge, themed dressing, framed playfield, night lanterns +
fireflies, ponds when there's room.

## What's in the package

| Piece | Where it goes in ClassLab |
|---|---|
| `SceneBackdrop.tsx` | `client/src/components/stage/` (or wherever MazeStage lives) |
| `dist/assets/pib-*.png` (26 sprites + manifest) | `client/public/tiny/assets/` |
| `dist/tiny-l1-signal.json` | `client/src/data/projects/` (replaces current; run `pnpm validate:lessons`) |

The updated lesson JSON now points `assets.floor/robot/target/wall` at the
`pib-*` sprite set per task (mushroom targets, rock walls, flower for the
call step, door + hedge for the big crossing), so board art and backdrop art
share one style. Emojis are gone from L1's boards.

## Wiring it up (MazeStage.tsx)

1. Make the stage container fill the activity panel: the panel already has a
   height; give the maze wrapper `width:100%; height:100%` instead of the
   square `aspectRatio` box.
2. Wrap the existing board:

```tsx
<SceneBackdrop
  cols={cfg.gridSize.cols}
  rows={cfg.gridSize.rows}
  theme={(cfg.theme as ThemeName) ?? 'garden'}
  assetBase="/tiny/assets"
>
  {/* your existing CSS-grid board, sized to fill its parent */}
  <div style={{ width: '100%', height: '100%' }}> ...cells... </div>
</SceneBackdrop>
```

3. Board cell sizing: inside the backdrop, the parent of your board IS the
   playfield (already `cols:rows` aspect, already maximal). So cells become
   simply `100%/cols` × `100%/rows` — you can drop the
   `min(92/cols cqw, 92/rows cqh)` clamp, or keep it; both work.

## How it behaves (fill + safe-area)

- The backdrop measures its container with a `ResizeObserver` and picks
  `cell = min(W/(cols+2), H/(rows+2))` — biggest square cells that leave a
  guaranteed 1-tile dressing ring.
- The world (floor tiles, props, ponds) covers **every remaining pixel** in
  any panel shape; taller panels show more garden, wider show more sides.
- The playfield is framed and the surround dimmed, so the puzzle reads first.
- Dressing is seeded noise — identical layout on every render, no popping.
- Everything outside `children` is `pointer-events:none` decorative; gameplay
  logic is untouched.

## Theme notes

- `garden-night` gets the night tint, pulsing lantern glow under mushrooms/
  lamps, and CSS-animated fireflies. Keep your worker/stage logic untouched —
  it's all decorative layers.
- `kitchen` scatters cans/boxes/bread/mugs (the clutter is the theme);
  `livingroom` uses plants + lamps; outdoor themes can grow 1–2 organic
  ponds if the surround is ≥4 tiles deep on a side.
- New themes = one entry in the `THEMES` map + sprites in `/tiny/assets`.

## Fidelity vs. the PiB engine render

This component reproduces the composition (fill, framing, dressing, night
light) in pure DOM/CSS. The canvas engine adds animated water foam/shimmer
and drifting leaves, which DOM can't do cheaply — if you ever want those,
that's the cue to swap the backdrop layer (only) for a canvas, keeping your
DOM board on top.
