/**
 * Teach the Machine Lesson 3: the child's own picture AI comes from the Lesson 2 ledger, and
 * its answers are what Lesson 3 teaches:
 *   - it finds the ONE most alike example and says its name;
 *   - a drawing it was taught finds itself, so it gives back the name we gave it (right or wrong);
 *   - testing does not change it.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/m8l3Activities.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rasterize, vary } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { packPixels, unpackPixels } from "../trainer/pack64";
import { emptyLedger, type DoodleLedger } from "./types";
import { saveExample, teachMine, type Shape } from "./m8l2Activities";
import { COMPARE, FRIEND, HABIT, HABIT2, SORT, askAI, askDrawing, drawingOf, myPictureAI, practicePictureAI, recordMyTest, L2_LESSON } from "./m8l3Activities";
import { classify } from "../trainer/engine";

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const draw = (shape: Shape, seed: number) => vary(shape === "circle" ? CIRCLE : TRIANGLE, seed, KID_HAND);

/** A Lesson 2 ledger as the maker board leaves it: four checked examples, then Teach. */
function lesson2(names: Shape[] = ["circle", "circle", "triangle", "triangle"]): DoodleLedger {
  let l = emptyLedger(L2_LESSON);
  names.forEach((n, i) => { const r = saveExample(l, n, packPixels(rasterize(draw(i < 2 ? "circle" : "triangle", 900 + i))), 1000 + i); assert.ok(r.ok); l = r.ledger; });
  const t = teachMine(l, 2000); assert.ok(t.ok);
  return t.ledger;
}

test("no Lesson 2 picture AI → null (the lesson uses the practice picture AI)", () => {
  assert.equal(myPictureAI(null), null);
  assert.equal(myPictureAI(emptyLedger(L2_LESSON)), null);
  const p = practicePictureAI();
  assert.equal(p.kind, "practice"); assert.equal(p.examples.length, 6);
});

test("my picture AI: Lesson 2's four examples, with the names the child gave them", () => {
  const ai = myPictureAI(lesson2())!;
  assert.equal(ai.kind, "mine");
  assert.deepEqual(ai.examples.map((e) => e.name), ["circle", "circle", "triangle", "triangle"]);
});

test("a taught drawing finds itself and gives back the name we gave it", () => {
  const l2 = lesson2();
  const ai = myPictureAI(l2)!;
  for (const e of ai.examples) {
    const r = askAI(ai, unpackPixels(e.card!.b64!))!;
    assert.equal(r.nearestId, e.id); assert.ok(r.sameDrawing); assert.equal(r.says, e.name);
  }
});

test("…even a WRONG name: a triangle taught as Circle comes back as Circle", () => {
  // two named Circle (one of them is really a triangle), two named Triangle
  let l = emptyLedger(L2_LESSON);
  const plan: [Shape, Shape][] = [["circle", "circle"], ["triangle", "circle"], ["triangle", "triangle"], ["triangle", "triangle"]];
  plan.forEach(([shape, name], i) => { const r = saveExample(l, name, packPixels(rasterize(draw(shape, 950 + i))), 1000 + i); assert.ok(r.ok); l = r.ledger; });
  const t = teachMine(l, 2000); assert.ok(t.ok);
  const ai = myPictureAI(t.ledger)!;
  const wrong = ai.examples[1];
  assert.equal(wrong.name, "circle");
  const r = askAI(ai, unpackPixels(wrong.card!.b64!))!;
  assert.equal(r.nearestId, wrong.id); assert.equal(r.says, "circle");
});

test("a new drawing: it answers with the name of the ONE most alike example", () => {
  const ai = myPictureAI(lesson2())!;
  const r = askAI(ai, rasterize(draw("circle", 4242)))!;
  assert.ok(ai.examples.some((e) => e.id === r.nearestId));
  assert.equal(r.says, ai.examples.find((e) => e.id === r.nearestId)!.name);
  assert.equal(r.sameDrawing, false);
});

test("testing does not teach it: asking leaves its examples the same", () => {
  const l2 = lesson2();
  const before = myPictureAI(l2)!.examples.map((e) => e.id);
  const ai = myPictureAI(l2)!;
  for (let s = 0; s < 5; s++) askAI(ai, rasterize(draw("triangle", 5000 + s)));
  assert.deepEqual(myPictureAI(l2)!.examples.map((e) => e.id), before);
});

