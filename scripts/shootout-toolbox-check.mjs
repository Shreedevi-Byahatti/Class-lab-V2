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
const toolboxSrc = readFileSync(R("client/src/lib/blockly/toolbox.ts"), "utf8");
const lesson = JSON.parse(readFileSync(R("client/src/data/projects/world-cup-penalties.json"), "utf8"));

let failures = 0;
const check = (label, cond) => {
  console.log(`${cond ? "  ✓" : "  ✗"} ${label}`);
  if (!cond) failures++;
};

console.log("Part 2 · static forcing audit (source-grep + JSON)\n");

// 1. No absolute-write score opcode (myScore is sim-owned).
console.log("blocks-shootout.ts:");
for (const banned of ["shootout_set_my_score", "shootout_set_rival_score", "shootout_set_round"]) {
  check(`no ${banned} opcode registered`, !blocksSrc.includes(banned));
}
// 2. Reporters are GoalCount, never Number.
check("reporters use setOutput(true, GOAL_COUNT)", blocksSrc.includes("setOutput(true, GOAL_COUNT)"));
check('no reporter typed as Number (setOutput(true, "Number"))', !blocksSrc.includes('setOutput(true, "Number")'));
// 3. Power inputs are Number-typed (so GoalCount reporters can't feed them).
const numberChecks = (blocksSrc.match(/setCheck\("Number"\)/g) || []).length;
check('set_power + change_power NUM inputs use .setCheck("Number") (>=2)', numberChecks >= 2);

// 4. Every playable task's requireBlockType is present in its toolbox.
console.log("\nworld-cup-penalties.json × toolbox.ts:");
const toolboxRegion = (name) => {
  const n = String(name).split("-")[1];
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

console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
