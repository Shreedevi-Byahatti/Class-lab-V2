// Generate CLEAN single-character sprites for "Maya's Tower Crew" (Grade-2 place-value
// stage) — white background, one centered HUMAN kid character — so they can be matted to
// transparent PNGs and composited onto the procedural tower scene.
// Brand-new cast (no Tiny, no animals): Maya the kid site engineer + Inspector Sam.
// Reads FAL_KEY from api/.env. Writes to client/public/tiny/tower/cast/ ONLY.
//   Run all:    node api/_scripts/gen-tower-sprites.mjs
//   Regen some: node api/_scripts/gen-tower-sprites.mjs maya sam
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "Warm storybook cartoon character sprite, soft hand-painted gouache texture, thick friendly rounded dark-brown outlines, chunky simple rounded shapes, big friendly glossy 2-highlight eyes, a flat cheerful construction-site palette of mustard yellow, warm clay-orange, teal, mint-green and cream; a SINGLE happy CHILD character standing and facing the viewer, full body head-to-toe, centered, with a big clear empty margin of PLAIN PURE WHITE all around for easy cutout; flat pure #ffffff white background only, no scenery, no floor, no props behind, and ABSOLUTELY NO SHADOW anywhere — no ground shadow, no drop shadow, no soft shadow under the feet, the character sits directly on clean pure white with a crisp silhouette; VERY IMPORTANT: absolutely NO text, NO letters, NO numbers, NO words, NO logos anywhere.";

// The new human cast. Anchors have no refKey; variants reference their OWN clean cutout
// for maximum frame-to-frame consistency (same technique as the candy sprites).
const JOBS = {
  "maya": {
    scene: "Maya, a cheerful young girl construction-site engineer with warm brown skin and dark hair in two neat braids tucked under a bright mustard-yellow hard hat, wearing an orange hi-vis safety vest over a teal t-shirt and blue denim dungarees, holding a small rolled paper blueprint in one hand, standing confidently with a big warm friendly smile.",
  },
  "maya-blink": { refKey: "maya", scene: "Maya, the same girl engineer in the mustard hard hat, orange vest and denim dungarees holding her rolled blueprint, in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink (soft curved closed-eye lines); everything else pixel-identical." },
  "maya-cheer": { refKey: "maya", scene: "Maya, the same girl engineer in the mustard hard hat and orange vest, in the same size, cheering joyfully with both arms thrown up high, eyes shut in delight and a big open happy smile." },
  "maya-point": { refKey: "maya", scene: "Maya, the same girl engineer in the mustard hard hat and orange vest, in the same size, smiling and pointing upward with one hand as if showing a number, encouraging and warm." },
  "sam": {
    scene: "Sam, a friendly young boy building inspector with light tan skin and short curly black hair under a clean white hard hat, wearing a teal inspector's vest over a cream shirt, holding a small wooden clipboard with a tiny checklist in one hand and giving a cheerful approving thumbs-up with the other.",
  },
  "sam-blink": { refKey: "sam", scene: "Sam, the same boy inspector in the white hard hat and teal vest holding his clipboard, in the EXACT same pose and position and size, the ONLY change is both eyes gently closed in a happy mid-blink; everything else pixel-identical." },
  "sam-happy": { refKey: "sam", scene: "Sam, the same boy inspector in the white hard hat and teal vest, in the same size, happily raising his clipboard with both arms up in celebration, eyes shut in a big delighted smile." },
};

const OUT = new URL("../../client/public/tiny/tower/cast/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

async function refFor(key) {
  if (urls[key]) return urls[key];
  for (const ext of ["png", "jpg"]) {
    const path = new URL(`${key}.raw.${ext}`, OUT);
    if (existsSync(path)) {
      const url = await fal.storage.upload(new Blob([readFileSync(path)], { type: `image/${ext === "jpg" ? "jpeg" : "png"}` }));
      urls[key] = url;
      return url;
    }
  }
  throw new Error(`no ref image for ${key} (generate the anchor first)`);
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

// anchors first so their raw.png exist on disk before the variants upload them as refs
const order = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order.join(", "));
