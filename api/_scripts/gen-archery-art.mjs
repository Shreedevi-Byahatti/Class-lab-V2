// Generate "Hawkeye: The Origin" (archery lesson) art via fal.ai nano-banana-2.
// STYLE PIVOT (Suneet 3/10 -> redo): BOLD SUPERHERO COMIC-BOOK, CITY ROOFTOPS,
// ACTION. Original masked archer hero "Cole" (no Marvel IP; "Hawkeye" = earned
// nickname). Reads FAL_KEY from api/.env. Writes client/public/demo/archery/ only.
//
// The approved hero sample is pre-copied to ref-cole.png (the anchor); every
// panel ref-chains off it (nano-banana-2/edit). refKey may be a string OR array.
//
//   node api/_scripts/gen-archery-art.mjs                # all (ref-cole must exist)
//   node api/_scripts/gen-archery-art.mjs p-bigshow      # regen one
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

// NOTE: keep this prompt free of emphatic ALL-CAPS words (ONLY, NO, ANY, NEVER,
// ABSOLUTELY, CRITICAL, REAL). nano-banana renders such words as literal neon
// signage text ("ONLY"/"ABSOLUTELY"), which breaks the no-text rule.
const STYLE =
  "Bold modern superhero comic-book illustration, clean confident ink linework, flat vibrant saturated colors, dramatic rim lighting and neon glow, bold halftone shading, high contrast, dynamic cinematic action composition with real energy and motion, professional digital comic art. Modern city setting: skyscrapers, rooftops, glowing windows, moody dusk-to-night sky lit with colorful neon glow. Render every sign and billboard as blank abstract blocks and stripes of colored neon light and simple geometric shapes, with no writing on them. There must be no text of any kind anywhere in the image: no letters, no words, no numbers, no glyphs, no fake writing, no speech bubbles, no captions, no logos, and no holographic huds, scoreboards, dashboards or readable displays. Any lettering or number is a mistake; keep every surface clean and blank.";
const SAFE =
  "Heroic and wholesome, G-rated for kids: sport and target archery, any arrow pointed at a round training target or mark, never at a person or animal; no blood, no realistic weapons of war, no scary violence; brave, cool, kid-friendly. Any hawk is a natural living hawk with feathers, never robotic, cyborg, mechanical or armored. Keep the character and key action centered with generous margins. Keep all signage blank with no letters or numbers.";

const HERO =
  "Hero character COLE: an athletic 12-year-old archer hero, warm brown skin, sharp determined eyes, short dark tousled hair. He wears a cool modern urban archer-hero outfit: a fitted charcoal-grey and deep-crimson hooded jacket with the hood up, a slim dark domino eye-mask, fingerless gloves, a leather arm-guard, and a sleek quiver of arrows on his back, holding a modern matte-black recurve bow. Agile, brave, heroic. An ORIGINAL character, NOT Marvel's Hawkeye: no purple Avengers costume, no chest logo, no trademark. Keep him visually identical everywhere: same face, same outfit, same bow.";
const CIVILIAN =
  "The EXACT SAME kid Cole from the reference (same face, same warm brown skin, same dark tousled hair, same sharp eyes) but as an ORDINARY CITY KID before he becomes a hero: wearing a plain grey hoodie and a worn backpack, NO mask, NO hero jacket, NO bow yet. Identical face, only the clothes change.";
const MENTOR =
  "Mentor character VEGA: a rugged veteran archer in his fifties, greying hair and short stubble, a weathered dark tactical coat, fingerless gloves, a compound bow, a wise and encouraging trainer. A cool comic mentor, never menacing. Keep him visually consistent everywhere.";
const SHADOW =
  "Antagonist THE SHADOW: a lean masked saboteur RIVAL rendered almost entirely as a cool dark silhouette, hooded cloak and a slim mask, edged with a thin cold blue-violet neon rim light. Mysterious and stylish like a rival in a caper. NEVER scary, NEVER holding a weapon, NEVER menacing or violent toward anyone, no gore. A shadowy rival you OUTSMART, not a threat. Keep him consistent everywhere: always a rim-lit silhouette, face never fully shown.";

