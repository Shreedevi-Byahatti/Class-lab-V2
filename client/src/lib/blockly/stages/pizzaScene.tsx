/* ── pizzaScene — the living idle-game layer for the pizzeria stage ───────────
 *  A tiny scene engine: each character is an AGENT with a behaviour that runs on
 *  a requestAnimationFrame loop. Agents are GROUNDED (feet on a floor baseline,
 *  never floating), face their heading, animate a walk cycle from a packed sprite
 *  sheet, and are depth-sorted by baseline. `paused` freezes the whole loop.
 *
 *  Sprite sheets are the recast STORY cast (Nonna / Chef-Kid / SliceBot /
 *  townsfolk), generated one-image-per-character for consistency, keyed to
 *  transparent + packed into a uniform grid (see scratchpad/slice_sheet.py).
 */
import { useEffect, useRef, useState } from "react";

type Dir = "down" | "up" | "left" | "right";

type Sheet = {
  src: string;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  /** which sheet row draws each facing (side rows shared L/R via mirror) */
  dirRow: Record<Dir, number>;
  idleCol: number;
  walkCols: number[];
  /** which way the SIDE art faces; the sprite mirrors when heading the other way */
  sideFaces: "left" | "right" | null;
};

// Geometry comes from slice_sheet.py's packed.json for each sheet.
const SHEETS: Record<string, Sheet> = {
  chefkid: {
    src: "/tiny/pizzasheet/chefkid_packed.png",
    cols: 5, rows: 3, cellW: 182, cellH: 327,
    dirRow: { down: 0, up: 1, right: 2, left: 2 },
    idleCol: 0, walkCols: [1, 2, 3], sideFaces: "right",
  },
  nonna: {
    src: "/tiny/pizzasheet/nonna_packed.png",
    cols: 3, rows: 2, cellW: 286, cellH: 404,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: null, // front-only (idle + toss)
  },
  slicebot: {
    src: "/tiny/pizzasheet/slicebot_packed.png",
    cols: 3, rows: 1, cellW: 299, cellH: 278,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: "left",
  },
  townsperson: {
    src: "/tiny/pizzasheet/townsperson_packed.png",
    cols: 3, rows: 1, cellW: 270, cellH: 533,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: "right",
  },
};

/** One character sprite: shows a single (row,col) cell of a packed sheet, sized
 *  by px width, centred on its x and grounded by its bottom edge. */
function Sprite({ k, row, col, flip, width }: { k: string; row: number; col: number; flip: boolean; width: number }) {
  const s = SHEETS[k];
  const h = (width * s.cellH) / s.cellW;
  return (
    <div
      aria-hidden
      style={{
        width,
        height: h,
        backgroundImage: `url(${s.src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${s.cols * width}px ${s.rows * h}px`,
        backgroundPosition: `${-col * width}px ${-row * h}px`,
        transform: `translateX(-50%) scaleX(${flip ? -1 : 1})`,
        transformOrigin: "bottom center",
      }}
    />
  );
}

type Kind = "patrol" | "cross" | "toss" | "roll";
type Agent = {
  id: string;
  sheet: string;
  kind: Kind;
  widthPct: number; // sprite width as % of stage width
  baseline: number; // feet on this floor (bottom %, of stage height)
  x: number; // centre x, % of stage width
  dir: Dir;
  state: "idle" | "walk";
  speed: number; // %/s
  min: number; // patrol / respawn bounds (%)
  max: number;
  frame: number; // index into walkCols (or toss cycle)
  frameT: number; // seconds until next frame
  timer: number; // idle / wait countdown
};

const FRAME_DT = 0.14; // seconds per walk frame
const TOSS_CYCLE = [0, 1, 2, 1]; // nonna: idle → toss up → hold → toss (col indices)

