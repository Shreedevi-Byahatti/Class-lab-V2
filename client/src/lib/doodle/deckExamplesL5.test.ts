/** Teach the Machine Lesson 5 deck ("Can I make it better?"): every before/after
 *  answer printed on the slides, on the real k = 1 classifier (no assumed premise).
 *  Teach adds exactly ONE example, kind-down-1 (an upside-down Triangle), to an
 *  upright-only prepared picture AI. Both prepared AIs are checked; the deck shows
 *  doodle-l1-teacher. Every printed answer must also win by a clear margin (rule 3):
 *  nearest example of the answer's name minus nearest of the other name >= 0.05. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

type Doodle = Parameters<typeof rasterize>[0];
const card = (pack: string, id: string) => {
  const c = getPack(pack)!.cards.find((x) => x.id === id);
  assert.ok(c, `${pack}/${id} exists`);
  return c!;
};
const asExample = (c: ReturnType<typeof card>) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack");
/** Turn a drawing about the centre of its 0..1 box (same maths as packs.ts `turn`). */
const turn = (d: Doodle, a: number): Doodle => d.map((s) => s.map(([x, y]) => {
  const dx = x - 0.5, dy = y - 0.5;
  return [0.5 + dx * Math.cos(a) - dy * Math.sin(a), 0.5 + dx * Math.sin(a) + dy * Math.cos(a)] as [number, number];
}));

const drawing = {
  upsideDown: card("doodle-l4-tricks", "trick-upside-down").doodle,
  // The deck's "stayed wrong" drawing: the real practice-triangle-4 strokes turned 270 degrees
  // onto its side. Made here from a real pack card; NOT a pack card yet, so the app can't run it.
  sideways: turn(card("doodle-practice", "practice-triangle-4").doodle, (3 * Math.PI) / 2),
  pointingLeft: card("doodle-l4-tricks", "trick-pointing-left").doodle,
  circle: card("doodle-l1-tray", "l1tray-circle-1").doodle,
  tallThin: card("doodle-l4-tricks", "trick-tall-thin").doodle,
};
const kindDown1 = asExample(card("doodle-l5-kinds", "kind-down-1"));
const kindDown2 = asExample(card("doodle-l5-kinds", "kind-down-2"));
const moreUpright = asExample(card("doodle-l1-tray", "l1tray-triangle-1")); // the deck's option A

type Ex = ReturnType<typeof asExample>[];
const run = (ex: Ex, d: Doodle) => classify(ex, ["circle", "triangle"], rasterize(d), 1)!;
const say = (ex: Ex, d: Doodle) => run(ex, d).classId;
/** Nearest example of the given name (k = 1 against that example alone). */
const nearest = (ex: Ex, d: Doodle, name: string) =>
  Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));
/** The printed answer, with a clear margin over the other name. */
const printed = (ex: Ex, d: Doodle, name: "circle" | "triangle", what: string) => {
  assert.equal(say(ex, d), name, what);
  const other = name === "circle" ? "triangle" : "circle";
  const gap = nearest(ex, d, name) - nearest(ex, d, other);
  assert.ok(gap >= 0.05, `${what}: gap ${gap.toFixed(3)} must be >= 0.05`);
};

for (const ai of ["doodle-l1-teacher", "doodle-practice"]) {
  const before: Ex = getPack(ai)!.cards.map(asExample);
  const after: Ex = [...before, kindDown1];

  test(`${ai}: before Teach, the four printed drawings (clear margins)`, () => {
    printed(before, drawing.upsideDown, "circle", "upside-down before");
    printed(before, drawing.sideways, "circle", "sideways before");
    printed(before, drawing.circle, "circle", "circle before");
    printed(before, drawing.tallThin, "triangle", "tall-thin before");
  });
  test(`${ai}: after ONE example (kind-down-1): got better, stayed wrong, stayed right, stayed right (clear margins)`, () => {
    printed(after, drawing.upsideDown, "triangle", "upside-down after");
    assert.equal(run(after, drawing.upsideDown).nearestId, "kind-down-1");
    printed(after, drawing.sideways, "circle", "sideways after");
    printed(after, drawing.circle, "circle", "circle after");
    printed(after, drawing.tallThin, "triangle", "tall-thin after");
  });
  test(`${ai}: kind-down-2 alone flips pointing-left (why the deck names kind-down-1)`, () => {
    assert.equal(say(before, drawing.pointingLeft), "circle");
    assert.equal(say([...before, kindDown2], drawing.pointingLeft), "triangle");
  });
  test(`${ai}: option A (one more upright triangle) leaves the upside-down drawing a Circle (clear margin)`, () => {
    printed([...before, moreUpright], drawing.upsideDown, "circle", "upside-down with option A");
  });
}

test("doodle-l1-teacher: the example each printed answer comes from", () => {
  const before: Ex = getPack("doodle-l1-teacher")!.cards.map(asExample);
  const after: Ex = [...before, kindDown1];
  const via = (ex: Ex, d: Doodle) => run(ex, d).nearestId;
  assert.equal(via(before, drawing.upsideDown), "l1teach-circle-2");
  assert.equal(via(before, drawing.sideways), "l1teach-circle-2");
  assert.equal(via(after, drawing.sideways), "l1teach-circle-2");
  assert.equal(via(before, drawing.circle), "l1teach-circle-1");
  assert.equal(via(after, drawing.circle), "l1teach-circle-1");
  assert.equal(via(before, drawing.tallThin), "l1teach-triangle-3");
  assert.equal(via(after, drawing.tallThin), "l1teach-triangle-3");
});
