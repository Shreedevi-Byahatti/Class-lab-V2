#!/usr/bin/env node
/**
 * Every code step ships with the programs that prove it — the STATIC half.
 *
 * scripts/eval-agent.mjs runs each step's proofs through the real grader, with
 * the real cassettes, in a real browser. That needs Playwright and a dev server,
 * and CI has neither (ci.yml installs no browser; every CI playtest is pure
 * node), so it cannot sit in validate:lessons without turning every PR red.
 *
 * This half needs neither, so it can. It does not prove the programs behave;
 * it proves they EXIST, well-formed, for every code step — so a new lesson
 * cannot ship with no must-fail program at all, which is how the gates it would
 * have caught got written in the first place.
 *
 * Rules, per lesson matching PROOF_LESSON:
 *   1. a proofs file exists
 *   2. every code step has an entry
 *   3. every entry has >= 1 mustFail, and >= 1 mustPass unless the step is a
 *      declared run-as-is (its starter IS the pass)
 *   4. every program has a `why` of real length and non-empty `code`
 *   5. a `knownGap` names a reason, not a shrug
 *   6. no entry names a step the lesson does not have (stale proofs lie)
 *   8. a step whose gate uses stdout_regex carries a `failHint` — a regex
 *      cannot describe itself, so without one the child is told only that
 *      their output "doesn't match what this step expects yet"
 * And across ALL lessons:
 *   7. a step with a `cassette` in a lesson outside PROOF_LESSON fails — the
 *      agent runtime is what these proofs exist for, so a new module that uses
 *      it cannot quietly sit outside both this gate and the runner.
 *
 *   node scripts/proofs-coverage-check.mjs
 *   node scripts/proofs-coverage-check.mjs --self-test
 */
import { PROOF_LESSON, isCodeStep, isRunAsIs, readProofs, readLesson, allLessonIds, allProofFiles } from "./lib/proofs.mjs";

const MIN_WHY = 12;

export function check({ lessons, proofsFor, proofFileIds }) {
  const errors = [];
  let steps = 0, fails = 0, passes = 0, gaps = 0;

  for (const lesson of lessons) {
    const inSet = PROOF_LESSON.test(lesson.id);
    const code = (lesson.tasks ?? []).filter(isCodeStep);

    // 7 — the agent runtime outside the proofs set
    if (!inSet) {
      const cassetted = (lesson.tasks ?? []).filter((t) => t.cassette);
      if (cassetted.length) {
        errors.push(`${lesson.id}: ${cassetted.length} step(s) run through the agent runtime (cassette) but the lesson is outside PROOF_LESSON in scripts/lib/proofs.mjs — add it, or its gates are proven by nothing`);
      }
      continue;
    }
    if (!code.length) continue;

    const pf = proofsFor(lesson.id);
    if (!pf) { errors.push(`${lesson.id}: no proofs file (client/src/data/projects/proofs/${lesson.id}.json) for ${code.length} code step(s)`); continue; }
    const entries = pf.steps ?? {};
    const ids = new Set((lesson.tasks ?? []).map((t) => t.id));

    // 6 — stale entries
    for (const sid of Object.keys(entries)) {
      if (!ids.has(sid)) errors.push(`${lesson.id}: proofs name step "${sid}", which the lesson does not have`);
    }

    for (const t of code) {
      steps++;
      // 8 — a regex gate must be able to explain itself
      if (/(^|&&)\s*stdout_regex:/.test(t.validator) && !(typeof t.failHint === "string" && t.failHint.trim().length >= MIN_WHY)) {
        errors.push(`${lesson.id}/${t.id}: its gate uses stdout_regex but the step has no failHint — the child would read only "doesn't match what this step expects yet"`);
      }
      const e = entries[t.id];
      const at = `${lesson.id}/${t.id}`;
      if (!e) { errors.push(`${at}: code step with no proofs entry`); continue; }
      const mf = Array.isArray(e.mustFail) ? e.mustFail : [];
      const mp = Array.isArray(e.mustPass) ? e.mustPass : [];
      if (mf.length < 1) errors.push(`${at}: no mustFail program — nothing shows this gate refuses a non-answer`);
      if (mp.length < 1 && !isRunAsIs(t)) errors.push(`${at}: no mustPass program — nothing shows this gate accepts correct work written differently from the model answer`);
      for (const [kind, list] of [["mustFail", mf], ["mustPass", mp]]) {
        list.forEach((p, i) => {
          const w = `${at} ${kind}[${i}]`;
          if (typeof p?.why !== "string" || p.why.trim().length < MIN_WHY) errors.push(`${w}: \`why\` must say what this program is testing (>= ${MIN_WHY} chars)`);
          if (typeof p?.code !== "string" || !p.code.trim()) errors.push(`${w}: empty \`code\``);
          if (p?.knownGap !== undefined) {
            gaps++;
            if (typeof p.knownGap !== "string" || p.knownGap.trim().length < MIN_WHY) errors.push(`${w}: \`knownGap\` must name the reason (>= ${MIN_WHY} chars)`);
          }
        });
      }
      fails += mf.length; passes += mp.length;
      if (e.shortcut?.knownGap !== undefined) {
        gaps++;
        if (typeof e.shortcut.knownGap !== "string" || e.shortcut.knownGap.trim().length < MIN_WHY) errors.push(`${at} shortcut: \`knownGap\` must name the reason (>= ${MIN_WHY} chars)`);
      }
    }
  }

  // a proofs file for a lesson that does not exist
  const lessonIds = new Set(lessons.map((l) => l.id));
  for (const id of proofFileIds) if (!lessonIds.has(id)) errors.push(`proofs/${id}.json: no such lesson`);

  return { errors, steps, fails, passes, gaps };
}

