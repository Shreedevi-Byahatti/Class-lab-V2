/**
 * Finds the drawings for Lesson 2's "What does a wrong name do?" board: a NEW triangle the
 * prepared picture AI (doodle-l1-teacher, k = 1) names Triangle, and a WRONG example (another
 * hand-drawn triangle, named Circle) that, once added to its examples, makes it say Circle for that
 * same new triangle. Both answers must be clear (gap >= 0.08), before and after; fixing the name
 * (the same drawing named Triangle) must bring Triangle back. Neither drawing is on another
 * Lesson 1 or 2 screen: the new one is a pack drawing no screen uses, the wrong one is a kid-hand
 * variation of the plain triangle (seeded, so it never changes).
 * Run: cd api && node --import tsx ../scripts/m8l2-wrong-demo-search.mts
 */
import { classify, makeExample, type Example } from "../client/src/lib/trainer/engine";
import { rasterize, vary } from "../client/src/lib/trainer/raster";
import { DOODLE_SHAPES, getPack, PACKS } from "../client/src/lib/trainer/packs";

const { TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const base = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (ex: Example[], px: Float32Array, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], px, 1)!.nearestSim ?? 0));
const answer = (ex: Example[], px: Float32Array) => {
  const v = classify(ex, ["circle", "triangle"], px, 1)!;
  return { says: v.classId, gap: Math.abs(sim(ex, px, "circle") - sim(ex, px, "triangle")) };
};
// drawings Lessons 1 and 2 already show (slides, boards, debug)
const used = new Set([
  "doodle-l7-delivery/delivery-circle", "doodle-l1-name-check/l1n-namer-triangle", "doodle-l9-friend/sam-circle", "doodle-l9-friend/sam-sideways",
  "doodle-l4-tricks/trick-upside-down", "doodle-l7-delivery/delivery-triangle", "doodle-l1-name-check/l1n-debug-lumpy-circle",
]);
const rows: string[] = [];
for (const pack of Object.values(PACKS as Record<string, { id: string; cards: { id: string; classId: string; doodle: never }[] }>)) {
  if (pack.id === "doodle-l1-teacher" || pack.id === "doodle-practice") continue;
  for (const c of pack.cards) {
    const ref = `${pack.id}/${c.id}`;
    if (c.classId !== "triangle" || used.has(ref) || /trick|silly|sneaky|gap|tiny|colou?r/.test(ref)) continue;
    const px = rasterize(c.doodle);
    const before = answer(base, px);
    if (before.says !== "triangle" || before.gap < 0.08) continue;
    for (let seed = 7000; seed < 7400; seed++) {
      const w = rasterize(vary(TRIANGLE, seed, KID_HAND));
      const after = answer([...base, makeExample("wrong", "circle", w, "child")], px);
      const fixed = answer([...base, makeExample("fixed", "triangle", w, "child")], px);
      if (after.says === "circle" && after.gap >= 0.08 && fixed.says === "triangle")
        rows.push(`${Math.min(before.gap, after.gap).toFixed(3)}  new ${ref}  wrong seed ${seed}  (before ${before.gap.toFixed(3)}, after ${after.gap.toFixed(3)})`);
    }
  }
}
console.log(rows.sort().reverse().slice(0, 12).join("\n") || "none");
