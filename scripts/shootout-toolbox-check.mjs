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

// 4. Every playable task's requireBlockType is present in its toolbox. The
//    📦 SHOOTOUT_VARIABLES custom category lists no literal block types in the
//    palette const — its flyout builder provides variables_set + the
//    shootout_aim_value choice shadow — so those two resolve through the
//    builder source instead (asserted below in the C2 section).
console.log("\nworld-cup-penalties.json × toolbox.ts:");
const VAR_FLYOUT_TYPES = new Set(["variables_set", "shootout_aim_value"]);
const toolboxRegion = (name) => {
  const n = String(name).split("-")[1].toUpperCase(); // "9"→"9", "final"→"FINAL"
  const key = `TOOLBOX_SHOOTOUT_${n}`;
  const start = toolboxSrc.indexOf(`export const ${key} = {`);
  if (start < 0) return null;
  const rest = toolboxSrc.slice(start + `export const ${key}`.length);
  const nextExport = rest.search(/export const TOOLBOX_SHOOTOUT_|const TOOLBOXES_BY_NAME|export function buildShootoutVariablesFlyout/);
  return nextExport < 0 ? rest : rest.slice(0, nextExport);
};
for (const task of lesson.tasks) {
  if (task.stageType !== "shootout") continue;
  const tb = task.toolbox;
  const region = toolboxRegion(tb);
  check(`task '${task.id}' toolbox '${tb}' region found`, !!region);
  if (!region) continue;
  for (const bt of task.stageConfig?.requireBlockType || []) {
    const viaVariablesFlyout =
      VAR_FLYOUT_TYPES.has(bt) && region.includes('custom: "SHOOTOUT_VARIABLES"');
    check(`  '${task.id}' requires '${bt}' → present in ${tb}`, region.includes(`"${bt}"`) || viaVariablesFlyout);
  }
}

