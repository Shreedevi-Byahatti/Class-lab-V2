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
  "A high-quality, warm, smooth rounded 3D cartoon illustration in the style of a modern animated children's movie — soft global illumination, gentle depth of field, cinematic warm lighting with a soft rim light and a golden glow, glossy friendly shading, cozy and inviting, rich detailed background, a wide 16:9 scene for a 7-year-old child; VERY IMPORTANT: absolutely NO text, NO letters, NO numbers, NO words, NO signage, NO watermark anywhere.";
const MAYA = "Maya, a cheerful young girl construction-site engineer with warm brown skin, big friendly eyes and dark hair in two neat braids, wearing a bright yellow hard hat, an orange hi-vis safety vest over a teal t-shirt and blue denim dungarees";
const SAM = "Sam, a friendly young boy building inspector with light tan skin and short curly black hair, wearing a clean white hard hat and a teal inspector vest, holding a small wooden clipboard";

// refKey resolves to a previously-written .jpg (the 3D Maya anchor) so faces stay consistent.
const JOBS = {
  "maya-hello":     { scene: `${MAYA}, smiling and waving hello, standing on a sunny construction lot in front of a big friendly yellow tower crane; a couple of half-built and finished apartment towers and a soft city skyline behind, warm morning light, a few fluffy clouds.` },
  // Slide 5 of the onboarding is the HAND-OVER: "You drive the crane. Ready, crew?"
  // The old prompt was "${MAYA} smiling and pointing up ... crane ... clay-orange block",
  // which is almost word-for-word maya-hello (slide 1) and build-tall (slide 4) — and
  // with maya-hello as the edit reference the model reproduced it. Three near-identical
  // wide site shots in one 5-slide deck. This one is now a CLOSE hand-over: controls
  // offered to the viewer, Bo alongside, an EMPTY plot behind (anticipation, not a
  // finished tower), and no pointing-up pose.
  "build-order":    { refKey: ["maya-hello", "catch-mistake-bo"], scene: `A CLOSE, warm, waist-up hand-over moment framed straight at the viewer, NOT a wide establishing shot: ${MAYA} steps toward the viewer holding out a chunky yellow crane CONTROL LEVER BOX with both hands, offering it to you with an excited encouraging grin and raised eyebrows, as if to say your turn; beside her at knee height sits Bo, the same cute fluffy golden-tan puppy in a little yellow hard hat, looking up eagerly with a wagging tail and bright hopeful eyes. Directly behind them is a COMPLETELY EMPTY, flat, freshly swept construction plot of pale gravel with nothing built on it yet, just neat stacks of clay-orange room-blocks waiting at the edges and a big friendly yellow tower crane standing idle with an EMPTY hook. No finished towers, no half-built building, no tall skyline. Warm bright morning light, wide open sky, a feeling of about-to-begin.` },
  "trade-floor":    { scene: `Ten small glowing clay-orange room-blocks arranged in two neat rows of five, magically merging and stacking together into ONE solid clay-orange apartment floor slab with ten warm glowing windows, a tower crane hook above, gentle golden sparkles, soft light; ${STYLE.includes("no") ? "" : ""}no people needed.` },
  // Beat 4 of "Make your first hundred!" — the tower MUST read as exactly TEN floors,
  // because ten floors IS the hundred. The old art had ELEVEN (ten window rows plus a
  // ground floor), was in a flat pastel toy style unlike every other scene, and the
  // child in it was not even Maya (short brown hair, no braids). Diffusion cannot
  // count, so the floor count now comes from a CODED geometry reference — exactly ten
  // bands drawn in PIL — and the model is asked to restyle it, not to invent it.
  // maya-hello is passed alongside so the character and the cinematic style hold.
  "tall-tower":     { refKey: ["maya-hello", "file:/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-math-lessons-feedback-review-eaaf3b/cd8fc44d-f749-44dc-bfdf-b64e4a930f72/scratchpad/tower10.png"], scene: `${MAYA}, standing at the LEFT and cheering happily with both arms raised, beside ONE tall finished clay-orange apartment tower. CRITICAL: the tower must have EXACTLY TEN stacked floors and no more — copy the floor count and the stacked banding from the second reference image EXACTLY: ten clearly separated horizontal floor bands from the ground up to the flat roof, each band one row of warm glowing windows, with NO extra ground floor, NO attic, NO penthouse and NO door level below the first band. Little families wave from a few of the windows. A friendly yellow tower crane stands to the RIGHT, and a soft city skyline sits far behind. Warm late-afternoon light, golden rim light, gentle depth of field, rich detailed cinematic 3D — the same look as the first reference image.` },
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
  // Slide 4's caption promises "a whole STREET of numbers", but the art showed two
  // towers in the same wide framing as maya-hello (slide 1) — a caption/art mismatch
  // AND a near-duplicate. Now an actual STREET of towers at clearly DIFFERENT heights,
  // which is also the lesson's idea made visible: different towers = different numbers.
  "build-tall":     { refKey: "maya-hello", scene: `A cheerful low three-quarter view looking DOWN a sunny residential STREET lined on both sides with a whole row of finished clay-orange apartment towers of CLEARLY DIFFERENT HEIGHTS — a short two-floor one, a middling five-floor one, a tall ten-floor one, stepping up and down along the street like a bar chart of buildings — every floor a band of warm glowing windows, with little balconies, rooftop gardens and washing lines, and friendly yellow tower cranes dotted between them. ${MAYA} stands small in the LOWER LEFT foreground with her back three-quarter to us, one arm sweeping out to present the whole street ahead. Warm late-afternoon light down the street, long soft shadows, a bright open sky.` },
  // Bo the crane-pup FINALLY reads a number right (lesson's teach-the-learner payoff).
  "bo-reads":       { refKey: "catch-mistake-bo", scene: `Bo, the same cute fluffy golden-tan puppy wearing a little yellow hard hat, now sitting up VERY PROUDLY and happily with a big bright smile and sparkling eyes, one front paw raised pointing confidently up at a tall finished clay-orange apartment tower he has just read correctly; ${MAYA} kneeling beside him giving a warm cheerful thumbs-up and a proud smile; warm golden late-afternoon construction-site light, gentle celebratory glow.` },
  // Compare step: two towers of ALMOST-equal height so the child must count the floors,
  // not pick the obviously-taller one by silhouette (replaces the old very-different pair).
  "compare-two":    { scene: `${SAM}, standing between TWO clay-orange apartment towers of ALMOST the SAME height — both fairly tall with many floors of warm glowing windows, the RIGHT tower only ONE floor taller than the LEFT one — looking up and carefully comparing them, one hand pointing at the slightly taller right tower; warm friendly construction site, soft city skyline behind, gentle golden light.` },
};

