// Generate 16:9 STORY-BEAT scene images for "Maya's Tower Crew" (Grade-2 place value)
// in the RICH "smooth rounded 3D cartoon" style of the World Cup project (cinematic
// lighting, detailed backgrounds, glow) — NOT the flat stage art. Saved as .jpg for the
// lesson theory beats / LabConcepts. Maya-hello is generated first as the character
// anchor; the other Maya scenes reference it (nano-banana-2/edit) so she stays consistent.
// Reads FAL_KEY from api/.env. Writes to client/public/tiny/tower/ ONLY.
//   Run all:    node api/_scripts/gen-tower-art.mjs
//   Regen some: node api/_scripts/gen-tower-art.mjs maya-hello zero-floor
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "A high-quality, warm, smooth rounded 3D cartoon illustration in the style of a modern animated children's movie — soft global illumination, gentle depth of field, cinematic warm lighting with a soft rim light and a golden glow, glossy friendly shading, cozy and inviting, rich detailed background, a wide 16:9 scene for a 7-year-old child; VERY IMPORTANT: absolutely NO text, NO letters, NO numbers, NO words, NO signage, NO watermark anywhere. COMPOSITION RULE for wide story scenes: keep every face, character and important object clear of the BOTTOM 20% of the frame — a caption band is drawn over that strip in the product. Put ground, floor, table or plain background there instead.";
const MAYA = "Maya, a cheerful young girl construction-site engineer with warm brown skin, big friendly eyes and dark hair in two neat braids, wearing a bright yellow hard hat, an orange hi-vis safety vest over a teal t-shirt and blue denim dungarees";
const SAM = "Sam, a friendly young boy building inspector with light tan skin and short curly black hair, wearing a clean white hard hat and a teal inspector vest, holding a small wooden clipboard";

