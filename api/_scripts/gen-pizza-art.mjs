// Generate 16:9 STORY-BEAT scene images for "Fraction Pizzeria" (Grade-3 fractions)
// in the same warm rounded 3D cartoon style as Maya's Tower Crew. Nonna is the
// character anchor: generate `nonna-apron` first, and every other Nonna scene
// references it (nano-banana-2/edit) so her face and apron stay consistent.
// Reads FAL_KEY from api/.env. Writes to client/public/tiny/pizza/ ONLY.
//   Run all:    node api/_scripts/gen-pizza-art.mjs
//   Regen some: node api/_scripts/gen-pizza-art.mjs slicebot-crooked box-eaten
//
// WHY THESE PROMPTS LOOK THE WAY THEY DO
// Every scene here was flagged by the curriculum review for the same reason: the
// picture disagreed with its caption. At this age the picture wins, so a story
// image that contradicts the maths teaches against the lesson.
//
// The prompts therefore describe SHAPE and ARRANGEMENT, never an exact count.
// Diffusion models do not count — the tower lesson asked outright for "ten floors"
// and got twelve, then nine. So "one huge slice, one middling slice and two thin
// slivers" is reliable (it is a shape difference), while "exactly four equal
// slices" is a gamble. Where a countable quantity genuinely matters, the countable
// thing is a coded diagram elsewhere in the lesson, not this art.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "A high-quality, warm, smooth rounded 3D cartoon illustration in the style of a modern animated children's movie — soft global illumination, gentle depth of field, cinematic warm lighting with a soft rim light and a golden glow, glossy friendly shading, cozy and inviting, rich detailed background, a wide 16:9 scene for an 8-year-old child; VERY IMPORTANT: absolutely NO text, NO letters, NO numbers, NO words, NO signage, NO menu boards, NO shop names, NO watermark anywhere — render every sign, board and apron as a plain blank surface. COMPOSITION RULE for wide story scenes: keep every face, character and important object clear of the BOTTOM 20% of the frame — a caption band is drawn over that strip in the product. Put table top, floor or plain background there instead.";

const NONNA = "Nonna, a warm, kindly Italian grandmother pizzaiola in her sixties with silver hair in a soft bun, rosy cheeks and a big gentle smile, wearing a plain cream apron with no writing on it over a warm rust-red blouse, flour dusted on her hands";
const CHEF = "a happy young child chef with warm brown skin and dark curly hair, wearing a slightly-too-big white chef's hat and a plain cream apron with no writing on it";
const SLICEBOT = "SliceBot, a tall cold blue-and-chrome robot with a glowing pale-cyan visor for a face and thin metal arms, looking smug";

