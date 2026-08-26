// Generate 16:9 STORY-BEAT images for "Nonna's Fraction Pizzeria" (Grade 3).
//
// Why this file exists: pizza art was the only maths lesson with NO generator, so
// its images were not reproducible and drifted. An art-consistency pass found three
// that had left the house style or broken the maths:
//   slicebot-crooked  went all-cold sterile 3D and lost the warm/cold split
//   box-eaten         came back PHOTOREAL instead of the cartoon look
//   birthday-order    showed SIX slices under "4 kids, 1 pizza" (diffusion cannot count)
//
// STYLE is inherited, not described: every job references nonna-apron.jpg, an
// untouched production image that defines Nonna, SliceBot and the warm/cold split.
// Reads FAL_KEY from api/.env. Writes to client/public/tiny/pizza/ ONLY.
//   node api/_scripts/gen-pizza-art.mjs slicebot-crooked box-eaten birthday-order
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "A rich, warm, cinematic 3D cartoon illustration in the style of a modern animated family film, matching the reference image EXACTLY in rendering style, palette and character design: smooth rounded stylised 3D, soft global illumination, warm golden lamplight, gentle depth of field, a lived-in richly detailed set. NOT photorealistic, NOT a flat vector, NOT a photograph. A wide 16:9 scene for an 8-year-old child.";

const NONNA = "Nonna, the same warm elderly Italian grandmother from the reference: soft grey hair, rosy cheeks, a big kind smile, a brown patterned dress under a floury cream apron";
const BOT = "SliceBot, the same cold pale-blue robot from the reference, with a glowing teal screen face and a smug narrow-eyed expression";

const JOBS = {
  // The warm-vs-cold SPLIT in one frame is the whole point of this beat, and the
  // review praised it. Keep it; only the SLICES change (they must read unequal).
  "slicebot-crooked": { scene:
    `A single frame split into two worlds. On the LEFT, ${NONNA}'s warm golden pizzeria doorway: a glowing brick oven, string lights, crates of tomatoes, checked cloth. On the RIGHT, ${BOT}'s cold blue-lit metal counter. Between them a small worried boy in a striped t-shirt looks up, unhappy, one hand to his cheek. ${BOT} holds out a metal tray with ONE pizza cut into FOUR VERY UNEQUAL pieces: one huge piece taking up nearly half, one medium piece, and two thin slivers. The unequal cut must be obvious at a glance. Warm amber light on the left half, cold cyan light on the right half.` },

  // Cartoon, not photoreal. The maths must stay countable: 4 quarter positions,
  // ONE slice left, THREE empty.
  // Cartoon, not photoreal. The maths must stay countable, and a diffusion model
  // cannot be asked for "four quarters" and be trusted: describe the CUTS (two
  // straight lines) rather than the resulting count, and forbid every other line.
  "box-eaten": { scene:
    `A cosy warm-lit table in ${NONNA}'s pizzeria, seen close from slightly above. An open cardboard pizza box sits on the table, its greaseproof paper showing the pale round ghost of the pizza that was in it. CRITICAL GEOMETRY: the paper is marked by EXACTLY TWO straight cut lines, ONE perfectly VERTICAL and ONE perfectly HORIZONTAL, crossing at right angles in the middle of the circle like a PLUS SIGN or a window cross. There must be NO diagonal lines and NO other cut marks of any kind, so the circle is divided into exactly four equal square-cornered quarters. Exactly ONE cheesy pepperoni slice remains, a quarter-circle wedge sitting neatly in the TOP-RIGHT quarter. The other three quarters are bare paper with a few crumbs and a smear of tomato. Warm lamp glow, red checked tablecloth, cosy pizzeria softly blurred behind.` },

  // The reviewer offered "one whole pizza on the table with no slices held" as the
  // fix here, which also removes the slice count a diffusion model cannot be trusted
  // with. One WHOLE uncut pizza, four kids.
  "birthday-order": { scene:
    `A joyful children's birthday party at ${NONNA}'s pizzeria. EXACTLY FOUR happy children in party hats sit around a round table, one of them the birthday girl. In the middle of the table sits ONE WHOLE ROUND PIZZA, completely UNCUT, with no cut lines and no slices missing, on a wooden board. No child is holding a slice and there are no plates with pizza on them. Balloons and a blank paper banner behind, warm party light, cosy pizzeria interior.` },
};

const OUT = new URL("../../client/public/tiny/pizza/", import.meta.url);
mkdirSync(OUT, { recursive: true });
let anchorUrl = null;
async function anchor() {
  if (anchorUrl) return anchorUrl;
  const p = new URL("nonna-apron.jpg", OUT);
  if (!existsSync(p)) throw new Error("nonna-apron.jpg missing (the style anchor)");
  anchorUrl = await fal.storage.upload(new Blob([readFileSync(p)], { type: "image/jpeg" }));
  console.log("  (uploaded nonna-apron.jpg as the style + character anchor)");
  return anchorUrl;
}
async function gen(key) {
  const j = JOBS[key];
  if (!j) { console.error("no such job:", key); return; }
  const input = { prompt: `${STYLE}\n\n${j.scene}`, num_images: 1, output_format: "png", aspect_ratio: "16:9", image_urls: [await anchor()] };
  console.log(`[gen] ${key} ...`);
  const { request_id } = await fal.queue.submit("fal-ai/nano-banana-2/edit", { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status("fal-ai/nano-banana-2/edit", { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result("fal-ai/nano-banana-2/edit", { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.png`, OUT), buf);
  console.log(`  saved ${key}.png (${(buf.length / 1024) | 0}KB)`);
}
for (const k of (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS))) {
  try { await gen(k); } catch (e) { console.error("ERR", k, e.message); }
}
