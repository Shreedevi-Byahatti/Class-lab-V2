// The teacher's My Hatch view (docs/teacher-preview/PLAN.md phase 2), on a ledger
// built by Hatch's OWN reducers (lib/hatch), the same path the lesson writes,
// then a JSON round trip (what a save + realtime update does). Rendered to text
// with React's server renderer: no browser, no store, no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getPack } from "../../lib/trainer/packs";
import { rasterize, vary } from "../../lib/trainer/raster";
import { packPixels } from "../../lib/trainer/pack64";
import { emptyHatchLedger, type HatchLedger } from "../../lib/hatch/types";
import { resolveHatchWorld } from "../../lib/hatch/fold";
import { addHatchCard, addHatchNote, editHatchCard, teachHatch, reserveHatchTestSet, recordHatchRun, recordHatchLab } from "../../lib/hatch/ledger";
import { runOnTestSet, judgeItem } from "../../lib/hatch/model";
import { HatchPeek } from "./HatchPeek.tsx";

const L1 = "blip-l1-hatch";
const CLASSES = ["rocket", "robot", "donut"];
const drop = getPack("blip-l6-drop")!.cards;
const draw = (classId: string, seed: number) =>
  packPixels(rasterize(vary(drop.filter((c) => c.classId === classId)[0].doodle, seed, { rot: 0.25, jitter: 0.02, shift: 0.06 })));

let clock = 1_760_000_000_000;
const tick = () => (clock += 1000);
type Rows = Record<string, HatchLedger>;
function apply<T extends object>(rows: Rows, fn: (l: HatchLedger, w: ReturnType<typeof resolveHatchWorld>) => ({ ok: true; ledger: HatchLedger } & T) | { ok: false; reason: string }): T {
  const r = fn(rows[L1] ?? emptyHatchLedger(L1), resolveHatchWorld(rows, CLASSES));
  if (!r.ok) assert.fail(`refused: ${r.reason}`);
  rows[L1] = r.ledger;
  return r;
}
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ");

function childLedger(): HatchLedger {
  const rows: Rows = {};
  for (let i = 0; i < 3; i++) apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "rocket", b64: draw("rocket", 10 + i) }, tick()));
  for (let i = 0; i < 2; i++) apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 20 + i) }, tick()));
  // one drawing named, then removed: the teacher must not see it
  const gone = apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 30) }, tick()));
  apply(rows, (l, w) => editHatchCard(l, w, { cardId: gone.id, kind: "remove" }, tick()));
  const taught = apply(rows, (l, w) => teachHatch(l, w, CLASSES, tick()));
  const tests = [
    apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: "rocket", b64: draw("rocket", 40) }, tick())).id,
    apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: "robot", b64: draw("robot", 41) }, tick())).id,
  ];
  const set = apply(rows, (l, w) => reserveHatchTestSet(l, w, { name: "My check", cardIds: tests }, tick()));
  const items = runOnTestSet(resolveHatchWorld(rows, CLASSES), taught.modelId, set.id)
    .map((it) => judgeItem(it, it.predicted === it.expected ? "matches" : "different"));
  apply(rows, (l) => recordHatchRun(l, resolveHatchWorld(rows, CLASSES), { taskId: "one-result", modelId: taught.modelId, testSetId: set.id, items, predictedMatches: 2 }, tick()));
  // what a save + realtime update does to it
  return JSON.parse(JSON.stringify(rows[L1]));
}

test("shows the child's teaching drawings by name, without removed ones", () => {
  const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: childLedger() }, taskId: "one-result" })));
  assert.match(t, /My Hatch now · 5 teaching drawings/, t);
  assert.match(t, /Rocket · 3/);
  assert.match(t, /Robot · 2/);
  assert.doesNotMatch(t, /Donut · /, "a removed drawing is gone");
});

