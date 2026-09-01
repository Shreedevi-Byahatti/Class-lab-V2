// 16:9 STORY-BEAT art for "Two Plans, One Choice" (Grade 8 linear relationships).
//
// Register: the house glossy rounded 3D (tower/pizza), AGED UP for
// THIRTEEN-year-olds — realistic teen proportions, no oversized heads, the
// same warm golden light. Style is INHERITED from real shipped images, never
// described from scratch (the G7 lesson learned this the hard way: anchoring
// on generated output invents a different app).
//
// THE CAST: Ria, the student's older cousin (~16), who just got her first
// phone and needs a plan picked. She is the lesson's frame (ask -> maths ->
// answer) and the coded coach figure on the Lab board is her too.
//
// COUNTING RULE (from gen-prob-art.mjs): nothing countable that the lesson
// quotes a number for may be drawn — NO readable prices, NO plan numbers, NO
// graphs with readable axes. Plan cards are plain colour blocks; every real
// number stays coded SVG.
//
//   node api/_scripts/gen-linear-art.mjs ria-hello          # the anchor first
//   node api/_scripts/gen-linear-art.mjs two-plans gut-pick ...
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const OUT = new URL("../../client/public/tiny/linear/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const STYLE =
  "A high-quality, warm, smooth rounded 3D cartoon illustration in the style of a modern animated children's movie, matching the reference images EXACTLY in rendering technique, materials, palette and lighting: soft global illumination, gentle depth of field, cinematic warm lighting with a soft rim light and a golden glow, glossy friendly shading, cozy and inviting, a rich detailed background. RENDERED 3D, not a flat or painterly 2D illustration, and not a photograph. " +
  "Aged up for a THIRTEEN-year-old audience: realistic teenage proportions, no oversized heads and no baby faces, but the SAME glossy 3D rendering and the same warm golden light as the references. " +
  "NO real-world brand logos, NO trademarks, NO readable prices or numbers anywhere: phone screens show plain colour blocks, never legible text.";

const JOBS = {
  /* THE ANCHOR + the thumbnail + slide 1: Ria's ask. */
  "ria-hello": { scene:
    "MEDIUM CLOSE-UP of a sixteen-year-old girl (Ria) in a mustard-yellow hoodie, holding a brand-new smartphone up towards the camera with an asking, hopeful expression, eyebrows raised. The phone screen shows exactly TWO plain rounded rectangles side by side, one deep indigo and one teal, like two choices in an app; NO readable text on the screen. Warm evening light in a cozy living room, fairy lights blurred behind her. The phone and her face share the frame; the phone is LARGE and clearly the subject." },

  "two-plans": { scene:
    "TIGHT CLOSE-UP of a teenager's hand holding a smartphone upright, filling most of the frame. The screen shows exactly TWO large plain rounded cards stacked with a little gap: the top one deep indigo, the bottom one teal, each with a soft glow, like two options waiting to be tapped. NO readable text, NO numbers on the screen. Everything behind the phone is a warm blurred bedroom in golden lamplight." },

  "gut-pick": { scene:
    "OVER-THE-SHOULDER MEDIUM shot of a thirteen-year-old at a desk at dusk, seen from behind and slightly to the side, holding a phone in one hand and hovering a thumb over it, head tilted in thought. On the desk: a closed notebook and a pencil. A warm desk lamp lights the scene; a window behind shows deep blue evening. The mood is a decision about to be made on instinct." },

  "line-lab-desk": { scene:
    "A MEDIUM shot of a teenager's study desk from a three-quarter angle, styled like a small home laboratory: a sheet of graph paper in the centre with ONE clean straight rising line drawn in bold indigo ink, a clear plastic ruler laid beside it, a simple calculator, and a smartphone propped against a stack of books. NO readable numbers or axis labels on the paper. Warm desk-lamp pool of light, cool blue evening outside the window. The graph paper is LARGE in frame and unmistakably the subject." },

  "ria-waiting": { scene:
    "MEDIUM shot of the same sixteen-year-old girl (Ria) from the reference set, in the same mustard-yellow hoodie, curled on a sofa in warm lamplight, glancing sideways at her phone lying face-up on the cushion beside her, waiting for a reply. Her expression is patient but expectant. Cozy living room, soft golden light, a mug on the side table." },

  "ria-thanks": { scene:
    "MEDIUM CLOSE-UP of the same sixteen-year-old girl (Ria) in the mustard-yellow hoodie, grinning widely and giving a thumbs-up with one hand while holding her phone loosely in the other. Bright warm light, celebratory and relieved mood, the cozy living room softly blurred behind her. Her face and the thumbs-up share the frame." },
};

// Shipped production art defines the house rendering.
const HOUSE = [
  "../../client/public/tiny/tower/maya-hello.jpg",   // outdoor, daylight, a child
  "../../client/public/tiny/pizza/nonna-apron.jpg",  // interior, warm lamplight
];
let anchorUrls = null;
async function anchors() {
  if (anchorUrls) return anchorUrls;
  anchorUrls = [];
  for (const rel of HOUSE) {
    const p = new URL(rel, import.meta.url);
    if (!existsSync(p)) throw new Error(`house anchor missing: ${rel}`);
    anchorUrls.push(await fal.storage.upload(new Blob([readFileSync(p)], { type: "image/jpeg" })));
  }
  // Once ria-hello exists it joins the refs so Ria stays the SAME person.
  const ria = new URL("ria-hello.png", OUT);
  if (existsSync(ria)) {
    anchorUrls.push(await fal.storage.upload(new Blob([readFileSync(ria)], { type: "image/png" })));
    console.log("  (ria-hello.png added as the character reference)");
  }
  console.log(`  (uploaded ${anchorUrls.length} reference images)`);
  return anchorUrls;
}

async function gen(key) {
  const j = JOBS[key];
  if (!j) { console.error("no such job:", key); return; }
  const model = "fal-ai/nano-banana-2/edit";
  const input = {
    prompt: `${STYLE}\n\n${j.scene}`,
    num_images: 1, output_format: "png", aspect_ratio: "16:9",
    image_urls: await anchors(),
  };
  console.log(`[gen] ${key} ...`);
  const { request_id } = await fal.queue.submit(model, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(model, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(model, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.png`, OUT), buf);
  console.log(`  saved ${key}.png (${(buf.length / 1024) | 0}KB)`);
}

const keys = process.argv.slice(2);
if (!keys.length) { console.error("name the jobs to run, e.g.: ria-hello"); process.exit(1); }
for (const k of keys) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
