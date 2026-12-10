/**
 * Catalog accessor (P2). Pure functions over the generated artifact, so it runs
 * headless under `node --import tsx --test` (no DOM/Vite). Excluded from the
 * client build via client/tsconfig.json ("src/**\/*.test.ts").
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/catalog.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getCourses, getCurricula, getCurriculum, getModules, getModule, isModuleLive, getLesson, listLessons,
  lessonsFor, courseOf, curriculumOf, conceptsOf, canonicalId, isStudentVisible, isPaidOnly, isPaidContent,
} from "./catalog.ts";

test("courses = the 2 subjects (coding, math)", () => {
  assert.deepEqual(getCourses().map((c) => c.id).sort(), ["coding", "math"]);
});

test("curricula: 17 total; paid G1-2 holds coding-fundamentals + teach-the-machine + ai02 (unpublished until launch); math has 8", () => {
  // Counts follow catalog/curricula.json: 9 coding (6 demo + 3 paid) + 8 maths demos.
  assert.equal(getCurricula().length, 17);
  assert.deepEqual(getCurriculum("coding-g1-2-paid")?.moduleIds, ["coding-fundamentals", "teach-the-machine", "ai02"]);
  assert.equal(getCurricula({ course: "math" }).length, 8);
  // Coding Fundamentals is unpublished (2026-11-15): still in the curriculum, off every list
  assert.deepEqual(getModules("coding-g1-2-paid").map((m) => m.id), ["teach-the-machine"]);
});

test("Coding Fundamentals is unpublished: off every list, every Tiny lesson draft, nothing deleted", () => {
  assert.equal(isModuleLive("coding-fundamentals"), false);
  assert.equal(isModuleLive("teach-the-machine"), true);
  assert.ok(!getModules().some((m) => m.id === "coding-fundamentals"));
  const tiny = listLessons().filter((l) => l.id.startsWith("tiny-l"));
  assert.equal(tiny.length, 9, "all nine Tiny lessons stay in the catalog");
  for (const l of tiny) {
    assert.equal(l.status, "draft", `${l.id} must be draft`);
    assert.equal(isStudentVisible(l.id), false, `${l.id} must not open for a student`);
  }
});

test("AI02 (Curriculum V2) is its own module, unpublished until Suneet launches it; Teach the Machine is untouched", () => {
  assert.equal(isModuleLive("ai02"), false, "off every list until launch");
  assert.ok(!getModules().some((m) => m.id === "ai02"));
  assert.equal(getModule("ai02")?.title, "Teach the Machine");
  assert.ok(getModule("ai02")?.lessonIds.includes("ai02-n01-guessing-machine"));
  assert.ok(getModule("ai02")?.lessonIds.includes("ai02-n02-teach-your-own-ai"));
  assert.ok(getModule("ai02")?.lessonIds.includes("ai02-n03-test-new-drawings"));
  assert.ok(!getModule("teach-the-machine")?.lessonIds.some((id) => id.startsWith("ai02-")), "no AI02 lesson inside the live module");
  for (const id of getModule("ai02")!.lessonIds) {
    assert.notEqual(getLesson(id)?.status, "published", `${id} must stay teacher-only until launch`);
    assert.equal(isStudentVisible(id), false, `${id} must not open for a student`);
    assert.equal(isPaidContent(id), true, `${id} stays paid content: a demo student never opens it`);
  }
});

test("the G6-8 paid curriculum is reachable from its course", () => {
  // courses.json is a SEPARATE list from curricula.json, and a curriculum
  // missing from it is invisible in the UI while every other check stays green
  // — the orphan bug that already bit math-g5 and math-g6.
  const c = getCurriculum("coding-g6-8-paid");
  assert.ok(c, "coding-g6-8-paid resolves");
  assert.equal(c!.audience, "paid");
  // Both AI Studio modules, in teaching order. Pinned as a LIST because the
  // order is what the module page walks; a third module added here is a
  // deliberate edit, not an accident.
  assert.deepEqual(getModules("coding-g6-8-paid").map((m) => m.id),
    ["build-an-ai-agent", "ai-inside-your-product"]);
  assert.ok(
    getCourses().find((x) => x.id === "coding")!.curriculumIds.includes("coding-g6-8-paid"),
    "coding-g6-8-paid must be listed in courses.json or it is an orphan",
  );
});

test("the G6-8 AI Studio lessons are paid-only and never leak into demo", () => {
  const demo = new Set(lessonsFor({ audience: "demo" }).map((l) => l.id));
  // Both modules. Module 8 was added later, and a new module that quietly
  // lands in the demo curriculum is exactly the leak this test exists for.
  for (const id of [
    "agent-l1-full-command", "agent-l2-structure", "agent-l10-handover",
    "m8-l1-where-ai-helps", "m8-l5-run-the-suite", "m8-l10-ship-day",
  ]) {
    assert.ok(!demo.has(id), `${id} must never be reachable by a demo student`);
    assert.equal(isPaidOnly(id), true, `${id} should be paid-only`);
  }
});

test("every G6-8 AI Studio lesson is published AND paid-gated: a paid student opens it once their classroom unlocks it, a demo student never", () => {
  const g68 = listLessons().filter((l) => /^(agent-l|m8-l)\d/.test(l.id));
  assert.equal(g68.length, 20);
  for (const l of g68) {
    assert.equal(l.status, "published", `${l.id} must be published, or a mapped paid student is still turned away`);
    assert.equal(isStudentVisible(l.id), true, l.id);
    // the second half of the gate: without this, publishing would open it to everyone
    assert.equal(isPaidContent(l.id), true, `${l.id} must stay behind the classroom unlock`);
  }
});

test("tiny-l1 is dual-membered: demo taster AND paid lesson 1", () => {
  const l = getLesson("tiny-l1-signal");
  assert.ok(l, "tiny-l1-signal resolves");
  assert.deepEqual(l!.memberships.map((m) => m.audience).sort(), ["demo", "paid"]);
});

test("lessonsFor({audience:'demo'}) includes the taster + showcases, excludes paid-only", () => {
  const demo = new Set(lessonsFor({ audience: "demo" }).map((l) => l.id));
  assert.ok(demo.has("robo-big-day-out"));
  assert.ok(demo.has("tiny-l1-signal"));
  assert.ok(!demo.has("tiny-l2-kitchen")); // paid-only never leaks into demo
});

test("lessonsFor the paid curriculum = the 9 tiny lessons + the 10 doodle lessons + the 5 rebuilt Teach the Machine lessons + AI02 N01, N02 and N03", () => {
  assert.equal(lessonsFor({ curriculum: "coding-g1-2-paid" }).length, 27);
});

test("reverse lookups: courseOf / curriculumOf", () => {
  assert.equal(courseOf("pizza-fractions")?.id, "math");
  assert.equal(courseOf("world-cup-penalties")?.id, "coding");
  assert.equal(curriculumOf("archery-game")?.id, "coding-g5-6-demo");
});

test("canonicalId resolves the legacy robo alias for lookups", () => {
  assert.equal(canonicalId("robo-big-day-out-v2"), "robo-big-day-out");
  assert.equal(getLesson("robo-big-day-out-v2")?.id, "robo-big-day-out");
});

test("conceptsOf returns the concepts a lesson teaches", () => {
  assert.ok(conceptsOf("tiny-l3-loops").length > 0);
});

test("web-builders: planner-blocks is a published G5-7 demo lesson under coding-g5-7-demo", () => {
  assert.deepEqual(getCurriculum("coding-g5-7-demo")?.moduleIds, ["web-builders"]);
  assert.deepEqual(getModules("coding-g5-7-demo").map((m) => m.id), ["web-builders"]);
  assert.equal(curriculumOf("planner-blocks")?.id, "coding-g5-7-demo");
  assert.equal(getLesson("planner-blocks")?.status, "published");
  assert.equal(isStudentVisible("planner-blocks"), true);
  assert.equal(getLesson("robo-junior")?.ageBand, "K-1"); // Fix Robo's Rocket regraded K-1
});

test("content-safety: an unknown or removed lesson is NOT student-visible; hero-comic-studio published → visible; published lessons are", () => {
  // comic-origin was replaced by hero-comic-studio and removed outright (it never
  // reached a student; see ADR-001 "Exceptions"). A removed id must read as not
  // visible, never as published-by-default.
  assert.equal(getLesson("comic-origin"), undefined);
  assert.equal(isStudentVisible("comic-origin"), false);
  // hero-comic-studio was published so it can be taken in the demo.
  assert.equal(getLesson("hero-comic-studio")?.status, "published");
  assert.equal(isStudentVisible("hero-comic-studio"), true);
  assert.equal(getLesson("world-cup-penalties")?.status, "published");
  assert.equal(isStudentVisible("world-cup-penalties"), true);
});

test("paid content is published AND paid-only: a demo student cannot reach the paid modules", () => {
  // The doodle and blip lessons were status:"teacher-preview", which kept them
  // from every student including the paid ones they were written for. They are
  // published now, so the gate that keeps them out of demo hands is membership,
  // not status — and that gate used to be `projectId.startsWith("tiny-")`,
  // which knew about exactly one paid module.
  for (const id of ["doodle-l1-two-jobs", "doodle-l9-ready-for-guests", "blip-l1-hatch", "blip-l5-break-it"]) {
    assert.equal(getLesson(id)?.status, "published", `${id} should be published`);
    assert.equal(isStudentVisible(id), true, `${id} should be student-visible`);
    assert.equal(isPaidOnly(id), true, `${id} should be reachable by paid students only`);
  }
  // tiny-l1-signal also sits in a DEMO curriculum, so it is not paid-only and
  // keeps the prefix treatment it ships with. tiny-l9-synthesis is paid-only.
  assert.equal(isPaidOnly("tiny-l1-signal"), false);
  assert.equal(isPaidOnly("tiny-l9-synthesis"), true);
  // A demo lesson is never paid-only.
  assert.equal(isPaidOnly("robo-big-day-out"), false);
  assert.equal(isPaidOnly("world-cup-penalties"), false);
});

test("Teach the Machine Lesson 10 is on hold for the portfolio project: teachers only", () => {
  // Lessons 1-9 were redesigned; the old Lesson 10 (Expo) waits for the
  // portfolio feature, so no student may see or open it until then.
  assert.equal(getLesson("doodle-l10-expo")?.status, "teacher-preview");
  assert.equal(isStudentVisible("doodle-l10-expo"), false);
});

test("both halves of the workspace gate ask the same question", () => {
  // The bug this covers: the demo clause was taught about the catalog while the
  // teacher-unlock clause was left on `startsWith("tiny-")`. Publishing the
  // doodle and blip lessons removed the isStudentVisible block that had been
  // incidentally standing in for it, so a paid child could deep-link an
  // un-unlocked lesson and lose every save to a 403.
  for (const id of ["doodle-l1-two-jobs", "doodle-l10-expo", "blip-l1-hatch", "tiny-l9-synthesis"]) {
    assert.equal(isPaidContent(id), true, `${id} must need a teacher unlock`);
  }
  // tiny-l1-signal is NOT paid-only (it carries a demo membership) but IS paid
  // content by prefix — it must keep the treatment it ships with today.
  assert.equal(isPaidOnly("tiny-l1-signal"), false);
  assert.equal(isPaidContent("tiny-l1-signal"), true);
  // Demo lessons are never paid content, so neither clause ever fires on them.
  for (const id of ["robo-big-day-out", "world-cup-penalties"]) {
    assert.equal(isPaidContent(id), false, `${id} must stay open to demo students`);
  }
});
