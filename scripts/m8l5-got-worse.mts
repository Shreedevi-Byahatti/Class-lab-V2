/**
 * Lesson 5 truth check (G6-8 L5 critique P2-1): can Teach make a drawing it got right go WRONG?
 * Practice picture AI + ONE small circle example (a child whose trick was a small circle): which
 * triangles it got right now say Circle, and with what margin before and after (only a clear
 * margin, >= 0.05 both times, may be printed on a slide). Small sizes stay >= tooSmall's 0.25.
 * Run: cd api && node --import tsx ../scripts/m8l5-got-worse.mts
 */
import { embed } from "../client/src/lib/trainer/engine";
import { getPack } from "../client/src/lib/trainer/packs";
import { rasterize, type Doodle } from "../client/src/lib/trainer/raster";
import { packCardRef } from "../client/src/lib/doodle/liveMatch";
import { askAI, practicePictureAI, type PictureAI } from "../client/src/lib/doodle/m8l3Activities";
import { practiceAfter } from "../client/src/lib/doodle/m8l5Activities";

const fit = (d: Doodle, share: number): Doodle => {
  const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  return d.map((st) => st.map(([x, y]) => [0.5 - share / 2 + ((x - x0) / s) * share, 0.5 - share / 2 + ((y - y0) / s) * share] as [number, number]));
};
const margin = (ai: PictureAI, px: Float32Array, name: string) => {
  const f = embed(px);
  const best = (n: string) => Math.max(...ai.examples.filter((e) => e.name === n).map((e) => e.ex.feat.reduce((s, v, i) => s + v * f[i], 0)));
  return best(name) - best(name === "circle" ? "triangle" : "circle");
};
const ai = practicePictureAI();
const rows: string[] = [];
for (const cref of ["doodle-l1-name-check/l1n-intro-circle", "doodle-l1-tray/l1tray-circle-1", "doodle-l1-name-check/l1n-namer-circle"]) {
  for (const cs of [0.26, 0.28, 0.3, 0.33]) {
    const after = practiceAfter({ px: rasterize(fit(packCardRef(cref)!.doodle as Doodle, cs)), name: "circle", id: "small-circle" });
    for (const pack of ["doodle-l1-tray", "doodle-l1-name-check", "doodle-l4-tricks", "doodle-practice"]) {
      for (const c of getPack(pack)!.cards.filter((x) => x.classId === "triangle")) {
        for (const ts of [0.26, 0.28, 0.3, 0.33, 0.36]) {
          const px = rasterize(fit(c.doodle as Doodle, ts));
          if (askAI(ai, px)!.says !== "triangle" || askAI(after, px)!.says !== "circle") continue;
          const mb = margin(ai, px, "triangle"), ma = margin(after, px, "circle");
          if (mb >= 0.05 && ma >= 0.05) rows.push(`${Math.min(mb, ma).toFixed(3)}  example ${cref}@${cs}  drawing ${pack}/${c.id}@${ts}  before ${mb.toFixed(3)} after ${ma.toFixed(3)}`);
        }
      }
    }
  }
}
rows.sort().reverse();
console.log(rows.length ? rows.slice(0, 10).join("\n") : "no clear-margin got-worse case");
