#!/usr/bin/env node
/**
 * nest-check — proves a nested-loops maze actually FORCES nesting.
 *
 * The eval gate's "forced" check only tests that a forcing FIELD is present; it
 * never simulates whether a NON-NESTED program still wins at full stars. For a
 * nested-loops lesson that is the whole point: masteryStars (AppLabPanel.tsx
 * ~109-129) awards 3 stars to ANY within-budget program that contains a
 * controls_repeat_ext, so if any FLAT (non-nested) <=maxBlocks program that
 * contains a loop reaches the goal, nesting is NOT the unique mastery path.
 *
 * This enumerates the full space of flat programs — sequences of atoms where an
 * atom is a single move OR a single (non-nested) loop `repeat K [moves]` — with
 * total meaningful blocks <= maxBlocks and containing >=1 loop, tries every loop
 * count, and reports the cheapest one that wins. If one wins within budget the
 * maze FAILS (nesting bypassable). Nested programs (a loop inside a loop) are
 * deliberately NOT generated, so a pass means only nesting fits the budget.
 *
 *   node scripts/nest-check.mjs <lesson-id>
 *
 * Move sim matches the engine: cardinal u/d/l/r honor crashOnWall (a blocked
 * cardinal move fails the run); a rightward JUMP (+2) NEVER crashes — it bonks
 * and no-ops even under crashOnWall (MazeStage.jump). Win = trace all drawTarget
 * tiles, else reach targetPos.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const id = process.argv[2];
if (!id) { console.error("usage: node scripts/nest-check.mjs <lesson-id>"); process.exit(2); }
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${id}.json`), "utf8"));

const MOVES = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0], j: [2, 0] };
const DIRS = Object.keys(MOVES);

// Simulate a flat move string. Returns { x, y, trail } or null on crash.
// crashOnWall: a blocked CARDINAL move fails the run; a blocked JUMP no-ops
// (matches MazeStage.jump, which bonks and never crashes). No crashOnWall: all
// blocked moves no-op (matches eval-lesson.mazeReaches).
function run(cfg, moves) {
  const { cols, rows } = cfg.gridSize;
  const wall = new Set((cfg.obstacles ?? []).map((o) => `${o.x},${o.y}`));
  const crash = !!cfg.crashOnWall;
  let x = cfg.startPos.x, y = cfg.startPos.y;
  const trail = new Set([`${x},${y}`]);
  const blocked = (a, b) => a < 0 || b < 0 || a >= cols || b >= rows || wall.has(`${a},${b}`);
  for (const m of moves) {
    const [dx, dy] = MOVES[m];
    const nx = x + dx, ny = y + dy;
    if (blocked(nx, ny)) { if (crash && m !== "j") return null; continue; }
    x = nx; y = ny; trail.add(`${x},${y}`);
  }
  return { x, y, trail };
}

const won = (cfg, r) => {
  if (!r) return false;
  if (cfg.drawTarget && cfg.drawTarget.length) return cfg.drawTarget.every((c) => r.trail.has(`${c.x},${c.y}`));
  return r.x === cfg.targetPos.x && r.y === cfg.targetPos.y;
};

// All move sequences of length 1..maxLen (for loop bodies and stacks).
function bodies(maxLen) {
  let cur = [[]], all = [];
  for (let n = 0; n < maxLen; n++) {
    const nxt = [];
    for (const b of cur) for (const m of DIRS) nxt.push([...b, m]);
    all.push(...nxt); cur = nxt;
  }
  return all; // excludes the empty body
}

// Enumerate FLAT programs (atoms = move or single loop) with total meaningful
// blocks <= budget and >=1 loop. Yields { atoms, loops } where a loop atom is
// {loop:true, body}. K is left free (tried later).
function* flatPrograms(budget) {
  const B = bodies(Math.max(1, budget - 1)); // a loop is 1 (repeat) + body
  function* rec(atoms, used, loops) {
    if (loops >= 1 && used <= budget) yield atoms;
    // add a single move (1 block)
    if (used + 1 <= budget) {
      for (const m of DIRS) yield* rec([...atoms, { move: m }], used + 1, loops);
    }
    // add a single flat loop (1 + body.length blocks)
    for (const body of B) {
      const cost = 1 + body.length;
      if (used + cost <= budget) yield* rec([...atoms, { loop: true, body }], used + cost, loops + 1);
    }
  }
  yield* rec([], 0, 0);
}

function cheapestFlatWin(cfg) {
  const budget = cfg.maxBlocks ?? 6;
  const maxK = (cfg.gridSize.cols + cfg.gridSize.rows) * 2;
  let best = null;
  for (const atoms of flatPrograms(budget)) {
    const blocks = atoms.reduce((s, a) => s + (a.loop ? 1 + a.body.length : 1), 0);
    if (best && blocks >= best.blocks) continue; // only care about a cheaper win
    const loopIdx = atoms.map((a, i) => (a.loop ? i : -1)).filter((i) => i >= 0);
    // try every K assignment for the loops
    const kdims = loopIdx.map(() => maxK);
    const total = kdims.reduce((a, b) => a * b, 1);
    for (let n = 0; n < total; n++) {
      let rem = n; const ks = kdims.map((d) => { const v = rem % d; rem = Math.floor(rem / d); return v + 1; });
      const moves = [];
      let li = 0;
      for (const a of atoms) {
        if (a.loop) { const k = ks[li++]; for (let t = 0; t < k; t++) moves.push(...a.body); }
        else moves.push(a.move);
      }
      if (won(cfg, run(cfg, moves))) {
        const label = atoms.map((a, i) => a.loop ? `repeat ${ks[loopIdx.indexOf(i)]}[${a.body.join("")}]` : a.move).join(" ");
        best = { blocks, label };
        break;
      }
    }
  }
  return best;
}

let fail = false;
console.log(`nest-check ${id}`);
for (const task of lesson.tasks ?? []) {
  const c = task.stageConfig;
  if (!c || !c.gridSize) continue;
  const req = c.requireBlockType ?? [];
  if (!req.includes("controls_repeat_ext")) continue;
  if (c.gateCount != null || c.stealth) continue; // hard-forced by other means
  const nestedIntent = ((task.intendedSolution ?? "").match(/repeat/gi) ?? []).length >= 2;
  if (!nestedIntent) continue;
  const flat = cheapestFlatWin(c);
  const budget = c.maxBlocks ?? 6;
  if (flat) {
    fail = true;
    console.log(`  ✗ ${task.id}: a FLAT (non-nested) program wins within budget — ${flat.label} = ${flat.blocks} blocks (maxBlocks ${budget}). Nesting NOT the unique 3★ path.`);
  } else {
    console.log(`  ✓ ${task.id}: no flat <=${budget}-block program with a loop wins — nesting required.`);
  }
}
console.log(fail ? "✗ nest-check FAILED\n" : "✓ nest-check passed\n");
process.exit(fail ? 1 : 0);
