// Ask the real picture AI (client/src/lib/trainer/engine.ts) what it says, so a deck never prints an answer
// nobody ran. Run by lib/probe.mjs as: node --import tsx probe-engine.mts '<json request>' (cwd api/, where tsx lives).
// Prints one JSON object on stdout.
import { classify, embed, makeExample, nearestSimilarity } from "../../client/src/lib/trainer/engine.ts";
import { rasterize, type Doodle } from "../../client/src/lib/trainer/raster.ts";
import { PACKS, getPack } from "../../client/src/lib/trainer/packs.ts";

type Req = {
  list?: boolean;
  ai?: string[];                       // prepared AIs (pack ids) to ask; default both prepared AIs
  classes?: string[];                  // default: the AI pack's own names, in first-seen order
  drawings?: (string | { id?: string; doodle: Doodle })[]; // "pack/card", or your own strokes in 0..1
  transforms?: string[];               // default ["as drawn"]
  rename?: Record<string, string>;     // show the AI's names differently, e.g. {"circle":"Go","triangle":"Stop"}; the answers do not change
  teach?: { drawing: string | { doodle: Doodle }; name: string; transform?: string }[]; // extra examples taught to every AI asked, like a child's fix
  pen?: number;                         // stroke thickness for the drawings tested and taught; the child's pen is 1.9 (lib/doodle/strokes.ts), packs 1.4
  draw?: { drawing: string; transform?: string; size?: number }; // an <svg> of a real card, exactly as probed
};
/** The benchmark's rule for anything printed on a slide (EXAMPLES-BRIEF rule 3). */
const NEAR_TIE = 0.05;
const req: Req = JSON.parse(process.argv[2] || "{}");

if (req.list) {
  const packs = Object.values(PACKS).map((p) => {
    const counts: Record<string, number> = {};
    for (const c of p.cards) counts[c.classId] = (counts[c.classId] ?? 0) + 1;
    return { id: p.id, title: p.title, names: counts, cards: p.cards.slice(0, 40).map((c) => `${c.id}${c.tag ? ` [${c.tag}]` : ""}`) };
  });
  console.log(JSON.stringify({ packs }));
  process.exit(0);
}

const turn = (d: Doodle, deg: number): Doodle => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return d.map((st) => st.map(([x, y]) => { const dx = x - 0.5, dy = y - 0.5; return [0.5 + dx * c - dy * s, 0.5 + dx * s + dy * c] as [number, number]; })); };
const scale = (d: Doodle, sx: number, sy: number): Doodle => d.map((st) => st.map(([x, y]) => [0.5 + (x - 0.5) * sx, 0.5 + (y - 0.5) * sy] as [number, number]));
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5;
const wobble = (d: Doodle, amp: number): Doodle => d.map((st) => { const out: [number, number][] = []; for (let i = 0; i < st.length - 1; i++) { const [x0, y0] = st[i], [x1, y1] = st[i + 1]; for (let t = 0; t < 1; t += 0.25) out.push([x0 + (x1 - x0) * t + rnd() * amp, y0 + (y1 - y0) * t + rnd() * amp]); } out.push(st[st.length - 1]); return out; });
const TRANSFORMS: Record<string, (d: Doodle) => Doodle> = {
  "as drawn": (d) => d,
  "turned right": (d) => turn(d, 90), "upside down": (d) => turn(d, 180), "turned left": (d) => turn(d, 270),
  "tilted": (d) => turn(d, 25), "mirrored": (d) => d.map((st) => st.map(([x, y]) => [1 - x, y] as [number, number])),
  "squashed flat": (d) => scale(d, 1, 0.35), "squashed thin": (d) => scale(d, 0.35, 1), "tiny": (d) => scale(d, 0.3, 0.3),
  "wobbly": (d) => wobble(d, 0.03), "very wobbly": (d) => wobble(d, 0.08),
};

const cardOf = (ref: string) => {
  const [packId, cardId] = ref.split("/");
  const card = getPack(packId)?.cards.find((c) => c.id === cardId);
  if (!card) throw new Error(`No card ${ref} (write it as pack/card; {"list":true} lists them)`);
  return card;
};

