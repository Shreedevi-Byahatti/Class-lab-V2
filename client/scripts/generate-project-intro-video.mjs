#!/usr/bin/env node
// Generates ONE project-intro video via HeyGen Video Agent v3 using the
// Concy custom avatar. Saves the MP4 to client/public/project-videos/.
//
// Run with:
//   HEYGEN_API_KEY=... \
//   CONCY_AVATAR_ID=52678859b1154021a8c5779443e273bd \
//     node client/scripts/generate-project-intro-video.mjs

import { writeFile, mkdir } from "node:fs/promises";

const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
const CONCY_AVATAR_ID = process.env.CONCY_AVATAR_ID;
if (!HEYGEN_API_KEY) { console.error("HEYGEN_API_KEY required"); process.exit(1); }
if (!CONCY_AVATAR_ID) { console.error("CONCY_AVATAR_ID required"); process.exit(1); }

const PROJECT_ID = "superhero-comic";
const OUT_FILE = `client/public/project-videos/${PROJECT_ID}-intro.mp4`;

// HeyGen Video Agent takes a CONCEPT BRIEF (what the video should be about
// and accomplish), not a literal script. The agent writes the spoken script
// itself, picks framing, and produces the final video. Keep the brief tight
// and specific.
const CONCEPT_BRIEF = `
Create a short ~30-second project introduction video for "Make Your Own Superhero Comic" — a hands-on AI + Python coding project for kids aged 9 to 12 on the ClassLab platform.

The narrator is Concy, a friendly Discord-style cartoon mascot who acts as the kid's coding buddy. Tone should be warm, energetic, and kid-relatable. Short sentences. No jargon.

The video should cover, in this order:

1. THE PROBLEM (≈8 sec): Kids today consume tons of cool digital stuff online — comics, videos, games — but rarely get to build any of it themselves. Coding and AI feel intimidating, especially when most lessons are just slides and quizzes.

2. THE IDEA (≈8 sec): In just 40 minutes, the kid will ship a real superhero comic book starring themselves. Not a worksheet — an actual downloadable PDF.

3. HOW IT WORKS (≈10 sec): AI generates the hero portrait and 4 action panels. The kid writes a tiny bit of Python to slice the panels, frame them, and add a big bold title. Then Python stitches it all into one multi-page PDF — same format Marvel uses.

4. THE REWARD + CTA (≈4 sec): The finished comic lives in their Portfolio forever, ready to show friends and family. End with an enthusiastic "ready to build yours? let's go!"

Use cheerful, kid-friendly visuals throughout — comic-book panels, AI sparkles, pages assembling. Keep total length around 30 seconds, landscape orientation.
`.trim();

const V3_BASE = "https://api.heygen.com/v3";

async function post(path, body) {
  const r = await fetch(`${V3_BASE}${path}`, {
    method: "POST",
    headers: { "X-Api-Key": HEYGEN_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`POST ${path} → ${r.status}: ${txt.slice(0, 300)}`);
  return JSON.parse(txt);
}

async function get(path) {
  const r = await fetch(`${V3_BASE}${path}`, {
    headers: { "X-Api-Key": HEYGEN_API_KEY },
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`GET ${path} → ${r.status}: ${txt.slice(0, 300)}`);
  return JSON.parse(txt);
}

async function main() {
  console.log("brief word count:", CONCEPT_BRIEF.split(/\s+/).length);
  console.log("avatar_id:", CONCY_AVATAR_ID);

  // 1) Kick off the agent
  console.log("\n=== submit ===");
  const init = await post("/video-agents", {
    prompt: CONCEPT_BRIEF,
    avatar_id: CONCY_AVATAR_ID,
    orientation: "landscape",
  });
  const sessionId = init.data?.session_id;
  if (!sessionId) throw new Error(`no session_id: ${JSON.stringify(init)}`);
  console.log(`session_id=${sessionId}`);

  // 2) Poll the session until we have a video_id
  console.log("\n=== poll session ===");
  let videoId = null;
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    let s;
    try { s = await get(`/video-agents/${sessionId}`); }
    catch (e) { console.log(`  [${i}] session poll err: ${e.message}`); continue; }
    const d = s.data ?? {};
    console.log(`  [${i}] session status=${d.status} video_id=${d.video_id ?? "—"}`);
    if (d.video_id) { videoId = d.video_id; break; }
    if (d.status === "failed") throw new Error(`session failed: ${JSON.stringify(d)}`);
  }
  if (!videoId) throw new Error("timed out waiting for video_id");

  // 3) Poll the video until completed
  console.log("\n=== poll video ===");
  let videoUrl = null;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    let v;
    try { v = await get(`/videos/${videoId}`); }
    catch (e) { console.log(`  [${i}] video poll err: ${e.message}`); continue; }
    const d = v.data ?? {};
    console.log(`  [${i}] video status=${d.status} dur=${d.duration ?? "—"}s`);
    if (d.status === "completed" && d.video_url) { videoUrl = d.video_url; break; }
    if (d.status === "failed") throw new Error(`video failed: ${d.failure_message || JSON.stringify(d)}`);
  }
  if (!videoUrl) throw new Error("timed out waiting for video completion");

  // 4) Download MP4
  console.log("\n=== download ===");
  await mkdir("client/public/project-videos", { recursive: true });
  const buf = Buffer.from(await (await fetch(videoUrl)).arrayBuffer());
  await writeFile(OUT_FILE, buf);
  console.log(`✓ wrote ${OUT_FILE} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
