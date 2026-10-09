#!/usr/bin/env node
/**
 * Every word a lesson asks a child to USE must be explained to them first.
 *
 * TWO CONTRACTS, because two bands need different strictness.
 *
 * Teach the Machine (G1-2) uses the strong one: a term must be explained with
 * a specific sentence, and that sentence must appear at or before first use.
 * A six-year-old cannot infer "audit" from context.
 *
 * Grades 6-8 uses the ORDERING contract: a term may not appear in child copy
 * before the lesson that teaches it. Weaker on purpose — an 11-14 year old can
 * carry a term from a figure or a worked example, so demanding an exact
 * sentence would be false precision. It still catches the thing that was
 * actually wrong: a design review found five terms in use before they were
 * explained, with "rubric" appearing only inside starter code and the child
 * then asked to choose one.
 *
 * This is not a style rule. Before it existed, the module asked children to
 * "name one limit of your tool" in a Lesson 9 exit check without the word
 * "limit" ever appearing in a teaching beat; it printed "version 2" on the
 * bench from Lesson 4 with nothing to say what a version was; it questioned
 * them on their "audit" in Lesson 5 when no beat had ever used the word; and it
 * used "signal" for two different things — the child's two SHAPES in Lesson 2
 * and a human-confirmed guess from Lesson 6 — with neither sense defined.
 *
 * A term is DEFINED when its definition sentence appears in child-facing copy
 * (a beat's say/caption/explainer/points, or a task's title/instructions). The
 * check fails when a term is used in an earlier lesson than the one that
 * defines it, and when a BANNED word appears in child-facing copy at all.
 *
 *   node scripts/vocabulary-check.mjs
 *   node scripts/vocabulary-check.mjs --self-test
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cohortsFor, readLesson, assertCoverage } from "./lib/quality-cohorts.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "client", "src", "data", "projects");
const ORDER = [
  "doodle-l1-two-jobs", "doodle-l2-teach-it", "doodle-l3-tester", "doodle-l4-which-way-up",
  "doodle-l5-mixed-up-tray", "doodle-l6-mystery", "doodle-l7-make-it-do", "doodle-l8-studio-swap",
  "doodle-l9-ready-for-guests", "doodle-l10-expo",
];

/** term → [what to look for, the sentence that counts as its definition] */
const TERMS = {
  exhibit: [/\bexhibit\b/i, "An exhibit is a table where people come and try what you made."],
  version: [/\bversions?\b/i, "Pressing Teach again makes a new version. Your old one is kept."],
  audit: [/\baudit/i, "Checking every card one by one is called an audit."],
  limit: [/\blimits?\b/i, "A limit is something your tool cannot do."],
  "checked signal": [/\bsignals?\b/i, "A guess you say YES to is a checked signal. Only that can reach your blocks."],
  trace: [/\btrace\b/i, "A trace is the row that shows what happened, step by step."],
};

/** Adult words with a plain child equivalent already in use in the module. */
const BANNED = {
  supported: 'say "your two shapes"',
  portfolio: 'the module calls this an exhibit everywhere else',
};

/** Everything the CHILD reads. Teacher notes and keys are deliberately excluded. */
function childStrings(task) {
  const out = [];
  for (const k of ["title", "instructions"]) if (typeof task[k] === "string") out.push([k, task[k]]);
  // STARTER CODE IS CHILD COPY. It sits in their editor with comments written
  // straight at them ("# YOUR TURN: pick contains or rubric for each"). A
  // design review found "rubric" living only there, with the child then asked
  // to choose one — and this check could not see it.
  if (typeof task.starterCode === "string") out.push(["starterCode", task.starterCode]);
  // The panel heading is child-facing copy too. It was NOT read here, and
  // "Make your portfolio page" sat in it for the whole of Lesson 9 while this
  // check reported the module clean of the word.
  if (typeof task.theory?.title === "string") out.push(["theory.title", task.theory.title]);
  (task.theory?.beats ?? []).forEach((b, i) => {
    for (const k of ["say", "caption"]) if (typeof b[k] === "string") out.push([`b${i}.${k}`, b[k]]);
    const ex = b.explainer ?? {};
    for (const k of ["term", "text"]) if (typeof ex[k] === "string") out.push([`b${i}.ex.${k}`, ex[k]]);
    for (const p of ex.points ?? []) if (typeof p === "string") out.push([`b${i}.points`, p]);
    for (const o of b.options ?? []) for (const k of ["label", "feedback", "reveal"]) {
      if (typeof o?.[k] === "string") out.push([`b${i}.opt.${k}`, o[k]]);
    }
  });
  return out;
}

/** The STRONG contract (G1-2): a term must be explained with its sentence, at
 *  or before first use. PURE over its input. */
