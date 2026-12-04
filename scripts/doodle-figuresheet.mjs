#!/usr/bin/env node
/**
 * Contact sheets of every Teach the Machine figure, twelve to a sheet, so all 95
 * can be LOOKED at rather than measured.
 *
 * WHY, when diagram-layout-check already passes them all: that gate measures a
 * figure's overflow, text collisions, centring and dead space. It cannot see a
 * glyph misplaced INSIDE its own sub-box (every tray in the module drew its
 * shape half outside the tray), an icon that reads as a loading skeleton (the
 * picture learner, in ~30 figures), or a head drawn 14px above its shoulders.
 * All three shipped green. A person has to look.
 *
 * TWO TRAPS this tool fell into, both now handled — if you change the paging,
 * keep them handled or the sheets will lie to you:
 *   1. Paging by toggling `display` RESTARTS the entrance animations. Captions
 *      carry delays up to 0.7s; screenshotting at 400ms reported three perfectly
 *      good figures as broken. Hence SETTLE below.
 *   2. Hiding cards used to blank every world tile, because WorldIcon derived
 *      its gradient id from its props and the <defs> it referenced lived in a
 *      hidden card. The id is per-instance now (useId). If tiles ever come back
 *      white here, suspect the tool before the artwork.
 *
 * MANUAL tool: needs the client dev server on PORT (default 5186) + Playwright.
 *     pnpm -F @class-lab/client dev --port 5186 --strictPort
 *     node scripts/doodle-figuresheet.mjs /tmp/figs
 */
import { launchChromium } from "./lib/browser.cjs";
import { mkdirSync } from "node:fs";

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("needs Playwright: pnpm browsers:install"); process.exit(2); }

const OUT = process.argv[2] || "/tmp/doodle-figures";
const PORT = process.env.PORT || "5186";
const PER = Number(process.env.PER || 12);
const SETTLE = Number(process.env.SETTLE || 2200); // see trap 1
mkdirSync(OUT, { recursive: true });

const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);

const browser = await launchChromium();
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
await page.goto(`http://localhost:${PORT}/preview-doodlediagrams.html`, { waitUntil: "networkidle" });
await page.waitForSelector("[data-diagram]", { timeout: 15000 });
await page.waitForTimeout(1200);

const keys = await page.$$eval("[data-diagram]", (els) => els.map((e) => e.getAttribute("data-diagram")));
for (let s = 0; s * PER < keys.length; s++) {
  const slice = keys.slice(s * PER, s * PER + PER);
  await page.evaluate((show) => {
    for (const c of document.querySelectorAll("[data-diagram]")) {
      c.style.display = show.includes(c.getAttribute("data-diagram")) ? "" : "none";
    }
  }, slice);
  await page.waitForTimeout(SETTLE);
  const file = `${OUT}/sheet-${String(s + 1).padStart(2, "0")}.png`;
  await page.screenshot({ path: file, fullPage: true });
  console.log(`${file}\n    ${slice.join(", ")}`);
}
await browser.close();
console.log(`\n${keys.length} figures → ${Math.ceil(keys.length / PER)} sheets. Now look at them.`);
