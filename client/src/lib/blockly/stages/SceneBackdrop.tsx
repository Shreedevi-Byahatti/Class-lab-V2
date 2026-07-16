/**
 * SceneBackdrop, wraps a ClassLab maze board in a game-like dressed scene.
 *
 * The world (tiled floor + themed props + ponds + night light) fills whatever
 * container this is mounted in, any width, any height. The board (children)
 * is centered in a framed "playfield" sized so cells stay square and maximal
 * with a guaranteed dressing ring around them. Fill + safe-area, like games.
 *
 * Zero dependencies. Layout is deterministic (seeded noise), so it never
 * jumps between renders. Purely decorative: gameplay stays in your board.
 *
 * Usage (inside MazeStage, replacing the plain board wrapper):
 *
 *   <SceneBackdrop cols={cfg.gridSize.cols} rows={cfg.gridSize.rows}
 *                  theme={cfg.theme ?? 'garden'} assetBase="/tiny/assets">
 *     <YourExistingBoard ... />   // size it to 100% x 100% of its parent
 *   </SceneBackdrop>
 */
import React, { useLayoutEffect, useRef, useState } from 'react';

type ThemeName =
  | 'garden' | 'garden-night' | 'forest' | 'meadow' | 'kitchen' | 'livingroom'
  | 'livingroom-night' | 'leaf-wall' | 'stone-stairs' | 'rooftop';

const THEMES: Record<ThemeName, {
  floor: string; dressing: string[]; night?: boolean; water?: boolean;
  /** composed furniture groups placed whole in the dressing (a living room
   *  is a sofa SET around a table, not random scatter): [sprite, dx, dy] */
  sets?: [string, number, number][][];
}> = {
  forest:         { floor:'pib-floor-grass.png', water:true,
    dressing:['pib-wall-tree.png','pib-wall-bush.png','pib-prop-rock.png','pib-prop-flower.png','pib-target-mushroom.png'] },
  garden:         { floor:'pib-floor-grass.png', water:true,
    dressing:['pib-wall-bush.png','pib-prop-flower.png','pib-prop-rock.png','pib-wall-tree.png','pib-target-mushroom.png'] },
  'garden-night': { floor:'pib-floor-grass.png', water:true, night:true,
    dressing:['pib-target-mushroom.png','pib-wall-bush.png','pib-prop-rock.png','pib-prop-flower.png','pib-wall-tree.png'] },
  meadow:         { floor:'pib-floor-grass.png', water:true,
    dressing:['pib-prop-rock.png','pib-wall-bush.png','pib-prop-flower.png'] },
  kitchen:        { floor:'pib-floor-kitchen.png',
    dressing:['pib-prop-plant.png','pib-wall-box.png','pib-wall-can.png','pib-wall-bread.png','pib-wall-mug.png'] },
  livingroom:     { floor:'pib-floor-wood.png',
    dressing:['pib-prop-plant.png','pib-prop-lamp.png'],
    sets:[ [['pib-prop-couch.png',0,0],['pib-prop-table.png',0,1],['pib-wall-sofa.png',1,1]],
           [['pib-prop-tv.png',0,0],['pib-wall-shelf.png',1,0]] ] },
  // the same room after dark (L5 sneaking): lamps glow, a stray yarn ball
  // hints at the cat, night tint + fireflies come from the night flag
  'livingroom-night': { floor:'pib-floor-wood.png', night:true,
    dressing:['pib-prop-plant.png','pib-prop-lamp.png','pib-target-yarn.png'],
    sets:[ [['pib-prop-couch.png',0,0],['pib-prop-table.png',0,1],['pib-wall-sofa.png',1,1]],
           [['pib-prop-tv.png',0,0],['pib-wall-shelf.png',1,0]] ] },
  // L7 "Through the Leaves", a lush FOREST level (top-down, like the overworld):
  // bright grass base, a dense scatter of two tree + two bush variants, blooms,
  // clover, sprouts, mushrooms + tufts, so it reads as a living wood the mouse
  // threads a trail through. The walkable trail is painted per-cell in MazeStage.
  'leaf-wall':    { floor:'pib-floor-grass.png', water:false,
    dressing:['pib-wall-tree.png','pib-wall-tree2.png','pib-wall-bush.png','pib-wall-bush2.png','pib-prop-flower.png','pib-detail-clover.png','pib-detail-sprout.png','pib-target-mushroom.png','pib-detail-tuft.png'] },
  // L8 "The Great Stairs", a rocky MOUNTAINSIDE level: grass base with a dense
  // scatter of boulders, ferns, pebbles + lanterns, the mouse climbing a stone
  // trail up through them.
  'stone-stairs': { floor:'pib-floor-grass.png',
    dressing:['pib-prop-rock.png','pib-prop-plant.png','pib-detail-pebble.png','pib-prop-lamp.png','pib-wall-bush.png','pib-detail-sprout.png'] },
  // L9 "The Last Stretch", dawn over the town rooftops: a grey slate floor tiled
  // across the whole roof, dressed with a varied rooftop skyline, brick chimneys,
  // glass skylights, little dormer windows, a weathervane, roof lamps + potted
  // plants, so it reads as a lived-in town rooftop, not a bare tile field.
  'rooftop': { floor:'pib-floor-roof.png',
    dressing:['pib-prop-chimney.png','pib-prop-skylight.png','pib-prop-dormer.png','pib-prop-chimney.png','pib-prop-weathervane.png','pib-prop-lamp.png','pib-prop-plant.png'] },
};
// sprites that cast light pools at night
const GLOWING = new Set(['pib-target-mushroom.png', 'pib-prop-lamp.png']);

