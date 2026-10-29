/**
 * lib/studentHome.ts (SPEC §3.1 band CTA and card states, WP3), on today's data.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/studentHome.test.ts
 *
 * Builds real ModuleViews with lib/modules.ts moduleView over the static
 * manifests, so a change to the row states is caught here too.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import agent from "../data/modules/build-an-ai-agent.json";
import aiInside from "../data/modules/ai-inside-your-product.json";
import codingFundamentals from "../data/modules/coding-fundamentals.json";
import howAiWorks from "../data/modules/how-ai-works.json";
import teachTheMachine from "../data/modules/teach-the-machine.json";
import { parseManifest, type ModuleManifest } from "../data/modules/schema.ts";
import { moduleView, studentScope, type LessonProgress, type ModuleView } from "./modules.ts";
import {
  bandNextLine,
  cardState,
  countWord,
  curlyQuotes,
  homeCta,
  homeSubline,
  homeTotals,
  lessonRef,
  plural,
  shipsLine,
  trackButton,
  trackPill,
} from "./studentHome.ts";
import { studentTrackView, lessonClassNumber } from "./moduleSheet.ts";
import { getLesson } from "./catalog.ts";

const MANIFESTS: Record<string, ModuleManifest> = Object.fromEntries(
  [agent, aiInside, codingFundamentals, howAiWorks, teachTheMachine].map((j) => {
    const m = parseManifest(j);
    return [m.id, m];
  }),
);

type Fixture = Record<string, { done?: boolean; steps?: number; touch?: number }>;

/** What StudentHomePage computes: one student view per scoped module. */
function homeViews(i: { grade: number | null; active: string | null; unlocked: string[]; p?: Fixture }): ModuleView[] {
  const scope = studentScope({ grade: i.grade, activeProjectId: i.active, unlocked: i.unlocked });
  const of = (id: string): LessonProgress => {
    const f = i.p?.[id];
    const taskCount = getLesson(id)?.taskCount ?? 0;
    if (!f) return { started: false, done: false, stepsDone: 0, taskCount, step: 1, lastTouch: 0 };
    const stepsDone = f.done ? taskCount : (f.steps ?? 0);
    return { started: true, done: !!f.done, stepsDone, taskCount, step: Math.min(stepsDone + 1, taskCount), lastTouch: f.touch ?? 1 };
  };
  return scope.modules.map((id) => moduleView(MANIFESTS[id], { audience: "student", scope, progress: of }));
}

const blip = (n: number) =>
  ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"][n - 1];

