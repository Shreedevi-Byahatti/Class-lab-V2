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
import { playSettleJingle, playServedSfx } from "@/lib/sfx";

/** The filling window: up to this many seated guests along the storefront —
 *  kept small + well-spaced so the storefront never looks crammed. */
const MAX_SEATS = 5;
/** Evenly-spaced seat-slot x (% of building width) along the storefront window. */
const seatX = (i: number) => 18 + (i % MAX_SEATS) * (64 / (MAX_SEATS - 1));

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
  // ── Phase-B cast ──
  // customer at the counter (FRONT): col 0 wait · col 1 lean-in · col 2 cheer
  customer: {
    src: "/tiny/pizzasheet/customer_packed.png",
    cols: 3, rows: 1, cellW: 373, cellH: 674,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: null,
  },
  // seated diner eating a slice (FRONT, 2 rows): row 0 = slice-up · bite · content
  diner: {
    src: "/tiny/pizzasheet/diner_packed.png",
    cols: 3, rows: 2, cellW: 262, cellH: 411,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [0, 1], sideFaces: null,
  },
  // pizza delivery guy (SIDE, right): idle + walk cycle
  delivery: {
    src: "/tiny/pizzasheet/delivery_packed.png",
    cols: 3, rows: 2, cellW: 251, cellH: 388,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: "right",
  },
  // two more townsfolk designs for VARIETY (not more bodies) — side walkers
  townB: {
    src: "/tiny/pizzasheet/townB_packed.png",
    cols: 3, rows: 2, cellW: 224, cellH: 400,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [1, 2], sideFaces: "right",
  },
  townC: {
    src: "/tiny/pizzasheet/townC_packed.png",
    cols: 3, rows: 1, cellW: 253, cellH: 487,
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

/** How Nonna responds to the child's puzzle: idle (tosses dough), watch (stops
 *  to nod along while they solve), cheer (celebrates a win). */
export type RailReaction = "idle" | "watch" | "cheer";
/** Which cast is staged this step — a scripted scene, not random movers. */
export type RailCast = "quiet" | "order" | "rush" | "showdown" | "party";

type Kind = "patrol" | "cross" | "toss" | "roll" | "wait" | "lurk" | "deliver";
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
  phase?: "in" | "wait" | "out"; // delivery guy: walk in → collect → walk off
};

const FRAME_DT = 0.14;
const TOSS_CYCLE = [0, 1, 2, 1];

const nonnaAgent = (): Agent => ({ id: "nonna", sheet: "nonna", kind: "toss", floor: "kitchen", heightPct: 15, x: 34, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.42, timer: 0 });
const chefkidAgent = (): Agent => ({ id: "chefkid", sheet: "chefkid", kind: "patrol", floor: "kitchen", heightPct: 13, x: 50, dir: "right", state: "walk", speed: 7, min: 48, max: 64, frame: 0, frameT: FRAME_DT, timer: 0 });
const waiter = (id: string, x: number, h: number): Agent => ({ id, sheet: "townsperson", kind: "wait", floor: "storefront", heightPct: h, x, dir: "up", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.4, timer: 0 });
/** The customer AT THE COUNTER placing the order — front-facing, and REACTS to
 *  the child's solving (col 0 wait · 1 lean-in · 2 cheer, driven by `reaction`). */
const counterCustomer = (): Agent => ({ id: "customer", sheet: "customer", kind: "wait", floor: "storefront", heightPct: 16, x: 42, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.4, timer: 0 });
const crosser = (id: string, x: number, dir: Dir, speed: number, h: number, t: number, sheet = "townsperson"): Agent => ({ id, sheet, kind: "cross", floor: "pavement", heightPct: h, x, dir, state: "walk", speed, min: -15, max: 115, frame: 0, frameT: FRAME_DT, timer: t });
const botAgent = (prominent: boolean): Agent => ({ id: "slicebot", sheet: "slicebot", kind: prominent ? "lurk" : "roll", floor: "street", heightPct: prominent ? 12 : 9, x: prominent ? 66 : 120, dir: "left", state: "idle", speed: 9, min: -16, max: 118, frame: 0, frameT: FRAME_DT, timer: prominent ? 0 : 4 });
/** The pizza delivery guy: walks in from the left, pauses at the shop to collect
 *  a pizza, then heads off to the right — then respawns after a long beat. */
