#!/usr/bin/env node
/**
 * One-shot content migration: the G6-8 AI Studio modules to the LEARNING-PAGE
 * format they should always have been in.
 *
 * WHY. schema.ts:1640 calls the scrollable doc the "elder-kid" format, and its
 * superRefine already forbids a single step from straddling beats and a
 * learning page. Nothing forbade a LESSON from straddling — so when figures
 * were retrofitted onto these modules, the steps that got a figure became
 * paged slides and the rest stayed documents. Every one of the 20 lessons ended
 * up mixed, which no other lesson on the platform is. The format had started
 * following the pictures instead of the teaching.
 *
 * WHAT. Per step that has `theory.beats`:
 *   • each `concept` beat  → a doc section: `## term`, its text, `[[figure:…]]`,
 *                            then its points as bullets. Nothing is dropped.
 *   • the `question` beat  → `theory.check` (the learning page's own gated MCQ,
 *                            as used by hero-comic-studio and planner-blocks).
 *                            Its `say` nudge is appended to the question so the
 *                            hint survives the move.
 *   • `theory.beats`       → deleted.
 *
 * The existing `theory.body` on a beat step was DEAD TEXT (beats render instead
 * of body), so it becomes the page's opening thesis and the beats follow it.
 *
 *   node scripts/beats-to-learning-page.mjs            # dry run, prints a diff
 *   node scripts/beats-to-learning-page.mjs --write    # apply
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DIR = new URL("../client/src/data/projects/", import.meta.url).pathname;
const WRITE = process.argv.includes("--write");
const files = readdirSync(DIR).filter((f) => /^(agent-l|m8-l).*\.json$/.test(f)).sort();

/** Same normalisation the dup-check uses: a section heading that merely repeats
 *  the page title is noise on a scrolling page (on a slide it was the slide's
 *  own title, which is why it read fine there and won't here). */
const norm = (s) => (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

let steps = 0, sections = 0, checks = 0, droppedHeads = 0;

for (const f of files) {
  const path = join(DIR, f);
  const doc = JSON.parse(readFileSync(path, "utf8"));
  let touched = false;

  for (const task of doc.tasks ?? []) {
    const th = task.theory;
    if (!th?.beats?.length) continue;
    steps++;
    touched = true;

    const parts = [];
    if (th.body?.trim()) parts.push(th.body.trim());

    for (const beat of th.beats) {
      if (beat.type === "question") {
        const say = beat.say?.trim();
        th.check = {
          question: say ? `${beat.caption.trim()} ${say}` : beat.caption.trim(),
          options: beat.options,
        };
        checks++;
        continue;
      }
      const ex = beat.explainer ?? {};
      // Heading: skip it when it just restates the page title.
      if (ex.term && norm(ex.term) !== norm(th.title)) parts.push(`## ${ex.term.trim()}`);
      else if (ex.term) droppedHeads++;
      if (ex.text?.trim()) parts.push(ex.text.trim());
      if (ex.diagram) parts.push(`[[figure:${ex.diagram}]]`);
      // ONE bullet block, not one block per bullet: the tokenizer closes an open
      // list on a blank line, so `- a\n\n- b` renders as two single-item lists.
      if (ex.points?.length) parts.push(ex.points.map((p) => `- ${p.trim()}`).join("\n"));
      sections++;
    }

    th.body = parts.join("\n\n");
    delete th.beats;
  }

  if (!touched) continue;
  if (WRITE) writeFileSync(path, JSON.stringify(doc, null, 2) + "\n");
}

console.log(
  `${WRITE ? "WROTE" : "DRY RUN"}  ${files.length} lessons · ${steps} steps converted · ` +
  `${sections} doc sections · ${checks} beats → theory.check · ${droppedHeads} heading(s) dropped as title-repeats`,
);
if (!WRITE) console.log("\nNothing written. Re-run with --write to apply.");
