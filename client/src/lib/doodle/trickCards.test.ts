/** Lesson 4's tricky cards do what the lesson says they do (no assumed premise). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const tricks = getPack("doodle-l4-tricks")!;
const card = (id: string) => tricks.cards.find((c) => c.id === id)!.doodle;
for (const ai of ["doodle-practice", "doodle-l1-teacher"]) {
  const pack = getPack(ai)!;
  const ex = pack.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
  const say = (d: Parameters<typeof rasterize>[0]) => classify(ex, ["circle", "triangle"], rasterize(d), 1)?.classId;
  test(`${ai}: the upside-down and pointing-left triangles fool it`, () => {
    assert.equal(say(card("trick-upside-down")), "circle");
    assert.equal(say(card("trick-pointing-left")), "circle");
  });
  test(`${ai}: the tall thin triangle does NOT fool it (it still points up)`, () => {
    assert.equal(say(card("trick-tall-thin")), "triangle");
  });
}
