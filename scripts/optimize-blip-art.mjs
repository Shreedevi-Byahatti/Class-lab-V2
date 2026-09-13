#!/usr/bin/env node
/**
 * Make freshly generated lesson art shippable. Run after `pnpm art:blip --wire`:
 *
 *     pnpm art:optimize
 *
 * Two things are wrong with a raw fal download and both break the lesson:
 *
 *  1. WEIGHT. fal returns ~1.2-1.7 MB PNGs. The shipped story art is ~170 KB
 *     JPEG (client/public/tiny/l3/*.jpg), so a raw PNG is ~9x too heavy to
 *     commit into a bundle kids load over school wifi.
 *
 *  2. THE WEBP TWIN IS NOT OPTIONAL. Story beats render through OptImage
 *     (client/src/components/shared/OptImage.tsx), which rewrites EVERY
 *     root-relative path to a .webp <source>. Browsers pick that source by MIME
 *     support, not availability, so a missing twin loads nothing and the beat
 *     falls back to the grey "art goes here" placeholder. Every committed
 *     raster under client/public needs its twin.
 *
 * So: downscale + convert PNG -> JPEG, drop the PNG, repoint the lesson at the
 * .jpg, then write the .webp twins. Scoped to client/public/tiny/blip so it
 * never touches art outside this module. Idempotent; safe to re-run.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, statSync, unlinkSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "client", "public", "tiny", "blip");
const PUBLIC_PREFIX = "/tiny/blip/";
const PROJECTS = join(ROOT, "client", "src", "data", "projects");
/** EVERY lesson that can hold /tiny/blip art, not just L1.
 *  This was hardcoded to blip-l1-hatch while generate-blip-art.ts wired all
 *  five, so a run converted 17 PNGs, deleted them, and repointed 6 beats —
 *  leaving 11 beats in L2-L5 aimed at files that no longer existed. */
const LESSONS = readdirSync(PROJECTS)
  .filter((f) => /^blip-.*\.json$/.test(f))
  .map((f) => join(PROJECTS, f));
const MAX_W = 1440;
const JPEG_Q = 80;
const WEBP_Q = 80;

const kb = (p) => Math.round(statSync(p).size / 1024);
function tryRun(cmd, args) {
  try { execFileSync(cmd, args, { stdio: "pipe" }); return true; } catch { return false; }
}

/** PNG -> JPEG, longest edge capped at MAX_W. sips on macOS, Pillow anywhere else. */
function toJpeg(src, dst) {
  if (tryRun("sips", ["-Z", String(MAX_W), "-s", "format", "jpeg", "-s", "formatOptions", String(JPEG_Q), src, "--out", dst])) return "sips";
  const py = `import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB")
w, h = im.size
s = min(1, ${MAX_W} / max(w, h))
if s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
im.save(sys.argv[2], "JPEG", quality=${JPEG_Q}, optimize=True)`;
  if (tryRun("python3", ["-c", py, src, dst])) return "pillow";
  return null;
}

/** The .webp twin OptImage will ask for. Pillow FIRST so the output matches the
 *  repo's canonical scripts/gen-webp.py byte for byte; sips (macOS 13+) is the
 *  fallback for a machine without Pillow, so the twin always gets written. */
function toWebp(src, dst) {
  const py = `import sys
from PIL import Image
Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=${WEBP_Q}, method=6)`;
  if (tryRun("python3", ["-c", py, src, dst])) return "pillow";
  if (tryRun("sips", ["-s", "format", "webp", "-s", "formatOptions", String(WEBP_Q), src, "--out", dst])) return "sips";
  return null;
}

const PILLOW_HELP = "\nInstall Pillow and re-run:  pip3 install pillow\n";

if (!existsSync(DIR)) {
  console.error(`Nothing to optimize: ${DIR} does not exist. Run  pnpm art:blip --wire  first.`);
  process.exit(1);
}

// ── 1. PNG -> JPEG ──────────────────────────────────────────────────────────
let converted = 0, before = 0, after = 0;
for (const f of readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".png")).sort()) {
  const src = join(DIR, f);
  const dst = src.replace(/\.png$/i, ".jpg");
  const b = kb(src);
  const how = toJpeg(src, dst);
  if (!how) {
    console.error("\nCould not convert PNG -> JPEG (no sips, no Pillow)." + PILLOW_HELP);
    process.exit(1);
  }
  before += b; after += kb(dst);
  unlinkSync(src);
  converted++;
  console.log(`  ${f}  ${b} KB -> ${kb(dst)} KB  (${how})`);
}
console.log(converted ? `\n${converted} converted: ${before} KB -> ${after} KB` : "\nNo PNGs left to convert.");

// ── 2. Repoint every blip lesson's beats at the .jpg ───────────────────────
// Runs whether or not anything converted THIS time: a beat can be left aimed
// at a .png by an earlier half-finished run, and the .png is already gone.
{
  let total = 0;
  for (const file of LESSONS) {
    const lesson = JSON.parse(readFileSync(file, "utf8"));
    let n = 0;
    for (const task of lesson.tasks ?? []) {
      for (const beat of task.theory?.beats ?? []) {
        if (typeof beat.image === "string" && beat.image.startsWith(PUBLIC_PREFIX) && /\.png$/i.test(beat.image)) {
          beat.image = beat.image.replace(/\.png$/i, ".jpg");
          n++;
        }
      }
    }
    if (n) {
      writeFileSync(file, JSON.stringify(lesson, null, 2) + "\n");
      console.log(`  ${basename(file)}: ${n} beat(s) repointed to .jpg`);
      total += n;
    }
  }
  console.log(`${total} lesson beat(s) repointed to .jpg`);
}

// ── 3. The twins. Without these the <picture> source loads nothing. ─────────
let twins = 0;
for (const f of readdirSync(DIR).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()) {
  const src = join(DIR, f);
  const dst = src.replace(/\.(jpe?g|png)$/i, ".webp");
  if (existsSync(dst) && statSync(dst).mtimeMs >= statSync(src).mtimeMs) continue;
  const how = toWebp(src, dst);
  if (!how) {
    console.error(`\nCould not write the .webp twin for ${f}.` + PILLOW_HELP +
      "The twin is REQUIRED: without it the beat shows the grey placeholder, not the art.\n");
    process.exit(1);
  }
  twins++;
  console.log(`  twin  ${f} -> ${f.replace(/\.(jpe?g|png)$/i, ".webp")}  ${kb(dst)} KB  (${how})`);
}
console.log(twins ? `\n${twins} .webp twin(s) written.` : "\nAll .webp twins already up to date.");

// ── 4. Every committed raster here must have a twin. Prove it. ──────────────
const orphans = readdirSync(DIR)
  .filter((f) => /\.(jpe?g|png)$/i.test(f))
  .filter((f) => !existsSync(join(DIR, f.replace(/\.(jpe?g|png)$/i, ".webp"))));
if (orphans.length) {
  console.error(`\nFAIL: no .webp twin for ${orphans.join(", ")} — these would render as placeholders.`);
  process.exit(1);
}
console.log("\nDone. Now run:  pnpm validate:lessons");
