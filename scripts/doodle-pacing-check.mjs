#!/usr/bin/env node
/**
 * How much of a 45-minute class is the child DOING something?
 *
 * WHY THIS EXISTS, AND WHY IT DISAGREES WITH AN EARLIER AUDIT. A first pass at
 * this counted only steps with a board (`stageType` other than "teach") and
 * reported six of ten lessons under the 45% bar — Lesson 5 at 27%. That number
 * was wrong. It ignored the module's 22 in-panel tap puzzles: Lesson 5's
 * "spare-repair" is an eight-card label audit the child works through by hand,
 * and it was being counted as talking because its activity lives in the
 * teaching panel rather than the right rail. eval-lesson.mjs says as much in
 * its own comments — an `interaction` beat is "a V2 hands-on try-it panel — the
 * child DOES the concept".
 *
 * So hands-on minutes = minutes on a step with a board + minutes on a step
 * whose beats declare an `interaction`. Counted that way the module runs 56-80%
 * and every lesson clears the bar. The check exists so the next person does not
 * have to re-derive this, and so a lesson cannot quietly drift into being a
 * talk: it FAILS under 45% and warns over 85% (all doing, no teaching).
 *
 *   node scripts/doodle-pacing-check.mjs
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "client", "src", "data", "projects");
const ORDER = [
  "doodle-l1-two-jobs", "doodle-l2-teach-it", "doodle-l3-tester", "doodle-l4-which-way-up",
  "doodle-l5-mixed-up-tray", "doodle-l6-mystery", "doodle-l7-make-it-do", "doodle-l8-studio-swap",
  "doodle-l9-ready-for-guests", "doodle-l10-expo",
];
const FLOOR = 45;
const CEILING = 85;

const errors = [];
const rows = [];

ORDER.forEach((id, li) => {
  const lesson = JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
  let total = 0, board = 0, panel = 0;
  for (const task of lesson.tasks ?? []) {
    const m = task.estimatedMinutes ?? 0;
    total += m;
    const hasBoard = task.stageType && task.stageType !== "teach";
    const hasPanel = (task.theory?.beats ?? []).some((b) => b.interaction);
    if (hasBoard) board += m;
    else if (hasPanel) panel += m;
  }
  const pct = total ? Math.round((100 * (board + panel)) / total) : 0;
  rows.push(`L${li + 1} ${String(pct).padStart(3)}%  board ${board}m + panel ${panel}m of ${total}m`);
  if (pct < FLOOR) errors.push(`L${li + 1} ${id}: ${pct}% hands-on (${board}m board + ${panel}m tap puzzles of ${total}m) — under the ${FLOOR}% floor, the child is being talked at`);
  if (pct > CEILING) errors.push(`L${li + 1} ${id}: ${pct}% hands-on — over the ${CEILING}% ceiling, there is no teaching left in it`);
});

if (errors.length) {
  console.error(`\n✗ doodle pacing check FAILED — ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(`✓ doodle pacing: all 10 lessons between ${FLOOR}% and ${CEILING}% hands-on`);
for (const r of rows) console.log(`    ${r}`);
