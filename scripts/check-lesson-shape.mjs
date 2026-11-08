#!/usr/bin/env node
// Checks a lesson against the hard shape rules (docs/ai-studio/g6-8/LESSON-RULES.md §4.2,
// Suneet 2026-10-28): 4-5 onboarding slides, 9-12 steps, at least 4 hands-on steps, and
// exactly two quiz checkpoints of 3 then 5 questions. Static: reads the JSON and the
// onboarding registry, needs no server or DB.
//
//   node scripts/check-lesson-shape.mjs agent-l1-full-command [more ids...]
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const DIR = join(import.meta.dirname, "..", "client/src/data/projects");
// Steps where the child does the work (code, an unplugged activity, a board to complete).
const HANDS_ON = new Set(["unplugged", "guided", "practice", "debug", "create"]);

function onboardingSlides(id) {
  const reg = readFileSync(join(DIR, "onboarding.ts"), "utf8");
  const ret = reg.match(new RegExp(`projectId === "${id}"\\) return (\\w+);`));
  if (!ret) return { count: 0, why: "no onboarding registered in onboarding.ts" };
  const def = reg.match(new RegExp(`const ${ret[1]}: Onboarding = \\{\\s*slides: (\\w+)`));
  if (!def) return { count: 0, why: `${ret[1]} has no slides array` };
  const imp = reg.match(new RegExp(`import \\{[^}]*\\b${def[1]}\\b[^}]*\\} from "\\./([\\w-]+)"`));
  const file = imp ? join(DIR, `${imp[1]}.ts`) : null;
  if (!file || !existsSync(file)) return { count: 0, why: `can't find the file for ${def[1]}` };
  const src = readFileSync(file, "utf8");
  const start = src.indexOf(`${def[1]}`);
  const open = src.indexOf("[", src.indexOf("=", start));
  let depth = 0, end = open;
  for (; end < src.length; end++) {
    if (src[end] === "[") depth++;
    else if (src[end] === "]" && --depth === 0) break;
  }
  const count = (src.slice(open, end).match(/^\s*image:/gm) ?? []).length;
  return { count, why: `${count} slides in ${imp[1]}.ts` };
}

let failed = 0;
for (const id of process.argv.slice(2)) {
  const lesson = JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
  const tasks = lesson.tasks ?? [];
  const handsOn = tasks.filter((t) => HANDS_ON.has(t.stepType));
  // A quiz checkpoint is a checkpoint step. A single prediction question inside a
  // practice step (Blip does this) is part of that activity, not a quiz.
  const quizzes = tasks
    .filter((t) => t.stepType === "checkpoint")
    .map((t) => ({ t, n: (t.theory?.beats ?? []).filter((b) => b.type === "question").length }));
  // The story opens the lesson in ONE place: the onboarding overlay, or (paid
  // lessons, contract rev 13) a visible first Introduction task. Never both.
  const intro = tasks[0]?.stepType === "intro" ? (tasks[0].theory?.beats ?? []).length : 0;
  const onb = onboardingSlides(id);
  const opening = intro
    ? [intro >= 4 && intro <= 5 && onb.count === 0, `introduction task 4-5 slides, no overlay: ${intro} slides in ${tasks[0].id}${onb.count ? `, but ALSO ${onb.why}` : ""}`]
    : [onb.count >= 4 && onb.count <= 5, `onboarding 4-5 slides: ${onb.why}`];
  const checks = [
    opening,
    [tasks.length >= 9 && tasks.length <= 12, `steps 9-12: ${tasks.length}`],
    [handsOn.length >= 4, `hands-on >= 4: ${handsOn.length} (${handsOn.map((t) => `${t.id}/${t.stepType}`).join(", ")})`],
    [
      quizzes.length === 2 && quizzes[0].n === 3 && quizzes[1].n === 5,
      `quizzes 3 then 5: ${quizzes.map((q) => `${q.t.id}=${q.n}`).join(", ") || "none"}`,
    ],
  ];
  console.log(`\n${id}`);
  for (const [ok, line] of checks) {
    console.log(`  ${ok ? "✓" : "✗"} ${line}`);
    if (!ok) failed++;
  }
}
console.log(failed ? `\n✗ ${failed} shape rule(s) broken` : "\n✓ all shape rules pass");
process.exit(failed ? 1 : 0);
