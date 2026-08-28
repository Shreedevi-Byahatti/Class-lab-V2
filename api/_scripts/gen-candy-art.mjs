// Generate "Tiny's Candy Shop" (number-bonds demo) art via fal.ai nano-banana-2.
// Warm storybook cartoon, cohesive with the Nonna's Pizza art (client/public/tiny/pizza).
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs to
// client/public/tiny/candy/ ONLY — no Supabase, no prod writes.
// Character consistency: generate the anchor (tiny-apron) FIRST, then pass it as
// an edit reference so every scene keeps the same faces.
//   Run all:      node api/_scripts/gen-candy-art.mjs         (from repo root)
//   Regen some:   node api/_scripts/gen-candy-art.mjs bella-order finn-missing
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

// One style line, prepended to EVERY prompt (from the creative-director vision).
const STYLE =
  "Warm storybook cartoon illustration, soft hand-painted gouache texture, cozy golden-hour lighting, thick friendly rounded brown outlines, plump squishy huggable shapes, glossy 2-highlight eyes, candy-pastel palette (strawberry pink #ff6fa5, blueberry blue #38c4ff, honey gold #ffb300, warm cream #fff8e6, cozy wood brown), a Berry Woods candy shop world, gentle soft drop shadows; VERY IMPORTANT: absolutely NO text, NO letters, NO words, NO numbers, NO speech bubbles, NO logos anywhere in the image. COMPOSITION RULE for wide story scenes: keep every face, character and important object clear of the BOTTOM 20% of the frame — a caption band is drawn over that strip in the product. Put ground, floor, table or plain background there instead.";

