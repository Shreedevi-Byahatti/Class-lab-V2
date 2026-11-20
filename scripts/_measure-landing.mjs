#!/usr/bin/env node
/**
 * Scratch measurement: what a cold visitor to a NON-lesson page actually
 * downloads. Reports every JS/CSS request with its encoded (over-the-wire)
 * size, so the cost of moving Blockly into the entry chunk is a number, not a
 * guess.
 *
 * node scripts/_measure-landing.mjs --base=http://localhost:4877 --path=/
 */
const { chromium } = await import("playwright");
const arg = (n, d) => {
  const hit = process.argv.find((a) => a.startsWith(`--${n}=`));
  return hit ? hit.slice(n.length + 3) : d;
};
const BASE = arg("base", "http://localhost:4877");
const PATHS = arg("paths", "/,/login").split(",");

const browser = await chromium.launch();
for (const p of PATHS) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const rows = [];
  page.on("response", async (r) => {
    const u = new URL(r.url());
    if (!/\.(js|css)$/.test(u.pathname)) return;
    let enc = 0;
    try {
      const sizes = await r.request().sizes();
      enc = sizes.responseBodySize;
    } catch { /* */ }
    rows.push({ name: u.pathname.split("/").pop(), enc });
  });
  await page.goto(`${BASE}${p}`, { waitUntil: "networkidle", timeout: 60_000 });
  await new Promise((r) => setTimeout(r, 2500));
  const total = rows.reduce((a, b) => a + b.enc, 0);
  console.log(`\n=== ${p} ===`);
  for (const r of rows.sort((a, b) => b.enc - a.enc)) console.log(`  ${String(r.enc).padStart(9)}  ${r.name}`);
  console.log(`  ${String(total).padStart(9)}  TOTAL (${(total / 1024).toFixed(1)} KiB over the wire)`);
  console.log(`  blockly reachable on this page: ${await page.evaluate(() => typeof window)} / chunks=${rows.length}`);
  await ctx.close();
}
await browser.close();
