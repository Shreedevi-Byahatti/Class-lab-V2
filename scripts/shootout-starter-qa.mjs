/**
 * shootout-starter-qa — the ALL-14 playability proof for World Cup Shootout.
 *
 * For every PLAYABLE step it takes the step's SOLUTION (`solutionBlocks`, the
 * teacher key), compiles the Blockly JSON tree with a tiny interpreter, and
 * runs it against the step's ACTUAL stageConfig on the REAL sim — asserting
 * win + forced. Any drift between a solution, its config, or the sim fails
 * loudly. The shipped STARTERS are scaffolds (R1): each is asserted
 * structurally — the pre-placed shape is exactly the locked spec and the
 * child-built parts are genuinely EMPTY.
 *
 * Non-playable steps get structural invariants: quizzes are questions-only,
 * every beat has a visual (image/scene/explainer/question/interaction), every
 * referenced image exists on disk, no image is used twice, instructions stay
 * one-liners.
 *
 * Run:  node scripts/shootout-starter-qa.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createShootoutSim } from "../client/src/lib/blockly/stages/shootoutSim.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const lesson = JSON.parse(readFileSync(resolve(HERE, "../client/src/data/projects/world-cup-penalties.json"), "utf8"));
const PUB = resolve(HERE, "../client/public");

let failures = 0;
const check = (label, cond) => {
  console.log(`${cond ? "  ✓" : "  ✗"} ${label}`);
  if (!cond) failures++;
};

const STOP = "STOP";

/** Interpret a Blockly-JSON program against the task's config on the real sim. */
async function runProgram(task, blocksDoc) {
  const sim = createShootoutSim(task.stageConfig ?? {});
  const when = new Map();
  let droveRounds = false;
  const haltIfWon = () => { if (sim.won) throw new Error(STOP); };
  // (C2) student-created variables: the doc's top-level `variables` list maps
  // each id to the name the child typed; variables_set routes through the REAL
  // sim.setVar (the same slot routing the live stage uses).
  const varNames = new Map((blocksDoc?.variables ?? []).map((v) => [v.id, v.name]));

  const evalValue = (b) => {
    if (!b) return false;
    switch (b.type) {
      case "shootout_defender_blocking": return sim.defenderBlocking(b.fields?.LANE ?? "left");
      case "shootout_keeper_diving": return sim.keeperDiving(b.fields?.LANE ?? "left");
      case "shootout_my_score": return sim.myScore;
      case "shootout_rival_score": return sim.rivalScore;
      case "logic_compare": {
        const A = evalValue(b.inputs?.A?.block);
        const B = evalValue(b.inputs?.B?.block);
        const op = b.fields?.OP ?? "EQ";
        return op === "GT" ? A > B : op === "LT" ? A < B : A === B;
      }
      default: throw new Error(`starter-qa: unknown value block ${b.type}`);
    }
  };

  const shadowNum = (inp) => Number(inp?.block?.fields?.NUM ?? inp?.shadow?.fields?.NUM ?? 0);

  async function execChain(block) {
    for (let b = block; b; b = b.next?.block) await execOne(b);
  }
  async function execOne(b) {
    switch (b.type) {
      case "shootout_set_power": sim.setPower(Number(b.fields?.POWER ?? 0)); break;
      case "shootout_set_aim": sim.setAim(b.fields?.AIM ?? "centre"); break;
      case "variables_set": {
        // (C2) `set <kid's box> to <value>` — number shadow or the aim choice
        // block (shootout_aim_value). Routed by the REAL sim.setVar.
        const name = varNames.get(b.fields?.VAR?.id) ?? "";
        const inp = b.inputs?.VALUE;
        const aimWord = inp?.block?.fields?.AIM ?? inp?.shadow?.fields?.AIM;
        const value = aimWord !== undefined ? String(aimWord) : shadowNum(inp);
        sim.setVar(name, value);
        break;
      }
      case "shootout_change_power": sim.changePower(shadowNum(b.inputs?.NUM)); break;
      case "shootout_shoot": sim.shoot(); haltIfWon(); break;
      case "shootout_lift_cup": sim.liftCup(); haltIfWon(); break;
      case "shootout_feint": sim.feint(b.fields?.DIR ?? "centre"); break;
      case "controls_repeat_ext": {
        const n = shadowNum(b.inputs?.TIMES);
        for (let i = 0; i < n; i++) await execChain(b.inputs?.DO?.block);
        break;
      }
      case "controls_if": {
        const yes = evalValue(b.inputs?.IF0?.block);
        if (yes) await execChain(b.inputs?.DO0?.block);
        else if (b.inputs?.ELSE) await execChain(b.inputs.ELSE.block);
        break;
      }
      case "shootout_play": {
        droveRounds = true;
        for (let g = 0; g < 64; g++) {
          const { message, done } = sim.beginRound();
          if (done) break;
          for (const h of when.get(message) ?? []) await h();
          if (sim.endRound().over) break;
        }
        break;
      }
      default: throw new Error(`starter-qa: unknown statement block ${b.type}`);
    }
  }

  try {
    const roots = blocksDoc?.blocks?.blocks ?? [];
    // pass 1: register all whistle hats.
    for (const root of roots) {
      if (root.type === "event_when_whistle") {
        const body = root.inputs?.DO?.block;
        const arr = when.get("whistle") ?? [];
        arr.push(() => execChain(body));
        when.set("whistle", arr);
      }
    }
    // pass 2: run the flag chains (tally steps shoot inline; a legacy
    // shootout_play driver, if any, pumps the rounds here + sets droveRounds).
    for (const root of roots) {
      if (root.type === "event_when_flag_clicked") await execChain(root.next?.block);
    }
    // pass 3: a lone 🔔 whistle hat AUTO-DRIVES the rounds (drivesRounds=true —
    // its generator appends `await rt.playShootout()`), so when no explicit
    // driver ran, pump the rounds now, mirroring the real engine.
    if (when.has("whistle") && !droveRounds) {
      for (let g = 0; g < 64; g++) {
        const { message, done } = sim.beginRound();
        if (done) break;
        for (const h of when.get(message) ?? []) await h();
        if (sim.endRound().over) break;
      }
    }
  } catch (e) {
    if ((e instanceof Error ? e.message : String(e)) !== STOP) throw e;
  }
  return sim;
}