test("G1, L1-L3 open, nothing started: one module, Start Lesson 1, card state current", () => {
  const views = homeViews({ grade: 1, active: "tiny-l1-signal", unlocked: ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops"] });
  assert.deepEqual(views.map((v) => v.moduleId), ["coding-fundamentals"]);
  const cta = homeCta(views)!;
  assert.equal(cta.kind, "start");
  assert.equal(cta.lesson?.n, 1);
  assert.equal(cta.lesson?.href, "/projects/tiny-l1-signal");
  assert.equal(cardState(views[0], cta), "current");
  assert.deepEqual(homeTotals(views), { done: 0, total: 9 });
});

test("G4, How AI Works L1-L5 open, L1-L3 done, L4 in progress: Continue Lesson 4 at its step", () => {
  const views = homeViews({
    grade: 4,
    active: blip(4),
    unlocked: [1, 2, 3, 4, 5].map(blip),
    p: { [blip(1)]: { done: true, touch: 10 }, [blip(2)]: { done: true, touch: 20 }, [blip(3)]: { done: true, touch: 30 }, [blip(4)]: { steps: 3, touch: 40 } },
  });
  assert.deepEqual(views.map((v) => v.moduleId), ["how-ai-works"]);
  const cta = homeCta(views)!;
  assert.equal(cta.kind, "continue");
  assert.equal(cta.lesson?.n, 4);
  assert.equal(cta.lesson?.step, 4);
  assert.deepEqual(homeTotals(views), { done: 3, total: 9 });
});

test("Continue beats Start across modules, and picks the most recently touched in-progress lesson", () => {
  const views = homeViews({
    grade: 7,
    active: "agent-l1-full-command",
    unlocked: ["agent-l1-full-command", "agent-l2-structure", "m8-l1-where-ai-helps"],
    p: { "agent-l1-full-command": { steps: 2, touch: 5 }, "m8-l1-where-ai-helps": { steps: 1, touch: 9 } },
  });
  assert.deepEqual(views.map((v) => v.moduleId), ["build-an-ai-agent", "ai-inside-your-product"]);
  const cta = homeCta(views)!;
  assert.equal(cta.kind, "continue");
  assert.equal(cta.moduleId, "ai-inside-your-product", "newest touch wins, not scope order");
  assert.equal(cardState(views[1], cta), "current");
  assert.equal(cardState(views[0], cta), "inprogress", "the other started module is not 'You are here'");
});

test("Start goes to the first module in scope order with an unstarted open lesson", () => {
  const views = homeViews({
    grade: 7,
    active: "agent-l1-full-command",
    unlocked: ["agent-l1-full-command", "m8-l1-where-ai-helps"],
    p: { "agent-l1-full-command": { done: true, touch: 5 } },
  });
  const cta = homeCta(views)!;
  assert.equal(cta.kind, "start");
  assert.equal(cta.moduleId, "ai-inside-your-product");
  assert.equal(cardState(views[0], cta), "waiting", "agent: its one open lesson is done, more are locked");
});

test("every open lesson done: neutral Replay of the newest done lesson, no card is 'current'", () => {
  const views = homeViews({
    grade: 1,
    active: "tiny-l2-kitchen",
    unlocked: ["tiny-l1-signal", "tiny-l2-kitchen"],
    p: { "tiny-l1-signal": { done: true, touch: 50 }, "tiny-l2-kitchen": { done: true, touch: 20 } },
  });
  const cta = homeCta(views)!;
  assert.equal(cta.kind, "replay");
  assert.equal(cta.lesson?.n, 1, "the newest touch, not the highest number");
  assert.equal(cardState(views[0], cta), "waiting");
});

test("finished = every published lesson done; said as 'finished' even when featured", () => {
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => getLesson(howAiWorks.lessons[n - 1].projectId as string)!.id);
  const views = homeViews({ grade: 4, active: ids[0], unlocked: ids, p: Object.fromEntries(ids.map((id, k) => [id, { done: true, touch: k + 1 }])) });
  const cta = homeCta(views)!;
  assert.equal(cta.kind, "replay");
  assert.equal(cardState(views[0], cta), "finished");
  assert.deepEqual(homeTotals(views), { done: 9, total: 9 });
});

test("nothing open: no modules, no CTA (the page shows the empty panel)", () => {
  const views = homeViews({ grade: 4, active: null, unlocked: [] });
  assert.deepEqual(views, []);
  assert.equal(homeCta(views), null);
});

// ── P-29 (QA3-05): home leads with the lesson the teacher opened newest ──

const L5_MID = { [blip(1)]: { done: true, touch: 10 }, [blip(2)]: { done: true, touch: 20 }, [blip(3)]: { done: true, touch: 30 }, [blip(4)]: { done: true, touch: 40 }, [blip(5)]: { steps: 3, touch: 50 } };
const UPTO = (n: number) => [...[1, 2, 3, 4, 5].map(blip), "blip-l6-unfair", "blip-l7-ghosts"].slice(0, n);
/** The page's call: views from the session, plus the room's opening order. */
function homeFor(i: { active: string | null; unlocked: string[]; p?: Fixture }) {
  const views = homeViews({ grade: 4, active: i.active, unlocked: i.unlocked, p: i.p });
  return { views, cta: homeCta(views, { active: i.active, unlocked: i.unlocked }) };
}

test("P-29: teacher opens L6 while L5 is unfinished: New Lesson 6 leads, Finish Lesson 5 stays as the secondary", () => {
  const { views, cta } = homeFor({ active: "blip-l6-unfair", unlocked: UPTO(6), p: L5_MID });
  assert.ok(cta && cta.kind === "new");
  assert.equal(cta.lesson.n, 6);
  assert.equal(cta.lesson.state, "next", "not started yet: the button says Start");
  assert.equal(cta.lesson.href, "/projects/blip-l6-unfair");
  assert.equal(cta.also.kind, "continue");
  assert.equal(cta.also.lesson.n, 5);
  assert.equal(cta.also.lesson.href, "/projects/blip-l5-break-it");
  assert.equal(cardState(views[0], cta), "current");
});

test("P-29: the same room before L6 opens (L5 is newest and in progress): plain Continue Lesson 5", () => {
  const { cta } = homeFor({ active: blip(5), unlocked: UPTO(5), p: L5_MID });
  assert.equal(cta?.kind, "continue");
  assert.equal(cta?.lesson?.n, 5);
});

test("P-29: L6 unlocked ahead while the class stays on L5 (active, unfinished): the class's lesson keeps the lead", () => {
  const { cta } = homeFor({ active: blip(5), unlocked: UPTO(6), p: L5_MID });
  // The active lesson ranks above any other opening, and it IS the Continue
  // lesson, so nothing new leads.
  assert.equal(cta?.kind, "continue");
  assert.equal(cta?.lesson?.n, 5);
});

test("P-29: the newer lesson is already started but touched earlier: it still leads, as Continue", () => {
  const { cta } = homeFor({ active: "blip-l6-unfair", unlocked: UPTO(6), p: { ...L5_MID, "blip-l6-unfair": { steps: 1, touch: 45 } } });
  assert.ok(cta && cta.kind === "new");
  assert.equal(cta.lesson.n, 6);
  assert.equal(cta.lesson.state, "inprogress");
  assert.equal(cta.also.lesson.n, 5);
});

test("P-29: teacher sends the class back to an older unfinished lesson: the child's newer Continue stays", () => {
  const { cta } = homeFor({
    active: blip(3),
    unlocked: UPTO(5),
    p: { [blip(1)]: { done: true, touch: 10 }, [blip(2)]: { done: true, touch: 20 }, [blip(5)]: { steps: 2, touch: 50 } },
  });
  assert.equal(cta?.kind, "continue");
  assert.equal(cta?.lesson?.n, 5);
});

test("P-29: every opened lesson finished (L1-L6): neutral Replay, no lead", () => {
  const p = Object.fromEntries(UPTO(6).map((id, k) => [id, { done: true, touch: k + 1 }]));
  const { cta } = homeFor({ active: "blip-l6-unfair", unlocked: UPTO(6), p });
  assert.equal(cta?.kind, "replay");
});

test("P-29: nothing unlocked: no modules, no CTA", () => {
  const { views, cta } = homeFor({ active: null, unlocked: [] });
  assert.deepEqual(views, []);
  assert.equal(cta, null);
});

test("P-29: Start case: L1 never begun, teacher has since moved the class to L3: New Lesson 3, Start Lesson 1 secondary", () => {
  const views = homeViews({ grade: 1, active: "tiny-l3-loops", unlocked: ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops"] });
  const cta = homeCta(views, { active: "tiny-l3-loops", unlocked: ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops"] });
  assert.ok(cta && cta.kind === "new");
  assert.equal(cta.lesson.n, 3);
  assert.equal(cta.also.kind, "start");
  assert.equal(cta.also.lesson.n, 1);
});

test("P-29: a demo child is unaffected (demo room: robo-junior, nothing unlocked); and no `opened` = today's rule", () => {
  // /home renders for paid children only, but the pure rule must also be inert
  // on a demo session's shape: a demo room's unlocked[] is empty (seed.ts).
  const demo = homeViews({ grade: 1, active: "robo-junior", unlocked: [] });
  assert.equal(homeCta(demo, { active: "robo-junior", unlocked: [] }), null);
  // And the paid L6 room without the opening order behaves exactly as before P-29.
  const views = homeViews({ grade: 4, active: "blip-l6-unfair", unlocked: UPTO(6), p: L5_MID });
  const cta = homeCta(views);
  assert.equal(cta?.kind, "continue");
  assert.equal(cta?.lesson?.n, 5);
});

test("plural", () => {
  assert.equal(plural(1, "module"), "1 module");
  assert.equal(plural(2, "module"), "2 modules");
  assert.equal(plural(0, "lesson"), "0 lessons");
});

// ── Sheet frame 01 copy (Suneet 2026-10-29: "match the design exactly") ──

test("sub-line says the track the way the sheet does: 'Four modules, 35 classes, four things you ship.'", () => {
  assert.equal(homeSubline({ modules: 4, classes: 35, products: 4 }), "Four modules, 35 classes, four things you ship.");
  assert.equal(homeSubline({ modules: 1, classes: 9, products: 1 }), "One module, 9 classes, one thing you ship.");
  assert.equal(homeSubline({ modules: 2, classes: 19, products: 0 }), "Two modules, 19 classes.");
  assert.equal(homeSubline({ modules: 0, classes: 0, products: 0 }), null);
  assert.equal(countWord(13), "13");
  assert.equal(countWord(3, { capital: true }), "Three");
});

test("Ships line: verbatim words, set like the sheet's band (lower lead, full stop) and card (capital, no full stop)", () => {
  const overlay = 'An AI trained on their own drawings, plus a "where it gets confused" report.';
  assert.equal(shipsLine(overlay, "band"), "an AI trained on their own drawings, plus a \u201Cwhere it gets confused\u201D report.");
  assert.equal(shipsLine(overlay, "card"), "An AI trained on their own drawings, plus a \u201Cwhere it gets confused\u201D report");
  // An acronym lead word keeps its capitals.
  assert.equal(shipsLine("AI that sorts mail", "band"), "AI that sorts mail.");
  assert.equal(curlyQuotes('a "b" c "d"'), "a \u201Cb\u201D c \u201Cd\u201D");
});

test("lesson reference: 'Class 70' inside a class range, 'Lesson 3' without one", () => {
  assert.equal(lessonRef(5, lessonClassNumber("how-ai-works", 5)), "Class 70");
  assert.equal(lessonRef(3, lessonClassNumber("coding-fundamentals", 3)), "Lesson 3");
});

test("band 'Next:' line: the following lesson, else the next track module", () => {
  const lessons = [
    { n: 5, title: "Break and Repair", concept: "Bad Data In, Bad Answers Out" },
    { n: 6, title: "Who Is Missing?", concept: "Dataset Bias" },
  ];
  assert.equal(bandNextLine(lessons, 5, null), "Next: Who Is Missing? \u2014 Dataset Bias");
  assert.equal(bandNextLine(lessons, 6, { n: 8, title: "Directing AI" }), "Next: Module 8 \u00B7 Directing AI");
  assert.equal(bandNextLine(lessons, null, { n: null, title: "Later" }), "Next: Later");
  assert.equal(bandNextLine(lessons, 6, null), null);
});

test("G4 mid How AI Works (Anika): the sheet's grid, YOU ARE HERE + Continue, UP NEXT + Preview, two LOCKED", () => {
  const unlocked = [blip(1), blip(2), blip(3), blip(4), blip(5)];
  const scope = studentScope({ grade: 4, activeProjectId: blip(5), unlocked });
  const p: Fixture = { [blip(1)]: { done: true }, [blip(2)]: { done: true }, [blip(3)]: { done: true }, [blip(4)]: { done: true }, [blip(5)]: { steps: 4, touch: 9 } };
  const of = (id: string): LessonProgress => {
    const f = p[id];
    const taskCount = getLesson(id)?.taskCount ?? 0;
    if (!f) return { started: false, done: false, stepsDone: 0, taskCount, step: 1, lastTouch: 0 };
    const stepsDone = f.done ? taskCount : (f.steps ?? 0);
    return { started: true, done: !!f.done, stepsDone, taskCount, step: stepsDone + 1, lastTouch: f.touch ?? 1 };
  };
  const t = studentTrackView(scope.curriculumId, scope, of, { currentModuleId: "how-ai-works" });
  const rows = t.modules.map((c) => [c.numberLabel, trackPill(c).label, trackButton(c)?.label ?? c.unlockLabel]);
  assert.deepEqual(rows, [
    ["07", "You are here", "Continue"],
    ["08", "Up next", "Preview"],
    ["09", "Locked", "Unlocks after Module 8"],
    ["10", "Locked", "Unlocks after Module 9"],
  ]);
  assert.equal(trackButton(t.modules[0])?.tone, "primary");
  assert.equal(trackButton(t.modules[1])?.tone, "amber");
  assert.deepEqual(t.classes, { done: 4, total: 35 });
  assert.deepEqual(t.products, { shipped: 0, total: 4 });
  assert.equal(homeSubline({ modules: t.modules.length, classes: t.classes.total, products: t.products.total }), "Four modules, 35 classes, four things you ship.");
});

test("card pill and button for the other states (sheet STATES table)", () => {
  assert.deepEqual(trackPill({ state: "shipped", started: true }), { label: "Shipped", tone: "done", mark: "tick" });
  assert.deepEqual(trackButton({ state: "shipped", action: "open" }), { label: "Open", tone: "neutral" });
  assert.deepEqual(trackPill({ state: "available", started: false }), { label: "Not started", tone: "todo", mark: "ring" });
  assert.deepEqual(trackButton({ state: "available", action: "start" }), { label: "Start", tone: "purple" });
  assert.equal(trackButton({ state: "locked", action: null }), null);
});
