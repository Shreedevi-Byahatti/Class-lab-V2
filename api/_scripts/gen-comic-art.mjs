// Generate comic-demo art via fal.ai nano-banana-2 (onboarding NOVA story panels
// + real seed art). Reads FAL_KEY from api/.env (never printed). Writes local
// PNGs to client/public/demo/comic/ ONLY — no Supabase. Character consistency:
// generate the NOVA "reveal" panel first, then use it as an edit reference for
// the other NOVA panels.  Run: node api/_scripts/gen-comic-art.mjs
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "Bold modern superhero comic-book illustration, clean confident ink linework, flat vibrant saturated colors, dramatic rim lighting and glow, subtle halftone shading, high contrast, cinematic composition, professional digital comic art. VERY IMPORTANT: absolutely NO text, NO letters, NO words, NO speech bubbles, NO captions, NO logos, NO writing anywhere in the image. COMPOSITION RULE for wide story scenes: keep every face, character and important object clear of the BOTTOM 20% of the frame — a caption band is drawn over that strip in the product. Put ground, floor, table or plain background there instead.";
const NOVA =
  "Hero character NOVA: a brave teenager superhero powered by light, warm medium-brown skin, short dark tousled hair, wearing a sleek electric-blue and deep-purple bodysuit with a glowing golden lightning-bolt emblem on the chest, a red domino eye-mask, and a flowing purple cape, radiating soft golden-blue energy. Keep this character visually identical across panels.";
const STATIC =
  "Villain character STATIC: a menacing glitch-monster made of broken television static and digital corruption, a jagged angular body of shattered magenta and cyan pixels, crackling electric distortion and glitch scanlines, a wide crackling grin of jagged teeth, unstable and chaotic.";
const SAFE = "Wholesome, kid-friendly, non-violent, bright and heroic.";

