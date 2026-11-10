/** Teach the Machine Lesson 7 deck ("What about things it was never taught?"):
 *  every picture-AI answer the slides print or name is real, on the prepared picture AI
 *  the deck shows (doodle-l1-teacher, k = 1), is not a near tie (gap >= 0.05), and has
 *  the two nearest scores the teacher notes quote (to 2 decimals). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, embed, makeExample, nearestSimilarity } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";

const ORDER = ["circle", "triangle"];
const GAP = 0.05;
const ai = getPack("doodle-l1-teacher")!;
const ex = ai.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const card = (pack: string, id: string) => getPack(pack)!.cards.find((c) => c.id === id)!;
const run = (pack: string, id: string) => {
  const c = card(pack, id);
  const v = classify(ex, ORDER, rasterize(c.doodle), 1)!;
  const feat = embed(rasterize(c.doodle));
  const near = Object.fromEntries(ORDER.map((n) => [n, nearestSimilarity(ex, n, feat)])) as Record<string, number>;
  return { says: v.classId, via: v.nearestId, near, gap: Math.abs(near.circle - near.triangle), trueName: c.classId };
};
const r2 = (x: number) => Math.round(x * 100) / 100;

type Case = { pack: string; id: string; where: string; says: string; via: string; circle: number; triangle: number; taught: boolean };
const cases: Case[] = [
  // printed: predict (reveal), why-a-name, teacher-first drawing 1; grade-2 C (not printed there)
  { pack: "doodle-l7-delivery", id: "delivery-star", where: "predict / why-a-name / teacher-first", says: "triangle", via: "l1teach-triangle-1", circle: 0.43, triangle: 0.63, taught: false },
  // printed: your-turn drawing 3
  { pack: "doodle-l7-delivery", id: "delivery-heart", where: "your-turn drawing 3", says: "circle", via: "l1teach-circle-1", circle: 0.58, triangle: 0.39, taught: false },
  // printed: your-turn drawing 2 (a taught name whose answer fits)
  { pack: "doodle-l7-delivery", id: "delivery-triangle", where: "your-turn drawing 2", says: "triangle", via: "l1teach-triangle-1", circle: 0.47, triangle: 0.92, taught: true },
  // teacher-only answer: check-1 (the children play the AI)
  { pack: "blip-l1-conveyor", id: "belt-heart-1", where: "check-1 (teacher-only)", says: "circle", via: "l1teach-circle-1", circle: 0.56, triangle: 0.38, taught: false },
  // not printed: grade-2 B (sort item)
  { pack: "doodle-l7-delivery", id: "delivery-circle", where: "grade-2 B (not printed)", says: "circle", via: "l1teach-circle-2", circle: 0.95, triangle: 0.44, taught: true },
];
for (const c of cases) {
  test(`doodle-l1-teacher: ${c.id} (${c.where}) says ${c.says} via ${c.via}, gap >= ${GAP}`, () => {
    const r = run(c.pack, c.id);
    assert.equal(ORDER.includes(r.trueName), c.taught, "taught / never-taught name");
    assert.equal(r.says, c.says);
    assert.equal(r.via, c.via);
    assert.equal(r2(r.near.circle), c.circle, "nearest Circle score");
    assert.equal(r2(r.near.triangle), c.triangle, "nearest Triangle score");
    assert.ok(r.gap >= GAP, `gap ${r.gap.toFixed(3)} < ${GAP}`);
  });
}

test("the grade-2 scribble (A) always gets one of its names, but it is a near tie: never print or predict it", () => {
  for (const p of ["doodle-l1-teacher", "doodle-practice"]) {
    const exP = getPack(p)!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
    const d = rasterize(card("hatch-l2-queue", "queue2-unclear").doodle);
    const v = classify(exP, ORDER, d, 1)!;
    assert.ok(ORDER.includes(v.classId));
    const f = embed(d);
    assert.ok(Math.abs(nearestSimilarity(exP, "circle", f) - nearestSimilarity(exP, "triangle", f)) < GAP, p);
  }
});
