// Regenerate the 3 robo-junior backgrounds whose GOAL object was painted INTO the
// scene (meadow→slide, hill→tower, party→dome) — that competed with the placed goal
// sprite and hid Robo. These are CLEAN, OPEN environments: props kept to the EDGES,
// a clear central path, NO goal-shaped object anywhere. The goal is a placed sprite.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const ROOT = "/Users/suneetjagdev/class-lab-hawkeye";
const env = readFileSync(`${ROOT}/api/.env`, "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });
const OUT = `${ROOT}/client/public/robo/junior/bg`;
mkdirSync(OUT, { recursive: true });

const STYLE = "Bright, warm, professional 2D cartoon STORYBOOK GAME BACKGROUND for a kids' app (ages 5-6), lush and inviting, soft painterly shading, thick friendly shapes, high saturation. WIDE landscape composition with an OPEN, UNCLUTTERED CENTER (a character will stand and walk there) and generous open sky above and open ground below (safe to crop at the edges). Absolutely NO text, NO words, NO letters, NO numbers, NO UI, NO characters, robots or people.";
const JOBS = [
  { id: "meadow", prompt: `A wide OPEN grassy playground clearing on a cheerful green alien planet at bright midday: soft rolling green grass, a clear winding dirt PATH leading from the front-centre back into the open middle, a few small round candy-coloured bushes and little flowers only at the far LEFT and RIGHT edges, bright blue sky with puffy white clouds. The whole centre is open grass and path. IMPORTANT: NO slide, NO swings, NO see-saw, NO playground equipment, NO structures of any kind. ${STYLE}` },
  { id: "hill", prompt: `Gentle rolling green hills on a friendly alien planet at midday: a clear dirt PATH winding up a soft grassy hill from the front-centre into the open middle distance, a few small rounded rocks and little bushes only at the far LEFT and RIGHT edges, bright sky with soft clouds, a calm sense of gentle height. The whole centre is open grassy hillside and path. IMPORTANT: NO tower, NO lookout, NO buildings, NO ladders, NO structures of any kind. ${STYLE}` },
  { id: "party", prompt: `A festive evening clearing on a green alien planet: tall leafy round trees ONLY at the far LEFT and RIGHT edges, strung between them are glowing round paper lanterns and colourful triangular bunting flags high across the top, a couple of balloon bunches tucked at the lower corners, a warm twilight sky with soft stars and a little floating confetti, and a soft OPEN grassy CENTRE with a gentle path. The whole centre is open grass under the lights. IMPORTANT: NO tent, NO dome, NO marquee, NO central structure, keep the middle empty grass. ${STYLE}` },
];
const endpoint = "fal-ai/nano-banana-2";
console.log(`generating ${JOBS.length} clean backgrounds…`);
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