export function checkExplained(lessons, terms = TERMS, banned = BANNED) {
  const errors = [];
  const firstUse = {};
  const definedAt = {};
  lessons.forEach((lesson, li) => {
    for (const task of lesson.tasks ?? []) {
      for (const [where, text] of childStrings(task)) {
        for (const [term, [pattern, definition]] of Object.entries(terms)) {
          if (!firstUse[term] && pattern.test(text)) firstUse[term] = { n: li + 1, task: task.id, where, text };
          if (!definedAt[term] && text.includes(definition)) definedAt[term] = { n: li + 1, task: task.id };
        }
        for (const [word, fix] of Object.entries(banned)) {
          if (new RegExp(`\\b${word}\\b`, "i").test(text)) {
            errors.push(`L${li + 1} ${task.id} · ${where}: "${word}" is adult vocabulary — ${fix}\n      ${text.slice(0, 90)}`);
          }
        }
      }
    }
  });
  for (const term of Object.keys(terms)) {
    const used = firstUse[term], def = definedAt[term];
    if (!used) continue;
    if (!def) errors.push(`"${term}" is used at L${used.n} ${used.task} (${used.where}) and never explained to the child\n      ${used.text.slice(0, 90)}`);
    else if (def.n > used.n) errors.push(`"${term}" is used at L${used.n} ${used.task} but not explained until L${def.n} ${def.task}\n      ${used.text.slice(0, 90)}`);
  }
  return { errors, firstUse, definedAt };
}

/* ── THE GRADE-1 CONTRACT (Teach the Machine redesign, Part A) ───────────────
 * docs/ai-studio/g1-2/teach-the-machine-redesign.md. Applies to the lessons in
 * REDESIGNED, which grows as each lesson is rewritten; the legacy contract
 * above keeps covering the rest until then. One name per thing ("my AI",
 * "teaching cards"), no adult words at all, short sentences, and a mentor line
 * that fits the two-line bubble in the slide band (ConceptBeats `mentor`). */
export const REDESIGNED = new Set(["doodle-l1-two-jobs", "doodle-l2-teach-it", "doodle-l3-tester", "doodle-l4-which-way-up", "doodle-l5-mixed-up-tray", "doodle-l6-mystery", "doodle-l7-make-it-do", "doodle-l8-studio-swap", "doodle-l9-ready-for-guests"]);
/** Mid-rewrite only: a legacy term whose defining lesson has been rewritten
 *  while a later, not-yet-rewritten lesson still uses it. Each entry names the
 *  rewrite that removes it; the list must be empty when the module ships. */
export const WAIVED_DURING_REWRITE = {
  exhibit: "defined in the old L1; the legacy L10 still uses it until it is rewritten",
  limit: "defined in the old L6 (mystery drawing); the legacy L10 still uses it until it is rewritten",
  "checked signal": "defined in the old L6 (mystery drawing); the legacy L10 still uses it until it is rewritten",
};

export const BANNED_G1 = {
  signal: "say what happens (the fish swims)",
  event: "say what happens",
  program: 'say "your blocks"',
  evidence: 'say "what happened"',
  audit: 'say "check every card"',
  version: 'say "after you taught it again"',
  model: 'say "your AI"',
  label: 'say "name"',
  labelled: 'say "with names"',
  supported: 'say "your two shapes"',
  trace: 'say "what happened"',
  behaviour: 'say "what it does"',
  behavior: 'say "what it does"',
  conclusion: 'say "what you found"',
  learner: 'say "your AI" (one name for the machine, everywhere)',
  machine: 'say "your AI" (one name for the machine, everywhere)',
};
// L1 now explicitly teaches these words with visible definitions. The user
// requested a substantive class, superseding the old blanket vocabulary ban.
// Missing definitions still fail; other lessons retain their existing contract.
const L1_TAUGHT_WORDS = {
  program: "A program is a set of instructions for a computer.",
  label: "A label is the name we give a teaching picture.",
  evidence: "Evidence is something we can show to explain what happened.",
};
const G1_SYMBOLS = [[/≠/, '"≠" (say "is not")'], [/→\s*…\s*→/, "dotted arrows (show what happened in words or pictures)"]];
const CAPTION_WORDS = 10, OTHER_WORDS = 15, MENTOR_CHARS = 110;

const words = (sentence) => sentence.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const sentences = (text) => text.replace(/\*\*/g, "").split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);

/** The story overlay's words live in `<id>-slides.ts`, not the JSON: caption,
 *  narration and sub string literals, lifted textually (a script cannot import
 *  through the "@/" alias). Returned as a pseudo-task so the same rules apply. */
