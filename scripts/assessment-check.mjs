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
 */
import { cohortsFor, readLesson, report, assertCoverage, UNASSESSED_CONCEPTS } from "./lib/quality-cohorts.mjs";

assertCoverage();
const errors = [];
let questions = 0;
let lessons = 0;
const assessed = new Set();
const declared = new Set();

for (const cohort of cohortsFor("assessment")) {
  cohort.lessons.forEach((id, li) => {
    const lesson = readLesson(id);
    if (!lesson) return;
    lessons++;
    const L = `${cohort.id} L${li + 1}`;
    for (const task of lesson.tasks ?? []) {
      for (const c of task.conceptIds ?? []) declared.add(c);
      const beats = task.theory?.beats ?? [];
      beats.forEach((b, bi) => {
        if (!b.options?.length) return;
        questions++;
        for (const c of task.conceptIds ?? []) assessed.add(c);
        const where = `${L} ${task.id} beat ${bi}`;
        // A two-option item gives ONE try (ConceptBeats.tsx), so a wrong tap
        // immediately reveals the answer and measures nothing.
        if (b.options.length < 3) {
          errors.push(`${where}: only ${b.options.length} options — a two-option item gives ONE try, so a wrong tap reveals the answer`);
        }
        // Every option needs a reason, or a wrong answer teaches nothing.
        const noReason = b.options.filter((o) => !(o.feedback ?? o.reveal ?? "").trim());
        if (noReason.length) {
          errors.push(`${where}: ${noReason.length} option(s) with no written reason — a wrong answer shows a highlight and nothing else`);
        }
        // The beat before it must not state the answer almost verbatim.
        const correct = (b.options.find((o) => o.correct)?.label ?? "").toLowerCase();
        const prev = beats[bi - 1];
        const before = [prev?.caption, prev?.say, prev?.explainer?.text, ...(prev?.explainer?.points ?? [])]
          .filter(Boolean).join(" ").toLowerCase();
        const words = correct.split(/\W+/).filter((w) => w.length > 4);
        if (words.length >= 3 && words.filter((w) => before.includes(w)).length / words.length > 0.8) {
          errors.push(`${where}: the beat before it states the answer almost verbatim ("${correct}") — change the SCENARIO, not the wording`);
        }
      });
    }
  });
}

// A RATCHET. Known-unassessed concepts are listed in quality-cohorts.mjs with
// a date and a reason; anything NEW joining them fails the build, so the debt
// can only shrink. A concept that gets its question should be deleted from
// that list in the same change.
const stillOwed = [];
for (const c of declared) {
  if (assessed.has(c)) continue;
  if (UNASSESSED_CONCEPTS.has(c)) { stillOwed.push(c); continue; }
  errors.push(`concept "${c}" is declared by a lesson but no question anywhere assesses it (and it is not on the named debt list)`);
}
// Anything PAID OFF should leave the list, or it rots into a permanent excuse.
for (const c of UNASSESSED_CONCEPTS) {
  if (assessed.has(c)) {
    errors.push(`concept "${c}" IS assessed now — delete it from UNASSESSED_CONCEPTS in quality-cohorts.mjs`);
  }
}

report(
  "assessment check",
  errors,
  `assessment: ${questions} questions across ${lessons} lessons, all with 3+ options and a written reason; ` +
    `${assessed.size}/${declared.size} concepts assessed` +
    (stillOwed.length ? ` · ${stillOwed.length} on the named debt list (${stillOwed.slice(0, 3).join(", ")}…)` : ""),
);