const PLAYABLE = new Set(["shootout"]);

/* ── R1 scaffold structure — the shipped starters must match the locked spec
 *    exactly: pre-placed shape present, child-built parts EMPTY. ── */
const chainOf = (b) => { const out = []; for (let x = b; x; x = x.next?.block) out.push(x); return out; };
const rootsOf = (t) => t.starterBlocks?.blocks?.blocks ?? [];
const flagChain = (t) => {
  const flag = rootsOf(t).find((r) => r.type === "event_when_flag_clicked");
  return flag ? chainOf(flag.next?.block) : null;
};
const whistleBody = (t) => {
  const hat = rootsOf(t).find((r) => r.type === "event_when_whistle");
  return hat ? chainOf(hat.inputs?.DO?.block) : null;
};
const types = (chain) => (chain ?? []).map((b) => b.type).join(",");

// The Act-1 tally steps + the qualifier stay STARTERLESS (the project seed, a
// lone green-flag hat, opens the canvas and the child builds everything).
const STARTERLESS_STEPS = [
  "first-firm-shot", "past-the-keeper", "raise-your-game", "qualify",
  "design-your-champion-kit",
];
const SCAFFOLD_CHECKS = Object.fromEntries(
  STARTERLESS_STEPS.map((id) => [id, (t) => t.starterBlocks === undefined]),
);
// The whistle-driven Act-2/final steps ship a SCAFFOLD: the 🔔 when-the-whistle
// hat is pre-placed (a G3-4 kid shouldn't have to hunt for the driver hat) with
// an EMPTY body the child fills. Assert the hat is present + the child part empty.
const SCAFFOLD_WHISTLE_STEPS = ["when-the-whistle-blows", "shake-the-marker", "the-decider"];
// DEBUG steps ship a FULL broken plan the child fixes (stepType "debug").
// The contract: a starter exists, it has the SAME block shape as the solution
// (only fields differ — the bug is a value, not a missing block), and running
// it on the step's own config visibly LOSES with the documented score.
const DEBUG_STEPS = {
  "read-the-keeper": { brokenScore: 2 },
};
const main = async () => {
  console.log(`starter-qa · ${lesson.title} · ${lesson.tasks.length} steps\n`);
  const seenImages = new Map();

  for (const [i, t] of lesson.tasks.entries()) {
    console.log(`— step ${i + 1} · ${t.id} (${t.stepType}/${t.stageType ?? "teach"})`);

    // universal structural invariants
    check(`instructions is a one-liner (${t.instructions.length} ≤ 120)`, t.instructions.length <= 120);
    for (const b of t.theory?.beats ?? []) {
      // `interaction` beats render a hands-on panel — that IS the visual.
      const visual = b.image || b.scene || b.explainer || b.interaction || b.type === "question";
      check(`beat "${(b.caption || b.explainer?.term || b.type).slice(0, 40)}" has a visual`, !!visual);
      if (b.image) {
        check(`  image exists: ${b.image}`, existsSync(resolve(PUB, "." + b.image)));
        const prev = seenImages.get(b.image);
        check(`  image unique (${b.image.split("/").pop()})`, !prev);
        seenImages.set(b.image, t.id);
      }
    }
    if (t.stepType === "checkpoint") {
      check("quiz holds ONLY questions", (t.theory?.beats ?? []).every((b) => b.type === "question"));
    }

    // scaffold structure (R1): every step with a spec must match it exactly
    if (SCAFFOLD_CHECKS[t.id]) {
      check("starter is the locked SCAFFOLD (child parts empty)", SCAFFOLD_CHECKS[t.id](t));
    }
    // whistle-driven steps: the 🔔 hat is pre-placed with an EMPTY body to fill.
    if (SCAFFOLD_WHISTLE_STEPS.includes(t.id)) {
      const body = whistleBody(t);
      check("ships a scaffold 🔔 whistle hat", body !== null);
      check("child part (whistle body) is EMPTY", body !== null && body.length === 0);
    }

    // debug steps: the broken pre-loaded plan must exist, mirror the
    // solution's SHAPE (bug is a field value, not a missing block), and
    // demonstrably LOSE on the step's own config at the documented score.
    if (DEBUG_STEPS[t.id]) {
      const spec = DEBUG_STEPS[t.id];
      check("debug step declares stepType 'debug'", t.stepType === "debug");
      check("debug starter (the broken plan) is present", !!t.starterBlocks);
      const sig = (blocks) => {
        const flag = (blocks?.blocks?.blocks ?? []).find((r) => r.type === "event_when_flag_clicked");
        const hat = (blocks?.blocks?.blocks ?? []).find((r) => r.type === "event_when_whistle");
        return `${types(flag ? chainOf(flag.next?.block) : [])}|${types(hat ? chainOf(hat.inputs?.DO?.block) : [])}`;
      };
      check("starter mirrors the solution's block shape (bug is a value)", sig(t.starterBlocks) === sig(t.solutionBlocks));
      const broken = await runProgram(t, t.starterBlocks);
      check(`broken starter LOSES at the documented score (${broken.myScore} of ${t.stageConfig.goalTarget}, expected ${spec.brokenScore})`, !broken.won && broken.myScore === spec.brokenScore);
    }

    // playable proof: the teacher-key SOLUTION must win, forced
    if (PLAYABLE.has(t.stageType)) {
      check("has a solutionBlocks teacher key", !!t.solutionBlocks);
      const sim = await runProgram(t, t.solutionBlocks);
      check(`SOLUTION wins on its own config (score ${sim.myScore}${t.stageConfig.winMode === "shootout" ? `-${sim.rivalScore}` : ""})`, sim.won);
      check("win satisfies the step's FORCING", sim.forcingSatisfied());
      if (typeof t.stageConfig.lives === "number") {
        check(`no lives lost by the intended run (${sim.livesLeft}/${t.stageConfig.lives})`, sim.livesLeft === t.stageConfig.lives);
      }
      const kn = t.stageConfig.keeperName;
      if ((t.stageConfig.keeper?.cover ?? "none") !== "none") {
        check(`keeper visible has a name (${kn ?? "MISSING"})`, typeof kn === "string" && kn.length > 0);
      }
    }
  }

  console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
  process.exit(failures === 0 ? 0 : 1);
};
main();
