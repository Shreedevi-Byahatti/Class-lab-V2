/**
 * Teach the Machine, Lesson 3 deck: every picture-AI answer printed or used on a slide is real.
 * Prepared picture AI: doodle-l1-teacher (the one shown in Lesson 1), k = 1.
 * Slides:
 *  - compare / most-alike / test-not-teach: l1tray-circle-1 (never taught) → Circle via l1teach-circle-1.
 *  - taught-drawing: a taught example tested again finds ITSELF and gives back its own name.
 *  - check-2 sort: A and D are exact copies of examples; B and C are new (not copies).
 *  - watch-me (teacher's model): l1n-intro-circle → Circle. your-turn: l1tray-triangle-1 → Triangle.
 * Each answer must win by at least 0.05 (no near ties); "new" drawings are not near-copies (< 0.95).
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/deckExamplesL3.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Stroke } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const ai = getPack("doodle-l1-teacher")!;
const ex = ai.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const card = (pack: string, id: string) => getPack(pack)!.cards.find((c) => c.id === id)!.doodle;
const run = (d: Stroke[]) => classify(ex, ["circle", "triangle"], rasterize(d), 1)!;
const nearest = (d: Stroke[], name: string) =>
  Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));
const nearestAny = (d: Stroke[]) => Math.max(nearest(d, "circle"), nearest(d, "triangle"));

test("taught-drawing: every example tested again finds itself and gives back the name it was given", () => {
  for (const c of ai.cards) {
    const v = run(c.doodle);
    assert.equal(v.nearestId, c.id, `${c.id} finds itself`);
    assert.ok((v.nearestSim ?? 0) > 0.999, `${c.id} is the very same drawing`);
    assert.equal(v.classId, c.classId, `${c.id} comes back as ${c.classId}`);
    const other = c.classId === "circle" ? "triangle" : "circle";
    assert.ok(nearest(c.doodle, c.classId) - nearest(c.doodle, other) >= 0.05, `${c.id}: gap at least 0.05`);
  }
});

test("compare / most-alike: l1tray-circle-1 (never taught) is called Circle via l1teach-circle-1, not a near tie", () => {
  const d = card("doodle-l1-tray", "l1tray-circle-1");
  assert.ok(!ai.cards.some((c) => c.id === "l1tray-circle-1"), "not one of its examples");
  const v = run(d);
  assert.equal(v.classId, "circle");
  assert.equal(v.nearestId, "l1teach-circle-1");
  assert.ok(nearest(d, "circle") - nearest(d, "triangle") >= 0.05, "gap at least 0.05");
  assert.ok(nearestAny(d) < 0.95, "a new drawing, not a near-copy");
});

test("check-2: B (looks a lot like an example) and C are new drawings, not copies", () => {
  const b = card("doodle-l1-name-check", "l1n-find-triangle");
  const c = card("doodle-l3-guest-coloured", "guest-coloured-1");
  assert.equal(run(b).nearestId, "l1teach-triangle-1", "B looks most like example l1teach-triangle-1");
  assert.ok(nearestAny(b) >= 0.9, "B looks a lot like an example");
  assert.ok(nearestAny(b) < 0.999, "B is not the same drawing as any example");
  assert.ok(nearestAny(c) < 0.9, "C is clearly different from every example");
});

test("watch-me: the teacher's new drawing (l1n-intro-circle) is called Circle, not a near tie or near-copy", () => {
  const d = card("doodle-l1-name-check", "l1n-intro-circle");
  assert.equal(run(d).classId, "circle");
  assert.equal(run(d).nearestId, "l1teach-circle-2");
  assert.ok(nearest(d, "circle") - nearest(d, "triangle") >= 0.05, "gap at least 0.05");
  assert.ok(nearestAny(d) < 0.95, "not a near-copy");
});

test("your-turn: the class's new drawing (l1tray-triangle-1) is called Triangle, not a near tie or near-copy", () => {
  const d = card("doodle-l1-tray", "l1tray-triangle-1");
  assert.equal(run(d).classId, "triangle");
  assert.equal(run(d).nearestId, "l1teach-triangle-1");
  assert.ok(nearest(d, "triangle") - nearest(d, "circle") >= 0.05, "gap at least 0.05");
  assert.ok(nearestAny(d) < 0.95, "not a near-copy");
});