export function slideStrings(src) {
  const out = [];
  for (const m of src.matchAll(/\b(caption|narration|sub):\s*(["`])((?:(?!\2)[^\\]|\\.)*)\2/g)) {
    out.push([`slides.${m[1] === "caption" ? "caption" : "story"}`, m[3].replace(/\$\{[^}]+\}/g, "Concy")]);
  }
  return out;
}

/** PURE over its input: lessons = [{ id, mentor?, tasks, slides? }]. */
export function checkGrade1(lessons) {
  const errors = [];
  for (const lesson of lessons) {
    const explicitlyTaught = new Set(lesson.id === "doodle-l1-two-jobs"
      ? Object.entries(L1_TAUGHT_WORDS).filter(([,definition]) => (lesson.tasks ?? []).some(t => childStrings(t).some(([,text]) => text.includes(definition)))).map(([word]) => word)
      : []);
    const pseudo = lesson.slides ? [{ id: "story", __strings: lesson.slides }] : [];
    for (const task of [...pseudo, ...(lesson.tasks ?? [])]) {
      for (const [where, text] of task.__strings ?? childStrings(task)) {
        if (where === "starterCode") continue;
        for (const [word, fix] of Object.entries(BANNED_G1)) {
          if (explicitlyTaught.has(word)) continue;
          if (new RegExp(`\\b${word}s?\\b`, "i").test(text)) errors.push(`${lesson.id} ${task.id} · ${where}: "${word}" is not a Grade-1 word: ${fix}\n      ${text.slice(0, 90)}`);
        }
        for (const [re, what] of G1_SYMBOLS) if (re.test(text)) errors.push(`${lesson.id} ${task.id} · ${where}: ${what}\n      ${text.slice(0, 90)}`);
        const max = where.endsWith(".caption") ? CAPTION_WORDS : OTHER_WORDS;
        for (const sn of sentences(text)) {
          if (words(sn) > max) errors.push(`${lesson.id} ${task.id} · ${where}: ${words(sn)} words in one sentence (max ${max})\n      ${sn.slice(0, 90)}`);
        }
        if (lesson.mentor && where.endsWith(".say") && text.replace(/\*\*/g, "").length > MENTOR_CHARS) {
          errors.push(`${lesson.id} ${task.id} · ${where}: ${text.length} characters; ${lesson.mentor.name}'s bubble shows ${MENTOR_CHARS}\n      ${text.slice(0, 90)}`);
        }
      }
    }
  }
  return { errors };
}

/** The ORDERING contract (G6-8): a term may not appear in child copy before the
 *  lesson that teaches it. PURE over its input. */
export function checkOrdering(cohorts) {
  const errors = [];
  let ordered = 0;
  for (const cohort of cohorts) {
    if (!cohort.terms) continue;
    const index = new Map(cohort.lessonObjs.map((x, i) => [x.id, i]));
    for (const [term, teachesIn] of Object.entries(cohort.terms)) {
      ordered++;
      const taughtAt = index.get(teachesIn);
      if (taughtAt === undefined) {
        errors.push(`${cohort.id}: "${term}" says it is taught in ${teachesIn}, which is not one of its lessons`);
        continue;
      }
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?\\b`, "i");
      let first = null;
      cohort.lessonObjs.forEach(({ id, lesson }, li) => {
        if (first || !lesson) return;
        for (const task of lesson.tasks ?? []) {
          for (const [where, text] of childStrings(task)) {
            if (re.test(text)) { first = { li, id, task: task.id, where, text }; return; }
          }
        }
      });
      if (first && first.li < taughtAt) {
        errors.push(`${cohort.id}: "${term}" is put in front of the child in ${first.id} (${first.task} · ${first.where}) but is not taught until ${teachesIn}\n      ${first.text.slice(0, 90)}`);
      }
    }
  }
  return { errors, ordered };
}

if (process.argv.includes("--self-test")) {
  const T = { widget: [/\bwidgets?\b/i, "A widget is a thing you can press."] };
  const cases = [
    ["a term used and never explained",
      () => checkExplained([{ tasks: [{ id: "t", instructions: "Press the widget." }] }], T, {})],
    ["a term explained AFTER it is used",
      () => checkExplained([
        { tasks: [{ id: "a", instructions: "Press the widget." }] },
        { tasks: [{ id: "b", instructions: "A widget is a thing you can press." }] }], T, {})],
    ["an adult word with a child equivalent",
      () => checkExplained([{ tasks: [{ id: "t", instructions: "Open your portfolio." }] }], {}, { portfolio: "say exhibit" })],
    ["a G6-8 term used before the lesson that teaches it",
      () => checkOrdering([{ id: "c", terms: { rubric: "L2" }, lessonObjs: [
        { id: "L1", lesson: { tasks: [{ id: "t", instructions: "Pick a rubric." }] } },
        { id: "L2", lesson: { tasks: [{ id: "t", instructions: "A rubric is what a human checks." }] } }] }])],
    ["a term bound to a lesson the cohort does not have",
      () => checkOrdering([{ id: "c", terms: { rubric: "L9" }, lessonObjs: [
        { id: "L1", lesson: { tasks: [] } }] }])],
    ["G1: a banned word in a redesigned lesson",
      () => checkGrade1([{ id: "L", tasks: [{ id: "t", instructions: "Press Teach to make a new version." }] }])],
    ["G1: a caption sentence over 10 words",
      () => checkGrade1([{ id: "L", tasks: [{ id: "t", theory: { beats: [{ caption: "One two three four five six seven eight nine ten eleven." }] } }] }])],
    ["G1: an instruction sentence over 15 words",
      () => checkGrade1([{ id: "L", tasks: [{ id: "t", instructions: "a b c d e f g h i j k l m n o p." }] }])],
    ["G1: a mentor line too long for the bubble",
      () => checkGrade1([{ id: "L", mentor: { name: "Concy" }, tasks: [{ id: "t", theory: { beats: [{ say: "Short. ".repeat(20) }] } }] }])],
    ["G1: a banned word on a story slide",
      () => checkGrade1([{ id: "L", slides: slideStrings('{ caption: "Your picture learner wakes up." }'), tasks: [] }])],
    ["G1: dotted arrows",
      () => checkGrade1([{ id: "L", tasks: [{ id: "t", instructions: "⭕ → … → 🐟" }] }])],
  ];
  let missed = 0;
  for (const [name, run] of cases) {
    const caught = run().errors.length > 0;
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  const quiet =
    checkExplained([{ tasks: [{ id: "t", instructions: "A widget is a thing you can press. Press the widget." }] }], T, {}).errors.length === 0 &&
    checkOrdering([{ id: "c", terms: { rubric: "L1" }, lessonObjs: [
      { id: "L1", lesson: { tasks: [{ id: "t", instructions: "A rubric is what a human checks." }] } }] }]).errors.length === 0;
  const taughtFixture = (definition) => [{id:"doodle-l1-two-jobs",tasks:[{id:"teach",theory:{beats:[{say:definition}]}},{id:"use",instructions:"Choose a label."}]}];
  if(checkGrade1(taughtFixture("A label is the name we give a teaching picture.")).errors.length) throw new Error("Defined L1 vocabulary should be allowed");
  if(!checkGrade1(taughtFixture("Look at the picture.")).errors.length) throw new Error("Undefined L1 vocabulary must still fail");
  const g1Quiet = checkGrade1([{ id: "L", mentor: { name: "Concy" }, tasks: [{ id: "t", title: "Teach your AI", instructions: "Draw one. Then put it in its tray.",
    theory: { beats: [{ caption: "Your AI learns from pictures.", say: "Nobody wrote it steps. It looked at pictures." }] } }] }]).errors.length === 0;
  if (!quiet || !g1Quiet) missed++;
  console.log(`  ${quiet ? "✓ quiet" : "✗ FIRES"}   when every term is taught before it is used`);
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not behave` : "\n✓ self-test: every rule fires, and none fires wrongly");
  process.exit(missed ? 1 : 0);
}

assertCoverage();
const load = (id) => {
  const lesson = { id, ...JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8")) };
  const slides = join(DIR, `${id}-slides.ts`);
  if (existsSync(slides)) lesson.slides = slideStrings(readFileSync(slides, "utf8"));
  return lesson;
};
const legacyTerms = Object.fromEntries(Object.entries(TERMS).filter(([t]) => !(t in WAIVED_DURING_REWRITE)));
const g12 = checkExplained(ORDER.filter((id) => !REDESIGNED.has(id)).map(load), legacyTerms);
const g1 = checkGrade1(ORDER.filter((id) => REDESIGNED.has(id)).map(load));
const g68 = checkOrdering(
  cohortsFor("vocab").map((c) => ({ ...c, lessonObjs: c.lessons.map((id) => ({ id, lesson: readLesson(id) })) })),
);
const errors = [...g12.errors, ...g1.errors, ...g68.errors];
if (errors.length) {
  console.error(`\n✗ vocabulary check FAILED — ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
const lines = Object.keys(legacyTerms).filter((t) => g12.firstUse[t]).map((t) => `${t} (L${g12.definedAt[t].n})`);
for (const [t, why] of Object.entries(WAIVED_DURING_REWRITE)) console.log(`  ⚠ waived during the rewrite: "${t}" (${why})`);
console.log(`✓ vocabulary: ${REDESIGNED.size} redesigned G1-2 lesson(s) pass the Grade-1 contract; ${lines.length} legacy G1-2 term(s) explained at or before first use — ${lines.join(", ")}; ${g68.ordered} G6-8 term(s) never used before the lesson that teaches them`);
