#!/usr/bin/env node
/**
 * nest-check — proves a nested-loops maze actually FORCES nesting.
 *
 * The eval gate's "forced" check only tests that a forcing FIELD is present; it
 * never simulates whether a FLAT single loop still wins within the block budget.
 * For a nested-loops lesson that is the whole point. This script enumerates every
 * flat single-loop program `repeat K [ body ]` (body = a short move sequence) up
 * to maxBlocks and reports the CHEAPEST one that wins. If that cost <= maxBlocks,
 * the flat loop earns full stars too → nesting is NOT the unique mastery path → FAIL.
 *
 *   node scripts/nest-check.mjs <lesson-id>
 *
 * A maze is checked only if requireBlockType includes controls_repeat_ext AND it
 * isn't hard-forced by gateCount/stealth (those force the concept by other means).
 * Movement matches the engine: u/d/l/r + rightward jump(+2). crashOnWall → a move
 * into a wall/edge fails the program; otherwise it's a no-op (matches eval BFS sim).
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

// Simulate a flat program `repeat K [body]`. Returns { pos, trail } or null on crash.
function run(cfg, K, body) {
  const { cols, rows } = cfg.gridSize;
  const wall = new Set((cfg.obstacles ?? []).map((o) => `${o.x},${o.y}`));
  const crash = !!cfg.crashOnWall;
  let x = cfg.startPos.x, y = cfg.startPos.y;
  const trail = new Set([`${x},${y}`]);
  const blocked = (a, b) => a < 0 || b < 0 || a >= cols || b >= rows || wall.has(`${a},${b}`);
  for (let k = 0; k < K; k++) {
    for (const m of body) {
      const [dx, dy] = MOVES[m];
      const nx = x + dx, ny = y + dy;
      if (blocked(nx, ny)) { if (crash) return null; continue; } // crash or no-op
      x = nx; y = ny; trail.add(`${x},${y}`);
    }
  }
  return { x, y, trail };
}

function winsFlat(cfg) {
  const draw = cfg.drawTarget && cfg.drawTarget.length > 0;
  const t = cfg.targetPos;
  const targetTiles = draw ? cfg.drawTarget.map((c) => `${c.x},${c.y}`) : null;
  const maxBlocks = cfg.maxBlocks ?? Infinity;
  const maxK = (cfg.gridSize.cols + cfg.gridSize.rows) * 2;
  let best = null; // cheapest winning flat single loop
  const bodies = [];
  for (const a of DIRS) bodies.push([a]);
  for (const a of DIRS) for (const b of DIRS) bodies.push([a, b]);
  for (const a of DIRS) for (const b of DIRS) for (const c of DIRS) bodies.push([a, b, c]);
  for (const a of DIRS) for (const b of DIRS) for (const c of DIRS) for (const d of DIRS) bodies.push([a, b, c, d]);
  for (const body of bodies) {
    const blocks = 1 + body.length; // repeat + body blocks (number shadow not counted)
    if (blocks > maxBlocks) continue;
    for (let K = 1; K <= maxK; K++) {
      const r = run(cfg, K, body);
      if (!r) continue;
      const won = draw ? targetTiles.every((tt) => r.trail.has(tt)) : (r.x === t.x && r.y === t.y);
      if (won && (!best || blocks < best.blocks)) best = { blocks, K, body: body.join("") };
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
  // Only mazes that INTEND a nested loop (two "repeat"s in the solution) are held
  // to the nesting bar; a deliberate single-loop warm-up is legitimately flat.
  const nestedIntent = ((task.intendedSolution ?? "").match(/repeat/gi) ?? []).length >= 2;
  if (!nestedIntent) continue;
  const flat = winsFlat(c);
  const budget = c.maxBlocks ?? Infinity;
  if (flat && flat.blocks <= budget) {
    fail = true;
    console.log(`  ✗ ${task.id}: a FLAT loop wins within budget — repeat ${flat.K} [${flat.body}] = ${flat.blocks} blocks (maxBlocks ${budget}). Nesting NOT the unique 3★ path.`);
  } else if (flat) {
    console.log(`  ✓ ${task.id}: cheapest flat loop = ${flat.blocks} blocks > maxBlocks ${budget} (2★). Nested is the 3★ path.`);
  } else {
    console.log(`  ✓ ${task.id}: no flat single loop wins at all (nesting required).`);
  }
}
console.log(fail ? "✗ nest-check FAILED\n" : "✓ nest-check passed\n");
process.exit(fail ? 1 : 0);
