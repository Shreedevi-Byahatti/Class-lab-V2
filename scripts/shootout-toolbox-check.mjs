/**
 * shootout-toolbox-check — the STATIC half of the shootout forcing gate (P1
 * contract §F part 2). NOT Blockly introspection (no repo script instantiates
 * Blockly) — cheap, precedented source-grep + JSON checks that fail loudly on a
 * regression the dynamic sim harness can't see:
 *
 *   1. No absolute-write score opcode is registered (myScore is sim-owned — the
 *      structural anti-cheat that makes the whole write-cheat class unbuildable).
 *   2. Every reporter is typed "GoalCount", never "Number" (so a reporter can't
 *      feed a loop count / power input).
 *   3. The power inputs ARE "Number"-typed (so GoalCount reporters are rejected).
 *   4. Every playable task's requireBlockType names a block that is actually
 *      present in that task's toolbox (closes L3's unrolled-sets path — catches
 *      an author dropping change_power from shootout-3).
 *
 * Run:  node scripts/shootout-toolbox-check.mjs
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const R = (p) => resolve(HERE, "..", p);

const blocksSrc = readFileSync(R("client/src/lib/blockly/blocks-shootout.ts"), "utf8");
const eventsSrc = readFileSync(R("client/src/lib/blockly/blocks-shootout-events.ts"), "utf8");
const toolboxSrc = readFileSync(R("client/src/lib/blockly/toolbox.ts"), "utf8");
const runCodeSrc = readFileSync(R("client/src/lib/blockly/runCode.ts"), "utf8");
const appLabSrc = readFileSync(R("client/src/components/workspace/AppLabPanel.tsx"), "utf8");
const simSrc = readFileSync(R("client/src/lib/blockly/stages/shootoutSim.ts"), "utf8");
const workerRuntimeSrc = readFileSync(R("client/src/lib/blockly/worker-runtime.ts"), "utf8");
const workerSrc = readFileSync(R("client/src/lib/blockly/worker.ts"), "utf8");
const stageSrc = readFileSync(R("client/src/lib/blockly/stages/ShootoutStage.tsx"), "utf8");
const lesson = JSON.parse(readFileSync(R("client/src/data/projects/world-cup-penalties.json"), "utf8"));

let failures = 0;
const check = (label, cond) => {
  console.log(`${cond ? "  ✓" : "  ✗"} ${label}`);
  if (!cond) failures++;
};

console.log("Part 2 · static forcing audit (source-grep + JSON)\n");

// 1. No absolute-write score opcode in EITHER block file (myScore is sim-owned).
console.log("blocks-shootout*.ts:");
const allBlocksSrc = blocksSrc + "\n" + eventsSrc;
for (const banned of ["shootout_set_my_score", "shootout_change_my_score", "shootout_set_rival_score", "shootout_set_round"]) {
  check(`no ${banned} opcode registered`, !allBlocksSrc.includes(banned));
}
// 2. Reporters are GoalCount, never Number.
check("reporters use setOutput(true, GOAL_COUNT)", blocksSrc.includes("setOutput(true, GOAL_COUNT)"));
check('no reporter typed as Number (setOutput(true, "Number"))', !blocksSrc.includes('setOutput(true, "Number")'));
// 3. Power inputs are Number-typed (so GoalCount reporters can't feed them).
// set_power is a DROPDOWN of the 5 real levels (no free value input at all — the
// strongest form of the "reporters can't feed power" invariant); change_power
// keeps its Number-checked input (which GoalCount reporters can't satisfy).
check('set_power is a FieldDropdown (no free NUM input)', /Blockly\.Blocks\["shootout_set_power"\][\s\S]{0,600}FieldDropdown/.test(blocksSrc) && !/Blockly\.Blocks\["shootout_set_power"\][\s\S]{0,400}appendValueInput/.test(blocksSrc));
const numberChecks = (blocksSrc.match(/setCheck\("Number"\)/g) || []).length;
check('change_power NUM input uses .setCheck("Number") (>=1)', numberChecks >= 1);

// 4. Every playable task's requireBlockType is present in its toolbox.
console.log("\nworld-cup-penalties.json × toolbox.ts:");
const toolboxRegion = (name) => {
  const n = String(name).split("-")[1].toUpperCase(); // "9"→"9", "final"→"FINAL"
  const key = `TOOLBOX_SHOOTOUT_${n}`;
  const start = toolboxSrc.indexOf(`export const ${key} = {`);
  if (start < 0) return null;
  const rest = toolboxSrc.slice(start + `export const ${key}`.length);
  const nextExport = rest.search(/export const TOOLBOX_SHOOTOUT_|const TOOLBOXES_BY_NAME/);
  return nextExport < 0 ? rest : rest.slice(0, nextExport);
};
for (const task of lesson.tasks) {
  if (task.stageType !== "shootout") continue;
  const tb = task.toolbox;
  const region = toolboxRegion(tb);
  check(`task '${task.id}' toolbox '${tb}' region found`, !!region);
  if (!region) continue;
  for (const bt of task.stageConfig?.requireBlockType || []) {
    check(`  '${task.id}' requires '${bt}' → present in ${tb}`, region.includes(`"${bt}"`));
  }
}

// 5. (P2 · W1) the 4 event hats must be in BOTH runCode HAT_BLOCKS AND
//    AppLabPanel HAT_TYPES — else masteryStars can't see blocks inside them and
//    the lesson silently jams (a correct kid answer rejected at 3★).
console.log("\nP2 event-hat lockstep (runCode HAT_BLOCKS ↔ AppLabPanel HAT_TYPES):");
for (const hat of ["event_when_whistle", "event_when_receive", "event_when_saved", "event_when_goal"]) {
  check(`${hat} in runCode.ts HAT_BLOCKS`, runCodeSrc.includes(`"${hat}"`));
  check(`${hat} in AppLabPanel.tsx HAT_TYPES`, appLabSrc.includes(`"${hat}"`));
}

// 6. (P2) every world-driven Act-2 task pre-places shootout_play in its starter —
//    the driver must run, and with the new hats ensureHat won't restore a deleted flag.
// Starters are GONE (Robo purity: the seed hat is the whole canvas). The
// driver stays REACHABLE via section 4 above (requireBlockType ⊆ palette
// covers shootout_play + the whistle hat); here we pin the two remaining
// invariants: no starterBlocks sneak back in, and every world-driven
// solution actually uses the driver.
console.log("\nP2 Act-2 starter-less + driver in solution:");
for (const task of lesson.tasks) {
  if (task.stageType !== "shootout" || !task.stageConfig?.worldDriven) continue;
  check(`'${task.id}' ships NO starterBlocks`, task.starterBlocks === undefined);
  const solution = JSON.stringify(task.solutionBlocks || {});
  check(`'${task.id}' solution uses shootout_play`, solution.includes("shootout_play"));
}

// ── (Act 3) read-and-react static invariants ──
console.log("\nAct-3 read-and-react:");
// 1. the sensor is a Boolean — so it can only feed an `if`, never a number/loop input.
check("shootout_keeper_diving registered as setOutput(true, \"Boolean\")", eventsSrc.includes('Blockly.Blocks["shootout_keeper_diving"]') && eventsSrc.includes('setOutput(true, "Boolean")'));
// 2. the keeperDiving verb is wired across all 3 layers.
check("keeperDiving in worker-runtime.ts (rt verb)", workerRuntimeSrc.includes("keeperDiving"));
check("keeperDiving in worker.ts (dispatch + StageHandlers)", workerSrc.includes("keeperDiving"));
check("keeperDiving in ShootoutStage.tsx (handler)", stageSrc.includes("keeperDiving"));
// 3. the P0 fix is present (grep-guard — a refactor deleting it reopens the unroll hole).
check("shotThisRound guard present in shootoutSim.ts (the P0 fix)", simSrc.includes("shotThisRound"));
// 4. single-oracle: shootout-9/-10 hold the sensor + an if, and NO other per-round-
//    varying input (round/score reporters or logic_compare would reopen a bypass).
const bannedOracles = ["logic_compare", "logic_boolean", "logic_operation", "logic_negate", "shootout_my_score", "shootout_rival_score", "shootout_round", "shootout_saves", "shootout_power"];
for (const tb of ["shootout-9", "shootout-10"]) {
  const region = toolboxRegion(tb);
  check(`${tb}: has shootout_keeper_diving + controls_if`, !!region && region.includes('"shootout_keeper_diving"') && region.includes('"controls_if"'));
  if (region) for (const b of bannedOracles) check(`  ${tb}: no ${b} (single-oracle)`, !region.includes(`"${b}"`));
}

// ── (Final) compare-step static invariants ──
// The Final is the ONE place the score reporters + logic_compare surface (they're
// GoalCount-typed so they can only feed the compare). It must hold the full
// compare kit and NO kick verbs (the match is over — a stray shoot would muddy
// the single intended solution).
console.log("\nFinal (shootout-final) compare-step invariants:");
{
  const region = toolboxRegion("shootout-final");
  check("shootout-final region found", !!region);
  if (region) {
    for (const b of ["shootout_my_score", "shootout_rival_score", "logic_compare", "controls_if", "shootout_lift_cup"]) {
      check(`  shootout-final: has ${b}`, region.includes(`"${b}"`));
    }
    for (const b of ["shootout_shoot", "shootout_set_power", "shootout_change_power", "shootout_set_aim", "controls_repeat_ext"]) {
      check(`  shootout-final: no ${b} (match is over)`, !region.includes(`"${b}"`));
    }
  }
  // The sim's liftCup must gate on the compare's truth (myScore > rivalScore) —
  // the semantic half of the forcing (the harness proves it dynamically too).
  check("shootoutSim liftCup gates on myScore > rivalScore", /liftCup\(\)[\s\S]{0,600}myScore > rivalScore/.test(simSrc));
}

console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
