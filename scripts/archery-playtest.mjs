// Headless winnability playtest for "Hawkeye: The Origin" (archery lesson).
// Reads each build step's stageConfig + solutionBlocks from archery-game.json,
// interprets the Blockly solution against a faithful model of the ArcheryStage
// handlers + archerySim scoring/win logic, and reports WIN/LOSE per step.
// The duel models the KID'S TIMING on the stage's real Lissajous wander (see
// timedShot) — pressing at uniformly random phases is NOT how the game is
// played once the drift is wide enough for blue/black to exist. Also proves
// D6b ring coverage: the wander + the kid's landed shots must visit all four
// rings, so no if-branch in the taught solution is dead.
// Run: node scripts/archery-playtest.mjs
import { readFileSync } from "node:fs";

// ── archerySim logic (kept in lockstep with client/.../archerySim.ts) ──
const DEFAULT_RINGS = [
  { points: 50, color: "black" }, { points: 100, color: "blue" },
  { points: 150, color: "red" }, { points: 200, color: "gold" },
];
const BOARD_R = 90;
const ringOuterRadius = (i, n) => (BOARD_R * (n - i)) / n;
const ringIndexAt = (d, r = DEFAULT_RINGS) => { for (let i = r.length - 1; i >= 0; i--) if (d <= ringOuterRadius(i, r.length)) return i; return -1; };
const dist = (x, y) => Math.hypot(x, y);
const scoreAt = (x, y) => { const i = ringIndexAt(dist(x, y)); return i >= 0 ? DEFAULT_RINGS[i].points : 0; };
const colorAt = (x, y) => { const i = ringIndexAt(dist(x, y)); return i >= 0 ? DEFAULT_RINGS[i].color : ""; };
function evaluateWin(mode, s, target = 200) {
  switch (mode) {
    case "aim":
      if (s.reachedTargets && s.reachedTargets.length) return s.moved && s.reachedTargets.every(Boolean) ? "win" : "unforced";
      return s.moved && dist(s.x, s.y) <= BOARD_R ? "win" : "unforced";
    case "shoot": return s.shotThisRun && s.hits > 0 ? "win" : "unforced";
    // loop: the broadcast went out AND a `when I get` receiver visibly answered
    // (light-the-rooftops) AND the kid scored — lockstep with archerySim.ts.
    case "loop": return s.broadcastFired && s.receiverRan && s.score > 0 ? "win" : "unforced";
    case "versus": return s.duelWon ? "win" : "unforced";
    default: return s.score >= target ? "win" : "unforced";
  }
}

// ── Duel model (mirrors archerySim shadowRoundShots + duelDecided) ──
function shadowRoundShots(shots, spread) {
  let total = 0;
  for (let i = 0; i < shots; i++) {
    const ang = Math.random() * 6.283, r = Math.random() * spread;
    let x = Math.cos(ang) * r, y = Math.sin(ang) * r;
    const d = Math.hypot(x, y);
    if (d > BOARD_R) { const k = (BOARD_R - 0.5) / d; x *= k; y *= k; }
    total += scoreAt(x, y);
  }
  return total;
}
function duelDecided(myR, shR, played, total, myT, shT) {
  const clinch = Math.floor(total / 2) + 1;
  if (myR >= clinch) return { over: true, won: true };
  if (shR >= clinch) return { over: true, won: false };
  if (played >= total) return { over: true, won: myR > shR || (myR === shR && myT >= shT) };
  return { over: false, won: false };
}

// ── Blockly-solution interpreter over a modeled ArcheryStage ──
const clamp = (v) => Math.max(-BOARD_R, Math.min(BOARD_R, v));
// radial clamp matching ArcheryStage.clampToBoard (drift/aim can't fly off-board)
function clampBoard(x, y) { const d = Math.hypot(x, y); if (d <= BOARD_R || d === 0) return [x, y]; const s = (BOARD_R - 0.5) / d; return [x * s, y * s]; }
const numOf = (inp) => {
  const blk = inp?.block;
  if (blk?.type === "archery_pick_random") { // random reporter: a fresh value per read
    const lo = Number(blk.inputs?.MIN?.shadow?.fields?.NUM ?? -80);
    const hi = Number(blk.inputs?.MAX?.shadow?.fields?.NUM ?? 80);
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
  }
  return Number(inp?.shadow?.fields?.NUM ?? inp?.block?.fields?.NUM ?? 0);
};

function findTop(sb, type) { return (sb?.blocks?.blocks ?? []).find((b) => b.type === type); }
function findTops(sb, type) { return (sb?.blocks?.blocks ?? []).filter((b) => b.type === type); }

