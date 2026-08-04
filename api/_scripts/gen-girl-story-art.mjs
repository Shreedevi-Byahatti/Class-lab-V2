// Generate GIRL variants of the 3 "this is YOU" story illustrations (first-goal,
// the-decider, kit-studio) via fal nano-banana-2-edit, using each existing BOY
// illustration as the scene reference so the stadium/studio/composition stay
// identical — only the child changes to the girl striker (matching her sprite:
// dark ponytail + red tie, warm brown skin, royal-blue jersey + white shorts +
// gold shooting-star badge), so a girl-picker sees herself through the story.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only, NO Supabase.
// Usage: node _scripts/gen-girl-story-art.mjs   (from api/ dir)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const GIRL = `a GIRL football player: dark brown hair in a ponytail with a small red hair tie, warm brown skin, a happy determined smile, wearing a royal-blue jersey with white shorts and a small gold shooting-star badge on the chest`;
const TAIL = `Keep the smooth rounded 3D cartoon style, the lighting, and every other element in the same place. No text, no words, no letters, no watermark, no numbers.`;

const JOBS = [
  {
    id: "first-goal",
    prompt: `Use the reference image: a cute cartoon child football player kicking a ball into the top corner of the goal net in a packed floodlit stadium with gold sparkles. Redraw the EXACT same scene — same stadium, crowd, floodlights, goal net, ball flying into the corner, gold sparkles, same dynamic mid-kick follow-through pose and camera — but the player is now ${GIRL}. ${TAIL}`,
  },
  {
    id: "the-decider",
    prompt: `Use the reference image: a cartoon child striker standing over the ball at the penalty spot, a girl goalkeeper in a dark teal kit crouched in the goal behind, a five-ball scoreboard lit above, a packed floodlit stadium with confetti. Redraw the EXACT same scene — same stadium, crowd, the SAME girl goalkeeper in her teal kit in the goal, the same five-ball scoreboard, the penalty spot, the ball, same composition and camera — but the striker standing ready over the ball is now ${GIRL}. Do NOT change the goalkeeper. ${TAIL}`,
  },
  {
    id: "kit-studio",
    prompt: `Use the reference image: a cartoon child in a design studio holding up a blank white t-shirt on a wooden hanger, a corkboard of colourful kit sketches and fabric swatches behind, paint pots and pencils on a wooden table, a floodlit stadium visible through a doorway with confetti. Redraw the EXACT same scene — same studio, corkboard, sketches, paint pots, table, the blank white t-shirt on the hanger, the stadium through the doorway, same composition and camera — but the young designer is now ${GIRL}. ${TAIL}`,
  },
];

const endpoint = "fal-ai/nano-banana-2/edit";
const OUT = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";

for (const job of JOBS) {
  const refPath = new URL(`../../client/public/tiny/football/${job.id}.png`, import.meta.url);
  const refFile = new File([readFileSync(refPath)], `${job.id}.png`, { type: "image/png" });
  const refUrl = await fal.storage.upload(refFile);
  console.log(`[ref] ${job.id} uploaded`);
  const input = { prompt: job.prompt, num_images: 2, output_format: "png", aspect_ratio: "16:9", image_urls: [refUrl] };
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let images;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); images = res?.data?.images ?? res?.images; break; }
    if (st.status === "FAILED") { console.error(`FAILED ${job.id}`, request_id); break; }
  }
  if (!images?.length) { console.error(`timeout ${job.id}`); continue; }
  for (let i = 0; i < images.length; i++) {
    const buf = Buffer.from(await (await fetch(images[i].url)).arrayBuffer());
    writeFileSync(`${OUT}/${job.id}-girl-${i + 1}.png`, buf);
    console.log(`[ok] ${job.id}-girl-${i + 1}.png (${(buf.length / 1024).toFixed(0)} KB)`);
  }
}
console.log("done");
