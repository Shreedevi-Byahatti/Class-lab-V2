// Generate robo-junior STORY BACKGROUNDS — one rich full-scene illustration per
// page. Wide 16:9 with a FORGIVING composition (action centered, open sky above,
// ground below) so object-cover crops only the safe edges → stays device-robust.
// NO text, NO UI, NO characters (Robo is a separate animated sprite on top).
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const ROOT = "/Users/suneetjagdev/class-lab-hawkeye";
const env = readFileSync(`${ROOT}/api/.env`, "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });
const OUT = `${ROOT}/client/public/robo/junior/bg`;
mkdirSync(OUT, { recursive: true });

const STYLE = "Bright, warm, professional 2D cartoon STORYBOOK GAME BACKGROUND for a kids' app (ages 5-6), lush and inviting, soft painterly shading, thick friendly shapes, high saturation. WIDE landscape composition with the main scenery CENTERED and generous open sky above and open ground below (safe to crop at the edges on any screen). Absolutely NO text, NO words, NO letters, NO numbers, NO UI buttons, NO characters or robots or people — just the empty environment.";
const JOBS = [
  { id: "morning", prompt: `A cheerful alien PLAY-PLANET meadow at bright sunny MORNING: rolling emerald-green hills, TWO small smiling suns low in a soft blue sky, fluffy white clouds, a few candy-colored round trees and little flowers dotting the grass, dewy and fresh. ${STYLE}` },
  { id: "meadow", prompt: `A colorful playground clearing on the green alien planet at midday: a bright rainbow SLIDE and a little swing set off to one side, soft green grass, round bushes and flowers, a winding dirt path, blue sky with puffy clouds, playful and open. ${STYLE}` },
  { id: "hill", prompt: `Rolling green hills on the alien planet with a tall friendly wooden LOOKOUT TOWER in the middle distance, a gentle winding path up, scattered rocks and bushes, bright sky, a sense of height and adventure. ${STYLE}` },
  { id: "dusk", prompt: `The alien play-planet at warm golden DUSK: green hills silhouetted against a peach-and-lavender sunset sky, the first stars twinkling, long soft shadows, a cozy calm mood, fireflies glowing over the grass. ${STYLE}` },
  { id: "party", prompt: `A festive PARTY clearing on the green planet at evening: a glowing colorful party DOME tent, strings of round lanterns and bunting flags between trees, balloons, confetti sparkles in the air, a warm twilight sky with stars, joyful celebration. ${STYLE}` },
];
const endpoint = "fal-ai/nano-banana-2";
console.log(`generating ${JOBS.length} backgrounds…`);
const submitted = await Promise.all(JOBS.map(async (j) => {
  try { const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: j.prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" } }); return { j, request_id }; }
  catch (e) { console.error("submit-err", j.id, String(e).slice(0, 90)); return { j, request_id: null }; }
}));
await Promise.all(submitted.map(async ({ j, request_id }) => {
  if (!request_id) return;
  try {
    for (let i = 0; i < 240; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
      if (st.status === "COMPLETED") {
        const res = await fal.queue.result(endpoint, { requestId: request_id });
        const imgs = res?.data?.images ?? res?.images;
        if (!imgs?.length) { console.error("no-image", j.id); return; }
        const buf = Buffer.from(await (await fetch(imgs[0].url)).arrayBuffer());
        writeFileSync(`${OUT}/${j.id}.png`, buf);
        console.log(`[ok] ${j.id}.png (${(buf.length / 1024).toFixed(0)} KB)`);
        return;
      }
      if (st.status === "FAILED") { console.error("FAILED", j.id); return; }
    }
    console.error("timeout", j.id);
  } catch (e) { console.error("poll-err", j.id, String(e).slice(0, 90)); }
}));
console.log("ALL DONE");
