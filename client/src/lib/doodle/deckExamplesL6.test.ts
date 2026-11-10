/** Lesson 6 deck, examples pass: every picture-AI answer the deck prints on the
 *  practice booth (doodle-l6-sneaky, one triangle filed under Circle) is real and
 *  pinned here, k = 1. "Wrong" = the sneaky triangle carries the name Circle;
 *  "fixed" = it is moved to Triangle and Teach is pressed again. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

type Doodle = Parameters<typeof rasterize>[0];
const ORDER = ["circle", "triangle"];
const booth = getPack("doodle-l6-sneaky")!.cards;
const card = (pack: string, id: string) => getPack(pack)!.cards.find((c) => c.id === id)!.doodle;
const tray = (sneakyIn: "circle" | "triangle", leaveOut?: string) =>
  booth.filter((c) => c.id !== leaveOut).map((c) => makeExample(c.id, c.tag === "sneaky" ? sneakyIn : c.classId, rasterize(c.doodle), "pack"));
const run = (ex: ReturnType<typeof tray>, d: Doodle) => classify(ex, ORDER, rasterize(d), 1)!;
/** Nearest example of each name, so a printed answer is never a near tie. */
const gap = (ex: ReturnType<typeof tray>, d: Doodle) => {
  const near = (name: string) => classify(ex.filter((e) => e.classId === name), [name], rasterize(d), 1)!.nearestSim!;
  return Math.abs(near("circle") - near("triangle"));
};

const reached = card("doodle-practice", "practice-triangle-3");
const notReached = { "l1teach-triangle-1": card("doodle-l1-teacher", "l1teach-triangle-1"), "practice-triangle-1": card("doodle-practice", "practice-triangle-1"), "sam-triangle": card("doodle-l9-friend", "sam-triangle") };

test("the booth: one triangle carries the wrong name Circle", () => {
  const sneaky = booth.find((c) => c.tag === "sneaky")!;
  assert.equal(sneaky.id, "sneaky-card");
  assert.equal(sneaky.classId, "circle");
});

test("practice-triangle-3 is reached: Circle via the wrong example, Triangle after the fix", () => {
  const before = run(tray("circle"), reached);
  assert.equal(before.classId, "circle");
  assert.equal(before.nearestId, "sneaky-card");
  const after = run(tray("triangle"), reached);
  assert.equal(after.classId, "triangle");
  assert.equal(after.nearestId, "sneaky-card");
});

for (const [id, d] of Object.entries(notReached)) {
  test(`${id} is NOT reached: Triangle either way, never via the wrong example`, () => {
    for (const s of ["circle", "triangle"] as const) {
      const v = run(tray(s), d);
      assert.equal(v.classId, "triangle", `${s}`);
      assert.notEqual(v.nearestId, "sneaky-card", `${s}`);
    }
  });
}

test("no printed answer is a near tie (gap >= 0.05 between the two names)", () => {
  for (const s of ["circle", "triangle"] as const) {
    for (const [id, d] of [["practice-triangle-3", reached], ...Object.entries(notReached)] as [string, Doodle][]) {
      assert.ok(gap(tray(s), d) >= 0.05, `${s}: ${id} gap ${gap(tray(s), d).toFixed(3)}`);
    }
  }
});

test("the wobbly example teaches the right name: real circles that use it get Circle", () => {
  for (const s of ["circle", "triangle"] as const) {
    for (const [pack, id] of [["doodle-l1-teacher", "l1teach-circle-3"], ["doodle-practice", "practice-circle-3"]]) {
      const v = run(tray(s), card(pack, id));
      assert.equal(v.nearestId, "sneaky-circle-3", `${s}: ${id}`);
      assert.equal(v.classId, "circle", `${s}: ${id}`);
      assert.ok(gap(tray(s), card(pack, id)) >= 0.05, `${s}: ${id}`);
    }
  }
});

test("the wobbly example (sneaky-circle-3, right name Circle) changes no answer for the shown drawings", () => {
  const wobbly = booth.find((c) => c.id === "sneaky-circle-3")!;
  assert.equal(wobbly.classId, "circle");
  for (const s of ["circle", "triangle"] as const) {
    for (const d of [reached, ...Object.values(notReached)]) {
      assert.equal(run(tray(s), d).classId, run(tray(s, "sneaky-circle-3"), d).classId);
      assert.notEqual(run(tray(s), d).nearestId, "sneaky-circle-3");
    }
  }
});
