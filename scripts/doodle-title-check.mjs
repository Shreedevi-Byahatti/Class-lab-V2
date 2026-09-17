#!/usr/bin/env node
/**
 * A step's title has to FIT the step list in the right rail.
 *
 * This is not a style preference — it is what the screen does. The rail card
 * gives the title ~175px on one line and truncates the rest with an ellipsis.
 * Before this gate, 41 of Teach the Machine's 84 step titles were too long and
 * the rail read:
 *     "Try your own drawing o…"   "A strange drawing is not alw…"
 *     "New picture, or the same pic…"   "Retest, then try someth…"
 * The child and the teacher could not tell the steps apart from the map of the
 * lesson, which is the rail's whole job. The Grades 3–5 module next door
 * (blip-l1…l5) averages 12.5 characters and never exceeds 23 — so 23 is not an
 * invented number, it is the bar the shipped module already meets.
 *
 * It also holds the SECOND half of the same rule: one step, one name. The rail
 * shows `task.title` and the teaching panel shows `task.theory.title`, and 66
 * of the module's 84 steps carried two different ones — the rail said "Use,
 * fix, or say no" while the panel above it said "Use it, correct it, or
 * decline". Grades 3–5 never does this: 0 of its 59 headings differ.
 *
 * Scope is the doodle module on purpose: 69 task titles across the catalogue
 * are over the limit, and re-titling other people's shipped lessons is a
 * separate, deliberate decision. See docs/teach-the-machine-fix-plan.md.
 *
 *   node scripts/doodle-title-check.mjs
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
const MAX = 23;

const errors = [];
let titles = 0;
let longest = 0;

ORDER.forEach((id, li) => {
  const lesson = JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
  for (const task of lesson.tasks ?? []) {
    const t = task.title ?? "";
    titles++;
    longest = Math.max(longest, t.length);
    if (t.length > MAX) {
      errors.push(`L${li + 1} ${task.id}: ${t.length} chars, ${t.length - MAX} over — the rail shows "${t.slice(0, MAX - 1)}…"\n      ${t}`);
    }
    const head = task.theory?.title;
    if (typeof head === "string" && head !== t) {
      errors.push(`L${li + 1} ${task.id}: two names for one step — the rail says "${t}", the panel heading says "${head}"`);
    }
  }
});

if (errors.length) {
  console.error(`\n✗ doodle title check FAILED — ${errors.length} step title(s) truncate in the rail:`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(`✓ doodle titles: ${titles} step titles fit the rail (longest ${longest}/${MAX}) and every panel heading matches its step`);
