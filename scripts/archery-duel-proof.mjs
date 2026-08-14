// Engine-first proof of the DUEL using the SHIP config + the sim logic.
// The config (duel rounds/spread + reticle drift) is READ FROM the lesson JSON
// (the-tallest-tower in archery-game.json) so this proof can never drift out of
// sync with what ships. The kid model is the TIMED kid (lockstep with
// scripts/archery-playtest.mjs): watch the stage's real Lissajous wander and
// fire as it crosses red-or-better, with 0–250ms human reaction slip — the
// taught play ("fire as it crosses gold or red"). Run: node scripts/archery-duel-proof.mjs
import { readFileSync } from "node:fs";

const RINGS = [{ p: 50, c: "black" }, { p: 100, c: "blue" }, { p: 150, c: "red" }, { p: 200, c: "gold" }];
const BOARD_R = 90;
const ro = (i, n) => (BOARD_R * (n - i)) / n;
const ringIdx = (d) => { for (let i = RINGS.length - 1; i >= 0; i--) if (d <= ro(i, RINGS.length)) return i; return -1; };
const scoreAt = (x, y) => { const i = ringIdx(Math.hypot(x, y)); return i >= 0 ? RINGS[i].p : 0; };
const colorAt = (x, y) => { const i = ringIdx(Math.hypot(x, y)); return i >= 0 ? RINGS[i].c : ""; };
const clampBoard = (x, y) => { const d = Math.hypot(x, y); if (d <= BOARD_R || d === 0) return [x, y]; const s = (BOARD_R - 0.5) / d; return [x * s, y * s]; };

// EXACT copy of archerySim.shadowRoundScore
function shadowRoundScore(shots, spread, rng = Math.random) { let s = 0; for (let i = 0; i < shots; i++) { const ang = rng() * Math.PI * 2, r = rng() * spread; let x = Math.cos(ang) * r, y = Math.sin(ang) * r; const d = Math.hypot(x, y); if (d > BOARD_R) { const k = (BOARD_R - 0.5) / d; x *= k; y *= k; } s += scoreAt(x, y); } return s; }
// EXACT copy of archerySim.duelDecided
function duelDecided(mR, sR, rp, tR, mT, sT) { const clinch = Math.floor(tR / 2) + 1; if (mR >= clinch) return { over: true, won: true }; if (sR >= clinch) return { over: true, won: false }; if (rp >= tR) return { over: true, won: mR > sR || (mR === sR && mT >= sT) }; return { over: false, won: false }; }

// kid: aims (0,0), then TIMES each press on the stage's true Lissajous wander —
// offset(t) = (sin(t·1.7), cos(t·1.3)) · drift (ArcheryStage.startDrift), fires
// at the first 16ms frame inside red-or-better (r ≤ 45) with 0–250ms reaction
// slip; 2.5s of patience, then fires as-is. Reads ALL rings → scores every hit.
const lissa = (t, drift) => clampBoard(Math.sin(t * 1.7) * drift, Math.cos(t * 1.3) * drift);
function timedShot(drift) {
  let t = Math.random() * 20 * Math.PI;
  const deadline = t + 2.5;
  while (t < deadline) {
    const [x, y] = lissa(t, drift);
    if (Math.hypot(x, y) <= 45) return lissa(t + Math.random() * 0.25, drift);
    t += 0.016;
  }
  return lissa(deadline, drift);
}
function kidRoundScore(shots, drift, ringLog) {
  let s = 0;
  for (let i = 0; i < shots; i++) {
    const [x, y] = drift ? timedShot(drift) : [0, 0];
    ringLog?.add(colorAt(x, y) || "miss");
    s += scoreAt(x, y);
  }
  return s;
}

// SHIP CONFIG — read from the lesson JSON (single source of truth).
const data = JSON.parse(readFileSync(new URL("../client/src/data/projects/archery-game.json", import.meta.url)));
const cfg = data.tasks.find((t) => t.id === "the-tallest-tower")?.stageConfig ?? {};
const DUEL = cfg.duel;
const KID_DRIFT = cfg.reticle?.drift ?? 0;
if (!DUEL || !KID_DRIFT) { console.error("FAIL — the-tallest-tower duel/drift config missing"); process.exit(1); }

function playMatch(ringLog) {
  let mR = 0, sR = 0, mT = 0, sT = 0, stole = false;
  for (let r = 0; r < DUEL.totalRounds; r++) {
    const k = kidRoundScore(DUEL.roundShots, KID_DRIFT, ringLog), sh = shadowRoundScore(DUEL.roundShots, DUEL.shadowSpread[Math.min(r, DUEL.shadowSpread.length - 1)]);
    mT += k; sT += sh; if (k > sh) mR++; else if (sh > k) { sR++; stole = true; }
    const dec = duelDecided(mR, sR, r + 1, DUEL.totalRounds, mT, sT); if (dec.over) return { won: dec.won, stole, rounds: r + 1 };
  }
  return { won: mR > sR || (mR === sR && mT >= sT), stole, rounds: DUEL.totalRounds };
}
const N = 100000; let win = 0, steal = 0, shTotSum = 0, shMax = 0;
const kidRings = new Set();
for (let i = 0; i < N; i++) { const m = playMatch(kidRings); if (m.won) win++; if (m.stole) steal++; }
// bound check: shadow single-round stats at the WIDEST spread
for (let i = 0; i < 20000; i++) { const s = shadowRoundScore(DUEL.roundShots, DUEL.shadowSpread[0]); shTotSum += s; if (s > shMax) shMax = s; }
// D6b ring coverage: the wander must VISIT all four rings within one full
// Lissajous period (20π ≈ 63 s), so every if-branch of the taught solution is live.
const seen = new Set(); let maxD = 0;
for (let t = 0; t <= 20 * Math.PI; t += 0.016) { const [x, y] = lissa(t, KID_DRIFT); const c = colorAt(x, y); if (c) seen.add(c); maxD = Math.max(maxD, Math.hypot(x, y)); }
const RING_NAMES = ["gold", "red", "blue", "black"];
const coverOk = RING_NAMES.every((c) => seen.has(c)) && RING_NAMES.every((c) => kidRings.has(c));

console.log("DUEL config (from archery-game.json):", JSON.stringify(DUEL), "kidDrift", KID_DRIFT);
console.log(`kid wins the MATCH: ${(win / N * 100).toFixed(1)}%  (target >=95%)`);
console.log(`Shadow steals >=1 round (tension): ${(steal / N * 100).toFixed(0)}%`);
console.log(`Shadow round score (spread ${DUEL.shadowSpread[0]}): avg ${(shTotSum / 20000).toFixed(0)}, max ${shMax} (bounded, ${DUEL.roundShots} shots x 200 max = ${DUEL.roundShots * 200})`);
console.log(`ring coverage: wander visits [${[...seen].sort().join(",")}] max dist ${maxD.toFixed(1)}; kid shots hit [${[...kidRings].sort().join(",")}] ${coverOk ? "✓ all four rings live" : "✗ MISSING RINGS"}`);
const pass = win / N >= 0.95 && coverOk;
console.log(pass ? "\nPASS — kid reliably wins by skill; Shadow genuinely random + bounded; all four if-branches live ✓" : "\nFAIL — retune");
process.exit(pass ? 0 : 1);
