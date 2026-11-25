/**
 * Finds Lesson 3's NEW drawings: real pack drawings the practice picture AI (doodle-l1-teacher,
 * k = 1) names correctly with a clear gap (>= 0.08), that NO Lesson 1 or 2 screen shows. Lesson 3
 * must not show a drawing it gets wrong for a reason Lesson 4 teaches (turned, moved, bigger), so
 * only right answers are listed. Run: cd api && node --import tsx ../scripts/m8l3-search.mts
 */
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize } from "../client/src/lib/trainer/raster";
import { getPack, PACKS } from "../client/src/lib/trainer/packs";

const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (px: Float32Array, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], px, 1)!.nearestSim ?? 0));
// every pack drawing a Lesson 1 or 2 screen shows (m8l1Activities, m8l2Activities, the two builders, L1/L2 diagrams)
const used = new Set([
  "doodle-l7-delivery/delivery-circle", "doodle-l1-name-check/l1n-namer-triangle", "doodle-l9-friend/sam-circle", "doodle-l9-friend/sam-sideways",
  "doodle-l4-tricks/trick-upside-down", "doodle-l1-name-check/l1n-debug-lumpy-circle", "doodle-l7-delivery/delivery-triangle", "doodle-l1-tray/l1tray-triangle-1",
  ...[1, 2, 3, 4].flatMap((n) => [`doodle-practice/practice-circle-${n}`, `doodle-practice/practice-triangle-${n}`]),
]);
const skip = /trick|silly|sneaky|gap|tiny|colou?r|down|left|sideways|kind-|visitor/;
const rows: string[] = [];
for (const pack of Object.values(PACKS as Record<string, { id: string; cards: { id: string; classId: string; doodle: never }[] }>)) {
  if (pack.id === "doodle-l1-teacher") continue;
  for (const c of pack.cards) {
    const ref = `${pack.id}/${c.id}`;
    if ((c.classId !== "circle" && c.classId !== "triangle") || used.has(ref) || skip.test(ref)) continue;
    const px = rasterize(c.doodle);
    const v = classify(ex, ["circle", "triangle"], px, 1)!;
    const gap = Math.abs(sim(px, "circle") - sim(px, "triangle"));
    if (v.classId === c.classId && gap >= 0.08) rows.push(`${gap.toFixed(3)}  ${c.classId.padEnd(8)} ${ref}  nearest ${v.nearestId}`);
  }
}
console.log(rows.sort().reverse().join("\n"));
