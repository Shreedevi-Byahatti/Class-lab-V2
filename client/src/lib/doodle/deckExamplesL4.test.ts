/**
 * Teach the Machine, Lesson 4 deck: every picture-AI answer printed on a slide is real.
 * Prepared picture AI: doodle-l1-teacher (the one shown in Lesson 1), k = 1.
 * Slides: remember, only-kinds, turning, most-alike-why (upside-down → Circle via l1teach-circle-2),
 * tall-thin (tall thin → Triangle). Each printed answer must win by at least 0.05 (no near ties).
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/deckExamplesL4.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Stroke } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const ai = getPack("doodle-l1-teacher")!;
const ex = ai.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const tricks = getPack("doodle-l4-tricks")!;
const card = (id: string) => tricks.cards.find((c) => c.id === id)!.doodle;
const run = (d: Stroke[]) => classify(ex, ["circle", "triangle"], rasterize(d), 1)!;
const nearest = (d: Stroke[], name: string) =>
  Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));

/** Points near the top of the ink: an upright triangle has ONE apex there, a turned one has a wide edge. */
const topSpread = (d: Stroke[]) => {
  const pts = d.flat();
  const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]);
  const minY = Math.min(...ys), h = Math.max(...ys) - minY, w = Math.max(...xs) - Math.min(...xs);
  const top = pts.filter((p) => p[1] <= minY + 0.15 * h).map((p) => p[0]);
  return (Math.max(...top) - Math.min(...top)) / w;
};

test("only-kinds: the prepared AI has 3 Circle and 3 Triangle examples, and every triangle points up", () => {
  assert.deepEqual(ai.cards.map((c) => c.classId).sort(), ["circle", "circle", "circle", "triangle", "triangle", "triangle"]);
  for (const c of ai.cards.filter((c) => c.classId === "triangle")) assert.ok(topSpread(c.doodle) < 0.3, `${c.id} points up`);
  assert.ok(topSpread(card("trick-upside-down")) > 0.7, "the upside-down trick does NOT point up");
});

test("most-alike-why: the upside-down triangle is called Circle, via l1teach-circle-2, not a near tie", () => {
  const d = card("trick-upside-down");
  const v = run(d);
  assert.equal(v.classId, "circle");
  assert.equal(v.nearestId, "l1teach-circle-2");
  assert.ok(nearest(d, "circle") - nearest(d, "triangle") >= 0.05, "gap at least 0.05");
});

test("tall-thin: the tall thin triangle is still called Triangle, not a near tie", () => {
  const d = card("trick-tall-thin");
  assert.equal(run(d).classId, "triangle");
  assert.equal(run(d).nearestId, "l1teach-triangle-3");
  assert.ok(nearest(d, "triangle") - nearest(d, "circle") >= 0.05, "gap at least 0.05");
});

test("pointing-left is a near tie on this AI, so no slide prints its answer", () => {
  const d = card("trick-pointing-left");
  assert.ok(Math.abs(nearest(d, "circle") - nearest(d, "triangle")) < 0.05);
});