// deterministic, well-distributed on small integer grids
const noise = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};

export default function SceneBackdrop({
  cols, rows, theme = 'garden', assetBase = '/tiny/assets', pad = 1,
  // maxCell tuned to the gallery reference (~44-52px): a small grid (2×2) must
  // NOT zoom to fill the panel, leftover space becomes cropped world, so the
  // playfield stays a small centred island in a dense scene.
  minCell = 40, maxCell = 52, children,
}: {
  cols: number; rows: number; theme?: ThemeName; assetBase?: string;
  pad?: number; minCell?: number; maxCell?: number; children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const th = THEMES[theme] ?? THEMES.garden;
  // Biggest square cell that leaves the dressing ring, but CAPPED, so a
  // small grid (2×2) in a big panel doesn't blow the 16px sprites up to 250px.
  // Leftover space becomes MORE world tiles (outC/outR), never bigger pixels.
  const rawCell = box.w && box.h
    ? Math.min(box.w / (cols + 2 * pad), box.h / (rows + 2 * pad)) : 0;
  const cell = rawCell ? Math.max(minCell, Math.min(maxCell, rawCell)) : 0;
  // PLAYFIELD IS THE ANCHOR. `ceil` ⇒ the world always covers every pixel of
  // the panel; parity padding ⇒ the surround ring is EQUAL on both sides, so
  // the field sits dead-centre and the world overflow-crops symmetrically.
  // x0/y0 go NEGATIVE on the cropped axis, that's the crop, do NOT clamp to 0.
  let outC = cell ? Math.max(cols + 2 * pad, Math.ceil(box.w / cell)) : 0;
  let outR = cell ? Math.max(rows + 2 * pad, Math.ceil(box.h / cell)) : 0;
  if (cell) {
    if ((outC - cols) % 2 !== 0) outC += 1;
    if ((outR - rows) % 2 !== 0) outR += 1;
  }
  const ox = cell ? (outC - cols) / 2 : 0, oy = cell ? (outR - rows) / 2 : 0;
  const x0 = cell ? (box.w - outC * cell) / 2 : 0;
  const y0 = cell ? (box.h - outR * cell) / 2 : 0;
  const pf = { left: x0 + ox * cell, top: y0 + oy * cell,
               width: cols * cell, height: rows * cell };

  // ponds (outdoor themes, when there's room), then prop dressing
  const ponds = new Set<string>();
  const props: { x: number; y: number; img: string }[] = [];
  if (cell) {
    // Decorative ponds DISABLED (mirrors the studio): fake water in the
    // dressing reads as gameplay water to kids ("why is there a pond in my
    // lesson?"). Water should only ever come from the lesson's own grid.
    // Composed furniture sets first, scanned from alternating corners so
    // the groups spread out instead of piling up in one region.
    const used = new Set<string>();
    const inIsland = (x: number, y: number) =>
      x >= ox && y >= oy && x < ox + cols && y < oy + rows;
    (th.sets ?? []).forEach((set, si) => {
      const ys = [...Array(outR).keys()], xs = [...Array(outC).keys()];
      if (si % 2) { ys.reverse(); xs.reverse(); }
      for (const y of ys) for (const x of xs) {
        const cellsOk = set.every(([, dx, dy]) => {
          const cx = x + dx, cy = y + dy;
          return cx >= 0 && cy >= 0 && cx < outC && cy < outR &&
            !inIsland(cx, cy) && !used.has(`${cx},${cy}`);
        });
        if (!cellsOk) continue;
        for (const [img, dx, dy] of set) {
          props.push({ x: x + dx, y: y + dy, img });
          used.add(`${x + dx},${y + dy}`);
        }
        return;
      }
    });
    for (let y = 0; y < outR; y++) for (let x = 0; x < outC; x++) {
      const inside = x >= ox && y >= oy && x < ox + cols && y < oy + rows;
      if (inside || ponds.has(`${x},${y}`) || used.has(`${x},${y}`)) continue;
      if (noise(x, y) > 0.72)
        props.push({ x, y, img: th.dressing[Math.floor(noise(x + 57, y + 23) * th.dressing.length) % th.dressing.length] });
    }
  }

  const tile = (x: number, y: number): React.CSSProperties => ({
    position: 'absolute', left: x0 + x * cell, top: y0 + y * cell,
    width: cell, height: cell,
  });

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%', height: '100%',
      overflow: 'hidden', background: '#0d0b14' }}>
      {cell > 0 && <>
        {/* floor, a PIXEL tile repeated at cell size, aligned to the lattice. */}
        <div style={{ position: 'absolute', inset: 0,
          backgroundImage: `url(${assetBase}/${th.floor})`,
          backgroundSize: `${cell}px ${cell}px`,
          backgroundPosition: `${x0}px ${y0}px`, imageRendering: 'pixelated' }} />
        {/* ponds */}
        {[...ponds].map(k => {
          const [x, y] = k.split(',').map(Number);
          return <div key={`p${k}`} style={{ ...tile(x, y), background: '#2f6fb0',
            boxShadow: 'inset 0 3px 0 rgba(170,215,245,0.8), inset 0 -2px 0 rgba(20,50,90,0.5)' }} />;
        })}
        {/* surround dim (4 rects around the playfield) */}
        {[
          { left: 0, top: 0, width: box.w, height: pf.top },
          { left: 0, top: pf.top + pf.height, width: box.w, height: box.h - pf.top - pf.height },
          { left: 0, top: pf.top, width: pf.left, height: pf.height },
          { left: pf.left + pf.width, top: pf.top, width: box.w - pf.left - pf.width, height: pf.height },
        ].map((r, i) => <div key={`d${i}`} style={{ position: 'absolute', ...r,
          background: 'rgba(13,11,20,0.22)', pointerEvents: 'none' }} />)}
        {/* dressing props (drop shadow; lantern glow at night) */}
        {props.map((p, i) => <React.Fragment key={`s${i}`}>
          {th.night && GLOWING.has(p.img) &&
            <div style={{ ...tile(p.x, p.y), transform: 'scale(2.4)',
              background: 'radial-gradient(circle, rgba(255,214,120,0.26) 0%, rgba(255,214,120,0) 65%)',
              animation: 'pib-glow 2.6s ease-in-out infinite',
              animationDelay: `${(p.x * 7 + p.y * 3) % 5 * 0.4}s`, pointerEvents: 'none' }} />}
          <div style={{ ...tile(p.x, p.y),
            backgroundImage: `url(${assetBase}/${p.img})`, backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat', backgroundPosition: 'center bottom',
            imageRendering: 'pixelated', filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.35))' }} />
        </React.Fragment>)}
        {/* night tint + fireflies */}
        {th.night && <>
          <div style={{ position: 'absolute', inset: 0,
            background: 'rgba(24,26,68,0.16)', pointerEvents: 'none' }} />
          {Array.from({ length: 8 }, (_, i) => <div key={`f${i}`} style={{
            position: 'absolute',
            left: `${8 + (noise(i * 3, 41) * 84)}%`, top: `${6 + (noise(17, i * 5) * 86)}%`,
            width: Math.max(3, cell * 0.07), height: Math.max(3, cell * 0.07),
            background: '#ffe9a8', borderRadius: 1,
            animation: `pib-firefly ${(3 + (i % 3))}s ease-in-out infinite`,
            animationDelay: `${i * 0.7}s`, pointerEvents: 'none' }} />)}
        </>}
        {/* playfield frame + your board */}
        <div style={{ position: 'absolute', ...pf, boxSizing: 'border-box',
          border: '2px solid rgba(255,207,92,0.35)', borderRadius: 6, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', ...pf }}>{children}</div>
        <style>{`
          @keyframes pib-glow { 0%,100%{opacity:.75} 50%{opacity:1.0} }
          @keyframes pib-firefly {
            0%,100% { opacity:0; transform: translate(0,0); }
            30%     { opacity:.9; }
            50%     { opacity:.5; transform: translate(${'6px'}, -8px); }
            70%     { opacity:.9; }
          }
        `}</style>
      </>}
    </div>
  );
}
