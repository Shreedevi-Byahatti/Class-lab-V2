/**
 * Teach the Machine Lesson 4: every answer its boards show is the real practice picture AI
 * (doodle-l1-teacher, k = 1), and the picture box is the engine's own crop-and-stretch.
 *   - small, big, moved, and tall and thin: same in its box (>= 0.7), still Triangle;
 *   - upside down: different in its box (< 0.7), and it says Circle (most alike: a Circle example);
 *   - Lesson 1's upside-down drawing: Circle again (testing did not teach it);
 *   - the child's tricky drawing is saved for Lesson 5, and the practice AI's never is.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/m8l4Activities.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rasterize, vary, type Doodle } from "../trainer/raster";
import { GRID, embed } from "../trainer/engine";
import { DOODLE_SHAPES } from "../trainer/packs";
import { packPixels } from "../trainer/pack64";
import { packCardRef } from "./liveMatch";
import { emptyLedger } from "./types";
import { saveExample, teachMine } from "./m8l2Activities";
import { askAI, myPictureAI, practicePictureAI, recordMyTest, L2_LESSON } from "./m8l3Activities";
import { CHANGES, FOOL_TASK, L1_TURNED_REF, L3_LESSON, L4_LESSON, SAME_BOX, TALL_THIN, askDoodle, baseDrawing, boxAlike, boxLine, boxPixels, stretchToBox, changed, recordTrick, rerunList } from "./m8l4Activities";

const practice = practicePictureAI();
function madeL2() {
  let l2 = emptyLedger(L2_LESSON);
  (["circle", "circle", "triangle", "triangle"] as const).forEach((n, i) => { const r = saveExample(l2, n, packPixels(rasterize(vary(n === "circle" ? DOODLE_SHAPES.CIRCLE : DOODLE_SHAPES.TRIANGLE, 900 + i, DOODLE_SHAPES.KID_HAND))), 1000 + i); assert.ok(r.ok); if (r.ok) l2 = r.ledger; });
  return l2;
}

test("boxPixels is the engine's own picture box: it fills the grid, and the engine sees it exactly as the drawing", () => {
  for (const d of [baseDrawing(), ...CHANGES.map(changed), changed(TALL_THIN)]) {
    const px = rasterize(d);
    const box = boxPixels(px);
    let minX = GRID, maxX = -1, minY = GRID, maxY = -1;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (box[y * GRID + x] > 0.15) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    assert.deepEqual([minX, minY, maxX, maxY], [0, 0, GRID - 1, GRID - 1], "it fills the box");
    const a = embed(box), b = embed(px);
    for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-6, "embed(box) = embed(drawing)");
  }
});

test("stretchToBox (the box drawn as a pen line, a teaching picture) gets the same answer as the drawing", () => {
  // not pixel-identical (a small drawing's line is fatter in the engine's box), so the claim is the answer
  for (const d of [baseDrawing(), ...CHANGES.map(changed), changed(TALL_THIN)]) {
    assert.equal(askDoodle(practice, stretchToBox(d))!.says, askDoodle(practice, d)!.says);
  }
});

test("a very small circle CAN fool it (its line gets fat in the box): the step 7 note is true; the box line shows it", () => {
  const fit = (d: Doodle, share: number): Doodle => {
    const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
    return d.map((st) => st.map(([x, y]) => [0.5 - share / 2 + ((x - x0) / s) * share, 0.5 - share / 2 + ((y - y0) / s) * share] as [number, number]));
  };
  const circle = packCardRef("doodle-l1-name-check/l1n-intro-circle")!.doodle as Doodle;
  assert.equal(askDoodle(practice, fit(circle, 0.6))!.says, "circle");
  assert.equal(askDoodle(practice, fit(circle, 0.2))!.says, "triangle", "a tiny circle fools the practice AI");
  assert.ok(boxLine(fit(circle, 0.2)) > 1.5 * boxLine(fit(circle, 0.6)), "its line is far fatter in the box");
  assert.ok(boxLine(changed(CHANGES.find((c) => c.id === "small")!)) > boxLine(changed(CHANGES.find((c) => c.id === "big")!)));
});

test("the plain triangle: Triangle", () => {
  assert.equal(askDoodle(practice, baseDrawing())!.says, "triangle");
});

test("same in its box: small, big, moved, tall-thin are Triangle; turned is different and Circle", () => {
  assert.deepEqual(CHANGES.map((c) => c.id), ["small", "big", "moved", "upside-down"], "the deck's four, in its order");
  for (const c of [...CHANGES, TALL_THIN]) {
    const alike = boxAlike(baseDrawing(), changed(c));
    assert.equal(alike >= SAME_BOX, c.same, `${c.id}: box ${alike.toFixed(3)}`);
    const r = askDoodle(practice, changed(c))!;
    assert.equal(r.says, c.same ? "triangle" : "circle", c.id);
    if (!c.same) assert.equal(practice.examples.find((e) => e.id === r.nearestId)!.name, "circle", "its most alike example is a Circle");
  }
});

test("Lesson 1's upside-down drawing: Circle again, via a Circle example", () => {
  const r = askDoodle(practice, packCardRef(L1_TURNED_REF)!.doodle)!;
  assert.equal(r.says, "circle");
  assert.equal(r.nearestId, "l1teach-circle-2");
});

test("rerunList: no L3 tests on this device: the practice AI, Lesson 1's turned drawing (Circle) + Lesson 3's two; same answers now", () => {
  const { ai, items } = rerunList(null, null, null);
  assert.equal(ai.kind, "practice");
  assert.equal(items.length, 3);
  assert.deepEqual(items.map((x) => x.before), ["circle", "circle", "triangle"], "Lesson 1: Circle; Lesson 3 compare: Circle, Triangle (pinned, G6-8 L4 P2-5)");
  for (const it of items) assert.equal(askAI(ai, it.px)!.says, it.before, `${it.id}: same as before`);
});

test("rerunList: MY picture AI: my Lesson 3 tests + today's tricky drawing, only this model's; same answers now", () => {
  const l2 = madeL2();
  const t = teachMine(l2, 2000); assert.ok(t.ok); if (!t.ok) return;
  const ai = myPictureAI(t.ledger)!;
  const px3 = rasterize(vary(DOODLE_SHAPES.CIRCLE, 4242, DOODLE_SHAPES.KID_HAND));
  const l3r = recordMyTest(emptyLedger(L3_LESSON), ai, { b64: packPixels(px3), thought: "circle", said: askAI(ai, px3)!.says, check: "fits" }, 3000);
  assert.ok(l3r.ok); if (!l3r.ok) return;
  const px4 = rasterize(changed(CHANGES.find((c) => !c.same)!));
  const l4r = recordTrick(emptyLedger(L4_LESSON), ai, { b64: packPixels(px4), shape: "triangle", thought: null, said: askAI(ai, px4)!.says, taskId: FOOL_TASK }, 4000);
  assert.ok(l4r.ok); if (!l4r.ok) return;
  const r = rerunList(ai, l3r.ledger, l4r.ledger);
  assert.equal(r.ai.kind, "mine");
  assert.deepEqual(r.items.map((x) => x.label), ["Lesson 3 test 1", "My tricky drawing"]);
  for (const it of r.items) assert.equal(askAI(ai, it.px)!.says, it.before, `${it.label}: same as before`);
  // another model of mine (G6-8 L4 contract: read by modelId): the old answers are not its "before"
  assert.equal(rerunList({ ...ai, modelId: "another-model" }, l3r.ledger, l4r.ledger).ai.kind, "practice");
});

test("recordTrick: a fooled drawing is saved (test card + trial) for Lesson 5; the practice AI's is not", () => {
  let l2 = emptyLedger(L2_LESSON);
  (["circle", "circle", "triangle", "triangle"] as const).forEach((n, i) => { const r = saveExample(l2, n, packPixels(rasterize(vary(n === "circle" ? DOODLE_SHAPES.CIRCLE : DOODLE_SHAPES.TRIANGLE, 900 + i, DOODLE_SHAPES.KID_HAND))), 1000 + i); assert.ok(r.ok); l2 = r.ledger; });
  const t = teachMine(l2, 2000); assert.ok(t.ok); if (!t.ok) return;
  const ai = myPictureAI(t.ledger)!;
  const px = rasterize(changed(CHANGES.find((c) => !c.same)!));
  const said = askAI(ai, px)!.says;
  const r = recordTrick(emptyLedger("doodle-l4-find-where"), ai, { b64: packPixels(px), shape: "triangle", thought: "circle", said }, 9000);
  assert.ok(r.ok); if (!r.ok) return;
  assert.equal(r.fooled, said !== "triangle");
  assert.equal(r.ledger.cards[0].drawnAs, "test"); assert.equal(r.ledger.cards[0].intendedClassId, "triangle");
  assert.equal(r.ledger.trials[0].modelId, ai.modelId);
  assert.equal(recordTrick(emptyLedger("x"), practice, { b64: "x", shape: "triangle", thought: null, said: "circle" }).ok, false);
});
