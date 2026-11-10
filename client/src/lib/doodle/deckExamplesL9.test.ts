/**
 * Teach the Machine, Lesson 9 deck: every picture-AI answer printed on a slide is real.
 * Prepared picture AI: doodle-l1-teacher plus ONE upside-down example (doodle-l5-kinds /
 * kind-down-1), i.e. the AI as Lesson 5 left it. k = 1.
 * Slides:
 *  - remember-list, predict, reason-fits: our list entry, the Lesson 5 "stayed wrong" drawing
 *    (practice-triangle-4 turned 270 degrees onto its side) → Circle.
 *  - predict (teacher's model; also the app's L9 tray): the visitor set doodle-l9-friend.
 *  - reason-fits, one-test: sam-sideways → Circle (does not fit).
 *  - check-predict (our examples, already run): vis-circle-1 → Circle, vis-cloud-1 → Triangle.
 * Every printed answer must win by at least 0.05 (no near ties). Notes claims are pinned too:
 * vis-triangle-1 (harder-test, no answer shown) is a near tie on this AI.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/deckExamplesL9.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Stroke } from "../trainer/raster";
import { getPack } from "../trainer/packs";

type Doodle = Stroke[];
const card = (pack: string, id: string) => {
  const c = getPack(pack)!.cards.find((x) => x.id === id);
  assert.ok(c, `${pack}/${id} exists`);
  return c!;
};
/** Turn a drawing about the centre of its 0..1 box (same maths as packs.ts `turn`). */
const turn = (d: Doodle, a: number): Doodle => d.map((s) => s.map(([x, y]) => {
  const dx = x - 0.5, dy = y - 0.5;
  return [0.5 + dx * Math.cos(a) - dy * Math.sin(a), 0.5 + dx * Math.sin(a) + dy * Math.cos(a)] as [number, number];
}));

const cards = [...getPack("doodle-l1-teacher")!.cards, card("doodle-l5-kinds", "kind-down-1")];
const ex = cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const run = (d: Doodle) => classify(ex, ["circle", "triangle"], rasterize(d), 1)!;
const nearest = (d: Doodle, name: string) =>
  Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));
/** A printed answer: the name, the example it used, and a clear margin over the other name. */
const printed = (d: Doodle, name: "circle" | "triangle", via: string, what: string) => {
  const v = run(d);
  assert.equal(v.classId, name, what);
  assert.equal(v.nearestId, via, `${what} via`);
  const gap = nearest(d, name) - nearest(d, name === "circle" ? "triangle" : "circle");
  assert.ok(gap >= 0.05, `${what}: gap ${gap.toFixed(3)} must be >= 0.05`);
};

const l5Sideways = turn(card("doodle-practice", "practice-triangle-4").doodle, (3 * Math.PI) / 2);

test("list entry: the Lesson 5 sideways drawing is still called Circle via l1teach-circle-2", () => {
  printed(l5Sideways, "circle", "l1teach-circle-2", "l5 sideways");
});

test("visitor set: only the sideways triangle is tricked, each with a clear margin", () => {
  printed(card("doodle-l9-friend", "sam-sideways").doodle, "circle", "l1teach-circle-2", "sam-sideways");
  printed(card("doodle-l9-friend", "sam-triangle").doodle, "triangle", "l1teach-triangle-2", "sam-triangle");
  printed(card("doodle-l9-friend", "sam-circle").doodle, "circle", "l1teach-circle-2", "sam-circle");
});

test("check-predict, our examples already run: the circle fits, the cloud gets a taught name", () => {
  printed(card("doodle-visitor", "vis-circle-1").doodle, "circle", "l1teach-circle-2", "vis-circle-1");
  printed(card("doodle-visitor", "vis-cloud-1").doodle, "triangle", "l1teach-triangle-1", "vis-cloud-1");
});

test("notes claim: the other visitor sideways triangle is an in-between drawing on this AI", () => {
  const d = card("doodle-visitor", "vis-triangle-1").doodle;
  assert.ok(Math.abs(nearest(d, "circle") - nearest(d, "triangle")) < 0.05, "vis-triangle-1 is a near tie");
});
