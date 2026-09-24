#!/usr/bin/env node
/**
 * agent-visuals-check — the Build an AI Agent module must not slide back into
 * a wall of text.
 *
 * The first cut of these ten lessons shipped with 0 concept beats, 0 diagrams
 * and 0 images, against 7-13 diagrams in every other module on the platform.
 * Nothing caught it: typecheck, build, validate:lessons, the grader eval and a
 * full ten-lesson playthrough were all green on a module a child would not want
 * to read. Playability is not the same question as whether it teaches.
 *
 * Four rules, each one a bug that actually happened here:
 *   A. every lesson carries at least one figure
 *   B. a question OPTION renders plain, so markdown in a label ships literally
 *   C. child-facing beat copy carries no em dashes (repo-wide convention)
 *   D. an explainer that names a diagram must say something the figure does not
 *      already say in its own caption
 *
 *   node scripts/agent-visuals-check.mjs
 */
import { readFile, readdir } from "node:fs/promises";

const DIR = new URL("../client/src/data/projects/", import.meta.url);
// BOTH diagram files. This read AgentDiagrams only, so rule D never once ran
// against module 8: the gate reported 31 figures while knowing the captions of
// 17 of them, and said "no repeats" about work it had not looked at.
const TSX = [
  new URL("../client/src/components/concepts/AgentDiagrams.tsx", import.meta.url),
  new URL("../client/src/components/concepts/ProductDiagrams.tsx", import.meta.url),
];

const problems = [];
const note = (lesson, msg) => problems.push(`${lesson}: ${msg}`);

/** The caption baked into each figure, so slide text can be compared with it.
 *  Read textually — the component reaches through the "@/" alias, which no
 *  script resolves. */
async function captionsByKey() {
  const src = (await Promise.all(TSX.map((u) => readFile(u, "utf8")))).join("\n");
  const out = {};
  // Each diagram is one function; the registry maps key -> that function.
  const fns = [...src.matchAll(/function (\w+)\([^)]*\)\s*\{([\s\S]*?)\n\}/g)];
  const bodyOf = Object.fromEntries(fns.map((m) => [m[1], m[2]]));
  for (const m of src.matchAll(/^\s{2}"([^"]+)":\s*(?:(\w+),|\(\)\s*=>\s*<(\w+)\b)/gm)) {
    const body = bodyOf[m[2] ?? m[3]] ?? "";
    out[m[1]] = [...body.matchAll(/text=\{?"([^"]{12,})"/g)].map((c) => c[1]);
  }
  return out;
}

/** Word overlap, ignoring the words every sentence in this module contains. */
const STOP = new Set("the a an it is are and or of to in that this you your not but on for with as if".split(" "));
const bag = (s) => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
function overlap(a, b) {
  const A = bag(a), B = bag(b);
  if (A.size < 4 || B.size < 4) return 0;
  let hit = 0;
  for (const w of A) if (B.has(w)) hit++;
  return hit / Math.min(A.size, B.size);
}

const caps = await captionsByKey();
const files = (await readdir(DIR)).filter((f) => /^(?:agent|m8)-l\d.*\.json$/.test(f)).sort();
if (!files.length) { console.error("no agent lessons found"); process.exit(2); }

let figures = 0, questions = 0;
for (const f of files) {
  const lesson = JSON.parse(await readFile(new URL(f, DIR), "utf8"));
  let hasFigure = false;

  for (const task of lesson.tasks ?? []) {
    // These lessons are LEARNING PAGES now (scripts/format-check.mjs): a figure
    // is a `[[figure:KEY]]` line in the body, not a beat's `explainer.diagram`.
    // Reading beats alone made this gate report every lesson "text only" the
    // moment the format changed — i.e. it would have waved through deleting
    // every picture in the module, which is the exact failure it exists for.
    const body = task.theory?.body ?? "";
    for (const m of body.matchAll(/\[\[figure:([A-Za-z0-9_-]+)\]\]/g)) {
      hasFigure = true; figures++;
      if (!caps[m[1]]) note(lesson.id, `${task.id}: [[figure:${m[1]}]] names no registered diagram — it renders as nothing`);
    }
    // The learning page's own gated MCQ is a question like any other.
    for (const o of task.theory?.check?.options ?? []) {
      questions++;
      if (/[`*_]|\*\*/.test(o.label ?? "")) {
        note(lesson.id, `${task.id} check: option label carries markdown that renders literally — "${o.label}"`);
      }
      for (const [field, v] of Object.entries({ label: o.label, feedback: o.feedback })) {
        if (typeof v === "string" && v.includes("—")) note(lesson.id, `${task.id} check: em dash in option ${field}`);
      }
    }
    if (typeof task.theory?.check?.question === "string" && task.theory.check.question.includes("—")) {
      note(lesson.id, `${task.id} check: em dash in question`);
    }
    // Body prose is read by a child too.
    if (body.includes("—")) note(lesson.id, `${task.id}: em dash in the page body`);

    for (const [bi, beat] of ((task.theory?.beats ?? [])).entries()) {
      const where = `${task.id} beat ${bi}`;
      const key = beat.explainer?.diagram;
      if (key) { hasFigure = true; figures++; }

      // B — options render plain.
      for (const o of beat.options ?? []) {
        questions++;
        if (/[`*_]|\*\*/.test(o.label ?? "")) {
          note(lesson.id, `${where}: option label carries markdown that renders literally — "${o.label}"`);
        }
      }

      // C — no em dashes in anything a child reads.
      for (const [field, v] of Object.entries({
        caption: beat.caption, say: beat.say,
        text: beat.explainer?.text, term: beat.explainer?.term,
        ...Object.fromEntries((beat.explainer?.points ?? []).map((p, i) => [`points[${i}]`, p])),
        ...Object.fromEntries((beat.options ?? []).flatMap((o, i) => [[`options[${i}].label`, o.label], [`options[${i}].feedback`, o.feedback]])),
      })) {
        if (typeof v === "string" && v.includes("—")) note(lesson.id, `${where}: em dash in ${field}`);
      }

      // D — the slide must not repeat the figure.
      const text = beat.explainer?.text;
      if (key && text) {
        for (const cap of caps[key] ?? []) {
          if (overlap(text, cap) >= 0.6) {
            note(lesson.id, `${where}: slide text repeats the figure's own caption\n      slide:   "${text}"\n      figure:  "${cap}"`);
          }
        }
      }
    }
  }

  // A — every lesson shows the child something.
  if (!hasFigure) note(lesson.id, "no figure anywhere in this lesson — it is text only");
}

if (problems.length) {
  console.log(`\x1b[31m✗ agent visuals\x1b[0m`);
  for (const p of problems) console.log(`    · ${p}`);
  process.exit(1);
}
console.log(`\x1b[32m✓\x1b[0m agent visuals: ${files.length} lessons · ${figures} figures · ${questions} answer options · no repeats, no markdown in options, no em dashes`);
