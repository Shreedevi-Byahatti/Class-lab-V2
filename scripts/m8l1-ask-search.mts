/**
 * Finds the three drawings for Lesson 1's "Ask the picture AI" board: real pack drawings the
 * prepared picture AI (doodle-l1-teacher, k = 1) names correctly with a clear gap (>= 0.05), that
 * no other Lesson 1 screen uses. Run: cd api && node --import tsx ../scripts/m8l1-ask-search.mts
 */
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize } from "../client/src/lib/trainer/raster";
import { getPack, PACKS } from "../client/src/lib/trainer/packs";
import { askPictureAI } from "../client/src/lib/doodle/m8l1Activities";

const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (px: Float32Array, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], px, 1)!.nearestSim ?? 0));
const used = new Set(["doodle-l1-tray/l1tray-circle-1", "doodle-l1-name-check/l1n-guest-triangle", "doodle-l4-tricks/trick-upside-down", "doodle-l1-teacher"]);
const rows: string[] = [];
for (const pack of Object.values(PACKS as Record<string, { id: string; cards: { id: string; classId: string; doodle: never }[] }>)) {
  if (pack.id === "doodle-l1-teacher") continue;
  for (const c of pack.cards) {
    if (c.classId !== "circle" && c.classId !== "triangle") continue;
    const ref = `${pack.id}/${c.id}`;
    if (used.has(ref)) continue;
    const px = rasterize(c.doodle);
    const said = askPictureAI(c.doodle);
    const gap = Math.abs(sim(px, "circle") - sim(px, "triangle"));
    if (said === c.classId && gap >= 0.08) rows.push(`${gap.toFixed(3)}  ${c.classId.padEnd(8)} ${ref}`);
  }
}
console.log(rows.sort().reverse().slice(0, 40).join("\n"));
