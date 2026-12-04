/**
 * Crops each Teach the Machine coded SVG to its drawing (plus a small margin), so a slide's
 * picture is the picture: no empty canvas around it pushing the content down.
 * Renders each file in Chromium and measures its content with getBBox, then rewrites
 * viewBox/width/height. Run after scripts/m8l1-diagrams.py and scripts/m8l2-diagrams.py:
 *   node scripts/m8l-svg-tighten.cjs client/public/tiny/doodle/m8l1 client/public/tiny/doodle/m8l2
 */
const { chromium } = require("playwright");
const { launchChromium } = require("./lib/browser.cjs");
const fs = require("fs");
const path = require("path");

const PAD = 12;
// shown at 0.6 of the drawing's units, so every picture's text lands on the lessons' type scale
// (scripts/m8l1-diagrams.py text(): 40 → 24px, 30 → 18px, 27 → 16px)
const SCALE = 0.6;
(async () => {
  const browser = await launchChromium();
  const page = await browser.newPage();
  for (const dir of process.argv.slice(2)) {
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".svg"))) {
      const file = path.join(dir, f);
      const src = fs.readFileSync(file, "utf8");
      await page.setContent(`<body style="margin:0">${src}</body>`);
      const box = await page.evaluate(() => { const b = document.querySelector("svg").getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
      const x = Math.floor(box.x - PAD), y = Math.floor(box.y - PAD), w = Math.ceil(box.w + PAD * 2), h = Math.ceil(box.h + PAD * 2);
      const out = src.replace(/<svg([^>]*?)viewBox="[^"]*"([^>]*?)width="[^"]*"([^>]*?)height="[^"]*"/, `<svg$1viewBox="${x} ${y} ${w} ${h}"$2width="${Math.round(w * SCALE)}"$3height="${Math.round(h * SCALE)}"`);
      fs.writeFileSync(file, out);
      console.log(`${f}: ${Math.round(w * SCALE)}x${Math.round(h * SCALE)}`);
    }
  }
  await browser.close();
})();