function makeAgents(): Agent[] {
  return [
    // Nonna tosses dough at the counter (stationary, front-facing)
    { id: "nonna", sheet: "nonna", kind: "toss", widthPct: 15, baseline: 40, x: 24, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.42, timer: 0 },
    // Chef-Kid patrols the kitchen floor (counter ↔ oven), turning at each end
    { id: "chefkid", sheet: "chefkid", kind: "patrol", widthPct: 13, baseline: 38, x: 34, dir: "right", state: "walk", speed: 7, min: 34, max: 58, frame: 0, frameT: FRAME_DT, timer: 0 },
    // Two townsfolk cross the pavement (opposite ways), looping
    { id: "town1", sheet: "townsperson", kind: "cross", widthPct: 11, baseline: 5, x: -10, dir: "right", state: "walk", speed: 6, min: -14, max: 114, frame: 0, frameT: FRAME_DT, timer: 0 },
    { id: "town2", sheet: "townsperson", kind: "cross", widthPct: 10, baseline: 6, x: 112, dir: "left", state: "walk", speed: 5, min: -14, max: 114, frame: 0, frameT: FRAME_DT, timer: 3 },
    // SliceBot rolls past on the street now and then (right → left cameo)
    { id: "slicebot", sheet: "slicebot", kind: "roll", widthPct: 13, baseline: 2, x: 120, dir: "left", state: "idle", speed: 9, min: -16, max: 118, frame: 0, frameT: FRAME_DT, timer: 4 },
  ];
}

function step(a: Agent, dt: number) {
  if (a.kind === "toss") {
    // stationary; cycle the toss frames forever
    a.state = "walk";
    a.frameT -= dt;
    if (a.frameT <= 0) {
      a.frameT = 0.42;
      a.frame = (a.frame + 1) % TOSS_CYCLE.length;
    }
    return;
  }

  // advance the walk frames while moving
  if (a.state === "walk") {
    a.frameT -= dt;
    if (a.frameT <= 0) {
      a.frameT = FRAME_DT;
      a.frame = (a.frame + 1) % SHEETS[a.sheet].walkCols.length;
    }
  }

  if (a.kind === "patrol") {
    if (a.state === "idle") {
      a.timer -= dt;
      if (a.timer <= 0) {
        a.state = "walk";
        a.dir = a.x <= a.min + 0.5 ? "right" : "left";
      }
      return;
    }
    a.x += (a.dir === "right" ? 1 : -1) * a.speed * dt;
    if (a.x >= a.max) { a.x = a.max; a.state = "idle"; a.timer = 1.4; a.dir = "left"; }
    else if (a.x <= a.min) { a.x = a.min; a.state = "idle"; a.timer = 1.4; a.dir = "right"; }
    return;
  }

  // cross / roll: walk across, then wait off-screen and come back
  if (a.state === "idle") {
    a.timer -= dt;
    if (a.timer <= 0) a.state = "walk";
    return;
  }
  a.x += (a.dir === "right" ? 1 : -1) * a.speed * dt;
  const off = a.dir === "right" ? a.x > a.max : a.x < a.min;
  if (off) {
    if (a.kind === "roll") {
      // long random gap between cameos, always re-enter from the right heading left
      a.x = a.max; a.dir = "left"; a.state = "idle"; a.timer = 9 + Math.random() * 10;
    } else {
      // townsfolk loop with a short gap; keep the same heading
      a.x = a.dir === "right" ? a.min : a.max;
      a.state = "idle"; a.timer = 1.5 + Math.random() * 4;
    }
  }
}

function frameOf(a: Agent): { row: number; col: number; flip: boolean } {
  const s = SHEETS[a.sheet];
  const row = s.dirRow[a.dir];
  let col: number;
  if (a.kind === "toss") col = TOSS_CYCLE[a.frame];
  else col = a.state === "walk" ? s.walkCols[a.frame % s.walkCols.length] : s.idleCol;
  const flip = s.sideFaces !== null && a.dir !== s.sideFaces && (a.dir === "left" || a.dir === "right");
  return { row, col, flip };
}

/** The animated character layer. Sits inside the pinned 3:4 stage rect. */
export function SceneAgents({ stageW, stageH, paused }: { stageW: number; stageH: number; paused: boolean }) {
  const agentsRef = useRef<Agent[]>(makeAgents());
  const [, setTick] = useState(0);

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last: number | null = null;
    const loop = (t: number) => {
      const dt = last == null ? 0 : Math.min(0.05, (t - last) / 1000);
      last = t;
      for (const a of agentsRef.current) step(a, dt);
      setTick((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  if (stageW === 0) return null;
  // depth-sort: higher baseline (further back) renders first; nearer feet on top
  const ordered = [...agentsRef.current].sort((p, q) => q.baseline - p.baseline);

  return (
    <>
      {ordered.map((a) => {
        const { row, col, flip } = frameOf(a);
        return (
          <div
            key={a.id}
            className="absolute"
            style={{ left: `${a.x}%`, bottom: `${a.baseline}%` }}
          >
            <Sprite k={a.sheet} row={row} col={col} flip={flip} width={(stageW * a.widthPct) / 100} />
          </div>
        );
      })}
    </>
  );
}