// walk the flag stack: apply glide (sets base aim) and read take_shots (N presses)
function markTargets(st) {
  if (!st.aimTargets) return;
  st.aimTargets.forEach((t, i) => { if (Math.hypot(st.x - t.x, st.y - t.y) <= (t.tol ?? 12)) st.reachedTargets[i] = true; });
}
function runFlag(flag, st) {
  let n = 0, b = flag?.next?.block;
  while (b) {
    if (b.type === "archery_glide") { [st.x, st.y] = clampBoard(numOf(b.inputs?.X), numOf(b.inputs?.Y)); st.moved = true; markTargets(st); }
    else if (b.type === "archery_add_score") st.score += numOf(b.inputs?.N);
    else if (b.type === "archery_take_shots") n = Number(b.fields?.N ?? 1) || 1;
    else if (b.type === "archery_shoot") resolve(st);
    b = b.next?.block;
  }
  return n;
}
function evalBool(block, st) {
  if (block?.type === "archery_touching") return colorAt(st.sx, st.sy) === block.fields?.RING;
  return false;
}
function resolve(st) { const p = scoreAt(st.sx, st.sy); st.shots++; st.shotThisRun = true; if (p > 0) st.hits++; }
function execBody(head, st) {
  let b = head;
  while (b) {
    if (b.type === "archery_add_score") st.score += numOf(b.inputs?.N);
    else if (b.type === "archery_shoot") resolve(st);
    else if (b.type === "archery_broadcast") {
      st.broadcastFired = true;
      // fire every matching `when I get` receiver body — message passing,
      // mirroring worker-runtime.broadcastArchery → registerWhen handlers.
      const msg = b.fields?.MSG ?? "hit";
      for (const r of st.receivers ?? []) if ((r.fields?.MSG ?? "hit") === msg) execBody(r.inputs?.DO?.block, st);
    }
    else if (b.type === "archery_light_rooftops") st.receiverRan = true; // the receiver's visible payoff
    else if (b.type === "controls_if") { if (evalBool(b.inputs?.IF0?.block, st)) execBody(b.inputs?.DO0?.block, st); }
    // a glide INSIDE when-space re-aims for the NEXT press (the shot is already frozen
    // at st.sx/sy this press; the next press reads the new st.x/y). pick_random re-rolls.
    else if (b.type === "archery_glide") { [st.x, st.y] = clampBoard(numOf(b.inputs?.X), numOf(b.inputs?.Y)); st.moved = true; }
    b = b.next?.block;
  }
}

// ── The stage's REAL drift path + the TIMED duel kid ─────────────────────────
// ArcheryStage.startDrift wanders the aim on a Lissajous around the base aim:
// offset(t) = (sin(t·1.7), cos(t·1.3)) · drift, clamped onto the board. The kid
// SEES this and fires by TIMING (the taught play: "fire as it crosses gold or
// red") — so the duel model walks the true curve in 16ms frames from a random
// phase and fires at the first frame inside red-or-better (r ≤ 45), with
// 0–250ms of human reaction slip (the aim keeps moving after the eye says
// "now"; mistimed shots land blue/black — exactly why the taught solution
// wires an if for EVERY ring). Out of patience (2.5s, no window) → fire as-is.
const lissa = (t, drift, bx, by) => clampBoard(bx + Math.sin(t * 1.7) * drift, by + Math.cos(t * 1.3) * drift);
function timedShot(drift, bx, by) {
  let t = Math.random() * 20 * Math.PI; // random phase within the full 62.8s period
  const deadline = t + 2.5;
  while (t < deadline) {
    const [x, y] = lissa(t, drift, bx, by);
    if (Math.hypot(x, y) <= 45) return lissa(t + Math.random() * 0.25, drift, bx, by);
    t += 0.016;
  }
  return lissa(deadline, drift, bx, by);
}

