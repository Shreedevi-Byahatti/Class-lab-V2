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
    // row 2 is the SIDE row and the native art faces LEFT — so sideFaces:"left"
    // (dir "left" = unflipped, dir "right" = mirrored). The chef must always read
    // as a clean profile when ferrying a pizza, never front-on to the screen.
    dirRow: { down: 0, up: 1, right: 2, left: 2 },
    idleCol: 0, walkCols: [1, 2, 3], sideFaces: "left",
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
  // ── STORY customers (group sprites, 2×2) — each waits at the counter and MATCHES
  //    the story-slide identity. Each CELL holds the whole party; CUST_POSE picks
  //    the waiting cell vs the cheering cell. Keyed feet-flush (green-screen). ──
  "cust-twins": {
    src: "/tiny/pizzasheet/cust-twins_packed.png",
    cols: 2, rows: 2, cellW: 489, cellH: 411,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [0], sideFaces: null,
  },
  "cust-family": {
    src: "/tiny/pizzasheet/cust-family_packed.png",
    cols: 2, rows: 2, cellW: 488, cellH: 451,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [0], sideFaces: null,
  },
  "cust-picky": {
    src: "/tiny/pizzasheet/cust-picky_packed.png",
    cols: 2, rows: 2, cellW: 490, cellH: 419,
    dirRow: { down: 0, up: 0, left: 0, right: 0 },
    idleCol: 0, walkCols: [0], sideFaces: null,
  },
};

/** Per-customer POSE cells: [row,col] for the waiting look vs the cheering look.
 *  Group sheets are 2×2 (wait = top-left, cheer = bottom-right); the generic 1×3
 *  customer uses col 0 (wait) / col 2 (cheer). Height is tuned per sheet so a
 *  group (twins/family) reads without dwarfing a single figure. */
const CUST_POSE: Record<string, { wait: [number, number]; happy: [number, number]; h: number }> = {
  customer: { wait: [0, 0], happy: [0, 2], h: 16 },
  "cust-twins": { wait: [0, 0], happy: [1, 1], h: 17 },
  "cust-family": { wait: [0, 0], happy: [1, 1], h: 19 },
  "cust-picky": { wait: [0, 0], happy: [1, 1], h: 18 },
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

type Kind = "patrol" | "cross" | "toss" | "roll" | "wait" | "lurk" | "deliver" | "prep" | "bake";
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
  phase?: string; // delivery: in|wait|out · chef bake: idle|toOven|bake|toCounter
};

const FRAME_DT = 0.14;

// ── The living kitchen (Fable-style, producer → consumer). Nonna PLACES raw
//    pizzas on the counter (they can stack); the Chef ferries each to the oven,
//    bakes it (fire), and returns the baked pizza to the counter where it's served
//    after a beat. The characters stay put / walk on the floor — the PIZZAS are the
//    moving part (the Fable lesson). Nonna does NOT throw. ──
const NONNA_X = 30; // Nonna's prep spot
const COUNTER_X = 45; // where pizzas rest on the counter (chef idles here)
const OVEN_X = 64; // the brick oven
const CHEF_SPEED = 15; // %/s
const MAX_RAW = 3; // raw pizzas can stack this high on the counter
const NONNA_EVERY = 3.4; // s between Nonna's placements
const BAKE_TIME = 3.4; // s in the oven
const BAKED_LIFE = 1.2; // s a baked pizza sits on the counter before it's served
const N_IDLE = 0, N_HOLD = 2, N_CHEER = 5; // Nonna body poses (stable — no throw)

type Kitchen = { raw: number; place: number; nonnaT: number; baked: number[]; carry: "none" | "raw" | "baked" };
const newKitchen = (): Kitchen => ({ raw: 0, place: 0, nonnaT: 1.2, baked: [], carry: "none" });

/** One tick of the kitchen choreography (from the rAF loop). Mutates the kitchen +
 *  the chef agent; Nonna's pose is read from `kit.place` in the render. */
