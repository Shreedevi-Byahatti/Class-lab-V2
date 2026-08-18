// Generate CLEAN single-character sprites for Tiny's Candy Shop (white background,
// one centered character) so they can be matted to transparent PNGs for the STAGE
// (header cast, corner villain, win cheer) — replacing the emoji.
// Reads FAL_KEY from api/.env. Writes to client/public/tiny/candy/cast/ ONLY.
//   Run all:    node api/_scripts/gen-candy-sprites.mjs
//   Regen some: node api/_scripts/gen-candy-sprites.mjs tiny-idle bella
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "Warm storybook cartoon character sprite, soft hand-painted gouache texture, thick friendly rounded brown outlines, plump squishy huggable shape, glossy 2-highlight eyes, candy-pastel colours; a SINGLE character standing and facing the viewer, full body, centered, with a big clear empty margin of PLAIN PURE WHITE all around it for easy cutout; flat pure #ffffff white background only, no scenery, no floor, no props behind, and ABSOLUTELY NO SHADOW anywhere — no ground shadow, no drop shadow, no soft shadow under or between the feet, the character sits directly on clean pure white with a crisp silhouette; VERY IMPORTANT: absolutely NO text, NO letters, NO numbers, NO words, NO logos, NO speech bubbles anywhere.";

// Character identities pulled from the scene art (refKey) so the sprites match.
const JOBS = {
  "tiny-idle":   { refKey: "../tiny-apron", scene: "Tiny, the small round grey mouse shopkeeper with big warm eyes, pink inner ears, cream muzzle, a pink-and-white candy-stripe apron and a little white chef's hat, holding a wooden candy scoop, standing calmly with a friendly smile." },
  "tiny-cheer":  { refKey: "../tiny-apron", scene: "Tiny, the same small round grey apron-and-chef-hat mouse, cheering with both little arms thrown up in the air, eyes shut in joy, a big happy open smile." },
  "pib":         { scene: "Pib, a tiny plump round songbird with a buttery-yellow belly and teal-blue wings and back, a small orange beak, big cheerful dark eyes, wings slightly open mid-flutter." },
  "bella":       { refKey: "../bella-order", scene: "Bella Bear, a soft honey-brown bear cub with a cream muzzle and a small pink bow on one ear, rosy cheeks, a sweet excited smile." },
  "remy":        { refKey: "../remy-ten", scene: "Remy Rabbit, a fluffy white rabbit with tall pink-lined ears and blue-grey eyes, holding a little picnic basket, a springy cheerful pose." },
  "finn":        { refKey: "../finn-missing", scene: "Finn Fox, a bright orange fox with a cream chest and muzzle, a fluffy white-tipped tail and a little school satchel, an eager keen smile." },
  "olive":       { refKey: "../olive-box", scene: "Olive Owl, a warm brown owl with a cream face-disc and round amber spectacles, a little book tucked under one wing, a wise kindly smile." },
  // ── ANIMATION FRAMES (ref = the character's OWN clean cutout for max frame consistency) ──
  // blink = idle life; scoop = Tiny's serve action; happy = the customer's win jump.
  "tiny-blink":  { refKey: "tiny-idle", scene: "Tiny, the small round grey chef-hat apron mouse holding his wooden scoop, standing in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink (soft curved closed-eye lines); everything else pixel-identical." },
  "tiny-scoop":  { refKey: "tiny-idle", scene: "Tiny, the same small round grey chef-hat apron mouse in the same position and size, leaning very slightly forward and dipping his wooden candy scoop down low as if scooping candy, looking down with a focused happy smile." },
  "bella-blink": { refKey: "bella", scene: "Bella Bear, the soft honey-brown bear cub with a small pink bow on one ear and rosy cheeks, standing in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink; everything else pixel-identical." },
  "bella-happy": { refKey: "bella", scene: "Bella Bear, the same soft honey-brown bear cub with the pink bow, in the same size, joyfully jumping with both little arms thrown up high, eyes shut in delight and a big open happy smile." },
  "finn-blink":  { refKey: "finn", scene: "Finn Fox, the bright orange fox with a cream chest and little satchel, standing in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink; everything else pixel-identical." },
  "finn-happy":  { refKey: "finn", scene: "Finn Fox, the same bright orange fox with the satchel, in the same size, joyfully jumping with both arms thrown up high, eyes shut in delight and a big open happy smile." },
  "remy-blink":  { refKey: "remy", scene: "Remy Rabbit, the fluffy white rabbit with tall pink-lined ears holding a picnic basket, standing in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink; everything else pixel-identical." },
  "remy-happy":  { refKey: "remy", scene: "Remy Rabbit, the same fluffy white rabbit, in the same size, joyfully hopping with both arms and ears up, eyes shut in delight and a big open happy smile." },
  "olive-blink": { refKey: "olive", scene: "Olive Owl, the warm brown owl with a cream face-disc and round amber spectacles, in the EXACT same pose and position and size, the ONLY change is both eyes gently closed behind the spectacles in a happy mid-blink; everything else pixel-identical." },
  "olive-happy": { refKey: "olive", scene: "Olive Owl, the same warm brown owl with spectacles, in the same size, joyfully fluttering up with both wings raised, eyes shut in delight and a big happy smile." },
  "poppy":       { scene: "Poppy Panda, a plump round black-and-white panda cub with soft rosy cheeks, big friendly dark-patched eyes, little round ears, a warm happy smile, standing calmly facing the viewer." },
  "poppy-blink": { refKey: "poppy", scene: "Poppy Panda, the same plump black-and-white panda cub, in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink; everything else pixel-identical." },
  "poppy-happy": { refKey: "poppy", scene: "Poppy Panda, the same plump black-and-white panda cub, in the same size, joyfully jumping with both little arms thrown up high, eyes shut in delight and a big open happy smile." },
  "kip":         { scene: "Kip Koala, a soft round grey koala with a big fuzzy dark nose, fluffy round ears with cream inner fluff, sleepy happy half-closed eyes and a cozy calm smile, standing facing the viewer." },
  "kip-blink":   { refKey: "kip", scene: "Kip Koala, the same soft grey koala, in the EXACT same pose and position and size, the ONLY change is both eyes fully softly closed in a sleepy happy blink; everything else pixel-identical." },
  "kip-happy":   { refKey: "kip", scene: "Kip Koala, the same soft grey koala, in the same size, joyfully bouncing with both arms up and eyes shut in a big delighted smile." },
};

const OUT = new URL("../../client/public/tiny/candy/cast/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

async function refFor(key) {
  if (urls[key]) return urls[key];
  // refKey like "../tiny-apron" resolves to the scene jpg one dir up.
  for (const ext of ["jpg", "png"]) {
    const path = new URL(`${key}.${ext}`, OUT);
    if (existsSync(path)) {
      const url = await fal.storage.upload(new Blob([readFileSync(path)], { type: `image/${ext === "jpg" ? "jpeg" : "png"}` }));
      urls[key] = url;
      return url;
    }
  }
  throw new Error(`no ref image for ${key}`);
}

async function gen(key) {
  const j = JOBS[key];
  const refUrls = j.refKey ? [await refFor(j.refKey)] : [];
  const prompt = `${STYLE}\n\n${j.scene}`;
  const endpoint = refUrls.length ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: "1:1" };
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
  writeFileSync(new URL(`${key}.raw.png`, OUT), buf);
  console.log(`  saved cast/${key}.raw.png (${(buf.length / 1024 | 0)}KB)`);
}

const order = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order.join(", "));
