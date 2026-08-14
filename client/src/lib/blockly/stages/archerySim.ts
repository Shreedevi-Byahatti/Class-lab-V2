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
export type WinMode = "aim" | "score" | "shoot" | "readRing" | "loop" | "show" | "versus";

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

/** A short taunt the Shadow throws after a round (kid perspective). */
export const SHADOW_TAUNTS = { kidWon: ["Lucky.", "Not bad.", "Hmph."], shadowWon: ["Too slow.", "My turn.", "Missed."] };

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
  receiverRan: boolean; // has a receiver's light-the-rooftops run (for winMode "loop")
  reachedTargets?: boolean[]; // per-aimTarget: reached this run (for multi-coord aim)
  duelWon?: boolean; // the kid led the Shadow after the match (for winMode "versus")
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
    receiverRan: false,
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

// ── Duel vs the Shadow (winMode "versus") ───────────────────────────────────
/** One round of the Shadow's fire: `shots` GENUINELY RANDOM arrows within radius
 *  `spread`, scored by the same ring geometry (clamped onto the board so each
 *  scores at least black). `spread` tightens each round (config.duel.shadowSpread)
 *  for rising tension; a kid who AIMS at the centre still out-scores the Shadow's
 *  spray — skill beats luck. rng is injectable so the playtest is deterministic-ish. */
export function shadowRoundShots(shots: number, spread: number, rng: () => number = Math.random): { x: number; y: number; points: number; color: string }[] {
  const out: { x: number; y: number; points: number; color: string }[] = [];
  for (let i = 0; i < shots; i++) {
    const ang = rng() * Math.PI * 2;
    const r = rng() * spread;
    let x = Math.cos(ang) * r, y = Math.sin(ang) * r;
    const d = Math.hypot(x, y);
    if (d > BOARD_R) { const k = (BOARD_R - 0.5) / d; x *= k; y *= k; } // clamp onto the board
    out.push({ x, y, points: scoreAt(x, y), color: colorAt(x, y) });
  }
  return out;
}
export function shadowRoundScore(shots: number, spread: number, rng: () => number = Math.random): number {
  return shadowRoundShots(shots, spread, rng).reduce((s, a) => s + a.points, 0);
}

/** Best-of-N match decision from the round-win tallies + running totals.
 *  Kid wins on more round-wins; a round-tie falls back to the higher total. */
export function duelDecided(myRounds: number, shadowRounds: number, roundsPlayed: number, totalRounds: number, myTotal: number, shadowTotal: number): { over: boolean; won: boolean } {
  const clinch = Math.floor(totalRounds / 2) + 1; // 2 of 3
  if (myRounds >= clinch) return { over: true, won: true };
  if (shadowRounds >= clinch) return { over: true, won: false };
  if (roundsPlayed >= totalRounds) return { over: true, won: myRounds > shadowRounds || (myRounds === shadowRounds && myTotal >= shadowTotal) };
  return { over: false, won: false };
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
      // Level "signal the city": a broadcast ran, a RECEIVER answered it (the
      // `when I get` hat's light-the-rooftops — message passing must be seen,
      // not just sent), AND the kid scored (via the if→add_score inside the
      // when-space hat). Scoring is on `score`, not the physical `hits` (which
      // only shoot() sets), so check score, not hits.
      return s.broadcastFired && s.receiverRan && s.score > 0 ? "win" : "unforced";
    case "versus":
      // The Duel: the kid led the Shadow after the best-of-3 (the stage runs the
      // rounds + the random Shadow, and sets duelWon on the final round).
      return s.duelWon ? "win" : "unforced";
    case "score":
    case "readRing":
    case "show":
    default:
      // Score / read-the-target / the big show: reach the target score.
      return s.score >= scoreTarget ? "win" : "unforced";
  }
}
