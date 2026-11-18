/**
 * Teach the Machine Lesson 6 ("Can an example mislead it?"): search for the lesson's data on the REAL engine.
 *
 * Wanted, on the practice picture AI the child already knows (doodle-l1-teacher, 6 examples, k = 1):
 *   - ONE wrong example: a triangle drawing named Circle;
 *   - THREE new triangles. Before the wrong example: all three say Triangle. With it: EXACTLY ONE says Circle, and its
 *     most alike example is the wrong one. Fixed (the same drawing named Triangle): all three say Triangle again.
 *   - Every answer clear (the winning example is at least GAP nearer than the best example of the other name), so a
 *     redraw-level wobble cannot flip the lesson.
 *   - The flipped one should LOOK most like the wrong example (a child can predict it): its similarity to the wrong
 *     example is high, and the two that stay are visibly less like it.
 *
 *   pnpm -F @class-lab/api exec node --import tsx ../scripts/m8l6-reach-search.mts
 */
import { classify, makeExample } from "../client/src/lib/trainer/engine";
import { rasterize, vary } from "../client/src/lib/trainer/raster";
import { DOODLE_SHAPES, getPack, packExample } from "../client/src/lib/trainer/packs";

const { TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const GAP = 0.03;
const base = getPack("doodle-l1-teacher")!.cards.map(packExample);
const names = ["circle", "triangle"];
const sim = (ex: ReturnType<typeof makeExample>, px: Float32Array) => classify([ex], [ex.classId], px, 1)?.nearestSim ?? 0;
const answer = (ex: ReturnType<typeof makeExample>[], px: Float32Array) => {
  const v = classify(ex, names, px, 1)!;
  const best = (c: string) => Math.max(...ex.filter((e) => e.classId === c).map((e) => sim(e, px)));
  return { says: v.classId, nearest: v.nearestId!, gap: Math.abs(best("circle") - best("triangle")) };
};

type Hit = { wrongSeed: number; tests: number[]; flipped: number; score: number; detail: string };
const hits: Hit[] = [];
const testPool = Array.from({ length: 160 }, (_, i) => 66001 + i).map((seed) => ({ seed, px: rasterize(vary(TRIANGLE, seed, KID_HAND)) }));
// before: each new triangle must say Triangle clearly on the practice AI as the child knows it
const okBefore = testPool.filter((t) => { const a = answer(base, t.px); return a.says === "triangle" && a.gap >= GAP; });

for (let w = 0; w < 120; w++) {
  const wrongSeed = 66601 + w;
  const wrongPx = rasterize(vary(TRIANGLE, wrongSeed, KID_HAND));
  const wrong = makeExample("l6-wrong", "circle", wrongPx, "pack");
  const fixed = makeExample("l6-wrong", "triangle", wrongPx, "pack");
  const withWrong = [...base, wrong], withFix = [...base, fixed];
  const flips: typeof okBefore = [], stays: typeof okBefore = [];
  for (const t of okBefore) {
    const a = answer(withWrong, t.px), f = answer(withFix, t.px);
    if (f.says !== "triangle" || f.gap < GAP) continue;
    if (a.says === "circle" && a.nearest === "l6-wrong" && a.gap >= GAP) flips.push(t);
    else if (a.says === "triangle" && a.nearest !== "l6-wrong" && a.gap >= GAP) stays.push(t);
  }
  if (!flips.length || stays.length < 2) continue;
  // best set: the flip most like the wrong example, the two stays least like it
  const f = flips.map((t) => ({ t, s: sim(wrong, t.px) })).sort((a, b) => b.s - a.s)[0];
  const st = stays.map((t) => ({ t, s: sim(wrong, t.px) })).sort((a, b) => a.s - b.s).slice(0, 2);
  const score = f.s - Math.max(...st.map((x) => x.s));
  hits.push({ wrongSeed, tests: [st[0].t.seed, f.t.seed, st[1].t.seed], flipped: f.t.seed, score, detail: `flip sim ${f.s.toFixed(3)} · stay sims ${st.map((x) => x.s.toFixed(3)).join(", ")}` });
}
hits.sort((a, b) => b.score - a.score);
console.log(`new triangles that say Triangle clearly before: ${okBefore.length}/${testPool.length}; wrong examples with a 1-of-3 set: ${hits.length}/120`);
for (const h of hits.slice(0, 8)) console.log(`wrong ${h.wrongSeed} · tests ${h.tests.join(", ")} (flips ${h.flipped}) · separation ${h.score.toFixed(3)} · ${h.detail}`);
