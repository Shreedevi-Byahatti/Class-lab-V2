/**
 * Step 5 of the protocol: the crash is gone AND the continuous toolbox still works.
 *
 * Drives the same child flow the repro uses (lesson -> concept beat that injects a
 * hidden Blockly preview -> BlockLab), then proves against the live DOM that:
 *   1. the ContinuousToolbox is the toolbox actually in use (its .categoryBubble
 *      elements exist) — i.e. registerContinuousToolbox() really ran;
 *   2. the plugin's CSS reached the page (border-radius:100% on .categoryBubble is
 *      a rule that only exists inside the string handed to Blockly.Css.register);
 *   3. categories render with labels;
 *   4. the flyout holds real blocks;
 *   5. a block can be DRAGGED from the flyout into the workspace (block count up).
 */
const { chromium } = await import("playwright");

const arg = (n, d) => { const h = process.argv.find((a) => a.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const BASE = arg("base", "http://localhost:4977");
const PROJECT = arg("project", "archery-game");
const STEP = arg("step", "Light the Signal Lights");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ headless: !process.argv.includes("--headed") });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((k) => { try { sessionStorage.setItem(k, String(Date.now())); } catch {} }, "classlab:chunk-reload-at");
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
page.on("console", (m) => { if (m.type() === "error" && !/401|Bearer token/.test(m.text())) errs.push("CONSOLE: " + m.text()); });

const cssLatch = () => page.evaluate(() => !!document.getElementById("blockly-common-style"));

await page.goto(`${BASE}/projects/${PROJECT}?bypass=on`, { waitUntil: "domcontentloaded" });
await sleep(3000);
await page.locator("text=SKIP STORY").first().click({ timeout: 5000 }).catch(() => {});
await sleep(1500);
await page.getByText(new RegExp(STEP)).first().click({ timeout: 8000 }).catch(() => console.log("  (step click missed)"));
await sleep(2500);
let injected = await cssLatch();
for (let i = 0; i < 5 && !injected; i++) {
  await page.locator("text=/^○/").first().click({ timeout: 2500 }).catch(() => {});
  await sleep(800);
  await page.getByText(/^Next/).first().click({ timeout: 4000 }).catch(() => {});
  await sleep(1600);
  injected = await cssLatch();
}
console.log(`precondition: Blockly already injected by a concept beat BEFORE BlockLab = ${injected}`);

await page.getByText("BlockLab", { exact: true }).first().click({ timeout: 8000 });
await sleep(7000);

const probe = await page.evaluate(() => {
  const bubbles = [...document.querySelectorAll(".categoryBubble")];
  const cats = [...document.querySelectorAll(".blocklyToolboxCategory")];
  const labels = cats.map((c) => c.textContent?.trim()).filter(Boolean);
  const bubbleStyle = bubbles[0] ? getComputedStyle(bubbles[0]).borderRadius : null;
  const flyoutBlocks = document.querySelectorAll(".blocklyFlyout .blocklyDraggable").length;
  const mainCanvas = [...document.querySelectorAll(".blocklyWorkspace")]
    .filter((w) => !w.closest(".blocklyFlyout"))
    .map((w) => w.querySelector(".blocklyBlockCanvas"))
    .filter(Boolean)[0];
  const mainBlocks = mainCanvas ? mainCanvas.querySelectorAll(".blocklyDraggable").length : -1;
  return {
    boundary: document.body.innerText.includes("Something didn't load"),
    bubbles: bubbles.length,
    bubbleBorderRadius: bubbleStyle,
    categories: cats.length,
    labels: labels.slice(0, 12),
    flyoutBlocks,
    mainBlocks,
  };
});
console.log("after opening BlockLab:", JSON.stringify(probe, null, 2));

// Drag the first flyout block into the MAIN workspace (not the flyout's own).
const src = await page.locator(".blocklyFlyout .blocklyDraggable").first().boundingBox();
const wsBox = await page.evaluate(() => {
  const main = [...document.querySelectorAll(".blocklyWorkspace")].filter((w) => !w.closest(".blocklyFlyout"))[0];
  const svg = main?.closest("svg") ?? main;
  const r = svg.getBoundingClientRect();
  const fly = document.querySelector(".blocklyFlyout")?.getBoundingClientRect();
  // Start right of the flyout so the drop lands on real canvas, not the palette.
  const left = fly ? Math.max(r.left, fly.right) : r.left;
  return { left, top: r.top, right: r.right, bottom: r.bottom };
});
const countMain = () => page.evaluate(() => {
  const c = [...document.querySelectorAll(".blocklyWorkspace")]
    .filter((w) => !w.closest(".blocklyFlyout"))
    .map((w) => w.querySelector(".blocklyBlockCanvas"))
    .filter(Boolean)[0];
  return c ? c.querySelectorAll(".blocklyDraggable").length : -1;
});
let dragged = { before: probe.mainBlocks, after: probe.mainBlocks };
if (src && wsBox) {
  dragged.before = await countMain();
  const tx = wsBox.left + (wsBox.right - wsBox.left) * 0.5;
  const ty = wsBox.top + (wsBox.bottom - wsBox.top) * 0.75;
  console.log("drop target:", Math.round(tx), Math.round(ty), "| flyout block at", Math.round(src.x), Math.round(src.y));
  await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2);
  await page.mouse.down();
  await page.mouse.move(src.x + src.width / 2 + 15, src.y + src.height / 2 + 5, { steps: 5 });
  await sleep(200);
  await page.mouse.move(tx, ty, { steps: 30 });
  await sleep(400);
  await page.mouse.up();
  await sleep(2000);
  dragged.after = await countMain();
}
console.log("drag from flyout -> workspace: top-level blocks", dragged.before, "->", dragged.after);
console.log("non-401 errors:", JSON.stringify(errs.slice(0, 6), null, 1));

const ok =
  !probe.boundary &&
  probe.bubbles > 0 &&
  /100%|50%/.test(probe.bubbleBorderRadius ?? "") &&
  probe.categories > 0 &&
  probe.flyoutBlocks > 0 &&
  dragged.after > dragged.before;
console.log(ok ? "\nTOOLBOX OK: continuous toolbox rendered, plugin CSS applied, block dragged in."
               : "\nTOOLBOX CHECK FAILED");
await browser.close();
process.exit(ok ? 0 : 1);