if (req.draw) {
  // The same strokes and the same transform the probe ran, so the slide shows exactly the drawing that was tested.
  // Format copied from the benchmark slides: 0..100 coordinates scaled by a <g>, stroke about 5px on screen.
  const { drawing, transform = "as drawn", size = 200 } = req.draw;
  const f = TRANSFORMS[transform];
  if (!f) throw new Error(`No transform "${transform}". Known: ${Object.keys(TRANSFORMS).join(", ")}`);
  seed = 7;
  const strokes = f(cardOf(drawing).doodle);
  const k = size / 100, sw = +(5 / k).toFixed(2);
  const d = strokes.filter((st) => st.length).map((st) => st.map(([x, y], i) => `${i ? "L" : "M"}${(x * 100).toFixed(1)} ${(y * 100).toFixed(1)}`).join(" ")).join(" ");
  const svg = `<svg aria-label="a drawing" data-drawing="${drawing}" data-transform="${transform}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg"><g transform="scale(${+k.toFixed(3)})"><path d="${d}" fill="none" stroke="#2B3550" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  console.log(JSON.stringify({ svg, drawing, transform, size }));
  process.exit(0);
}

const aiIds = req.ai?.length ? req.ai : ["doodle-l1-teacher", "doodle-practice"];
const name = (c: string) => req.rename?.[c] ?? c;
const results: unknown[] = [];
for (const aiId of aiIds) {
  const ai = getPack(aiId);
  if (!ai) throw new Error(`No pack ${aiId}. Call with {"list":true} to see the packs.`);
  const classes = req.classes?.length ? req.classes : [...new Set(ai.cards.map((c) => c.classId))];
  const pen = req.pen ?? 1.4;
  const ex = ai.cards.filter((c) => classes.includes(c.classId)).map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack", c.tag));
  // A child's fix: extra examples taught on top of the prepared AI, drawn with the child's pen.
  (req.teach ?? []).forEach((t, i) => {
    const f = TRANSFORMS[t.transform ?? "as drawn"];
    if (!f) throw new Error(`No transform "${t.transform}"`);
    if (!classes.includes(t.name)) throw new Error(`teach: "${t.name}" is not one of the AI's names (${classes.join(", ")})`);
    seed = 7;
    const strokes = typeof t.drawing === "string" ? cardOf(t.drawing).doodle : t.drawing.doodle;
    ex.push(makeExample(`taught-${i + 1}`, t.name, rasterize(f(strokes), pen), "draw"));
  });
  const known = new Set(ai.cards.map((c) => c.id));
  for (const dr of req.drawings ?? []) {
    let id: string, doodle: Doodle, expected: string | undefined;
    if (typeof dr === "string") {
      const card = cardOf(dr);
      id = dr; doodle = card.doodle; expected = card.classId;
    } else { id = dr.id ?? "your drawing"; doodle = dr.doodle; }
    for (const t of req.transforms?.length ? req.transforms : ["as drawn"]) {
      const f = TRANSFORMS[t];
      if (!f) throw new Error(`No transform "${t}". Known: ${Object.keys(TRANSFORMS).join(", ")}`);
      seed = 7;
      const px = rasterize(f(doodle), pen);
      const v = classify(ex, classes, px, 1)!;
      const feat = embed(px);
      // Raw cosine of the most alike example under each name: the numbers k = 1 actually compares.
      const m = classes.map((c) => [c, nearestSimilarity(ex, c, feat)] as [string, number]).sort((a, b) => b[1] - a[1]);
      const gap = m.length > 1 ? +(m[0][1] - m[1][1]).toFixed(3) : 1;
      results.push({
        ai: aiId, ...(req.rename ? { renamed: req.rename } : {}), drawing: id, transform: t, says: name(v.classId),
        ...(expected ? { drawnAs: expected, fooled: v.classId !== expected } : {}),
        learnedThisOne: known.has(id.split("/")[1] ?? ""),
        becauseMostLike: v.nearestId, closeness: +(v.nearestSim ?? 0).toFixed(3),
        perName: Object.fromEntries(m.map(([k, x]) => [name(k), +x.toFixed(3)])), gap, nearTie: gap < NEAR_TIE,
      });
    }
  }
}
console.log(JSON.stringify({ results, note: "k = 1, as the lessons run it: the answer is the name of the single most alike example (becauseMostLike). perName = how alike (cosine, 0..1) the most alike example under each name is. nearTie = the top two are within 0.05: do not put a near-tie answer on a slide, a tiny change flips it. learnedThisOne = the AI was taught with this exact drawing, so it is not a fair test." }));
