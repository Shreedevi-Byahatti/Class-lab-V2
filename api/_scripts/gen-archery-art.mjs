// Generate "Hawkeye: The Origin" (archery lesson) art via fal.ai nano-banana-2.
// Painterly cinematic comic style to MATCH comic-origin's bar (Suneet's call),
// ORIGINAL hero "Cole" (no Marvel IP; "Hawkeye" is only an earned nickname).
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs to
// client/public/demo/archery/ ONLY — no Supabase.
//
// Character consistency: generate the two reference sheets FIRST (ref-cole,
// ref-coach), then every panel ref-chains off them (nano-banana-2/edit with
// image_urls). refKey may be a string OR an array (multi-image reference for
// panels with both hero + coach).
//
//   node api/_scripts/gen-archery-art.mjs                 # refs first, then all
//   node api/_scripts/gen-archery-art.mjs ref-cole ref-coach   # just the anchors
//   node api/_scripts/gen-archery-art.mjs p-bigshow            # regen one (refs from disk)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

// ── Shared prompt scaffolding (matches comic-origin's cinematic DNA, warm carnival) ──
const STYLE =
  "Warm cinematic storybook comic-book illustration, clean confident ink linework, rich painterly rendering, dramatic golden-hour lighting with soft glow and rim light, lush saturated color, gentle halftone shading, high contrast, cinematic composition, high-appeal Pixar-meets-comic quality, professional digital illustration. World: a traveling fairground carnival at golden hour turning to dusk, red-and-white big-top tent, strings of warm bulb lights and triangular bunting, wooden archery target boards (concentric rings: white rim, black, blue, red, gold center) on wooden A-frame stands, rolling green hills and distant snow-capped mountains. VERY IMPORTANT: absolutely NO text, NO letters, NO words, NO numbers, NO speech bubbles, NO captions, NO logos, NO signage anywhere in the image.";

const SAFE =
  "Sport target archery only: colorful foam-fletched practice arrows; any arrow shown only nocked toward a round padded target board or a wooden shooting-gallery duck prop, never aimed at a person or animal; no violence, no blood, no weapons of war, no realistic hunting; kind warm expressions; wholesome and G-rated. Keep the character and key action centered with generous margins.";

const COLE =
  "Hero character COLE: an original 11-year-old carnival archer boy, wiry and light on his feet, warm brown skin, big expressive dark eyes, tousled dark-brown hair, an open determined joyful smile. He wears a rust-amber canvas performer's vest over a cream henley shirt with rolled sleeves, sturdy olive trousers, worn ankle boots, a brown leather arm-guard on his left forearm, a finger-tab glove on his right hand, a small red neckerchief, and a canvas quiver of bright-fletched practice arrows on his back. He carries a plain wooden recurve target bow. An ordinary carnival kid, NOT a superhero: no cape, no mask, no spandex, no purple costume, no logos. Keep him visually identical everywhere: same face, same hair, same outfit, same bow.";

const COLE_HOODIE =
  "The EXACT SAME boy Cole from the reference image (same face, same warm brown skin, same tousled dark-brown hair, same big dark eyes) but as a RUNAWAY, BEFORE he learns archery: wearing a plain grey hooded sweatshirt and a small worn backpack, NO bow, NO quiver, NO vest yet. Identical face and hair, only the clothes change.";

const COACH =
  "Mentor character COACH VEGA: a warm veteran carnival sharpshooter in his fifties, broad and sturdy, kind crinkled eyes, a big grey-flecked friendly mustache, a wide-brim felt hat, a mustard-yellow waistcoat over a rolled-sleeve shirt with suspenders, holding his own wooden recurve target bow. A gentle encouraging teacher, never menacing. Keep him visually identical everywhere.";

const DUCK =
  "the Comet Carnival mascot: a cheerful plush yellow duck wearing bright blue sunglasses, a friendly shooting-gallery prize.";