if (process.argv.includes("--self-test")) {
  const L = (tasks, id = "agent-l1-x") => ({ id, tasks });
  const code = (id, extra = {}) => ({ id, starterCode: "x = 1", intendedSolution: "x = 2", validator: "stdout_contains_all:x", ...extra });
  const prog = (extra = {}) => ({ why: "a real reason for this program", code: "print(1)", ...extra });
  const run = (lessons, proofs, fileIds = Object.keys(proofs)) =>
    check({ lessons, proofsFor: (id) => proofs[id] ?? null, proofFileIds: fileIds });
  const good = { steps: { s: { mustFail: [prog()], mustPass: [prog()] } } };

  const cases = [
    ["a code step with no proofs file", () => run([L([code("s")])], {})],
    ["a code step with no entry", () => run([L([code("s")])], { "agent-l1-x": { steps: {} } })],
    ["no mustFail", () => run([L([code("s")])], { "agent-l1-x": { steps: { s: { mustFail: [], mustPass: [prog()] } } } })],
    ["no mustPass on an ordinary step", () => run([L([code("s")])], { "agent-l1-x": { steps: { s: { mustFail: [prog()], mustPass: [] } } } })],
    ["a `why` that says nothing", () => run([L([code("s")])], { "agent-l1-x": { steps: { s: { mustFail: [prog({ why: "x" })], mustPass: [prog()] } } } })],
    ["empty code", () => run([L([code("s")])], { "agent-l1-x": { steps: { s: { mustFail: [prog({ code: "  " })], mustPass: [prog()] } } } })],
    ["a knownGap with no reason", () => run([L([code("s")])], { "agent-l1-x": { steps: { s: { mustFail: [prog({ knownGap: "tbd" })], mustPass: [prog()] } } } })],
    ["a stale entry", () => run([L([code("s")])], { "agent-l1-x": { steps: { ...good.steps, gone: { mustFail: [prog()], mustPass: [prog()] } } } })],
    ["a proofs file for no lesson", () => run([L([code("s")])], { "agent-l1-x": good, "agent-l9-ghost": good })],
    ["a cassette step outside the proofs set", () => run([L([code("s", { cassette: "c1" })], "m9-l1-new")], {}, [])],
    ["a regex gate with no failHint", () => run([L([code("s", { validator: "stdout_regex:x\\d" })])], { "agent-l1-x": good })],
  ];
  let missed = 0;
  for (const [name, fn] of cases) {
    const caught = fn().errors.length > 0;
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  const quiets = [
    ["a fully proven step", run([L([code("s")])], { "agent-l1-x": good })],
    ["a run-as-is step with no mustPass", run([L([code("s", { intendedSolution: "x = 1" })])], { "agent-l1-x": { steps: { s: { mustFail: [prog()] } } } })],
    ["a lesson outside the set with no cassette", run([L([code("s")], "tiny-l1-signal")], {}, [])],
    ["a regex gate WITH a failHint", run([L([code("s", { validator: "stdout_regex:x\\d", failHint: "print the number after the x" })])], { "agent-l1-x": good })],
    ["a named, reasoned known gap", run([L([code("s")])], { "agent-l1-x": { steps: { s: { mustFail: [prog({ knownGap: "the gate reads only the printed words (2026-09-24)" })], mustPass: [prog()] } } } })],
  ];
  for (const [name, r] of quiets) {
    const quiet = r.errors.length === 0;
    if (!quiet) missed++;
    console.log(`  ${quiet ? "✓ quiet" : "✗ FIRES"}   on ${name}${quiet ? "" : " — " + r.errors[0]}`);
  }
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not behave` : "\n✓ self-test: every rule fires, and none fires wrongly");
  process.exit(missed ? 1 : 0);
}

const lessons = allLessonIds().map(readLesson).filter(Boolean);
const r = check({ lessons, proofsFor: readProofs, proofFileIds: allProofFiles().map((f) => f.replace(/\.json$/, "")) });
if (r.errors.length) {
  console.error(`\n✗ proofs coverage FAILED — ${r.errors.length} problem(s):`);
  for (const e of r.errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(`✓ proofs: ${r.steps} code steps, each with its programs on file — ${r.fails} must-fail · ${r.passes} must-pass · ${r.gaps} named known gap(s)`);
