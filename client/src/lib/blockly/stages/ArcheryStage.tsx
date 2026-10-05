import { forwardRef, useImperativeHandle, useRef, useState, useEffect } from "react";
import type { CSSProperties } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import {
  DEFAULT_RINGS,
  BOARD_R,
  ringOuterRadius,
  scoreAt,
  colorAt,
  evaluateWin,
  isAtTarget,
  shadowRoundShots,
  duelDecided,
  SHADOW_TAUNTS,
  type Ring,
  type WinMode,
} from "./archerySim";
import {
  isMuted,
  toggleMuted,
  playArrowThwack,
  playArcheryHit,
  playArcheryMiss,
  playHawkScreech,
  playShadowArrow,
  playDuelWin,
} from "../../sfx";

/**
 * ArcheryStage — "Hawkeye: The Origin" (G5-6). A concentric-ring target + a
 * drifting reticle the kid's MOTION blocks steer; SPACE or the on-screen SHOOT
 * button (both run the same fireShot: the EVENTS step, routed via a window
 * "archery:key" event → AppLabRun.pressKey → the kid's `when space` hat) or a
 * program `shoot` fires an arrow; the reticle's distance from centre picks the
 * ring → gold/red/blue/black points (the geometry in archerySim that also backs
 * the if/else ring sensors); a broadcast makes the hawk swoop, and a `when I
 * get` receiver's light-the-rooftops sweeps the skyline beacons alight.
 *
 * FORCING = the win: each level's `winMode` (aim/score/shoot/readRing/loop/show)
 * is evaluated by archerySim.evaluateWin at program end; getResult() returns
 * "win" or "unforced" (→ AppLabPanel shows the forcingHint).
 *
 * A shot is FROZEN at the instant SPACE is pressed: the drifting aim is snapshot
 * into `shotX/shotY`, one arrow is planted there, and every ring-sensor (`touching`)
 * for that press reads the SAME frozen point — so a single arrow scores one ring
 * deterministically (no re-sampling the live drift across the if-chain).
 *
 * Sizing: measured-px flex (NOT cq units — the repo's Safari/FF blank-stage
 * gotcha), same discipline as ShootoutStage.
 */
export type ArcheryStageRef = MazeStageRef;

export type ArcheryConfig = {
  winMode?: WinMode;
  scoreTarget?: number;
  totalShots?: number;
  shootScores?: boolean;
  aimTargets?: { x: number; y: number; tol?: number }[];
  duel?: { totalRounds: number; roundShots: number; shadowSpread: number[] };
  rings?: Ring[];
  reticle?: { startX?: number; startY?: number; glideSecs?: number; drift?: number; sequence?: { x: number; y: number }[] };
  requireBlockType?: string[];
  forcingHint?: string;
  mascot?: { emoji?: string; image?: string; hawk?: boolean };
  assets?: { target?: string; reticle?: string; bg?: string };
};

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// sim (-BOARD_R..BOARD_R) → percentage within the target box (0..100, centre 50)
const toPct = (v: number) => 50 + (v / BOARD_R) * 45;
// Vertical axis: the lesson teaches STANDARD math coords (y UP = positive), and
// the dg-coords diagram draws the y-arrow up. CSS `top` grows DOWNWARD, so negate
// y when mapping to screen, positive y renders higher (up), matching the diagram
// and the beacon labels. Used for EVERY vertical (top) placement; `toPct` stays
// for the horizontal (left) axis. Scoring is distance-based, so unaffected.
const toPctY = (v: number) => 50 - (v / BOARD_R) * 45;

// clamp a point into the SCORING CIRCLE (radius BOARD_R), not the square — so a
// glide/drift to a corner lands on the board (scoring) instead of an off-board
// miss the kid can't see the reason for.
function clampToBoard(x: number, y: number): { x: number; y: number } {
  const d = Math.hypot(x, y);
  if (d <= BOARD_R || d === 0) return { x, y };
  // clamp just INSIDE the rim (not exactly BOARD_R) so a clamped shot always
  // scores the black ring instead of float-rounding to dist>90 = a 0 miss.
  const s = (BOARD_R - 0.5) / d;
  return { x: x * s, y: y * s };
}

const STREAK_LABEL: Record<number, string> = { 2: "DOUBLE!", 3: "TRIPLE!", 4: "ON FIRE!" };
const streakLabel = (n: number) => (n >= 5 ? "UNSTOPPABLE!" : STREAK_LABEL[n] ?? "");

