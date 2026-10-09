/** A Lesson 8 block step starts from the child's plan and keeps earlier work. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasHatFor, worldSeed } from "./worldSeed";
import type { WorldPlan } from "./types";

const plan: WorldPlan = { at: 1, a: { classId: "circle", world: "garden", action: "flower-bloom" }, b: { classId: "triangle", world: "space", action: "rocket-launch" } } as WorldPlan;
const top = (ws: ReturnType<typeof worldSeed>) => ws.blocks!.blocks;

test("the first block step: a ⭕ hat, with the plan's world and action loose beside it", () => {
  const ws = worldSeed({ add: "circle", plan });
  assert.deepEqual(top(ws).map((b) => [b.type, b.fields]), [
    ["doodle_when_checked", { LABEL: "circle" }],
    ["world_open", { WORLD: "garden" }],
    ["world_play", { ACTION: "flower-bloom" }],
  ]);
  assert.equal(top(ws)[0].inputs, undefined, "nothing is snapped in for them");
});

test("the second block step keeps the ⭕ blocks exactly and adds the 🔺 hat below", () => {
  const built = { blocks: { languageVersion: 0, blocks: [{ type: "doodle_when_checked", x: 20, y: 20, fields: { LABEL: "circle" }, inputs: { DO: { block: { type: "world_open", fields: { WORLD: "garden" }, next: { block: { type: "world_play", fields: { ACTION: "flower-bloom" } } } } } } }] } };
  const ws = worldSeed({ carried: built, add: "triangle", plan });
  assert.deepEqual(top(ws)[0], built.blocks.blocks[0], "rule one is carried as it was");
  assert.equal(top(ws)[1].fields?.LABEL, "triangle");
  assert.ok((top(ws)[1].y ?? 0) > 20, "placed below rule one");
  assert.deepEqual(top(ws).slice(2).map((b) => b.fields), [{ WORLD: "space" }, { ACTION: "rocket-launch" }]);
});

test("the live step carries both rules and adds nothing", () => {
  const both = worldSeed({ carried: worldSeed({ add: "circle", plan }), add: "triangle", plan });
  const live = worldSeed({ carried: both });
  assert.deepEqual(live, both);
  assert.ok(hasHatFor(live, "circle") && hasHatFor(live, "triangle"));
});

test("a hat that is already there is not added twice", () => {
  const once = worldSeed({ add: "circle", plan });
  assert.equal(top(worldSeed({ carried: once, add: "circle", plan })).length, top(once).length);
});

test("no plan yet: the hat alone, never a crash", () => {
  assert.deepEqual(top(worldSeed({ add: "circle", plan: null })).map((b) => b.type), ["doodle_when_checked"]);
});
