/**
 * shootout-vars-check — the END-TO-END gate for TRUE student-created variables
 * (C2). Where shootout-playtest proves the SIM routing and shootout-toolbox-check
 * greps the wiring, this harness runs the REAL PIPELINE:
 *
 *   real solutionBlocks JSON  →  headless Blockly workspace  →  the repo's own
 *   generators (incl. the variables_set override)  →  generateRunCode (hat
 *   semantics)  →  executed with the worker-runtime scope shape
 *   (rt / registerTap / registerWhen / setVar)  →  the REAL shootoutSim.
 *
 * If the generator mapping breaks anywhere — the override stops emitting
 * `await setVar(...)`, runCode drops the flag stack, the sim routing changes,
 * or the shipped L2/L3 solutions drift from their configs — a check here FAILS.
 *
 * Run:  pnpm -F @class-lab/api exec tsx ../scripts/shootout-vars-check.ts
 * (tsx, not plain node: Blockly's node entry is CJS and needs esbuild interop.)
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import * as Blockly from "blockly/core";
import "blockly/blocks";
import { installBlocklyLocale } from "../client/src/lib/blockly/locale";
import "../client/src/lib/blockly/blocks"; // flag hat + friends
import "../client/src/lib/blockly/blocks-shootout"; // shootout verbs + variables_set override + shootout_aim_value
import "../client/src/lib/blockly/blocks-shootout-events"; // 🔔 whistle hat
import { generateRunCode } from "../client/src/lib/blockly/runCode";
import { createShootoutSim, type ShootoutConfig } from "../client/src/lib/blockly/stages/shootoutSim";

installBlocklyLocale();

const HERE = dirname(fileURLToPath(import.meta.url));
const lesson = JSON.parse(
  readFileSync(resolve(HERE, "../client/src/data/projects/world-cup-penalties.json"), "utf8"),
);

let failures = 0;
const check = (label: string, cond: unknown) => {
  console.log(`${cond ? "  ✓" : "  ✗"} ${label}`);
  if (!cond) failures++;
};

const STOP = "STOP";

/** Blockly-JSON workspace state → generated JS via the REAL generateRunCode. */
function generate(state: object): string {
  const ws = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(state as never, ws);
    return generateRunCode(ws as never, { strict: true });
  } finally {
    ws.dispose();
  }
}

/** Execute generated code with the worker-runtime scope shape against the real sim. */
async function runGenerated(code: string, config: ShootoutConfig) {
  const sim = createShootoutSim(config);
  const rt = {
    setAim: async (dir: string) => sim.setAim(dir as never),
    setPower: async (n: number) => sim.setPower(n),
    changePower: async (n: number) => sim.changePower(n),
    shoot: async () => {
      sim.shoot();
      if (sim.won) throw new Error(STOP); // halt-on-win (worker parity)
    },
  };
  const setVar = async (name: string, value: unknown) => sim.setVar(name, value);
  // Mirrors worker-runtime.ts runProgram: (rt, registerTap, registerWhen, setVar).
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const fn = new Function(
    "rt",
    "registerTap",
    "registerWhen",
    "setVar",
    "return (async () => {\n" + code + "\n})();",
  );
  try {
    await fn(rt, () => {}, () => {}, setVar);
  } catch (e) {
    if ((e instanceof Error ? e.message : String(e)) !== STOP) throw e;
  }
  return sim;
}

const taskById = (id: string) => {
  const t = (lesson.tasks as Array<Record<string, unknown>>).find((x) => x.id === id);
  if (!t) throw new Error(`task ${id} missing from world-cup-penalties.json`);
  return t as { stageConfig: ShootoutConfig; solutionBlocks: object };
};

