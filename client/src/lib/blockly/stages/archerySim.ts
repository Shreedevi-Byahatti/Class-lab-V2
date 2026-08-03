/**
 * Archery sim — the pure logic behind ArcheryStage ("Hawkeye: The Origin", G5-6).
 *
 * Deliberately headless + deterministic so a playtest harness
 * (scripts/archery-playtest.mjs) can prove the mechanic without a DOM. The React
 * stage owns the live animation (the drifting reticle) + rendering; this module
 * owns the MATH: which concentric ring a reticle position lands in, the points
 * for it, and whether a level's win condition is met.
 *
 * Coordinate space: a square target centred at (0,0), axes in -100..100 (like a
 * normalized Scratch stage). Distance-from-centre picks the ring — this geometry
 * is the faithful, pixel-free replacement for the Scratch "touching color" and
 * ALSO backs the if/else ring sensors (touching gold?/red?/blue?/black?).
 */

export type Ring = { points: number; color: string };
export type WinMode = "aim" | "score" | "shoot" | "readRing" | "loop" | "show";

/** A named coordinate the aim step wants the kid to land on (coordinate literacy:
 *  glide to (-50,30) then (60,-40)). `tol` = how close counts as reached. */
export type AimTarget = { x: number; y: number; tol?: number };
export const AIM_TOL = 12;
/** Is the reticle (x,y) close enough to an aim target to count as reached? */
export function isAtTarget(x: number, y: number, t: AimTarget): boolean {
  return Math.hypot(x - t.x, y - t.y) <= (t.tol ?? AIM_TOL);
}

/** Outermost → innermost is how the JSON lists them; the LAST ring is the
 *  bullseye (gold). Default matches the Scratch: gold 200 / red 150 / blue 100 /
 *  black 50. Outer-radius per ring is derived by even division of the board. */
export const DEFAULT_RINGS: Ring[] = [
  { points: 50, color: "black" },
  { points: 100, color: "blue" },
  { points: 150, color: "red" },
  { points: 200, color: "gold" },
];

/** Board half-extent (a shot beyond this is a clean miss). */
export const BOARD_R = 90;

/** The outer radius of ring `i` (0 = outermost). Rings evenly divide the board;
 *  the innermost (bullseye) is the smallest. */
export function ringOuterRadius(i: number, ringCount: number): number {
  return (BOARD_R * (ringCount - i)) / ringCount;
}

/** Which ring index a distance-from-centre lands in, or -1 for a miss.
 *  Innermost ring wins ties (a bullseye hit is gold, not red). */
export function ringIndexAt(dist: number, rings: Ring[] = DEFAULT_RINGS): number {
  const n = rings.length;
  // walk innermost→outermost; first ring whose outer radius contains `dist` wins
  for (let i = n - 1; i >= 0; i--) {
    if (dist <= ringOuterRadius(i, n)) return i;
  }
  return -1;
}

/** Distance of a reticle (x,y) from the bullseye centre. */
export function distFromCentre(x: number, y: number): number {
  return Math.hypot(x, y);
}

/** Points for a shot at (x,y): the ring's points, or 0 for a miss. */
export function scoreAt(x: number, y: number, rings: Ring[] = DEFAULT_RINGS): number {
  const i = ringIndexAt(distFromCentre(x, y), rings);
  return i >= 0 ? rings[i].points : 0;
}

/** The color name a shot at (x,y) is "touching" — powers the if/else ring
 *  sensors. "" = a miss (touching nothing). */
export function colorAt(x: number, y: number, rings: Ring[] = DEFAULT_RINGS): string {
  const i = ringIndexAt(distFromCentre(x, y), rings);
  return i >= 0 ? rings[i].color : "";
}

// ── Live sim state (drives the stage + the playtest) ────────────────────────

export type ArcherySimState = {
  x: number; // reticle position
  y: number;
  score: number;
  shots: number; // arrows loosed
  hits: { color: string; points: number }[]; // per-shot history (the "recent shots" strip)
  moved: boolean; // has a motion block run this program (for winMode "aim")
  shotThisRun: boolean; // has SPACE/shoot fired (for winMode "shoot")
  broadcastFired: boolean; // has a broadcast run (for winMode "loop")
  reachedTargets?: boolean[]; // per-aimTarget: reached this run (for multi-coord aim)
};

/** Default reticle start — MUST match ArcheryStage's default (a black-ring hit,
 *  not an off-board miss) so the headless playtest is faithful to the live game. */
export const DEFAULT_START = { x: -60, y: -60 };

export function freshState(cfg: { reticle?: { startX?: number; startY?: number } } = {}): ArcherySimState {
  return {
    x: cfg.reticle?.startX ?? DEFAULT_START.x,
    y: cfg.reticle?.startY ?? DEFAULT_START.y,
    score: 0,
    shots: 0,
    hits: [],
    moved: false,
    shotThisRun: false,
    broadcastFired: false,
  };
}

/** Resolve one shot against the current reticle position: score it, record it. */
export function resolveShot(s: ArcherySimState, rings: Ring[] = DEFAULT_RINGS): { points: number; color: string } {
  const points = scoreAt(s.x, s.y, rings);
  const color = colorAt(s.x, s.y, rings);
  s.shots += 1;
  s.shotThisRun = true;
  if (points > 0) {
    s.hits.push({ color, points });
  }
  return { points, color };
}

/** Evaluate a level's win condition given its mode + the end-of-run state. */
export function evaluateWin(mode: WinMode | undefined, s: ArcherySimState, scoreTarget = 200): "win" | "unforced" {
  switch (mode) {
    case "aim":
      // Multi-coord aim: the kid must glide the reticle onto EACH named beacon
      // (coordinate literacy). Otherwise (no targets): just reach the board.
      if (s.reachedTargets && s.reachedTargets.length)
        return s.moved && s.reachedTargets.every(Boolean) ? "win" : "unforced";
      return s.moved && distFromCentre(s.x, s.y) <= BOARD_R ? "win" : "unforced";
    case "shoot":
      // Level 3: fire an arrow (on SPACE) that lands a scoring hit.
      return s.shotThisRun && s.hits.length > 0 ? "win" : "unforced";
    case "loop":
      // Level "call your shot": a broadcast ran AND the kid scored (via the
      // if→add_score inside the when-space hat). Scoring is on `score`, not the
      // physical `hits` (which only shoot() sets), so check score, not hits.
      return s.broadcastFired && s.score > 0 ? "win" : "unforced";
    case "score":
    case "readRing":
    case "show":
    default:
      // Score / read-the-target / the big show: reach the target score.
      return s.score >= scoreTarget ? "win" : "unforced";
  }
}
