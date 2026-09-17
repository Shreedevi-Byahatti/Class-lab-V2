#!/usr/bin/env node
/**
 * Every word Teach the Machine asks a six-year-old to use must be explained to
 * them, in the lesson where they first meet it or earlier.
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
 *   node scripts/doodle-vocab-check.mjs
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

const errors = [];
const firstUse = {};
const definedAt = {};

ORDER.forEach((id, li) => {
  const lesson = JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
  for (const task of lesson.tasks ?? []) {
    for (const [where, text] of childStrings(task)) {
      for (const [term, [pattern, definition]] of Object.entries(TERMS)) {
        if (!firstUse[term] && pattern.test(text)) firstUse[term] = { n: li + 1, task: task.id, where, text };
        if (!definedAt[term] && text.includes(definition)) definedAt[term] = { n: li + 1, task: task.id };
      }
      for (const [word, fix] of Object.entries(BANNED)) {
        if (new RegExp(`\\b${word}\\b`, "i").test(text)) {
          errors.push(`L${li + 1} ${task.id} · ${where}: "${word}" is adult vocabulary — ${fix}\n      ${text.slice(0, 90)}`);
        }
      }
    }
  }
});

for (const term of Object.keys(TERMS)) {
  const used = firstUse[term];
  const def = definedAt[term];
  if (!used) continue; // not used at all is fine
  if (!def) {
    errors.push(`"${term}" is used at L${used.n} ${used.task} (${used.where}) and never explained to the child\n      ${used.text.slice(0, 90)}`);
  } else if (def.n > used.n) {
    errors.push(`"${term}" is used at L${used.n} ${used.task} but not explained until L${def.n} ${def.task}\n      ${used.text.slice(0, 90)}`);
  }
}

if (errors.length) {
  console.error(`\n✗ doodle vocabulary check FAILED — ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
const lines = Object.keys(TERMS)
  .filter((t) => firstUse[t])
  .map((t) => `${t} (L${definedAt[t].n})`);
console.log(`✓ doodle vocabulary: ${lines.length} term(s) explained at or before first use — ${lines.join(", ")}; no adult vocabulary in child copy`);
