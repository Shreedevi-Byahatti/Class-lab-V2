#!/usr/bin/env node
/**
 * Scratch check: proves the ORDER GUARANTEE the fix relies on.
 *
 * 1. On a non-lesson page the entry chunk fully evaluates (it now carries
 *    Blockly core + the continuous-toolbox plugin). Assert that NOTHING
 *    injected Blockly during that evaluation — i.e. <style
 *    id="blockly-common-style"> is absent — so main.tsx's
 *    registerContinuousToolbox() ran while the Css latch was still OFF.
 * 2. Then SPA-navigate into a lesson and assert the latch flips there, and no
 *    "CSS already injected" is ever raised.
 */
const { chromium } = await import("playwright");
const arg = (n, d) => { const h = process.argv.find((a) => a.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const BASE = arg("base", "http://localhost:4877");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const expect = (c, m) => (c ? console.log(`  ✔ ${m}`) : (console.log(`  ✘ ${m}`), (failed = true)));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await sleep(1500);
const latchOnLanding = await page.evaluate(() => !!document.getElementById("blockly-common-style"));
const entryHasBlockly = await page.evaluate(() =>
  performance.getEntriesByType("resource").some((r) => /\/assets\/blockly-.*\.js/.test(r.name)));
expect(!latchOnLanding, "landing page: NOTHING injected Blockly while the entry chunk evaluated (Css latch still OFF, so main.tsx's register ran safely)");
expect(!entryHasBlockly, "landing page: no separate blockly-*.js chunk is fetched any more — Blockly core is inside the entry chunk");

await page.goto(`${BASE}/projects/archery-game?bypass=on`, { waitUntil: "domcontentloaded" });
await sleep(4000);
await page.locator("text=SKIP STORY").first().click({ timeout: 5000 }).catch(() => {});
await sleep(2500);
// Step 1 opens on LabConcepts with no block figure, so nothing has injected yet:
// open BlockLab, which is where the child's workspace actually injects Blockly.
await page.getByText("BlockLab", { exact: true }).first().click({ timeout: 8000 }).catch(() => {});
await sleep(7000);
const latchInLesson = await page.evaluate(() => !!document.getElementById("blockly-common-style"));
expect(latchInLesson, "lesson: Blockly did inject (latch ON) — the app still works");
expect(!errs.some((e) => /CSS already injected/.test(e)), 'no "CSS already injected" anywhere');
await browser.close();
console.log(failed ? "\nENTRY-ORDER CHECK: FAILED\n" : "\nENTRY-ORDER CHECK: PASSED\n");
process.exit(failed ? 1 : 0);
