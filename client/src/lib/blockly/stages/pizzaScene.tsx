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
    cols: 3, rows: 2, cellW: 281, cellH: 371,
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

/** Two backdrops = two floor calibrations (fraction from the TOP, 0..1). The
 *  OUTSIDE/complete view is the exterior building.png; the INSIDE/order view is
 *  the interior building-cutaway.png. Calibrated from `debug` screenshots. */
const FLOORS_EXT = {
  kitchen: 0.635, // Nonna + Chef in the kitchen (exterior shot)
  storefront: 0.9, // ground level in front of the shop
  pavement: 0.95, // townsfolk walking in front
  street: 0.965, // SliceBot / vehicles, lowest
} as const;
const FLOORS_INT = {
  // building-cutaway.png is EDITED FROM building.png (kitchen preserved), so its
  // floor lines match the exterior — the kitchen sits at the same height.
  kitchen: 0.635, // Nonna + Chef on the kitchen floor
  storefront: 0.92, // the customer on the terracotta in front of the counter
  pavement: 0.95,
  street: 0.965,
} as const;
type FloorKey = keyof typeof FLOORS_EXT;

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
  tossT?: number; // Nonna's dough-toss phase clock (seconds into the cycle)
};

const FRAME_DT = 0.14;

// ── Nonna's living dough toss (the Fable split: a few body poses + a code-driven
//    airborne dough overlay). Her sheet is a 2×3 grid, cells 0..5 (row-major):
//    0 idle · 1 knead · 2 hold/windup · 3 release(arms up) · 4 catch · 5 cheer. ──
const TOSS_PERIOD = 3.0; // one knead → toss → catch cycle (s)
const WATCH_RATE = 0.78; // a touch calmer/attentive while the child is solving
const N_IDLE = 0, N_KNEAD = 1, N_HOLD = 2, N_RELEASE = 3, N_CATCH = 4, N_CHEER = 5;
/** phase p (0..1) → Nonna's body-pose cell. */
function nonnaPose(p: number): number {
  if (p < 0.26) return N_KNEAD;   // press the dough
  if (p < 0.42) return N_HOLD;    // gather it low, look up, about to throw
  if (p < 0.8) return N_RELEASE;  // arms up, empty hands — the dough is airborne
  return N_CATCH;                 // hands out, the dough drops back in
}
/** the airborne dough for the same phase p — transform values only (Fable-style:
 *  foreshortened flat in hands, face-on + spinning at the apex). */
function doughToss(p: number): { tyN: number; rot: number; sy: number; sc: number } {
  const A0 = 0.42, A1 = 0.86; // airborne window (release → catch)
  if (p >= A0 && p <= A1) {
    const u = (p - A0) / (A1 - A0);
    const s = Math.sin(Math.PI * u); // 0 → 1 → 0 arc
    return { tyN: -s, rot: 540 * u, sy: 0.55 + 0.45 * s, sc: 0.82 + 0.24 * s };
  }
  if (p < 0.26) { // knead: squash the ball
    const k = Math.sin(Math.PI * (p / 0.26));
    return { tyN: 0, rot: 0, sy: 0.42 - 0.06 * k, sc: 0.8 };
  }
  return { tyN: 0, rot: 0, sy: 0.5, sc: 0.82 }; // windup / just-caught: flat in hands
}

const nonnaAgent = (): Agent => ({ id: "nonna", sheet: "nonna", kind: "toss", floor: "kitchen", heightPct: 15, x: 34, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.42, timer: 0, tossT: Math.random() * TOSS_PERIOD });
const chefkidAgent = (): Agent => ({ id: "chefkid", sheet: "chefkid", kind: "patrol", floor: "kitchen", heightPct: 13, x: 50, dir: "right", state: "walk", speed: 7, min: 48, max: 64, frame: 0, frameT: FRAME_DT, timer: 0 });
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
  // ORDER-type steps ZOOM into the kitchen + counter (RAIL_FOCI.order), so the
  // street (SliceBot / walkers) would only show as cropped ankles — we stage a
  // CLEAN interior: Nonna working upstairs + the customer waiting at the counter
  // (a little extra bustle on the busiest orders). 'quiet' (story steps, NOT
  // zoomed) keeps the full street life so the whole building reads alive.
  switch (cast) {
    case "order":
    case "rush":
    case "party":
      list.push(counterCustomer());
      break;
    case "showdown":
      // the rival IS the story here ("which slice is bigger?") — SliceBot lurks
      // front-and-centre at the counter so the child faces him while comparing.
      list.push(counterCustomer(), botAgent(true));
      break;
    case "quiet":
    default:
      // the complete pizzeria at rest: a townsperson strolling, SliceBot rolling
      // past on his rounds (he dims as Nonna's window fills), and the delivery guy.
      list.push(
        crosser("t1", -10, "right", 6, 15, 0, "townB"),
        botAgent(false),
        deliveryAgent(),
      );
      break;
  }
  return list;
}

function step(a: Agent, dt: number, reaction: RailReaction = "idle") {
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
    // Nonna's dough-toss phase clock. She keeps working through 'watch' (a touch
    // calmer) and FREEZES on 'cheer' so the render shows her celebrate pose.
    if (reaction === "cheer") return;
    const rate = reaction === "watch" ? WATCH_RATE : 1;
    a.tossT = ((a.tossT ?? 0) + dt * rate) % TOSS_PERIOD;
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
  // Nonna (kind 'toss') picks her own row+col from the pose cell in the render.
  const col = a.state === "walk" ? s.walkCols[a.frame % s.walkCols.length] : s.idleCol;
  const flip = s.sideFaces !== null && a.dir !== s.sideFaces && (a.dir === "left" || a.dir === "right");
  return { row, col, flip };
}