// one playthrough: naive kid pressing SPACE at random drift phases
function play(step) {
  const cfg = step.stageConfig ?? {};
  const seq = cfg.reticle?.sequence ?? null; // deterministic aim tour (gold→red→blue)
  const drift = seq ? 0 : (cfg.reticle?.drift ?? 0);
  // honor the configured reticle start (matches ArcheryStage: sequence[0] ?? startX ?? -60)
  const sx0 = seq ? seq[0].x : (cfg.reticle?.startX ?? -60), sy0 = seq ? seq[0].y : (cfg.reticle?.startY ?? -60);
  const st = { x: sx0, y: sy0, sx: sx0, sy: sy0, score: 0, shots: 0, hits: 0, moved: false, shotThisRun: false, broadcastFired: false, receiverRan: false,
    aimTargets: cfg.aimTargets, reachedTargets: (cfg.aimTargets ?? []).map(() => false) };
  const sb = step.solutionBlocks;
  const flag = findTop(sb, "event_when_flag_clicked");
  const hats = findTops(sb, "archery_when_space");
  st.receivers = findTops(sb, "archery_when_get"); // `when I get` hats (fired by broadcast)
  const N = flag ? runFlag(flag, st) : 0;
  // set shown pos = aim (+ optional flag-side shoots already used st.x/y as sx? use aim)
  const presses = Math.max(N, hats.length ? 1 : 0);
  for (let i = 0; i < presses; i++) {
    if (seq) { const p = seq[Math.min(i, seq.length - 1)]; st.sx = p.x; st.sy = p.y; } // shot i lands on tour point i
    else if (drift) { const a = Math.random() * 6.283, b = Math.random() * 6.283; [st.sx, st.sy] = clampBoard(st.x + Math.sin(a) * drift, st.y + Math.cos(b) * drift); }
    else { st.sx = st.x; st.sy = st.y; }
    for (const h of hats) execBody(h.inputs?.DO?.block, st);
  }
  const winSt = { ...st, x: (drift || seq) ? st.sx : st.x, y: (drift || seq) ? st.sy : st.y };
  return evaluateWin(cfg.winMode ?? "score", winSt, cfg.scoreTarget ?? 200) === "win";
}

// The Duel (winMode "versus"): actually run the best-of-N vs the RANDOM Shadow —
// the kid aims/reads rings each round, the Shadow sprays. Returns duelWon so the
// "PASS" reflects real duel winnability (target >=95%), not just "the kid scores".
function playDuel(step, kidRingLog) {
  const cfg = step.stageConfig ?? {}, duel = cfg.duel;
  const drift = cfg.reticle?.drift ?? 0;
  const sx0 = cfg.reticle?.startX ?? -60, sy0 = cfg.reticle?.startY ?? -60;
  const st = { x: sx0, y: sy0, sx: sx0, sy: sy0, score: 0, shots: 0, hits: 0, moved: false, shotThisRun: false, broadcastFired: false, receiverRan: false, aimTargets: cfg.aimTargets, reachedTargets: [] };
  const sb = step.solutionBlocks;
  const flag = findTop(sb, "event_when_flag_clicked");
  const hats = findTops(sb, "archery_when_space");
  st.receivers = findTops(sb, "archery_when_get");
  if (flag) runFlag(flag, st); // glide sets the base aim (centre)
  let myRounds = 0, shadowRounds = 0, myTotal = 0, shadowTotal = 0;
  for (let round = 0; round < duel.totalRounds; round++) {
    const before = st.score;
    for (let s = 0; s < duel.roundShots; s++) {
      if (drift) [st.sx, st.sy] = timedShot(drift, st.x, st.y); // the timed kid rides the real wander
      else { st.sx = st.x; st.sy = st.y; }
      kidRingLog?.add(colorAt(st.sx, st.sy) || "miss");
      for (const h of hats) execBody(h.inputs?.DO?.block, st);
    }
    const myRoundScore = st.score - before;
    const spread = duel.shadowSpread[Math.min(round, duel.shadowSpread.length - 1)];
    const shadowScore = shadowRoundShots(duel.roundShots, spread);
    myTotal += myRoundScore; shadowTotal += shadowScore;
    if (myRoundScore > shadowScore) myRounds++; else if (shadowScore > myRoundScore) shadowRounds++;
    const dec = duelDecided(myRounds, shadowRounds, round + 1, duel.totalRounds, myTotal, shadowTotal);
    if (dec.over) { st.duelWon = dec.won; break; }
  }
  return !!st.duelWon;
}

