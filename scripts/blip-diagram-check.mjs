#!/usr/bin/env node
/**
 * Do Module 7's teaching pictures actually draw?
 *
 * Two things can go wrong that every static gate passes clean:
 *   1. a diagram component renders an empty or collapsed <svg>;
 *   2. a lesson names a diagram ConceptBeats does not have, and the slot draws
 *      NOTHING (validate-lessons now catches the dangling key; this catches a
 *      key that resolves but paints nothing).
 * So: render all of them standalone, then walk all five lessons' beats in the
 * real card frame and confirm the pictures are on screen and no beat fell
 * through to the 96px dragon placeholder.
 *
 * Needs a preview server:  cd client && npx vite --port 5199 --strictPort
 *   node scripts/blip-diagram-check.mjs
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
const PORT = process.env.PORT || "5199";
await requirePreviewServer(PORT);

const browser = await launchChromium();
let failed = 0;

// ── 1. every diagram, standalone ──────────────────────────────────────────
{
  const page = await browser.newPage({ viewport: { width: 620, height: 1000 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(`http://localhost:${PORT}/preview-blipdiagrams.html`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-diagram]", { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 2000));
  const { total, bad } = await page.evaluate(() => {
    const bad = [];
    const cards = [...document.querySelectorAll("[data-diagram]")];
    for (const el of cards) {
      const svg = el.querySelector("svg");
      const r = svg?.getBoundingClientRect();
      if (!svg || !r || r.height < 40 || svg.children.length < 2) bad.push(el.getAttribute("data-diagram"));
    }
    return { total: cards.length, bad };
  });
  await page.close();
  const ok = total > 0 && !bad.length && !errs.length;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${total} diagrams render${bad.length ? " · EMPTY: " + bad.join(", ") : ""}${errs.length ? " · errors: " + errs.join(" | ") : ""}`);
}

// ── 2. and they draw inside the real beat card ────────────────────────────
for (const l of ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9"]) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(`http://localhost:${PORT}/preview-beats.html?lesson=${l}`, { waitUntil: "networkidle" });
  await new Promise((r) => setTimeout(r, 3000));
  const seen = await page.evaluate(() => ({
    svgs: [...document.querySelectorAll("svg")].filter((s) => s.children.length >= 3 && s.getBoundingClientRect().height > 60).length,
    // A beat with no visual falls through to a 96px floating dragon.
    dragons: document.querySelectorAll('img[src*="dragon"]').length,
  }));
  await page.close();
  const ok = seen.svgs > 0 && seen.dragons === 0 && errs.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${l}: ${seen.svgs} pictures in the beat card, ${seen.dragons} dragon fallbacks${errs.length ? " · errors: " + errs.slice(0, 2).join(" | ") : ""}`);
}

await browser.close();
console.log(failed ? `\n${failed} FAILED` : "\nALL DIAGRAM CHECKS PASS");
process.exit(failed ? 1 : 0);
