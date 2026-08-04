// Distinct lost-friend characters for Robo & the Lost Friends (twilight world),
// each a cute chunky pixel creature on a green screen for keying. Same style as
// the star-friend + the Robo, so the cast reads as one family.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const BASE = `chunky 16-bit pixel-art game sprite, thick dark outline, clean readable pixels, a happy smiling face with two big friendly eyes and tiny arms/feet, soft magical glow, cute and kid-friendly, CENTERED and full-body on a FLAT UNIFORM PURE GREEN (#00FF00) background, nothing else, no text, no words, no letters, no shadow on the ground`;
const JOBS = [
  { id: "friend-firefly", prompt: `A cute little glowing FIREFLY bug creature, round soft body with tiny wings and a warm glowing golden tail-light, gentle cyan sparkle. ${BASE}` },
  { id: "friend-moon", prompt: `A cute little smiling CRESCENT MOON creature, soft pale-yellow glow with tiny star freckles, small arms. ${BASE}` },
  { id: "friend-cloud", prompt: `A cute little smiling fluffy CLOUD creature, soft white-and-lilac with a tiny glowing raindrop and a sparkle, rounded. ${BASE}` },
  { id: "friend-comet", prompt: `A cute little baby COMET creature, a round glowing teal-and-white head with a short sparkly tail, big happy eyes. ${BASE}` },
];
const endpoint = "fal-ai/nano-banana-2";
const OUT = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";
for (const job of JOBS) {
  const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: job.prompt, num_images: 2, output_format: "png", aspect_ratio: "1:1" } });
  let images;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); images = res?.data?.images ?? res?.images; break; }
    if (st.status === "FAILED") { console.error("FAILED", job.id); break; }
  }
  if (!images?.length) { console.error("timeout", job.id); continue; }
  for (let i = 0; i < images.length; i++) {
    const buf = Buffer.from(await (await fetch(images[i].url)).arrayBuffer());
    writeFileSync(`${OUT}/${job.id}-${i + 1}.png`, buf);
    console.log(`[ok] ${job.id}-${i + 1}.png`);
  }
}
console.log("done");