const JOBS = {
  // ── ANCHOR ───────────────────────────────────────────────────────────────
  "nonna-apron": {
    scene: `${NONNA}, standing in her cozy old family pizzeria at dusk and holding out a folded cream apron toward the viewer with a warm inviting smile; behind her a stone oven glows amber, wooden shelves of tomatoes and basil, checkered cloth; through the window across a rainy street a cold blue robot pizza shop glows and a few people drift toward it. Every sign and board is a blank plain shape with no writing.`,
  },

  // ── s3 · SliceBot's slices must be VISIBLY UNEQUAL ────────────────────────
  // The caption calls his slices crooked while the art showed a tidy even cut, so
  // the one idea this screen exists to plant — that parts can be unfair — was
  // missing from the only place a child actually looks. Described as a shape
  // contrast, which the model renders reliably, rather than as a count.
  "slicebot-crooked": {
    scene: `${SLICEBOT}, holding out a pizza on a metal tray that has been cut BADLY and UNFAIRLY: one enormous slice taking up almost half the whole pizza, one medium slice, and two absurdly thin pointed slivers barely wider than a pencil — the pieces are obviously wildly different sizes at a glance. A worried child customer looks down at the tray with a frown, comparing the huge piece to the tiny slivers. Cold blue robot shop interior, harsh pale-cyan light, unwelcoming chrome surfaces.`,
  },

  // ── s4 / s9 · the core idea must be SHOWN, not just asserted ──────────────
  // "She cuts every pizza into equal parts" was stated three times and never
  // pictured; the old art showed only a glowing dotted line where a cut would go.
  "nonna-secret": {
    refKey: "nonna-apron",
    scene: `THE MOST IMPORTANT THING IN THIS PICTURE: on a wooden board in the centre sits one round pizza that has been cut by ONE SINGLE PERFECTLY STRAIGHT CUT running right through the middle, edge to edge, splitting it into TWO identical half-moon pieces of exactly the same size. The two halves are pulled a finger's width apart so the one straight cut line is unmistakable. There is only ONE cut. No other cut lines, no wedges, no triangular slices. ${NONNA} stands behind the board smiling proudly with one open hand gesturing down at the two matching halves. Cozy warm pizzeria, amber oven glow behind, plain uncluttered counter. Nothing else on the board.`,
  },

  // ── s7 · anticipation before the work, not celebration ────────────────────
  // The onboarding closed on the lesson's FINALE image, so the child met the
  // cheering-town reward before doing anything and again at the end.
  "ready-to-cut": {
    refKey: "nonna-apron",
    scene: `${CHEF}, standing at a clean wooden prep bench tying the apron strings with a determined excited grin, sleeves pushed up, ready to start. On the bench in front of them: one whole uncut round pizza waiting, a shiny pizza cutter resting beside it, and small bowls of pepperoni, mushrooms and olives lined up ready. The stone oven glows warm amber behind. Quiet, expectant, about-to-begin — nobody is cheering yet.`,
  },

  // ── s13 / onboarding slide 4 · there must be exactly ONE pizza ────────────
  // The old art had three whole uncut pizzas in shot (counter, back counter, oven)
  // under copy reading "there is only ONE pizza", so the screen argued against itself.
  "twins-order": {
    refKey: "nonna-apron",
    scene: `THE MOST IMPORTANT THING IN THIS PICTURE: there is EXACTLY ONE pizza in the whole scene. It is a single whole uncut round pizza sitting on a wooden board on the front counter. There are NO other pizzas anywhere: none on the shelves, none on the back counter, none in the oven, none in anyone's hands, none in boxes. The oven is empty and dark inside. The shelves hold only jars, tomatoes and basil. \n\n${NONNA} stands behind the counter with two eager children, twins in matching outfits, looking up at that single pizza and waiting. Cozy warm pizzeria, amber light, plain uncluttered surfaces, every sign and board a blank plain shape with no writing.`,
  },

  // ── s25 · the olives task is now a fraction of ONE CUT PIZZA ──────────────
  // The old art showed a pizza base with eight scattered empty topping circles,
  // which is the fraction-of-a-SET model that has been removed as off-grade.
  "quarter-olives": {
    refKey: "nonna-apron",
    scene: `THE MOST IMPORTANT THING IN THIS PICTURE: one round pizza seen from almost directly overhead on a wooden board, cut by EXACTLY TWO perfectly straight cuts that cross each other at right angles through the very centre, forming a PLUS SIGN. Those two cuts, and no others, divide the pizza into FOUR identical quarter wedges. Do not draw any further cut lines. Do not draw eight pieces. Exactly ONE of those four quarters is generously covered in shiny black olives. The other three quarters are plain melted cheese, completely bare, with nothing on them at all. A small bowl of black olives sits on the counter beside the board. Cozy warm pizzeria counter, soft amber light, plain uncluttered background.`,
  },

  // ── s28 · the leftover box needs COUNTABLE quarter positions ──────────────
  // The question asks how much is left, over art with no cut lines and no slice
  // outlines — the child could not count what was there or what was gone.
  "box-eaten": {
    scene: `THE MOST IMPORTANT THING IN THIS PICTURE: an open cardboard pizza box seen from almost directly overhead at night. On the box floor, the greasy circular mark left by the pizza is divided by EXACTLY TWO perfectly straight lines crossing at right angles through the centre, forming a PLUS SIGN, dividing that circle into FOUR equal quarter spaces. Exactly ONE single unbroken quarter wedge of real pizza still sits in its quarter space: one solid piece with two straight edges meeting at the centre and one curved crust edge. The other THREE quarter spaces are empty, each clearly outlined by faint sauce smears and a few crumbs so you can see exactly where a wedge used to be. The walls behind are plain and completely bare, no menu boards, no posters, no writing. Quiet dim shop, one soft warm lamp above.`,
  },

  // ── s33 · exactly ONE pizza must be accounted for ─────────────────────────
  // The old art had a full pizza on the table AS WELL AS slices two children were
  // already holding — more than one whole — which breaks the 4/4 = 1 idea the
  // whole section exists to prove.
  "birthday-order": {
    scene: `THE MOST IMPORTANT THING IN THIS PICTURE: there is EXACTLY ONE pizza in the entire scene and it is untouched. It sits in the very centre of a party table on a wooden board, cut by exactly two straight cuts crossing at right angles into four identical quarter wedges, all four still pushed together as one complete circle. NOBODY is holding food. There are no slices on plates, no second pizza, no pizza boxes, no other food anywhere in the picture. Four happy children sit around the table with empty hands resting on the table, leaning in and looking at that one pizza with excited anticipation, the birthday girl in a paper party hat. Balloons and a plain blank paper banner with no writing, warm party light.`,
  },

  // ── s39 · anticipation, not a reward spent before the work ────────────────
  "signature-pizza": {
    refKey: "nonna-apron",
    scene: `${CHEF} at a clean wooden prep bench, sleeves rolled up, eager and focused, both hands resting either side of ONE round pizza base that has been cut by exactly two straight cuts crossing at right angles into four identical quarter wedges, still pushed together as a complete circle and completely BARE with no toppings on it yet. Three small bowls of toppings are lined up within reach: red pepperoni slices, sliced mushrooms, black olives. ${NONNA} watches warmly from a little further back. This is the quiet moment BEFORE the work: nobody is clapping, there is no crowd, no audience, no confetti and no celebration. Cozy pizzeria, warm amber light.`,
  },
};

const OUT = new URL("../../client/public/tiny/pizza/", import.meta.url);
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
    ? `Use the reference image ONLY for Nonna's face/outfit and the art style; draw a NEW scene. ${STYLE}\n\n${j.scene}`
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
  console.log(`  saved pizza/${key}.jpg (${(buf.length / 1024 | 0)}KB)`);
}

// NOTE: after regenerating, run `python3 scripts/gen-webp.py` — OptImage serves
// the .webp twin, so a fresh .jpg alone leaves the OLD art on screen.
const order = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order.join(", "));
