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
    // (C2) student-created variable write — the worker's setVar scope fn mirrors
    // to the stage which calls the REAL sim.setVar; here we call it directly.
    setVar: async (name, value) => {
      sim.setVar(name, value);
    },
    changePower: async (n) => {
      sim.changePower(n);
    },
    shoot: async () => {
      sim.shoot();
      haltIfWon();
    },
    liftCup: async () => {
      sim.liftCup();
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
    livesLeft: sim.livesLeft,
    forcingSatisfied: sim.forcingSatisfied(),
    halted,
    error,
  };
}

// ── Lesson configs (must stay in lockstep with world-cup-penalties.json §D) ──
const L1 = { winMode: "tally", goalTarget: 1, keeper: { cover: "none", minPower: 2, maxPower: 5 }, variableSlots: ["power"] };
const L3 = { winMode: "tally", goalTarget: 3, keeper: { cover: "centre", minPower: 1, maxPower: 2, climb: 1 } };
const L4 = {
  winMode: "shootout", totalRounds: 5,
  keeper: { cover: "centre", minPower: 2, maxPower: 4 },
  rivalPlan: [true, true, true, false, false],
  suddenDeath: true, rivalSuddenDeathScores: false,
};
// A regulation TIE that goes to sudden death (proves the SD branch — finding #18).
const TIE = {
  winMode: "shootout", totalRounds: 3,
  keeper: { cover: "centre", minPower: 2, maxPower: 4 },
  rivalPlan: [true, true, true],
  suddenDeath: true, rivalSuddenDeathScores: false,
};

const AIMS = ["left", "centre", "right"];

// ── P2 event runtime mirror (the bus + driver live in worker-runtime.ts; here we
// re-implement the identical ~25 lines and drive the REAL sim's new methods, so
// the sim stays the single source of truth — same discipline as halt-on-win). ──
function makeEventRt(sim) {
  const when = new Map();
  let driverRounds = 0; // (SD-termination gate) how many rounds the driver ran
  const registerWhen = (m, fn) => {
    const a = when.get(m) ?? [];
    a.push(fn);
    when.set(m, a);
  };
  const rt = {
    setAim: async (d) => sim.setAim(d),
    setPower: async (n) => sim.setPower(n),
    changePower: async (n) => sim.changePower(n),
    feint: async (d) => sim.feint(d),
    keeperDiving: async (lane) => sim.keeperDiving(lane), // (Act 3) read sensor
    defenderBlocking: async (lane) => sim.defenderBlocking(lane), // (game) read the defender
    shoot: async () => {
      sim.shoot();
      if (sim.won) throw new Error(STOP); // halt-on-win
    },
    broadcast: async (m) => {
      sim.enterReceiver(m);
      try {
        for (const h of when.get(m) ?? []) await h();
      } finally {
        sim.exitReceiver(m);
      }
    },
    playShootout: async () => {
      for (let g = 0; g < 64; g++) {
        const { message, done } = sim.beginRound();
        if (done) break;
        driverRounds = g + 1;
        for (const h of when.get(message) ?? []) await h();
        if (sim.endRound().over) break;
      }
    },
  };
  return { rt, registerWhen, getRounds: () => driverRounds };
}

// Run an Act-2 program: `flag(rt, reg)` is the flag-hat body (registers its when
// handlers, then calls playShootout). Returns the sim result after halt-on-win.
async function runEvent(flag, config) {
  const sim = createShootoutSim(config);
  const { rt, registerWhen, getRounds } = makeEventRt(sim);
  try {
    await flag(rt, registerWhen);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg !== STOP) throw e;
  }
  return {
    myScore: sim.myScore,
    rivalScore: sim.rivalScore,
    won: sim.won,
    matchOver: sim.matchOver,
    inSuddenDeath: sim.inSuddenDeath,
    livesLeft: sim.livesLeft,
    driverRounds: getRounds(),
    forcingSatisfied: sim.forcingSatisfied(),
  };
}

// ── Act-2 (event) lesson configs (lockstep with world-cup-penalties.json Act 2) ──
const L5 = { worldDriven: true, winMode: "tally", goalTarget: 2, totalRounds: 2, keeper: { cover: "left", minPower: 2, maxPower: 4 } };
const L7 = { worldDriven: true, requirePass: true, winMode: "tally", goalTarget: 3, totalRounds: 3, keeper: { cover: "none", minPower: 2, maxPower: 4 } };

// ── Act-3 (read-and-react) ENGINE configs — the mirror keeper (kept as an engine
// feature + preview harness; the LESSON's read steps are now telegraph, below) ──
const L9 = { worldDriven: true, keeperReacts: true, winMode: "tally", goalTarget: 3, totalRounds: 5, keeper: { cover: "mirror", minPower: 2, maxPower: 4 }, defenders: [{ lane: "centre" }] };
const L10 = { worldDriven: true, keeperReacts: true, winMode: "shootout", totalRounds: 5, keeper: { cover: "mirror", minPower: 2, maxPower: 4 }, rivalPlan: [true, true, true, false, false], rivalSuddenDeathScores: false, suddenDeath: true };
const TIE3 = { worldDriven: true, keeperReacts: true, winMode: "shootout", totalRounds: 5, keeper: { cover: "mirror", minPower: 2, maxPower: 4 }, rivalPlan: [true, true, true, true, true], rivalSuddenDeathScores: false, suddenDeath: true };

