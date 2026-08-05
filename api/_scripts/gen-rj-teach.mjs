// Generate robo-junior "Play Day" TEACHING art (16:9 storybook illustrations,
// one per image beat) directly from the imageDescriptions authored in
// robo-junior.json — plus 4 chunky green-screen TARGET sprites (chroma-keyed
// later). Parallel submit → poll → download. Teaching PNGs go straight into the
// repo; targets go to a tmp dir for keying.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const ROOT = "/Users/suneetjagdev/class-lab-hawkeye";
const env = readFileSync(`${ROOT}/api/.env`, "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const TEACH_OUT = `${ROOT}/client/public/robo/junior/teach`;
const TMP = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad/rj-art2";
mkdirSync(TEACH_OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

// pull the 19 teaching image beats straight from the lesson JSON
const lesson = JSON.parse(readFileSync(`${ROOT}/client/src/data/projects/robo-junior.json`, "utf8"));
const teach = [];
for (const t of lesson.tasks) for (const b of (t.theory?.beats ?? [])) {
  if (b.image?.startsWith("/robo/junior/teach/")) {
    // 1:1 to MATCH the square youngest card — 16:9 got side-cropped by object-cover.
    teach.push({ id: b.image.split("/").pop().replace(/\.(png|webp)$/, ""), prompt: b.imageDescription, ar: "1:1", dir: TEACH_OUT, key: false });
  }
}

// 4 new maze-goal sprites (chunky green-screen, keyed to transparent later)
const SPR = `chunky cute 16-bit pixel-art video-game sprite, thick dark outline, clean readable pixels, soft cheerful warm colors, kid-friendly. CENTERED and full on a FLAT UNIFORM PURE GREEN (#00FF00) background, nothing else. No text, no words, no letters, no grid, no drop shadow on the ground.`;
const targets = [
  { id: "slide", prompt: `A classic kids' PLAYGROUND SLIDE seen from the side, instantly recognizable: a straight blue ladder on the left, a wide smooth curved red-and-yellow slide chute going down to the right, standing on little legs. Simple and clear. ${SPR}`, ar: "1:1", dir: TMP, key: true },
  { id: "pip", prompt: `A cute small bouncy round ROBOT buddy named Pip, teal and yellow, big happy eyes, tiny antenna, little wheels, waving hello, joyful. ${SPR}`, ar: "1:1", dir: TMP, key: true },
  { id: "zed", prompt: `A tall friendly LOOKOUT ROBOT named Zed, slim body, a telescope-eye on top, a small antenna, gentle smile, standing proud. ${SPR}`, ar: "1:1", dir: TMP, key: true },
  { id: "party", prompt: `A glowing colorful PARTY DOME tent with balloons, streamers, a little flag on top and confetti sparkles, festive and welcoming. ${SPR}`, ar: "1:1", dir: TMP, key: true },
];

const JOBS = [...teach, ...targets];
console.log(`submitting ${JOBS.length} jobs (${teach.length} teach + ${targets.length} targets)…`);
const endpoint = "fal-ai/nano-banana-2";

// submit all in parallel
const submitted = await Promise.all(JOBS.map(async (job) => {
  try {
    const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: job.prompt, num_images: 1, output_format: "png", aspect_ratio: job.ar } });
    return { job, request_id };
  } catch (e) { console.error("submit-err", job.id, String(e).slice(0, 100)); return { job, request_id: null }; }
}));

// poll + download all in parallel
await Promise.all(submitted.map(async ({ job, request_id }) => {
  if (!request_id) return;
  try {
    for (let i = 0; i < 240; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
      if (st.status === "COMPLETED") {
        const res = await fal.queue.result(endpoint, { requestId: request_id });
        const images = res?.data?.images ?? res?.images;
        if (!images?.length) { console.error("no-image", job.id); return; }
        const buf = Buffer.from(await (await fetch(images[0].url)).arrayBuffer());
        writeFileSync(`${job.dir}/${job.id}.png`, buf);
        console.log(`[ok] ${job.id}.png (${(buf.length / 1024).toFixed(0)} KB)${job.key ? " [needs key]" : ""}`);
        return;
      }
      if (st.status === "FAILED") { console.error("FAILED", job.id); return; }
    }
    console.error("timeout", job.id);
  } catch (e) { console.error("poll-err", job.id, String(e).slice(0, 100)); }
}));
console.log("ALL DONE");
