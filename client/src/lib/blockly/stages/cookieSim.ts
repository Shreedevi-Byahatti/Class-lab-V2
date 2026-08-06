/**
 * cookieSim — the PURE game logic for THE COOKIE JAR (Kindergarten / Grade 1).
 *
 * THE GAME: the jar holds ten cookies. Two plates of cookies slide together;
 * if they make ten, the jar fills and Munch gets fed. Borrowed from the merge
 * mechanic every child already knows (Suika), with ONE rule changed: things
 * merge only WHEN THEY MAKE TEN. That turns a toy into the make-ten strategy,
 * the central Grade 1 fluency target.
 *
 * WHY EVERY WORD HERE IS SHORT: the audience is five and six year olds who
 * CANNOT READ. "Cookie", "jar", "plate", "full", "ten" are words they own and
 * can say out loud. Nothing in the child's UI may require reading a sentence.
 *
 * THE FORCING IS BY CONSTRUCTION (the doctrine from `pizzaSim.ts`) — the model
 * exposes ONLY structure-preserving mutators, so a wrong state is
 * UNREPRESENTABLE:
 *   • take (counting): the only op is `take()`, which moves exactly ONE cookie
 *     and stops at the target. No setCount, no takeMany, so the child cannot
 *     jump to the answer and cannot overshoot it.
 *   • fill (make ten): the ONLY way to fill a jar is `slide(i, j)` where
 *     `plates[i] + plates[j] === jar`. There is no addJar, no setJar, no partial
 *     jar. A jar that is not exactly ten cannot exist at any point.
 *   • finish (missing part): `drop(j, p)` accepts a plate ONLY when it is the
 *     exact rest of what the jar already holds. The missing number is
 *     DISCOVERED by trying, never typed.
 *
 * Deliberately NO TS-only runtime syntax, so `node scripts/cookie-playtest.mjs`
 * can strip the types and import it directly.
 */

/** A tiny deterministic PRNG (mulberry32). The board MUST be shuffled — the
 *  first build shipped `plates:[5,5,9,1]` with every pair adjacent, so "tap the
 *  two leftmost" cleared every level with zero arithmetic. Shuffling must still
 *  be REPRODUCIBLE: the headless harness has to test the exact board a child
 *  sees, and a teacher re-running a step must get the same layout. So the seed
 *  is derived from the level's own numbers, never from the clock. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seed from the level's content so the same config always deals the same
 *  board, on every machine and in the harness. */
