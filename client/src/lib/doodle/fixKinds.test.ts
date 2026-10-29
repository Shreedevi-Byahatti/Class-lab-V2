/** Lesson 5's fix really fixes: two new-kind cards turn the L4 upside-down
 *  trick from ⭕ into 🔺 on an upright-only AI (no assumed premise). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const kinds = getPack("doodle-l5-kinds")!;
const trick = getPack("doodle-l4-tricks")!.cards.find((c) => c.id === "trick-upside-down")!.doodle;
for (const ai of ["doodle-practice", "doodle-l1-teacher"]) {
  const base = getPack(ai)!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
  const withKinds = [...base, ...kinds.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"))];
  const say = (ex: typeof base) => classify(ex, ["circle", "triangle"], rasterize(trick), 1)?.classId;
  test(`${ai}: before, the upside-down trick fools it; after two new-kind cards, it does not`, () => {
    assert.equal(say(base), "circle");
    assert.equal(say(withKinds), "triangle");
  });
  test(`${ai}: the new kind does not break circles`, () => {
    const circles = getPack(ai)!.cards.filter((c) => c.classId === "circle");
    for (const c of circles) assert.equal(classify(withKinds, ["circle", "triangle"], rasterize(c.doodle), 1)?.classId, "circle");
  });
}