const deliveryAgent = (): Agent => ({ id: "delivery", sheet: "delivery", kind: "deliver", floor: "pavement", heightPct: 15, x: -14, dir: "right", state: "walk", speed: 8, min: -18, max: 40, frame: 0, frameT: FRAME_DT, timer: 6, phase: "in" });

/** Stage the cast for THIS step — Nonna + Chef-Kid always in the kitchen, plus a
 *  scripted crowd: customers waiting at the counter for an order, a busy rush,
 *  a party, or SliceBot lurking front-and-centre for the showdown. */
function makeAgents(cast: RailCast): Agent[] {
  const list: Agent[] = [nonnaAgent(), chefkidAgent()];
  // Keep the STREET uncrowded — at most ~2 walkers at once, spread out and
  // staggered (different sprites for VARIETY, not more bodies). The window seats
  // fill separately (that's the score).
  switch (cast) {
    case "order":
      list.push(counterCustomer(), waiter("c2", 62, 13), crosser("t1", -12, "right", 6, 14, 3, "townB"));
      break;
    case "rush":
      list.push(waiter("c1", 42, 14), waiter("c2", 58, 15), crosser("t1", -10, "right", 6.5, 15, 0, "townC"), deliveryAgent());
      break;
    case "party":
      list.push(waiter("c1", 42, 14), waiter("c2", 58, 14), crosser("t1", 110, "left", 5, 14, 2, "townB"));
      break;
    case "showdown":
      list.push(botAgent(true), crosser("t1", -10, "right", 6, 14, 0, "townC"));
      break;
    case "quiet":
    default:
      // the complete pizzeria at rest: two townsfolk (different people) crossing
      // opposite ways, well-staggered, plus the delivery guy on his rounds.
      list.push(
        crosser("t1", -10, "right", 6, 15, 0, "townB"),
        crosser("t2", 112, "left", 4.5, 14, 6, "townC"),
        deliveryAgent(),
      );
      break;
  }
  return list;
}

