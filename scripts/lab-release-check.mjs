#!/usr/bin/env node
/**
 * lab-release-check — a lesson whose recordings come from QUESTION CARDS may
 * not be open to learners until every card's recording ships.
 *
 * cassette-check.mjs rule 2 ("every cassette a task names must resolve")
 * assumes the recording is named on the task. Quiz Master lab steps pick it
 * from the selected card instead (client/src/lib/agent/quizMasterLab.ts), so
 * that rule never saw them, and a published lesson with no recordings passed
 * every gate while showing paid learners "This practice isn't ready yet" on
 * every AI step. Development fixtures (devFixtures.ts) do not count: they are
 * never served in a production build.
 *
 * Runs LAST in validate:lessons so every other check still reports first.
 *
 *   node scripts/lab-release-check.mjs
 *   node scripts/lab-release-check.mjs --self-test
 */
import { readFile, readdir } from "node:fs/promises";

const REC = new URL("../client/src/lib/agent/recordings/", import.meta.url);
const PROJ = new URL("../client/src/data/projects/", import.meta.url);
const LAB = new URL("../client/src/lib/agent/quizMasterLab.ts", import.meta.url);

/** Lab configs are TypeScript the client owns; read their ids textually and
 *  fail loudly if the shape this depends on ever changes. */
export function readLabs(src) {
  const labs = [];
  const re = /lessonId:\s*"([^"]+)"[\s\S]*?cards:\s*\[([\s\S]*?)\n\s{2}\],/g;
  for (const m of src.matchAll(re)) {
    const cassettes = [...m[2].matchAll(/cassette:\s*"([^"]+)"/g)].map((x) => x[1]);
    labs.push({ lessonId: m[1], cassettes });
  }
  return labs;
}

/** PURE: the problems for a set of labs, lessons and shipped recording ids. */
export function check(labs, lessons, recordingIds) {
  const problems = [];
  for (const lab of labs) {
    const lesson = lessons.find((l) => l.id === lab.lessonId);
    if (!lesson) { problems.push(`${lab.lessonId}: a lab is configured for a lesson that does not exist`); continue; }
    const open = lesson.status === "published" || lesson.status === "teacher-preview";
    const usesCards = (lesson.tasks ?? []).some((t) => t.agentPanel);
    if (!open || !usesCards) continue;
    const missing = lab.cassettes.filter((id) => !recordingIds.has(id));
    if (missing.length) {
      problems.push(
        `${lab.lessonId} is "${lesson.status}" but ${missing.length} of ${lab.cassettes.length} card recording(s) are not shipped (${missing.join(", ")}). ` +
        `Learners would get "This practice isn't ready yet" on every AI step. Ship approved recordings + reviewed keys, or keep the lesson out of learners' hands.`,
      );
    }
  }
  return problems;
}

if (process.argv.includes("--self-test")) {
  const labs = [{ lessonId: "x", cassettes: ["c1", "c2"] }];
  const lesson = (status, agentPanel = "request") => [{ id: "x", status, tasks: [{ id: "t", agentPanel }] }];
  const cases = [
    ["caught  a published card lesson with a missing recording", check(labs, lesson("published"), new Set(["c1"])).length === 1],
    ["caught  a teacher-preview card lesson with no recordings", check(labs, lesson("teacher-preview"), new Set()).length === 1],
    ["quiet   when every card recording ships", check(labs, lesson("published"), new Set(["c1", "c2"])).length === 0],
    ["quiet   on a draft lesson", check(labs, lesson("draft"), new Set()).length === 0],
    ["caught  a lab for a missing lesson", check(labs, [], new Set()).length === 1],
    ["parses  the real lab config", readLabs(await readFile(LAB, "utf8")).some((l) => l.cassettes.length > 0)],
  ];
  for (const [name, ok] of cases) console.log(`  ${ok ? "✓" : "✗"} ${name}`);
  if (cases.some(([, ok]) => !ok)) process.exit(1);
  console.log("✓ self-test: every rule fires, and none fires wrongly");
  process.exit(0);
}

const labs = readLabs(await readFile(LAB, "utf8"));
if (!labs.length || labs.some((l) => !l.cassettes.length)) {
  console.error("✗ lab-release-check could not read the lab configs in quizMasterLab.ts — its shape changed. Fix this script, don't skip it.");
  process.exit(1);
}
const recordingIds = new Set();
for (const f of (await readdir(REC)).filter((f) => f.endsWith(".json"))) {
  recordingIds.add(JSON.parse(await readFile(new URL(f, REC), "utf8")).id);
}
const lessons = [];
for (const f of (await readdir(PROJ)).filter((f) => f.endsWith(".json") && f !== "index.json")) {
  try { lessons.push(JSON.parse(await readFile(new URL(f, PROJ), "utf8"))); } catch { /* not a lesson */ }
}
const problems = check(labs, lessons, recordingIds);
if (problems.length) {
  console.error("\n✗ lab release check FAILED\n  - " + problems.join("\n  - ") + "\n");
  process.exit(1);
}
console.log(`✓ lab release: ${labs.length} card lab(s), every card recording ships`);
