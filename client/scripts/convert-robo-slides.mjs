/**
 * One-shot: convert the six onboarding PNGs to WebP (q85) for ~95% smaller
 * payloads. Run from client/: node scripts/convert-robo-slides.mjs
 */
import sharp from "sharp";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const dir = path.resolve(process.cwd(), "public/robo");
const files = (await readdir(dir)).filter((f) => /^slide-\d\.png$/.test(f));
if (files.length === 0) {
  console.error("no slide-*.png found in", dir);
  process.exit(1);
}
for (const f of files.sort()) {
  const src = path.join(dir, f);
  const out = src.replace(/\.png$/, ".webp");
  const meta = await sharp(src).metadata();
  await sharp(src).webp({ quality: 85 }).toFile(out);
  const a = (await stat(src)).size;
  const b = (await stat(out)).size;
  console.log(
    `${f} ${meta.width}x${meta.height}  ${(a / 1048576).toFixed(1)}MB -> ${(b / 1024).toFixed(0)}KB (${((1 - b / a) * 100).toFixed(0)}% smaller)`,
  );
}
