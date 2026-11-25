/**
 * Lesson 4 truth check (G6-8 L4 critique P1): a SMALL circle can fool the practice picture AI,
 * because the box's stretch fattens its line. Prints what it says for each L1 circle card scaled
 * to an ink share of the paper, centred. Run: cd api && node --import tsx ../scripts/m8l4-small-circle.mts
 */
import { getPack } from "../client/src/lib/trainer/packs";
import type { Doodle } from "../client/src/lib/trainer/raster";
import { practicePictureAI } from "../client/src/lib/doodle/m8l3Activities";
import { askDoodle } from "../client/src/lib/doodle/m8l4Activities";

const ai = practicePictureAI();
const fit = (d: Doodle, share: number): Doodle => {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  return d.map((st) => st.map(([x, y]) => [0.5 - share / 2 + ((x - x0) / s) * share, 0.5 - share / 2 + ((y - y0) / s) * share] as [number, number]));
};
for (const pack of ["doodle-l1-name-check", "doodle-l1-tray"]) {
  for (const c of getPack(pack)!.cards.filter((x) => x.classId === "circle")) {
    console.log(`${pack}/${c.id}`.padEnd(44), [0.6, 0.4, 0.3, 0.2].map((s) => `${s}:${askDoodle(ai, fit(c.doodle as Doodle, s))!.says}`).join("  "));
  }
}