// key -> { chars, scene, aspect, refKey?: string|string[] }
const JOBS = {
  // ── (0) REFERENCE SHEETS — generate first, everything chains off these ──
  "ref-cole":  { chars: COLE,  aspect: "3:4", scene: "Full-body character reference sheet of COLE standing relaxed in a three-quarter front view, holding his wooden recurve bow at his side, calm confident smile, evenly lit on a simple warm neutral studio background, his whole outfit, arm-guard, red neckerchief and quiver of arrows clearly visible. Clean, appealing, consistent character design for reuse." },
  "ref-coach": { chars: COACH, aspect: "3:4", scene: "Full-body character reference sheet of COACH VEGA in a three-quarter front view, warm friendly smile, one hand resting on his bow, evenly lit on a simple warm neutral studio background, his whole outfit, hat, mustache and waistcoat clearly visible. Clean, appealing, consistent character design for reuse." },

  // ── (a) ONBOARDING SLIDES (16:9) — the pre-lesson hook carousel ──
  "onb-1-runaway": { chars: COLE_HOODIE, aspect: "16:9", refKey: "ref-cole", scene: "A lonely 11-year-old boy (Cole, grey hoodie, small backpack, no bow) stands at the grey quiet edge of a small town at dusk, hands in his pockets, looking off toward a distant warm glow of carnival lights on the horizon. Melancholy but hopeful, the first touch of golden light on his face." },
  "onb-2-lights": { chars: COLE_HOODIE, aspect: "16:9", refKey: "ref-cole", scene: "The same boy arrives wide-eyed at the gates of the Comet Carnival at golden hour: a red-and-white big-top, strings of warm bulb lights, colorful bunting, a ferris-wheel silhouette and popcorn carts behind him. Pure wonder on his face, backpack on one shoulder." },
  "onb-3-the-act": { chars: COACH, aspect: "16:9", refKey: ["ref-coach", "ref-cole"], scene: "COACH VEGA on a bunting-draped fairground stage mid trick-shot, an arrow flying toward a round archery target board, a small crowd gasping in warm silhouette, a bright spotlight. Showmanship and awe. Cole (small, in his grey hoodie) watches from the edge of the crowd, transfixed." },
  "onb-4-the-coach": { chars: COLE_HOODIE + " " + COACH, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "COACH VEGA kneels to the boy's level and warmly holds out a wooden recurve bow for Cole to take, a kind 'watch closely, kid' expression, soft string-light bokeh glowing behind them. Cole (grey hoodie) reaches for his first bow with awe. A gentle mentor moment." },
  "onb-5-become": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "Cole now fully transformed into the amber-vested carnival archer, standing tall and proud on the lit act-stage having just loosed an arrow into a distant target, a confident joyful grin, and a single red-tailed hawk just beginning to circle high in the warm dusk sky above him. Triumphant hero-shot." },

  // ── (b) STORY PANELS (16:9) — one hero beat per lesson step ──
  "p-runaway": { chars: COLE_HOODIE, aspect: "16:9", refKey: "ref-cole", scene: "Cole (grey hoodie, backpack) at the glowing carnival's edge at night, unable to look away from the distant archery act, warm string lights reflected in his wide eyes, the lit target stage tiny behind him. The pull of a new home." },
  "p-pickup": { chars: COLE + " " + COACH, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "COACH VEGA hands COLE his first bow at the practice range; Cole holds it for the first time, arms wobbling comically, a faintly glowing aiming dot drifting unsteadily in the air near a round target board. Beginner nerves, warm encouragement." },
  "p-steady": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "A focused three-quarter shot of COLE steadying his breath, bow drawn calm and level, one eye concentrating, the glowing aim now holding rock-steady on the gold bullseye of the target board. Quiet mastery beginning." },
  "p-coachseye": { chars: COLE + " " + COACH, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "COACH VEGA points at a big round archery target like a friendly teacher, one eyebrow raised in a warm quiz, while COLE thinks with a finger to his chin. A big concentric-ring target board between them at the practice range. A teaching-check beat." },
  "p-score": { chars: COLE, aspect: "16:9", refKey: ["ref-cole"], scene: "COLE looses an arrow into the gold center of a target board while beside the range a wooden carnival scoreboard with blank number panels lights up brightly, and the yellow duck mascot in blue sunglasses peeks up cheering. Points begin to count." },
  "p-climb": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "A warm carnival crowd in silhouette cheering wildly as COLE celebrates with a fist raised, a big fairground scoreboard climbing behind him (blank panels, no numbers), confetti in the golden air, the duck mascot bouncing. Rising triumph." },
  "p-cue": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "A tight, dramatic close shot of COLE at full draw, his fingers on the bowstring, breath held, one eye locked forward, warm spotlight rim-light — the single suspended split-second right before he releases the arrow. Timing and tension." },
  "p-halftime": { chars: COLE + " " + COACH, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "COACH VEGA and COLE share a calm water break behind the striped tent at dusk, Coach giving an encouraging pat on the shoulder, both smiling, bows resting nearby. A warm halftime checkpoint moment." },
  "p-read": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "COLE studies a target board thoughtfully, 'reading the rings' — the gold center glowing brightest, then red, blue and black rings outward, a subtle soft thought-glow linking his focused eye to the gold. Reading and deciding." },
  "p-nevermiss": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "COLE mid trick-shot with a relaxed showman grin, a tidy fan of arrows all clustered dead-center in the gold bullseye of the target board, warm awe-sparkles and a small cheering crowd. Effortless mastery." },
  "p-call": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "COLE theatrically CALLS his shot, pointing a confident showman's flourish at the distant target, the crowd hushing in anticipation, the yellow duck mascot popping up from the shooting-gallery and a fresh bright-fletched arrow loading. Signature-move energy." },
  "p-bigshow": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "NIGHT, inside the big-top: COLE stands alone in the center ring under a single warm spotlight against a deep indigo tent, bow drawn toward a target, a packed silhouetted crowd on its feet all around, a ringmaster gesturing him forward. High-drama grand finale, still warm and painterly." },
  "p-hawkeye": { chars: COLE, aspect: "16:9", refKey: "ref-cole", scene: "COLE triumphant with arms raised under the big-top spotlight as a real red-tailed hawk circles majestically above him, the crowd cheering, warm confetti and golden light everywhere. The hero moment where his nickname is born. Joyful and epic." },

  // ── (c) STAGE BACKDROPS (4:3) — painterly ENVIRONMENTS with a CLEAR CENTER.
  //    The game draws its own crisp target in the middle, so leave the center open. ──
  "bg-day": { chars: "", aspect: "4:3", scene: "An empty painterly carnival archery practice range at warm golden hour, composed as a BACKDROP with the whole CENTER of the frame left open and clear: a red-and-white big-top tent off to the left, strings of warm bulb lights and colorful bunting swagged across the top, a ferris-wheel silhouette and popcorn carts in the distance, rolling green hills and snow-capped mountains behind, soft green grass across the foreground. NO archery target board anywhere, NO people, NO characters, NO bow. Just the beautiful empty fairground environment with an open middle. Match the warm painterly style of the story." },
  "bg-night": { chars: "", aspect: "4:3", scene: "The painterly interior of a big-top circus tent at night, composed as a BACKDROP with the whole CENTER of the frame left open and clear: deep indigo and crimson striped tent walls curving up to a peak, warm glowing string lights and lanterns around the edges, a single soft warm spotlight pooling on the empty center-stage ground, rows of a silhouetted cheering crowd around the far edges. NO archery target board, NO people in the center, NO characters, NO bow. Just the dramatic empty big-top interior with an open, spotlit middle. Match the warm painterly style of the story." },

  // ── (d) MASCOTS (1:1, subject centered on plain bg for easy cutout) ──
  "duck-flat": { chars: "", aspect: "1:1", refKey: "duck-src", scene: "Re-illustrate the same cheerful yellow duck in blue sunglasses in this warm painterly comic style to match the world: standing front-facing, one wing giving a happy thumbs-up, cheerful pop-up reaction pose, centered on a plain flat pale background for easy cutout." },
  "hawk": { chars: "", aspect: "1:1", scene: "A friendly majestic red-tailed hawk in warm painterly comic style, wings spread mid circling glide, rich warm-brown and cream plumage, a bright noble eye, centered on a plain flat pale sky background for easy cutout. Wholesome and heroic, not scary." },
};

