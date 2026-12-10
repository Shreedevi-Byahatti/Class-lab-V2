/**
 * AI02 N03 "Test with new drawings": every drawing the lesson shows is a real pack card of the shape it says; the
 * practice AI's printed answers are what the engine really says (k = 1) and none is a near tie; the new drawings are
 * never its examples; and the three boards' records.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/ai02n03.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { FOUR_SAYS, N03_REFS, PILE, PLAN_COPY, doodleOf, pileNote, planNote, scoreNote, scoreOf, shapeOf } from "./ai02n03";
import { sharesDoodleWorld } from "../doodleWorld";

const practice = getPack("doodle-practice")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const say = (ref: string) => classify(practice, ["circle", "triangle"], rasterize(doodleOf(ref)), 1)!;

test("the practice AI's 8 examples are the doodle-practice pack, 4 circles then 4 triangles", () => {
  assert.deepEqual(N03_REFS.examples.map((r) => r.split("/")[1]), practice.map((e) => e.id));
  assert.deepEqual(N03_REFS.examples.map(shapeOf), ["circle", "circle", "circle", "circle", "triangle", "triangle", "triangle", "triangle"]);
});

test("every other drawing the lesson shows is a real card, and never one of its examples unless the lesson says so", () => {
  const ex = new Set<string>(N03_REFS.examples);
  assert.equal(shapeOf(N03_REFS.newCircle), "circle");
  assert.equal(shapeOf(N03_REFS.newTriangle), "triangle");
  assert.ok(ex.has(N03_REFS.taught));
  for (const r of N03_REFS.four) assert.ok(shapeOf(r) && !ex.has(r), r);
  assert.deepEqual(N03_REFS.four.map(shapeOf), ["circle", "triangle", "circle", "triangle"]);
  for (const p of PILE) assert.equal(ex.has(p.ref), p.answer === "taught", p.id);
  N03_REFS.plan.forEach((r, k) => assert.equal(ex.has(r), k === PLAN_COPY, r));
  for (const r of N03_REFS.plan) assert.ok(shapeOf(r), r);
});

test("the practice AI's printed answers are the engine's, and none is a near tie (gap at least 0.05)", () => {
  N03_REFS.four.forEach((r, k) => {
    const v = say(r);
    assert.equal(v.classId, FOUR_SAYS[k], r);
    const best = (n: string) => Math.max(...practice.filter((e) => e.classId === n).map((e) => classify([e], [n], rasterize(doodleOf(r)), 1)!.nearestSim ?? 0));
    assert.ok(Math.abs(best("circle") - best("triangle")) >= 0.05, `${r} is a near tie`);
  });
  // the score the slides print: 3 right out of 4
  assert.equal(N03_REFS.four.filter((r, k) => shapeOf(r) === FOUR_SAYS[k]).length, 3);
});

test("a drawing it was taught gives back the name it was given (k = 1), even a wrong one", () => {
  assert.equal(say(N03_REFS.taught).classId, "triangle");
  const wrong = practice.map((e) => (e.id === N03_REFS.taught.split("/")[1] ? { ...e, classId: "circle" } : e));
  assert.equal(classify(wrong, ["circle", "triangle"], rasterize(doodleOf(N03_REFS.taught)), 1)!.classId, "circle");
});

test("the boards' records", () => {
  assert.deepEqual(pileNote([]), ["Nothing sorted yet"]);
  assert.deepEqual(pileNote([{ id: "A", pick: "taught" }, { id: "B", pick: "new" }, { id: "C", pick: "new" }, { id: "D", pick: "taught" }])[1], "All 4 sorted right (first try)");
  assert.deepEqual(pileNote([{ id: "B", pick: "taught" }, { id: "B", pick: "new" }])[1], "1 of 4 sorted right so far");
  assert.deepEqual(planNote([]), ["Nothing picked yet"]);
  assert.equal(planNote([PLAN_COPY])[1], "Found the drawing that is one of its examples (first try)");
  assert.equal(planNote([0, PLAN_COPY])[1], "Found the drawing that is one of its examples (after 1 wrong try)");
  const rows = [{ returned: "circle", right: true }, { returned: "circle", right: false }, { returned: "triangle", right: true }, { returned: "circle", right: true }];
  assert.equal(scoreOf(rows), 3);
  assert.deepEqual(scoreNote(rows, []), ["My AI's first score: 3 out of 4", "Not counted yet"]);
  assert.deepEqual(scoreNote(rows, [2, 3]), ["My AI's first score: 3 out of 4", "Counted: 2, then 3 ✓"]);
  assert.deepEqual(scoreNote([], []), ["No tests on the board yet"]);
});

test("N03 folds N02's picture AI, never Teach the Machine's", () => {
  assert.equal(sharesDoodleWorld("ai02-n03-test-new-drawings", "ai02-n02-teach-your-own-ai"), true);
  assert.equal(sharesDoodleWorld("ai02-n03-test-new-drawings", "doodle-l3-tester"), false);
});