export const ArcheryStage = forwardRef<ArcheryStageRef, { config?: ArcheryConfig }>(function ArcheryStage(
  { config },
  ref,
) {
  const rings = config?.rings && config.rings.length ? config.rings : DEFAULT_RINGS;
  const winMode = config?.winMode;
  const scoreTarget = config?.scoreTarget ?? 200;
  // A deterministic aim TOUR: the reticle sits on sequence[0] and steps to the
  // next position after each shot — so a "hit gold, then red, then blue" step
  // actually visits every ring (drift alone can't reach the outer rings).
  const sequence = config?.reticle?.sequence ?? null;
  const drift = sequence ? 0 : (config?.reticle?.drift ?? 0);
  const startX = sequence?.[0]?.x ?? config?.reticle?.startX ?? -60;
  const startY = sequence?.[0]?.y ?? config?.reticle?.startY ?? -60;
  // Coordinate-literacy aim: beacons the kid must glide onto (each).
  const aimTargets = config?.aimTargets ?? [];

  // Painterly neon-rooftop backdrop (default so every step gets the scene without
  // per-task config). The backdrop's centre is deliberately clear; the crisp,
  // self-contained scoring target (white rim + rings + shadow) is drawn on top,
  // so the scenery is cinematic AND the rings always align to scoring.
  const bgSrc = config?.assets?.bg ?? "/demo/archery/bg-day.webp";
  const hawkSrc = "/demo/archery/hawk.webp";
  // the hawk companion is the mascot that reacts to hits/broadcasts (the finale
  // just makes it bigger); an explicit config.mascot.image can still override.
  const mascotSrc = config?.mascot?.image ?? hawkSrc;
  const reticleSrc = config?.assets?.reticle ?? "/demo/archery/reticle.svg";
  const isHawk = !!config?.mascot?.hawk;

  // ── live state (rendered) ──
  const [pos, setPos] = useState({ x: startX, y: startY });
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<{ color: string; points: number; streak: number } | null>(null);
  const [mascot, setMascot] = useState(false);
  const [arrows, setArrows] = useState<{ x: number; y: number; color: string }[]>([]);
  const [fx, setFx] = useState<{ id: number; gold: boolean } | null>(null); // burst overlay
  const [reticleBroken, setReticleBroken] = useState(false);
  const [muted, setMutedState] = useState(() => isMuted());
  // per-beacon "lit" state for the multi-coord aim render (mirrors st.reachedTargets)
  const [reached, setReached] = useState<boolean[]>(() => aimTargets.map(() => false));
  // ── The Duel (winMode "versus") render state ──
  const duelCfg = config?.duel;
  const [duel, setDuel] = useState<{
    round: number; totalRounds: number; myRounds: number; shadowRounds: number;
    phase: "kid" | "shadow" | "roundEnd" | "matchEnd"; myRoundScore: number;
    shadowRoundScore: number; taunt: string; won: boolean | null;
  } | null>(null);
  const [shadowArrows, setShadowArrows] = useState<{ x: number; y: number; color: string }[]>([]);
  // Broadcasting payoff (winMode "loop", S9): the RECEIVER's light-the-rooftops
  // (a `when I get` body) replays a left-to-right rooftop-beacon sweep — the kid
  // literally SEES their one signal being received across the skyline.
  const [sweepId, setSweepId] = useState(0);

  // measured stage box → size the target off the SHORTER dimension so it stays
  // fully visible + consistently sized on any rail width / screen height (the
  // ShootoutStage discipline; the repo bans cq units — the Safari blank-stage gotcha).
  const rootRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const targetPx = Math.round(0.62 * Math.min(box.w || 360, box.h || 360));

  // ── run-scoped mutable state (not rendered every tick) ──
  //  presses  = SPACE-key count (the round driver waits on this, NOT on shoot()).
  //  driftX/Y = the LIVE drifting aim, written by the rAF + read by scoring.
  //  shotX/Y  = the aim FROZEN at the last press (all ring sensors for that press
  //             read this, so one arrow scores one ring deterministically).
  //  running  = an aimRound driver is live → a SPACE/SHOOT press fires an arrow.
  //  streak   = consecutive scoring hits (for the escalating flash + ding pitch).
  const st = useRef({
    x: startX, y: startY, driftX: startX, driftY: startY, shotX: startX, shotY: startY,
    score: 0, shots: 0, hits: 0, presses: 0, streak: 0,
    moved: false, shotThisRun: false, broadcastFired: false, receiverRan: false, running: false,
    reachedTargets: aimTargets.map(() => false) as boolean[],
    duelWon: false,
  });

  // After a glide/nudge, light any beacon the reticle now sits on (multi-coord aim).
  const markAimTargets = () => {
    if (!aimTargets.length) return;
    let changed = false;
    aimTargets.forEach((t, i) => {
      if (!st.current.reachedTargets[i] && isAtTarget(st.current.x, st.current.y, t)) {
        st.current.reachedTargets[i] = true;
        changed = true;
      }
    });
    if (changed) setReached([...st.current.reachedTargets]);
  };
  const driftRaf = useRef<number | null>(null);
  const genRef = useRef(0); // run generation — bumped each reset() so a stale aimRound stops
  const seqIdx = useRef(0); // position in the deterministic aim tour (config.reticle.sequence)
  const duelKidTurnRef = useRef(false); // in a duel, true only during the kid's shooting window
  // ONE ARROW AT A TIME. A press freezes shotX/shotY and every ring sensor reads
  // that one slot, so a press accepted while the previous `when space` hat is
  // still scoring would rewrite the coordinates underneath it. Set on a press,
  // cleared by the worker's "archery:keydone" ack. Three independent releases
  // so it can NEVER wedge the bow shut: the ack, reset(), and a failsafe timer
  // (the drivers already assume a hat lands inside ~450ms, so 900ms is well
  // clear of a real shot while still unblocking a child if an ack goes missing
  // — e.g. the program ended between the press and the hat).
  const shotBusyRef = useRef(false);
  const busyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const releaseShot = () => {
    shotBusyRef.current = false;
    if (busyTimerRef.current) { clearTimeout(busyTimerRef.current); busyTimerRef.current = null; }
  };
  const holdShot = () => {
    shotBusyRef.current = true;
    if (busyTimerRef.current) clearTimeout(busyTimerRef.current);
    busyTimerRef.current = setTimeout(() => { shotBusyRef.current = false; busyTimerRef.current = null; }, 900);
  };
  const scoreDisp = useRef(0); // animated (counting-up) score value
  const fxId = useRef(0);
  const t0 = useRef(0);

  const setReticle = (x: number, y: number) => {
    st.current.x = x;
    st.current.y = y;
    setPos({ x, y });
  };

  const stopDrift = () => {
    if (driftRaf.current != null) cancelAnimationFrame(driftRaf.current);
    driftRaf.current = null;
  };

  const startDrift = () => {
    if (!drift) return;
    stopDrift();
    t0.current = performance.now();
    const tick = () => {
      const t = (performance.now() - t0.current) / 1000;
      // gentle Lissajous wander around the current aim, amplitude = drift, CLAMPED
      // into the scoring circle so a drifted shot can never fly off-board (a miss).
      const c = clampToBoard(st.current.x + Math.sin(t * 1.7) * drift, st.current.y + Math.cos(t * 1.3) * drift);
      st.current.driftX = c.x; // scoring reads the ref, not React `pos`
      st.current.driftY = c.y;
      setPos({ x: c.x, y: c.y });
      driftRaf.current = requestAnimationFrame(tick);
    };
    driftRaf.current = requestAnimationFrame(tick);
  };

  // the visual (possibly drifting) reticle position; falls back to the aim
  const shownX = drift ? pos.x : st.current.x;
  const shownY = drift ? pos.y : st.current.y;

  // count the displayed score UP to a new total so it visibly climbs (the story
  // literally says "watch the score climb"), instead of snapping.
  const tweenScore = (to: number) => {
    const from = scoreDisp.current;
    if (to === from) { setScore(to); return; }
    const startT = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - startT) / 350);
      const v = Math.round(from + (to - from) * k);
      scoreDisp.current = v;
      setScore(v);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // a short impact shake on the whole scene (stronger on gold, none on a miss)
  const shake = (mag: number) => {
    const el = rootRef.current;
    if (!el || mag <= 0) return;
    el.animate(
      [
        { transform: "translate(0,0)" },
        { transform: `translate(${mag}px,${-mag * 0.6}px)` },
        { transform: `translate(${-mag * 0.8}px,${mag * 0.5}px)` },
        { transform: `translate(${mag * 0.4}px,0)` },
        { transform: "translate(0,0)" },
      ],
      { duration: 200, easing: "ease-out" },
    );
  };

  function reset() {
    stopDrift();
    releaseShot();
    genRef.current += 1; // any in-flight aimRound from a prior run now stops
    seqIdx.current = 0; // restart the aim tour at sequence[0]
    duelKidTurnRef.current = false;
    st.current = {
      x: startX, y: startY, driftX: startX, driftY: startY, shotX: startX, shotY: startY,
      score: 0, shots: 0, hits: 0, presses: 0, streak: 0,
      moved: false, shotThisRun: false, broadcastFired: false, receiverRan: false, running: false,
      reachedTargets: aimTargets.map(() => false),
      duelWon: false,
    };
    setDuel(null);
    setShadowArrows([]);
    scoreDisp.current = 0;
    setReticle(startX, startY);
    setScore(0);
    setFlash(null);
    setMascot(false);
    setArrows([]);
    setFx(null);
    setReached(aimTargets.map(() => false));
    setSweepId(0);
    startDrift();
  }

  // Plant + score ONE arrow at a frozen (x,y): the single source of truth for "an
  // arrow landed" — the visual (marker + flash), the reward (sound + shake + gold
  // burst + streak), and the bookkeeping (shots/hits). Called once per SPACE press.
  function landArrow(x: number, y: number) {
    const points = scoreAt(x, y, rings);
    const color = colorAt(x, y, rings);
    st.current.shots += 1;
    st.current.shotThisRun = true;
    if (points > 0) {
      st.current.hits += 1;
      st.current.streak += 1;
    } else {
      st.current.streak = 0;
    }
    const streak = st.current.streak;
    setArrows((a) => [...a.slice(-4), { x, y, color: color || "black" }]);
    setFlash({ color: color || "miss", points, streak: points > 0 ? streak : 0 });
    setTimeout(() => setFlash(null), 900);
    // reward feedback
    playArrowThwack();
    if (points > 0) playArcheryHit(color, streak - 1);
    else playArcheryMiss();
    shake(color === "gold" ? 6 : points > 0 ? 3 : 0);
    if (color === "gold") {
      fxId.current += 1;
      const id = fxId.current;
      setFx({ id, gold: true });
      setTimeout(() => setFx((f) => (f && f.id === id ? null : f)), 520);
    }
    return { points, color };
  }

  // ── THE DUEL (winMode "versus"): the kid AIMS, the Shadow SPRAYS. ──
  // Plant one of the Shadow's arrows (violet) at a genuinely-random spot.
  function landShadowArrow(x: number, y: number, color: string) {
    setShadowArrows((a) => [...a, { x, y, color: color || "black" }]);
    playShadowArrow(); // colder, darker than the kid's thwack — the ear hears "theirs"
    shake(2);
  }

  // Best-of-N round loop. Each round: wait for the kid's `roundShots` SPACE presses
  // (their code scores them), then fire the Shadow's `roundShots` REAL random arrows
  // one by one (Math.random, never scripted), compare the two round scores, award a
  // round + a taunt. The kid wins by aiming while the Shadow sprays — skill vs luck.
  async function runDuel() {
    if (!duelCfg) return;
    const { totalRounds, roundShots, shadowSpread } = duelCfg;
    const myGen = genRef.current;
    st.current.running = true;
    let myRounds = 0, shadowRounds = 0, myTotal = 0, shadowTotal = 0;
    setDuel({ round: 0, totalRounds, myRounds, shadowRounds, phase: "kid", myRoundScore: 0, shadowRoundScore: 0, taunt: "", won: null });
    await sleep(600);
    for (let round = 0; round < totalRounds && genRef.current === myGen; round++) {
      // YOUR TURN — the kid presses SPACE roundShots times; their hat scores each
      setShadowArrows([]); setArrows([]);
      setDuel((d) => d && { ...d, round, phase: "kid", myRoundScore: 0, shadowRoundScore: 0, taunt: "" });
      const startScore = st.current.score, startPresses = st.current.presses;
      duelKidTurnRef.current = true; // open the kid's shooting window
      releaseShot(); // never carry a hold across a round boundary
      for (let guard = 0; guard < 2400 && genRef.current === myGen; guard++) {
        if (st.current.presses - startPresses >= roundShots) break;
        await sleep(50);
      }
      duelKidTurnRef.current = false; // close it; the last in-flight shot still settles below
      if (genRef.current !== myGen) return;
      await sleep(450);
      const myRoundScore = Math.max(0, st.current.score - startScore);
      myTotal += myRoundScore;
      setDuel((d) => d && { ...d, myRoundScore });
      // SHADOW'S TURN — genuinely random shots, thunked in one at a time
      setDuel((d) => d && { ...d, phase: "shadow" });
      await sleep(550);
      const shots = shadowRoundShots(roundShots, shadowSpread[Math.min(round, shadowSpread.length - 1)]);
      let shadowRoundScore = 0;
      for (const shot of shots) {
        if (genRef.current !== myGen) return;
        landShadowArrow(shot.x, shot.y, shot.color);
        shadowRoundScore += shot.points;
        setDuel((d) => d && { ...d, shadowRoundScore });
        await sleep(560);
      }
      shadowTotal += shadowRoundScore;
      // COMPARE the round
      let taunt: string;
      if (myRoundScore > shadowRoundScore) { myRounds++; taunt = SHADOW_TAUNTS.kidWon[round % SHADOW_TAUNTS.kidWon.length]; }
      else if (shadowRoundScore > myRoundScore) { shadowRounds++; taunt = SHADOW_TAUNTS.shadowWon[round % SHADOW_TAUNTS.shadowWon.length]; }
      else taunt = "A tie!";
      setDuel((d) => d && { ...d, phase: "roundEnd", myRounds, shadowRounds, taunt });
      await sleep(1900);
      const dec = duelDecided(myRounds, shadowRounds, round + 1, totalRounds, myTotal, shadowTotal);
      if (dec.over) { st.current.duelWon = dec.won; break; }
    }
    if (genRef.current !== myGen) return;
    const won = st.current.duelWon;
    setDuel((d) => d && { ...d, phase: "matchEnd", won });
    if (won) { setMascot(true); playDuelWin(); playHawkScreech(); shake(8); }
    st.current.running = false;
  }

  const handlers: StageHandlers = {
    // required no-ops (StagePreview verbs) so a stray block never errors
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},

    // ── MOTION ──
    glideArrow: async (x: number, y: number) => {
      st.current.moved = true;
      // clamp the destination into the scoring circle so any coordinate (even a
      // corner like 90,90) lands ON the board, not off it.
      const dest = clampToBoard(x, y);
      const fromX = st.current.x, fromY = st.current.y;
      const steps = 14;
      for (let i = 1; i <= steps; i++) {
        setReticle(fromX + ((dest.x - fromX) * i) / steps, fromY + ((dest.y - fromY) * i) / steps);
        await sleep(18);
      }
      markAimTargets(); // light any beacon we glided onto (multi-coord aim)
    },
    nudgeAim: async (dir: string) => {
      st.current.moved = true;
      const step = 20;
      const nx = st.current.x + (dir === "left" ? -step : dir === "right" ? step : 0);
      // y-up: "up" increases y (matches standard coords + the flipped render).
      const ny = st.current.y + (dir === "up" ? step : dir === "down" ? -step : 0);
      const c = clampToBoard(nx, ny);
      setReticle(c.x, c.y);
      markAimTargets();
      await sleep(120);
    },

    // ── VARIABLES ──
    addScore: async (n: number) => {
      st.current.score += Number(n) || 0;
      tweenScore(st.current.score);
      // reward pop: the hawk companion swoops in when points land
      setMascot(true);
      setTimeout(() => setMascot(false), 1100);
      await sleep(120);
    },

    // ── EVENTS ──
    // A program `shoot` block. In the lessons `shoot` only ever runs inside a
    // `when space` hat, so the press already planted the arrow (via onKey); here
    // we only do the win bookkeeping against the frozen shot position.
    shoot: async () => {
      if (!st.current.shotThisRun || st.current.shots === 0) {
        // shoot fired without a press having landed one (defensive) — land it now
        landArrow(st.current.shotX, st.current.shotY);
      }
      // A `shoot` AUTO-SCORES the ring it hit: the events step is `when space ->
      // shoot` with no add_score, so without this the Score badge never moved even
      // though each shot flashed its points. Pure score-mode steps use add_score
      // instead (no shoot block), so there is no double count. The variables step
      // teaches `when SPACE { shoot; add 200 to score }` — it sets shootScores:false
      // so `shoot` DOESN'T auto-score and the explicit add_score is the only score.
      if (config?.shootScores !== false) {
        const pts = scoreAt(st.current.shotX, st.current.shotY, rings);
        if (pts > 0) { st.current.score += pts; tweenScore(st.current.score); }
      }
      await sleep(200);
    },
    // driver: keep the program alive while the kid takes `shots` SPACE presses.
    // Waits on the KEY-PRESS count, not shoot() — the scoring hat may be
    // `if touching → add_score` with no shoot, so counting shoots would hang.
    // Tied to the run generation so Stop / the next Run halts it immediately.
    aimRound: async (shots: number) => {
      // In the Duel, `take shots` starts the best-of-N round loop vs the Shadow.
      if (winMode === "versus" && duelCfg) { await runDuel(); return; }
      const target = Math.max(1, Number(shots) || 1);
      const myGen = genRef.current;
      st.current.running = true;
      const from = st.current.presses;
      // up to ~120s (2400 × 50ms) for the kid to press SPACE `target` times
      for (let guard = 0; guard < 2400 && genRef.current === myGen; guard++) {
        if (st.current.presses - from >= target) break;
        await sleep(50);
      }
      // settle: let the last press's when-space handler (touching + add_score
      // RPCs) finish landing before the flag body ends and getResult reads.
      if (genRef.current === myGen) await sleep(450);
      if (genRef.current === myGen) st.current.running = false;
    },

    // ── CONDITIONALS (ring sensors) ──
    // Read the FROZEN shot position (set at press time), so all four ring checks
    // in one press's if-chain sample the SAME point — deterministic scoring.
    touching: async (color: string) => {
      return colorAt(st.current.shotX, st.current.shotY, rings) === color;
    },

    // ── BROADCAST (hawk + loop flag) ──
    // The SEND: hawk + screech mark the signal going out. The visible skyline
    // payoff belongs to the RECEIVER (lightRooftops below), so a signal with no
    // `when I get` listener is a call that nobody answers — the felt lesson.
    archeryBroadcast: async (_msg: string) => {
      st.current.broadcastFired = true;
      setMascot(true);
      playHawkScreech(); // the signature "call your shot" / finale scream
      setTimeout(() => setMascot(false), 1100);
      await sleep(120);
    },
    // The RECEIVE: a `when I get` body's light-the-rooftops sweeps the skyline
    // beacons alight (winMode "loop" requires this receiver to have run).
    lightRooftops: async () => {
      st.current.receiverRan = true;
      setSweepId((n) => n + 1); // one signal → the rooftop beacons light in sequence
      await sleep(700); // let the cascade play as its own beat before the run ends
    },
  };

  useImperativeHandle(ref, (): ArcheryStageRef => ({
    handlers,
    reset,
    getResult: () =>
      evaluateWin(
        winMode,
        {
          x: drift ? st.current.driftX : st.current.x,
          y: drift ? st.current.driftY : st.current.y,
          score: st.current.score,
          shots: st.current.shots,
          hits: st.current.hits > 0 ? [{ color: "", points: 0 }] : [],
          moved: st.current.moved,
          shotThisRun: st.current.shotThisRun,
          broadcastFired: st.current.broadcastFired,
          receiverRan: st.current.receiverRan,
          reachedTargets: aimTargets.length ? st.current.reachedTargets : undefined,
          duelWon: st.current.duelWon,
        },
        scoreTarget,
      ),
  }));

  // Fire ONE shot — the single input path shared by the SPACE key and the
  // on-screen SHOOT button (tablet parity): count the press, freeze the aim,
  // land ONE arrow, and fire the kid's `when space` hat via AppLabRun.pressKey
  // (so the kid's touching/add_score/shoot read the same frozen shot). The
  // press also advances the aimRound driver (it waits on presses). Routed
  // through a window event so both mount sites work sans ref.
  const fireShot = () => {
    // Refuse a press while the previous shot's hat is still scoring (see
    // shotBusyRef). Dropped rather than queued on purpose: queueing would fire
    // every mashed press and sail past the exact 450/600 targets, whereas a bow
    // simply cannot fire while it is being drawn. The press is NOT counted
    // either - `presses` is what the round drivers wait on, and a shot that
    // never happened must not advance them.
    if (st.current.running && shotBusyRef.current) return;
    st.current.presses += 1;
    // In the Duel, a press only shoots on the kid's turn — an out-of-turn mash
    // while "THE SHADOW FIRES" must NOT plant a kid arrow, flash, or run the
    // scoring hat.
    if (duelCfg && !duelKidTurnRef.current) return;
    if (st.current.running) {
      holdShot();
      // freeze the (possibly drifting) aim so the whole shot scores one ring
      const sx = drift ? st.current.driftX : st.current.x;
      const sy = drift ? st.current.driftY : st.current.y;
      st.current.shotX = sx;
      st.current.shotY = sy;
      landArrow(sx, sy);
      // deterministic ring tour: step the aim to the next position for the NEXT shot
      if (sequence && seqIdx.current < sequence.length - 1) {
        seqIdx.current += 1;
        setReticle(sequence[seqIdx.current].x, sequence[seqIdx.current].y);
      }
    }
    window.dispatchEvent(new CustomEvent("archery:key", { detail: { key: "space" } }));
  };

  // SPACE keypress → fireShot (same guards as ever; the SHOOT button's
  // pointerdown is the one-press-per-tap analogue of the e.repeat filter).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return; // ignore OS key-repeat bursts
      const el = document.activeElement as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || el?.isContentEditable) return; // don't hijack typing
      e.preventDefault(); // SPACE is the game's shoot control (Enter still works for buttons)
      fireShot();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drift]);

  // The worker acks when the kid's `when space` hat for the last press has
  // finished (worker-runtime "keyDone" -> AppLabRun -> this event), releasing
  // the bow for the next shot.
  useEffect(() => {
    const onDone = () => releaseShot();
    window.addEventListener("archery:keydone", onDone);
    return () => {
      window.removeEventListener("archery:keydone", onDone);
      if (busyTimerRef.current) { clearTimeout(busyTimerRef.current); busyTimerRef.current = null; }
    };
  }, []);

  // measure the stage box for responsive target sizing
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    startDrift();
    return () => stopDrift();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drift]);

  // ── render: the target board + reticle + score + hawk ──
  const ringColorHex: Record<string, string> = {
    gold: "#ffd43b",
    red: "#e03131",
    blue: "#1971c2",
    black: "#212529",
  };

  // a landed arrow marker (emoji-free): red impact point + wooden shaft + gold fletch
  const ArrowMark = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" style={{ display: "block" }}>
      <line x1="22" y1="2" x2="11" y2="13" stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M19.5 0.5 L23.5 3.5 L19 5 Z" fill="#f6c445" />
      <circle cx="11" cy="13" r="3.2" fill="#e03131" stroke="#fff" strokeWidth="1.3" />
    </svg>
  );

  // The Shadow's arrow — same silhouette, violet fletch + dark shaft, so it reads
  // instantly as "theirs, not yours" on the shared board.
  const ShadowArrowMark = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" style={{ display: "block" }}>
      <line x1="22" y1="2" x2="11" y2="13" stroke="#2b0a4a" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M19.5 0.5 L23.5 3.5 L19 5 Z" fill="#b197fc" />
      <circle cx="11" cy="13" r="3.2" fill="#7c3aed" stroke="#e9d8fd" strokeWidth="1.3" />
    </svg>
  );

  const flashStreakLabel = flash ? streakLabel(flash.streak) : "";

  return (
    <div ref={rootRef} className="w-full h-full relative select-none overflow-hidden">
      {/* global @keyframes for the hit juice (burst + hawk swoop). The archery
          stage only ever mounts once (the stageType==="archery" branch), and
          React drops this <style> on unmount, so the global names don't leak. */}
      <style>{`
        @keyframes ar-pulse { from { transform: translate(-50%,-50%) scale(.5); opacity:.85 } to { transform: translate(-50%,-50%) scale(1.9); opacity:0 } }
        @keyframes ar-spark { to { transform: translate(var(--dx), var(--dy)) scale(.3); opacity:0 } }
        @keyframes ar-hawk { 0% { transform: translateX(120%) rotate(-14deg); opacity:0 } 35% { opacity:1 } 60% { transform: translateX(-6%) rotate(4deg); opacity:1 } 100% { transform: translateX(0) rotate(0); opacity:1 } }
        @keyframes ar-shadow-land { 0% { transform: translate(-50%,-50%) scale(2.4) rotate(-18deg); opacity:0 } 55% { opacity:1 } 100% { transform: translate(-50%,-50%) scale(1) rotate(0); opacity:1 } }
        @keyframes ar-taunt { 0% { transform: translate(-50%,-50%) scale(.6) rotate(-4deg); opacity:0 } 25% { transform: translate(-50%,-50%) scale(1.05) rotate(2deg); opacity:1 } 85% { opacity:1 } 100% { opacity:0 } }
        @keyframes ar-relight { 0% { opacity:0 } 100% { opacity:.85 } }
        @keyframes ar-beacon { 0% { transform: translate(-50%,-50%) scale(.3); opacity:0 } 45% { transform: translate(-50%,-50%) scale(1.4); opacity:1 } 100% { transform: translate(-50%,-50%) scale(1); opacity:.95 } }
        .ar-shoot {
          background: rgba(8,8,18,.72); color: #ffd43b;
          border: 2.5px solid rgba(255,212,59,.9); border-radius: 9999px;
          box-shadow: 0 4px 14px rgba(0,0,0,.45);
          transition: transform .06s ease-out, background .06s ease-out, color .06s ease-out;
          touch-action: manipulation; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none;
        }
        .ar-shoot:active { background: #ffd43b; color: #1a1400; transform: scale(.93); }
      `}</style>

      {/* painterly neon-rooftop backdrop (same world as the story panels), FULL-BLEED
          (object-cover fills the whole rail like ShootoutStage — no letterbox). The
          center is deliberately clear; the crisp scoring target is drawn on top. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${bgSrc})`,
          backgroundColor: "#a9d7f5", // load-time fallback only
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* SIGNAL SWEEP (broadcasting payoff, S9): one broadcast → the rooftop beacons
          light left-to-right across the skyline. Re-keyed by sweepId so every
          broadcast replays the cascade; the stagger IS "one message, many receivers". */}
      {sweepId > 0 && (
        <div key={sweepId} className="absolute inset-0 z-10 pointer-events-none">
          {[
            { x: 9, y: 34 }, { x: 22, y: 24 }, { x: 35, y: 30 }, { x: 50, y: 20 },
            { x: 65, y: 29 }, { x: 78, y: 23 }, { x: 91, y: 33 },
          ].map((b, i) => (
            <span
              key={i}
              style={{
                position: "absolute", left: `${b.x}%`, top: `${b.y}%`,
                width: 12, height: 12, borderRadius: "50%",
                background: "radial-gradient(circle, #fff6d8 0%, #ffd43b 55%, #ff922b 100%)",
                boxShadow: "0 0 12px 4px rgba(255,212,59,.85)",
                opacity: 0,
                animation: `ar-beacon .5s ease-out ${i * 95}ms both`,
              }}
            />
          ))}
        </div>
      )}

      {/* score badge (emoji-free: a tiny CSS target glyph). Hidden during the Duel —
          the round scoreboard owns the score story there, so this would just crowd it. */}
      {!duel && (
        <div className="absolute top-2 left-2 px-3 py-1.5 rounded-full text-[15px] font-black z-20 flex items-center gap-1.5" style={{ background: "#212529", color: "#ffd43b", boxShadow: "0 4px 12px rgba(0,0,0,.35)" }}>
          <span style={{ width: 16, height: 16, borderRadius: "50%", background: "#e03131", border: "2px solid #fff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#ffd43b" }} />
          </span>
          Score: {score}
        </div>
      )}

      {/* ── THE DUEL vs THE SHADOW — dual scoreboard, turn hand-off, taunt, result ── */}
      {duel && (
        <>
          {/* round scoreboard: YOU ★ [pips]  ·  ROUND n/N  ·  ◉ SHADOW [pips] */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 flex items-stretch gap-3 px-4 py-2 rounded-2xl" style={{ background: "rgba(8,8,18,.85)", boxShadow: "0 6px 18px rgba(0,0,0,.45)" }}>
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5">
                <span style={{ color: "#ffd43b", fontWeight: 900, fontSize: 13, letterSpacing: ".05em" }}>YOU</span>
                <span style={{ color: "#ffd43b", fontSize: 14, lineHeight: 1 }}>★</span>
              </div>
              <div className="flex gap-1 mt-1">
                {Array.from({ length: duel.totalRounds }).map((_, i) => (
                  <span key={i} style={{ width: 9, height: 9, borderRadius: "50%", background: i < duel.myRounds ? "#ffd43b" : "rgba(255,212,59,.20)", boxShadow: i < duel.myRounds ? "0 0 7px #ffd43b" : "none", transition: "background .3s, box-shadow .3s" }} />
                ))}
              </div>
            </div>
            <div className="flex flex-col items-center justify-center px-1" style={{ borderLeft: "1px solid rgba(255,255,255,.12)", borderRight: "1px solid rgba(255,255,255,.12)", paddingLeft: 12, paddingRight: 12 }}>
              <span style={{ color: "#adb5bd", fontWeight: 800, fontSize: 9, letterSpacing: ".1em" }}>ROUND</span>
              <span style={{ color: "#fff", fontWeight: 900, fontSize: 15, lineHeight: 1.1 }}>{Math.min(duel.round + 1, duel.totalRounds)}<span style={{ color: "#868e96", fontSize: 11 }}>/{duel.totalRounds}</span></span>
            </div>
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-1.5">
                <span style={{ color: "#b197fc", fontSize: 14, lineHeight: 1 }}>◉</span>
                <span style={{ color: "#b197fc", fontWeight: 900, fontSize: 13, letterSpacing: ".05em" }}>SHADOW</span>
              </div>
              <div className="flex gap-1 mt-1">
                {Array.from({ length: duel.totalRounds }).map((_, i) => (
                  <span key={i} style={{ width: 9, height: 9, borderRadius: "50%", background: i < duel.shadowRounds ? "#7c3aed" : "rgba(124,58,237,.20)", boxShadow: i < duel.shadowRounds ? "0 0 7px #7c3aed" : "none", transition: "background .3s, box-shadow .3s" }} />
                ))}
              </div>
            </div>
          </div>

          {/* turn indicator */}
          {(duel.phase === "kid" || duel.phase === "shadow") && (
            <div className="absolute top-[66px] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full" style={{ background: duel.phase === "kid" ? "rgba(230,180,20,.94)" : "rgba(124,58,237,.94)", boxShadow: "0 4px 12px rgba(0,0,0,.4)" }}>
              <span style={{ color: duel.phase === "kid" ? "#1a1400" : "#fff", fontWeight: 900, fontSize: 13, letterSpacing: ".02em" }}>
                {duel.phase === "kid" ? "YOUR TURN. Take your shots!" : "THE SHADOW FIRES…"}
              </span>
            </div>
          )}

          {/* live round tally (during the Shadow's turn + at round end) */}
          {(duel.phase === "shadow" || duel.phase === "roundEnd") && (
            <div className="absolute top-[102px] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1 rounded-full text-[13px] font-black" style={{ background: "rgba(8,8,18,.7)" }}>
              <span style={{ color: "#ffd43b" }}>You {duel.myRoundScore}</span>
              <span style={{ color: "#868e96", fontWeight: 700 }}>vs</span>
              <span style={{ color: "#b197fc" }}>Shadow {duel.shadowRoundScore}</span>
            </div>
          )}

          {/* the Shadow's taunt at round end */}
          {duel.phase === "roundEnd" && duel.taunt && (
            <div key={`taunt-${duel.round}`} className="absolute left-1/2 top-[40%] z-30" style={{ transform: "translate(-50%,-50%)", animation: "ar-taunt 1.9s ease-out both" }}>
              <div className="px-4 py-2 rounded-2xl text-center" style={{ background: "rgba(43,10,74,.94)", border: "1.5px solid #7c3aed", boxShadow: "0 6px 20px rgba(124,58,237,.5)" }}>
                <div style={{ color: "#e9d8fd", fontWeight: 900, fontSize: 18 }}>“{duel.taunt}”</div>
                <div style={{ color: "#b197fc", fontWeight: 700, fontSize: 10, letterSpacing: ".08em", marginTop: 1 }}>THE SHADOW</div>
              </div>
            </div>
          )}

          {/* match end — city-relight victory or a friendly replay nudge */}
          {duel.phase === "matchEnd" && (
            <div className="absolute inset-0 z-40 flex items-center justify-center" style={{ background: "rgba(6,6,16,.58)" }}>
              {duel.won && <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 50% 58%, rgba(255,221,102,.55), transparent 62%)", animation: "ar-relight 1.2s ease-out both" }} />}
              <div className="relative text-center px-6 py-5 rounded-3xl mx-4" style={{ background: "rgba(8,8,18,.92)", boxShadow: "0 10px 40px rgba(0,0,0,.6)" }}>
                <div style={{ fontSize: 24, fontWeight: 900, color: duel.won ? "#ffd43b" : "#b197fc", textShadow: "0 2px 10px rgba(0,0,0,.6)" }}>
                  {duel.won ? "THE CITY IS SAVED!" : "THE SHADOW TAKES THIS ONE"}
                </div>
                <div style={{ marginTop: 6, fontSize: 13.5, fontWeight: 700, color: "#dee2e6" }}>
                  {duel.won ? "You out-shot the Shadow. Dawn breaks over the skyline." : "Regroup and run it back. Read every ring."}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* mute toggle (matches the ShootoutStage discipline; sfx is mute-aware) */}
      <button
        type="button"
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        onClick={() => setMutedState(toggleMuted())}
        className="absolute top-2 right-2 z-30 w-8 h-8 rounded-full flex items-center justify-center"
        style={{ background: "rgba(8,8,18,.62)", color: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.35)" }}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" stroke="none" />
          {muted ? (
            <>
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </>
          ) : (
            <>
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M18.5 6a9 9 0 0 1 0 12" />
            </>
          )}
        </svg>
      </button>

      {/* on-screen SHOOT button — tablet parity for SPACE (same fireShot path,
          same guards). Always rendered (desktop kids may tap it too); fires on
          pointerdown, not click, so a tap lands with zero release latency.
          Big kid-friendly hit target (≥56px tall); pressed flash via :active. */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30">
        <button
          type="button"
          aria-label="Shoot"
          className="ar-shoot flex items-center justify-center gap-2 font-black"
          style={{ minWidth: 132, minHeight: 56, padding: "8px 26px", fontSize: 19, letterSpacing: ".06em" }}
          onPointerDown={(e) => {
            e.preventDefault(); // no focus grab, no synthesized click after the tap
            fireShot();
          }}
        >
          {/* tiny target glyph (matches the score badge's emoji-free idiom) */}
          <span style={{ width: 18, height: 18, borderRadius: "50%", background: "#e03131", border: "2px solid #fff", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#ffd43b" }} />
          </span>
          SHOOT
        </button>
      </div>

      {/* the crisp, self-contained scoring target: ground shadow + white rim +
          equal-width rings. Sized in px off the measured box so it stays fully
          visible + consistent on any rail size; centered horizontally, 49% down. */}
      <div
        className="absolute"
        style={{ left: "50%", top: "49%", width: targetPx, height: targetPx, transform: "translate(-50%,-50%)" }}
      >
          {/* soft ground shadow */}
          <div style={{ position: "absolute", left: "50%", top: "101%", width: "78%", height: "13%", transform: "translate(-50%,-50%)", borderRadius: "50%", background: "rgba(0,0,0,.28)", filter: "blur(7px)" }} />
          {/* white rim disc (the target's border), gives the mounted look + depth */}
          <div style={{ position: "absolute", left: "50%", top: "50%", width: "110%", height: "110%", transform: "translate(-50%,-50%)", borderRadius: "50%", background: "#fff", boxShadow: "0 14px 32px rgba(0,0,0,.45)", border: "2px solid rgba(0,0,0,.08)" }} />

          {rings.map((r, i) => {
            const outer = ringOuterRadius(i, rings.length); // 0..BOARD_R
            const sizePct = (outer / BOARD_R) * 100; // diameter as % of board
            const c: CSSProperties = {
              position: "absolute",
              left: "50%",
              top: "50%",
              width: `${sizePct}%`,
              height: `${sizePct}%`,
              transform: "translate(-50%,-50%)",
              borderRadius: "50%",
              background: ringColorHex[r.color] ?? "#adb5bd",
              border: "2.5px solid rgba(255,255,255,.9)",
            };
            return <div key={r.color} style={c} />;
          })}

          {/* multi-coord aim beacons: a glow + (x, y) label the kid must glide onto;
              lights up gold the moment the reticle lands on it (coordinate literacy) */}
          {aimTargets.map((t, i) => (
            <div key={`beacon-${i}`} style={{ position: "absolute", left: `${toPct(t.x)}%`, top: `${toPctY(t.y)}%`, transform: "translate(-50%,-50%)", pointerEvents: "none", textAlign: "center", zIndex: 3 }}>
              <div style={{
                width: 16, height: 16, borderRadius: "50%", margin: "0 auto",
                background: reached[i] ? "#ffe066" : "rgba(255,255,255,.35)",
                border: `2px solid ${reached[i] ? "#fff" : "rgba(255,255,255,.75)"}`,
                boxShadow: reached[i] ? "0 0 14px 4px #ffd43b" : "0 1px 3px rgba(0,0,0,.45)",
                transition: "background .25s, box-shadow .25s",
              }} />
              <div style={{ marginTop: 2, fontSize: 11, fontWeight: 800, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,.85)", whiteSpace: "nowrap" }}>
                ({t.x}, {t.y})
              </div>
            </div>
          ))}

          {/* gold-bullseye burst: an expanding ring + radial sparks */}
          {fx?.gold && (
            <>
              <div style={{ position: "absolute", left: "50%", top: "50%", width: "40%", height: "40%", borderRadius: "50%", border: "4px solid #ffe066", boxShadow: "0 0 18px #ffd43b", animation: "ar-pulse .5s ease-out forwards", pointerEvents: "none" }} />
              {Array.from({ length: 8 }).map((_, i) => {
                const ang = (i / 8) * Math.PI * 2;
                return (
                  <span
                    key={`${fx.id}-${i}`}
                    style={{
                      position: "absolute", left: "50%", top: "50%", width: 7, height: 7, borderRadius: "50%",
                      background: "#ffe066", boxShadow: "0 0 6px #ffd43b", pointerEvents: "none",
                      // custom props consumed by the ar-spark keyframe
                      ["--dx" as string]: `${Math.cos(ang) * 46}px`,
                      ["--dy" as string]: `${Math.sin(ang) * 46}px`,
                      transform: "translate(-50%,-50%)",
                      animation: "ar-spark .5s ease-out forwards",
                    }}
                  />
                );
              })}
            </>
          )}

          {/* landed arrows (emoji-free SVG marker) */}
          {arrows.map((a, i) => (
            <div key={i} style={{ position: "absolute", left: `${toPct(a.x)}%`, top: `${toPctY(a.y)}%`, transform: "translate(-50%,-50%)", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))" }}>
              <ArrowMark />
            </div>
          ))}

          {/* the SHADOW's arrows — violet, thunk in one at a time, visibly scattered
              (genuinely random spray; the contrast with the kid's tight group is the
              felt lesson: skill beats luck). Each pops with a quick land animation. */}
          {shadowArrows.map((a, i) => (
            <div key={`sh-${i}`} style={{ position: "absolute", left: `${toPct(a.x)}%`, top: `${toPctY(a.y)}%`, transform: "translate(-50%,-50%)", animation: "ar-shadow-land .32s cubic-bezier(.2,1.4,.4,1) both", filter: "drop-shadow(0 0 5px rgba(124,58,237,.75))" }}>
              <ShadowArrowMark />
            </div>
          ))}

          {/* the reticle — recolored crosshair; ✛ if it 404s (React-safe fallback) */}
          {reticleBroken ? (
            <span style={{ position: "absolute", left: `${toPct(shownX)}%`, top: `${toPctY(shownY)}%`, transform: "translate(-50%,-50%)", fontSize: "22px", color: "#fff", textShadow: "0 2px 3px rgba(0,0,0,.6)" }}>✛</span>
          ) : (
            <img
              src={reticleSrc}
              alt="aim"
              onError={() => setReticleBroken(true)}
              style={{
                position: "absolute",
                left: `${toPct(shownX)}%`,
                top: `${toPctY(shownY)}%`,
                width: "16%",
                transform: "translate(-50%,-50%)",
                filter: "drop-shadow(0 2px 3px rgba(0,0,0,.5))",
                transition: drift ? "none" : "left .12s linear, top .12s linear",
              }}
            />
          )}
        </div>

        {/* the hit flash (+ streak escalation) */}
        {flash && (
          <div className="absolute top-[49%] left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2 rounded-xl text-center pointer-events-none z-20" style={{ background: "rgba(8,8,18,.72)" }}>
            <div className="text-[20px] font-black" style={{ color: flash.points > 0 ? "#ffd43b" : "#ff8787" }}>
              {flash.points > 0 ? `${flash.color.toUpperCase()}! +${flash.points}` : "MISS!"}
            </div>
            {flashStreakLabel && <div className="text-[13px] font-black" style={{ color: "#ff922b", letterSpacing: ".04em" }}>{flashStreakLabel}</div>}
          </div>
        )}

        {/* the hawk SWOOPS IN and perches on TOP of the target board after a hit
            (a purposeful landing centred over the board, not a random corner pop).
            The outer div positions it on the rim; the inner img plays the swoop. */}
        {mascot && (
          <div
            className="absolute z-20 pointer-events-none"
            style={{
              left: "50%",
              top: `calc(49% - ${Math.round(targetPx * 0.55)}px)`,
              transform: "translate(-50%, -88%)",
              height: Math.round(targetPx * (isHawk ? 0.5 : 0.4)),
            }}
          >
            <img
              src={mascotSrc}
              alt="hawk companion"
              style={{ height: "100%", filter: "drop-shadow(0 5px 8px rgba(0,0,0,.45))", animation: "ar-hawk .55s ease-out" }}
            />
          </div>
        )}
    </div>
  );
});