function tickKitchen(kit: Kitchen, chef: Agent | undefined, dt: number, paused: boolean) {
  if (paused) return;
  kit.place = Math.max(0, kit.place - dt);
  kit.nonnaT -= dt;
  if (kit.nonnaT <= 0) {
    if (kit.raw < MAX_RAW) { kit.raw++; kit.place = 0.6; } // Nonna sets a raw pizza down
    kit.nonnaT = NONNA_EVERY;
  }
  for (let i = kit.baked.length - 1; i >= 0; i--) { kit.baked[i] -= dt; if (kit.baked[i] <= 0) kit.baked.splice(i, 1); } // served
  if (!chef) return;
  const walkAdv = () => { chef.frameT -= dt; if (chef.frameT <= 0) { chef.frameT = FRAME_DT; chef.frame = (chef.frame + 1) % SHEETS[chef.sheet].walkCols.length; } };
  chef.timer -= dt;
  switch (chef.phase) {
    case "toOven":
      chef.dir = "right"; chef.state = "walk"; walkAdv(); chef.x += CHEF_SPEED * dt;
      if (chef.x >= OVEN_X) { chef.x = OVEN_X; chef.phase = "bake"; chef.timer = BAKE_TIME; chef.state = "idle"; kit.carry = "none"; } // into the oven
      break;
    case "bake":
      chef.state = "idle"; chef.dir = "left";
      if (chef.timer <= 0) { kit.carry = "baked"; chef.phase = "toCounter"; chef.state = "walk"; }
      break;
    case "toCounter":
      chef.dir = "left"; chef.state = "walk"; walkAdv(); chef.x -= CHEF_SPEED * dt;
      if (chef.x <= COUNTER_X) { chef.x = COUNTER_X; kit.baked.push(BAKED_LIFE); kit.carry = "none"; chef.phase = "idle"; chef.state = "idle"; }
      break;
    default: // "idle": wait at the counter; grab a raw pizza when Nonna's set one down
      chef.state = "idle"; chef.dir = "right";
      if (kit.raw > 0 && kit.carry === "none") { kit.raw--; kit.carry = "raw"; chef.phase = "toOven"; }
  }
}

const nonnaAgent = (): Agent => ({ id: "nonna", sheet: "nonna", kind: "prep", floor: "kitchen", heightPct: 15, x: NONNA_X, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.4, timer: 0 });
const chefkidAgent = (): Agent => ({ id: "chefkid", sheet: "chefkid", kind: "bake", floor: "kitchen", heightPct: 13, x: COUNTER_X, dir: "right", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: FRAME_DT, timer: 0, phase: "idle" });
/** The customer AT THE COUNTER placing the order — the STORY party (twins /
 *  family / picky brother …) matched to this step. Waits, then cheers + collects
 *  the pizza + walks out on the win (driven by `reaction` + the lifecycle FSM). */
const counterCustomer = (sheet = "customer"): Agent => ({ id: "customer", sheet, kind: "wait", floor: "storefront", heightPct: (CUST_POSE[sheet] ?? CUST_POSE.customer).h, x: 48, dir: "down", state: "idle", speed: 0, min: 0, max: 0, frame: 0, frameT: 0.4, timer: 0 });
const crosser = (id: string, x: number, dir: Dir, speed: number, h: number, t: number, sheet = "townsperson"): Agent => ({ id, sheet, kind: "cross", floor: "pavement", heightPct: h, x, dir, state: "walk", speed, min: -15, max: 115, frame: 0, frameT: FRAME_DT, timer: t });
const botAgent = (prominent: boolean): Agent => ({ id: "slicebot", sheet: "slicebot", kind: prominent ? "lurk" : "roll", floor: "street", heightPct: prominent ? 12 : 9, x: prominent ? 66 : 120, dir: "left", state: "idle", speed: 9, min: -16, max: 118, frame: 0, frameT: FRAME_DT, timer: prominent ? 0 : 4 });
/** The pizza delivery guy: walks in from the left, pauses at the shop to collect
 *  a pizza, then heads off to the right — then respawns after a long beat. */
