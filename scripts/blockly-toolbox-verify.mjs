#!/usr/bin/env node
/**
 * Does the ContinuousToolbox still WORK in a real lesson, in the order that
 * used to crash?
 *
 * Removing the error by breaking the toolbox would not be a fix, so this
 * drives the real child flow — open the lesson, advance the concept beats
 * until ConceptBeats has injected a hidden Blockly workspace (the pre-inject
 * that sets Blockly's CSS latch), THEN open BlockLab — and checks the toolbox
 * that comes up is the continuous one, styled, with draggable blocks.
 *
 * Pair it with repro-css-module-order-harness.mjs: the harness proves the crash
 * is gone, this proves nothing was traded away to get there.
 *
 *   pnpm build
 *   pnpm -F @class-lab/client preview --port 5331 --strictPort   # another shell
 *   node scripts/blockly-toolbox-verify.mjs --base=http://localhost:5331
 *   node scripts/blockly-toolbox-verify.mjs --base=... --pre-inject=0   # healthy order
 *   node scripts/blockly-toolbox-verify.mjs --base=... --project=world-cup-penalties \
 *        --step="check: before the semi"
 *
 * Exit 0 = the continuous toolbox rendered, is styled by the plugin's own CSS,
 * and a block can be dragged out of the always-open flyout.
 */
const { chromium } = await import("playwright");

const arg = (n, d) => {
  const hit = process.argv.find((a) => a.startsWith(`--${n}=`));
  return hit ? hit.slice(n.length + 3) : d;
};
const BASE = arg("base", "http://localhost:5331");
const PROJECT = arg("project", "archery-game");
const STEP = new RegExp(arg("step", "Light the Signal Lights"));
const PRE_INJECT = arg("pre-inject", "1") !== "0";
const SHOT = arg("shot", null);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
// Suppress main.tsx's one-shot silent reload so a throw surfaces instead of hiding.
await ctx.addInitScript(() => {
  try { sessionStorage.setItem("classlab:chunk-reload-at", String(Date.now())); } catch { /* ignore */ }
});
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(`PAGEERROR: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errs.push(`CONSOLE: ${m.text()}`); });

await page.goto(`${BASE}/projects/${PROJECT}?bypass=on`, { waitUntil: "domcontentloaded" });
await sleep(3000);
await page.locator("text=SKIP STORY").first().click({ timeout: 5000 }).catch(() => {});
await sleep(1500);

const latched = () => page.evaluate(() => !!document.getElementById("blockly-common-style"));

if (PRE_INJECT) {
  await page.getByText(STEP).first().click({ timeout: 8000 }).catch(() => console.log("  (could not click the step)"));
  await sleep(2500);
  for (let i = 0; i < 6 && !(await latched()); i++) {
    await page.locator("text=/^○/").first().click({ timeout: 2500 }).catch(() => {});
    await sleep(800);
    await page.getByText(/^Next/).first().click({ timeout: 4000 }).catch(() => {});
    await sleep(1600);
  }
}
console.log(`precondition — Blockly injected before BlockLab: ${await latched()}`);

await page.getByText("BlockLab", { exact: true }).first().click({ timeout: 8000 })
  .catch(() => console.log("  (could not click the BlockLab tab)"));
await sleep(7000);

const report = await page.evaluate(() => {
  const bubble = document.querySelector(".categoryBubble");
  const label = document.querySelector(".blocklyToolboxCategoryLabel");
  const cs = (el, p) => (el ? getComputedStyle(el)[p] : null);
  return {
    errorBoundary: document.body.innerText.includes("Something didn't load"),
    // The plugin's own classes: present only if ContinuousToolbox/ContinuousCategory rendered.
    categories: document.querySelectorAll(".blocklyToolboxCategory").length,
    categoryBubbles: document.querySelectorAll(".categoryBubble").length,
    // ContinuousFlyout is ALWAYS open — blocks must be on screen with no click.
    flyoutBlocks: document.querySelectorAll(".blocklyFlyout .blocklyDraggable").length,
    // "Visible" measured on the thing a child actually aims at: the first block
    // sitting in the always-open flyout must have a real on-screen box.
    flyoutVisible: (() => {
      const b = document.querySelector(".blocklyFlyout .blocklyDraggable");
      if (!b) return false;
      const r = b.getBoundingClientRect();
      return r.width > 10 && r.height > 10 && r.top < innerHeight && r.left < innerWidth && r.right > 0 && r.bottom > 0;
    })(),
    // The plugin's stylesheet, whichever sheet it ended up in.
    bubbleRadius: cs(bubble, "borderRadius"),
    bubbleWidth: cs(bubble, "width"),
    labelAlign: cs(label, "textAlign"),
    workspaceBlocks: document.querySelectorAll(".blocklyWorkspace > .blocklyBlockCanvas .blocklyDraggable").length,
  };
});
console.log(JSON.stringify(report, null, 2));

// Can a child actually drag a block out of the always-open flyout?
let dragged = null;
if (report.flyoutBlocks > 0 && !report.errorBoundary) {
  const before = report.workspaceBlocks;
  const box = await page.locator(".blocklyFlyout .blocklyDraggable").first().boundingBox();
  const target = await page.locator(".blocklyWorkspace").first().boundingBox();
  if (box && target) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width * 0.6, target.y + target.height * 0.5, { steps: 20 });
    await page.mouse.up();
    await sleep(1200);
    const after = await page.evaluate(
      () => document.querySelectorAll(".blocklyWorkspace > .blocklyBlockCanvas .blocklyDraggable").length,
    );
    dragged = { before, after, ok: after > before };
  }
}
console.log("drag from flyout ->", JSON.stringify(dragged));
console.log("css-latch errors:", errs.filter((e) => e.includes("CSS already injected")).length);
if (SHOT) await page.screenshot({ path: SHOT });
await browser.close();

const ok =
  !report.errorBoundary &&
  report.categories > 0 &&
  report.categoryBubbles > 0 &&
  report.flyoutVisible &&
  report.flyoutBlocks > 0 &&
  report.bubbleRadius === "100%" &&
  report.labelAlign === "center" &&
  dragged?.ok === true &&
  errs.filter((e) => e.includes("CSS already injected")).length === 0;
console.log(ok ? "\nTOOLBOX OK — continuous toolbox rendered, styled and draggable" : "\nTOOLBOX NOT OK");
process.exit(ok ? 0 : 1);
