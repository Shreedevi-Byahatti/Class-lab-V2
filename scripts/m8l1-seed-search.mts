// Finds generated practice drawings whose REAL picture-AI answer (doodle-l1-teacher, k = 1) is clear
// (gap >= 0.05), for the Lesson 1 "check the answers" activity. Exploration only; the chosen seeds are
// pinned by client/src/lib/doodle/m8l1Activities.test.ts.
// Run: pnpm -F @class-lab/api exec tsx ../scripts/m8l1-seed-search.mts
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize, vary, type Doodle } from "../client/src/lib/trainer/raster";
import { getPack, DOODLE_SHAPES } from "../client/src/lib/trainer/packs";

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (d: Doodle, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));
const flip = (d: Doodle): Doodle => d.map((s) => s.map(([x, y]) => [1 - x, 1 - y] as [number, number]));
const kinds: Record<string, (seed: number) => Doodle> = {
  circle: (s) => vary(CIRCLE, s, KID_HAND),
  triangle: (s) => vary(TRIANGLE, s, KID_HAND),
  "upside-down": (s) => flip(vary(TRIANGLE, s, KID_HAND)),
};
for (const [kind, make] of Object.entries(kinds)) {
  for (let seed = 5101; seed < 5131; seed++) {
    const d = make(seed);
    const v = classify(ex, ["circle", "triangle"], rasterize(d), 1)!;
    const gap = Math.abs(sim(d, "circle") - sim(d, "triangle"));
    if (gap >= 0.08) console.log(kind, seed, "says", v.classId, "gap", gap.toFixed(3));
  }
}