// key -> { chars, scene, aspect, refKey? }  (refKey pulls a previously-made image as an edit reference)
const JOBS = {
  "story-2": { chars: NOVA, aspect: "16:9", scene: "Epic superhero origin transformation: a massive bolt of cosmic light crashes down and an ordinary teenager transforms into the glowing superhero, bursting upward mid-air with arms thrown wide, radiant golden and electric-blue energy exploding outward, dramatic heroic low angle, awe and power." },
  "story-1": { chars: "", aspect: "16:9", refKey: "story-2", scene: "The EXACT SAME teenager from the reference image — same face, same warm medium-brown skin, same short dark tousled hair — but BEFORE getting any powers: wearing an ordinary plain grey hoodie and jeans, NO costume, NO mask, NO cape, NO glow. She stands small and bored on a quiet grey rainy city street at dusk with a skateboard under one foot, muted desaturated grey-blue palette, one faint mysterious spark of golden light glinting far away in the sky above her. Ordinary life, the day before everything changes." },
  "story-3": { chars: NOVA + " " + STATIC, aspect: "16:9", refKey: "story-2", scene: "The glowing superhero stands braced and ready on a rooftop at night, facing off against the menacing glitch-villain opposite them, electricity crackling in the air between them, dark stormy sky, intense dramatic hero-versus-villain standoff." },
  "story-4": { chars: NOVA + " " + STATIC, aspect: "16:9", refKey: "story-2", scene: "The glowing superhero (the SAME hero from the reference image) lunges forward in horror, reaching out, as the glitch-villain gleefully smashes her open comic book: the book's four separate panels are being violently fused into ONE single corrupted 2x2 square, glitch scanlines and magenta-cyan pixel distortion warping the pictures, pages swirling. Her own story, crushed into one glued frame before her eyes." },
  "story-5": { chars: NOVA, aspect: "16:9", refKey: "story-2", scene: "The glowing superhero fights back by CODING at a giant floating holographic screen glowing with streams of bright green code, brilliant beams of light shooting from the screen and slicing a jumbled glitchy image cleanly apart into four separate neat comic panels, focused and determined, futuristic tech-hero scene, dramatic glow." },
  "story-6": { chars: NOVA, aspect: "16:9", refKey: "story-2", scene: "Triumphant victory finale: the glowing superhero proudly holds a finished glossy printed comic book up high overhead, golden celebratory light and floating confetti, the defeated glitch-villain dissolving into harmless sparks in the background, a joyful heroic shipping-day moment." },
  // ---- flagship (comic-origin) story panels: STATIC's escalation ----
  "border-eater": { chars: NOVA + " " + STATIC, aspect: "16:9", refKey: "story-4", scene: "The glitch-villain crouches over four separate comic panels laid on the ground and DEVOURS their border frames: it bites and tears the black frame lines off the panels like eating wire, leaving the four pictures raw and exposed with ragged unprotected edges, magenta-cyan glitch crumbs falling from its mouth. The glowing superhero sprints toward it from the side, too slow to stop it panel by panel. Frantic, hungry, kinetic." },
  "blank-cover": { chars: NOVA + " " + STATIC, aspect: "16:9", refKey: "story-5", scene: "The glitch-villain drags a crackling static claw across a large comic book cover propped upright: the TOP THIRD of the cover is wiped to blank grey static, erasing where a title should be, while the hero art below still survives. The glowing superhero watches with clenched fists, determined. The theft of a name, quiet menace." },
  "scatter": { chars: STATIC, aspect: "16:9", refKey: "story-4", scene: "A cold glitch-wind blast from the villain flings five finished comic pages spinning high into a dark stormy sky above city rooftops, pages tumbling in different directions, each page glowing faintly at the edges, the villain laughing below dissolving into static pixels. Chaotic, airborne, the final tantrum." },
  "victory-sealed": { chars: NOVA, aspect: "16:9", refKey: "story-2", scene: "Triumphant beat: the glowing superhero stands guard in front of four comic panels now sealed inside THICK glowing colored border frames, arms crossed, confident smile, while behind them harmless grey static sparks fizzle out on the ground. The frames radiate a protective glow. Calm after the battle, sealed and safe." },
  "hero": { chars: "", aspect: "1:1", scene: "A single heroic full-body portrait of ONE brave teenager superhero in a vibrant comic-book style, dynamic confident pose, colorful costume with a cape and a glowing chest emblem, dramatic comic lighting, simple clean background — the star of a comic-book cover." },
  "strip": { chars: "", aspect: "1:1", refKey: "hero", scene: "ONE comic-book page divided into a clean even 2x2 grid of four separate action panels with bold thick solid black borders between them, showing the EXACT SAME superhero as the reference image (same face, same hair, same costume, same colours) across four dramatic moments: top-left a confident hero pose, top-right spotting danger, bottom-left leaping into action, bottom-right a triumphant victory. The identical hero in all four panels, four clearly distinct equal panels in a tidy 2x2 grid." },
};

const OUT = new URL("../../client/public/demo/comic/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

// A ref image may come from THIS run (urls) or an earlier run's PNG on disk —
// upload the local file to fal storage so partial regens keep the same anchor.
async function refFor(key) {
  if (urls[key]) return urls[key];
  const path = new URL(`${key}.png`, OUT);
  const bytes = readFileSync(path);
  const blob = new Blob([bytes], { type: "image/png" });
  const url = await fal.storage.upload(blob);
  urls[key] = url;
  console.log(`  (uploaded local ${key}.png as ref)`);
  return url;
}

async function gen(key) {
  const j = JOBS[key];
  const refUrl = j.refKey ? await refFor(j.refKey) : null;
  const prompt = `${STYLE}\n\n${j.chars}\n\n${j.scene} ${SAFE}`.trim();
  const endpoint = refUrl ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: j.aspect };
  if (refUrl) input.image_urls = [refUrl];
  console.log(`[gen] ${key} via ${endpoint}${refUrl ? ` (ref ${j.refKey})` : ""} ...`);
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key, request_id); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  urls[key] = url;
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.png`, OUT), buf);
  console.log(`  saved ${key}.png (${(buf.length / 1024 | 0)}KB)`);
}

// story-2 first (the NOVA reference), then the rest. Pass keys as CLI args to
// regenerate only those (refs resolve from disk): node gen-comic-art.mjs story-1 story-4
const order = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["story-2", "story-1", "story-3", "story-4", "story-5", "story-6", "hero", "strip"];
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order);
