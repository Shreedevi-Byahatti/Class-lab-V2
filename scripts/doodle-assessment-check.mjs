#!/usr/bin/env node
/**
 * The assessment has to be able to measure something.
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
 *   node scripts/doodle-assessment-check.mjs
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

const errors = [];
const declared = new Set();
const assessed = new Set();
let questions = 0;

ORDER.forEach((id, li) => {
  const lesson = JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
  const L = `L${li + 1}`;
  for (const task of lesson.tasks ?? []) {
    for (const c of task.conceptIds ?? []) declared.add(c);
    const beats = task.theory?.beats ?? [];
    let applyInCheckpoint = 0;
    let questionsInCheckpoint = 0;

    beats.forEach((b, bi) => {
      if (!Array.isArray(b.options) || !b.options.length) return;
      // a `commit` beat is a prediction the platform deliberately never marks
      if (!b.options.some((o) => o.correct)) return;
      questions++;
      const where = `${L} ${task.id} b${bi}`;

      if (b.options.length < 3) {
        errors.push(`${where}: only ${b.options.length} options — a two-option item gives ONE try, so a wrong tap reveals the answer`);
      }
      if (!b.reveal) {
        errors.push(`${where}: no reveal — a wrong answer shows "The answer is highlighted above" and no reason`);
      }
      if (b.concept) assessed.add(b.concept);
      if (task.stepType === "checkpoint") {
        questionsInCheckpoint++;
        if (b.level === "apply" || b.level === "reason") applyInCheckpoint++;
      }

      // the beat before must not contain the answer
      const prev = beats[bi - 1];
      if (prev && !prev.options) {
        const before = [prev.say, prev.explainer?.text, ...(prev.explainer?.points ?? [])]
          .filter(Boolean).join(" ").toLowerCase();
        const correct = b.options.find((o) => o.correct)?.label ?? "";
        const words = correct.toLowerCase().match(/[a-z]{4,}/g) ?? [];
        const echoed = words.filter((w) => before.includes(w)).length;
        if (words.length >= 3 && echoed / words.length >= 0.8) {
          errors.push(`${where}: the beat before it states the answer almost verbatim ("${correct}") — change the SCENARIO, not the wording`);
        }
      }
    });

    if (task.stepType === "checkpoint" && questionsInCheckpoint && !applyInCheckpoint) {
      errors.push(`${L} ${task.id}: every question is recall — an exit check needs at least one \`apply\` item`);
    }
  }
});

for (const c of declared) {
  if (!assessed.has(c)) errors.push(`concept "${c}" is declared by a lesson but no question anywhere assesses it`);
}

if (errors.length) {
  console.error(`\n✗ doodle assessment check FAILED — ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(`✓ doodle assessment: ${questions} questions, all with 3+ options and a written reason; ${assessed.size}/${declared.size} concepts assessed; every exit check has an apply item`);