async function main() {
  // ── 1. the SHIPPED L2 solution through the real generator ──
  console.log("first-firm-shot · shipped solution through the REAL generator:");
  const l2 = taskById("first-firm-shot");
  const l2code = generate(l2.solutionBlocks);
  check("generated code assigns the kid's variable (power = 3)", /\bpower = 3;/.test(l2code));
  check('generated code mirrors the write (await setVar("power", power))', l2code.includes('await setVar("power", power)'));
  check("generated code shoots (await rt.shoot())", l2code.includes("await rt.shoot()"));
  {
    const sim = await runGenerated(l2code, l2.stageConfig);
    check("solution WINS on the step's own config (1 goal, forced)", sim.myScore === 1 && sim.forcingSatisfied());
  }
  {
    // no-set cheat: flag → shoot only (the box was never filled).
    const sim = await runGenerated(
      generate({
        blocks: { languageVersion: 0, blocks: [
          { type: "event_when_flag_clicked", id: "f", next: { block: { type: "shootout_shoot", id: "s" } } },
        ] },
      }),
      l2.stageConfig,
    );
    check("cheat: never sets the variable → power 0 → no goal", sim.myScore === 0 && !sim.forcingSatisfied());
  }
  {
    // kid-proof: a MIS-NAMED box still drives the single power slot.
    const sim = await runGenerated(
      generate({
        variables: [{ name: "kick strength", id: "vK" }],
        blocks: { languageVersion: 0, blocks: [
          { type: "event_when_flag_clicked", id: "f", next: { block: {
            type: "variables_set", id: "v", fields: { VAR: { id: "vK" } },
            inputs: { VALUE: { shadow: { type: "math_number", fields: { NUM: 3 } } } },
            next: { block: { type: "shootout_shoot", id: "s" } },
          } } },
        ] },
      }),
      l2.stageConfig,
    );
    check("kid-proof: mis-named box ('kick strength' = 3) still scores (single-slot routing)", sim.myScore === 1 && sim.forcingSatisfied());
  }

  // ── 2. the SHIPPED L3 solution (aim CHOICE box + power NUMBER box) ──
  console.log("\npast-the-keeper · shipped solution through the REAL generator:");
  const l3 = taskById("past-the-keeper");
  const l3code = generate(l3.solutionBlocks);
  check('generated code sets the aim variable to a side (aim = "left")', /\baim = "left";/.test(l3code));
  check('generated code mirrors BOTH writes (setVar aim + setVar power)', l3code.includes('await setVar("aim", aim)') && l3code.includes('await setVar("power", power)'));
  {
    const sim = await runGenerated(l3code, l3.stageConfig);
    check("solution WINS past the centre keeper (1 goal, forced)", sim.myScore === 1 && sim.forcingSatisfied());
    check("the aim box drove the sim (aim = left, not centre)", sim.aim === "left");
  }
  {
    // cheat: only power set → centre default → Kova catches it.
    const sim = await runGenerated(
      generate({
        variables: [{ name: "power", id: "vP" }],
        blocks: { languageVersion: 0, blocks: [
          { type: "event_when_flag_clicked", id: "f", next: { block: {
            type: "variables_set", id: "v", fields: { VAR: { id: "vP" } },
            inputs: { VALUE: { shadow: { type: "math_number", fields: { NUM: 3 } } } },
            next: { block: { type: "shootout_shoot", id: "s" } },
          } } },
        ] },
      }),
      l3.stageConfig,
    );
    check("cheat: no aim box → default centre → the centre keeper saves it", sim.myScore === 0 && !sim.forcingSatisfied());
  }

  // ── 3. hat semantics at the generator (the L9 quiz claim, proven) ──
  console.log("\nknockout-check Q2 · the loose block never runs (generator-level proof):");
  const q2 = (lesson.tasks as Array<Record<string, unknown>>).find((t) => t.id === "knockout-check") as {
    theory: { beats: Array<{ blocks?: { blocks: { blocks: Array<{ type: string }> } }; options?: unknown }> };
  };
  const figure = q2.theory.beats.find((b) => b.blocks)?.blocks;
  check("the quiz ships a real code figure (beat.blocks present)", !!figure);
  if (figure) {
    const roots = figure.blocks.blocks;
    check("figure has the 🔔 hat AND a loose top-level set-power (two roots)", roots.length === 2 && roots.some((r) => r.type === "event_when_whistle") && roots.some((r) => r.type === "shootout_set_power"));
    const code = generate(figure as object);
    check("generated code sets power 3 (inside the whistle rule)", code.includes("rt.setPower(3)"));
    check("generated code NEVER emits the loose set-power-5 (the quiz's correct answer)", !code.includes("rt.setPower(5)"));
  }

  console.log("\nreserved runtime names (audit fix) · a kid variable named 'rt' must not shadow the runtime:");
  {
    // variables_set for a variable literally named "rt" under the whistle hat.
    const rtVar = {
      blocks: {
        languageVersion: 0,
        blocks: [{
          type: "event_when_whistle", id: "rvhat",
          inputs: { DO: { block: {
            type: "variables_set", id: "rvset",
            fields: { VAR: { id: "rvid", name: "rt", type: "" } },
            inputs: { VALUE: { shadow: { type: "math_number", id: "rvnum", fields: { NUM: 3 } } } },
          } } },
        }],
      },
      variables: [{ name: "rt", id: "rvid" }],
    };
    const code = generate(rtVar);
    check("generated code never declares a bare `rt` (Blockly renamed the variable)", !/\bvar rt\b/.test(code) && !/\brt\s*=\s*3/.test(code));
    check("the renamed variable still mirrors to the sim via setVar('rt', …)", code.includes('setVar("rt"'));
  }

  console.log("\ndrawer shadows (teardown fix) · no dead-end in either slot configuration:");
  {
    const { buildShootoutVariablesFlyout, setShootoutVariableSlots } = await import(
      "../client/src/lib/blockly/toolbox"
    );
    const ws = new Blockly.Workspace();
    try {
      const vm = ws.getVariableMap();
      // Blockly v12 createVariable lives on the map (workspace alias exists too).
      (vm as unknown as { createVariable: (n: string) => void }).createVariable("aim");
      (vm as unknown as { createVariable: (n: string) => void }).createVariable("strength");
      const shapes = (slots: Array<"power" | "aim">) => {
        setShootoutVariableSlots(slots);
        const items = buildShootoutVariablesFlyout(ws as never);
        const xml = items.map((el: Element) => el.outerHTML).join("\n");
        return {
          chooserCount: (xml.match(/shootout_aim_value/g) || []).length,
          numberCount: (xml.match(/math_number/g) || []).length,
          looseChooser: items.some(
            (el: Element) => el.tagName === "block" && el.getAttribute("type") === "shootout_aim_value",
          ),
        };
      };
      const l3 = shapes(["aim", "power"]);
      check("L3 drawer: aim-named box gets the chooser, mis-named keeps a NUMBER path", l3.numberCount >= 1 && l3.chooserCount >= 1);
      check("L3 drawer: loose side block present (any box can receive a word)", l3.looseChooser);
      const l2 = shapes(["power"]);
      check("L2 drawer: no aim chooser anywhere (power-only lesson)", l2.chooserCount === 0 && !l2.looseChooser);
      setShootoutVariableSlots(undefined);
    } finally {
      ws.dispose();
    }
  }

  console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("shootout-vars-check crashed:", e);
  process.exit(1);
});
