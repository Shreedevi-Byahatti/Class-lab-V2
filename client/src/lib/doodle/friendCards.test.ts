/** Lesson 9's premise, proven: Sam's sideways triangle fools a typical AI (even
 *  one that learned Lesson 5's upside-down kinds), Sam's other two drawings do
 *  not, and teaching the sideways one fixes it without breaking a circle. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const ex = (ids: string[]) => ids.flatMap((id) => getPack(id)!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack")));
const sam = getPack("doodle-l9-friend")!.cards;
const say = (e: ReturnType<typeof ex>, d: (typeof sam)[number]["doodle"]) => classify(e, ["circle", "triangle"], rasterize(d), 1)?.classId;

for (const [name, ids] of Object.entries({ "Concy's practice AI": ["doodle-practice"], "Concy's Lesson 1 AI": ["doodle-l1-teacher"], "an AI taught Lesson 5's new kind": ["doodle-practice", "doodle-l5-kinds"] })) {
  test(`${name}: only Sam's sideways triangle fools it`, () => {
    const e = ex(ids);
    for (const c of sam) assert.equal(say(e, c.doodle) === c.classId, c.id !== "sam-sideways", c.id);
  });
  test(`${name}: with the sideways triangle taught in the triangle tray, all of Sam's drawings are right and no circle breaks`, () => {
    const sideways = sam.find((c) => c.id === "sam-sideways")!;
    const e = [...ex(ids), makeExample("sam-sideways-train", "triangle", rasterize(sideways.doodle), "pack")];
    for (const c of sam) assert.equal(say(e, c.doodle), c.classId, c.id);
    for (const id of ids) for (const c of getPack(id)!.cards.filter((x) => x.classId === "circle")) assert.equal(say(e, c.doodle), "circle", c.id);
  });
}