// refKey resolves to a previously-written .jpg (the 3D Maya anchor) so faces stay consistent.
const JOBS = {
  "maya-hello":     { scene: `${MAYA}, smiling and waving hello, standing on a sunny construction lot in front of a big friendly yellow tower crane; a couple of half-built and finished apartment towers and a soft city skyline behind, warm morning light, a few fluffy clouds.` },
  "build-order":    { refKey: "maya-hello", scene: `${MAYA}, smiling and pointing up as a big yellow tower crane gently lowers a single glowing clay-orange room-block into the open frame of an apartment floor that already has a few warm glowing windows; cozy construction lot, soft afternoon light.` },
  "trade-floor":    { scene: `THE MOST IMPORTANT THING IN THIS PICTURE: a single neat horizontal ROW of small identical glowing clay-orange cube rooms, packed tightly edge to edge with no gaps, is settling down onto a long flat apartment floor slab directly beneath it. The row of cubes and the slab are EXACTLY THE SAME LENGTH, end to end and perfectly aligned at both ends, so they read as the same amount of building. The lowest cubes are already merging into the slab with a warm golden glow along the seam where they join. Do NOT draw the slab longer or wider than the row of cubes, and do not stack the cubes in two rows. A tower crane hook hovers above, gentle golden sparkles, soft warm light, no people, no text.` },
  // This is the "you built 100" payoff, so the tower IS the subject and cannot be
  // hidden in the background. The old prompt already asked for ten floors and got
  // about twelve — so state the count several ways and make the floors visually
  // separable, which is the only lever available. If it still misses, the honest
  // fallback is to let the coded diagram carry the count and keep this celebratory.
  "tall-tower":     { refKey: "maya-hello", scene: `${MAYA}, cheering happily with both arms up beside a finished clay-orange apartment tower. The tower has EXACTLY TEN floors — count them: 10 floors, no more and no fewer — each floor a clearly separate horizontal band divided from the ones above and below by a bold dark line, so the ten bands are easy to count from the ground to the flat roof. Every floor has a row of warm glowing windows with a few happy little families waving. A friendly yellow crane stands to the side, warm afternoon sky.` },
  "zero-floor":     { scene: `A tall clay-orange apartment tower whose MIDDLE floor is a completely EMPTY open teal steel-girder frame with NO windows and no rooms — clearly hollow — held in place between full glowing floors above and below it; a soft warm spotlight beam highlights the empty middle girder floor; warm construction-site light, gentle depth of field.` },
  "compare-two":    { scene: `${SAM}, standing between TWO clay-orange apartment towers of clearly different heights and pointing up at the taller one, comparing them; warm friendly construction site, soft city skyline behind, gentle golden light.` },
  "skyline-finale": { refKey: "maya-hello", scene: `A joyful evening city skyline full of finished glowing clay-orange apartment towers under a deep blue starry sky with a soft moon, golden fireworks and confetti in the air, and ${MAYA} cheering happily in the foreground, warm celebratory glow.` },
  // PORTRAIT game backdrop drawn BEHIND the procedural crane/tower/plate — empty of any
  // crane/tower/character/text; the top is sky+skyline, the bottom is an open build lot.
  "game-backdrop": { aspect: "9:16", scene: `A warm, richly detailed 3D cartoon CONSTRUCTION-SITE BACKGROUND for a children's game, portrait orientation, completely EMPTY of any crane, tower, person or text. The upper two-thirds is a soft golden-hour sky with gentle fluffy clouds and a warm sun-glow above a detailed but softly out-of-focus distant CITY SKYLINE of cozy warm-lit buildings and a few tower cranes far away. The lower third is an open, flat, tidy CONSTRUCTION LOT of pale gravel and packed dirt, ready to build on, with neat stacks of bricks, wooden planks, pipes and a couple of traffic cones only at the far LEFT and RIGHT edges. Keep the whole CENTER of the lot completely clear and open. Cinematic warm light, gentle depth of field.` },
  // PORTRAIT rail background — the FINISHED, lived-in NEIGHBORHOOD Maya's crew builds for.
  // Deliberately DIFFERENT place + time-of-day from the daytime build lot above (this is a
  // cozy EVENING city) so the right-rail story scene never looks like a copy of the game
  // canvas. Empty of any crane/person/text; a clear paved plaza across the bottom for the
  // Maya sprite to stand on.
  "rail-city": { aspect: "9:16", scene: `A cozy, richly detailed 3D cartoon EVENING CITY NEIGHBOURHOOD background for a children's game, portrait orientation, completely EMPTY of any crane, person, vehicle or text. A friendly cluster of FINISHED clay-orange apartment TOWERS of different heights fills the middle and upper background, hundreds of warm GLOWING yellow windows lit up, a few tiny cozy rooftop gardens and water tanks. Between the towers a small green pocket PARK with one round tree and a soft street lamp. The sky is a deep dusk blue fading to warm peach near the horizon with a soft round moon and a scatter of gentle stars, strings of tiny warm fairy-lights between buildings. The lower fifth is a clean warm paved PLAZA with a low planter, kept open and clear across the CENTER and LEFT for a character to stand. Warm inviting glow, gentle depth of field, soft bokeh lights.` },
  // A HUNDREDS build (for build-234 + the create step): a genuinely TALL multi-tower build,
  // so a 3-digit number never reuses the single-room build-order image.
  // Reviewer: any building drawn in this lesson is read as an instance of the rule,
  // so a tower must show ten floors. "many stacked floors" produced eight, and
  // asking outright for ten does not reliably work either — diffusion models do not
  // count. So take the reviewer's own alternative: keep the buildings as SCENERY,
  // soft and partly out of frame, so nothing invites counting. The countable tower
  // is the coded diagram, which is ten floors by construction.
  "build-tall":     { refKey: "maya-hello", scene: `${MAYA}, smiling and pointing proudly up at a TALL apartment tower under construction, the tower rising OUT OF THE TOP OF THE FRAME so its full height is not visible and its floors cannot be counted, softly out of focus behind her with a second tall tower blurred further back; a big yellow tower crane lifts a glowing clay-orange block; a busy cozy construction lot below, warm afternoon light, gentle golden glow, shallow depth of field keeping MAYA sharp and the buildings soft.` },
  // Bo the crane-pup FINALLY reads a number right (lesson's teach-the-learner payoff).
  "bo-reads":       { refKey: "catch-mistake-bo", scene: `Bo, the same cute fluffy golden-tan puppy wearing a little yellow hard hat, now sitting up VERY PROUDLY and happily with a big bright smile and sparkling eyes, one front paw raised pointing confidently up at a tall finished clay-orange apartment tower he has just read correctly; ${MAYA} kneeling beside him giving a warm cheerful thumbs-up and a proud smile; warm golden late-afternoon construction-site light, gentle celebratory glow.` },
  // Compare step: two towers of ALMOST-equal height so the child must count the floors,
  // not pick the obviously-taller one by silhouette (replaces the old very-different pair).
  "compare-two":    { scene: `${SAM}, standing between TWO clay-orange apartment towers of ALMOST the SAME height — both fairly tall with many floors of warm glowing windows, the RIGHT tower only ONE floor taller than the LEFT one — looking up and carefully comparing them, one hand pointing at the slightly taller right tower; warm friendly construction site, soft city skyline behind, gentle golden light.` },
};

const OUT = new URL("../../client/public/tiny/tower/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

async function refFor(key) {
  if (urls[key]) return urls[key];
  for (const ext of ["jpg", "png"]) {
    const path = new URL(`${key}.${ext}`, OUT);
    if (existsSync(path)) {
      const url = await fal.storage.upload(new Blob([readFileSync(path)], { type: ext === "jpg" ? "image/jpeg" : "image/png" }));
      urls[key] = url;
      return url;
    }
  }
  throw new Error(`no ref image for ${key} (generate the anchor first)`);
}

async function gen(key) {
  const j = JOBS[key];
  const refUrls = j.refKey ? [await refFor(j.refKey)] : [];
  const prompt = refUrls.length
    ? `Use the reference image ONLY for Maya's face/outfit and the art style; draw a NEW scene. ${STYLE}\n\n${j.scene}`
    : `${STYLE}\n\n${j.scene}`;
  const endpoint = refUrls.length ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "jpeg", aspect_ratio: j.aspect || "16:9" };
  if (refUrls.length) input.image_urls = refUrls;
  console.log(`[gen] ${key}${refUrls.length ? ` (ref ${j.refKey})` : ""} ...`);
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key, request_id); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.jpg`, OUT), buf);
  console.log(`  saved tower/${key}.jpg (${(buf.length / 1024 | 0)}KB)`);
}

// anchor first so its .jpg exists on disk before the ref'd scenes upload it
const order = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order.join(", "));