function step(a: Agent, dt: number) {
  if (a.kind === "wait" || a.kind === "lurk") return; // standing still (customers / SliceBot lurking)

  if (a.kind === "deliver") {
    if (a.state === "walk") {
      a.frameT -= dt;
      if (a.frameT <= 0) { a.frameT = FRAME_DT; a.frame = (a.frame + 1) % SHEETS[a.sheet].walkCols.length; }
      a.x += (a.dir === "right" ? 1 : -1) * a.speed * dt;
      if (a.phase === "in" && a.x >= a.max) { a.x = a.max; a.state = "idle"; a.phase = "wait"; a.timer = 3.5; } // collect the pizza
      else if (a.phase === "out" && a.x > 118) { a.state = "idle"; a.phase = "in"; a.x = -14; a.timer = 14; } // gone → respawn after a beat
    } else {
      a.timer -= dt;
      if (a.timer <= 0) { a.state = "walk"; a.dir = "right"; a.phase = a.phase === "wait" ? "out" : "in"; }
    }
    return;
  }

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
export function SceneAgents({ rectH, paused, debug = false, reaction = "idle", cast = "quiet", seats = 0 }: { rectH: number; paused: boolean; debug?: boolean; reaction?: RailReaction; cast?: RailCast; seats?: number }) {
  const agentsRef = useRef<Agent[]>(makeAgents(cast));
  const [, setTick] = useState(0);

  // The filling window: a served guest arrives on each new fair order. The
  // arriving seat plays the Cross-Over for its full duration (a state that holds
  // ~2.6s, NOT a per-frame flag — the rAF tick would otherwise cut it after one
  // frame). Guests already seated eat happily.
  const prevSeats = useRef(seats);
  const [arriving, setArriving] = useState(-1);
  useEffect(() => {
    if (seats > prevSeats.current) {
      playServedSfx(); // warm doorbell as a guest crosses in
      setArriving(seats - 1);
      prevSeats.current = seats;
      const t = setTimeout(() => setArriving(-1), 2600);
      return () => clearTimeout(t);
    }
    prevSeats.current = seats;
  }, [seats]);

  // restage the cast whenever the step's scene changes
  useEffect(() => {
    agentsRef.current = makeAgents(cast);
    setTick((n) => n + 1);
  }, [cast]);

  // One-shot cheer: Nonna celebrates ONCE on the win edge (idle/watch → cheer),
  // then settles to a warm happy-idle instead of clapping forever. Re-entering an
  // already-won step (mounts straight into "cheer") skips the burst → goes warm.
  const [cheerPhase, setCheerPhase] = useState<"none" | "burst" | "settled">("none");
  const prevReaction = useRef<RailReaction>(reaction);
  useEffect(() => {
    const was = prevReaction.current;
    prevReaction.current = reaction;
    if (reaction !== "cheer") { setCheerPhase("none"); return; }
    if (was === "cheer") { setCheerPhase("settled"); return; } // already won on mount
    setCheerPhase("burst");
    playSettleJingle(); // warm resolve on the win edge (fires once)
    const t = setTimeout(() => setCheerPhase("settled"), 1700);
    return () => clearTimeout(t);
  }, [reaction]);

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

  const seated = Math.min(Math.max(0, seats), MAX_SEATS);

  return (
    <>
      {/* ── THE FILLING WINDOW: a warm lamp + a seated guest per fair order.
          The newest guest walks in from the cold (Cross-Over); the rest are
          already seated. Rendered before the moving cast so pavement walkers
          pass in front. ── */}
      {Array.from({ length: seated }).map((_, i) => {
        const sx = seatX(i);
        const isArriving = i === arriving;
        const lampD = rectH * 0.12;
        return (
          <div key={`seat-${i}`}>
            {/* warm lamp glow behind the seat */}
            <div
              aria-hidden
              className="absolute"
              style={{
                left: `${sx}%`,
                bottom: `${bottomPct("storefront")}%`,
                width: lampD,
                height: lampD,
                marginLeft: -lampD / 2,
                transform: "translateY(38%)",
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(255,201,120,0.62), transparent 68%)",
                filter: "blur(5px)",
                opacity: isArriving ? 0 : 0.8,
                animation: isArriving ? "pz-lampin 2.6s ease-out 0.9s both" : undefined,
              }}
            />
            {/* the seated guest — Cross-Over on arrival, then a gentle EATING bob
                (staggered so the diners aren't in lockstep) so nobody's a still */}
            <div
              className="absolute"
              style={{
                left: `${sx}%`,
                bottom: `${bottomPct("storefront")}%`,
                animation: isArriving ? "pz-crossover 2.4s cubic-bezier(.33,0,.2,1) both" : `pz-eat ${2.6 + (i % 4) * 0.35}s ease-in-out ${(i % 5) * 0.3}s infinite`,
                transformOrigin: "bottom center",
              }}
            >
              <Sprite k="diner" row={0} col={i % 3} flip={i % 2 === 0} height={(rectH * 11.5) / 100} />
            </div>
          </div>
        );
      })}

      {ordered.map((a) => {
        const f = frameOf(a);
        const isNonna = a.id === "nonna";
        const isCustomer = a.id === "customer";
        // Nonna stops tossing to WATCH/CHEER; the counter customer swaps POSE to
        // wait (0) → lean-in (1) → cheer (2) as the child works + wins the order.
        let col = f.col;
        if (isNonna && reaction !== "idle") col = SHEETS.nonna.idleCol;
        else if (isCustomer) col = reaction === "cheer" ? 2 : reaction === "watch" ? 1 : 0;
        let anim: string | undefined;
        if (isNonna) {
          // burst = a finite 3-bounce celebration; then a gentle warm sway forever
          if (reaction === "cheer") anim = cheerPhase === "burst" ? "pz-cheer 0.5s ease-in-out 3 both" : "pz-happy 3.2s ease-in-out infinite";
          else if (reaction === "watch") anim = "pz-nod 2.4s ease-in-out infinite";
        } else if (isCustomer) {
          if (reaction === "cheer") anim = cheerPhase === "burst" ? "pz-cheer 0.5s ease-in-out 3 both" : "pz-happy 3.2s ease-in-out infinite";
          else if (reaction === "watch") anim = "pz-nod 2.6s ease-in-out infinite";
        }
        // SliceBot's gentle decline: as Nonna's window fills, the rival dims,
        // greys out and droops a little — a calm power-down, never a lonely loser.
        const botDim = a.id === "slicebot" ? Math.min(seated / MAX_SEATS, 1) : 0;
        return (
          <div
            key={a.id}
            className="absolute"
            style={{
              left: `${a.x}%`,
              bottom: `${bottomPct(a.floor)}%`,
              animation: anim,
              transformOrigin: "bottom center",
              opacity: botDim > 0 ? 1 - botDim * 0.6 : 1,
              filter: botDim > 0 ? `grayscale(${(botDim * 0.75).toFixed(2)}) brightness(${(1 - botDim * 0.28).toFixed(2)})` : undefined,
              transition: botDim > 0 ? "opacity 1.2s ease, filter 1.2s ease" : undefined,
            }}
          >
            <Sprite k={a.sheet} row={f.row} col={col} flip={f.flip} height={(rectH * a.heightPct) / 100} />
            {isNonna && reaction === "cheer" && cheerPhase === "burst" && (
              <div aria-hidden style={{ position: "absolute", left: "50%", bottom: "100%", transform: "translateX(-50%)", fontSize: Math.max(12, rectH * 0.05), animation: "pz-praise 0.75s ease-out 2 both" }}>👏</div>
            )}
          </div>
        );
      })}
      <style>{`
        @keyframes pz-nod { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-2px) rotate(-1.5deg); } }
        @keyframes pz-cheer { 0%,100% { transform: translateY(0) rotate(0deg); } 30% { transform: translateY(-9px) rotate(3deg); } 65% { transform: translateY(-3px) rotate(-3deg); } }
        @keyframes pz-happy { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-1.5px) rotate(1deg); } }
        @keyframes pz-praise { 0% { transform: translateX(-50%) translateY(6px) scale(0.6); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateX(-50%) translateY(-11px) scale(1.15); opacity: 0; } }
        @keyframes pz-crossover { 0% { transform: translateX(340%); opacity: 0; } 18% { opacity: 1; } 100% { transform: translateX(0); opacity: 1; } }
        @keyframes pz-lampin { 0% { opacity: 0; } 100% { opacity: 0.8; } }
        @keyframes pz-eat { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-1.5px) rotate(-1.5deg); } }
      `}</style>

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

/** The ORDER-COUNTER cast — rendered INSIDE the pinned counter-image rect, so `%`
 *  positions are image fractions. Nonna serves behind the counter, Chef-Kid works
 *  by the oven, and the customer stands at the counter and REACTS to the child's
 *  solving (wait → lean-in → cheer). Positions are first-pass; calibrate from a
 *  screenshot with the counter backdrop. */
export function CounterCast({ rectH, reaction = "idle" }: { rectH: number; reaction?: RailReaction }) {
  if (rectH === 0) return null;
  const cc = reaction === "cheer" ? 2 : reaction === "watch" ? 1 : 0;
  const custAnim = reaction === "cheer" ? "pz-chappy 3s ease-in-out infinite" : reaction === "watch" ? "pz-cnod 2.6s ease-in-out infinite" : undefined;
  return (
    <>
      {/* Nonna serving behind the counter */}
      <div className="absolute" style={{ left: "56%", bottom: "40%" }}>
        <Sprite k="nonna" row={0} col={1} flip={false} height={(rectH * 22) / 100} />
      </div>
      {/* Chef-Kid working by the oven */}
      <div className="absolute" style={{ left: "82%", bottom: "37%" }}>
        <Sprite k="chefkid" row={0} col={0} flip={false} height={(rectH * 18) / 100} />
      </div>
      {/* the customer at the counter — front, reacting to the child */}
      <div className="absolute" style={{ left: "30%", bottom: "9%", animation: custAnim, transformOrigin: "bottom center" }}>
        <Sprite k="customer" row={0} col={cc} flip={false} height={(rectH * 30) / 100} />
      </div>
      <style>{`
        @keyframes pz-cnod { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-2px) rotate(-1.5deg); } }
        @keyframes pz-chappy { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-1.5px) rotate(1deg); } }
      `}</style>
    </>
  );
}
