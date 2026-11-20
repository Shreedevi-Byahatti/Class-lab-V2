#!/usr/bin/env node
/**
 * capstone-check — the capstone's nest-check. Proves, by SIMULATING block
 * programs against the home's real STRUCTURE, that the two concepts a green
 * eval is blind to are genuinely FORCED:
 *
 *   LANTERNS (nested loops): the home has `walls` walls of `hooks` hooks and a
 *     cursor at (wall,hook). `hangLantern` fills the cursor + advances the hook
 *     and FAILS the run past the last hook ("that wall is full!") — no wrap;
 *     `nextWall` resets the hook + advances the wall. Win = every wall full.
 *     We prove: (a) the INTENDED loop-inside-a-loop WINS, and (b) NO flat
 *     (non-nested) program within `maxBlocks` wins — in particular the named
 *     cheat, a flat `repeat walls*hooks [hangLantern]`, CRASHES on the 1st wall.
 *
 *   PLATES (if-else): a FIXED, deterministic taken/empty `spotsPattern`. A
 *     cursor advances across spots; `setPlate` sets + advances but FAILS on a
 *     taken spot ("something's there!"); `skipSpot` advances without setting;
 *     the `spotTaken` sensor reads the current spot. Win = every EMPTY spot has
 *     a plate. We prove: (a) the INTENDED looped if/ELSE WINS, (b) a flat
 *     `repeat N [setPlate]` CRASHES on the first taken spot, (c) a one-branch
 *     `if spotTaken [skipSpot]` (no else) leaves the empty spots BARE (never
 *     wins), and (d) NO flat conditionless program within `maxBlocks` wins (so
 *     the pattern cannot be hardcoded or matched by a short flat loop — the
 *     if/else is required).
 *
 * This is how the forcing is verified with NO UI. The simulator mirrors
 * CapstoneStage.tsx's handlers + getResult exactly.
 *
 *   node scripts/capstone-check.mjs <lesson-id>
 *
 * Exit 1 on any failed proof.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const id = process.argv[2];
if (!id) { console.error("usage: node scripts/capstone-check.mjs <lesson-id>"); process.exit(2); }
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${id}.json`), "utf8"));

// ── Toolbox-sensor guard support. The sim models ONLY the deterministic
//    `spotTaken` sensor; it is BLIND to the alternating `catLooking` gaze that
//    `sensor_light_on` emits. So a structured plates step MUST expose only
//    `sensor_spot_taken` and never `sensor_light_on`, or a child could branch an
//    if/else the sim can't see. We assert that against the real toolbox source
//    so the sim can never silently diverge from the child's actual sensor.
const TOOLBOX_SRC = readFileSync(join(ROOT, "client/src/lib/blockly/toolbox.ts"), "utf8");

// map a lesson `toolbox` name (e.g. "capstone-plates") -> its export const name.
function toolboxConstFor(name) {
  const re = new RegExp(`"${name.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}"\\s*:\\s*([A-Za-z0-9_]+)`);
  const m = TOOLBOX_SRC.match(re);
  return m ? m[1] : null;
}

// extract the balanced `{ ... }` body of `export const NAME = { ... };`.
function toolboxBody(constName) {
  const start = TOOLBOX_SRC.indexOf(`export const ${constName} = {`);
  if (start < 0) return null;
  let i = TOOLBOX_SRC.indexOf("{", start), depth = 0;
  for (let j = i; j < TOOLBOX_SRC.length; j++) {
    const ch = TOOLBOX_SRC[j];
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) return TOOLBOX_SRC.slice(i, j + 1); }
  }
  return null;
}

// block `type` values present in a named toolbox (null if it can't be resolved).
function toolboxBlockTypes(name) {
  const constName = toolboxConstFor(name);
  if (!constName) return null;
  const body = toolboxBody(constName);
  if (!body) return null;
  return [...body.matchAll(/type:\s*"([^"]+)"/g)].map((m) => m[1]);
}

// ── A tiny structured "machine" that mirrors CapstoneStage's handlers. A verb
//    that violates the geometry THROWS (a run crash, exactly like a maze wall).

function lanternMachine(cfg) {
  const W = cfg.walls, H = cfg.hooks;
  const fill = Array(W).fill(0);
  let wall = 0, hook = 0;
  return {
    hang() {
      if (wall >= W) throw new Error("no more walls");
      if (hook >= H) throw new Error("that wall is full");
      fill[wall] += 1; hook += 1;
    },
    nextWall() { wall += 1; hook = 0; },
    win() { return fill.length === W && fill.every((n) => n === H); },
  };
}

function plateMachine(cfg) {
  const pat = cfg.spotsPattern;
  const plated = new Set();
  let i = 0;
  return {
    setPlate() {
      if (i >= pat.length) throw new Error("no more spots");
      if (pat[i] === "taken") throw new Error("something's there");
      plated.add(i); i += 1;
    },
    skip() { if (i < pat.length) i += 1; },
    spotTaken() { return i < pat.length && pat[i] === "taken"; },
    win() { return pat.every((s, k) => s === "taken" || plated.has(k)); },
  };
}

// ── A minimal program interpreter over an AST. Verb nodes call the machine;
//    control nodes (repeat / ifelse) recurse. A machine throw => {crashed}.
//    Verbs are capped so a runaway loop can't spin forever (the real worker
//    halts too; here we just bound the step budget).
const STEP_CAP = 100000;

function execProgram(prog, machine) {
  let steps = 0;
  const tick = () => { if (++steps > STEP_CAP) throw new Error("__cap__"); };
  function run(nodes) {
    for (const n of nodes) {
      tick();
      if (n.t === "hang") machine.hang();
      else if (n.t === "nextWall") machine.nextWall();
      else if (n.t === "setPlate") machine.setPlate();
      else if (n.t === "skip") machine.skip();
      else if (n.t === "repeat") { for (let k = 0; k < n.k; k++) run(n.body); }
      else if (n.t === "ifelse") {
        const cond = n.cond === "spotTaken" ? machine.spotTaken() : false;
        if (cond) run(n.then);
        else if (n.els) run(n.els);
      } else throw new Error(`unknown node ${n.t}`);
    }
  }
  try {
    run(prog);
    return { crashed: false, win: machine.win() };
  } catch (e) {
    if (e.message === "__cap__") return { crashed: true, capped: true, win: false };
    return { crashed: true, win: false };
  }
}

// meaningful-block count (mirrors AppLabPanel.masteryStars: repeat/if/verb/sensor
// each = 1; the loop's shadow number is not counted). An `ifelse` node = the
// controls_if block (1) + its sensor condition (1); its branch bodies count
// their own blocks.
function blocks(nodes) {
  let n = 0;
  for (const x of nodes) {
    if (x.t === "repeat") n += 1 + blocks(x.body);
    else if (x.t === "ifelse") n += 2 /* if + sensor */ + blocks(x.then) + (x.els ? blocks(x.els) : 0);
    else n += 1;
  }
  return n;
}