// ── TELEGRAPH lockstep configs (world-cup-penalties.json steps 8 / 10 / 11) —
// the defenderless arc: the keeper COMMITS to plan[round] at the whistle (the
// kid sees the lean, reads 🧤, aims away). Forcing math: a sensor-less whistle
// handler aims the SAME lane every round (one-shot-per-round rule), so each plan
// covers every constant lane often enough that no constant reaches the win
// threshold, while the 2-branch read (left→right, else→left) scores EVERY round
// (her centre rounds leave the else's left open too). ──
const T8 = { worldDriven: true, keeperReacts: true, winMode: "tally", goalTarget: 2, totalRounds: 3, keeper: { cover: "telegraph", plan: ["left", "centre", "right"], minPower: 2, maxPower: 4 }, powerMax: 5 };
const T10 = { worldDriven: true, keeperReacts: true, winMode: "tally", goalTarget: 5, totalRounds: 5, keeper: { cover: "telegraph", plan: ["centre", "left", "right", "left", "centre"], minPower: 2, maxPower: 4 }, powerMax: 5 };
const TGAME = {
  worldDriven: true, keeperReacts: true, winMode: "shootout", totalRounds: 5,
  keeper: { cover: "telegraph", plan: ["left", "right", "centre", "left", "right"], minPower: 2, maxPower: 4 },
  rivalPlan: [true, true, true, true, false], rivalSuddenDeathScores: false, suddenDeath: false, lives: 5, powerMax: 5,
};

