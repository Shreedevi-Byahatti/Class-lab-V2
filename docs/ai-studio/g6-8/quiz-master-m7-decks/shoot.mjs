// Screenshots every slide of a lesson deck at 1920×1080 from its local viewer, so a deck can
// be looked at without a browser. Offline: only Google Fonts may load; everything else is blocked.
//   node shoot.mjs lesson-02     → lesson-02/shots/NN-<id>.png
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, "../../../../package.json"));
const { chromium } = require("playwright");
const lesson = process.argv[2];
if (!lesson) { console.error("usage: node shoot.mjs lesson-NN"); process.exit(1); }
const deck = JSON.parse(readFileSync(join(here, lesson, "project", "deck.json"), "utf8"));
const out = join(here, lesson, "shots");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920 + 32, height: 1200 } });
await page.route("**/*", (r) => {
  const u = r.request().url();
  if (u.startsWith("file:") || u.startsWith("https://fonts.googleapis.com/") || u.startsWith("https://fonts.gstatic.com/")) return r.continue();
  return r.abort();
});
await page.goto(pathToFileURL(join(here, lesson, "index.html")).href);
await page.waitForTimeout(1200);
const frames = await page.$$(".frame");
for (let i = 0; i < frames.length; i++) {
  const name = `${String(i + 1).padStart(2, "0")}-${deck.order[i]}.png`;
  await frames[i].screenshot({ path: join(out, name) });
}
// overflow check: any element whose box leaves the 1920×1080 slide
const overflow = await page.$$eval(".scaler section", (secs) => secs.map((s) => {
  const r = s.getBoundingClientRect(), k = r.width / 1920;
  const bad = [...s.querySelectorAll("*")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 2 || b.bottom > r.bottom + 2 || b.left < r.left - 2 || b.top < r.top - 2); });
  return { id: s.id, bad: bad.slice(0, 3).map((e) => `${e.tagName.toLowerCase()} "${(e.textContent || "").trim().slice(0, 40)}"`) };
}).filter((x) => x.bad.length));
await browser.close();
console.log(`${lesson}: ${frames.length} shots → ${lesson}/shots/`);
console.log(overflow.length ? `OVERFLOW on ${overflow.length} slide(s):\n` + overflow.map((o) => `  ${o.id}: ${o.bad.join("; ")}`).join("\n") : "no element leaves the slide");