const deliveryAgent = (): Agent => ({ id: "delivery", sheet: "delivery", kind: "deliver", floor: "pavement", heightPct: 15, x: -14, dir: "right", state: "walk", speed: 8, min: -18, max: 40, frame: 0, frameT: FRAME_DT, timer: 6, phase: "in" });

/** Stage the cast for THIS step — Nonna + Chef-Kid always in the kitchen, plus a
 *  scripted crowd: customers waiting at the counter for an order, a busy rush,
 *  a party, or SliceBot lurking front-and-centre for the showdown. */
function makeAgents(cast: RailCast, custSheet = "customer"): Agent[] {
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
      list.push(counterCustomer(custSheet));
      break;
    case "showdown":
      // the rival IS the story here ("which slice is bigger?") — SliceBot lurks
      // front-and-centre at the counter so the child faces him while comparing.
      list.push(counterCustomer(custSheet), botAgent(true));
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

function step(a: Agent, dt: number) {
  // Nonna (prep) is static; the Chef (bake) is driven by tickKitchen; customers /
  // SliceBot lurk. All handled elsewhere → no per-tick movement here.
  if (a.kind === "wait" || a.kind === "lurk" || a.kind === "prep" || a.kind === "bake") return;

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

/** A little pizza — pale raw dough or a golden baked pie with pepperoni. */
function PizzaBit({ baked, size, style }: { baked: boolean; size: number; style?: React.CSSProperties }) {
  return (
    <div
      aria-hidden
      style={{
        width: size, height: size, borderRadius: "50%",
        background: baked
          ? "radial-gradient(circle at 42% 38%, #f7cf7a, #e8a94b 62%, #c77f2e 100%)"
          : "radial-gradient(circle at 42% 36%, #fbe7bd, #f3d199 58%, #e6b46e 100%)",
        boxShadow: baked ? "inset 0 -2px 3px rgba(150,90,30,.4), 0 0 6px rgba(255,170,60,.5)" : "inset 0 -2px 3px rgba(170,120,55,.35)",
        border: baked ? "1.5px solid #b96f28" : "1.5px solid #d9ad6a",
        pointerEvents: "none", ...style,
      }}
    >
      {baked && [[-0.18, -0.08], [0.16, -0.14], [0.04, 0.16], [-0.14, 0.14]].map(([dx, dy], i) => (
        <span key={i} aria-hidden style={{ position: "absolute", left: `${50 + dx * 100}%`, top: `${50 + dy * 100}%`, width: size * 0.17, height: size * 0.17, marginLeft: -size * 0.085, marginTop: -size * 0.085, borderRadius: "50%", background: "#bb2f22" }} />
      ))}
    </div>
  );
}

/** The brick-oven fire — a flickering glow + rising embers, hotter while baking. */
function OvenFire({ baking, x, bottom, size, play }: { baking: boolean; x: number; bottom: number; size: number; play: string }) {
  return (
    <>
      <div aria-hidden style={{ position: "absolute", left: `${x}%`, bottom: `${bottom}%`, width: size * 2, height: size * 2, marginLeft: -size, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,150,40,${baking ? 0.85 : 0.6}), transparent 68%)`, filter: "blur(5px)", animation: `pz-firepulse ${baking ? 0.5 : 0.95}s ease-in-out infinite`, animationPlayState: play, mixBlendMode: "screen" }} />
      {(baking ? [0, 1, 2, 3] : [0, 1]).map((i) => (
        <div key={i} aria-hidden style={{ position: "absolute", left: `${x + (i - 1.5) * 0.7}%`, bottom: `${bottom + 3}%`, width: size * 0.22, height: size * 0.22, marginLeft: -size * 0.11, borderRadius: "50%", background: i % 2 ? "#ffcf5a" : "#ff8a3a", animation: `pz-ember ${1.4 + i * 0.25}s ease-out ${i * 0.3}s infinite`, animationPlayState: play }} />
      ))}
    </>
  );
}

/** The animated character layer. Rendered INSIDE the pinned image rect, so `%`
 *  positions are building-image fractions; feet sit on FLOORS. `rectW` is the
 *  displayed image width in px (drives sprite size so it scales with the scene). */
export function SceneAgents({ rectH, paused, debug = false, reaction = "idle", cast = "quiet", seats = 0, inside = false, customer = "customer" }: { rectH: number; paused: boolean; debug?: boolean; reaction?: RailReaction; cast?: RailCast; seats?: number; inside?: boolean; customer?: string }) {
  const agentsRef = useRef<Agent[]>(makeAgents(cast, customer));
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

  // restage the cast whenever the step's scene OR its story customer changes
  useEffect(() => {
    agentsRef.current = makeAgents(cast, customer);
    setTick((n) => n + 1);
  }, [cast, customer]);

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
  const kitchen = useRef<Kitchen>(newKitchen());
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last: number | null = null;
    const loop = (t: number) => {
      const dt = last == null ? 0 : Math.min(0.05, (t - last) / 1000);
      last = t;
      for (const a of agentsRef.current) step(a, dt);
      tickKitchen(kitchen.current, agentsRef.current.find((a) => a.id === "chefkid"), dt, paused);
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
  // The old "filling window" cloned ONE diner sprite across MAX_SEATS slots and
  // floated them over the facade (same person, in the air) — removed. Served-guest
  // celebration now lives in the per-order customer collect-and-leave sequence.
  const seated = 0;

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
          // stable body: idle, a brief HOLD while she sets a pizza on the counter
          // (kit.place), the cheer pose on a win. Sheet is a 2×3 grid → row/col.
          const cell = reaction === "cheer" ? N_CHEER : kitchen.current.place > 0 ? N_HOLD : N_IDLE;
          row = cell < 3 ? 0 : 1;
          col = cell % 3;
        } else if (isCustomer) {
          // the STORY party picks its waiting cell vs its cheering cell (2×2 group
          // sheets, or the generic 1×3 customer) from CUST_POSE.
          const pose = CUST_POSE[a.sheet] ?? CUST_POSE.customer;
          const cell = reaction === "cheer" ? pose.happy : pose.wait;
          row = cell[0]; col = cell[1];
        }
        let anim: string | undefined;
        if (isNonna) {
          // a gentle warm sway as she works; a finite burst then sway on the win.
          if (reaction === "cheer") anim = cheerPhase === "burst" ? "pz-cheer 0.5s ease-in-out 3 both" : "pz-happy 3.2s ease-in-out infinite";
          else anim = "pz-happy 3.6s ease-in-out infinite";
        } else if (isCustomer) {
          // LIFECYCLE: waiting → (win) cheer + collect the pizza → walk out. The
          // single leave keyframe carries the whole party off to the right with a
          // little jump of joy first; `both` holds them off-screen afterwards.
          if (reaction === "cheer") anim = "pz-collect-leave 2.2s ease-in-out both";
          else anim = "pz-idlebob 2.8s ease-in-out infinite";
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
            {/* the chef's carried pizza — raw (pale) on the way to the oven, baked
                (golden) on the way back. Held at his hands as he walks. */}
            {a.id === "chefkid" && kitchen.current.carry !== "none" && (
              <PizzaBit baked={kitchen.current.carry === "baked"} size={(rectH * a.heightPct) / 100 * 0.42} style={{ position: "absolute", left: "50%", bottom: (rectH * a.heightPct) / 100 * 0.45, marginLeft: -((rectH * a.heightPct) / 100 * 0.21) }} />
            )}
            {isNonna && reaction === "cheer" && cheerPhase === "burst" && (
              <div aria-hidden style={{ position: "absolute", left: "50%", bottom: "100%", transform: "translateX(-50%)", fontSize: Math.max(12, rectH * 0.05), animation: "pz-praise 0.75s ease-out 2 both" }}>👏</div>
            )}
            {/* the finished pizza the child made, handed to the party on the win —
                ONE pizza rises into the group's hands (so only one "collects"),
                then rides out with them as they leave. */}
            {isCustomer && reaction === "cheer" && (
              <PizzaBit baked size={(rectH * a.heightPct) / 100 * 0.3} style={{ position: "absolute", left: "50%", bottom: (rectH * a.heightPct) / 100 * 0.4, marginLeft: -((rectH * a.heightPct) / 100 * 0.15), animation: "pz-serve-rise 1.1s ease-out both", zIndex: 6 }} />
            )}
          </div>
        );
      })}

      {/* ── the living kitchen: raw pizzas Nonna set on the counter (can stack),
          baked pizzas the chef brought back (served after a beat), + the oven fire. ── */}
      {(() => {
        const kit = kitchen.current;
        const pizH = rectH * 0.052;
        const counterBottom = bottomPct("kitchen") + 2.5; // sit on the counter surface
        const chef = agentsRef.current.find((a) => a.id === "chefkid");
        return (
          <>
            {Array.from({ length: kit.raw }).map((_, i) => (
              <PizzaBit key={`raw${i}`} baked={false} size={pizH} style={{ position: "absolute", left: `${COUNTER_X}%`, bottom: `${counterBottom}%`, marginLeft: -pizH / 2, transform: `translateY(${(-i * pizH * 0.28).toFixed(1)}px)`, animation: "pz-pop 0.3s cubic-bezier(.34,1.56,.64,1)", zIndex: 3 + i }} />
            ))}
            {kit.baked.map((life, i) => (
              <PizzaBit key={`baked${i}`} baked size={pizH} style={{ position: "absolute", left: `${COUNTER_X + 5}%`, bottom: `${counterBottom}%`, marginLeft: -pizH / 2, opacity: Math.min(1, life / 0.3), animation: "pz-pop 0.3s cubic-bezier(.34,1.56,.64,1)", zIndex: 6 }} />
            ))}
            <OvenFire baking={chef?.phase === "bake"} x={OVEN_X} bottom={bottomPct("kitchen") + 1.5} size={rectH * 0.045} play={paused ? "paused" : "running"} />
          </>
        );
      })()}
      <style>{`
        @keyframes pz-firepulse { 0%,100% { transform: scale(1); opacity: 0.85; } 50% { transform: scale(1.18); opacity: 1; } }
        @keyframes pz-ember { 0% { transform: translateY(0) scale(1); opacity: 0.95; } 100% { transform: translateY(-${(rectH * 0.09).toFixed(0)}px) scale(0.3); opacity: 0; } }
        @keyframes pz-pop { 0% { transform: scale(0) rotate(-30deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
        @keyframes pz-nod { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-2px) rotate(-1.5deg); } }
        @keyframes pz-cheer { 0%,100% { transform: translateY(0) rotate(0deg); } 30% { transform: translateY(-9px) rotate(3deg); } 65% { transform: translateY(-3px) rotate(-3deg); } }
        @keyframes pz-happy { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-1.5px) rotate(1deg); } }
        @keyframes pz-praise { 0% { transform: translateX(-50%) translateY(6px) scale(0.6); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateX(-50%) translateY(-11px) scale(1.15); opacity: 0; } }
        @keyframes pz-crossover { 0% { transform: translateX(340%); opacity: 0; } 18% { opacity: 1; } 100% { transform: translateX(0); opacity: 1; } }
        @keyframes pz-lampin { 0% { opacity: 0; } 100% { opacity: 0.8; } }
        @keyframes pz-eat { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-1.5px) rotate(-1.5deg); } }
        @keyframes pz-idlebob { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-2px) rotate(-1deg); } }
        @keyframes pz-collect-leave {
          0% { transform: translateX(0) translateY(0); opacity: 1; }
          12% { transform: translateX(0) translateY(-10px); }
          26% { transform: translateX(0) translateY(0); }
          40% { transform: translateX(0) translateY(-6px); }
          52% { transform: translateX(0) translateY(0); opacity: 1; }
          100% { transform: translateX(80%) translateY(0); opacity: 0; }
        }
        @keyframes pz-serve-rise { 0% { transform: translateY(16px) scale(0.3); opacity: 0; } 45% { transform: translateY(0) scale(1); opacity: 1; } 100% { transform: translateY(-2px) scale(1); opacity: 1; } }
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