// ── Self-check ─────────────────────────────────────────────────────────────
async function selfCheck() {
  let failures = 0;
  const check = (label, cond) => {
    const ok = !!cond;
    console.log(`${ok ? "  ✓" : "  ✗"} ${label}`);
    if (!ok) failures++;
  };

  // ── L1 · SET a number. ONE kick, EMPTY goal (cover none): win iff power in band. ──
  console.log("\nL1 · your-first-kick (SET power; ONE kick, empty goal, band [2,5])");
  const l1 = await runProgram(async (rt) => {
    await rt.setPower(3);
    await rt.shoot();
  }, L1);
  check("intended (set power 3; shoot once) → 1 goal + forced", l1.myScore === 1 && l1.forcingSatisfied);
  const l1noPower = await runProgram(async (rt) => {
    await rt.shoot();
  }, L1);
  check("cheat: never set power → 0 goals, NOT forced", l1noPower.myScore === 0 && !l1noPower.forcingSatisfied);
  {
    let bandOk = true;
    for (let p = 0; p <= 5; p++) {
      for (const a of AIMS) {
        const r = await runProgram(async (rt) => {
          await rt.setAim(a);
          await rt.setPower(p);
          await rt.shoot();
        }, L1);
        const shouldWin = p >= 2; // maxPower 5 = no miss ceiling; aim irrelevant (empty goal)
        if (r.forcingSatisfied !== shouldWin) bandOk = false;
      }
    }
    check("sweep aim×power: forced iff power ∈ [2,5] (aim irrelevant, one kick)", bandOk);
  }

  // ── C2 · TRUE student-created variables (the L2/L3 make-a-variable path) ──
  // The kid's `variables_set` routes through sim.setVar per the task's
  // variableSlots (name → value-kind → single-slot; shootoutSim.routeShootoutVar).
  // These FAIL if the routing breaks; the generator→worker→stage wiring is
  // proven end-to-end by shootout-vars-check.ts (real Blockly codegen).
  console.log("\nC2 · student-created variables (sim.setVar routing per variableSlots)");
  const L2V = { winMode: "tally", goalTarget: 1, keeper: { cover: "centre", minPower: 2, maxPower: 5 }, variableSlots: ["aim", "power"] };
  const v1 = await runProgram(async (rt) => {
    await rt.setVar("power", 3);
    await rt.shoot();
  }, L1);
  check("L2 intended (make power; set 3; shoot) → 1 goal + forced", v1.myScore === 1 && v1.forcingSatisfied);
  const v2 = await runProgram(async (rt) => {
    await rt.setVar("kick strength", 3); // mis-named box, single-slot lesson
    await rt.shoot();
  }, L1);
  check("L2 kid-proof: ANY name drives the single slot (mis-named box still scores)", v2.myScore === 1 && v2.forcingSatisfied);
  const v3 = await runProgram(async (rt) => {
    await rt.setVar("power", "banana"); // junk value → power 0 → rolls short
    await rt.shoot();
  }, L1);
  check("L2 honest fail: junk value in the power box → power 0 → no goal", v3.myScore === 0 && !v3.forcingSatisfied);
  // Audit blocker regression: in a power-only lesson an aim-word write must
  // NO-OP (stay a plain variable), never coerce to NaN→0 and zero the power.
  const v3b = await runProgram(async (rt) => {
    await rt.setVar("power", 3);
    await rt.setVar("aim", "left"); // extra aim box in a power-only lesson
    await rt.shoot();
  }, L1);
  check("L2 blocker-regression: extra aim write no-ops after power (still scores)", v3b.myScore === 1 && v3b.forcingSatisfied);
  const v3c = await runProgram(async (rt) => {
    await rt.setVar("aim", "left"); // and in the other order too
    await rt.setVar("power", 3);
    await rt.shoot();
  }, L1);
  check("L2 blocker-regression: order-independent (aim first, power second)", v3c.myScore === 1 && v3c.forcingSatisfied);
  const v4 = await runProgram(async (rt) => {
    await rt.setVar("aim", "left");
    await rt.setVar("power", 3);
    await rt.shoot();
  }, L2V);
  check("L3 intended (aim ← left, power ← 3) → beats the centre keeper", v4.myScore === 1 && v4.forcingSatisfied);
  const v5 = await runProgram(async (rt) => {
    await rt.setVar("direction", "right"); // mis-named but an AIM WORD → aim slot
    await rt.setVar("strength", 3); // mis-named but a NUMBER → power slot
    await rt.shoot();
  }, L2V);
  check("L3 kid-proof: value-kind routing (direction←right, strength←3) still scores", v5.myScore === 1 && v5.forcingSatisfied);
  const v6 = await runProgram(async (rt) => {
    await rt.setVar("aim", 3); // aim NAMED but numeric value → centre (honest miss)
    await rt.setVar("power", 3);
    await rt.shoot();
  }, L2V);
  check("L3 honest fail: a number in the aim box → centre → Kova catches it", v6.myScore === 0 && !v6.forcingSatisfied);
  const v7 = await runProgram(async (rt) => {
    await rt.setVar("power", 3); // order independence: power first, then aim
    await rt.setVar("aim", "right");
    await rt.shoot();
  }, L2V);
  check("L3 order-independent: set power first, aim second → still scores", v7.myScore === 1 && v7.forcingSatisfied);
  const v8 = await runProgram(async (rt) => {
    await rt.setVar("power", 3); // NO variableSlots on this config
    await rt.shoot();
  }, { winMode: "tally", goalTarget: 1, keeper: { cover: "none", minPower: 2, maxPower: 5 } });
  check("no variableSlots declared → setVar has NO sim effect (legacy lessons untouched)", v8.myScore === 0 && !v8.forcingSatisfied);

  // ── L2 (cliff-smoother) · SET AIM past a centre keeper (no climb yet). ──
  console.log("\nL2 · past-the-keeper (SET aim; ONE placed kick past the centre keeper, band [2,5])");
  const L2 = { winMode: "tally", goalTarget: 1, keeper: { cover: "centre", minPower: 2, maxPower: 5 } };
  const l2 = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(3);
    await rt.shoot();
  }, L2);
  check("intended (aim left; power 3; shoot once) → 1 goal + forced", l2.myScore === 1 && l2.forcingSatisfied);
  const l2centre = await runProgram(async (rt) => {
    await rt.setPower(3); // no aim → default centre, straight at the keeper
    await rt.shoot();
  }, L2);
  check("cheat: no aim (default centre) → keeper guards centre → 0", l2centre.myScore === 0 && !l2centre.forcingSatisfied);
  const l2right = await runProgram(async (rt) => {
    await rt.setAim("right"); // the OTHER side also works (keeper is centre)
    await rt.setPower(3);
    await rt.shoot();
  }, L2);
  check("either side scores (aim right; power 3; shoot once) → 1 goal + forced", l2right.myScore === 1 && l2right.forcingSatisfied);

  // ── L3 · CHANGE a number. Band climbs +1: [1,2],[2,3],[3,4]. ──
  console.log("\nL3 · raise-your-game (CHANGE power; climbing band)");
  const l3 = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(1);
    for (let i = 0; i < 3; i++) {
      await rt.shoot();
      await rt.changePower(1);
    }
  }, L3);
  check("intended (power 1; ×3 [shoot; change +1]) → 3 goals + forced", l3.myScore === 3 && l3.forcingSatisfied);
  {
    let noFixedWins = true;
    for (let k = 0; k <= 5; k++) {
      const r = await runProgram(async (rt) => {
        await rt.setAim("left"); // off-centre, so the BAND (not the lane) is what fails
        await rt.setPower(k);
        for (let i = 0; i < 3; i++) await rt.shoot();
      }, L3);
      if (r.myScore >= 3 || r.forcingSatisfied) noFixedWins = false;
    }
    check("cheat sweep: NO fixed power (0..5) clears all three climbing bands", noFixedWins);
  }

  // ── L4 · COMBINE + best-of-5 vs a deterministic rival (scores 3/5). ──
  console.log("\nL4 · qualify (best-of-5; keeper centre, rival 3/5)");
  const l4 = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(3);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("intended (aim left; power 3; ×5 shoot) → won + forced", l4.won && l4.forcingSatisfied);
  check("  → final my 5, rival 3", l4.myScore === 5 && l4.rivalScore === 3);
  const l4centre = await runProgram(async (rt) => {
    await rt.setAim("centre");
    await rt.setPower(3);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("cheat: centre aim → keeper saves all → LOSS (not won)", !l4centre.won && l4centre.matchOver);
  const l4soft = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(1);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("cheat: soft power (1) → saves → LOSS", !l4soft.won && l4soft.matchOver);
  const l4hard = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(5);
    for (let i = 0; i < 5; i++) await rt.shoot();
  }, L4);
  check("cheat: over-power (5) → miss → LOSS", !l4hard.won && l4hard.matchOver);

  // ── Sudden death branch (sim-only; finding #18) ──
  console.log("\nSudden death (regulation tie → SD kick wins)");
  const tie = await runProgram(async (rt) => {
    await rt.setAim("left");
    await rt.setPower(3);
    for (let i = 0; i < 3; i++) await rt.shoot(); // 3–3 → SD
    await rt.setAim("right");
    await rt.shoot(); // varied SD kick, scores
  }, TIE);
  check("tie 3–3 → sudden death engages, SD goal → won + forced", tie.won && tie.forcingSatisfied);

  // ── FINAL · CLAIM the cup by COMPARING two variables (winMode "claim") ──
  // The board shows a finished tally; the child authors `if my score > rival score
  // → lift the cup`. Operators become distinct here. The compare BLOCK is forced
  // statically (requireBlockType logic_compare + shootout_lift_cup); the sim proves
  // the SEMANTICS: lifting when ahead wins, lifting when behind is a clean loss.
  console.log("\nENGINE claim mode · liftCup compare gate (no lesson step since the compare cut)");
  const CLAIM_WIN = { winMode: "claim", startMyScore: 4, startRivalScore: 3 };
  const claimWin = await runProgram(async (rt) => {
    if ((await rt.myScore()) > (await rt.rivalScore())) await rt.liftCup();
  }, CLAIM_WIN);
  check("intended (if my score > rival score → lift) at 4–3 → won + forced", claimWin.won && claimWin.forcingSatisfied);
  const claimWrong = await runProgram(async (rt) => {
    if ((await rt.myScore()) < (await rt.rivalScore())) await rt.liftCup(); // wrong direction
  }, CLAIM_WIN);
  check("cheat: wrong compare (my < rival) at 4–3 → never lifts → NOT won", !claimWrong.won && !claimWrong.forcingSatisfied);
  const CLAIM_LOSE = { winMode: "claim", startMyScore: 3, startRivalScore: 4 };
  const claimBehind = await runProgram(async (rt) => {
    await rt.liftCup(); // unconditional lift while BEHIND
  }, CLAIM_LOSE);
  check("cheat: unconditional lift while behind (3–4) → clean loss (matchOver, not won)", claimBehind.matchOver && !claimBehind.won && !claimBehind.forcingSatisfied);
  const claimHonest = await runProgram(async (rt) => {
    if ((await rt.myScore()) > (await rt.rivalScore())) await rt.liftCup();
  }, CLAIM_LOSE);
  check("correct compare in a 3–4 loss → if is false → doesn't lift → not won (honest)", !claimHonest.won);

  // ── GAME MODE · a static DEFENDER also blocks a lane (the escalation begins) ──
  // A defender covers a lane just like the keeper does; the kid must aim to the ONE
  // open lane. This is the "+1 static defender" rung (0 → 1 static → 1 moving → 2).
  console.log("\nGame · one static defender (aim to the open lane)");
  const DEF_C = { winMode: "tally", goalTarget: 3, keeper: { cover: "none", minPower: 2, maxPower: 4 }, defenders: [{ lane: "centre" }] };
  const defOpen = await runProgram(async (rt) => {
    await rt.setAim("left"); await rt.setPower(3);
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, DEF_C);
  check("intended (defender centre; aim left; power 3) → 3 goals + forced", defOpen.myScore === 3 && defOpen.forcingSatisfied);
  const defInto = await runProgram(async (rt) => {
    await rt.setAim("centre"); await rt.setPower(3); // straight into the defender
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, DEF_C);
  check("cheat: aim into the defender (centre) → blocked → 0", defInto.myScore === 0 && !defInto.forcingSatisfied);
  // keeper + defender cover two lanes → exactly ONE open lane (centre).
  const DEF_KD = { winMode: "tally", goalTarget: 3, keeper: { cover: "left", minPower: 2, maxPower: 4 }, defenders: [{ lane: "right" }] };
  const kdOpen = await runProgram(async (rt) => {
    await rt.setAim("centre"); await rt.setPower(3);
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, DEF_KD);
  check("intended (keeper left + defender right; aim centre) → 3 goals + forced", kdOpen.myScore === 3 && kdOpen.forcingSatisfied);
  {
    let onlyCentreWins = true;
    for (const a of AIMS) {
      const r = await runProgram(async (rt) => {
        await rt.setAim(a); await rt.setPower(3);
        for (let i = 0; i < 3; i++) await rt.shoot();
      }, DEF_KD);
      const shouldWin = a === "centre"; // left=keeper, right=defender, centre=open
      if (r.forcingSatisfied !== shouldWin) onlyCentreWins = false;
    }
    check("sweep: ONLY the open lane (centre) scores; keeper-lane + defender-lane both blocked", onlyCentreWins);
  }

  // A MOVING defender covers where you LAST aimed → you must READ it + aim away
  // (airtight, exactly like the mirror keeper). The "+1 moving defender" rung.
  console.log("\nGame · one MOVING defender (read it, aim away)");
  const DEF_MOVE = { worldDriven: true, keeperReacts: true, winMode: "tally", goalTarget: 3, totalRounds: 5, keeper: { cover: "centre", minPower: 2, maxPower: 4 }, defenders: [{ lane: "centre", move: true }] };
  const defMove = await runEvent(async (rt, reg) => {
    reg("whistle", async () => {
      if (await rt.defenderBlocking("left")) await rt.setAim("right");
      else await rt.setAim("left");
      await rt.setPower(3);
      await rt.shoot();
    });
    await rt.playShootout();
  }, DEF_MOVE);
  check("intended (if defender-left → aim right, else aim left) → 3 goals + forced", defMove.myScore >= 3 && defMove.forcingSatisfied);
  {
    let allLose = true;
    for (const a of AIMS) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => { await rt.setAim(a); await rt.setPower(3); await rt.shoot(); });
        await rt.playShootout();
      }, DEF_MOVE);
      if (r.forcingSatisfied) allLose = false;
    }
    check("cheat: constant aim (no read) → the defender mirrors it → every one LOSES", allLose);
  }

  // ── ENGINE COMPOSITE — mirror keeper + defenders + lives together. (No longer
  // the lesson's decider — that is TGAME in the TELEGRAPH section — but this keeps
  // the full defender machinery proven for the preview harness + challenge mode.) ──
  console.log("\nENGINE COMPOSITE · mirror keeper + right defender + mover + 5 lives");
  const GAME = {
    worldDriven: true, keeperReacts: true, winMode: "shootout", totalRounds: 5,
    keeper: { cover: "mirror", minPower: 2, maxPower: 4 },
    defenders: [{ lane: "right" }, { lane: "centre", move: true }], lives: 5,
    rivalPlan: [true, true, true, false, false], rivalSuddenDeathScores: false, suddenDeath: true,
  };
  const game = await runEvent(async (rt, reg) => {
    reg("whistle", async () => {
      if (await rt.keeperDiving("left")) await rt.setAim("centre");
      else await rt.setAim("left");
      await rt.setPower(3);
      await rt.shoot();
    });
    await rt.playShootout();
  }, GAME);
  check("intended (if keeper-left → centre, else left) → won + forced, my 5 rival 3", game.won && game.forcingSatisfied && game.myScore === 5 && game.rivalScore === 3);
  {
    let allLose = true;
    for (const a of AIMS) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => { await rt.setAim(a); await rt.setPower(3); await rt.shoot(); });
        await rt.playShootout();
      }, GAME);
      if (r.won || r.forcingSatisfied) allLose = false;
    }
    check("cheat: every constant aim (incl. right = the defender's lane) → LOSES", allLose);
  }

  // ── GAME MODE · 5 lives (a miss costs a life; 0 = game over) ──
  console.log("\nGame · 5 lives (a miss costs a life; 0 = game over)");
  const LIVES = { winMode: "tally", goalTarget: 3, lives: 5, keeper: { cover: "centre", minPower: 2, maxPower: 4 } };
  const outOfLives = await runProgram(async (rt) => {
    await rt.setAim("centre"); await rt.setPower(3); // straight into the centre keeper → saved every time
    for (let i = 0; i < 8; i++) await rt.shoot();
  }, LIVES);
  check("5 misses → game over (matchOver, not won), livesLeft 0", outOfLives.matchOver && !outOfLives.won && outOfLives.livesLeft === 0);
  const scoreWin = await runProgram(async (rt) => {
    await rt.setAim("left"); await rt.setPower(3); // open lane → goals
    for (let i = 0; i < 3; i++) await rt.shoot();
  }, LIVES);
  check("score 3 with no misses → won + forced, all 5 lives intact", scoreWin.won && scoreWin.forcingSatisfied && scoreWin.livesLeft === 5);
  const teachNoLives = await runProgram(async (rt) => {
    await rt.setAim("centre"); await rt.setPower(3); // teaching step: lives unset → unlimited retries in-run
    for (let i = 0; i < 8; i++) await rt.shoot();
  }, { winMode: "tally", goalTarget: 3, keeper: { cover: "centre", minPower: 2, maxPower: 4 } });
  check("lives UNSET (teaching step) → no game-over from misses (livesLeft 0 = unlimited)", !teachNoLives.matchOver && teachNoLives.livesLeft === 0);

  // ════════════ ACT 2 (P2) — the event runtime ════════════

  // ── L5 · the world runs your handler EVERY round (2 rounds, lockstep with step 7) ──
  console.log("\nL5 · when-the-whistle-blows (the ref runs your rule every round — 2 rounds)");
  const l5 = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.setPower(3); await rt.shoot(); });
    await rt.playShootout();
  }, L5);
  check("intended (when whistle → power 3; shoot) → 2 goals over 2 rounds + forced", l5.myScore === 2 && l5.forcingSatisfied);
  const l5none = await runEvent(async (rt) => { await rt.playShootout(); }, L5);
  check("cheat: NO whistle handler → matchOver, not won, 0 (driver-budget loss, not a hang)", l5none.matchOver && !l5none.won && l5none.myScore === 0);
  const l5inline = await runEvent(async (rt, reg) => {
    await rt.setPower(3); await rt.shoot(); // shoot under the flag, outside any round → no-op
    reg("whistle", async () => {}); // empty decoy handler
    await rt.playShootout();
  }, L5);
  check("cheat: inline shoot under flag + empty handler → 0, not forced", l5inline.myScore === 0 && !l5inline.forcingSatisfied);
  const l5soft = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.setPower(1); await rt.shoot(); });
    await rt.playShootout();
  }, L5);
  check("cheat: soft power (1) → saved → 0", l5soft.myScore === 0 && !l5soft.forcingSatisfied);

  // ── L7 · give-and-go; a shot needs a live pass window (requirePass) ──
  console.log("\nL7 · the-give-and-go (broadcast + when-I-receive)");
  const l7 = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.broadcast("pass"); });
    reg("pass", async () => { await rt.setPower(3); await rt.shoot(); });
    await rt.playShootout();
  }, L7);
  check("intended (whistle→pass; receive pass→power,shoot) → 3 goals + forced", l7.myScore === 3 && l7.forcingSatisfied);
  const l7decoy = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.broadcast("pass"); await rt.setPower(3); await rt.shoot(); });
    reg("pass", async () => {}); // empty decoy receiver
    await rt.playShootout();
  }, L7);
  check("cheat DECOY (shoot inline after broadcast + empty receiver) → tackled, 0 [the P0 case]", l7decoy.myScore === 0 && !l7decoy.forcingSatisfied);
  const l7bcast = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.broadcast("pass"); });
    await rt.playShootout();
  }, L7);
  check("cheat: broadcast, no receiver → no shot → 0", l7bcast.myScore === 0 && !l7bcast.forcingSatisfied);
  const l7recv = await runEvent(async (rt, reg) => {
    reg("pass", async () => { await rt.setPower(3); await rt.shoot(); });
    await rt.playShootout();
  }, L7);
  check("cheat: receiver, no broadcast → never fires → 0", l7recv.myScore === 0 && !l7recv.forcingSatisfied);
  const l7collapse = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.setPower(3); await rt.shoot(); }); // no pass
    await rt.playShootout();
  }, L7);
  check("cheat: shoot in whistle (no pass window) → tackled → 0", l7collapse.myScore === 0 && !l7collapse.forcingSatisfied);

  // ── BONUS · sell-the-dummy (the READER keeper — feint one way, slot it the other) ──
  // Reclaims the orphaned shootout-6 feint + the reader keeper mode. No set_aim in the
  // palette: the shot goes straight, so the child must FEINT to a side to send the
  // keeper the wrong way (a real "send the keeper the wrong way" move). Higher-grade depth.
  console.log("\nBonus · sell-the-dummy (reader keeper; feint one way, slot it)");
  const SELL = { worldDriven: true, keeperReacts: true, winMode: "tally", goalTarget: 3, totalRounds: 3, keeper: { cover: "reader", minPower: 2, maxPower: 4 } };
  const sell = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.feint("left"); await rt.setPower(3); await rt.shoot(); });
    await rt.playShootout();
  }, SELL);
  check("intended (feint left; power 6; shoot) → 3 goals + forced", sell.myScore === 3 && sell.forcingSatisfied);
  const sellNo = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.setPower(3); await rt.shoot(); }); // no feint → keeper reads your straight kick
    await rt.playShootout();
  }, SELL);
  check("cheat: no feint → keeper covers your straight shot → 0", sellNo.myScore === 0 && !sellNo.forcingSatisfied);
  const sellCentre = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.feint("centre"); await rt.setPower(3); await rt.shoot(); }); // feint centre = no real dummy
    await rt.playShootout();
  }, SELL);
  check("cheat: feint centre (no real dummy sold) → saved → 0", sellCentre.myScore === 0 && !sellCentre.forcingSatisfied);

  // ════════════ ACT 3 (read-and-react conditionals) — the mirror keeper ════════════

  console.log("\nL9 · ENGINE mirror keeper (read + conditional mechanism; preview harness)");
  // Sensor read-correctness (no off-by-one): kick 0 the keeper is centre; after a
  // left kick, the NEXT kick she's on the left.
  {
    const sim = createShootoutSim(L9);
    sim.beginRound();
    const k0c = sim.keeperDiving("centre");
    const k0l = sim.keeperDiving("left");
    sim.setAim("left");
    sim.setPower(3);
    sim.shoot();
    sim.endRound();
    sim.beginRound();
    const k1l = sim.keeperDiving("left");
    const k1r = sim.keeperDiving("right");
    check("sensor: kick0 keeper=centre (not left); after aim-left, next kick keeper=left (not right); nextKeeperLane=left",
      k0c === true && k0l === false && k1l === true && k1r === false && sim.nextKeeperLane === "left");
  }
  const l9 = await runEvent(async (rt, reg) => {
    reg("whistle", async () => {
      if (await rt.keeperDiving("left")) await rt.setAim("right");
      else await rt.setAim("left");
      await rt.setPower(3);
      await rt.shoot();
    });
    await rt.playShootout();
  }, L9);
  check("intended (if keeper-left → aim right, else aim left; power 3; shoot) → 3 goals + forced", l9.myScore === 3 && l9.forcingSatisfied);
  {
    let ok = true;
    for (const a of AIMS) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => { await rt.setAim(a); await rt.setPower(3); await rt.shoot(); });
        await rt.playShootout();
      }, L9);
      if (r.forcingSatisfied || r.myScore >= 3) ok = false;
    }
    check("cheat: constant aim (no read) → mirror copies it → each LOSES (score ≤ 1)", ok);
  }
  const l9same = await runEvent(async (rt, reg) => {
    reg("whistle", async () => {
      if (await rt.keeperDiving("left")) await rt.setAim("left");
      else await rt.setAim("left"); // same branch → constant aim
      await rt.setPower(3);
      await rt.shoot();
    });
    await rt.playShootout();
  }, L9);
  check("cheat: same-branch if (then==else=left) → constant → LOSES", !l9same.forcingSatisfied && l9same.myScore < 3);
  // THE P0-CLOSING TEST: every multi-shoot NON-READING handler (unroll k aims +
  // shoots, no keeperDiving) must LOSE — the shotThisRound guard makes the 2nd+
  // shoot a no-op, so the handler is a constant aim the mirror copies. (FAILS
  // pre-fix — that was the cheat the adversarial pass caught.)
  {
    const aims = ["left", "centre", "right"];
    const seqs = [];
    const gen = (prefix) => {
      if (prefix.length >= 1) seqs.push(prefix.slice());
      if (prefix.length >= 5) return;
      for (const a of aims) { prefix.push(a); gen(prefix); prefix.pop(); }
    };
    gen([]);
    let allLose = true;
    for (const seq of seqs) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => {
          await rt.setPower(3);
          for (const a of seq) { await rt.setAim(a); await rt.shoot(); }
        });
        await rt.playShootout();
      }, L9);
      if (r.forcingSatisfied) { allLose = false; break; }
    }
    check(`multi-shoot NON-READING sweep (${seqs.length} handlers, no keeperDiving) → every one LOSES [the P0 gate]`, allLose);
  }

  console.log("\nL10 · ENGINE mirror keeper best-of-5 (mechanism)");
  const l10 = await runEvent(async (rt, reg) => {
    reg("whistle", async () => {
      if (await rt.keeperDiving("left")) await rt.setAim("right");
      else await rt.setAim("left");
      await rt.setPower(3);
      await rt.shoot();
    });
    await rt.playShootout();
  }, L10);
  check("intended (read + if/else ×5) → won + forced, my 5 rival 3", l10.won && l10.forcingSatisfied && l10.myScore === 5 && l10.rivalScore === 3);
  const l10fixed = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.setAim("left"); await rt.setPower(3); await rt.shoot(); });
    await rt.playShootout();
  }, L10);
  check("cheat: fixed aim (no read) → mirror saves → LOSS, rival out-scores", !l10fixed.won && l10fixed.matchOver && l10fixed.rivalScore > l10fixed.myScore);
  const tie3 = await runEvent(async (rt, reg) => {
    reg("whistle", async () => {
      if (await rt.keeperDiving("left")) await rt.setAim("right");
      else await rt.setAim("left");
      await rt.setPower(3);
      await rt.shoot();
    });
    await rt.playShootout();
  }, TIE3);
  check("mirror tie 5–5 → sudden death via read+react → won + forced", tie3.won && tie3.forcingSatisfied);

  // ════════════ TELEGRAPH (the defenderless lesson arc: steps 8 / 10 / 11) ════════════
  // The keeper commits to plan[round] AT THE WHISTLE; 🧤 reads the commitment.
  const READ_HANDLER = (rt) => async () => {
    if (await rt.keeperDiving("left")) await rt.setAim("right");
    else await rt.setAim("left");
    await rt.setPower(3);
    await rt.shoot();
  };
  // The full non-reading handler space under the one-shot-per-round rule: every
  // unrolled aim/shoot sequence up to length 5 (2nd+ shoots are no-ops, so each
  // collapses to a constant aim — but we sweep the raw space anyway).
  const NON_READING_SEQS = (() => {
    const aims = ["left", "centre", "right"];
    const seqs = [];
    const gen = (prefix) => {
      if (prefix.length >= 1) seqs.push(prefix.slice());
      if (prefix.length >= 5) return;
      for (const a of aims) { prefix.push(a); gen(prefix); prefix.pop(); }
    };
    gen([]);
    return seqs;
  })();
  const sweepNonReading = async (cfg) => {
    for (const seq of NON_READING_SEQS) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => {
          await rt.setPower(3);
          for (const a of seq) { await rt.setAim(a); await rt.shoot(); }
        });
        await rt.playShootout();
      }, cfg);
      if (r.forcingSatisfied || r.won) return false;
    }
    return true;
  };

  console.log("\nT8 · shake-the-marker (telegraph Kova: plan L-C-R, forgiving 2 of 3)");
  {
    // Sensor reads the WHISTLE-TIME commitment, round by round, before any shot.
    const sim = createShootoutSim(T8);
    sim.beginRound();
    const r0 = sim.keeperDiving("left") && !sim.keeperDiving("centre");
    sim.setAim("right"); sim.setPower(3); sim.shoot(); sim.endRound();
    sim.beginRound();
    const r1 = sim.keeperDiving("centre") && !sim.keeperDiving("left");
    check("sensor: round0 reads plan[0]=left, round1 reads plan[1]=centre (pre-shot, no off-by-one)", r0 && r1);
  }
  const t8 = await runEvent(async (rt, reg) => { reg("whistle", READ_HANDLER(rt)); await rt.playShootout(); }, T8);
  check("intended read → wins the quarter-final (2-of-3 forgiving target)", t8.won && t8.forcingSatisfied && t8.myScore >= 2);
  // 2-of-3 is a DELIBERATELY FORGIVING target (Suneet): one misread is allowed so
  // a first if/else attempt isn't punished by a single slip. The sim's win is
  // score-only, so it can no longer prove "a non-reader loses" HERE — a constant
  // aim is saved once by the plan but 2 of 3 still passes. The 🧤 read + if/else
  // stays REQUIRED via requireBlockType (an app-level gate the sim doesn't model);
  // the STRICT read-or-lose proof lives on the FINAL (TGAME below, 5 of 5, tie = loss).
  {
    // The plan itself is still honest — proven against a STRICT 3-of-3 variant of
    // the same telegraph: every constant lane is saved once → max 2, so only the
    // read clears all three. The SHIPPED target is the forgiving 2 (one slip
    // allowed); the strict read-or-lose test is the FINAL (TGAME).
    const T8_STRICT = { ...T8, goalTarget: 3 };
    let allCapped = true;
    for (const a of AIMS) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => { await rt.setAim(a); await rt.setPower(3); await rt.shoot(); });
        await rt.playShootout();
      }, T8_STRICT);
      if (r.won || r.myScore >= 3) allCapped = false;
    }
    check("plan honest: at strict 3-of-3, every constant is capped at 2 (only the read gets all 3)", allCapped);
  }

  console.log("\nT10 · read-the-keeper (telegraph Mira: plan C-L-R-L-C, score all 5)");
  const t10 = await runEvent(async (rt, reg) => { reg("whistle", READ_HANDLER(rt)); await rt.playShootout(); }, T10);
  check("intended read → PERFECT 5 of 5 + forced (her centre rounds leave the else's left open)", t10.won && t10.forcingSatisfied && t10.myScore === 5);
  {
    // DEBUG STARTER (the step ships as a fix-the-plan debug): the pre-loaded
    // plan has the two aims SWAPPED — it aims INTO Mira on every read round.
    // Against plan C-L-R-L-C only her centre rounds (1 and 5) leave the
    // backwards "aim right" open → exactly 2 of 5, a visible LOSS the child
    // fixes by swapping the two aims (which IS the solution above).
    const BACKWARDS_HANDLER = (rt) => async () => {
      if (await rt.keeperDiving("left")) await rt.setAim("left");
      else await rt.setAim("right");
      await rt.setPower(3);
      await rt.shoot();
    };
    const broken = await runEvent(async (rt, reg) => { reg("whistle", BACKWARDS_HANDLER(rt)); await rt.playShootout(); }, T10);
    check("debug starter (aims swapped) → scores exactly 2 of 5 and LOSES (visible, fixable bug)", !broken.won && broken.myScore === 2);
  }
  {
    let allLose = true;
    for (const a of AIMS) {
      const r = await runEvent(async (rt, reg) => {
        reg("whistle", async () => { await rt.setAim(a); await rt.setPower(3); await rt.shoot(); });
        await rt.playShootout();
      }, T10);
      if (r.won || r.forcingSatisfied) allLose = false;
    }
    check("cheat: constants max 4 of 5 (best lane covered once) → all LOSE vs goalTarget 5", allLose);
  }
  check(`multi-shoot NON-READING sweep on T10 → every one LOSES`, await sweepNonReading(T10));

  console.log("\nTGAME · the-decider (telegraph Mira + 5 lives; rival bags 4; a tie is a LOSS)");
  const tg = await runEvent(async (rt, reg) => { reg("whistle", READ_HANDLER(rt)); await rt.playShootout(); }, TGAME);
  check("intended read → won 5–4 + forced + NO lives lost", tg.won && tg.forcingSatisfied && tg.myScore === 5 && tg.rivalScore === 4 && tg.livesLeft === 5);
  {
    // The strongest blind line: constant-centre is saved only on round 3 → 4–4.
    // suddenDeath is OFF, so the tie ENDS the match as a loss (no SD lifeline
    // where a cycling plan would eventually gift a blind handler the win).
    const r = await runEvent(async (rt, reg) => {
      reg("whistle", async () => { await rt.setAim("centre"); await rt.setPower(3); await rt.shoot(); });
      await rt.playShootout();
    }, TGAME);
    check("cheat: best constant (centre) ties 4–4 → matchOver, NOT won (tie = loss, no sudden death)", r.matchOver && !r.won && r.myScore === 4 && r.rivalScore === 4);
  }
  check(`multi-shoot NON-READING sweep on TGAME → every one LOSES`, await sweepNonReading(TGAME));

  // ── SD TERMINATION (regression gate for the 64-round spin bug) ──
  // A worldDriven best-of-5 that ties 0–0 in regulation (soft kicks never score,
  // rival scores 0), then the SAME rule fires every sudden-death round and never
  // resolves it → the rival can't score in SD either → every SD round is a tie.
  // PRE-FIX: the driver span to its 64-round guard, matchOver stayed false, and
  // getResult was stuck on "running" (the bland nudge) instead of the forcingHint.
  // POST-FIX: the SD budget in endRound() ends it as a clean loss within 2×rounds.
  console.log("\nSudden-death termination (a never-resolving SD must END, bounded — not spin to the 64-round cap)");
  const SD_STALL = {
    worldDriven: true, winMode: "shootout", totalRounds: 5,
    keeper: { cover: "none", minPower: 2, maxPower: 4 },
    rivalPlan: [false, false, false, false, false],
    rivalSuddenDeathScores: false, suddenDeath: true,
  };
  const sdStall = await runEvent(async (rt, reg) => {
    reg("whistle", async () => { await rt.setPower(1); await rt.shoot(); }); // soft → 0–0 → SD stall
    await rt.playShootout();
  }, SD_STALL);
  check("never-resolving SD ENDS as a clean loss (matchOver, not won, not forced → getResult 'unforced', not 'running')",
    sdStall.matchOver && !sdStall.won && !sdStall.forcingSatisfied && sdStall.inSuddenDeath);
  check(`  → terminated in ${sdStall.driverRounds} rounds (bounded ≤ 2×totalRounds=10; the 64-round spin is gone)`,
    sdStall.driverRounds <= 10);

  console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
  return failures;
}

selfCheck().then((f) => process.exit(f === 0 ? 0 : 1));