const OUT = new URL("../../client/public/tiny/tower/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

// A ref may be a JOBS key (resolves to that scene's .jpg on disk) or a literal
// "file:<path>" — used to pass a CODED GEOMETRY reference. Diffusion models cannot
// count: asking for "ten floors" reliably yields 8, 9 or 11. Drawing the exact
// geometry and asking the model to RESTYLE it fixes the count in pixels.
async function refFor(key) {
  if (typeof key === "string" && key.startsWith("file:")) {
    const path = key.slice("file:".length);
    const url = await fal.storage.upload(new Blob([readFileSync(path)], { type: "image/png" }));
    console.log(`  (uploaded geometry reference ${path})`);
    return url;
  }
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
  // refKey may be a single key or a LIST — a scene that must stay true to two
  // characters (Maya AND Bo) needs both anchors passed as references.
  const refKeys = j.refKey ? (Array.isArray(j.refKey) ? j.refKey : [j.refKey]) : [];
  const refUrls = [];
  for (const rk of refKeys) refUrls.push(await refFor(rk));
  const prompt = refUrls.length
    ? `Use the reference image ONLY for Maya's face/outfit and the art style; draw a NEW scene. ${STYLE}\n\n${j.scene}`
    : `${STYLE}\n\n${j.scene}`;
  const endpoint = refUrls.length ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "jpeg", aspect_ratio: j.aspect || "16:9" };
  if (refUrls.length) input.image_urls = refUrls;
  console.log(`[gen] ${key}${refUrls.length ? ` (ref ${refKeys.join("+")})` : ""} ...`);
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
