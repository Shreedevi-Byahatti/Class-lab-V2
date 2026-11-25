/**
 * Lesson 3 drawings: how alike each is to its most alike example of the practice picture AI
 * (doodle-l1-teacher, k = 1). A "new" drawing must be clearly new (nearest < 0.95); the sort's
 * look-alike B must be very alike but NOT the same drawing. Also finds a seeded kid-hand triangle
 * for the friend's one fair test: answered right, clear gap, clearly new.
 * Run: cd api && node --import tsx ../scripts/m8l3-newness.mts
 */
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize, vary } from "../client/src/lib/trainer/raster";
import { DOODLE_SHAPES, getPack } from "../client/src/lib/trainer/packs";
import { packCardRef } from "../client/src/lib/doodle/liveMatch";

const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (px: Float32Array, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], px, 1)!.nearestSim ?? 0));
const report = (label: string, px: Float32Array) => {
  const v = classify(ex, ["circle", "triangle"], px, 1)!;
  return `${label.padEnd(44)} says ${v.classId.padEnd(8)} nearest ${String(v.nearestId).padEnd(18)} sim ${(v.nearestSim ?? 0).toFixed(3)}  gap ${Math.abs(sim(px, "circle") - sim(px, "triangle")).toFixed(3)}`;
};
for (const r of ["doodle-l1-tray/l1tray-circle-1", "doodle-l1-name-check/l1n-intro-circle", "doodle-l1-name-check/l1n-namer-circle", "doodle-l1-name-check/l1n-find-triangle", "doodle-l1-name-check/l1n-guest-triangle"])
  console.log(report(r, rasterize(packCardRef(r)!.doodle)));
const { TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const seeds: string[] = [];
for (let s = 3300; s < 3700 && seeds.length < 5; s++) {
  const px = rasterize(vary(TRIANGLE, s, KID_HAND));
  const v = classify(ex, ["circle", "triangle"], px, 1)!;
  const gap = Math.abs(sim(px, "circle") - sim(px, "triangle"));
  if (v.classId === "triangle" && gap >= 0.12 && (v.nearestSim ?? 1) < 0.93) seeds.push(report(`triangle seed ${s}`, px));
}
console.log(seeds.join("\n"));
