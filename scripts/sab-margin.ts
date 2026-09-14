/** Margin check: can an imperfect trace (same strokes, thicker pen) beat the
 *  nearest seed card for each tray card? Both sides on classify()'s scale. */
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { PACKS, packExample } from "../client/src/lib/trainer/packs";
import { rasterize } from "../client/src/lib/trainer/raster";
const perClass: Record<string, number> = {};
const seedCards = PACKS["blip-l2-crate"].cards.filter((c) => (perClass[c.classId] = (perClass[c.classId] ?? 0) + 1) <= 3);
console.log("seed:", seedCards.map((c) => c.id).join(","));
const seed = seedCards.map(packExample);
const tray = PACKS["blip-l2-tray"].cards;
const classIds = ["rocket", "robot", "donut"];
tray.forEach((c, i) => {
  const px = rasterize(c.doodle);
  const vSeed = classify(seed, classIds, px, 1)!;
  const original = makeExample("orig", c.classId, px, "pack");
  const trace = rasterize(c.doodle, 2.3);
  const vTrace = classify([original], [c.classId], trace, 1)!;
  console.log(`${i} ${c.id.padEnd(16)} ${c.classId.padEnd(7)} nearestSeed=${vSeed.confidence.toFixed(3)} traceVsOrig=${vTrace.confidence.toFixed(3)} margin=${(vTrace.confidence - vSeed.confidence).toFixed(3)}`);
});
