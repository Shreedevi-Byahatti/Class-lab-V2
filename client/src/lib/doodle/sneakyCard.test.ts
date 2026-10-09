/** Lesson 6's sneaky card does what the lesson says: one triangle in the ⭕ tray
 *  makes silly guesses, and moving it back fixes them (no assumed premise). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const trays = getPack("doodle-l6-sneaky")!.cards;
const silly = getPack("doodle-l6-silly")!.cards;
const examples = (sneakyIn: string) => trays.map((c) => makeExample(c.id, c.tag === "sneaky" ? sneakyIn : c.classId, rasterize(c.doodle), "pack"));
const say = (ex: ReturnType<typeof examples>, d: Parameters<typeof rasterize>[0]) => classify(ex, ["circle", "triangle"], rasterize(d), 1)?.classId;

test("with the sneaky triangle in the circle tray, all three drawings get silly guesses", () => {
  for (const c of silly) assert.equal(say(examples("circle"), c.doodle), "circle", c.id);
});
test("moved to the triangle tray, all three are right", () => {
  for (const c of silly) assert.equal(say(examples("triangle"), c.doodle), "triangle", c.id);
});
test("the trays' own circles stay circles either way", () => {
  for (const c of trays.filter((x) => x.classId === "circle" && x.tag !== "sneaky")) assert.equal(say(examples("triangle"), c.doodle), "circle");
});
