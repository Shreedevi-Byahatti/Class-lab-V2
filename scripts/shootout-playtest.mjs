/**
 * shootout-playtest — headless forcing gate for the "World Cup: Penalty Shootout"
 * stage. Proves each Act-1 puzzle is solvable AND uncheatable BEFORE it ships (the
 * same discipline as the maze-generator skill / nest-check), with NO DB/AI/browser.
 *
 * SINGLE SOURCE OF TRUTH: it imports the REAL `shootoutSim.ts` the on-screen stage
 * runs — Node (v22.18+/v23.6+/v24) strips the TS types natively — so the harness
 * and the live scoreboard run the exact same shot/score/win code.
 *
 * HALT-ON-WIN fidelity: in the live game the worker halts the instant the board
 * wins — after each `shoot` it checks `stage.isSolved?.()` and posts {type:"stop"}
 * (worker.ts), the runtime rejects pending RPCs with Error("STOP"), so the winning
 * shot's mutation lands but every LATER block is skipped. Only `shoot` can flip the
 * win, so ONLY `shoot` halts here; `setAim/setPower/changePower` never do.
 *
 * WHAT THIS PROVES (per the P1 contract §F): the deterministic keeper means a shot
 * scores only inside the power band AND out-aiming the covered lane. There is no
 * write block, so — unlike pitch — there is no sim-blind boundary for L1-L3; the
 * one static-only gate (L3 change-vs-unrolled) is proven by shootout-toolbox-check.
 *
 * Run:  node scripts/shootout-playtest.mjs
 */

import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { createShootoutSim } from "../client/src/lib/blockly/stages/shootoutSim.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
export const SHOOTOUT_SIM_PATH = resolve(
  HERE,
  "../client/src/lib/blockly/stages/shootoutSim.ts",
);

const STOP = "STOP";

/**
 * Run one student program against a fresh shootout.
 * @param {(rt: object) => (void | Promise<void>)} programFn
 * @param {object} config - a ShootoutConfig
 */
export async function runProgram(programFn, config = {}) {
  const sim = createShootoutSim(config);
  // Only `shoot` can flip the win → only `shoot` halts (worker halt-on-win).
  const haltIfWon = () => {
    if (sim.won) throw new Error(STOP);
  };
  const rt = {
    setAim: async (dir) => {
      sim.setAim(dir);
    },
    setPower: async (n) => {
      sim.setPower(n);
    },
    changePower: async (n) => {
      sim.changePower(n);
    },
    shoot: async () => {
      sim.shoot();
      haltIfWon();
    },
    // reporters (defined for P2/P3; a program may read them) — plain sync reads:
    myScore: () => sim.myScore,
    rivalScore: () => sim.rivalScore,
    round: () => sim.round,
    saves: () => sim.saves,
    power: () => sim.power,
    // no-op stubs for any stray verbs:
    say: async () => {},
    wait: async () => {},
  };

  let error = null;
  let halted = false;
  try {
    await programFn(rt);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg === STOP) halted = true;
    else error = msg;
  }

  return {
    myScore: sim.myScore,
    rivalScore: sim.rivalScore,
    round: sim.round,
    won: sim.won,
    matchOver: sim.matchOver,
    forcingSatisfied: sim.forcingSatisfied(),
    halted,
    error,
  };
}

// ── Lesson configs (must stay in lockstep with world-cup-penalties.json §D) ──
const L1 = { winMode: "tally", goalTarget: 3, keeper: { cover: "none", minPower: 4, maxPower: 10 } };
const L2 = { winMode: "tally", goalTarget: 3, keeper: { cover: "centre", minPower: 4, maxPower: 9 } };
const L3 = { winMode: "tally", goalTarget: 3, keeper: { cover: "centre", minPower: 3, maxPower: 5, climb: 2 } };
const L4 = {
  winMode: "shootout", totalRounds: 5,
  keeper: { cover: "centre", minPower: 4, maxPower: 9 },
  rivalPlan: [true, true, true, false, false],
  suddenDeath: true, rivalSuddenDeathScores: false,
};
// A regulation TIE that goes to sudden death (proves the SD branch — finding #18).
const TIE = {
  winMode: "shootout", totalRounds: 3,
  keeper: { cover: "centre", minPower: 4, maxPower: 9 },
  rivalPlan: [true, true, true],
  suddenDeath: true, rivalSuddenDeathScores: false,
};

const AIMS = ["left", "centre", "right"];

