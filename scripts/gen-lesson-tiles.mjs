#!/usr/bin/env node
/**
 * Small tile variants of every module lesson's cover art.
 *
 * The module page shows a lesson's cover at 104x60 (row tile) and 168x96 (the
 * module header). Serving the full-size cover into those boxes costs ~57 KB per
 * lesson — 588 KB for a ten-lesson module page, for pictures the size of a
 * postage stamp. This writes a `<name>-tile.webp` at TILE_W beside each cover:
 * ~7 KB, still 3x the row tile's CSS pixels and 2x the header's, so it stays
 * crisp on a retina iPad.
 *
 * Costs nothing and calls nothing — it is a local resize of art already on
 * disk. Re-run it whenever a lesson's `thumbnail` changes:
 *
 *     pnpm gen:tiles            # write missing/stale tiles
 *     pnpm gen:tiles --check    # fail if any is missing or stale (CI/gate)
 *
 * Every module lesson with a `thumbnail` gets one, so ModulePage can derive the
 * tile path unconditionally (see tileFor() there) instead of guessing whether a
 * given module has small art.
 */
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "client", "public");
const MODULES_DIR = join(ROOT, "client", "src", "data", "modules");
const PROJECTS_DIR = join(ROOT, "client", "src", "data", "projects");
const TRACKS_DIR = join(ROOT, "client", "src", "data", "tracks");
const TILE_W = 360;
const TILE_Q = 78;
const CHECK = process.argv.includes("--check");

/** Which source each committed tile was built from, by content.
 *
 *  This USED to be `tile.mtime >= source.mtime`, which is not a fact about the
 *  files at all: git does not record mtimes, so a fresh clone stamps every file
 *  with its checkout time in whatever order the checkout happened to write them.
 *  The gate therefore passed on the machine that generated the tiles and failed
 *  in CI on byte-identical content (PR #136) — a false alarm that says nothing
 *  about whether a tile is actually out of date.
 *
 *  Hashing the SOURCE is the real question ("was this tile built from this
 *  artwork?"), and unlike re-encoding the tile to compare bytes it does not
 *  break when Pillow or libwebp changes version. */
const MANIFEST = join(dirname(fileURLToPath(import.meta.url)), "lesson-tiles.manifest.json");
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 16);
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
const nextManifest = {};

/** "/tiny/doodle/l1-4.webp" → "/tiny/doodle/l1-4-tile.webp". Kept in lockstep
 *  with tileFor() in client/src/pages/ModulePage.tsx. */
export const tilePath = (src) => src.replace(/\.(webp|jpe?g|png)$/i, "-tile.webp");

/** Every (lesson id → thumbnail) pair any module page can render. */
function lessonCovers() {
  const out = [];
  for (const f of readdirSync(MODULES_DIR).filter((n) => n.endsWith(".json"))) {
    const mod = JSON.parse(readFileSync(join(MODULES_DIR, f), "utf8"));
    for (const l of mod.lessons ?? []) {
      if (!l.projectId) continue; // placeholder row: renders a number, no art
      const p = join(PROJECTS_DIR, `${l.projectId}.json`);
      if (!existsSync(p)) continue;
      const { thumbnail } = JSON.parse(readFileSync(p, "utf8"));
      if (thumbnail) out.push({ module: mod.id, lesson: l.projectId, thumbnail });
    }
  }
  // A track's module `art` is the module page's hero picture (ModulePage.tsx
  // heroArt), shown at 156x104 through the same tileFor(), so it gets a tile too.
  for (const f of readdirSync(TRACKS_DIR).filter((n) => n.endsWith(".json"))) {
    const track = JSON.parse(readFileSync(join(TRACKS_DIR, f), "utf8"));
    for (const m of track.modules ?? []) {
      if (m.moduleId && m.art) out.push({ module: m.moduleId, lesson: `${track.id}:${m.moduleId} art`, thumbnail: m.art });
    }
  }
  return out;
}

/** The best on-disk source for a public path: the raster original if it is
 *  there (sharper to downscale from), else the webp twin. */
function sourceFor(publicPath) {
  const base = join(PUBLIC, publicPath.replace(/^\//, "")).replace(/\.(webp|jpe?g|png)$/i, "");
  for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) {
    if (existsSync(base + ext)) return base + ext;
  }
  return null;
}

function writeTile(src, dst) {
  const py =
    `import sys\nfrom PIL import Image\n` +
    `im = Image.open(sys.argv[1]).convert("RGB")\n` +
    `w, h = im.size\n` +
    `s = min(1, ${TILE_W} / w)\n` +
    `if s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)\n` +
    `im.save(sys.argv[2], "WEBP", quality=${TILE_Q}, method=6)`;
  try {
    execFileSync("python3", ["-c", py, src, dst], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

const covers = lessonCovers();
const stale = [];
const wrote = [];
let bytesFull = 0;
let bytesTile = 0;

for (const c of covers) {
  const src = sourceFor(c.thumbnail);
  if (!src) {
    console.error(`  ! ${c.lesson}: no file on disk for ${c.thumbnail}`);
    stale.push(c.lesson);
    continue;
  }
  const key = tilePath(c.thumbnail);
  const dst = join(PUBLIC, key.replace(/^\//, ""));
  const want = `${sha(src)}:${TILE_W}:${TILE_Q}`;
  const fresh = existsSync(dst) && manifest[key] === want;
  nextManifest[key] = want;
  if (!fresh) {
    if (CHECK) {
      const why = !existsSync(dst) ? "missing" : manifest[key] ? "source changed" : "not in manifest";
      stale.push(`${c.lesson} (${why}: ${key})`);
      continue;
    }
    if (!writeTile(src, dst)) {
      console.error(`  ! ${c.lesson}: could not write ${dst} (needs Pillow: pip3 install pillow)`);
      stale.push(c.lesson);
      continue;
    }
    wrote.push(c.lesson);
  }
  const fullWebp = join(PUBLIC, c.thumbnail.replace(/^\//, "").replace(/\.(jpe?g|png)$/i, ".webp"));
  if (existsSync(fullWebp)) bytesFull += statSync(fullWebp).size;
  if (existsSync(dst)) bytesTile += statSync(dst).size;
}

// Sorted, so the committed manifest is a stable diff rather than a reshuffle.
const sorted = Object.fromEntries(Object.keys(nextManifest).sort().map((k) => [k, nextManifest[k]]));
const serialised = JSON.stringify(sorted, null, 2) + "\n";
if (!CHECK && stale.length === 0) {
  writeFileSync(MANIFEST, serialised);
} else if (CHECK && stale.length === 0 && serialised !== (existsSync(MANIFEST) ? readFileSync(MANIFEST, "utf8") : "")) {
  // Every tile is right but the manifest lists covers that no longer exist (or
  // is missing ones) — regenerate so the committed record matches the lessons.
  stale.push("lesson-tiles.manifest.json is out of step with the module covers");
}

if (stale.length) {
  console.error(
    CHECK
      ? `\n✗ lesson tiles out of date (${stale.length}) — run: pnpm gen:tiles`
      : `\n✗ ${stale.length} tile(s) could not be written`,
  );
  for (const s of stale) console.error(`  • ${s}`);
  process.exit(1);
}
const kb = (b) => Math.round(b / 1024);
console.log(
  `✓ lesson tiles: ${covers.length} covers, ${wrote.length} written this run — ` +
    `module pages now load ${kb(bytesTile)} KB of art instead of ${kb(bytesFull)} KB`,
);
