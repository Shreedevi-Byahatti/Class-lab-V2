/**
 * Does Lesson 1's picture AI (doodle-l1-teacher, k = 1) ever call a real CIRCLE "Triangle"?
 * Every real mistake on Lesson 1's screens so far is a triangle called Circle, so a child could
 * learn "it gets triangles wrong". This looks for kid-hand circles it really names Triangle, with
 * a clear gap (>= 0.05), so one board can show the other direction.
 * Run: cd api && node --import tsx ../scripts/m8l1-circle-wrong-search.mts
 */
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize, vary } from "../client/src/lib/trainer/raster";
import { DOODLE_SHAPES, getPack } from "../client/src/lib/trainer/packs";

const { CIRCLE, KID_HAND } = DOODLE_SHAPES;
const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (px: Float32Array, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], px, 1)!.nearestSim ?? 0));
const hands = { KID_HAND, wobbly: { ...KID_HAND, jitter: 0.07 }, squashed: { ...KID_HAND, scale: [0.55, 1] as [number, number] }, flat: { ...KID_HAND, scale: [1, 0.55] as [number, number] } };
const rows: string[] = [];
for (const [hand, opts] of Object.entries(hands)) {
  for (let seed = 5000; seed < 6500; seed++) {
    const px = rasterize(vary(CIRCLE, seed, opts as typeof KID_HAND));
    const v = classify(ex, ["circle", "triangle"], px, 1)!;
    const gap = Math.abs(sim(px, "circle") - sim(px, "triangle"));
    if (v.classId === "triangle" && gap >= 0.05) rows.push(`${gap.toFixed(3)}  ${hand} seed ${seed}`);
  }
}
console.log(rows.sort().reverse().slice(0, 15).join("\n") || "none");