// 4b. (C2) TRUE student-created variables — the full wiring, source-grepped at
//     every layer (the same lockstep discipline as keeperDiving below). The
//     dynamic half (real Blockly codegen driving the real sim) lives in
//     scripts/shootout-vars-check.ts.
console.log("\nC2 student-created variables (generator → worker → stage → sim lockstep):");
check("toolbox.ts flyout builder offers variables_set", /buildShootoutVariablesFlyout[\s\S]{0,900}"variables_set"/.test(toolboxSrc));
check("toolbox.ts flyout builder offers the shootout_aim_value choice shadow", /buildShootoutVariablesFlyout[\s\S]{0,2400}"shootout_aim_value"/.test(toolboxSrc));
check("toolbox.ts registers the make-a-variable button (createVariableButtonHandler)", toolboxSrc.includes("createVariableButtonHandler"));
check("toolbox.ts refreshes the flyout on VAR_CREATE (continuous-toolbox gap)", toolboxSrc.includes("VAR_CREATE"));
check("blocks-shootout.ts overrides variables_set to emit setVar(…)", /forBlock\["variables_set"\][\s\S]{0,600}await setVar\(/.test(blocksSrc));
check("blocks-shootout.ts keeps the plain JS assignment (backward-compatible codegen)", /forBlock\["variables_set"\][\s\S]{0,600}\$\{jsName\} = \$\{value\};/.test(blocksSrc));
check("blocks-shootout.ts defines shootout_aim_value", blocksSrc.includes('Blockly.Blocks["shootout_aim_value"]'));
check("worker-runtime.ts exposes setVar in kid-code scope (Function param)", /"registerWhen",\s*\n?\s*"setVar"/.test(workerRuntimeSrc));
check("worker-runtime.ts rpc-routes setVar", workerRuntimeSrc.includes('rpc("setVar"'));
check("worker.ts dispatches case \"setVar\" to the stage", workerSrc.includes('case "setVar"'));
check("worker.ts StageHandlers declares setVar", workerSrc.includes("setVar?(name: string, value: unknown)"));
check("ShootoutStage.tsx implements the setVar handler via the sim", /setVar: async \(name[\s\S]{0,200}simRef\.current\.setVar\(/.test(stageSrc));
check("shootoutSim.ts routes via routeShootoutVar (name → value-kind → single-slot)", simSrc.includes("export function routeShootoutVar"));
check("shootoutSim.ts setVar is a no-op without variableSlots (legacy lessons untouched)", /routeShootoutVar\(config\.variableSlots \?\? \[\]/.test(simSrc));
// the OLD fixed-field verbs stay defined + generated (old saves must still run)
for (const legacy of ["shootout_set_power", "shootout_set_aim", "shootout_change_power"]) {
  check(`legacy ${legacy} still defined (old saved workspaces keep running)`, blocksSrc.includes(`Blockly.Blocks["${legacy}"]`) && blocksSrc.includes(`forBlock["${legacy}"]`));
}
// the two variables lessons declare their slots
const l2task = lesson.tasks.find((t) => t.id === "first-firm-shot");
const l3task = lesson.tasks.find((t) => t.id === "past-the-keeper");
check("first-firm-shot declares variableSlots [power]", JSON.stringify(l2task?.stageConfig?.variableSlots) === '["power"]');
check("past-the-keeper declares variableSlots [aim,power]", JSON.stringify(l3task?.stageConfig?.variableSlots) === '["aim","power"]');
check("first-firm-shot solution roots the flag on variables_set", JSON.stringify(l2task?.solutionBlocks ?? {}).includes('"variables_set"'));
check("past-the-keeper solution sets the aim variable via shootout_aim_value", JSON.stringify(l3task?.solutionBlocks ?? {}).includes('"shootout_aim_value"'));

// 4c. (C4) ONE event grammar — the world-driven palettes carry ONLY the 🔔
//     whistle hat; the 🟢 flag stays in the flag-driven palettes where it IS
//     the driver. AppLabPanel's empty-canvas guard must re-seed the whistle
//     (not the flag) on those palettes.
console.log("\nC4 one event grammar (whistle-only world-driven palettes):");
for (const tb of ["shootout-5", "shootout-9", "shootout-10"]) {
  const region = toolboxRegion(tb);
  check(`${tb}: NO green-flag hat in the palette`, !!region && !region.includes('"event_when_flag_clicked"'));
  check(`${tb}: 🔔 event_when_whistle present`, !!region && region.includes('"event_when_whistle"'));
}
for (const tb of ["shootout-1", "shootout-2", "shootout-3", "shootout-4"]) {
  const region = toolboxRegion(tb);
  check(`${tb}: 🟢 green-flag hat kept (it IS the driver here)`, !!region && region.includes('"event_when_flag_clicked"'));
}
check("shootout-kit keeps the 🟢 flag (flag-driven design step)", /TOOLBOX_SHOOTOUT_KIT[\s\S]{0,400}"event_when_flag_clicked"/.test(toolboxSrc));
check("AppLabPanel re-seeds the 🔔 whistle on empty whistle-only canvases", appLabSrc.includes("WHISTLE_ONLY_TOOLBOXES") && /WHISTLE_ONLY_TOOLBOXES = new Set\(\["shootout-5", "shootout-9", "shootout-10"\]\)/.test(appLabSrc));

// 5. (P2 · W1) the 4 event hats must be in BOTH runCode HAT_BLOCKS AND
//    AppLabPanel HAT_TYPES — else masteryStars can't see blocks inside them and
//    the lesson silently jams (a correct kid answer rejected at 3★).
console.log("\nP2 event-hat lockstep (runCode HAT_BLOCKS ↔ AppLabPanel HAT_TYPES):");
for (const hat of ["event_when_whistle", "event_when_receive", "event_when_saved", "event_when_goal"]) {
  check(`${hat} in runCode.ts HAT_BLOCKS`, runCodeSrc.includes(`"${hat}"`));
  check(`${hat} in AppLabPanel.tsx HAT_TYPES`, appLabSrc.includes(`"${hat}"`));
}

// 6. (P2) every world-driven Act-2/final task ships a SCAFFOLD 🔔 whistle hat and
//    its solution roots on that hat, which AUTO-DRIVES the rounds
//    (drivesRounds=true in blocks-shootout-events.ts appends `rt.playShootout()`).
//    The retired two-block `shootout_play` driver must NOT reappear — a G3-4 kid
//    should not juggle a separate start-the-shootout block.
console.log("\nP2 Act-2 scaffold whistle-hat + whistle-driven solution:");
const rootTypes = (blocks) => (blocks?.blocks?.blocks ?? []).map((b) => b.type);
for (const task of lesson.tasks) {
  if (task.stageType !== "shootout" || !task.stageConfig?.worldDriven) continue;
  // DEBUG steps deliberately ship a FULL broken plan the child fixes; their
  // starter contract (present + mirrors the solution + LOSES at the documented
  // score) is proven in shootout-starter-qa.mjs instead.
  if (task.stepType === "debug") {
    check(`'${task.id}' debug ships a broken starter`, !!task.starterBlocks);
  } else {
    check(`'${task.id}' ships a scaffold 🔔 whistle hat`, rootTypes(task.starterBlocks).includes("event_when_whistle"));
  }
  const solution = JSON.stringify(task.solutionBlocks || {});
  check(`'${task.id}' solution roots on 🔔 event_when_whistle (the driver)`, rootTypes(task.solutionBlocks).includes("event_when_whistle"));
  check(`'${task.id}' solution does NOT use retired shootout_play`, !solution.includes("shootout_play"));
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

// ── (Final) liftCup semantics ──
// This lesson's Final is a read-and-react shootout with 5 lives (toolbox
// shootout-10), NOT a kid-authored compare step, so no "shootout-final" toolbox
// ships. The compare-Final capability still lives in the engine, so we keep the
// one invariant that matters: the sim's liftCup gates on myScore > rivalScore.
console.log("\nFinal liftCup semantics:");
{
  check("shootoutSim liftCup gates on myScore > rivalScore", /liftCup\(\)[\s\S]{0,600}myScore > rivalScore/.test(simSrc));
}

console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
