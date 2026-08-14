#!/usr/bin/env node
/**
 * quiz-check.mjs — the K-2 quiz-standard gate (assessment quality).
 *
 * Complements validate:lessons (Zod schema) + eval-lesson (pedagogy) with the
 * rules a schema can't express. The standard (set by Lesson 9):
 *   - Quick Check = 3 questions, Big Check = 5.
 *   - Each question: exactly ONE correct option.
 *   - Each question tagged with a canonical `concept` (registry id), a cognitive
 *     `level` (recognize|apply|reason), an `objective`, and a teacherNote; each
 *     WRONG option carries a `misconception`.
 *   - COVERAGE: every codeable concept in outcomes.concepts is checked by >=1
 *     Big Check question.
 *   - Big Check spans the level ladder (>=1 reason; not all-recognize).
 *   - No em-dash in question text; stems <= ~12 words.
 *
 * Rollout: default is REPORT (warnings, exit 0) so we can migrate lessons; pass
 * --strict to FAIL (exit 1) once all lessons are migrated (expand -> migrate ->
 * contract). Usage: node scripts/quiz-check.mjs [lesson-id ...] [--strict]
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const load = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const registry = load("client/src/data/concepts/registry.json");
const CONCEPTS = new Set((registry.concepts ?? []).map((c) => c.id));
const LEVELS = new Set(["recognize", "apply", "reason"]);

const strict = process.argv.includes("--strict");
const argIds = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const index = load("client/src/data/projects/index.json");
// tiny-* lessons follow the Quick(3)/Big(5) standard; the World Cup flagship
// ships TWO mid-arc coach's checks of 3-4 questions each (its own profile below).
const GATED = (id) => id.startsWith("tiny-") || id === "world-cup-penalties";
const lessons = (argIds.length ? argIds : index).filter(GATED);

// outcomes.concepts display-name -> canonical id (non-codeable ones map to null = not quizzed)
const NAME2ID = {
  commands: "commands", sequencing: "sequencing", loops: "loops", counting: "counting",
  variables: "variables-count", "variables-count": "variables-count", events: "events",
  conditionals: "conditionals", "nested loops": "nested-loops", debugging: "debugging",
  "block programming": null, "drawing with code": null,
};
const toId = (name) => (name in NAME2ID ? NAME2ID[name.toLowerCase?.() ?? name] : NAME2ID[String(name).toLowerCase()]);

const isCheck = (t) => /check/i.test(t.title || "") && (t.theory?.beats || []).some((b) => b.type === "question" || b.options);
const questionsOf = (t) => (t.theory?.beats || []).filter((b) => b.type === "question" || Array.isArray(b.options));
const words = (s) => (s || "").trim().split(/\s+/).filter(Boolean).length;

let anyFail = false;
for (const id of lessons) {
  const j = load(`client/src/data/projects/${id}.json`);
  const out = [];
  const fail = (m) => { out.push(["FAIL", m]); };
  const warn = (m) => { out.push(["WARN", m]); };

  const checks = (j.tasks || []).filter(isCheck);
  const quick = checks.find((t) => /quick|two|first/i.test(t.title)) || checks[0];
  const big = checks.find((t) => /big|final|last/i.test(t.title)) || checks[checks.length - 1];
  // Profile: the World Cup ships two 3-4-question mid-arc checkpoints (no Big
  // Check by design — the FINAL match is the summative assessment).
  const checkpointProfile = id === "world-cup-penalties";

  // 1. counts
  if (checkpointProfile) {
    if (checks.length !== 2) (strict ? fail : warn)(`expected 2 coach's-check steps, found ${checks.length}`);
    for (const c of checks) {
      if (![3, 4].includes(questionsOf(c).length)) (strict ? fail : warn)(`"${c.title}" has ${questionsOf(c).length} questions (want 3-4)`);
    }
  } else {
    if (quick && questionsOf(quick).length !== 3) (strict ? fail : warn)(`Quick Check has ${questionsOf(quick).length} questions (want 3)`);
    if (big && questionsOf(big).length !== 5) (strict ? fail : warn)(`Big Check has ${questionsOf(big).length} questions (want 5)`);
    if (!quick || !big) warn(`missing a Quick and/or Big check step (found ${checks.length} check steps)`);
  }

  const allQ = checks.flatMap((t) => questionsOf(t).map((b) => ({ b, step: t.title })));
  for (const { b, step } of allQ) {
    const stem = b.caption || b.prompt || "";
    // 2. exactly one correct
    const nCorrect = (b.options || []).filter((o) => o.correct).length;
    if (nCorrect !== 1) fail(`${step}: "${stem.slice(0, 40)}" has ${nCorrect} correct options (want 1)`);
    // 3. tags
    if (!b.concept) (strict ? fail : warn)(`${step}: "${stem.slice(0, 40)}" missing concept tag`);
    else if (!CONCEPTS.has(b.concept)) fail(`${step}: concept "${b.concept}" is not a registry id`);
    if (!b.level) (strict ? fail : warn)(`${step}: "${stem.slice(0, 40)}" missing level`);
    else if (!LEVELS.has(b.level)) fail(`${step}: level "${b.level}" not recognize|apply|reason`);
    if (!b.objective) warn(`${step}: "${stem.slice(0, 40)}" missing objective`);
    if (!b.teacherNote) warn(`${step}: "${stem.slice(0, 40)}" missing teacherNote`);
    // 4. distractor misconceptions
    for (const o of b.options || []) if (!o.correct && !o.misconception) warn(`${step}: distractor "${o.label}" missing misconception`);
    // 5. readability + em-dash
    if (/[—]/.test(JSON.stringify(b))) fail(`${step}: "${stem.slice(0, 40)}" contains an em-dash`);
    if (words(stem) > 12) warn(`${step}: stem is ${words(stem)} words (want <=12): "${stem.slice(0, 50)}"`);
  }

  // 6. coverage (uses VALIDATED ids, not outcomes.concepts prose). Pragmatic:
  //    the PRIMARY concept (introducesConcept) MUST be assessed in Big Check;
  //    secondary taught concepts SHOULD be (warn only — don't force filler).
  //    Checkpoint-profile lessons (World Cup) have no Big Check: coverage is the
  //    UNION of the mid-arc checks and is WARN-only — the playable FINAL is the
  //    summative gate there, and create-steps (ai-as-tool) are unquizzed by design.
  const bigConcepts = checkpointProfile
    ? new Set(checks.flatMap((c) => questionsOf(c).map((b) => b.concept)).filter(Boolean))
    : new Set(questionsOf(big || {}).map((b) => b.concept).filter(Boolean));
  const primary = [...new Set((j.tasks || []).map((t) => t.introducesConcept).filter(Boolean))];
  const taughtCoding = [...new Set((j.tasks || []).filter((t) => !isCheck(t)).flatMap((t) => t.conceptIds || []))].filter((c) => CONCEPTS.has(c));
  for (const c of primary) if (!bigConcepts.has(c)) (strict && !checkpointProfile ? fail : warn)(`${checkpointProfile ? "checks do" : "Big Check does"} NOT assess PRIMARY concept "${c}"`);
  for (const c of taughtCoding) if (!primary.includes(c) && !bigConcepts.has(c)) warn(`${checkpointProfile ? "checks do" : "Big Check does"} not assess taught concept "${c}" (pragmatic — ok if barely touched)`);
  // 7. level ladder
  if (checkpointProfile) {
    const levels = checks.flatMap((c) => questionsOf(c).map((b) => b.level)).filter(Boolean);
    if (levels.length > 0 && levels.every((l) => l === "recognize")) warn(`checks are all "recognize" (no apply/reason)`);
  } else {
    const bigLevels = new Set(questionsOf(big || {}).map((b) => b.level).filter(Boolean));
    if (big && questionsOf(big).every((b) => b.level) && !bigLevels.has("reason")) warn(`Big Check has no "reason" question (all recall/apply)`);
  }

  // coverage matrix
  const matrix = {};
  for (const { b } of allQ) if (b.concept && b.level) (matrix[b.concept] ??= new Set()).add(b.level);
  const cov = Object.entries(matrix).map(([c, s]) => `${c}:${[...s].join("+")}`).join("  ") || "(untagged)";

  const fails = out.filter(([l]) => l === "FAIL").length;
  const warns = out.filter(([l]) => l === "WARN").length;
  anyFail ||= fails > 0;
  const badge = fails ? "✗ FAIL" : warns ? "⚠ WARN" : "✓ PASS";
  console.log(`\n${badge}  ${id}  (${fails} fail · ${warns} warn)  coverage: ${cov}`);
  for (const [l, m] of out) console.log(`   ${l === "FAIL" ? "✗" : "⚠"} ${m}`);
}
console.log(strict ? `\n${anyFail ? "✗ quiz-check FAILED" : "✓ quiz-check passed"}` : `\n(report mode — run with --strict to enforce)`);
process.exit(strict && anyFail ? 1 : 0);