const data = JSON.parse(readFileSync(new URL("../client/src/data/projects/archery-game.json", import.meta.url)));
const steps = data.tasks.filter((t) => t.stageType === "archery");
let allOk = true;
let duelKidRings = null; // rings the kid's shots hit across the duel runs (coverage proof)
console.log("step                     winMode  target drift  shots  win%  (versus/challenge: 2000+ runs, >=95/80%; else =100%)");
for (const s of steps) {
  const cfg = s.stageConfig ?? {};
  const drift = cfg.reticle?.drift ?? 0;
  if (!s.solutionBlocks) { console.log(`${s.id.padEnd(24)} NO solutionBlocks`); allOk = false; continue; }
  const isVersus = cfg.winMode === "versus";
  // A step is RANDOM if the aim drifts or the solution rolls pick_random — those need
  // many runs. `challenge:true` steps are deliberately sub-100% ("slightly challenging",
  // like the Duel); everything else must be 100%-winnable with the taught solution.
  const usesRandom = drift > 0 || JSON.stringify(s.solutionBlocks).includes("archery_pick_random");
  const runs = isVersus ? 2000 : usesRandom ? 4000 : 1;
  const kidRings = isVersus ? new Set() : null; // rings the kid's own shots hit across all duel runs
  let wins = 0; for (let i = 0; i < runs; i++) if ((isVersus ? playDuel : play)(s, kidRings)) wins++;
  const pct = Math.round((wins / runs) * 100);
  const ok = isVersus ? pct >= 95 : cfg.challenge ? pct >= 80 : pct === 100;
  if (!ok) allOk = false;
  if (kidRings) duelKidRings = kidRings;
  const n = findTop(s.solutionBlocks, "event_when_flag_clicked")?.next ? "y" : (findTops(s.solutionBlocks, "archery_when_space").length ? "hat" : "?");
  console.log(`${s.id.padEnd(24)} ${(cfg.winMode ?? "score").padEnd(7)} ${String(cfg.scoreTarget ?? "-").padStart(6)} ${String(drift).padStart(5)} ${String(n).padStart(6)}  ${pct}%   ${ok ? "PASS" : "FAIL <<<"}`);
}

// ── D6b ring-coverage proof (any step whose reticle DRIFTS) ──────────────────
// (a) The WANDER itself: walk the stage's exact Lissajous around the solution's
//     base aim for one full common period (20π ≈ 63 s — inside a single duel's
//     play window) and require the drifting aim to VISIT all four rings, so
//     every if-branch the taught solution wires is genuinely reachable.
// (b) The kid's LANDED shots across the simulated duels must also cover all
//     four rings (timing lands gold/red; reaction slip lands blue/black).
const RING_NAMES = ["gold", "red", "blue", "black"];
for (const s of steps) {
  const cfg = s.stageConfig ?? {};
  const drift = cfg.reticle?.drift ?? 0;
  if (!(drift > 0) || !s.solutionBlocks) continue;
  const st0 = { x: cfg.reticle?.startX ?? -60, y: cfg.reticle?.startY ?? -60, sx: 0, sy: 0, score: 0, shots: 0, hits: 0, moved: false, shotThisRun: false, broadcastFired: false, receiverRan: false, reachedTargets: [] };
  const flag = findTop(s.solutionBlocks, "event_when_flag_clicked");
  if (flag) runFlag(flag, st0); // park the base aim where the solution glides it
  const seen = new Set(); let maxD = 0;
  for (let t = 0; t <= 20 * Math.PI; t += 0.016) {
    const [x, y] = lissa(t, drift, st0.x, st0.y);
    const c = colorAt(x, y); if (c) seen.add(c);
    maxD = Math.max(maxD, Math.hypot(x, y));
  }
  const wanderOk = RING_NAMES.every((c) => seen.has(c));
  const shotsOk = s.id === "the-tallest-tower" && duelKidRings ? RING_NAMES.every((c) => duelKidRings.has(c)) : true;
  if (!wanderOk || !shotsOk) allOk = false;
  console.log(`\nring coverage (${s.id}, drift ${drift}, base ${st0.x},${st0.y}):`);
  console.log(`  wander visits [${[...seen].sort().join(",")}] max dist ${maxD.toFixed(1)}  ${wanderOk ? "✓ all four rings reachable" : "✗ MISSING RINGS <<<"}`);
  if (s.id === "the-tallest-tower" && duelKidRings)
    console.log(`  kid shots across 2000 duels hit [${[...duelKidRings].sort().join(",")}]  ${shotsOk ? "✓ every wired if-branch fires" : "✗ DEAD IF-BRANCH <<<"}`);
}
// Debug-step self-proof: the SEEDED buggy program MUST lose, or the fix isn't required.
const dbg = data.tasks.find((t) => t.id === "the-turret-misfires");
if (dbg?.starterBlocks) {
  const buggyWins = play({ ...dbg, solutionBlocks: dbg.starterBlocks });
  const fixedWins = play(dbg);
  const ok = !buggyWins && fixedWins;
  console.log(`\nDEBUG self-proof (the-turret-misfires): buggy starter -> ${buggyWins ? "WON" : "LOST"}, fixed -> ${fixedWins ? "WON" : "LOST"}  ${ok ? "✓ (fix is required)" : "✗"}`);
  if (!ok) allOk = false;
}

console.log("\n" + (allOk ? "ALL STEPS WINNABLE ✓" : "SOME STEPS BROKEN ✗"));
process.exit(allOk ? 0 : 1);