// ── FLAT program enumerator: sequences of atoms where an atom is a single verb
//    OR ONE non-nested loop `repeat k [verbs]`. Nested loops are deliberately
//    NOT generated, so "no flat program wins" == nesting is required. Mirrors
//    scripts/nest-check.mjs's flatPrograms.
function* flatPrograms(verbs, budget, maxK) {
  // all non-empty verb-only bodies up to length (budget-1) (a loop is 1+body)
  const bodies = [];
  {
    let cur = [[]];
    for (let len = 0; len < Math.max(1, budget - 1); len++) {
      const nxt = [];
      for (const b of cur) for (const v of verbs) nxt.push([...b, { t: v }]);
      bodies.push(...nxt); cur = nxt;
    }
  }
  function* rec(atoms, used) {
    yield atoms;
    for (const v of verbs) if (used + 1 <= budget) yield* rec([...atoms, { t: v }], used + 1);
    for (const body of bodies) {
      const cost = 1 + body.length;
      if (used + cost <= budget) {
        for (let k = 1; k <= maxK; k++) yield* rec([...atoms, { t: "repeat", k, body }], used + cost);
      }
    }
  }
  yield* rec([], 0);
}

// Find the cheapest FLAT program that WINS (null if none). We de-dupe by the
// concrete win, reporting a human-readable label.
function cheapestFlatWin(verbs, budget, maxK, makeMachine) {
  let best = null;
  for (const prog of flatPrograms(verbs, budget, maxK)) {
    const b = blocks(prog);
    if (best && b >= best.b) continue;
    const r = execProgram(prog, makeMachine());
    if (r.win) best = { b, label: label(prog) };
  }
  return best;
}