// key -> { aspect, refKey?(string|string[]), png?(keep png, don't jpg-convert), scene }
const JOBS = {
  // ---- ANCHORS (generate first; used as consistency refs) ----
  "tiny-apron": {
    aspect: "1:1",
    scene:
      "A single warm portrait of Tiny, a small round grey mouse shopkeeper with big warm eyes, pink inner ears and a cream muzzle, wearing a white candy-stripe apron with pink stripes and a little white chef's hat, holding a wooden candy scoop, standing proudly behind a candy-shop counter lined with glass jars of pink and blue candies, cozy lamplit shop, welcoming smile toward the viewer.",
  },
  // ---- STORY BEATS ----
  "grand-opening": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "Wide establishing scene at dusk: the Berry Woods CANDY FESTIVAL is about to begin. A cozy candy shop with a striped awning nestled among the trees, strings of warm glowing paper lanterns and fairy lights criss-crossing overhead, a rich sunset sky turning purple, festival stalls and blank bunting in the background. A happy line of forest animals (a bear cub, a rabbit, a fox, a panda) waits eagerly at the door, and a little yellow-and-teal bird flutters with a lantern. The grey apron mouse (from the reference) beams in the glowing shop doorway, ready for the big night. Every surface, sign, flag and lantern is a plain smooth blank shape with absolutely no letters, no words and no writing anywhere.",
  },
  "two-hands-five": {
    aspect: "16:9",
    scene:
      "Friendly instructional image: two open child-like paw-hands held up side by side against a soft cream background, the left showing 2 raised fingers glowing strawberry-pink, the right showing 3 raised fingers glowing blueberry-blue, a soft golden halo joining them to suggest they combine into one whole, warm and inviting. No numerals drawn anywhere.",
  },
  "bella-order": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "THE MOST IMPORTANT THING IN THIS PICTURE: the bear cub holds an open rectangular GIFT BOX with a hinged lid, carried flat on both upturned palms like a tray, and the box is EMPTY inside. It is a BOX, not a bag, not a sack, not a pouch, not a paper cone. A soft honey-brown bear cub with a cream muzzle and a tiny pink bow standing excitedly at Tiny's candy counter, Tiny (the grey apron mouse from the reference) behind the counter reaching for a jar, warm lamplit shop, glass candy jars of pink and blue candies behind them.",
  },
  "different-way": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "Warm, gently funny festival scene: the honey-brown bear cub stands with her candy box while her SMALLER little brother bear cub tugs her arm, pouting and jealous with big pleading eyes, pointing at her box because he wants his OWN special box too. Tiny (grey apron mouse) behind the counter smiles reassuringly, reaching for a jar, glowing paper lanterns and glass candy jars of pink and blue candies behind them.",
  },
  "remy-ten": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "A fluffy white rabbit with tall pink-lined ears at Tiny's counter with his WHOLE happy rabbit FAMILY around him (a couple of little bunny children hopping excitedly), a festival blanket laid with exactly ten round candies in two neat rows of five (a ten-frame feel), some strawberry-pink and some blueberry-blue, warm lantern light, Tiny the grey apron mouse helping.",
  },
  "finn-missing": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "A bright orange fox with a cream chest and a little school satchel at the counter; beside him a wooden tray already holding seven strawberry-pink candies and a ten-frame board with seven pink cells filled and three empty glowing cells waiting to be filled; Tiny the grey apron mouse gesturing warmly to the empty spaces.",
  },
  "olive-box": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "A warm brown owl with a cream face-disc and round amber spectacles hosting a festival PRIZE GAME at the counter, gesturing invitingly toward a big golden trophy candy-box prize on a small pedestal, and a wooden wall behind Tiny lined with glowing empty jar-slots waiting to be filled, festival lanterns and a little curtain of fairy lights, Tiny the grey apron mouse excited beside the owl.",
  },
  "poppy-order": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "A round, jolly black-and-white PANDA cub at Tiny's festival counter, patting her tummy and beaming hungrily, holding out a GIANT empty candy box (much bigger than the other animals' boxes) for a huge order, a small pile of pink and blue candies already gathering, warm glowing lanterns overhead, Tiny the grey apron mouse (from the reference) laughing and reaching for two big jars, cozy festival atmosphere.",
  },
  "famous-finale": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "Joyful festival finale at night: the Berry Woods Candy Festival is in full swing outside the shop, golden FIREWORKS bursting in the starry purple sky, glowing paper lanterns and fairy lights everywhere, all the happy animals (a bear, a rabbit, a fox, a panda, a koala, an owl) dancing and cheering with their candy boxes, a little yellow-and-teal bird raising a blank banner, golden confetti raining down, Tiny the grey apron mouse lifted up as the STAR of the festival, beaming in the middle. No text or letters anywhere.",
  },
  // ---- ONBOARDING PANELS (16:9 landscape story slides, distinct from lesson art) ----
  "onboard-flavors": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "Close warm scene at the candy counter: Tiny the grey apron mouse (from the reference) proudly holds up one open gift candy box filled with a mix of candies, some strawberry-pink on the left side and some blueberry-blue on the right side; a big glass jar of pink candies on one side of the box and a big glass jar of blue candies on the other side, a soft golden glow linking the two jars toward the one box to suggest two parts joining into one whole; cozy lamplit shop with rows of glass candy jars on wooden shelves behind. Absolutely no text, letters, numbers or writing anywhere.",
  },
  "onboard-help": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "Tiny the little grey apron mouse (from the reference) stands small behind the candy counter looking up toward the viewer with big hopeful pleading eyes and both paws pressed together, asking for help. Around and in front of him is a tall wobbly stack of empty open gift candy boxes waiting to be filled, and a long curling paper order-scroll spilling off the edge of the counter. In the soft-blurred background a long eager line of forest animals (a bear cub, a fox, a rabbit, a panda) waits at the shop door. Cozy lamplit candy shop with glass jars of pink and blue candies on the shelves. The tiny mouse looks a little overwhelmed but hopeful. Absolutely no text, letters, numbers or writing anywhere.",
  },
  "onboard-launch": {
    aspect: "16:9", refKey: "tiny-apron",
    scene:
      "Warm, inviting LAUNCH scene, the moment before the work begins: Tiny the little grey apron mouse (from the reference) stands behind his candy counter with his wooden candy scoop raised in one paw and a bright determined ready-to-go smile, sleeves up, apron straightened. In front of him on the counter sits one open empty gift candy box waiting, and on either side of it a big glass jar of strawberry-pink candies and a big glass jar of blueberry-blue candies, both full and gleaming. Behind him wooden shelves of glass candy jars, and through the shop window the Berry Woods festival glows with warm paper lanterns and a purple evening sky. Cozy, golden, hopeful, full of let\'s-do-this energy. Absolutely no text, letters, numbers or writing anywhere.",
  },
  // ---- LIVING-RAIL BACKDROP (3:4, no characters; sprites composite on top) ----
  "shop-interior": {
    aspect: "9:16", png: true,
    scene:
      "A cozy candy-shop INTERIOR seen straight on, EMPTY of any characters: a warm honey-wood front counter running across the lower third, tall wooden shelves behind it lined with rows of round glass candy jars full of pink and blue candies, a pink-and-cream striped awning and a string of warm fairy lights across the top, a big round window on the left looking out to sunny Berry Woods trees, a vintage brass till on the counter, soft warm lamplight, a clean open spot in front of the counter where a customer could stand. Inviting and lived-in. Absolutely no animals, no people, no characters, and no text anywhere.",
  },
  // ---- SPRITE SHEET (kept as PNG for cutout in a later phase) ----
  "cast-sprites": {
    aspect: "16:9", refKey: "tiny-apron", png: true,
    scene:
      "A neat grid of separate full-body character sprites on a plain flat pure-white background, each centered with clear empty space around it for cutout: the grey apron mouse Tiny (one calm pose, one cheering paws-up pose), a plump yellow-and-teal bird, a honey bear cub, a white rabbit, an orange fox, a black-and-white panda, a grey koala, and a brown spectacled owl. Consistent style and scale, clean edges, generous white gutters between every character.",
  },
};