// key -> { chars, scene, aspect, refKey?: string|string[] }
const JOBS = {
  // ref-cole = the approved hero anchor (pre-copied to disk, NOT generated here)
  "ref-coach": { chars: MENTOR, aspect: "3:4", scene: "Full-body character reference of VEGA the veteran archer mentor, three-quarter front view on a city rooftop at dusk, compound bow in hand, confident and warm, whole outfit visible for reuse as a character reference. Bold comic style." },

  // ── ONBOARDING (16:9) ──
  "onb-1-runaway": { chars: CIVILIAN, aspect: "16:9", refKey: "ref-cole", scene: "Cole as an ordinary sharp-eyed city kid (plain grey hoodie, backpack, NO mask, NO bow) standing on a gritty neon-lit city street at dusk, looking UP with longing at the rooftops high above, a tiny archer-hero silhouette perched on a distant rooftop catching his eye. The ordinary-life origin, the moment before everything changes." },
  "onb-2-lights": { chars: CIVILIAN + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "Cole (grey hoodie, no mask, on a fire escape) stares up in awe as, high above him against the neon skyline, VEGA the veteran archer (an older man, grey stubble, weathered dark trench coat, compound bow) lands a perfect glowing trick-shot on a rooftop. The rooftop legend Cole idolizes is clearly the same older trench-coat archer, NOT a young spandex superhero. Dramatic low angle, the inspiring moment that lights a fire in him." },
  "onb-3-the-act": { chars: MENTOR, aspect: "16:9", refKey: ["ref-coach", "ref-cole"], scene: "VEGA the veteran archer on a rooftop at dusk, mid trick-shot, a glowing arrow streaking toward a rooftop target, the neon city skyline behind, dramatic and cool. Cole (small, grey hoodie) watches from a lower rooftop, amazed." },
  "onb-4-the-coach": { chars: CIVILIAN + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "On a rooftop training range at dusk, VEGA holds out a matte-black recurve bow for Cole to take, a 'you have got the eye, kid' look, the neon city glowing behind them. Cole (grey hoodie, about to begin his hero journey) reaches for his first bow with awe." },
  "onb-5-become": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "Cole now fully transformed into the masked archer hero, standing heroic on a high rooftop having just loosed a glowing arrow, a hawk beginning to circle overhead, the glittering neon city spread out below, triumphant epic hero-shot." },

  // ── STORY PANELS (16:9) ──
  "p-runaway": { chars: CIVILIAN, aspect: "16:9", refKey: "ref-cole", scene: "Cole, an ordinary city kid (grey hoodie, backpack, no mask, no bow), stands on a rain-slick neon city street at dusk, gazing up at the rooftops where a hero-archer silhouette flips between buildings. Sharp determined eyes. His origin, the pull of a bigger destiny." },
  "p-spotted": { chars: MENTOR + " " + CIVILIAN, aspect: "16:9", refKey: ["ref-coach", "ref-cole"], scene: "A tense DARK rooftop at night during a city-wide BLACKOUT: the skyline behind is mostly black, only a few scattered windows and one lone distant beacon still glowing against a near-black sky, cold blue moonlight. VEGA the veteran archer, crouched and pinned on the dark rooftop, TURNS and locks eyes with COLE, an ordinary hooded kid (grey hoodie, backpack, NO mask, NO bow) beside her, a grave look that says 'you are the only one who can make this shot.' Cole looks up, determined and a little scared. A real hawk wheels small in the dark sky. Cinematic, dramatic, low light, the electric moment the mission begins. Mostly dark, lit by moonlight and the faint glow of the one surviving beacon." },
  "p-pickup": { chars: HERO + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "VEGA hands COLE his first bow on a rooftop training range at dusk; Cole grips it for the first time, a glowing aim-dot drifting unsteadily in the air near a rooftop target, the neon skyline behind. Beginner nerves, cool mentor energy." },
  "p-steady": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "A focused action shot of COLE steadying his breath on a rooftop, bow drawn calm and level, one masked eye locked forward, the glowing aim now holding rock-steady on the gold bullseye of a rooftop target, neon city behind. Mastery beginning." },
  "p-coachseye": { chars: HERO + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "VEGA points at a rooftop target like a teacher, a friendly challenging look, while COLE thinks, finger to chin. A big concentric-ring target between them on the rooftop, neon city skyline behind. A teaching-check beat." },
  "p-score": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE looses a glowing arrow that strikes the gold bullseye of a rooftop target, a big bright burst of golden light and radiating sparks igniting at the point of impact, a real hawk companion swooping in to celebrate. Dynamic, neon city night, the thrill of scoring a hit. No writing anywhere." },
  "p-climb": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE nailing shot after shot on the rooftop, arrows streaking with bold speed lines, a bright rising trail of golden energy and light sweeping upward beside him, energetic fist of triumph, the hawk soaring, neon skyline. Rising momentum. No writing anywhere." },
  "p-cue": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "A tight, dramatic close-up of COLE at full draw on a rooftop at night, fingers on the string, breath held, one masked eye locked forward, neon rim light, speed-lines converging, the electric split-second right before he looses the arrow. Pure timing and tension." },
  "p-halftime": { chars: HERO + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "COLE and VEGA take a breather on a rooftop ledge at night, Vega giving an encouraging nod, both cool and confident, bows resting, the glittering neon city spread out behind them. A calm mid-mission checkpoint." },
  "p-read": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE on a DARK NIGHT rooftop (deep navy-black sky, NO sunset, NO orange) studies a rooftop target intently, reading the rings: the gold center glowing brightest, then red, blue and black outward, a glowing thought-line linking his sharp masked eye to the gold. ONE single real hawk perched nearby. Moody dark blackout city behind with only scattered lights, cold blue tones, focus and decision." },
  "p-nevermiss": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE mid trick-shot with a confident smirk, a tidy fan of arrows all clustered dead-center in the gold of a rooftop target, energy sparks and speed lines, the hawk soaring, neon skyline. Effortless mastery." },
  // ── RANK PROMOTIONS (16:9) — the mid-lesson cards ──
  // Hawkeye names you at the end; these are the two ranks on the way there, shown
  // when a child finishes the check (step 5) and the whole panel (step 8). Each
  // must read as an EARNED moment on its own, because a child may stop here.
  "rank-recruit": { chars: HERO + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "A proud promotion beat on a rooftop at night: VEGA the veteran archer grips COLE's shoulder with an approving nod, and behind them ONE district of the skyline has just blazed back to life, a warm band of glowing windows and street light cutting across an otherwise dark city. Cole stands tall with his bow lowered, masked, quietly proud, a real hawk wheeling high above. The first win of a long night, earned and warm, most of the city still dark beyond the lit district." },
  "rank-marksman": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE the masked archer stands calm and centered on a rooftop, bow lowered after a perfect volley, facing a big concentric ring target where four arrows have landed cleanly, one in each coloured band from the gold centre outward. He is relaxed and precise, the look of someone who has covered every case. Behind him much more of the neon skyline is lit than before, though a few dark blocks remain. Confident mastery, cool and composed." },

  "p-call": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE theatrically CALLS his shot, pointing a confident flourish at a distant target across the rooftops, the hawk companion screeching a signal, a fresh glowing arrow nocking, neon city night, showman-hero energy." },
  "p-bigshow": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "EPIC neon-night rooftop showdown: COLE alone on the edge of the tallest rooftop under a huge moon and blazing neon, bow drawn toward a distant glowing target across a wide gap, the entire glittering city spread far below, dramatic low hero-angle, the single biggest most important shot. Cinematic climax." },
  "p-hawkeye": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE triumphant on the rooftop, bow raised high, a real hawk circling majestically above him against the blazing neon skyline, the whole city lit up celebrating below. The hero moment where his name is born. Joyful and epic." },

  // ── STAGE BACKDROPS (4:3, clear center for the game target) ──
  "bg-day": { chars: "", aspect: "4:3", scene: "A city rooftop archery training range at golden-hour dusk, composed as a clean BACKDROP with the whole CENTER of the frame open and clear: a dramatic skyline of skyscrapers and glowing neon signs across the background, rooftop ledges, water towers, satellite dishes, vents and antennas around the edges, warm-to-cool moody comic lighting. NO target, NO people, NO characters, NO bow anywhere. Just the heroic empty city-rooftop environment with an open middle ready for a target. Bold comic style." },
  "bg-night": { chars: "", aspect: "4:3", scene: "A high city rooftop at deep night, composed as a clean BACKDROP with the whole CENTER of the frame open and clear: a blazing neon skyline of skyscrapers, a huge moon, glowing billboards and searchlights across the background, dramatic rooftop ledges, antennas and water towers around the edges, intense cinematic comic lighting. NO target, NO people, NO characters, NO bow anywhere. Just the epic empty night-rooftop showdown environment with an open middle ready for a target. Bold comic style." },

  // ── MISSION REBOOT: "One Night to Save the City" ──
  "p-shadow": { chars: SHADOW, aspect: "16:9", scene: "THE SHADOW, a cool masked saboteur rival, crouched in silhouette on a far rooftop across a wide gap, one gloved hand hauling down a big glowing breaker lever so a cluster of neon towers behind it goes dark, a thin cold blue-violet rim light tracing the edge of the hooded silhouette, the darkened city stretching below, a real hawk wheeling small in the distance. Mysterious, stylish, a rival in a caper, never menacing. Dramatic low angle." },
  "p-blackout": { chars: "", aspect: "16:9", refKey: "bg-night", scene: "A sweeping cinematic wide shot of the modern city at the exact moment the lights DIE: skyscrapers and rooftops plunging into darkness district by district, only a scattering of windows and one lone distant beacon still glowing against a near-black sky, the power visibly draining across the skyline in a dark rippling wave, a real hawk wheeling small against the dark. Ominous but wondrous, the night everything goes dark. No people, focus on the dramatic darkening city." },
  "p-beacon": { chars: HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE the masked archer looses a glowing signal-arrow across the rooftops and STRIKES a tall dark beacon atop a near tower; the beacon bursts brilliantly back to life in a radiant halo of warm light that shoves the surrounding darkness back, sparks radiating from the impact, a real hawk swooping in to celebrate, the blacked-out neon city just beginning to glow again behind. The thrill of relighting the city one beacon at a time." },
  "p-turret": { chars: HERO + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "On a sparking rooftop at night, VEGA's clever auto-turret, a compact mounted bow-gadget bristling with arrows on a little swivel tripod, FIRES but MISSES, its arrow sailing wide of the glowing gold ring target and thudding harmlessly off to the side, a shower of electric sparks and a puff of smoke showing the malfunction. COLE and VEGA lean in with puzzled 'what went wrong?' looks. A comic 'the machine is misfiring, let us fix it' debugging beat. The turret is a friendly gadget aimed only at the target, not a weapon." },
  "bg-blackout": { chars: "", aspect: "4:3", scene: "A high city rooftop during a total blackout, composed as a clean BACKDROP with the whole CENTER of the frame open and clear: a mostly-dark skyline of skyscrapers with only a scattering of dim windows and one lone distant beacon still glowing far off against a near-black sky, rooftop ledges, dark water towers, antennas and vents around the edges deep in shadow, moody low-key cinematic comic lighting in cold blue darkness. NO target, NO people, NO characters, NO bow anywhere. Just the dark blacked-out city-rooftop environment with an open middle ready for a target. Bold comic style." },
  "bg-blaze": { chars: "", aspect: "4:3", scene: "A high city rooftop with the whole city BLAZING back to life, composed as a clean BACKDROP with the whole CENTER of the frame open and clear: a triumphant skyline of skyscrapers all lit in warm golden and vibrant neon light, every window and billboard glowing, beacons flaring, searchlights sweeping a clear night sky, rooftop ledges, water towers and antennas around the edges catching the warm glow, jubilant cinematic comic lighting. NO target, NO people, NO characters, NO bow anywhere. Just the fully-relit celebrating city-rooftop environment with an open middle ready for a target. Bold comic style." },

  // ── HAWK MASCOT (1:1, subject centered on plain bg for cutout) ──
  "hawk": { chars: "", aspect: "1:1", scene: "A fierce heroic hawk companion in bold superhero comic style, wings spread mid dramatic swoop, rich brown and cream plumage with a bright noble eye, a faint neon rim light, centered on a plain flat pale background for easy cutout. Cool and heroic, kid-friendly, not scary." },

  // ── THE SHADOW made VISIBLE in the lesson (his sabotage beats S7/S8/S9) ──
  // S7 debug: the Shadow rigged Vega's turret.
  "p-turret": { chars: SHADOW + " " + HERO + " " + MENTOR, aspect: "16:9", refKey: ["ref-cole", "ref-coach"], scene: "On a sparking rooftop at night, THE SHADOW (a cool hooded silhouette edged in cold blue-violet rim light, face never shown) is caught slinking away over a far ledge after crossing the wires on VEGA's clever little auto-turret; the compact mounted bow-gadget on its swivel tripod FIRES but MISSES, its arrow sailing wide of the glowing gold ring target in a shower of electric sparks and a puff of smoke. In the foreground COLE and VEGA lean in with puzzled 'the Shadow sabotaged it, let us fix it' looks. A comic debugging beat; the turret is a friendly gadget aimed only at the round target, never a weapon." },
  // S8 randomness: the Shadow cut the power, Cole shoots blind.
  "p-dark": { chars: SHADOW + " " + HERO, aspect: "16:9", refKey: "ref-cole", scene: "A near pitch-dark rooftop during a total blackout: across a wide gap THE SHADOW (a cold blue-violet rim-lit hooded silhouette, face never shown) has just hauled down a big power switch, plunging the district behind him into darkness. In the foreground COLE the masked archer draws his bow in the near-total dark, unable to see clearly, his faint glowing aim-dot jumping to scattered random spots, a few arrows landing all over a dim concentric-ring rooftop target, cold moonlight the only light. Shooting BLIND in the dark, tense and moody, deep navy-black tones." },
  // S9 broadcast: the Shadow jams the signal, Cole breaks through.
  "p-call": { chars: SHADOW + " " + HERO, aspect: "16:9", refKey: "ref-cole", scene: "COLE the masked archer looses one brilliant golden signal-arrow that BLASTS THROUGH a shimmering wall of cold blue-violet interference that THE SHADOW (a rim-lit hooded silhouette across the rooftops, face never shown) is projecting to jam the city's signal; the bright arrow and a real hawk carrying the all-clear punch past the jamming, and far rooftops start lighting up in a bright chain behind them, the Shadow's silhouette recoiling. Triumphant, the signal getting through against the rival." },
};

const OUT = new URL("../../client/public/demo/archery/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};
async function refFor(key) {
  if (urls[key]) return urls[key];
  const bytes = readFileSync(new URL(`${key}.png`, OUT));
  const url = await fal.storage.upload(new Blob([bytes], { type: "image/png" }));
  urls[key] = url; console.log(`  (uploaded ${key}.png as ref)`); return url;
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
    if (st.status === "FAILED") { console.error("FAILED", key); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  urls[key] = url;
  writeFileSync(new URL(`${key}.png`, OUT), Buffer.from(await (await fetch(url)).arrayBuffer()));
  console.log(`  saved ${key}.png`);
}
const ALL = [
  "ref-coach",
  "onb-1-runaway", "onb-2-lights", "onb-3-the-act", "onb-4-the-coach", "onb-5-become",
  "p-runaway", "p-pickup", "p-steady", "p-coachseye", "p-score", "p-climb", "p-cue",
  "p-halftime", "p-read", "p-nevermiss", "p-call", "p-bigshow", "p-hawkeye",
  "rank-recruit", "rank-marksman",
  "bg-day", "bg-night", "hawk",
];
const order = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order);