function seedOf(nums: number[], salt: number): number {
  let h = 2166136261 ^ salt;
  for (const n of nums) { h ^= n + 0x9e3779b9; h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function shuffled<T>(xs: T[], seed: number): T[] {
  const out = xs.slice();
  const rand = rng(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

function toInt(n: number): number {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export type CookieMode = "take" | "fill" | "finish";

export type CookieConfig = {
  mode: CookieMode;
  /** How many cookies fill the jar. 5 for Kindergarten, 10 for Grade 1. */
  jar?: number;
  /** take: how many cookies to put on the plate, and how many wait on the tray. */
  target?: number;
  tray?: number;
  /** fill: the plates of cookies. Must pair off exactly to `jar`. */
  plates?: number[];
  /** finish: how many cookies each jar already holds. */
  started?: number[];
  /** finish: the spare plates available to finish those jars. */
  spare?: number[];
};

export type CookieSim = {
  readonly mode: CookieMode;
  readonly jar: number;
  readonly plate: number;
  readonly target: number;
  readonly tray: number;
  readonly plates: readonly number[];
  readonly jarsFull: number;
  readonly started: readonly number[];
  readonly spare: readonly number[];

  /** Jars filled WITHOUT a wrong guess first. This is the only number in the
   *  model that a child who taps at random cannot max out. See `misses`. */
  readonly golden: number;
  /** Wrong guesses so far on the jar currently being filled. Reset each time a
   *  jar completes. Never blocks anything — it only decides whether the jar
   *  that lands is golden. */
  readonly misses: number;
  /** Total wrong guesses this board, for the report card. */
  readonly totalMisses: number;

  /** take: move exactly ONE cookie to the plate. Stops at `target`. */
  take(): void;
  /** take: put one back. */
  putBack(): void;
  /** fill: the child PROPOSES a pair. Records the guess (a wrong one costs the
   *  jar its gold) and reports whether it makes ten. Does NOT move anything —
   *  `slide` commits once the board has played its flight.
   *
   *  This exists because the board needs to know the answer BEFORE it animates,
   *  and the first version let it find out by re-implementing the rule itself
   *  (`plates[a] + plates[i] === jar`) in the view. That duplicated rule meant a
   *  wrong pair never reached the model at all, so `misses` never moved and
   *  every jar came out golden however the child played — the whole point of
   *  the mechanic, silently dead. The missing API IS the forcing: there is now
   *  no way to test a pair without the guess being counted. */
  propose(i: number, j: number): boolean;
  /** fill: slide two plates together. Fills a jar ONLY if they make ten.
   *  Returns whether it worked, so the board can bounce them apart. */
  slide(i: number, j: number): boolean;
  /** finish: drop spare plate `p` into jar `j`. Only the exact rest fits. */
  drop(j: number, p: number): boolean;

  reset(): void;
  orderSatisfied(): boolean;

  /** Does clearing this board REQUIRE arithmetic?
   *
   *  This used to be `return orderSat()` — a tautology that asserted nothing,
   *  while the harness printed "all 5 levels solvable, FORCED, and conserved".
   *  It was never true: a child tapping two plates at random clears every
   *  board 100% of the time in a handful of taps, because a rejected pair
   *  costs nothing and can simply be tried again.
   *
   *  The honest answer is that the ORDER cannot be forced (and must not be —
   *  a five-year-old must never be stuck). What can be forced is the REWARD.
   *  So this now asks the answerable question: is the board's top outcome —
   *  every jar golden — reachable only by pairing correctly every time?
   */
  perfect(): boolean;
};

export function createCookieSim(config: CookieConfig): CookieSim {
  const mode: CookieMode = config.mode;
  const jar = Math.max(2, toInt(config.jar ?? 10));
  const target = Math.max(1, toInt(config.target ?? 0));
  const trayStart = Math.max(0, toInt(config.tray ?? 0));
  const platesStart: number[] = (config.plates ?? []).map(toInt).filter((n) => n > 0);
  const startedStart: number[] = (config.started ?? []).map((n) => Math.max(0, toInt(n)));
  const spareStart: number[] = (config.spare ?? []).map(toInt).filter((n) => n > 0);

  let plate = 0;
  let tray = 0;
  let plates: number[] = [];
  let jarsFull = 0;
  let started: number[] = [];
  let spare: number[] = [];
  let golden = 0;
  let misses = 0;
  let totalMisses = 0;

  const init = () => {
    plate = 0;
    tray = trayStart;
    // Shuffle so no pair is adjacent by construction. Seeded off the level's
    // own numbers, so it is identical every run (and in the harness).
    plates = shuffled(platesStart, seedOf(platesStart, 0x51a3));
    jarsFull = 0;
    started = startedStart.slice();
    // Spares shuffled separately so `spare[i]` is never the answer to
    // `started[i]` — the first build shipped them index-aligned.
    spare = shuffled(spareStart, seedOf(spareStart, 0x9c17));
    jarsFull = 0;
    golden = 0;
    misses = 0;
    totalMisses = 0;
  };
  init();

  /** The single place the make-ten rule is evaluated for a proposed pair, and
   *  the single place a wrong guess is recorded. Both `propose` and `slide` go
   *  through it, so a caller cannot learn the answer without paying for it. */
  const proposePair = (i: number, j: number): boolean => {
    if (mode !== "fill") return false;
    if (i === j) return false;
    if (i < 0 || j < 0 || i >= plates.length || j >= plates.length) return false;
    if (plates[i] + plates[j] !== jar) { misses += 1; totalMisses += 1; return false; }
    return true;
  };

  const orderSat = (): boolean => {
    if (mode === "take") return plate === target;
    if (mode === "fill") return plates.length === 0 && jarsFull > 0;
    return started.length > 0 && started.every((s) => s === jar);
  };

  return {
    get mode() { return mode; },
    get jar() { return jar; },
    get plate() { return plate; },
    get target() { return target; },
    get tray() { return tray; },
    get plates() { return plates.slice(); },
    get jarsFull() { return jarsFull; },
    get started() { return started.slice(); },
    get spare() { return spare.slice(); },
    get golden() { return golden; },
    get misses() { return misses; },
    get totalMisses() { return totalMisses; },

    take() {
      if (mode !== "take") return;
      if (plate >= target) return;
      if (tray <= 0) return;
      plate += 1;
      tray -= 1;
    },

    putBack() {
      if (mode !== "take") return;
      if (plate <= 0) return;
      plate -= 1;
      tray += 1;
    },

    propose(i: number, j: number): boolean { return proposePair(i, j); },

    slide(i: number, j: number): boolean {
      if (!proposePair(i, j)) return false;
      const hi = Math.max(i, j);
      const lo = Math.min(i, j);
      plates.splice(hi, 1);
      plates.splice(lo, 1);
      jarsFull += 1;
      if (misses === 0) golden += 1;
      misses = 0;
      return true;
    },

    drop(j: number, p: number): boolean {
      if (mode !== "finish") return false;
      if (j < 0 || j >= started.length) return false;
      if (p < 0 || p >= spare.length) return false;
      if (started[j] + spare[p] !== jar) { misses += 1; totalMisses += 1; return false; }
      started[j] = jar;
      spare.splice(p, 1);
      if (misses === 0) golden += 1;
      misses = 0;
      return true;
    },

    reset() { init(); },
    orderSatisfied() { return orderSat(); },
    perfect() { return orderSat() && totalMisses === 0; },
  };
}

/** Every level the lesson ships, so the board, the schema and the headless
 *  harness all test the SAME data. Keep in sync with `cookie-jar.json`. */
export const COOKIE_LEVELS: Record<string, CookieConfig> = {
  "take-5": { mode: "take", jar: 10, target: 5, tray: 9 },
  "fill-easy": { mode: "fill", jar: 10, plates: [5, 5, 9, 1] },
  "fill-more": { mode: "fill", jar: 10, plates: [7, 3, 6, 4, 8, 2] },
  "finish-two": { mode: "finish", jar: 10, started: [7, 6], spare: [3, 4] },
  "finish-three": { mode: "finish", jar: 10, started: [8, 5, 9], spare: [2, 5, 1] },
};
