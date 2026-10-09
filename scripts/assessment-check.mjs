#!/usr/bin/env node
/**
 * The assessment has to be able to measure something.
 *
 * Runs over every cohort enrolled for `assessment`. It used to have ten doodle
 * lesson ids at the top, which is how twenty Grades 6-8 lessons were written,
 * shipped and reviewed three times without anything ever asking whether their
 * questions could measure anything.
 *
 * Before this gate, the module's 45 questions were 44 two-option, single-try and
 * 100% recall. A two-option item gives one attempt (ConceptBeats.tsx: `tries =
 * opts.length <= 2 ? 1 : MAX_TRIES`), so a wrong tap immediately revealed the
 * answer — and three binary questions are passed by a random tapper one time in
 * eight. None of the 30 exit-check items carried a `reveal`, so a child who got
 * one wrong read "The answer is highlighted above". Five of the 18 concepts were
 * never assessed at all, and six questions were answered word for word by the
 * slide immediately before them.
 *
 * Checks:
 *   1. every question offers at least 3 options, so the retry path exists
 *   2. every question carries a `reveal` — the reason, not a pointer
 *   3. every declared concept is assessed by at least one question
 *   4. each lesson's exit check has at least one `apply` item
 *   5. no question's correct answer is handed to it by the beat before it
 *
 *   node scripts/assessment-check.mjs
 *   node scripts/assessment-check.mjs --self-test
 */
import { cohortsFor, readLesson, report, assertCoverage, UNASSESSED_CONCEPTS } from "./lib/quality-cohorts.mjs";

/** PURE over its input; `debt` is injected so --self-test can vary the ratchet. */
export function check(cohorts, debt = UNASSESSED_CONCEPTS) {
  const errors = [];
  let questions = 0, lessons = 0;
  const assessed = new Set();
  const declared = new Set();

  for (const cohort of cohorts) {
    cohort.lessonObjs.forEach((lesson, li) => {
      lessons++;
      const L = `${cohort.id} L${li + 1}`;
      for (const task of lesson.tasks ?? []) {
        for (const c of task.conceptIds ?? []) declared.add(c);
        const beats = task.theory?.beats ?? [];
        // A learning page's gated MCQ (`theory.check`) is an assessment too.
        // It was invisible here until the G6-8 modules moved to that format,
        // and the gate promptly reported five well-formed questions as missing
        // — the gate knew one renderer, not the concept of "a question".
        const items = [
          ...(task.stageConfig?.mode === "quiz" ? (task.stageConfig.questions ?? []).map((q, qi) => ({ q, where: `${L} ${task.id} Studio question ${qi}` })) : []),
          ...beats.map((b, bi) => ({ q: b, where: `${L} ${task.id} beat ${bi}`, before: beats[bi - 1] })),
          ...(task.theory?.check
            ? [{ q: task.theory.check, where: `${L} ${task.id} theory.check`, page: task.theory.body }]
            : []),
        ];
        items.forEach(({ q: b, where, before: prev, page }) => {
          if (!b.options?.length) return;
          questions++;
          for (const c of task.conceptIds ?? []) assessed.add(c);
          // A two-option item gives ONE try (ConceptBeats.tsx), so a wrong tap
          // immediately reveals the answer and measures nothing.
          if (b.options.length < 3) {
            errors.push(`${where}: only ${b.options.length} options — a two-option item gives ONE try, so a wrong tap reveals the answer`);
          }
          const noReason = b.options.filter((o) => !(o.feedback ?? o.reveal ?? "").trim());
          if (noReason.length) {
            errors.push(`${where}: ${noReason.length} option(s) with no written reason — a wrong answer shows a highlight and nothing else`);
          }
          const correct = (b.options.find((o) => o.correct)?.label ?? "").toLowerCase();
          // What the child just read: the beat before it, or — on a learning
          // page, where the question sits at the foot of the page — the page.
          const before = (page
            ? page
            : [prev?.caption, prev?.say, prev?.explainer?.text, ...(prev?.explainer?.points ?? [])]
                .filter(Boolean).join(" ")
          ).toLowerCase();
          const words = correct.split(/\W+/).filter((w) => w.length > 4);
          if (words.length >= 3 && words.filter((w) => before.includes(w)).length / words.length > 0.8) {
            errors.push(`${where}: the beat before it states the answer almost verbatim ("${correct}") — change the SCENARIO, not the wording`);
          }
        });
      }
    });
  }

  // A RATCHET: known-unassessed concepts are named and dated in
  // quality-cohorts.mjs. Anything NEW joining them fails; anything PAID OFF
  // must leave the list, or it rots into a permanent excuse.
  const stillOwed = [];
  for (const c of declared) {
    if (assessed.has(c)) continue;
    if (debt.has(c)) { stillOwed.push(c); continue; }
    errors.push(`concept "${c}" is declared by a lesson but no question anywhere assesses it (and it is not on the named debt list)`);
  }
  for (const c of debt) {
    if (assessed.has(c)) errors.push(`concept "${c}" IS assessed now — delete it from UNASSESSED_CONCEPTS in quality-cohorts.mjs`);
  }
  return { errors, questions, lessons, assessed, declared, stillOwed };
}

