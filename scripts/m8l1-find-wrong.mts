// Which pack drawings does the Lesson 1 picture AI (doodle-l1-teacher, k = 1) really get wrong?
// Prints every wrong answer with its gap, so a slide only uses clear (gap >= 0.05) results.
// Run: pnpm -F @class-lab/api exec tsx ../scripts/m8l1-find-wrong.mts
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize } from "../client/src/lib/trainer/raster";
import { getPack, PACKS } from "../client/src/lib/trainer/packs";

const ai = getPack("doodle-l1-teacher")!;
const ex = ai.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (d: any, name: string) =>
  Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));
const packs = Array.isArray(PACKS) ? PACKS : Object.values(PACKS as any);
for (const p of packs as any[]) {
  for (const c of p.cards ?? []) {
    if (!["circle", "triangle"].includes(c.classId)) continue;
    const v = classify(ex, ["circle", "triangle"], rasterize(c.doodle), 1)!;
    const gap = Math.abs(sim(c.doodle, "circle") - sim(c.doodle, "triangle"));
    if (v.classId !== c.classId) console.log(`WRONG ${p.id}/${c.id} drawn=${c.classId} says=${v.classId} gap=${gap.toFixed(3)} tag=${c.tag ?? ""}`);
  }
}
