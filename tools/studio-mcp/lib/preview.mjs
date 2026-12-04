// Build the deck's viewer, then screenshot every slide (1280x720 JPEG, for review on the PR) and report any
// element that leaves the 1920x1080 slide. Offline: only Google Fonts may load.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "./paths.mjs";
import { buildViewer, deckDir, readDeck } from "./deck.mjs";
import { ensureDeps } from "./deps.mjs";

export async function previewDeck(moduleId, lesson) {
  ensureDeps();
  buildViewer(moduleId, lesson);
  const { deck } = readDeck(moduleId, lesson);
  const dir = deckDir(moduleId, lesson);
  const shots = join(dir, "shots");
  mkdirSync(shots, { recursive: true });
  // A shot whose slide left the order is stale: it would show Suneet a slide the deck no longer has.
  for (const f of readdirSync(shots)) if (f.endsWith(".jpg")) unlinkSync(join(shots, f));
  const { chromium } = createRequire(join(ROOT, "package.json"))("playwright");
  const exe = process.env.PW_CHROMIUM || process.env.CHROMIUM || (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1312, height: 900 } });
    await page.route("**/*", (r) => {
      const u = r.request().url();
      return u.startsWith("file:") || u.startsWith("https://fonts.googleapis.com/") || u.startsWith("https://fonts.gstatic.com/") ? r.continue() : r.abort();
    });
    await page.goto(pathToFileURL(join(dir, "index.html")).href);
    await page.waitForTimeout(1200);
    const frames = await page.$$(".frame");
    const files = [];
    for (let i = 0; i < frames.length; i++) {
      const name = `${String(i + 1).padStart(2, "0")}-${deck.order[i]}.jpg`;
      await frames[i].screenshot({ path: join(shots, name), type: "jpeg", quality: 80 });
      files.push(relative(ROOT, join(shots, name)));
    }
    const overflow = await page.$$eval(".scaler section", (secs) => secs.map((s) => {
      const r = s.getBoundingClientRect();
      const bad = [...s.querySelectorAll("*")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 2 || b.bottom > r.bottom + 2 || b.left < r.left - 2 || b.top < r.top - 2); });
      return { id: s.id, leaves: bad.slice(0, 3).map((e) => `${e.tagName.toLowerCase()} "${(e.textContent || "").trim().slice(0, 40)}"`) };
    }).filter((x) => x.leaves.length));
    return {
      viewer: relative(ROOT, join(dir, "index.html")), shots: files, overflow,
      next: "Open the shots with the Read tool and look at every slide: words that match the picture, nothing cut off, one idea per slide.",
    };
  } finally { await browser.close(); }
}
