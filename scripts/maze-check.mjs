#!/usr/bin/env node
/**
 * maze-check — static structural validation for every maze/turtle puzzle that
 * `validate:lessons` (schema) and `eval-lesson` (BFS-solvable) do NOT catch:
 *
 *  - a collectible drawn ON the target/gate tile, start, or an obstacle (the
 *    door-on-a-crumb overlap bug),
 *  - start === target on a non-draw level,
 *  - start/target/collectible/obstacle out of the grid bounds,
 *  - gateCount set but no collectibles, or gateCount > collectibles.length
 *    (unreachable box on a walk-and-add level).
 *
 * Usage: node scripts/maze-check.mjs [projectId ...]   (default: all in index.json)
 * Exit 1 on any FAIL.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "client/src/data/projects");
const read = (f) => JSON.parse(readFileSync(join(DIR, f), "utf8"));

const ids = process.argv.slice(2);
const projects = ids.length ? ids : read("index.json");

let fails = 0;
let checked = 0;

for (const id of projects) {
  let proj;
  try {
    proj = read(`${id}.json`);
  } catch {
    continue; // not a project file
  }
  const tasks = proj.tasks || [];
  for (const t of tasks) {
    const sc = t.stageConfig;
    if (!sc || !sc.gridSize) continue;
    checked++;
    const { cols, rows } = sc.gridSize;
    const start = sc.startPos;
    const target = sc.targetPos;
    const col = sc.collectibles || [];
    const obs = sc.obstacles || [];
    const where = `${id} · ${t.id}`;
    const inBounds = (p) => p && p.x >= 0 && p.x < cols && p.y >= 0 && p.y < rows;
    const fail = (msg) => {
      console.log(`  ✗ ${where}: ${msg}`);
      fails++;
    };

    if (start && !inBounds(start)) fail(`start (${start.x},${start.y}) out of ${cols}x${rows}`);
    if (target && !inBounds(target)) fail(`target (${target.x},${target.y}) out of ${cols}x${rows}`);

    const isDraw = !!(sc.drawTarget || sc.drawFree);
    if (!isDraw && start && target && start.x === target.x && start.y === target.y)
      fail(`start === target on a non-draw level`);

    const at = (a, b) => a && b && a.x === b.x && a.y === b.y;
    const seen = new Set();
    for (const c of col) {
      if (!inBounds(c)) fail(`collectible (${c.x},${c.y}) out of ${cols}x${rows}`);
      if (at(c, target)) fail(`collectible ON the target/gate at (${c.x},${c.y}) — they will overlap`);
      if (at(c, start)) fail(`collectible ON the start at (${c.x},${c.y})`);
      for (const o of obs) if (at(c, o)) fail(`collectible ON an obstacle at (${c.x},${c.y})`);
      const k = `${c.x},${c.y}`;
      if (seen.has(k)) fail(`duplicate collectible at ${k}`);
      seen.add(k);
    }

    if (sc.gateCount != null) {
      if (col.length === 0) fail(`gateCount=${sc.gateCount} but no collectibles to count`);
      else if (sc.gateCount > col.length)
        fail(`gateCount=${sc.gateCount} > ${col.length} collectibles (box can never fill)`);
    }
  }
}

console.log(
  fails === 0
    ? `\n✓ maze-check passed — ${checked} puzzles clean`
    : `\n✗ maze-check: ${fails} problem(s) across ${checked} puzzles`,
);
process.exit(fails === 0 ? 0 : 1);
