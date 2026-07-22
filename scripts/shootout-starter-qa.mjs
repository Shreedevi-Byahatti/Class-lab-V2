/**
 * shootout-starter-qa — the ALL-14 playability proof for World Cup Shootout.
 *
 * For every PLAYABLE step it takes the step's ACTUAL starterBlocks from the
 * lesson JSON (currently the pre-placed solutions of the TESTING commit),
 * compiles the Blockly JSON tree with a tiny interpreter, and runs it against
 * the step's ACTUAL stageConfig on the REAL sim — asserting win + forced.
 * Any drift between a starter, its config, or the sim fails loudly.
 *
 * (After the testing starters are reverted, repoint this at each step's
 * intendedSolution encoding — the interpreter stays.)
 *
 * Non-playable steps get structural invariants: quizzes are questions-only,
 * every beat has a visual (image/scene/explainer/question), every referenced
 * image exists on disk, no image is used twice, instructions stay one-liners.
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

/** Interpret one step's starterBlocks against its own config on the real sim. */
async function runStarter(task) {
  const sim = createShootoutSim(task.stageConfig ?? {});
  const when = new Map();
  const haltIfWon = () => { if (sim.won) throw new Error(STOP); };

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
    const roots = task.starterBlocks?.blocks?.blocks ?? [];
    // pass 1: register all when-hats; pass 2: run the flag chains
    for (const root of roots) {
      if (root.type === "event_when_whistle") {
        const body = root.inputs?.DO?.block;
        const arr = when.get("whistle") ?? [];
        arr.push(() => execChain(body));
        when.set("whistle", arr);
      }
    }
    for (const root of roots) {
      if (root.type === "event_when_flag_clicked") await execChain(root.next?.block);
    }
  } catch (e) {
    if ((e instanceof Error ? e.message : String(e)) !== STOP) throw e;
  }
  return sim;
}

const PLAYABLE = new Set(["shootout"]);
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

    // playable proof
    if (PLAYABLE.has(t.stageType)) {
      const sim = await runStarter(t);
      check(`starter WINS on its own config (score ${sim.myScore}${t.stageConfig.winMode === "shootout" ? `-${sim.rivalScore}` : ""})`, sim.won);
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
