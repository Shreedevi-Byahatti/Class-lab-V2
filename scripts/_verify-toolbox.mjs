#!/usr/bin/env node
/**
 * Scratch verifier (NOT part of the repo's gates): proves that after the
 * "eager-entry-call" fix the continuous toolbox still actually works —
 *   - the ContinuousToolbox category rail renders with real categories
 *   - the always-open ContinuousFlyout renders real blocks
 *   - a block can be dragged out of the flyout into the workspace
 * on BOTH paths:
 *   cold     : straight to BlockLab, nothing injected Blockly first
 *   post-beat: ConceptBeats injected Blockly first (the crash path)
 *
 * node scripts/_verify-toolbox.mjs --base=http://localhost:4877
 */
const { chromium } = await import("playwright");
const arg = (n, d) => {
  const hit = process.argv.find((a) => a.startsWith(`--${n}=`));
  return hit ? hit.slice(n.length + 3) : d;
};
const BASE = arg("base", "http://localhost:4877");
const SHOTS = arg("shots", "/tmp");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ok = (m) => console.log(`  ✔ ${m}`);
const bad = (m) => console.log(`  ✘ ${m}`);
let failed = false;
const expect = (c, m) => (c ? ok(m) : (bad(m), (failed = true)));

const browser = await chromium.launch();

async function probe({ name, viaBeats }) {
  console.log(`\n=== ${name} ===`);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript((k) => { try { sessionStorage.setItem(k, String(Date.now())); } catch { /* */ } }, "classlab:chunk-reload-at");
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(`PAGEERROR: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errs.push(`CONSOLE: ${m.text()}`); });

  await page.goto(`${BASE}/projects/archery-game?bypass=on`, { waitUntil: "domcontentloaded" });
  await sleep(3000);
  await page.locator("text=SKIP STORY").first().click({ timeout: 5000 }).catch(() => {});
  await sleep(1500);
  await page.getByText(/Light the Signal Lights/).first().click({ timeout: 8000 }).catch(() => console.log("    (step click missed)"));
  await sleep(2500);

  const latch = () => page.evaluate(() => !!document.getElementById("blockly-common-style"));
  let injectedFirst = false;
  if (viaBeats) {
    injectedFirst = await latch();
    for (let i = 0; i < 5 && !injectedFirst; i++) {
      await page.locator("text=/^○/").first().click({ timeout: 2500 }).catch(() => {});
      await sleep(800);
      await page.getByText(/^Next/).first().click({ timeout: 4000 }).catch(() => {});
      await sleep(1600);
      injectedFirst = await latch();
    }
    expect(injectedFirst, "ConceptBeats injected Blockly BEFORE BlockLab (this is the crash path)");
  }

  await page.getByText("BlockLab", { exact: true }).first().click({ timeout: 8000 }).catch(() => console.log("    (BlockLab click missed)"));
  await sleep(7000);

  const boundary = await page.evaluate(() => document.body.innerText.includes("Something didn't load"));
  expect(!boundary, 'no ErrorBoundary ("Something didn\'t load")');
  expect(!errs.some((e) => e.includes("CSS already injected")), 'no "CSS already injected" in console/pageerror');

  // The continuous-toolbox plugin, not Blockly's stock toolbox, must be live.
  const ui = await page.evaluate(() => {
    const tb = document.querySelector(".blocklyToolboxDiv, .blocklyToolbox, [class*='blocklyToolbox']");
    const rows = tb ? [...tb.querySelectorAll(".blocklyTreeRow, .blocklyToolboxCategory, [class*='ToolboxCategory'], .categoryBubble")] : [];
    return {
      toolbox: !!tb,
      toolboxClass: tb ? tb.className : null,
      rawRail: [...document.querySelectorAll(".categoryBubble")].map((b) => (b.parentElement?.textContent || "").trim()),
      // .categoryBubble is CSS registered ONLY by registerContinuousToolbox().
      bubbles: document.querySelectorAll(".categoryBubble").length,
      categories: rows.map((r) => (r.textContent || "").trim()).filter(Boolean),
      flyoutOpen: !!document.querySelector(".blocklyFlyout"),
      flyoutBlocks: document.querySelectorAll(".blocklyFlyout .blocklyDraggable").length,
      wsBlocks: document.querySelectorAll(".blocklyBlockCanvas > .blocklyDraggable").length,
    };
  });
  console.log(`    toolbox=${ui.toolbox} categories=${ui.categories.length} bubbles=${ui.bubbles} flyoutOpen=${ui.flyoutOpen} flyoutBlocks=${ui.flyoutBlocks} wsBlocks=${ui.wsBlocks}`);
  console.log(`    categories: ${JSON.stringify(ui.categories.slice(0, 10))}`);
  console.log(`    toolboxClass=${JSON.stringify(ui.toolboxClass)} rail=${JSON.stringify(ui.rawRail)}`);
  expect(ui.rawRail.length >= 3 && ui.rawRail.every((t) => t.length > 0), "the continuous-toolbox category rail rendered with named categories");
  expect(ui.bubbles > 0, "continuous-toolbox .categoryBubble styling is live (its Css.register DID run)");
  expect(ui.flyoutOpen && ui.flyoutBlocks > 0, "the always-open flyout rendered real blocks");

  // Drag the first flyout block into the workspace and check it landed.
  const before = ui.wsBlocks;
  const src = await page.evaluate(() => {
    const b = document.querySelector(".blocklyFlyout .blocklyDraggable");
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + Math.min(14, r.height / 2) };
  });
  if (src) {
    await page.mouse.move(src.x, src.y);
    await page.mouse.down();
    await page.mouse.move(src.x + 320, src.y + 90, { steps: 20 });
    await page.mouse.up();
    await sleep(1200);
  }
  const after = await page.evaluate(() => document.querySelectorAll(".blocklyBlockCanvas > .blocklyDraggable").length);
  console.log(`    workspace top-level blocks: ${before} -> ${after}`);
  expect(!!src && after > before, "a block dragged out of the flyout landed in the workspace");

  await page.screenshot({ path: `${SHOTS}/toolbox-${name}.png` });
  if (errs.length) console.log(`    (other console noise, first 3): ${JSON.stringify(errs.slice(0, 3))}`);
  await ctx.close();
}

await probe({ name: "cold-blocklab", viaBeats: false });
await probe({ name: "after-conceptbeats-inject", viaBeats: true });
await browser.close();

console.log(failed ? "\nTOOLBOX VERIFY: FAILED\n" : "\nTOOLBOX VERIFY: PASSED\n");
process.exit(failed ? 1 : 0);