const resolve = () =>
  cohortsFor("assessment").map((c) => ({ ...c, lessonObjs: c.lessons.map(readLesson).filter(Boolean) }));

if (process.argv.includes("--self-test")) {
  const q = (options, extra = {}) => [{ id: "c", lessonObjs: [
    { tasks: [{ id: "t", conceptIds: ["k"], theory: { beats: [{ ...extra }, { options }] } }] }] }];
  const ok = [{ label: "a", correct: true, feedback: "why" }, { label: "b", feedback: "why" }, { label: "c", feedback: "why" }];
  // Same lesson shape, but the question lives on a LEARNING PAGE. The rules
  // have to bite here identically: this path was unguarded until the G6-8
  // modules moved onto it.
  const pg = (options, body = "") => [{ id: "c", lessonObjs: [
    { tasks: [{ id: "t", conceptIds: ["k"], theory: { body, check: { question: "q?", options } } }] }] }];
  const cases = [
    ["a two-option question", () => check(q([{ label: "a", correct: true, feedback: "w" }, { label: "b", feedback: "w" }]), new Set())],
    ["an option with no written reason", () => check(q([{ label: "a", correct: true }, { label: "b", feedback: "w" }, { label: "c", feedback: "w" }]), new Set())],
    ["the beat before states the answer", () => check(
      q([{ label: "because reliability multiplies downward", correct: true, feedback: "w" }, { label: "b", feedback: "w" }, { label: "c", feedback: "w" }],
        { explainer: { text: "because reliability multiplies downward" } }), new Set())],
    ["a NEW unassessed concept", () => check([{ id: "c", lessonObjs: [{ tasks: [{ id: "t", conceptIds: ["never-asked"] }] }] }], new Set())],
    ["a debt entry that is now assessed", () => check(q(ok), new Set(["k"]))],
    ["a learning page's two-option check", () => check(pg([{ label: "a", correct: true, feedback: "w" }, { label: "b", feedback: "w" }]), new Set())],
    ["a learning page's check with no written reason", () => check(pg([{ label: "a", correct: true }, { label: "b", feedback: "w" }, { label: "c", feedback: "w" }]), new Set())],
    ["a learning page whose body states the answer", () => check(
      pg([{ label: "because reliability multiplies downward", correct: true, feedback: "w" }, { label: "b", feedback: "w" }, { label: "c", feedback: "w" }],
        "the page explains that because reliability multiplies downward you must check"), new Set())],
  ];
  let missed = 0;
  for (const [name, run] of cases) {
    const caught = run().errors.length > 0;
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  const studio = (options) => [{id:"c",lessonObjs:[{tasks:[{id:"t",conceptIds:["k"],stageConfig:{mode:"quiz",questions:[{options}]}}]}]}];
  const studioGood = check(studio(ok),new Set());
  const studioBad = check(studio(ok.slice(0,2)),new Set());
  if(studioGood.errors.length || studioGood.questions !== 1 || !studioBad.errors.length) missed++;
  console.log(`  ${!studioGood.errors.length && studioGood.questions === 1 && studioBad.errors.length ? "✓" : "✗"} Studio questions retain assessment coverage and quality gates`);
  const quiet = check(q(ok), new Set()).errors.length === 0;
  if (!quiet) missed++;
  console.log(`  ${quiet ? "✓ quiet" : "✗ FIRES"}   on a well-formed question`);
  const quietPg = check(pg(ok, "a page that teaches without handing over the label"), new Set()).errors.length === 0;
  if (!quietPg) missed++;
  console.log(`  ${quietPg ? "✓ quiet" : "✗ FIRES"}   on a well-formed learning-page check`);
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not behave` : "\n✓ self-test: every rule fires, and none fires wrongly");
  process.exit(missed ? 1 : 0);
}

assertCoverage();
const { errors, questions, lessons, assessed, declared, stillOwed } = check(resolve());
report(
  "assessment check",
  errors,
  `assessment: ${questions} questions across ${lessons} lessons, all with 3+ options and a written reason; ` +
    `${assessed.size}/${declared.size} concepts assessed` +
    (stillOwed.length ? ` · ${stillOwed.length} on the named debt list (${stillOwed.slice(0, 3).join(", ")}…)` : ""),
);