test("shows the run on this step: score, test set, the child's guess and their checks", () => {
  const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: childLedger() }, taskId: "one-result" })));
  assert.match(t, /Run on this step · Hatch version 1/);
  assert.match(t, /\d of 2 right/);
  assert.match(t, /test set “My check”/);
  assert.match(t, /they guessed 2 before running/);
  assert.match(t, /they said: (matches|different)/);
});

test("another step shows no run or board work that belongs to a different step (G1-5 gap 4)", () => {
  const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: childLedger() }, taskId: "begin-my-hatch" })));
  assert.doesNotMatch(t, /Run on this step|Latest run|Board work/);
  assert.match(t, /My Hatch now · 5 teaching drawings/, "the collection, as it is now, still shows");
});

test("never blank: no ledger, or an empty one, says so in words", () => {
  for (const extra of [null, {}, { hatch: emptyHatchLedger(L1) }]) {
    const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: extra, taskId: null })));
    assert.match(t, /No drawings or runs yet/);
  }
});

// ── Folded across lessons, as the child sees it (G1-5 gaps 5, 6, 8, 10, 13) ──

const L2 = "blip-l2-feed-it";
const L3 = "blip-l3-train-test";
function applyTo<T extends object>(rows: Rows, lesson: string, fn: (l: HatchLedger, w: ReturnType<typeof resolveHatchWorld>) => ({ ok: true; ledger: HatchLedger } & T) | { ok: false; reason: string }): T {
  const r = fn(rows[lesson] ?? emptyHatchLedger(lesson), resolveHatchWorld(rows, CLASSES));
  if (!r.ok) assert.fail(`refused: ${r.reason}`);
  rows[lesson] = r.ledger;
  return r;
}
const round = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function threeLessons() {
  const rows: Rows = {};
  // L1: three drawings, taught twice (versions 1 and 2)
  for (let i = 0; i < 3; i++) applyTo(rows, L1, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: i < 2 ? "rocket" : "robot", b64: draw(i < 2 ? "rocket" : "robot", 60 + i) }, tick()));
  applyTo(rows, L1, (l, w) => teachHatch(l, w, CLASSES, tick()));
  // L2: a crew card kept with a reason, one of their own, taught again (version 2)
  const crew = applyTo(rows, L2, (l, w) => addHatchCard(l, w, { source: "prepared", intent: "teach", label: "donut", b64: draw("donut", 70), pack: { id: "hatch-l2-crew", cardId: "c1" } }, tick()));
  applyTo(rows, L2, (l, w) => editHatchCard(l, w, { cardId: crew.id, kind: "include", reason: "It shows a missing kind" }, tick()));
  applyTo(rows, L2, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 71) }, tick()));
  applyTo(rows, L2, (l, w) => teachHatch(l, w, CLASSES, tick()));
  // L3: one more drawing, taught (version 3), tested; a board guess names one of their cards
  applyTo(rows, L3, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 72) }, tick()));
  const v3 = applyTo(rows, L3, (l, w) => teachHatch(l, w, CLASSES, tick()));
  const tests = ["rocket", "robot", "donut"].map((k, i) =>
    applyTo(rows, L3, (l, w) => addHatchCard(l, w, { source: "learner", intent: "test", label: k, b64: draw(k, 80 + i) }, tick())).id);
  const set = applyTo(rows, L3, (l, w) => reserveHatchTestSet(l, w, { name: "Fresh check", cardIds: tests }, tick()));
  const items = runOnTestSet(resolveHatchWorld(rows, CLASSES), v3.modelId, set.id);
  const run = applyTo(rows, L3, (l, w) => recordHatchRun(l, w, { taskId: "first-test", modelId: v3.modelId, testSetId: set.id, items }, tick()));
  applyTo(rows, L3, (l) => recordHatchLab(l, { taskId: "lab-guess", kind: "lab-predict", data: { predicted: tests[1] } }, tick()));
  return { rows: round(rows), run: run.id, model: v3.modelId, set: set.id, tests };
}

