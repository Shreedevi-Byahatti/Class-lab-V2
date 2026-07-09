/* ── pizzaScene — the living idle-game layer for the pizzeria stage ───────────
 *  A tiny scene engine: each character is an AGENT with a behaviour that runs on
 *  a requestAnimationFrame loop. Everything is anchored to the building IMAGE's
 *  coordinate space (fractions of building.png) — feet sit on a painted FLOOR
 *  line and size scales with the scene, so no character can ever float, at any
 *  container size. SceneAgents renders INSIDE the pinned image rect, so its
 *  `%` positions are image fractions. `paused` freezes the whole loop.
 *
 *  Sprite sheets are the recast STORY cast (Nonna / Chef-Kid / SliceBot /
 *  townsfolk), generated one-image-per-character for consistency, keyed to
 *  transparent + packed FEET-FLUSH into a uniform grid (scratchpad/slice_sheet.py).
 */
import { useEffect, useRef, useState } from "react";

type Dir = "down" | "up" | "left" | "right";

type Sheet = {
  src: string;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  dirRow: Record<Dir, number>;
  idleCol: number;
  walkCols: number[];
  sideFaces: "left" | "right" | null;
};

// Geometry from slice_sheet.py's packed.json (feet-flush pack).
const SHEETS: Record<string, Sheet> = {
  chefkid: {
    src: "/tiny/pizzasheet/chefkid_packed.png",
    cols: 5, rows: 3, cellW: 166, cellH: 311,
    dirRow: { down: 0, up: 1, right: 2, left: 2 },
    idleCol: 0, walkCols: [1, 2, 3], sideFaces: "right",
  },
  nonna: {
    src: "/tiny/pizzasheet/nonna_packed.png",
    cols: 3, rows: 2, cellW: 270, cellH: 388,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: null,
  },
  slicebot: {
    src: "/tiny/pizzasheet/slicebot_packed.png",
    cols: 3, rows: 1, cellW: 283, cellH: 262,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: "left",
  },
  townsperson: {
    src: "/tiny/pizzasheet/townsperson_packed.png",
    cols: 3, rows: 1, cellW: 254, cellH: 517,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: "right",
  },
};

/** Painted floor lines of building.png, as fraction from the TOP (0..1).
 *  Calibrated from the image (refine from a screenshot with `debug` on). */
const FLOORS = {
  kitchen: 0.635, // Nonna + Chef-Kid stand here
  storefront: 0.9, // the diner, at ground level inside the shop
  pavement: 0.95, // townsfolk walking in front
  street: 0.965, // SliceBot / vehicles, lowest
} as const;
type FloorKey = keyof typeof FLOORS;

/** feet Y for a floor, as a `bottom` % of the image rect */
const bottomPct = (f: FloorKey) => (1 - FLOORS[f]) * 100;

function Sprite({ k, row, col, flip, height }: { k: string; row: number; col: number; flip: boolean; height: number }) {
  const s = SHEETS[k];
  const width = (height * s.cellW) / s.cellH;
  const h = height;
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
  floor: FloorKey;
  heightPct: number; // sprite height as % of the image HEIGHT (scales to the scene)
  x: number; // centre x, % of image width
  dir: Dir;
  state: "idle" | "walk";
  speed: number; // %/s
  min: number;
  max: number;
  frame: number;
  frameT: number;
  timer: number;
};

const FRAME_DT = 0.14;
const TOSS_CYCLE = [0, 1, 2, 1];

function makeAgents(): Agent[] {
  return [
    { id: "nonna", sheet: "nonna", kind: "toss", floor: "kitchen", heightPct: 15, x: 34, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.42, timer: 0 },
    { id: "chefkid", sheet: "chefkid", kind: "patrol", floor: "kitchen", heightPct: 13, x: 50, dir: "right", state: "walk", speed: 7, min: 48, max: 64, frame: 0, frameT: FRAME_DT, timer: 0 },
    { id: "town1", sheet: "townsperson", kind: "cross", floor: "pavement", heightPct: 15, x: -10, dir: "right", state: "walk", speed: 6, min: -15, max: 115, frame: 0, frameT: FRAME_DT, timer: 0 },
    { id: "town2", sheet: "townsperson", kind: "cross", floor: "pavement", heightPct: 14, x: 112, dir: "left", state: "walk", speed: 5, min: -15, max: 115, frame: 0, frameT: FRAME_DT, timer: 3 },
    { id: "slicebot", sheet: "slicebot", kind: "roll", floor: "street", heightPct: 9, x: 120, dir: "left", state: "idle", speed: 9, min: -16, max: 118, frame: 0, frameT: FRAME_DT, timer: 4 },
  ];
}

function step(a: Agent, dt: number) {
  if (a.kind === "toss") {
    a.state = "walk";
    a.frameT -= dt;
    if (a.frameT <= 0) {
      a.frameT = 0.42;
      a.frame = (a.frame + 1) % TOSS_CYCLE.length;
    }
    return;
  }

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

  // cross / roll
  if (a.state === "idle") {
    a.timer -= dt;
    if (a.timer <= 0) a.state = "walk";
    return;
  }
  a.x += (a.dir === "right" ? 1 : -1) * a.speed * dt;
  const off = a.dir === "right" ? a.x > a.max : a.x < a.min;
  if (off) {
    if (a.kind === "roll") {
      a.x = a.max; a.dir = "left"; a.state = "idle"; a.timer = 9 + Math.random() * 10;
    } else {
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

/** The animated character layer. Rendered INSIDE the pinned image rect, so `%`
 *  positions are building-image fractions; feet sit on FLOORS. `rectW` is the
 *  displayed image width in px (drives sprite size so it scales with the scene). */
export function SceneAgents({ rectH, paused, debug = false }: { rectH: number; paused: boolean; debug?: boolean }) {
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

  if (rectH === 0) return null;
  // depth: characters on higher floors (smaller floorTop) render first (further back)
  const ordered = [...agentsRef.current].sort((p, q) => FLOORS[p.floor] - FLOORS[q.floor]);

  return (
    <>
      {ordered.map((a) => {
        const { row, col, flip } = frameOf(a);
        return (
          <div key={a.id} className="absolute" style={{ left: `${a.x}%`, bottom: `${bottomPct(a.floor)}%` }}>
            <Sprite k={a.sheet} row={row} col={col} flip={flip} height={(rectH * a.heightPct) / 100} />
          </div>
        );
      })}

      {debug &&
        (Object.keys(FLOORS) as FloorKey[]).map((f) => (
          <div key={`guide-${f}`} className="absolute" style={{ left: 0, right: 0, bottom: `${bottomPct(f)}%`, pointerEvents: "none" }}>
            <div style={{ height: 2, background: "rgba(255,0,80,0.85)" }} />
            <div style={{ position: "absolute", left: 4, bottom: 2, fontSize: 11, fontWeight: 800, color: "#ff0050", textShadow: "0 0 3px #fff" }}>
              {f} {FLOORS[f].toFixed(3)}
            </div>
          </div>
        ))}
      {debug &&
        agentsRef.current.map((a) => (
          <div
            key={`dot-${a.id}`}
            className="absolute"
            style={{ left: `${a.x}%`, bottom: `${bottomPct(a.floor)}%`, width: 8, height: 8, marginLeft: -4, marginBottom: -4, borderRadius: 999, background: "#00e0ff", boxShadow: "0 0 0 2px #003", pointerEvents: "none" }}
          />
        ))}
    </>
  );
}
