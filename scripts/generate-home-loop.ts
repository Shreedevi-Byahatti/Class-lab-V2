// Generate the home page hero loop:
//   1. Render a 16:9 wild-lab still via fal.ai nano-banana-pro
//   2. Submit that still to fal.ai veo3/fast/image-to-video for a subtle
//      5-second seamless loop (bubbles drift, flame flickers, sparkles twinkle)
//   3. Save PNG (poster) + MP4 (loop) into /client/public/
//
// Run from /Users/paul/Documents/webinar/class-lab with:
//   FAL_KEY="..." pnpm tsx scripts/generate-home-loop.ts
import { fal } from "@fal-ai/client";
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("Set FAL_KEY env var first."); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const IMAGE_PROMPT = `A wide cinematic 16:9 Gen-Z hero illustration of a wild mad-scientist coding lab.
Cluttered shelf running across the WHOLE frame, packed corner to corner with glowing equipment:
chunky 3D claymorphic bubbling beakers and test tubes filled with neon liquids (hot pink #FF2D87,
electric mauve #cba6f7, neon yellow #FFFC00, cyan #74c7ec, lime green #a6e3a1), a small Bunsen
burner with a flickering 3D flame, a vintage CRT monitor showing colorful code on a purple
screen, stacks of floppy disks, retro robots, a magnifying glass, a tiny rocket on a launchpad,
glowing crystals, an old book with sparkling pages, sparkly potions, and rising puffs of pink
and teal smoke. Many tiny floating sparkle stars scattered throughout the WHOLE scene.

Thick hand-drawn cartoon outlines on every object, chunky 3D claymorphic forms, glossy plastic
finish, bold flat color blocks. Neon backlighting from bottle interiors. Composition fills the
ENTIRE frame top-to-bottom (no large dark empty areas) — every part of the canvas has visual
interest, but with a very soft radial vignette in the four corners so the center stays readable.

Mood: chaotic genius, playful Gen-Z, vibrant and cinematic.
No text, no labels, no letters, no logos, no UI chrome.
Highly polished 3D rendering. Square 16:9 widescreen.`;

const VIDEO_PROMPT = `Subtle in-place ambient motion only. Camera is locked, no pan, no zoom, no tilt.
Scene composition stays IDENTICAL throughout — the same objects in the same positions.
Animated elements: tiny bubbles slowly rise inside the beakers and test tubes; the Bunsen
flame gently flickers in place; tiny sparkle stars twinkle softly and fade in/out; thin
wisps of pink and teal smoke rise lazily then dissipate; the CRT screen's text content
faintly pulses. Seamless loop — end frame matches start frame. NO text appears, NO new
objects appear, NO scene changes, NO camera movement.`;

const IMAGE_ENDPOINT = process.env.IMAGE_ENDPOINT ?? "fal-ai/nano-banana-pro";
const VIDEO_ENDPOINT = process.env.VIDEO_ENDPOINT ?? "fal-ai/kling-video/v3/standard/image-to-video";

async function poll<T = any>(endpoint: string, requestId: string, label: string, maxIters = 240): Promise<T> {
  for (let i = 0; i < maxIters; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const status: any = await fal.queue.status(endpoint, { requestId, logs: false });
    process.stdout.write(`.`);
    if (status.status === "COMPLETED") {
      console.log(`\n[${label}] completed`);
      return (await fal.queue.result(endpoint, { requestId })) as T;
    }
    if (status.status === "FAILED") {
      console.error(`\n[${label}] FAILED:`, JSON.stringify(status, null, 2));
      throw new Error(`${label} failed`);
    }
  }
  throw new Error(`${label} timed out`);
}

async function run() {
  const imgOut = join(__dirname, "..", "client", "public", "home-backdrop.png");
  let imgUrl: string;

  if (process.env.SKIP_IMAGE === "1") {
    // Re-use existing PNG — upload to fal storage so the video endpoint can fetch it
    console.log(`[image] SKIP_IMAGE=1 — uploading existing ${imgOut} to fal storage`);
    const buf = readFileSync(imgOut);
    const file = new File([new Uint8Array(buf)], "home-backdrop.png", { type: "image/png" });
    imgUrl = await fal.storage.upload(file);
    console.log(`[image] uploaded → ${imgUrl}`);
  } else {
    console.log(`[image] submitting to ${IMAGE_ENDPOINT}`);
    const imgSubmit = await fal.queue.submit(IMAGE_ENDPOINT, {
      input: { prompt: IMAGE_PROMPT, num_images: 1, output_format: "png", aspect_ratio: "16:9" },
    });
    console.log(`[image] request_id: ${imgSubmit.request_id} — polling`);
    const imgResult: any = await poll(IMAGE_ENDPOINT, imgSubmit.request_id, "image");
    imgUrl = imgResult?.data?.images?.[0]?.url ?? imgResult?.images?.[0]?.url;
    if (!imgUrl) { console.error("[image] no url"); process.exit(1); }
    console.log(`[image] url: ${imgUrl}`);

    const imgResp = await fetch(imgUrl);
    const imgBuf = Buffer.from(await imgResp.arrayBuffer());
    writeFileSync(imgOut, imgBuf);
    console.log(`[image] wrote ${imgOut} (${imgBuf.length} bytes)`);
  }

  // Submit image → video
  console.log(`[video] submitting to ${VIDEO_ENDPOINT}`);
  const vidSubmit = await fal.queue.submit(VIDEO_ENDPOINT, {
    input: { image_url: imgUrl, prompt: VIDEO_PROMPT, duration: "5" },
  });
  console.log(`[video] request_id: ${vidSubmit.request_id} — polling (this takes 2-4 min)`);
  const vidResult: any = await poll(VIDEO_ENDPOINT, vidSubmit.request_id, "video");
  const vidUrl: string =
    vidResult?.data?.video?.url ?? vidResult?.video?.url ?? vidResult?.data?.video_url;
  if (!vidUrl) { console.error("[video] no url:", JSON.stringify(vidResult, null, 2)); process.exit(1); }
  console.log(`[video] url: ${vidUrl}`);

  const vidResp = await fetch(vidUrl);
  const vidBuf = Buffer.from(await vidResp.arrayBuffer());
  const vidOut = join(__dirname, "..", "client", "public", "home-backdrop.mp4");
  writeFileSync(vidOut, vidBuf);
  console.log(`[video] wrote ${vidOut} (${vidBuf.length} bytes, ${(vidBuf.length/1024/1024).toFixed(1)} MB)`);
}

run().catch((e) => { console.error("[gen]", e); process.exit(1); });
