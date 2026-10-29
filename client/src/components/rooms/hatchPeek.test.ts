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
import { addHatchCard, editHatchCard, teachHatch, reserveHatchTestSet, recordHatchRun, recordHatchLab } from "../../lib/hatch/ledger";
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

test("on another step it shows the LATEST run, labelled as such", () => {
  const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: { hatch: childLedger() }, taskId: "begin-my-hatch" })));
  assert.match(t, /Latest run/);
});

test("never blank: no ledger, or an empty one, says so in words", () => {
  for (const extra of [null, {}, { hatch: emptyHatchLedger(L1) }]) {
    const t = text(renderToStaticMarkup(createElement(HatchPeek, { extra: extra, taskId: null })));
    assert.match(t, /No drawings or runs in this lesson yet/);
  }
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