const OUT = new URL("../../client/public/tiny/candy/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

// A ref may come from THIS run (in-memory fal url) or a previous run's file on
// disk (.jpg preferred — that's what we keep — else .png for the sprite sheet).
async function refFor(key) {
  if (urls[key]) return urls[key];
  for (const ext of ["jpg", "png"]) {
    const path = new URL(`${key}.${ext}`, OUT);
    if (existsSync(path)) {
      const url = await fal.storage.upload(new Blob([readFileSync(path)], { type: `image/${ext === "jpg" ? "jpeg" : "png"}` }));
      urls[key] = url;
      console.log(`  (uploaded local ${key}.${ext} as ref)`);
      return url;
    }
  }
  throw new Error(`no ref image on disk for ${key}`);
}

async function gen(key) {
  const j = JOBS[key];
  const refKeys = j.refKey ? (Array.isArray(j.refKey) ? j.refKey : [j.refKey]) : [];
  const refUrls = [];
  for (const rk of refKeys) refUrls.push(await refFor(rk));
  const prompt = `${STYLE}\n\n${j.scene}`;
  const endpoint = refUrls.length ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: j.aspect };
  if (refUrls.length) input.image_urls = refUrls;
  console.log(`[gen] ${key} via ${endpoint}${refUrls.length ? ` (ref ${refKeys.join("+")})` : ""} ...`);
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key, request_id); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  urls[key] = url;
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.png`, OUT), buf);
  console.log(`  saved ${key}.png (${(buf.length / 1024 | 0)}KB)`);
}

// Anchors first so their fal urls are cached for the scenes that reference them.
const order = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["tiny-apron", "grand-opening", "two-hands-five", "bella-order", "different-way", "remy-ten", "finn-missing", "olive-box", "famous-finale", "cast-sprites"];
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order.join(", "));
