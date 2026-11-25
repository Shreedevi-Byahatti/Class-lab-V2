/**
 * Lesson 4 facts on the practice picture AI (doodle-l1-teacher, k = 1): what it says for each
 * trick-pack drawing and for one base triangle made small, big, moved, tall-thin and turned; the
 * gap (so no slide prints a near tie); and how alike each one's picture BOX is to the base
 * triangle's box (cosine of embed()), which is what "same in its box" means.
 * Run: cd api && node --import tsx ../scripts/m8l4-search.mts
 */
import { classify, embed, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize, type Doodle } from "../client/src/lib/trainer/raster";
import { getPack } from "../client/src/lib/trainer/packs";
import { packCardRef } from "../client/src/lib/doodle/liveMatch";

const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (px: Float32Array, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], px, 1)!.nearestSim ?? 0));
const cos = (a: Float32Array, b: Float32Array) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / Math.sqrt(x * y); };
const row = (label: string, d: Doodle, base?: Float32Array) => {
  const px = rasterize(d); const v = classify(ex, ["circle", "triangle"], px, 1)!;
  const gap = Math.abs(sim(px, "circle") - sim(px, "triangle"));
  console.log(`${label.padEnd(34)} says ${v.classId.padEnd(8)} via ${String(v.nearestId).padEnd(18)} gap ${gap.toFixed(3)}${base ? `  box-alike ${cos(embed(px), base).toFixed(3)}` : ""}`);
};
console.log("── trick pack");
for (const c of getPack("doodle-l4-tricks")!.cards) row(`${c.id} (${c.classId})`, c.doodle as Doodle);
const base = packCardRef("doodle-l1-name-check/l1n-find-triangle")!.doodle as Doodle;
const map = (d: Doodle, f: (p: [number, number]) => [number, number]) => d.map((s) => s.map((p) => f(p as [number, number])));
const B = embed(rasterize(base));
console.log("── one triangle, changed (base = l1n-find-triangle)");
row("base", base, B);
const xs = base.flat().map((p) => p[0]), ys = base.flat().map((p) => p[1]);
console.log(`base bbox x ${Math.min(...xs).toFixed(2)}..${Math.max(...xs).toFixed(2)}  y ${Math.min(...ys).toFixed(2)}..${Math.max(...ys).toFixed(2)}`);
const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
row("big (fills the paper)", map(base, ([x, y]) => [0.04 + ((x - bx0) / (bx1 - bx0)) * 0.92, 0.04 + ((y - by0) / (by1 - by0)) * 0.92]), B);
row("moved (small, top right)", map(base, ([x, y]) => [0.55 + x * 0.4, 0.05 + y * 0.4]), B);
row("small (40%, middle)", map(base, ([x, y]) => [0.3 + x * 0.4, 0.3 + y * 0.4]), B);
row("small in a corner", map(base, ([x, y]) => [0.05 + x * 0.35, 0.05 + y * 0.35]), B);
row("moved right", map(base, ([x, y]) => [Math.min(0.98, 0.35 + x * 0.6), 0.2 + y * 0.6]), B);
row("tall and thin", map(base, ([x, y]) => [0.38 + (x - 0.5) * 0.3 + 0.12, y]), B);
row("upside down", map(base, ([x, y]) => [x, 1 - y]), B);
row("on its side (left)", map(base, ([x, y]) => [y, x]), B);
row("on its side (right)", map(base, ([x, y]) => [1 - y, x]), B);