const practice = practicePictureAI();

test("the boards' new drawings: every answer RIGHT and clearly new (never the same drawing)", () => {
  for (const d of [...COMPARE, HABIT, HABIT2, ...SORT.filter((x) => !x.taught), ...FRIEND.filter((x) => x.fair)]) {
    const r = askDrawing(practice, d)!;
    assert.ok(r, d.id); assert.equal(r.says, d.shape, d.id); assert.equal(r.sameDrawing, false, d.id);
  }
});

test("the habit's round 2 (rounded corners) is a clear Triangle, not a toss-up", () => {
  const px = rasterize(drawingOf(HABIT2)!);
  const near = (cls: string) => Math.max(...practice.examples.filter((e) => e.name === cls).map((e) => classify([e.ex], [cls], px, 1)?.nearestSim ?? 0));
  assert.ok(near("triangle") - near("circle") >= 0.2, `margin ${near("triangle") - near("circle")}`);
});

test("the taught ones find themselves (the sort's A and D, the friend's two non-tests)", () => {
  for (const d of [...SORT.filter((x) => x.taught), ...FRIEND.filter((x) => !x.fair)]) {
    const r = askDrawing(practice, d)!;
    assert.ok(r.sameDrawing, d.id); assert.equal(r.nearestId, d.ref!.split("/")[1], d.id);
  }
});

test("the friend made ONE fair test, not three", () => {
  assert.equal(FRIEND.filter((x) => x.fair).length, 1);
});

test("recordMyTest: a fair test of MY picture AI is a test card + a trial; Lesson 2 is untouched", () => {
  const l2 = lesson2();
  const ai = myPictureAI(l2)!;
  const px = rasterize(draw("circle", 7777));
  const said = askAI(ai, px)!.says;
  const r = recordMyTest(emptyLedger("doodle-l3-how-it-answers"), ai, { b64: packPixels(px), thought: "circle", said, check: "fits" }, 9000);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.ledger.cards.length, 1); assert.equal(r.ledger.cards[0].drawnAs, "test");
  assert.equal(r.ledger.trials[0].modelId, ai.modelId); assert.equal(r.ledger.trials[0].role, "new-test");
  assert.equal(r.ledger.trials[0].predicted, "circle"); assert.equal(r.ledger.trials[0].judgment, "matches");
  assert.equal(myPictureAI(l2)!.examples.length, 4, "testing does not teach it");
});

test("recordMyTest, does not fit: saves what it really is; something else is no name, never the other shape", () => {
  const l2 = lesson2();
  const ai = myPictureAI(l2)!;
  const px = rasterize(draw("circle", 7778));
  const tri = recordMyTest(emptyLedger("doodle-l3-how-it-answers"), ai, { b64: packPixels(px), thought: null, said: "circle", check: "not", really: "triangle" }, 9000);
  assert.ok(tri.ok); if (!tri.ok) return;
  assert.equal(tri.ledger.cards[0].intendedClassId, "triangle"); assert.equal(tri.ledger.trials[0].corrected, "triangle");
  const star = recordMyTest(emptyLedger("doodle-l3-how-it-answers"), ai, { b64: packPixels(px), thought: null, said: "triangle", check: "not", really: "other" }, 9000);
  assert.ok(star.ok); if (!star.ok) return;
  assert.equal(star.ledger.cards[0].intendedClassId, null); assert.equal(star.ledger.trials[0].corrected, null);
  assert.equal(star.ledger.trials[0].judgment, "neither", "outside both names");
  assert.equal(recordMyTest(emptyLedger("x"), ai, { b64: packPixels(px), thought: null, said: "circle", check: "not" }).ok, false, "not fit needs what it really is");
  assert.equal(recordMyTest(emptyLedger("x"), ai, { b64: packPixels(px), thought: null, said: "circle", check: "not", really: "circle" }).ok, false);
});

test("recordMyTest refuses the practice picture AI (it is not the child's)", () => {
  const r = recordMyTest(emptyLedger("doodle-l3-how-it-answers"), practice, { b64: "x", thought: null, said: "circle", check: "fits" });
  assert.equal(r.ok, false);
});
