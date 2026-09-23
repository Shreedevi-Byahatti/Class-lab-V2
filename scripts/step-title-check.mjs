#!/usr/bin/env node
/**
 * A step's title has to FIT the step list in the right rail.
 *
 * Runs over every cohort enrolled for `titles` (scripts/lib/quality-cohorts.mjs).
 * It used to have ten doodle lesson ids hard-coded at the top, which is how
 * twenty Grades 6-8 lessons were authored, shipped and reviewed three times
 * without this ever looking at them.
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
 *   node scripts/step-title-check.mjs
 */
import { cohortsFor, readLesson, report, assertCoverage } from "./lib/quality-cohorts.mjs";

// The rail card gives a title ~175px on one line. That is a fact about the
// SCREEN, not about any one module, so every enrolled cohort is held to it.
const MAX = 23;

assertCoverage();
const errors = [];
let titles = 0;
let longest = 0;
let lessons = 0;

for (const cohort of cohortsFor("titles")) {
  cohort.lessons.forEach((id, li) => {
    const lesson = readLesson(id);
    if (!lesson) return;                    // a manifest row with no file yet
    lessons++;
    for (const task of lesson.tasks ?? []) {
      const t = task.title ?? "";
      titles++;
      longest = Math.max(longest, t.length);
      if (t.length > MAX) {
        errors.push(`${cohort.id} L${li + 1} ${task.id}: ${t.length} chars, ${t.length - MAX} over — the rail shows "${t.slice(0, MAX - 1)}…"\n      ${t}`);
      }
      // Only for cohorts whose grammar says the rail and the panel name the
      // same thing (see quality-cohorts.mjs). Where a module deliberately uses
      // a short rail label and a teaching headline, this is not a defect.
      const head = cohort.oneNamePerStep ? task.theory?.title : undefined;
      if (typeof head === "string" && head !== t) {
        errors.push(`${cohort.id} L${li + 1} ${task.id}: two names for one step — the rail says "${t}", the panel heading says "${head}"`);
      }
    }
  });
}

report(
  "step title check",
  errors,
  `step titles: ${titles} across ${lessons} lessons fit the rail (longest ${longest}/${MAX}) and every panel heading matches its step`,
);