test("drawings and version numbers count across lessons, as the child sees them", () => {
  const { rows } = threeLessons();
  const html = renderToStaticMarkup(createElement(HatchPeek, {
    extra: { hatch: rows[L3] }, lessonId: L3, taskId: "first-test",
    carry: { [L1]: { hatch: rows[L1] }, [L2]: { hatch: rows[L2] } },
  }));
  const t = text(html);
  assert.match(t, /Run on this step · Hatch version 3/, "the third model this child taught, not 'version 1'");
  assert.match(t, /My Hatch now · 6 teaching drawings/, "3 from L1 + 2 from L2 + 1 from L3");
  assert.match(t, /Includes 5 drawings from their other lessons/);
  assert.match(t, /crew card/, "the crew card is marked");
  assert.match(t, /Kept Donut: “It shows a missing kind”/, "the kept reason shows");
  // the same lesson WITHOUT the carry is what the panel used to say
  const lone = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: rows[L3] }, lessonId: L3, taskId: "first-test" })));
  assert.match(lone, /Hatch version 1/, "alone, the row can only count its own model");
});

test("a board guess that names one of their cards reads as the drawing, never its id", () => {
  const { rows } = threeLessons();
  const t = text(renderToStaticMarkup(createElement(HatchPeek, {
    extra: { hatch: rows[L3] }, lessonId: L3, taskId: "lab-guess",
    carry: { [L1]: { hatch: rows[L1] }, [L2]: { hatch: rows[L2] } },
  })));
  assert.match(t, /Their guess: their robot drawing\./);
  assert.doesNotMatch(t, /blip-l3-train-test:c/);
});

test("L7-L9 records show what the child decided, in words (ghost tray, report fix, journal, Ghost Map, report)", () => {
  const { rows, run, model, set } = threeLessons();
  const L8 = "blip-l8-ghost-map";
  const w = () => resolveHatchWorld(rows, CLASSES);
  applyTo(rows, L8, (l) => recordHatchLab(l, { taskId: "tray", kind: "ghost-tray", data: { rows: [{ kind: "fins", read: "rocket", answer: "else", judgment: "different" }, { kind: "rocket", read: "rocket", answer: "rocket", judgment: "matches" }], reason: "It looks close to one of its examples" } }, tick()));
  applyTo(rows, L8, (l) => recordHatchLab(l, { taskId: "fix", kind: "report-fix", data: { pooled: "7 of 9", fixed: "2 of 3", version: 3, kept: "x" } }, tick()));
  applyTo(rows, L8, (l) => addHatchNote(l, w(), { taskId: "grid", kind: "grid-read", runId: run, modelId: model, choice: "c", data: { cell: "robot>donut", label: "Robots were answered Donut because of a close example" } }, tick()));
  applyTo(rows, L8, (l) => addHatchNote(l, w(), { taskId: "report", kind: "report", runId: run, modelId: model, testSetId: set, choice: "repair", choices: ["a", "b"], data: { labels: ["A wrong name can travel into answers", "Change one thing at a time, then check"], matched: 2, tested: 3 } }, tick()));
  const carry = Object.fromEntries(Object.entries(rows).filter(([id]) => id !== L8).map(([id, l]) => [id, { hatch: round(l) }]));
  const at = (taskId: string) => text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: round(rows[L8]) }, lessonId: L8, taskId, carry })));
  const tray = at("tray");
  assert.match(tray, /Checked six drawings on Lab Hatch/);
  assert.match(tray, /Fins drawing: they said it is Rocket · Hatch answered Something Else · their verdict: different/, "the child's read and Hatch's answer are said apart; 'else' reads as Something Else");
  assert.match(tray, /They marked 1 of 2 of Hatch's answers as not matching\./);
  assert.match(tray, /Why a close match can be wrong: “It looks close/);
  const fix = at("fix");
  assert.match(fix, /Pooled score 7 of 9 → this tray only 2 of 3\./);
  assert.doesNotMatch(fix, /Fixed a pooled report[^·]*version: 3|kept: x/, "no raw fields");
  const grid = at("grid");
  assert.match(grid, /They read the cell where Robot drawings were answered Donut\./);
  assert.match(grid, /Their explanation: “Robots were answered Donut/);
  assert.match(grid, /was ↓ \/ said →/, "the Ghost Map grid, rebuilt from the run");
  const report = at("report");
  assert.match(report, /Report \(version 3\)/);
  assert.match(report, /Decision: repair it, then check again\./);
  assert.match(report, /Watch out: “A wrong name can travel into answers”/);
  assert.match(report, /2 of 3 matched\./);
  assert.doesNotMatch(at("tray"), /Report \(version/, "a note shows only on its own step");
});

