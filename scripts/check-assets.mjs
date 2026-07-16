#!/usr/bin/env node
/**
 * check-assets.mjs — committed asset integrity gate.
 *
 * Catches the class of bug that broke L1 in the L6 release: a lesson/onboarding/
 * stageConfig image reference that points at a file which does not exist on disk
 * (e.g. a `.png → .jpg` rename that missed a ref), and oversized full-bleed story
 * art that loads slowly in class.
 *
 * Scans EVERY ref site — lesson JSON (beat/thumbnail images + `stageConfig.assets`),
 * the `*-slides.ts` onboarding decks, and any `/…(png|jpg|…)` literal in client/src
 * (incl. the SceneBackdrop CLIMB map) — resolves each against client/public, and
 * FAILS (exit 1) on any missing file. Also FAILS on a full-bleed story/onboarding
 * image over the byte budget, and WARNS if such art is still .png (should be JPEG).
 *
 * Usage:  node scripts/check-assets.mjs
 * Repo-relative — no hardcoded paths.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, extname } from "node:path";

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = join(REPO, "client", "src");
const PUBLIC = join(REPO, "client", "public");
const PROJECTS_DIR = join(SRC, "data", "projects");

// Only the SHIPPED projects (in index.json) count — orphan/unwired project JSONs
// (e.g. legacy superhero-comic) are not loaded by the app, so a stale ref in one
// is not a live bug. Their `<id>.json` / `<id>-slides.ts` files are skipped.
const shipped = new Set(JSON.parse(readFileSync(join(PROJECTS_DIR, "index.json"), "utf8")));
function isOrphanProjectFile(absPath) {
  if (dirname(absPath) !== PROJECTS_DIR) return false;
  const base = absPath.split("/").pop();
  if (base === "index.json") return false;
  const id = base.replace(/(-slides)?\.(json|ts|tsx)$/, "");
  return !shipped.has(id);
}

// Full-bleed story/onboarding art budget (JPEG q82 lands ~35–180 KB; sprites are
// small PNGs and exempt). Anything full-bleed over this loads slowly in class.
const STORY_BUDGET_KB = 400;
const IMG_RE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;

// ── collect files to scan ────────────────────────────────────────────
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (/\.(json|ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

// ── extract every absolute public ref (`/…`) that looks like an asset ──
const refRe = /["'`](\/[A-Za-z0-9_@./-]+?\.(?:png|jpe?g|webp|gif|svg|avif))["'`]/gi;
const broken = [];
const seen = new Set();
let refCount = 0;

for (const file of walk(SRC)) {
  if (isOrphanProjectFile(file)) continue;
  const text = readFileSync(file, "utf8");
  let m;
  while ((m = refRe.exec(text))) {
    const ref = m[1];
    refCount++;
    const key = ref;
    const abs = join(PUBLIC, ref);
    if (!existsSync(abs) && !seen.has("BROKEN:" + key)) {
      seen.add("BROKEN:" + key);
      broken.push({ ref, file: relative(REPO, file) });
    }
  }
}

// stageConfig.assets in project JSON often use bare filenames resolved against a
// base — but ClassLab lesson art uses absolute `/tiny/...` refs, already covered
// above. (SceneBackdrop's CLIMB map uses bare `pib-climb-*.jpg` + assetBase
// `/tiny/assets` — verify those explicitly.)
for (const bare of ["pib-climb-leafwall", "pib-climb-stonestairs"]) {
  const usedInSrc = walk(SRC).some((f) => readFileSync(f, "utf8").includes(bare));
  if (usedInSrc) {
    const jpg = join(PUBLIC, "tiny", "assets", bare + ".jpg");
    const png = join(PUBLIC, "tiny", "assets", bare + ".png");
    if (!existsSync(jpg) && !existsSync(png)) broken.push({ ref: `/tiny/assets/${bare}.(jpg|png)`, file: "SceneBackdrop CLIMB map" });
  }
}

// ── oversize / format check on full-bleed story+onboarding art ────────
const oversize = [];
const stillPng = [];
function checkStoryDir(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { checkStoryDir(p); continue; }
    if (!IMG_RE.test(name)) continue;
    const kb = statSync(p).size / 1024;
    if (kb > STORY_BUDGET_KB) oversize.push({ f: relative(REPO, p), kb: Math.round(kb) });
    if (extname(name).toLowerCase() === ".png") stillPng.push({ f: relative(REPO, p), kb: Math.round(kb) });
  }
}
// story art dirs: /tiny/l1../l10, /tiny/pizza, and top-level /tiny/slide-*
const tinyDir = join(PUBLIC, "tiny");
for (const name of existsSync(tinyDir) ? readdirSync(tinyDir) : []) {
  const p = join(tinyDir, name);
  if (statSync(p).isDirectory() && (/^l\d+$/.test(name) || name === "pizza")) checkStoryDir(p);
  else if (statSync(p).isFile() && /^slide-\d+\./.test(name)) {
    const kb = statSync(p).size / 1024;
    if (kb > STORY_BUDGET_KB) oversize.push({ f: relative(REPO, p), kb: Math.round(kb) });
    if (extname(name).toLowerCase() === ".png") stillPng.push({ f: relative(REPO, p), kb: Math.round(kb) });
  }
}

// ── report ────────────────────────────────────────────────────────────
console.log(`scanned ${refCount} asset refs in client/src`);
let fail = false;

if (broken.length) {
  fail = true;
  console.log(`\n✗ ${broken.length} BROKEN image ref(s) — referenced but missing on disk:`);
  for (const b of broken) console.log(`   ${b.ref}   (in ${b.file})`);
} else {
  console.log("✓ 0 broken refs — every referenced image exists on disk");
}

if (oversize.length) {
  fail = true;
  console.log(`\n✗ ${oversize.length} full-bleed image(s) over ${STORY_BUDGET_KB} KB (slow to load in class):`);
  for (const o of oversize) console.log(`   ${o.kb} KB  ${o.f}`);
} else {
  console.log(`✓ all full-bleed story art within ${STORY_BUDGET_KB} KB`);
}

if (stillPng.length) {
  console.log(`\n⚠ ${stillPng.length} story/onboarding image(s) still PNG (should be JPEG q82):`);
  for (const s of stillPng.slice(0, 20)) console.log(`   ${s.kb} KB  ${s.f}`);
}

console.log(fail ? "\n✗ check-assets FAILED" : "\n✓ check-assets passed");
process.exit(fail ? 1 : 0);
