/**
 * lib/moduleSheet.ts + lib/lessonStars.ts: the data the CodeAI Studio design
 * sheet needs (Suneet 2026-10-29, "match the design exactly"), on today's
 * catalog, manifests and track overlays.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/moduleSheet.test.ts
 *
 * Manifests are imported as static JSON (never through data/modules/index.ts,
 * which globs). The capstone lookup is the real one modules.test.ts uses
 * (portfolio's markerOf over the catalog).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import aiInside from "../data/modules/ai-inside-your-product.json";
import agent from "../data/modules/build-an-ai-agent.json";
import codingFundamentals from "../data/modules/coding-fundamentals.json";
import howAiWorks from "../data/modules/how-ai-works.json";
import teachTheMachine from "../data/modules/teach-the-machine.json";
import { parseManifest, type ModuleManifest } from "../data/modules/schema.ts";
import { TRACKS } from "../data/tracks/index.ts";
import { TrackSchema } from "../data/tracks/schema.ts";
import { getLesson, getModules } from "./catalog.ts";
import { markerOf } from "./portfolio/pieces.ts";
import {
  finalLessonOfManifest,
  moduleView,
  studentScope,
  type FinalLesson,
  type LessonProgress,
  type PieceOf,
} from "./modules.ts";
import {
  DEMO_QUIZ_ROW,
  bestStars,
  classLabel,
  classRangeLabel,
  lessonClassNumber,
  lessonMinutes,
  lessonStars,
  minutesLabel,
  moduleClassRange,
  moduleMinutes,
  moduleSheet,
  sameArt,
  moduleStars,
  nextTrackModule,
  readStarsByTask,
  skillChecklist,
  studentTrackView,
  trackModuleNumber,
} from "./moduleSheet.ts";

const MANIFESTS: Record<string, ModuleManifest> = Object.fromEntries(
  [agent, aiInside, codingFundamentals, howAiWorks, teachTheMachine].map((j) => {
    const m = parseManifest(j);
    return [m.id, m];
  }),
);
const REAL: PieceOf = (id) => markerOf(getLesson(id));
const finalOf = (moduleId: string): FinalLesson | null =>
  MANIFESTS[moduleId] ? finalLessonOfManifest(MANIFESTS[moduleId], REAL) : null;

type Fixture = Record<string, { done?: boolean; steps?: number; touch?: number }>;
const progressOf =
  (p: Fixture = {}) =>
  (id: string): LessonProgress => {
    const f = p[id];
    const taskCount = getLesson(id)?.taskCount ?? 0;
    if (!f) return { started: false, done: false, stepsDone: 0, taskCount, step: 1, lastTouch: 0 };
    const stepsDone = f.done ? taskCount : (f.steps ?? 0);
    return { started: true, done: !!f.done, stepsDone, taskCount, step: Math.min(stepsDone + 1, taskCount), lastTouch: f.touch ?? 1 };
  };

const blip = (n: number) =>
  ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"][n - 1];
const tiny = (n: number) =>
  ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops", "tiny-l4-events", "tiny-l5-conditionals"][n - 1];
const agentL = (n: number) => getModules().find((m) => m.id === "build-an-ai-agent")!.lessonIds[n - 1];

// ── track overlays (data) ──────────────────────────────────────────────────

test("every paid catalog module sits in exactly one track, and every open track module is in the catalog", () => {
  const paid = getModules().filter((m) => m.audience === "paid").map((m) => m.id);
  for (const id of paid) {
    assert.equal(TRACKS.filter((t) => t.modules.some((m) => m.moduleId === id)).length, 1, id);
  }
  for (const t of TRACKS) {
    for (const m of t.modules.filter((x) => x.status === "open")) {
      assert.ok(m.moduleId && paid.includes(m.moduleId), `${t.id} module ${m.n}`);
    }
  }
});

test("Ships lines: every Grades 3-8 module and Teach the Machine has one, plain text; Coding Fundamentals has none (no source)", () => {
  const ships = Object.fromEntries(TRACKS.flatMap((t) => t.modules.map((m) => [m.moduleId ?? `${t.id}#${m.n}`, m.ships ?? null])));
  assert.equal(ships["build-an-ai-agent"], "An agent that automates a real task and saves somebody real time each week.");
  assert.equal(ships["ai-inside-your-product"], "Their own app with a working AI feature, and a test that proves it behaves.");
  assert.equal(ships["ai-studio-g6-8#9"], "A produced explainer film, or a released EP with artwork, to a publishable standard.");
  assert.equal(ships["teach-the-machine"], "An AI that recognises their own drawings, and a list of what confuses it.");
  assert.equal(ships["coding-fundamentals"], null);
  for (const [k, s] of Object.entries(ships)) {
    if (!s) continue;
    assert.ok(!/—|\p{Extended_Pictographic}|\*\*|%/u.test(s), `${k}: no em-dash, emoji, markdown or percentage`);
  }
});

// ── minutes ────────────────────────────────────────────────────────────────

test("minutes come from the lesson JSON's estimatedMinutes, summed over published lessons only", () => {
  assert.equal(lessonMinutes("blip-l1-hatch"), 45);
  assert.equal(lessonMinutes("no-such-lesson"), null);
  assert.deepEqual(moduleMinutes("how-ai-works"), { total: 405, counted: 9, missing: [] });
  // teach-the-machine: doodle-l10-expo is teacher-preview, so 9 lessons count
  assert.deepEqual(moduleMinutes("teach-the-machine"), { total: 405, counted: 9, missing: [] });
  assert.deepEqual(moduleMinutes("build-an-ai-agent"), { total: 450, counted: 10, missing: [] });
  assert.deepEqual(moduleMinutes("unknown-module"), { total: 0, counted: 0, missing: [] });
  assert.equal(minutesLabel(405, { approx: true }), "~405 mins");
  assert.equal(minutesLabel(12), "12 mins");
  assert.equal(minutesLabel(1), "1 min");
  assert.equal(minutesLabel(null), null);
  assert.equal(minutesLabel(0), null);
});

// ── classes ────────────────────────────────────────────────────────────────

test("class numbers come from the overlay's classes range, 1 class = 1 manifest row", () => {
  assert.equal(trackModuleNumber("how-ai-works"), 7);
  assert.deepEqual(moduleClassRange("how-ai-works"), [66, 74]);
  assert.equal(lessonClassNumber("how-ai-works", 1), 66);
  assert.equal(lessonClassNumber("how-ai-works", 3), 68); // the sheet's "Class 68"
  assert.equal(lessonClassNumber("how-ai-works", 9), 74);
  // row 10 (the placeholder capstone slot) is past the 66-74 range
  assert.equal(lessonClassNumber("how-ai-works", 10), null);
  assert.equal(lessonClassNumber("build-an-ai-agent", 10), 75);
  assert.equal(lessonClassNumber("ai-inside-your-product", 1), 76);
  assert.equal(lessonClassNumber("teach-the-machine", 1), 61);
  assert.equal(lessonClassNumber("teach-the-machine", 10), 70);
  // coding-fundamentals: no source gives its classes
  assert.equal(moduleClassRange("coding-fundamentals"), null);
  assert.equal(lessonClassNumber("coding-fundamentals", 1), null);
  assert.equal(lessonClassNumber("how-ai-works", 0), null);
  assert.equal(classLabel(68), "Class 68");
  assert.equal(classLabel(null), null);
  assert.equal(classRangeLabel([66, 74]), "Classes 66-74");
  assert.equal(classRangeLabel(null), null);
});

// ── stars ──────────────────────────────────────────────────────────────────

test("lessonStars: 0 until done; done = 5 x mastery earned / possible, a step with no record counts 3", () => {
  const t12 = { taskCount: 12 };
  assert.equal(lessonStars({ done: false, ...t12 }, { a: 3, b: 3 }), 0);
  assert.equal(lessonStars({ done: true, ...t12 }), 5);
  assert.equal(lessonStars({ done: true, ...t12 }, {}), 5);
  assert.equal(lessonStars({ done: true, ...t12 }, Object.fromEntries([...Array(12)].map((_, i) => [`s${i}`, 3]))), 5);
  // six 2-star steps of 12 (if a 2-star completion were ever allowed): 5 x 30/36 = 4.17
  assert.equal(lessonStars({ done: true, ...t12 }, Object.fromEntries([...Array(6)].map((_, i) => [`s${i}`, 2]))), 4);
  // every step 2 stars: 5 x 2/3 = 3.33
  assert.equal(lessonStars({ done: true, taskCount: 3 }, { a: 2, b: 2, c: 2 }), 3);
  // stale step ids beyond taskCount never push past 5; junk values are ignored or clamped
  assert.equal(lessonStars({ done: true, taskCount: 2 }, { a: 3, b: 3, c: 3, d: 9 }), 5);
  assert.equal(lessonStars({ done: true, taskCount: 2 }, { a: Number.NaN }), 5);
  // a done lesson with no known steps
  assert.equal(lessonStars({ done: true, taskCount: 0 }), 5);
});

test("bestStars keeps the best run, clamped to 0..3; readStarsByTask reads the store row", () => {
  assert.equal(bestStars(undefined, 2), 2);
  assert.equal(bestStars(3, 2), 3);
  assert.equal(bestStars(2, 3), 3);
  assert.equal(bestStars(2, 7), 3);
  assert.equal(bestStars(undefined, -1), 0);
  assert.deepEqual(readStarsByTask({ appLabProjects: { x: { starsByTask: { a: 3 } } } }, "x"), { a: 3 });
  assert.deepEqual(readStarsByTask({ appLabProjects: {} }, "x"), {});
  assert.deepEqual(readStarsByTask(undefined, "x"), {});
});

test("moduleStars: sum over published lessons, out of 5 per published lesson", () => {
  assert.deepEqual(moduleStars("coding-fundamentals", (id) => (id === tiny(1) ? 5 : id === tiny(2) ? 4 : 0)), { earned: 9, of: 45 });
  assert.deepEqual(moduleStars("teach-the-machine", () => 9), { earned: 45, of: 45 });
  assert.deepEqual(moduleStars("unknown", () => 5), { earned: 0, of: 0 });
});

// ── one module page (frame 02) ─────────────────────────────────────────────

test("moduleSheet, Grades 1-2 Coding Fundamentals: L1-L2 done, L3 in progress", () => {
  const scope = studentScope({ grade: 1, activeProjectId: tiny(3), unlocked: [tiny(1), tiny(2), tiny(3)] });
  const progress = progressOf({ [tiny(1)]: { done: true }, [tiny(2)]: { done: true }, [tiny(3)]: { steps: 4, touch: 5 } });
  const view = moduleView(MANIFESTS["coding-fundamentals"], { audience: "student", scope, progress });
  // tiny-l2-kitchen: 2 stars on 6 of its 12 steps
  const twoStar = Object.fromEntries(["a", "b", "c", "d", "e", "f"].map((k) => [k, 2]));
  const s = moduleSheet(view, { starsOf: (id) => (id === tiny(2) ? twoStar : {}) });
  assert.equal(s.number, 1);
  assert.equal(s.classes, null);
  assert.equal(s.classesLabel, null);
  assert.equal(s.lessonCount, 9);
  assert.equal(s.minutesLabel, "~405 mins");
  assert.equal(s.gradeLabel, "Grade 1-2");
  assert.equal(s.ships, null);
  // The hero's own story sentence and key art (track overlay), never a row's picture.
  assert.equal(s.story, "Night falls in the giant garden and Pib is lost. Command Tiny room by room and light the signal home.");
  assert.equal(s.art, "/tiny/slide-1.webp");
  for (const l of view.lessons) assert.equal(sameArt(l.thumbnail, s.art), false, `row ${l.n} repeats the hero art`);
  assert.deepEqual(s.rows.slice(0, 4).map((r) => [r.n, r.minutesLabel, r.classNumber, r.stars]), [
    [1, "45 mins", null, 5],
    [2, "45 mins", null, 4],
    [3, "45 mins", null, 0],
    [4, "45 mins", null, 0],
  ]);
  // row 10 is the placeholder capstone (no lesson file): no minutes, no stars
  assert.deepEqual([s.rows[9].n, s.rows[9].minutes, s.rows[9].stars], [10, null, 0]);
  assert.deepEqual(s.stars, { earned: 9, of: 45 });
  assert.equal(s.remaining, 7);
  assert.deepEqual(s.skills, skillChecklist(view));
  assert.ok(s.skills.length > 0);
  for (const k of s.skills) assert.equal(k.done, k.lesson <= 2, `${k.text}: ticked only when its lesson is done`);
  assert.equal(s.quiz, DEMO_QUIZ_ROW);
  assert.equal(s.quiz.demo, true);
  assert.deepEqual(s.next, {
    n: 8,
    title: "Teach the Machine",
    moduleId: "teach-the-machine",
    inCatalog: true,
    lessons: 9,
    gradeBand: "1-2",
    classes: [61, 70],
    ships: "An AI that recognises their own drawings, and a list of what confuses it.",
    art: null,
  });
});

test("moduleSheet, How AI Works: Module 7, Classes 66-74, the next module is the Directing AI placeholder", () => {
  const view = moduleView(MANIFESTS["how-ai-works"], { audience: "teacher" });
  const s = moduleSheet(view);
  assert.equal(s.number, 7);
  assert.equal(s.classesLabel, "Classes 66-74");
  assert.deepEqual(s.rows.map((r) => r.classLabel), [...[66, 67, 68, 69, 70, 71, 72, 73, 74].map((c) => `Class ${c}`), null]);
  // teacher: never stars
  assert.deepEqual(s.stars, { earned: 0, of: 45 });
  assert.equal(s.next?.title, "Directing AI");
  assert.equal(s.next?.inCatalog, false);
  assert.equal(s.next?.moduleId, null);
  assert.equal(s.next?.lessons, 8); // classes 75-82
  assert.equal(nextTrackModule("sound-and-film-does-not-exist"), null);
  assert.equal(nextTrackModule("ai-inside-your-product")?.title, "Longer-Form Media");
});

// ── the whole track (frame 01) ─────────────────────────────────────────────

test("track, Grades 3-5 (the sheet's own scenario): current 07, UP NEXT 08 Preview, 09 and 10 locked", () => {
  const scope = studentScope({ grade: 4, activeProjectId: blip(3), unlocked: [blip(1), blip(2), blip(3)] });
  const progress = progressOf({ [blip(1)]: { done: true }, [blip(2)]: { done: true }, [blip(3)]: { steps: 3, touch: 9 } });
  const t = studentTrackView(scope.curriculumId, scope, progress, { finalOf });
  assert.equal(t.track?.id, "ai-studio");
  assert.deepEqual(
    t.modules.map((m) => [m.numberLabel, m.title, m.state, m.action, `${m.lessons.done}/${m.lessons.total}`, m.classesLabel, m.unlockLabel]),
    [
      ["07", "How AI Actually Works", "current", "continue", "2/9", "Classes 66-74", null],
      ["08", "Directing AI", "up-next", "preview", "0/8", "Classes 75-82", null],
      ["09", "Image and Design", "locked", null, "0/9", "Classes 83-91", "Unlocks after Module 8"],
      ["10", "Sound and Film", "locked", null, "0/9", "Classes 92-100", "Unlocks after Module 9"],
    ],
  );
  assert.equal(t.current?.moduleId, "how-ai-works");
  assert.equal(t.current?.currentLessonId, blip(3));
  assert.equal(t.current?.href, "/modules/how-ai-works");
  assert.equal(t.upNext?.key, "placeholder-8");
  assert.equal(t.upNext?.href, null);
  assert.ok(t.modules.every((m) => m.ships), "every Grades 3-5 card has a Ships line");
  assert.deepEqual(t.classes, { done: 2, total: 35 }); // "2 of 35 classes"
  assert.equal(t.unit, "classes");
  assert.deepEqual(t.classRange, [66, 100]); // "4 modules · classes 66-100"
  assert.deepEqual(t.products, { shipped: 0, total: 4 }); // "0 of 4 products shipped"
  assert.equal(t.inProgress, 1); // "In progress · 1"
});

test("track, Grades 6-8: Build an AI Agent finished with its capstone done is Shipped, 1 of 3 products", () => {
  const lessons = getModules().find((m) => m.id === "build-an-ai-agent")!.lessonIds;
  const done = Object.fromEntries(lessons.map((id, k) => [id, { done: true, touch: k + 1 }]));
  const scope = studentScope({ grade: 7, activeProjectId: "m8-l1-where-ai-helps", unlocked: [...lessons, "m8-l1-where-ai-helps"] });
  const t = studentTrackView(scope.curriculumId, scope, progressOf(done), { finalOf });
  assert.deepEqual(
    t.modules.map((m) => [m.numberLabel, m.state, m.action, `${m.lessons.done}/${m.lessons.total}`, m.shipped]),
    [
      ["07", "shipped", "open", "10/10", true],
      ["08", "current", "start", "0/10", false],
      ["09", "up-next", "preview", "0/10", false],
    ],
  );
  assert.equal(t.modules[0].final?.status, "ready");
  assert.deepEqual(t.products, { shipped: 1, total: 3 });
  assert.deepEqual(t.classes, { done: 10, total: 30 });
  assert.deepEqual(t.classRange, [66, 95]);
  assert.equal(t.inProgress, 0);
  // Without a capstone lookup nothing ships: the finished module reads "done".
  const bare = studentTrackView(scope.curriculumId, scope, progressOf(done));
  assert.equal(bare.modules[0].state, "done");
  assert.deepEqual(bare.products, { shipped: 0, total: 3 });
  // The agent's capstone not done yet: not shipped, even with L1-L9 done.
  const nine = Object.fromEntries(lessons.slice(0, 9).map((id) => [id, { done: true }]));
  const t9 = studentTrackView(scope.curriculumId, scope, progressOf(nine), { finalOf });
  assert.equal(t9.modules[0].shipped, false);
  // nothing started: pickCurrent's first open, not-done lesson is the agent's L10
  assert.equal(t9.modules[0].state, "current");
  assert.equal(t9.modules[0].currentLessonId, agentL(10));
  assert.equal(t9.modules[0].action, "start");
});

test("track, Grades 1-2: Teach the Machine is up next with nothing open (Preview); the counters say lessons", () => {
  const scope = studentScope({ grade: 1, activeProjectId: tiny(2), unlocked: [tiny(1), tiny(2)] });
  const t = studentTrackView(scope.curriculumId, scope, progressOf({ [tiny(1)]: { done: true } }), { finalOf });
  assert.equal(t.track?.id, "coding-fundamentals");
  assert.deepEqual(
    t.modules.map((m) => [m.numberLabel, m.moduleId, m.state, m.action, m.unlockAfter]),
    [
      ["01", "coding-fundamentals", "current", "start", null],
      ["08", "teach-the-machine", "up-next", "preview", 1],
    ],
  );
  assert.equal(t.unit, "lessons"); // coding-fundamentals has no class range
  assert.equal(t.classRange, null);
  assert.deepEqual(t.classes, { done: 1, total: 19 }); // 9 lessons + classes 61-70
  assert.deepEqual(t.products, { shipped: 0, total: 2 });
});

test("track: the caller's current module wins (band and grid agree); null means nothing is current", () => {
  const scope = studentScope({ grade: 1, activeProjectId: tiny(1), unlocked: [tiny(1), "doodle-l1-two-jobs"] });
  // tiny L1 touched last, but the band leads with Teach the Machine (P-29)
  const progress = progressOf({ [tiny(1)]: { steps: 2, touch: 9 } });
  const led = studentTrackView(scope.curriculumId, scope, progress, { currentModuleId: "teach-the-machine" });
  assert.deepEqual(led.modules.map((m) => m.state), ["available", "current"]);
  assert.equal(led.modules[0].action, "continue");
  assert.equal(led.upNext, null); // nothing after the current module
  const auto = studentTrackView(scope.curriculumId, scope, progress);
  assert.deepEqual(auto.modules.map((m) => m.state), ["current", "up-next"]);
  assert.equal(auto.modules[1].action, "start"); // something is open in it
  const none = studentTrackView(scope.curriculumId, scope, progress, { currentModuleId: null });
  assert.equal(none.current, null);
  assert.deepEqual(none.modules.map((m) => m.state), ["up-next", "available"]);
  // an id that is not a catalog module of this track falls back to pickCurrent
  const other = studentTrackView(scope.curriculumId, scope, progress, { currentModuleId: "how-ai-works" });
  assert.equal(other.current?.moduleId, "coding-fundamentals");
});

test("track: no curriculum gives an empty view", () => {
  const scope = studentScope({ grade: null, activeProjectId: null, unlocked: [] });
  const t = studentTrackView(scope.curriculumId, scope, progressOf());
  assert.deepEqual([t.track, t.modules, t.current, t.upNext, t.products], [null, [], null, null, { shipped: 0, total: 0 }]);
});

test("sameArt: one picture whatever the extension or -tile suffix; the hero drops art a row already shows", () => {
  assert.equal(sameArt("/tiny/l1/hook-follow-light.webp", "/tiny/l1/hook-follow-light-tile.webp"), true);
  assert.equal(sameArt("/tiny/l1/hook-follow-light.jpg", "/tiny/l1/hook-follow-light.webp"), true);
  assert.equal(sameArt("/tiny/slide-1.webp", "/tiny/l1/hook-follow-light.webp"), false);
  assert.equal(sameArt(null, "/a.webp"), false);
  // Every track overlay's hero art, on every catalog module: never a row thumbnail.
  for (const t of TRACKS)
    for (const m of t.modules) {
      if (!m.moduleId || !MANIFESTS[m.moduleId]) continue;
      const view = moduleView(MANIFESTS[m.moduleId], { audience: "teacher" });
      const s = moduleSheet(view);
      for (const l of view.lessons) assert.equal(sameArt(l.thumbnail, s.art), false, `${m.moduleId} row ${l.n}`);
    }
});

test("track overlay story: optional, story words only (no counts, no emoji, no em-dash)", () => {
  const base = { id: "t", title: "T", curriculumId: "c", gradeBand: "1-2" };
  const mod = (story: string) => ({ ...base, modules: [{ n: 1, title: "M", status: "open", story }] });
  assert.equal(TrackSchema.safeParse(mod("Night falls in the giant garden and Pib is lost.")).success, true);
  assert.equal(TrackSchema.safeParse(mod("A 10-lesson coding adventure.")).success, false);
  assert.equal(TrackSchema.safeParse(mod("Join Tiny 🌙")).success, false);
  assert.equal(TrackSchema.safeParse(mod("Tiny — lost")).success, false);
});