test("a solved prepared board (L2 'Sort the Queue') shows the child's answers and wrong tries", () => {
  // the exact shape a staging child's board saved, written by Hatch's own reducer
  const r = recordHatchLab(emptyHatchLedger("blip-l2-feed-it"), { taskId: "lab-queue", kind: "mixed-queue", data: { choices: { "queue2-donut": "donut", "queue2-robot": "robot", "queue2-rocket": "rocket", "queue2-unclear": "aside" }, wrongTries: 1 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  const ledger = JSON.parse(JSON.stringify(r.ledger));
  const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: ledger }, taskId: "lab-queue" })));
  assert.match(t, /Board work on this step · Sort the queue/);
  assert.match(t, /rocket → rocket/);
  assert.match(t, /unclear → set aside/);
  assert.match(t, /1 wrong try before getting it/);
  assert.doesNotMatch(t, /No drawings or runs/);
});

test("a set-aside drawing is NOT counted as teaching; it shows on its own line with the child's reason (Buddy session check)", () => {
  const rows: Rows = {};
  const kept = apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "donut", b64: draw("donut", 50) }, tick()));
  apply(rows, (l, w) => editHatchCard(l, w, { cardId: kept.id, kind: "include", reason: "It is clear" }, tick()));
  const aside = apply(rows, (l, w) => addHatchCard(l, w, { source: "learner", intent: "teach", label: "robot", b64: draw("robot", 51) }, tick()));
  apply(rows, (l, w) => editHatchCard(l, w, { cardId: aside.id, kind: "exclude", reason: "Its name does not fit" }, tick()));
  const ledger = JSON.parse(JSON.stringify(rows[L1]));
  const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: ledger }, taskId: "grow", live: false })));
  assert.match(t, /My Hatch now · 1 teaching drawing/, t);
  assert.match(t, /Donut · 1/);
  assert.doesNotMatch(t, /Robot · 1/);
  assert.match(t, /Set aside · 1 \(not teaching\)/);
  assert.match(t, /named Robot · “Its name does not fit”/);
  assert.match(t, /As it is now, not when this step was done/);
});

test("board records read as teacher words, never raw ids", () => {
  const dup = recordHatchLab(emptyHatchLedger("blip-l2-feed-it"), { taskId: "find-copy", kind: "duplicate", data: { removed: "dup2-robot-b", claim: 3, before: {}, after: {} } });
  const fresh = recordHatchLab(emptyHatchLedger("blip-l2-feed-it"), { taskId: "grow", kind: "fresh-start", data: {} });
  assert.ok(dup.ok && fresh.ok);
  if (!dup.ok || !fresh.ok) return;
  const a = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: dup.ledger }, taskId: "find-copy" })));
  assert.match(a, /Find the copy/);
  assert.match(a, /Removed robot card B, the copy\./);
  assert.match(a, /Fixed the shelf's claim to 3\./);
  assert.doesNotMatch(a, /dup2|claim: 3|removed:/);
  const b = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: fresh.ledger }, taskId: "grow" })));
  assert.match(b, /Started My Hatch here/);
  assert.doesNotMatch(b, /fresh start|Fresh start/);
});
