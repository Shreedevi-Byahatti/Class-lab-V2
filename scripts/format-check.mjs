#!/usr/bin/env node
/**
 * A lesson teaches in ONE format.
 *
 * The platform has two teaching renderers: paged `theory.beats` (the slide
 * player, for story lessons) and the learning page — `theory.body`/`scene`/
 * `check` — which schema.ts:1640 calls the "elder-kid scrollable doc". They
 * look nothing like each other: centred serif pull-quote and a Next button
 * versus a left-aligned document you scroll.
 *
 * The schema already forbade a single STEP from straddling both ("which
 * renderer wins is ambiguous"). Nothing forbade a LESSON from straddling, and
 * that is the hole the G6-8 AI Studio modules fell through: when figures were
 * retrofitted onto them, coded diagrams were reachable only from the beat
 * player, so every step that got a picture turned into a slide and the rest
 * stayed documents. All 20 lessons alternated, up to four switches inside one
 * lesson, and every gate stayed green — because until then nothing had ever
 * violated a convention nobody had written down.
 *
 * THE RULE: within one lesson, every teaching step uses the same renderer.
 * Which one is an authoring choice (story → beats, document → page); mixing
 * is not a choice, it is a seam a child walks into mid-lesson.
 *
 *   node scripts/format-check.mjs
 *   node scripts/format-check.mjs --self-test
 */
import { GATES, cohortsFor, readLesson, report } from "./lib/quality-cohorts.mjs";

/** The renderer a teaching step will actually get, or null if it teaches
 *  nothing (a pure stage/quiz step, which belongs to neither format). */
export function formatOf(task) {
  const th = task?.theory;
  if (!th) return null;
  if (th.beats?.length) return "beats";
  if (th.body?.trim() || th.scene || th.check) return "page";
  return null;
}

export function check(cohorts) {
  const errors = [];
  let lessons = 0, beatsLessons = 0, pageLessons = 0, steps = 0;

  for (const cohort of cohorts) {
    cohort.lessonObjs.forEach((lesson, li) => {
      lessons++;
      const id = lesson.id ?? `${cohort.id} L${li + 1}`;
      const seen = { beats: [], page: [] };
      for (const task of lesson.tasks ?? []) {
        const f = formatOf(task);
        if (!f) continue;
        steps++;
        seen[f].push(task.id ?? "?");
      }
      if (seen.beats.length && seen.page.length) {
        // Name the minority side: that is the one that was retrofitted.
        const [few, many] = seen.beats.length <= seen.page.length
          ? [["beats", seen.beats], ["page", seen.page]]
          : [["page", seen.page], ["beats", seen.beats]];
        errors.push(
          `${id}: mixes both teaching formats — ${many[1].length} ${many[0]} step(s) and ` +
          `${few[1].length} ${few[0]} step(s) (${few[1].slice(0, 4).join(", ")}${few[1].length > 4 ? "…" : ""}). ` +
          `Pick one for the whole lesson: story → beats, document → learning page.`,
        );
      } else if (seen.beats.length) beatsLessons++;
      else if (seen.page.length) pageLessons++;
    });
  }
  return { errors, lessons, beatsLessons, pageLessons, steps };
}

const resolve = () =>
  cohortsFor("format").map((c) => ({ ...c, lessonObjs: c.lessons.map(readLesson).filter(Boolean) }));

if (process.argv.includes("--self-test")) {
  const lesson = (tasks, id = "L") => [{ id: "c", lessonObjs: [{ id, tasks }] }];
  const beat = (id) => ({ id, theory: { beats: [{ type: "concept", explainer: { text: "x" } }] } });
  const page = (id) => ({ id, theory: { body: "some prose" } });
  const stage = (id) => ({ id, stageType: "maze" });

  const cases = [
    ["a lesson with one beat step among pages", () => check(lesson([page("a"), page("b"), beat("c"), page("d")]))],
    ["a lesson with one page step among beats", () => check(lesson([beat("a"), beat("b"), page("c")]))],
    ["the exact G6-8 shape: slide, doc, doc, doc", () => check(lesson([beat("a"), page("b"), page("c"), page("d")]))],
  ];
  let missed = 0;
  for (const [name, run] of cases) {
    const caught = run().errors.length > 0;
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  const quiets = [
    ["an all-beats lesson", check(lesson([beat("a"), beat("b"), beat("c")]))],
    ["an all-page lesson", check(lesson([page("a"), page("b")]))],
    ["a lesson whose non-teaching stage steps sit between pages", check(lesson([page("a"), stage("b"), page("c")]))],
  ];
  for (const [name, r] of quiets) {
    const quiet = r.errors.length === 0;
    if (!quiet) missed++;
    console.log(`  ${quiet ? "✓ quiet" : "✗ FIRES"}   on ${name}`);
  }
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not behave` : "\n✓ self-test: every rule fires, and none fires wrongly");
  process.exit(missed ? 1 : 0);
}

const r = check(resolve());
report(
  "format check",
  r.errors,
  `format: ${r.lessons} lessons, ${r.steps} teaching steps — every lesson in ONE format ` +
  `(${r.beatsLessons} paged beats · ${r.pageLessons} learning page)`,
);
