#!/usr/bin/env node
/**
 * How much of a 45-minute class is the child DOING something?
 *
 * ENGINE-AGNOSTIC. "Doing something" is not one mechanism: a G1-2 lesson does
 * it on a board or an in-panel tap puzzle, a G6-8 codeLab lesson does it by
 * writing and running Python. Counting only boards would have reported every
 * agent lesson at 0% and been useless, which is one reason these gates never
 * reached them. Each cohort declares how its hands-on time is spent.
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
 *   node scripts/hands-on-pacing-check.mjs
 *   node scripts/hands-on-pacing-check.mjs --self-test
 */
import { cohortsFor, readLesson, report, assertCoverage, OFF_SCREEN_CLAIMS } from "./lib/quality-cohorts.mjs";

const FLOOR = 45;
const CEILING = 85;

/** PURE over its input. `claims` is the frozen set, injected so --self-test can
 *  hand it a fabricated one. */
export function check(cohorts, claims = OFF_SCREEN_CLAIMS) {
  const errors = [];
  let lessons = 0;
  for (const cohort of cohorts) {
    cohort.lessonObjs.forEach(({ id, lesson }, li) => {
      lessons++;
      let total = 0, doing = 0;
      for (const task of lesson.tasks ?? []) {
        const m = task.estimatedMinutes ?? 0;
        total += m;
        // Three ways a child can be DOING rather than reading, one per engine:
        const board = task.stageType && task.stageType !== "teach";          // a stage
        const panel = (task.theory?.beats ?? []).some((b) => b.interaction); // a tap puzzle
        // an editor: typed code, OR a block canvas the child builds on (the
        // Python-blocks steps of python-lab read 0% hands-on without this)
        const code = task.starterCode !== undefined || !!task.blockCanvas;
        // …and a fourth that is an author's CLAIM, so it has to carry evidence
        // (schema: `leaves`) and be on the frozen list. Either half missing and
        // the step counts as reading, which is what it looks like to a child
        // who is not doing anything.
        const claim = task.handsOnOffScreen;
        const key = `${id}/${task.id}`;
        const offScreen = !!claim?.leaves && claims.has(key);
        if (claim && !claims.has(key)) {
          errors.push(`${cohort.id} ${key}: claims off-screen activity but is not on the frozen list in quality-cohorts.mjs — add it deliberately, or drop the claim`);
        }
        if (claims.has(key) && !claim) {
          errors.push(`${cohort.id} ${key}: is on the frozen off-screen list but no longer claims it — delete the line from quality-cohorts.mjs`);
        }
        // Mixed tasks keep their concept introduction even when the action
        // moves to Studio. Authored minutes are estimates, not measured learning.
        const teaching = task.teachingMinutes ?? 0;
        if (!Number.isFinite(teaching) || teaching < 0 || teaching > m || (teaching > 0 && !task.theory)) errors.push(`${cohort.id} ${key}: teachingMinutes must fit the task and have teaching content`);
        if (board || panel || code || offScreen) doing += Math.max(0, m - teaching);
      }
      const pct = total ? Math.round((100 * doing) / total) : 0;
      if (pct < FLOOR) errors.push(`${cohort.id} L${li + 1} ${id}: ${pct}% hands-on (${doing}m of ${total}m) — under the ${FLOOR}% floor, the child is being talked at`);
      if (pct > CEILING) errors.push(`${cohort.id} L${li + 1} ${id}: ${pct}% hands-on — over the ${CEILING}% ceiling, there is no teaching left in it`);
    });
  }
  return { errors, lessons };
}

const resolve = () =>
  cohortsFor("pacing").map((c) => ({
    ...c,
    lessonObjs: c.lessons.map((id) => ({ id, lesson: readLesson(id) })).filter((x) => x.lesson),
  }));

if (process.argv.includes("--self-test")) {
  const lesson = (tasks) => [{ id: "c", lessonObjs: [{ id: "L", lesson: { tasks } }] }];
  const cases = [
    ["a lesson under the hands-on floor",
      () => check(lesson([{ id: "a", estimatedMinutes: 30 }, { id: "b", estimatedMinutes: 10, starterCode: "" }]), new Set())],
    ["a lesson over the ceiling",
      () => check(lesson([{ id: "a", estimatedMinutes: 1 }, { id: "b", estimatedMinutes: 40, starterCode: "" }]), new Set())],
    ["an off-screen claim that is not on the frozen list",
      () => check(lesson([{ id: "a", estimatedMinutes: 40, starterCode: "" }, { id: "b", estimatedMinutes: 5, handsOnOffScreen: { leaves: "a written note they keep" } }]), new Set())],
    ["a frozen list entry whose claim was removed",
      () => check(lesson([{ id: "a", estimatedMinutes: 40, starterCode: "" }, { id: "b", estimatedMinutes: 5 }]), new Set(["L/b"]))],
    ["a claim with no evidence earns no credit",
      () => check(lesson([{ id: "a", estimatedMinutes: 30, handsOnOffScreen: {} }, { id: "b", estimatedMinutes: 10, starterCode: "" }]), new Set(["L/a"]))],
  ];
  cases.push(["teaching time exceeds its task", () => check(lesson([{id:"a",estimatedMinutes:10,teachingMinutes:20,theory:{beats:[]},stageType:"doodle"}]),new Set())]);
  let missed = 0;
  for (const [name, run] of cases) {
    const caught = run().errors.length > 0;
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  const quiet = check(lesson([{ id: "a", estimatedMinutes: 20, starterCode: "" }, { id: "b", estimatedMinutes: 20 }]), new Set()).errors.length === 0
    // a block canvas is building, not reading: half the lesson on one passes
    && check(lesson([{ id: "a", estimatedMinutes: 20, blockCanvas: true }, { id: "b", estimatedMinutes: 20 }]), new Set()).errors.length === 0;
  if (!quiet) missed++;
  console.log(`  ${quiet ? "✓ quiet" : "✗ FIRES"}   on a 50% lesson with no claims`);
  const mixed = check(lesson([{id:"a",estimatedMinutes:40,teachingMinutes:10,theory:{beats:[{say:"Teach"}]},stageType:"doodle"}]),new Set());
  if(mixed.errors.length) missed++;
  console.log(`  ${mixed.errors.length ? "✗" : "✓"} mixed Studio tasks preserve teaching time`);
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not behave` : "\n✓ self-test: every rule fires, and none fires wrongly");
  process.exit(missed ? 1 : 0);
}

assertCoverage();
const { errors, lessons } = check(resolve());
report("hands-on pacing check", errors, `hands-on pacing: ${lessons} lessons between ${FLOOR}% and ${CEILING}%`);
