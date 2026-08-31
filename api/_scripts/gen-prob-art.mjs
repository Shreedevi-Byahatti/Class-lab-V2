// 16:9 STORY-BEAT art for "Is This Coin Lying to You?" (Grade 7 probability).
//
// Register: ClassLab's own look — the glossy rounded 3D of the tower and pizza
// lessons — AGED UP for twelve-year-olds: realistic teenage proportions, no
// oversized heads, slightly cooler grading. Aged up is a small delta on the
// house style, NOT a different rendering technique.
//
// STYLE IS INHERITED, NOT DESCRIBED — and the first pass got this exactly
// backwards. It said those words in this header and then anchored to an image
// generated from a text description, so the whole batch inherited an invented
// style: flat 2D digital illustration in cool daylight, next to a product that
// is warm glossy 3D. It read as a different app.
//
// So the anchors are now REAL SHIPPED CLASSLAB IMAGES (tower/maya-hello.jpg,
// pizza/nonna-apron.jpg) and the style string is the one gen-tower-art.mjs
// uses, with only the age changed. Never anchor to your own output.
//
// COMPOSITION RULE, learned from the first sample round: the coin kept coming
// back as an invisible speck in a wide empty frame. In this lesson the coin IS
// the subject, so every prompt states the framing explicitly.
//
// COUNTING RULE: nothing countable that the lesson quotes a number for may be
// drawn here. Eight tosses, forty drops, twenty spins all stay coded SVG.
// Diffusion cannot count, and this lesson is entirely about counting.
//
//   node api/_scripts/gen-prob-art.mjs --anchor      # generate the style anchor
//   node api/_scripts/gen-prob-art.mjs cap-table booth ...
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const OUT = new URL("../../client/public/tiny/prob/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const STYLE =
  "A high-quality, warm, smooth rounded 3D cartoon illustration in the style of a modern animated children's movie, matching the reference images EXACTLY in rendering technique, materials, palette and lighting: soft global illumination, gentle depth of field, cinematic warm lighting with a soft rim light and a golden glow, glossy friendly shading, cozy and inviting, a rich detailed background. RENDERED 3D, not a flat or painterly 2D illustration, and not a photograph. " +
  "Aged up for a TWELVE-year-old audience: realistic pre-teen proportions, no oversized heads and no baby faces, but the SAME glossy 3D rendering and the same warm golden light as the references. " +
  "NO real-world brand logos, NO trademarks, NO recognisable sportswear marks or stripes: all kit and packaging is plain and unbranded.";

const ANCHOR_SCENE =
  "TIGHT MEDIUM CLOSE-UP, chest-up, of a twelve-year-old football team captain in a navy kit, standing at the centre circle before kick-off. He holds a single silver coin up between thumb and forefinger, close to the camera and clearly in focus — the coin is LARGE in frame and unmistakably the subject. His expression is uncertain, weighing something up. The pitch, the waiting referee and the blurred teams fall away behind him in soft focus. Late afternoon light, long warm shadows.";

const JOBS = {
  "captain-coin": { scene: ANCHOR_SCENE },

  "coin-close": { scene:
    "EXTREME CLOSE-UP of the same silver coin from the reference, held between a boy's thumb and forefinger, filling most of the frame, sharp and detailed. Everything behind is a soft warm blur of green pitch and afternoon light. No faces, no crowd." },

  "teams-lining-up": { scene:
    "A WIDE shot of a school football pitch in late afternoon, two teams in navy and red lining up in their halves for kick-off, a referee walking to the centre circle. Warm low sun, long shadows, a small crowd of parents along the touchline. Nobody is holding anything up; this is the setting, not the moment." },

  "cap-table": { scene:
    "TIGHT CLOSE-UP, low camera almost at table height, of a single metal bottle cap lying on a scuffed wooden classroom table, open side facing up so the hollow underside is clearly visible. A twelve-year-old's hand hovers just above it, fingers open, having only just let go. The cap is LARGE in frame and unmistakably the subject. Warm classroom light, blurred exercise books behind." },

  "phone-game": { scene:
    "MEDIUM CLOSE-UP over a twelve-year-old girl's shoulder as she looks down at a phone held in both hands. On the screen is a colourful spin-to-win mobile game with a bright banner reading '40% CHANCE TO WIN'. Her expression is sceptical, unconvinced. The phone screen is LARGE in frame and readable. Warm indoor light, a blurred bedroom behind." },

  "lab-bench": { scene:
    "A MEDIUM shot of a bright school science-lab bench. In the middle sits a shallow felt-lined wooden tray with TWO large white dice in it, mid-bounce, clearly the subject. A twelve-year-old boy and girl lean in from either side, focused, watching the dice land. An open notebook of tally marks sits beside the tray, angled away so no number is legible. Cool daylight from tall windows." },

  "the-booth": { scene:
    "A WIDE shot of a bustling school carnival at dusk: a hand-painted wooden game booth in the foreground with a big colourful prize wheel mounted on it, bunting and string lights overhead, a stuffed-toy prize rack, a small cash tin on the counter, and a short queue of children waiting to play. A twelve-year-old girl stands behind the counter running the booth, pleased with herself. Warm festival light, a lively fairground behind." },

  "sealed-box": { scene:
    "TIGHT CLOSE-UP of a sealed grey cardboard box on a classroom desk, its lid taped shut, a single small lever or crank sticking out of one side. A twelve-year-old boy's hand rests on the crank. The box is LARGE in frame and unmistakably the subject; nothing about its contents is visible. Cool classroom light, blurred desks behind." },

  "two-shops": { scene:
    "A WIDE street-level shot at dusk of two brightly lit gaming arcade shopfronts standing side by side, almost mirror images: the left one signed 'GEMSPIN', the right one signed 'LUCKYDROP'. Each has an identical glowing poster in its window reading '40% CHANCE TO WIN'. The two fronts look deliberately, suspiciously alike. Neon glow, wet pavement reflections, a couple of teenagers passing between them." },

  "cousin-arcade": { scene:
    "MEDIUM CLOSE-UP of a small eight-year-old boy inside a bright arcade, looking up hopefully and holding out a folded twenty-dollar note in both hands towards the camera. Behind him, out of focus, two glowing game machines. His older cousin's shoulder is just in frame on one side. Warm arcade light, colourful bokeh." },

  "coin-and-die": { scene:
    "TIGHT CLOSE-UP of a silver coin and a single white six-sided die sitting side by side on a dark wooden table, both LARGE in frame, lit dramatically from one side with long shadows. Nothing else in the shot. The mood is a question left hanging." },
};

// Shipped production art. These define the house rendering — glossy 3D, golden
// rim light, warm palette — far more reliably than any sentence can.
const HOUSE = [
  "../../client/public/tiny/tower/maya-hello.jpg",   // outdoor, daylight, a child
  "../../client/public/tiny/pizza/nonna-apron.jpg",  // interior, warm lamplight
];
let anchorUrls = null;
async function anchors() {
  if (anchorUrls) return anchorUrls;
  anchorUrls = [];
  for (const rel of HOUSE) {
    const p = new URL(rel, import.meta.url);
    if (!existsSync(p)) throw new Error(`house anchor missing: ${rel}`);
    anchorUrls.push(await fal.storage.upload(new Blob([readFileSync(p)], { type: "image/jpeg" })));
  }
  console.log(`  (uploaded ${anchorUrls.length} shipped ClassLab images as the style anchors)`);
  return anchorUrls;
}

async function gen(key) {
  const j = JOBS[key];
  if (!j) { console.error("no such job:", key); return; }
  const model = "fal-ai/nano-banana-2/edit";
  const input = {
    prompt: `${STYLE}\n\n${j.scene}`,
    num_images: 1, output_format: "png", aspect_ratio: "16:9",
    image_urls: await anchors(),
  };
  console.log(`[gen] ${key} ...`);
  const { request_id } = await fal.queue.submit(model, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(model, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(model, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.png`, OUT), buf);
  console.log(`  saved ${key}.png (${(buf.length / 1024) | 0}KB)`);
}

const args = process.argv.slice(2).filter((a) => a !== "--anchor");
const keys = args.length ? args : Object.keys(JOBS);
for (const k of keys) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
