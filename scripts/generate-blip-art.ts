/**
 * Story art for AI Studio Lesson 1 "The Hatch" (blip-l1-hatch).
 *
 * Modelled on scripts/generate-backdrop.ts — fal.ai, poll the queue, download,
 * write into client/public. Six story beats, one image each, in the same
 * cinematic storybook register the Tiny lessons ship (see
 * client/public/tiny/l3/hook-livingroom.jpg): 16:9, soft volumetric light, the
 * hero small in a big world, no text anywhere in frame.
 *
 * The Blip is described IDENTICALLY in every prompt (BLIP_SHEET below) so the
 * same character survives all six images — the module's whole hook is that the
 * child is raising THIS creature, and a different robot per slide breaks it.
 *
 * Run locally (needs FAL_KEY, which is not in the repo). The fal client is a
 * dependency of the api workspace, so run it from there — same as
 * validate:lessons does:
 *
 *     cd class-lab
 *     pnpm art:blip           # generate the six images (key read from api/.env)
 *     pnpm art:blip --wire    # …and point the lesson beats at them
 *     pnpm art:optimize       # REQUIRED: shrink to JPEG + write the .webp twins
 *
 * Cost: 6 images on nano-banana-pro. Re-running overwrites; delete a file and
 * re-run to redo just that one (existing files are skipped).
 */
import { fal } from "@fal-ai/client";
import { writeFile, mkdir, access } from "node:fs/promises";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** Repo root, derived from this file — the script is run from the api
 *  workspace (that is where @fal-ai/client is installed), so cwd is not it. */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The key. Prefer the environment, otherwise read FAL_KEY out of the local
 * api/.env (it is already there — see api/.env.example — and is gitignored),
 * so nobody has to paste a secret onto a command line. This reads that one
 * variable for image generation only: no database, no API calls, nothing
 * written anywhere but client/public.
 */