function label(nodes) {
  return nodes.map((n) => {
    if (n.t === "repeat") return `repeat ${n.k}[${label(n.body)}]`;
    if (n.t === "ifelse") return `if(${n.cond})[${label(n.then)}]${n.els ? `else[${label(n.els)}]` : ""}`;
    return { hang: "hang", nextWall: "nextWall", setPlate: "setPlate", skip: "skip" }[n.t];
  }).join(" ");
}

// ─────────────────────────────────────────────────────────────────────────────
let fail = false;
const pass = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { fail = true; console.log(`  ✗ ${m}`); };

console.log(`capstone-check ${id}`);
let checkedLanterns = 0, checkedPlates = 0;

for (const task of lesson.tasks ?? []) {
  const c = task.stageConfig;
  if (!c || task.stageType !== "capstone") continue;

  // ── LANTERNS (structured nested loops) ──────────────────────────────────
  if (c.piece === "lanterns" && c.walls != null && c.hooks != null) {
    checkedLanterns++;
    const W = c.walls, H = c.hooks, budget = c.maxBlocks ?? W * H;
    console.log(`\n  [${task.id}] lanterns — ${W} walls x ${H} hooks, maxBlocks ${budget}`);

    // (a) INTENDED nested program wins: repeat W [ repeat H [hang] nextWall ]
    const intended = [{ t: "repeat", k: W, body: [{ t: "repeat", k: H, body: [{ t: "hang" }] }, { t: "nextWall" }] }];
    const ri = execProgram(intended, lanternMachine(c));
    const ib = blocks(intended);
    if (ri.win && ib <= budget) pass(`INTENDED nested wins: ${label(intended)} = ${ib} blocks (<= ${budget})`);
    else bad(`INTENDED nested did NOT win cleanly (win=${ri.win} crashed=${ri.crashed} blocks=${ib}/${budget}) — ${label(intended)}`);

    // (b) named cheat: flat repeat W*H [hang] must CRASH (that wall is full)
    const flat = [{ t: "repeat", k: W * H, body: [{ t: "hang" }] }];
    const rf = execProgram(flat, lanternMachine(c));
    if (rf.crashed && !rf.win) pass(`CHEAT flat repeat ${W * H}[hang] fails (crashes on a full wall) — nesting not bypassed`);
    else bad(`CHEAT flat repeat ${W * H}[hang] did NOT fail (win=${rf.win} crashed=${rf.crashed})`);

    // (c) FULL flat enumeration: no non-nested program within budget may win
    const win = cheapestFlatWin(["hang", "nextWall"], budget, W * H + 2, () => lanternMachine(c));
    if (win) bad(`a FLAT (non-nested) program wins within budget — ${win.label} = ${win.b} blocks (maxBlocks ${budget}). Nesting NOT forced.`);
    else pass(`NO flat (non-nested) program <= ${budget} blocks wins — a loop-inside-a-loop is required`);
  }

  // ── PLATES (structured if-else) ─────────────────────────────────────────
  if (c.piece === "plates" && Array.isArray(c.spotsPattern)) {
    checkedPlates++;
    const pat = c.spotsPattern, N = pat.length, budget = c.maxBlocks ?? N;
    const empties = pat.filter((s) => s === "empty").length;
    console.log(`\n  [${task.id}] plates — pattern [${pat.join(",")}] (${empties} empty), maxBlocks ${budget}`);

    // (guard) the toolbox must expose ONLY the sim-modeled sensor. If it ever
    //   offered sensor_light_on (the alternating gaze the sim is BLIND to), a
    //   child could branch an if/else the simulator can't verify.
    if (task.toolbox) {
      const types = toolboxBlockTypes(task.toolbox);
      if (!types) bad(`could not resolve toolbox "${task.toolbox}" in toolbox.ts to audit its sensors`);
      else if (types.includes("sensor_light_on")) bad(`toolbox "${task.toolbox}" exposes sensor_light_on — the sim is BLIND to it; a structured plates step must use only sensor_spot_taken`);
      else if (!types.includes("sensor_spot_taken")) bad(`toolbox "${task.toolbox}" is missing sensor_spot_taken — the only sensor the sim models`);
      else pass(`toolbox "${task.toolbox}" exposes only the sim-modeled sensor (sensor_spot_taken, no sensor_light_on)`);
    }

    // (a) INTENDED looped if/ELSE wins: repeat N [ if spotTaken [skip] else [setPlate] ]
    const intended = [{ t: "repeat", k: N, body: [{ t: "ifelse", cond: "spotTaken", then: [{ t: "skip" }], els: [{ t: "setPlate" }] }] }];
    const ri = execProgram(intended, plateMachine(c));
    const ib = blocks(intended);
    if (ri.win && ib <= budget) pass(`INTENDED if/else wins: ${label(intended)} = ${ib} blocks (<= ${budget})`);
    else bad(`INTENDED if/else did NOT win cleanly (win=${ri.win} crashed=${ri.crashed} blocks=${ib}/${budget})`);

    // (b) CHEAT flat repeat N [setPlate] must CRASH on the first taken spot
    const flat = [{ t: "repeat", k: N, body: [{ t: "setPlate" }] }];
    const rf = execProgram(flat, plateMachine(c));
    if (rf.crashed && !rf.win) pass(`CHEAT flat repeat ${N}[setPlate] fails (crashes on a taken spot)`);
    else bad(`CHEAT flat repeat ${N}[setPlate] did NOT fail (win=${rf.win} crashed=${rf.crashed})`);

    // (c) CHEAT one-branch if (no else) leaves empty spots BARE (never wins)
    const oneBranch = [{ t: "repeat", k: N, body: [{ t: "ifelse", cond: "spotTaken", then: [{ t: "skip" }] }] }];
    const ro = execProgram(oneBranch, plateMachine(c));
    if (!ro.win) pass(`CHEAT one-branch if (skip only, no else) never wins — the ELSE is required`);
    else bad(`CHEAT one-branch if WON without an else (win=${ro.win}) — else NOT forced`);

    // (d) FULL flat conditionless enumeration: no hardcoded / periodic-loop
    //     program within budget may win (so the if/else can't be sidestepped)
    const win = cheapestFlatWin(["setPlate", "skip"], budget, N + 2, () => plateMachine(c));
    if (win) bad(`a FLAT conditionless program wins within budget — ${win.label} = ${win.b} blocks (maxBlocks ${budget}). if/else NOT forced.`);
    else pass(`NO flat conditionless program <= ${budget} blocks wins — a looped if/else is required`);
  }
}

if (checkedLanterns === 0 && checkedPlates === 0) {
  console.log("  (no structured lanterns/plates steps found — nothing to prove)");
}
console.log(fail ? "\n✗ capstone-check FAILED\n" : `\n✓ capstone-check passed (${checkedLanterns} lantern + ${checkedPlates} plate step(s))\n`);
process.exit(fail ? 1 : 0);
