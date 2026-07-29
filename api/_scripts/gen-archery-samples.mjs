// Sample images for the STYLE PIVOT: bold superhero comic, city rooftops, action.
// Writes to client/public/demo/archery/sample-*.png only. FAL_KEY from api/.env.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "Bold modern superhero comic-book illustration, clean confident ink linework, flat vibrant saturated colors, dramatic rim lighting and neon glow, bold halftone shading, high contrast, dynamic cinematic ACTION composition with real energy and motion, professional digital comic art. Modern city setting: skyscrapers, rooftops, neon signs, moody dusk-to-night sky. VERY IMPORTANT: absolutely NO text, letters, words, numbers, speech bubbles, captions, logos or writing anywhere in the image.";
const HERO =
  "Hero character COLE: an athletic 12-year-old archer hero, warm brown skin, sharp determined eyes, short dark tousled hair. He wears a cool modern urban archer-hero outfit: a fitted charcoal-grey and deep-crimson hooded jacket with the hood up, a slim dark domino eye-mask, fingerless gloves, a leather arm-guard, and a sleek quiver of arrows on his back, holding a modern matte-black recurve bow. Agile, brave, heroic, cool. An ORIGINAL character, NOT Marvel's Hawkeye: no purple Avengers costume, no chest logo, no trademark. Keep him visually consistent.";
const SAFE =
  "Heroic and wholesome, G-rated for kids: sport and target archery only, any arrow aimed ONLY at a round training target or mark, never at a person or animal; no blood, no realistic weapons of war, no scary violence; brave, cool, kid-friendly.";

const JOBS = {
  "sample-hero": { aspect: "3:4", chars: HERO, refKey: null, scene: "Full-body dynamic HERO character-design shot of COLE standing confident and heroic on a city skyscraper rooftop at dusk, matte-black bow in one hand, the glowing city skyline spread out behind him, dramatic low camera angle, strong heroic rim light and a hint of neon. His whole outfit, mask, arm-guard and quiver clearly visible." },
  "sample-action": { aspect: "16:9", chars: HERO, refKey: "sample-hero", scene: "The SAME hero COLE at full draw right on the edge of a skyscraper rooftop at night, aiming a bright glowing arrow across a gap toward a distant glowing round target, brilliant neon city lights and a dense skyline glittering behind him, dramatic low-angle action shot, speed lines and motion energy, bold halftone, the electric split-second before he looses the arrow. Epic, cool, cinematic." },
  "sample-bg-city": { aspect: "4:3", chars: "", refKey: null, scene: "A city rooftop archery training range at golden-hour dusk turning to night, composed as a clean BACKDROP with the whole CENTER of the frame open and clear: a dramatic skyline of glowing skyscrapers and neon signs across the background, rooftop ledges, water towers, vents and antennas around the edges, moody cinematic comic lighting. NO target, NO people, NO characters, NO bow in the center or anywhere. Just the empty heroic city-rooftop environment with an open middle ready for a target." },
};

const OUT = new URL("../../client/public/demo/archery/", import.meta.url);
const urls = {};
async function refFor(key) {
  if (urls[key]) return urls[key];
  const bytes = readFileSync(new URL(`${key}.png`, OUT));
  const url = await fal.storage.upload(new Blob([bytes], { type: "image/png" }));
  urls[key] = url; return url;
}
async function gen(key) {
  const j = JOBS[key];
  const refUrl = j.refKey ? await refFor(j.refKey) : null;
  const prompt = `${STYLE}\n\n${j.chars}\n\n${j.scene} ${SAFE}`.trim();
  const endpoint = refUrl ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: j.aspect };
  if (refUrl) input.image_urls = [refUrl];
  console.log(`[gen] ${key} ...`);
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  urls[key] = url;
  writeFileSync(new URL(`${key}.png`, OUT), Buffer.from(await (await fetch(url)).arrayBuffer()));
  console.log(`  saved ${key}.png`);
}
for (const k of ["sample-hero", "sample-action", "sample-bg-city"]) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done");