/** The animated character layer. Rendered INSIDE the pinned image rect, so `%`
 *  positions are building-image fractions; feet sit on FLOORS. `rectW` is the
 *  displayed image width in px (drives sprite size so it scales with the scene). */
export function SceneAgents({ rectH, paused, debug = false, reaction = "idle", cast = "quiet", seats = 0, inside = false }: { rectH: number; paused: boolean; debug?: boolean; reaction?: RailReaction; cast?: RailCast; seats?: number; inside?: boolean }) {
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

  // live reaction for the rAF loop (so Nonna's toss slows on 'watch' / freezes on
  // 'cheer' without restarting the loop).
  const reactionRef = useRef(reaction);
  reactionRef.current = reaction;
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last: number | null = null;
    const loop = (t: number) => {
      const dt = last == null ? 0 : Math.min(0.05, (t - last) / 1000);
      last = t;
      for (const a of agentsRef.current) step(a, dt, reactionRef.current);
      setTick((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  if (rectH === 0) return null;
  // pick the floor calibration for the current backdrop (outside vs inside cutaway)
  const FL = inside ? FLOORS_INT : FLOORS_EXT;
  const bottomPct = (f: FloorKey) => (1 - FL[f]) * 100;
  // depth: characters on higher floors (smaller floorTop) render first (further back)
  const ordered = [...agentsRef.current].sort((p, q) => FL[p.floor] - FL[q.floor]);

  // The window fills with served guests on STORY steps (wide view). On an active
  // order the rail zooms to the counter, where seated diners would overlap the
  // waiting customer and read as clones — so we show them only on the wide 'quiet'
  // cast and keep the order view a clean kitchen + one customer.
  const seated = cast === "quiet" ? Math.min(Math.max(0, seats), MAX_SEATS) : 0;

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
        // Nonna keeps WORKING (tossing dough) while the child solves — she only
        // stops to celebrate on the win. The counter customer swaps POSE to
        // wait (0) → lean-in (1) → cheer (2) as the child works + wins the order.
        let row = f.row, col = f.col;
        if (isNonna) {
          // pick her body-pose cell from the toss clock (2×3 sheet → row/col);
          // on the win she holds the dedicated cheer pose.
          const cell = reaction === "cheer" ? N_CHEER : nonnaPose((a.tossT ?? 0) / TOSS_PERIOD);
          row = cell < 3 ? 0 : 1;
          col = cell % 3;
        } else if (isCustomer) col = reaction === "cheer" ? 2 : reaction === "watch" ? 1 : 0;
        let anim: string | undefined;
        if (isNonna) {
          // idle/watch: her dough-toss loop IS her motion (poses + the airborne
          // dough overlay below). On the win: a finite 3-bounce burst, then a warm sway.
          if (reaction === "cheer") anim = cheerPhase === "burst" ? "pz-cheer 0.5s ease-in-out 3 both" : "pz-happy 3.2s ease-in-out infinite";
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
              opacity: botDim > 0 ? 1 - botDim * 0.3 : 1,
              filter: botDim > 0 ? `grayscale(${(botDim * 0.35).toFixed(2)}) brightness(${(1 - botDim * 0.12).toFixed(2)})` : undefined,
              transition: botDim > 0 ? "opacity 1.2s ease, filter 1.2s ease" : undefined,
            }}
          >
            <Sprite k={a.sheet} row={row} col={col} flip={f.flip} height={(rectH * a.heightPct) / 100} />
            {/* Nonna's airborne dough — a code-driven overlay (Fable's trick): it
                squashes in the knead, then rises spinning face-on and lands flat in
                her hands. Hidden on the win (she's caught it and celebrates). */}
            {isNonna && reaction !== "cheer" && (() => {
              const spriteH = (rectH * a.heightPct) / 100;
              const doughW = spriteH * 0.34;
              const d = doughToss((a.tossT ?? 0) / TOSS_PERIOD);
              return (
                <div aria-hidden style={{
                  position: "absolute", left: "50%", bottom: spriteH * 0.42,
                  width: doughW, height: doughW, marginLeft: -doughW / 2, borderRadius: "50%",
                  background: "radial-gradient(circle at 42% 36%, #fbe7bd, #f3d199 58%, #e6b46e 100%)",
                  boxShadow: "inset 0 -2px 3px rgba(170,120,55,.35)",
                  transform: `translateY(${(d.tyN * spriteH * 0.52).toFixed(1)}px) rotate(${d.rot.toFixed(0)}deg) scale(${d.sc.toFixed(3)}) scaleY(${d.sy.toFixed(3)})`,
                  transformOrigin: "center center", pointerEvents: "none", willChange: "transform",
                }} />
              );
            })()}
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
        (Object.keys(FL) as FloorKey[]).map((f) => (
          <div key={`guide-${f}`} className="absolute" style={{ left: 0, right: 0, bottom: `${bottomPct(f)}%`, pointerEvents: "none" }}>
            <div style={{ height: 2, background: "rgba(255,0,80,0.85)" }} />
            <div style={{ position: "absolute", left: 4, bottom: 2, fontSize: 11, fontWeight: 800, color: "#ff0050", textShadow: "0 0 3px #fff" }}>
              {f} {FL[f].toFixed(3)}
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