// ── Self-check ─────────────────────────────────────────────────────────────
async function selfCheck() {
  let failures = 0;
  const check = (label, cond) => {
    const ok = !!cond;
    console.log(`${ok ? "  ✓" : "  ✗"} ${label}`);
    if (!ok) failures++;
  };

  // ── L1 · SET a number. Open goal (cover none): win iff power in [4,10]. ──
  console.log("\nL1 · first-firm-shot (SET power; open goal, band [4,10])");
  const l1 = await runProgram(async (rt) => {
    await rt.setPower(6);
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, L1);
  check("intended (set power 6; ×3 shoot) → 3 goals + forced", l1.myScore === 3 && l1.forcingSatisfied);
  const l1noPower = await runProgram(async (rt) => {
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, L1);
  check("cheat: never set power → 0 goals, NOT forced", l1noPower.myScore === 0 && !l1noPower.forcingSatisfied);
  {
    let bandOk = true;
    for (let p = 0; p <= 10; p++) {
      for (const a of AIMS) {
        const r = await runProgram(async (rt) => {
          await rt.setAim(a);
          await rt.setPower(p);
          for (let i = 0; i < 3; i++) await rt.shoot();
        }, L1);
        const shouldWin = p >= 4; // maxPower 10 = no miss ceiling; aim irrelevant (cover none)
        if (r.forcingSatisfied !== shouldWin) bandOk = false;
      }
    }
    check("sweep aim×power: forced iff power ∈ [4,10] (aim irrelevant)", bandOk);
  }

  // ── L2 · SET an enum. Keeper covers centre, band [4,9]. ──
  console.log("\nL2 · place-it-past-the-keeper (SET aim; keeper centre, band [4,9])");
  const l2 = await runProgram(async (rt) => {
    await rt.setPower(6);
    await rt.setAim("left");
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, L2);
  check("intended (power 6; aim left; ×3 shoot) → 3 goals + forced", l2.myScore === 3 && l2.forcingSatisfied);
  {
    let ok = true;
    for (let p = 0; p <= 10; p++) {
      for (const a of AIMS) {
        const r = await runProgram(async (rt) => {
          await rt.setAim(a);
          await rt.setPower(p);
          for (let i = 0; i < 3; i++) await rt.shoot();
        }, L2);
        const shouldWin = a !== "centre" && p >= 4 && p <= 9;
        if (r.forcingSatisfied !== shouldWin) ok = false;
      }
    }
    check("sweep aim×power: forced iff (aim≠centre ∧ power ∈ [4,9])", ok);
  }

  // ── L3 · CHANGE a number. Band climbs +2: [3,5],[5,7],[7,9]. ──
  console.log("\nL3 · raise-your-game (CHANGE power; climbing band)");
  const l3 = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(3);
    for (let i = 0; i < 3; i++) {
      await rt.shoot();
      await rt.changePower(2);
    }
  }, L3);
  check("intended (power 3; ×3 [shoot; change +2]) → 3 goals + forced", l3.myScore === 3 && l3.forcingSatisfied);
  {
    let noFixedWins = true;
    for (let k = 0; k <= 10; k++) {
      const r = await runProgram(async (rt) => {
        await rt.setAim("left"); // off-centre, so the BAND (not the lane) is what fails
        await rt.setPower(k);
        for (let i = 0; i < 3; i++) await rt.shoot();
      }, L3);
      if (r.myScore >= 3 || r.forcingSatisfied) noFixedWins = false;
    }
    check("cheat sweep: NO fixed power (0..10) clears all three climbing bands", noFixedWins);
  }

  // ── L4 · COMBINE + best-of-5 vs a deterministic rival (scores 3/5). ──
  console.log("\nL4 · qualify (best-of-5; keeper centre, rival 3/5)");
  const l4 = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(6);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("intended (aim left; power 6; ×5 shoot) → won + forced", l4.won && l4.forcingSatisfied);
  check("  → final my 5, rival 3", l4.myScore === 5 && l4.rivalScore === 3);
  const l4centre = await runProgram(async (rt) => {
    await rt.setAim("centre");
    await rt.setPower(6);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("cheat: centre aim → keeper saves all → LOSS (not won)", !l4centre.won && l4centre.matchOver);
  const l4soft = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(3);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("cheat: soft power (3) → saves → LOSS", !l4soft.won && l4soft.matchOver);
  const l4hard = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(10);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("cheat: over-power (10) → miss → LOSS", !l4hard.won && l4hard.matchOver);

  // ── Sudden death branch (sim-only; finding #18) ──
  console.log("\nSudden death (regulation tie → SD kick wins)");
  const tie = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(6);
    for (let i = 0; i < 3; i++) await rt.shoot(); // 3–3 → SD
    await rt.setAim("right");
    await rt.shoot(); // varied SD kick, scores
  }, TIE);
  check("tie 3–3 → sudden death engages, SD goal → won + forced", tie.won && tie.forcingSatisfied);

  console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
  return failures;
}

selfCheck().then((f) => process.exit(f === 0 ? 0 : 1));
