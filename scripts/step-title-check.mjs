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
 *   node scripts/step-title-check.mjs --self-test
 */
import { cohortsFor, readLesson, report, assertCoverage } from "./lib/quality-cohorts.mjs";

// The rail card gives a title ~175px on one line. That is a fact about the
// SCREEN, not about any one module, so every enrolled cohort is held to it.
const MAX = 23;

/** PURE over its input, so --self-test can feed it a fabricated violation.
 *  `cohorts` is [{ id, oneNamePerStep, lessonObjs: [lesson, …] }]. */
export function check(cohorts) {
  const errors = [];
  let titles = 0, longest = 0, lessons = 0;
  for (const cohort of cohorts) {
    cohort.lessonObjs.forEach((lesson, li) => {
      lessons++;
      for (const task of lesson.tasks ?? []) {
        const t = task.title ?? "";
        titles++;
        longest = Math.max(longest, t.length);
        if (t.length > MAX) {
          errors.push(`${cohort.id} L${li + 1} ${task.id}: ${t.length} chars, ${t.length - MAX} over — the rail shows "${t.slice(0, MAX - 1)}…"\n      ${t}`);
        }
        // Only where a cohort's grammar says the rail and the panel name the
        // same thing (quality-cohorts.mjs).
        const head = cohort.oneNamePerStep ? task.theory?.title : undefined;
        if (typeof head === "string" && head !== t) {
          errors.push(`${cohort.id} L${li + 1} ${task.id}: two names for one step — the rail says "${t}", the panel heading says "${head}"`);
        }
      }
    });
  }
  return { errors, titles, longest, lessons };
}

const resolve = () =>
  cohortsFor("titles").map((c) => ({ ...c, lessonObjs: c.lessons.map(readLesson).filter(Boolean) }));

if (process.argv.includes("--self-test")) {
  // Every rule, fed a violation it must catch. Written because three gates in
  // this repo were green about something they were not reading, and each was
  // only ever proven to PASS.
  const cases = [
    ["a title too long for the rail", [{ id: "c", oneNamePerStep: false, lessonObjs: [
      { tasks: [{ id: "t", title: "A step title far too long for the rail to show" }] }] }]],
    ["two names for one step", [{ id: "c", oneNamePerStep: true, lessonObjs: [
      { tasks: [{ id: "t", title: "Short", theory: { title: "Different" } }] }] }]],
  ];
  let missed = 0;
  for (const [name, input] of cases) {
    const caught = check(input).errors.length > 0;
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  // …and a clean input must NOT fire, or the gate is just noise.
  const quiet = check([{ id: "c", oneNamePerStep: true, lessonObjs: [
    { tasks: [{ id: "t", title: "Short", theory: { title: "Short" } }] }] }]).errors.length === 0;
  if (!quiet) missed++;
  console.log(`  ${quiet ? "✓ quiet" : "✗ FIRES"}   on a clean lesson`);
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not behave` : "\n✓ self-test: every rule fires, and none fires wrongly");
  process.exit(missed ? 1 : 0);
}

assertCoverage();
const { errors, titles, longest, lessons } = check(resolve());
report(
  "step title check",
  errors,
  `step titles: ${titles} across ${lessons} lessons fit the rail (longest ${longest}/${MAX}) and every panel heading matches its step`,
);
