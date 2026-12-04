// Evidence for docs/curriculum-v2/ADDENDUM.md entry 1. Run from api/: node --import tsx ../docs/curriculum-v2/evidence/AI02-S05-squash-wobble.mts
// Does squashing or wobbling a drawing fool the prepared picture AIs (k = 1)? Held-out drawings only.
import { classify, makeExample } from "../../../client/src/lib/trainer/engine.ts";
import { rasterize, type Doodle } from "../../../client/src/lib/trainer/raster.ts";
import { getPack } from "../../../client/src/lib/trainer/packs.ts";

const squash = (d: Doodle, sx: number, sy: number): Doodle => d.map((s) => s.map(([x, y]) => [0.5 + (x - 0.5) * sx, 0.5 + (y - 0.5) * sy] as [number, number]));
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5;
const wobble = (d: Doodle, amp: number): Doodle => d.map((s) => {
  const out: [number, number][] = [];
  for (let i = 0; i < s.length - 1; i++) { const [x0, y0] = s[i], [x1, y1] = s[i + 1]; for (let t = 0; t < 1; t += 0.25) out.push([x0 + (x1 - x0) * t + rnd() * amp, y0 + (y1 - y0) * t + rnd() * amp]); }
  out.push(s[s.length - 1]); return out;
});
const variants: [string, (d: Doodle) => Doodle][] = [
  ["as drawn", (d) => d],
  ["squashed flat (height x0.35)", (d) => squash(d, 1, 0.35)],
  ["squashed thin (width x0.35)", (d) => squash(d, 0.35, 1)],
  ["wobbly (small)", (d) => wobble(d, 0.03)],
  ["wobbly (big)", (d) => wobble(d, 0.08)],
];
const pairs: [string, string][] = [["doodle-l1-teacher", "doodle-practice"], ["doodle-practice", "doodle-l1-teacher"], ["doodle-l1-teacher", "doodle-l1-tray"], ["doodle-practice", "doodle-l1-tray"]];
for (const [aiId, srcId] of pairs) {
  const ai = getPack(aiId)!; const src = getPack(srcId)!;
  const ex = ai.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
  const classes = ["circle", "triangle"];
  const tally: Record<string, [number, number]> = {};
  for (const c of src.cards.filter((c) => classes.includes(c.classId))) {
    for (const [name, f] of variants) {
      seed = 7;
      const r = classify(ex, classes, rasterize(f(c.doodle)), 1)!;
      const t = (tally[name] ??= [0, 0]); t[1]++; if (r.classId === c.classId) t[0]++;
    }
  }
  console.log(`AI ${aiId}, drawings from ${srcId}:`);
  for (const [name] of variants) console.log(`   ${name.padEnd(30)} right ${tally[name][0]}/${tally[name][1]}`);
}
