/** Draw Lesson 6 reach candidates (the wrong example + 3 new triangles) on one PNG sheet, to check them by eye.
 *   pnpm -F @class-lab/api exec node --import tsx ../scripts/m8l6-reach-render.mts <out.png> <wrong>:<t1>,<t2>,<t3> ... */
import { createRequire } from "node:module";
import { vary } from "../client/src/lib/trainer/raster";
import { DOODLE_SHAPES, getPack } from "../client/src/lib/trainer/packs";
const require = createRequire(import.meta.url);
const sharp = require("../node_modules/.pnpm/node_modules/sharp");
const { TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const [out, ...sets] = process.argv.slice(2);
const S = 150, G = 14;
type D = [number, number][][];
const path = (d: D, x: number, y: number, col: string) => d.map((s) => `<polyline fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" points="${s.map(([a, b]) => `${(x + a * S).toFixed(1)},${(y + b * S).toFixed(1)}`).join(" ")}"/>`).join("");
let body = "", y = 10;
const base = getPack("doodle-l1-teacher")!.cards;
body += `<text x="10" y="${y + 16}" font-family="Arial" font-size="16">practice picture AI examples</text>`;
base.forEach((c, i) => { body += `<rect x="${10 + i * (S + G)}" y="${y + 24}" width="${S}" height="${S}" fill="#fff" stroke="#ccc"/>` + path(c.doodle as D, 10 + i * (S + G), y + 24, "#333") + `<text x="${14 + i * (S + G)}" y="${y + 24 + S - 6}" font-family="Arial" font-size="13">${c.classId}</text>`; });
y += S + 50;
for (const set of sets) {
  const [w, ts] = set.split(":"); const tests = ts.split(",").map(Number);
  body += `<text x="10" y="${y + 16}" font-family="Arial" font-size="16">wrong ${w} (named Circle, red) | new: ${tests.join(", ")}</text>`;
  [Number(w), ...tests].forEach((seed, i) => { const x = 10 + i * (S + G) + (i ? 40 : 0); body += `<rect x="${x}" y="${y + 24}" width="${S}" height="${S}" fill="${i ? "#fff" : "#fdeaea"}" stroke="#ccc"/>` + path(vary(TRIANGLE, seed, KID_HAND) as D, x, y + 24, i ? "#1d4ed8" : "#b91c1c"); });
  y += S + 50;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${10 + 6 * (S + G) + 40}" height="${y}"><rect width="100%" height="100%" fill="#faf7f2"/>${body}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(out);
console.log("wrote", out);
