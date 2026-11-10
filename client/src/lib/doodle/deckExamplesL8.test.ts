/** Teach the Machine Lesson 8 deck ("What confuses it, and why?"): every picture-AI answer
 *  the slides or teacher notes print is pinned here on the real classifier (k = 1).
 *  Prepared drawings and prepared AIs only; no child's work. Printed answers must also
 *  clear the 0.05 near-tie gap (nearest example of each name). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

type Ex = ReturnType<typeof makeExample>;
const NAMES = ["circle", "triangle"];
const card = (pack: string, id: string) => {
  const c = getPack(pack)!.cards.find((x) => x.id === id);
  assert.ok(c, `${pack}/${id} exists`);
  return c!;
};
const aiFrom = (pack: string): Ex[] => getPack(pack)!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
/** Lesson 6's practice booth: the card tagged "sneaky" (a triangle) filed under `into`. */
const booth = (into: string): Ex[] =>
  getPack("doodle-l6-sneaky")!.cards.map((c) => makeExample(c.id, c.tag === "sneaky" ? into : c.classId, rasterize(c.doodle), "pack"));
function run(ex: Ex[], pack: string, id: string) {
  const r = rasterize(card(pack, id).doodle);
  const v = classify(ex, NAMES, r, 1)!;
  const best: Record<string, number> = {};
  for (const e of ex) {
    const s = classify([e], [e.classId], r, 1)!.nearestSim ?? 0;
    best[e.classId] = Math.max(best[e.classId] ?? -1, s);
  }
  return { says: v.classId, via: v.nearestId, gap: Math.abs(best.circle - best.triangle) };
}
const teacher = aiFrom("doodle-l1-teacher");
const practice = aiFrom("doodle-practice");

test("reason 1: the upside-down triangle is called Circle via l1teach-circle-2", () => {
  const r = run(teacher, "doodle-l4-tricks", "trick-upside-down");
  assert.deepEqual([r.says, r.via], ["circle", "l1teach-circle-2"]);
  assert.ok(r.gap >= 0.05, `gap ${r.gap}`);
});

test("hard-try: the tall thin triangle is a hard try that fits (Triangle via l1teach-triangle-3)", () => {
  const r = run(teacher, "doodle-l4-tricks", "trick-tall-thin");
  assert.deepEqual([r.says, r.via], ["triangle", "l1teach-triangle-3"]);
  assert.ok(r.gap >= 0.05, `gap ${r.gap}`);
});

test("reason 3 and the model entry: a star (a name never taught) still gets one of its names: Triangle", () => {
  assert.equal(card("doodle-l7-delivery", "delivery-star").classId, "neither");
  const r = run(teacher, "doodle-l7-delivery", "delivery-star");
  assert.deepEqual([r.says, r.via], ["triangle", "l1teach-triangle-1"]);
  assert.ok(r.gap >= 0.05, `gap ${r.gap}`);
});

test("reason 2: with the wrong-name example, a drawing like it gets the wrong name; one not like it does not", () => {
  const fooled = run(booth("circle"), "doodle-practice", "practice-triangle-3");
  assert.deepEqual([fooled.says, fooled.via], ["circle", "sneaky-card"]);
  assert.ok(fooled.gap >= 0.05, `gap ${fooled.gap}`);
  const notReached = run(booth("circle"), "doodle-practice", "practice-triangle-1");
  assert.deepEqual([notReached.says, notReached.via], ["triangle", "sneaky-triangle-2"]);
  assert.ok(notReached.gap >= 0.05, `gap ${notReached.gap}`);
});

test("reason 2 fix: with the name fixed, the same drawing is Triangle", () => {
  const r = run(booth("triangle"), "doodle-practice", "practice-triangle-3");
  assert.deepEqual([r.says, r.via], ["triangle", "sneaky-card"]);
});

test("g2-tiny: the same tiny circle gets two different names on two prepared AIs (near ties, notes only)", () => {
  const a = run(teacher, "doodle-l3-guest-tiny", "guest-tiny-1");
  const b = run(practice, "doodle-l3-guest-tiny", "guest-tiny-1");
  assert.equal(a.says, "triangle");
  assert.equal(b.says, "circle");
  // Both are near ties: that is why no tiny result's NAME is printed on a slide.
  assert.ok(a.gap < 0.05 && b.gap < 0.05, `gaps ${a.gap} ${b.gap}`);
});

test("check-reason: kind-down-2 on the picture AI from Lesson 1 is Circle via l1teach-circle-2 (reason 1)", () => {
  const r = run(teacher, "doodle-l5-kinds", "kind-down-2");
  assert.deepEqual([r.says, r.via], ["circle", "l1teach-circle-2"]);
  assert.ok(r.gap >= 0.05, `gap ${r.gap}`);
});

test("check-reason warning: on an AI that learned Lesson 5's one upside-down example, kind-down-2 says Triangle", () => {
  const k1 = card("doodle-l5-kinds", "kind-down-1");
  const repaired = [...teacher, makeExample(k1.id, k1.classId, rasterize(k1.doodle), "pack")];
  const r = run(repaired, "doodle-l5-kinds", "kind-down-2");
  assert.deepEqual([r.says, r.via], ["triangle", "kind-down-1"]);
});
