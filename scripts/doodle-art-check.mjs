#!/usr/bin/env node
/**
 * Every Teach the Machine picture path must resolve to a real file — AND to its
 * .webp twin.
 *
 * Why the twin is not a nicety: OptImage rewrites every root-relative raster
 * path to a <source srcSet="…webp">, and <picture> picks a source by MIME
 * support, NOT by availability (client/src/components/OptImage.tsx). A missing
 * twin therefore renders NOTHING on every modern browser while the .jpg sits
 * right there on disk looking fine. That failure is invisible in code review,
 * invisible in typecheck, and invisible to anyone testing on a browser without
 * WebP. So it gets a gate.
 *
 * SCOPE, stated so nobody reads this as "all the art is gated": ART_DIR below
 * is client/public/tiny/doodle only. The module-page tiles that live elsewhere
 * (client/public/tiny/blip/*, tiny/l1..l9/*) are covered by a DIFFERENT gate,
 * `gen-lesson-tiles.mjs --check`, which walks every module lesson's cover (24
 * today) and also runs inside validate:lessons. Those tiles are webp-only by
 * design — they are srcSet members, not <picture> fallbacks — so the
 * render-nothing failure above cannot happen to them.
 *
 * Checks, against the real filesystem:
 *   1. the 50 onboarding slide images the decks derive  (/tiny/doodle/<l>-<n>.jpg)
 *   2. the 10 lesson `thumbnail` fields, each with the small -tile.webp the
 *      module page asks for
 *   2c. the in-lesson story beats (/tiny/doodle/beats/, .jpg + .webp twin) and
 *       every world step's painted backgrounds (/tiny/doodle/worlds/, .webp)
 *   3. no orphans — every file in public/tiny/doodle (and its beats/ and
 *      worlds/ folders) is referenced by something
 *
 *   node scripts/doodle-art-check.mjs
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "client", "public");
const ART_DIR = join(PUBLIC, "tiny", "doodle");
const SLIDES = ["doodle-l1-two-jobs-slides.ts", "doodle-l2-teach-it-slides.ts", "doodle-l3-l6-slides.ts"];
const LESSONS = [
  "doodle-l1-two-jobs", "doodle-l2-teach-it", "doodle-l3-tester", "doodle-l4-which-way-up",
  "doodle-l5-mixed-up-tray", "doodle-l6-mystery", "doodle-l7-make-it-do", "doodle-l8-studio-swap",
  "doodle-l9-ready-for-guests", "doodle-l10-expo",
];

const errors = [];
const referenced = new Set();

/** A path is only OK if the file AND its webp twin are both on disk. */
function requirePair(publicPath, where) {
  const file = join(PUBLIC, publicPath.replace(/^\//, ""));
  const webp = file.replace(/\.(png|jpe?g)$/i, ".webp");
  referenced.add(file);
  referenced.add(webp);
  if (!existsSync(file)) errors.push(`${where}: missing file ${publicPath}`);
  if (!existsSync(webp)) {
    errors.push(`${where}: missing .webp twin for ${publicPath} — OptImage will render NOTHING (regenerate: pnpm art:doodle)`);
  }
}

// 1 · the slide decks. Rewritten lessons (redesign Part B) spell out a 3-slide
//     RoboSlide[] with chosen pictures; the legacy lessons still derive five
//     paths in deck(), so we reproduce that derivation rather than trust a literal.
const seen = new Map();
const expectSlides = new Map();
for (const f of SLIDES) {
  const src = readFileSync(join(ROOT, "client", "src", "data", "projects", f), "utf8");
  for (const m of src.matchAll(/export const DOODLE_(L\d+)_SLIDES(?::\s*RoboSlide\[\])?\s*=\s*\[([\s\S]*?)\n\];/g)) {
    const [, konst, body] = m;
    const key = konst.toLowerCase();
    const paths = [...body.matchAll(/image:\s*"(\/tiny\/doodle\/[^"]+)"/g)].map((x) => x[1]);
    seen.set(key, (seen.get(key) ?? 0) + paths.length);
    expectSlides.set(key, 3);
    paths.forEach((p, i) => requirePair(p, `${f} ${konst} slide ${i + 1}`));
  }
  for (const m of src.matchAll(/DOODLE_(L\d+)_SLIDES = deck\("(l\d+)",\s*\[([\s\S]*?)\n\],/g)) {
    const [, konst, key, rows] = m;
    if (konst.toLowerCase() !== key) errors.push(`${f}: DOODLE_${konst}_SLIDES is keyed "${key}" — art would land under the wrong lesson`);
    const n = (rows.match(/^\s*\["/gm) ?? []).length;
    seen.set(key, (seen.get(key) ?? 0) + n);
    expectSlides.set(key, 5);
    for (let i = 1; i <= n; i++) requirePair(`/tiny/doodle/${key}-${i}.jpg`, `${f} ${konst} slide ${i}`);
  }
}
for (let i = 1; i <= 10; i++) {
  const got = seen.get(`l${i}`) ?? 0, want = expectSlides.get(`l${i}`) ?? 5;
  if (got !== want) errors.push(`lesson l${i}: found ${got} slide image(s), expected ${want}`);
}

// 1b · Concy: the bench draws her from two fixed paths (ConcySays in
//      DoodleBenchKit.tsx), and a lesson's `mentor.image` names one of them.
for (const p of ["/tiny/doodle/concy.webp", "/tiny/doodle/concy-wave.webp"]) requirePair(p, "ConcySays");
for (const id of LESSONS) {
  const json = JSON.parse(readFileSync(join(ROOT, "client", "src", "data", "projects", `${id}.json`), "utf8"));
  if (json.mentor?.image) requirePair(json.mentor.image, `${id} mentor`);
}

// 2 · lesson thumbnails — the module and Projects cards.
for (const id of LESSONS) {
  const json = JSON.parse(readFileSync(join(ROOT, "client", "src", "data", "projects", `${id}.json`), "utf8"));
  if (!json.thumbnail) { errors.push(`${id}: no thumbnail — its card falls back to a generic tile`); continue; }
  const file = join(PUBLIC, json.thumbnail.replace(/^\//, ""));
  referenced.add(file);
  if (!existsSync(file)) errors.push(`${id}: thumbnail ${json.thumbnail} does not exist`);
  // The module page draws covers at 104x60 and 168x96 and asks for the small
  // variant unconditionally (tileFor in ModulePage.tsx), so a missing tile is a
  // broken picture there even though the full-size cover is fine.
  const tile = file.replace(/\.(webp|jpe?g|png)$/i, "-tile.webp");
  referenced.add(tile);
  if (!existsSync(tile)) {
    errors.push(`${id}: no -tile.webp beside ${json.thumbnail} — the module page shows nothing (run: pnpm gen:tiles)`);
  }
}

// 2b · duplicate diagram keys. ConceptBeats merges the two files with a spread,
//      so a repeated key silently REPLACES the earlier figure. That is how
//      `doodle-three-choices` (Lesson 6's own) got shadowed by a new one.
{
  const seen = new Map();
  for (const f of ["DoodleDiagrams.tsx", "DoodleStoryDiagrams.tsx"]) {
    const src = readFileSync(join(ROOT, "client/src/components/concepts", f), "utf8");
    for (const m of src.matchAll(/^\s*"(doodle-[a-z0-9-]+)":/gm)) {
      const key = m[1];
      if (seen.has(key)) errors.push(`diagram key "${key}" is declared in BOTH ${seen.get(key)} and ${f} — the later one silently replaces the earlier figure`);
      else seen.set(key, f);
    }
  }
}

// 2c · in-lesson art (scripts/generate-doodle-lesson-art.ts). Story beats go
//      through OptImage, so each needs its .webp twin like a slide. World
//      backgrounds are a plain <img> in WorldStage, so they ship as .webp only.
const WORLD_IDS = ["ocean", "space", "garden", "castle", "jungle", "snow"];
for (const id of LESSONS) {
  const json = JSON.parse(readFileSync(join(ROOT, "client", "src", "data", "projects", `${id}.json`), "utf8"));
  for (const task of json.tasks ?? []) {
    (task.theory?.beats ?? []).forEach((b, i) => {
      if (typeof b.image === "string" && b.image.startsWith("/tiny/doodle/")) requirePair(b.image, `${id} ${task.id} beat ${i}`);
    });
    const art = task.stageType === "world" ? task.stageConfig?.art : undefined;
    if (task.stageType === "world" && !art) errors.push(`${id} ${task.id}: a world step with no painted art`);
    for (const [world, p] of Object.entries(art ?? {})) {
      if (!WORLD_IDS.includes(world)) errors.push(`${id} ${task.id}: art for unknown world "${world}"`);
      const file = join(PUBLIC, String(p).replace(/^\//, ""));
      referenced.add(file);
      if (!existsSync(file)) errors.push(`${id} ${task.id}: missing world art ${p}`);
    }
  }
}

// Mid-rewrite only (like WAIVED_DURING_REWRITE in vocabulary-check.mjs): art
// the rewritten L1-L9 stopped using, kept until L10 is designed (it may reuse
// it: the Expo pictures). When the
// last lesson is rewritten, delete what is still unused and empty this list.
const KEPT_FOR_REWRITE = [
  /^l[1-9]-\d\.(jpg|webp)$/,           // the legacy 5-slide decks of L1-L9
  /^l[1-9]-\d-tile\.webp$/,             // the old covers' tiles (L6-L9)
  /^beats\/l[1-9]-[a-z-]+\.(jpg|webp)$/, // in-lesson pictures from the legacy L1-L9
];
const keptForRewrite = (shown) => KEPT_FOR_REWRITE.some((re) => re.test(shown));

// 3 · orphans — art we pay to generate but nothing shows. The two sub-folders
//     are walked too; a folder itself is not an orphan.
for (const dir of [ART_DIR, join(ART_DIR, "beats"), join(ART_DIR, "worlds")]) {
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name === ".DS_Store" || statSync(full).isDirectory()) continue;
    const shown = full.slice(ART_DIR.length + 1).replace(/\\/g, "/"); // Windows paths use \, the patterns use /
    if (/\.png$/i.test(name)) errors.push(`${shown}: raw .png left in public — optimize drops these (pnpm art:doodle / art:doodle-lesson)`);
    else if (!referenced.has(full) && !keptForRewrite(shown)) errors.push(`${shown}: on disk but referenced by nothing`);
  }
}

if (errors.length) {
  console.error(`\n✗ doodle art check FAILED — ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
const jpgs = (d) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".jpg")).length : 0);
const worlds = existsSync(join(ART_DIR, "worlds")) ? readdirSync(join(ART_DIR, "worlds")).filter((f) => f.endsWith(".webp")).length : 0;
console.log(`✓ doodle art: ${jpgs(ART_DIR)} slide/cover images + ${jpgs(join(ART_DIR, "beats"))} lesson beats, all with .webp twins; ${worlds} world backgrounds; no orphans`);