const OUT = new URL("../../client/public/demo/archery/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

// duck-src = the existing shipped duck.png, uploaded so duck-flat can re-illustrate it
async function refFor(key) {
  if (urls[key]) return urls[key];
  const fname = key === "duck-src" ? "duck.png" : `${key}.png`;
  const bytes = readFileSync(new URL(fname, OUT));
  const blob = new Blob([bytes], { type: "image/png" });
  const url = await fal.storage.upload(blob);
  urls[key] = url;
  console.log(`  (uploaded local ${fname} as ref)`);
  return url;
}

async function gen(key) {
  const j = JOBS[key];
  const refKeys = !j.refKey ? [] : Array.isArray(j.refKey) ? j.refKey : [j.refKey];
  const refUrls = [];
  for (const rk of refKeys) refUrls.push(await refFor(rk));
  const prompt = `${STYLE}\n\n${j.chars}\n\n${j.scene} ${SAFE}`.trim();
  const endpoint = refUrls.length ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: j.aspect };
  if (refUrls.length) input.image_urls = refUrls;
  console.log(`[gen] ${key} via ${endpoint}${refKeys.length ? ` (ref ${refKeys.join("+")})` : ""} ...`);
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

const ALL = [
  "ref-cole", "ref-coach",
  "onb-1-runaway", "onb-2-lights", "onb-3-the-act", "onb-4-the-coach", "onb-5-become",
  "p-runaway", "p-pickup", "p-steady", "p-coachseye", "p-score", "p-climb", "p-cue",
  "p-halftime", "p-read", "p-nevermiss", "p-call", "p-bigshow", "p-hawkeye",
  "bg-day", "bg-night", "duck-flat", "hawk",
];
const order = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order);