function resolveFalKey(): string | null {
  const fromEnv = process.env.FAL_KEY?.trim();
  if (isUsable(fromEnv)) return fromEnv!;
  for (const rel of ["api/.env", ".env"]) {
    try {
      const line = readFileSync(join(ROOT, rel), "utf8")
        .split(/\r?\n/)
        .find((l) => l.startsWith("FAL_KEY="));
      const v = line?.slice("FAL_KEY=".length).trim().replace(/^["']|["']$/g, "");
      if (isUsable(v)) { console.log(`[key] using FAL_KEY from ${rel}`); return v!; }
    } catch { /* file not there; try the next one */ }
  }
  return null;
}
/** Rejects the empty string and, importantly, a pasted placeholder: an
 *  ellipsis or any non-ASCII cannot go in an HTTP header, and the failure it
 *  causes deep inside fetch is unreadable. */
function isUsable(v: string | undefined): boolean {
  return !!v && v.length > 8 && /^[\x20-\x7e]+$/.test(v);
}

const FAL_KEY = resolveFalKey();
if (!FAL_KEY) {
  console.error(
    "\nNo usable FAL_KEY found.\n" +
    "  • Expected it in api/.env as   FAL_KEY=your_real_key\n" +
    "  • or pass it for one run:      FAL_KEY=your_real_key pnpm art:blip\n" +
    "\nNote: paste the ACTUAL key. A literal placeholder (…) is rejected here\n" +
    "because it fails later inside fetch with an unreadable ByteString error.\n",
  );
  process.exit(1);
}
fal.config({ credentials: FAL_KEY });

const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";
const WIRE = process.argv.includes("--wire");
const OUT_DIR = join(ROOT, "client", "public", "tiny", "blip");

/** The character sheet — repeated verbatim in every prompt. */
const BLIP_SHEET =
  "The robot is small and boxy with softly rounded corners, about the size of a school backpack, " +
  "matte lavender-grey metal panels with a darker violet visor face, TWO large round glowing eyes like " +
  "little projector lenses, a short antenna on top ending in a small violet bulb, stubby simple limbs, " +
  "friendly and toy-like, no mouth";

/** House style — repeated verbatim in every prompt. */
const STYLE =
  "Cinematic 3D storybook illustration, Pixar-like soft rendering, shallow depth of field, warm volumetric " +
  "light against cool shadows, rich but gentle colour, wholesome and wondrous, made for 8-11 year olds. " +
  "16:9 widescreen, the subject small in a big world with generous negative space. " +
  "Absolutely no text, no words, no letters, no numbers, no logos, no watermark, no UI.";

type Shot = { file: string; beat: string; caption: string; prompt: string; spec: string };

const SHOTS: Shot[] = [
  {
    file: "crate-found.png",
    beat: "the-crate/0",
    caption: "A crate washed up behind the **school**.",
    spec:
      "A weathered wooden crate half-hidden in long grass behind a school at golden hour, a seam of warm " +
      "light glowing between its slats and a battered notebook resting on the lid. Mood: a secret, found.",
    prompt:
      `A weathered wooden shipping crate sits half-hidden in long grass behind a school building at golden hour. ` +
      `A thin seam of warm golden light glows out from between the crate's slats, as if something inside is awake. ` +
      `A battered leather notebook rests on the lid. Late afternoon sun, long soft shadows, dandelion seeds drifting in the light. ` +
      `Nobody in frame. Mood: a secret, quietly found. ${STYLE}`,
  },
  {
    file: "blip-asleep.png",
    beat: "the-crate/1",
    caption: "It knows **nothing** yet. Name it.",
    spec:
      "The little robot curled inside the opened crate among straw, eyes dark and unlit, seen close and low. " +
      "Mood: brand new, blank, waiting to be taught.",
    prompt:
      `Inside an opened wooden crate, nested in pale straw, a small robot sits perfectly still, powered down. ` +
      `${BLIP_SHEET}. Its two round eyes are DARK and unlit, reflecting only a faint gleam of daylight. ` +
      `Low close camera angle looking into the crate, soft daylight from above, dust motes in the air. ` +
      `Mood: brand new, blank, waiting. ${STYLE}`,
  },
  {
    file: "blip-first-light.png",
    beat: "first-train/3",
    caption: "**Your turn!** Feed 3 stars and 3 hearts.",
    spec:
      "The robot's eyes lighting for the first time, warm gold spilling onto a child's hands holding a small " +
      "picture card. Mood: the first spark of learning.",
    prompt:
      `A small robot's two round eyes glow warm gold for the very first time, light spilling forward onto a pair of ` +
      `child's hands that hold a small blank picture card up in front of it. ${BLIP_SHEET}. ` +
      `Close intimate framing, warm golden key light from the robot's own eyes against a cool dim room, ` +
      `tiny floating sparkles. Mood: the first spark of understanding. ${STYLE}`,
  },
  {
    file: "cards-table.png",
    beat: "teach-blorp/1",
    caption: "Show the cards. Never **say** the rule.",
    spec:
      "Two children at a classroom table sorting hand-drawn picture cards into two neat piles, mid-game, " +
      "no speaking. Mood: a game that teaches without words.",
    prompt:
      `Two young children sit facing each other at a classroom table, sorting small hand-drawn picture cards into ` +
      `two neat piles between them. One child watches intently, chin on hands; the other is mid-placement. ` +
      `Warm afternoon light through a window, colourful paper cards, soft focus classroom behind. ` +
      `Mood: a quiet game that teaches without a single word. ${STYLE}`,
  },
  {
    file: "eye-lit.png",
    beat: "the-eye-glows/0",
    caption: "One socket lit today: the **Eye**.",
    spec:
      "The robot standing proud at dusk, the first of four small sockets on its chest lit warm gold, three " +
      "still dark. Mood: earned, the first of four.",
    prompt:
      `A small robot stands proudly on a wooden workbench at dusk, seen slightly from below so it looks heroic. ` +
      `${BLIP_SHEET}. Its eyes glow warm and happy. On its chest are FOUR small round sockets in a row: ` +
      `the first one is lit bright warm gold and casting light, the other three are dark and empty. ` +
      `Golden rim light, deep blue evening shadows behind. Mood: something earned, the first of four. ${STYLE}`,
  },
  {
    file: "three-crates.png",
    beat: "the-eye-glows/1",
    caption: "Tomorrow: **three** whole crates arrive.",
    spec:
      "Three new crates waiting in morning light by the school door, far bigger than the first. " +
      "Mood: tomorrow is bigger.",
    prompt:
      `Three large wooden crates stacked and waiting in cool early-morning light beside a school doorway, ` +
      `noticeably bigger than a single small crate resting beside them. Mist and long dawn shadows, ` +
      `a few birds on a wire above. Nobody in frame. Mood: tomorrow is going to be bigger. ${STYLE}`,
  },
];

async function exists(p: string) {
  try { await access(p); return true; } catch { return false; }
}

async function generate(shot: Shot) {
  const out = join(OUT_DIR, shot.file);
  if (await exists(out)) { console.log(`[skip] ${shot.file} already exists`); return; }
  console.log(`\n[gen] ${shot.file} → ${ENDPOINT}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: { prompt: shot.prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" },
  });
  for (let i = 0; i < 160; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const status = (await fal.queue.status(ENDPOINT, { requestId: request_id, logs: false })) as { status: string };
    process.stdout.write(".");
    if (status.status === "COMPLETED") {
      const result = (await fal.queue.result(ENDPOINT, { requestId: request_id })) as
        { data?: { images?: { url: string }[] }; images?: { url: string }[] };
      const url = result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) throw new Error(`no image url for ${shot.file}`);
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      await writeFile(out, buf);
      console.log(`\n[gen] wrote ${out} (${(buf.length / 1024).toFixed(0)} KB)`);
      return;
    }
    if (status.status === "FAILED") throw new Error(`fal FAILED for ${shot.file}`);
  }
  throw new Error(`timed out waiting for ${shot.file}`);
}

/** Point the lesson's story beats at the finished art (scene → image). */
function wire() {
  const p = join(ROOT, "client", "src", "data", "projects", "blip-l1-hatch.json");
  const lesson = JSON.parse(readFileSync(p, "utf8"));
  let n = 0;
  for (const shot of SHOTS) {
    const [taskId, idxStr] = shot.beat.split("/");
    const task = lesson.tasks.find((t: { id: string }) => t.id === taskId);
    const beat = task?.theory?.beats?.[Number(idxStr)];
    if (!beat) { console.warn(`[wire] no beat ${shot.beat}`); continue; }
    delete beat.scene;
    delete beat.explainer;
    beat.image = `/tiny/blip/${shot.file}`;
    beat.imageDescription = shot.spec;
    beat.caption = shot.caption;
    n++;
  }
  writeFileSync(p, JSON.stringify(lesson, null, 2) + "\n");
  console.log(`\n[wire] ${n} story beats now use the generated art.`);
}

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  for (const shot of SHOTS) await generate(shot);
  if (WIRE) wire();
  else console.log("\nDone. Re-run with --wire to point the lesson beats at these files.");
  // A raw fal PNG is ~9x too heavy to ship AND has no .webp twin, so OptImage
  // would render the grey placeholder instead of the art. Never commit this
  // directory without running the optimizer.
  console.log("\nNEXT (required before committing):\n  pnpm art:optimize      # PNG -> JPEG + the .webp twins\n  pnpm validate:lessons");
}
run().catch((e) => { console.error("\n[gen] failed:", e); process.exit(1); });
