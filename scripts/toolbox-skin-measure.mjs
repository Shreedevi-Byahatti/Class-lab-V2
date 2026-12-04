#!/usr/bin/env node
/**
 * toolbox-skin-measure.mjs — measures the EXACT metrics the two earlier failed
 * fixes for the "CSS already injected" crash were judged on, so "no other
 * surface changed" stops being a claim and becomes a table of numbers.
 *
 * PER TOOLBOX ON SCREEN:
 *   · .blocklyToolboxCategory box (w x h)
 *   · .blocklyTreeRowContentContainer display / flex-direction
 *   · the inline border-left Blockly's addColourBorder_ writes on the category
 *     (ContinuousCategory overrides that method to a no-op, so the colour
 *     stripe vanishing is the clearest single tell that a surface was re-skinned)
 *   · .categoryBubble presence + box + border-radius
 *   · label tag / height / text-align / offset
 *
 * WHY TWO PATHS. The registry half of registerContinuousToolbox() is a
 * PROCESS-WIDE mutation: once AppLabPanel has evaluated ANYWHERE in the SPA
 * session, every later toolbox is affected until the page is hard-reloaded. A
 * fix can therefore look perfect on a cold load and still be broken in the app.
 * The only honest test keeps ONE document alive across the navigation:
 *
 *   cold  : fresh document -> planner-blocks -> step N -> Blocks tab.
 *           AppLabPanel never evaluates. This is the REFERENCE look.
 *   warm  : fresh document -> archery-game BlockLab (AppLabPanel evaluates, and
 *           is measured here for the AppLab requirement) -> ClassLab logo ->
 *           Build Your Planner -> step N -> Blocks tab.
 *           documentLoads MUST stay 1: a hard reload resets Blockly's registry
 *           and hides exactly the bug being hunted.
 *
 * classlab_bypass is seeded in localStorage BEFORE first paint precisely so
 * AuthGate never turns ?bypass=on into a hard navigation mid-run.
 *
 * USAGE
 *   node scripts/toolbox-skin-measure.mjs --base http://127.0.0.1:PORT --label baseline --step 4 --out x.json
 */
import { launchChromium } from "./lib/browser.cjs";
import { writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const val = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const BASE = val("--base", "http://127.0.0.1:4801");
const LABEL = val("--label", "run");
const OUT = val("--out", null);
const STEP = val("--step", "4"); // planner-blocks: 4 = "A place to type", 9 = "Make Add work"
const HEADED = argv.includes("--headed");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs in the page. One row per Blockly toolbox currently in the DOM. */
function measureToolboxes() {
  const px = (n) => Math.round(n * 100) / 100;
  const rows = [];
  for (const tb of document.querySelectorAll(".blocklyToolbox")) {
    const scoped = !!tb.closest(".classlab-continuous-toolbox");
    for (const cat of [...tb.querySelectorAll(".blocklyToolboxCategory")].slice(0, 2)) {
      const r = cat.getBoundingClientRect();
      const content = cat.querySelector(".blocklyTreeRowContentContainer");
      const cs = content ? getComputedStyle(content) : null;
      const bubble = cat.querySelector(".categoryBubble");
      const br = bubble ? bubble.getBoundingClientRect() : null;
      const icon = cat.querySelector(".blocklyToolboxCategoryIcon");
      const label = cat.querySelector(".blocklyToolboxCategoryLabel");
      const lr = label ? label.getBoundingClientRect() : null;
      const ls = label ? getComputedStyle(label) : null;
      rows.push({
        scopeClassOnContainer: scoped,
        label: (label?.textContent ?? "").trim(),
        categoryBox: `${px(r.width)}x${px(r.height)}`,
        contentDisplay: cs ? cs.display : "(no content container)",
        contentFlexDirection: cs ? cs.flexDirection : "(n/a)",
        inlineBorderLeft: cat.style.borderLeft || "(none)",
        categoryBubble: bubble
          ? `present ${px(br.width)}x${px(br.height)} radius=${getComputedStyle(bubble).borderRadius}`
          : "absent",
        categoryIconSpan: icon ? `${icon.tagName.toLowerCase()}.blocklyToolboxCategoryIcon` : "absent",
        labelTag: label ? label.tagName.toLowerCase() : "(none)",
        labelHeight: lr ? px(lr.height) : null,
        labelTextAlign: ls ? ls.textAlign : null,
        labelLeftOffset: lr ? px(lr.left - r.left) : null,
      });
    }
  }
  return rows;
}

/** TeacherKeyBlocks / ReadOnlyBlocklyMirror / ConceptBeats all inject with NO
 *  toolbox, so "unchanged" for them is a fingerprint of the workspace itself. */
function measureToolboxlessWorkspaces() {
  const px = (n) => Math.round(n * 100) / 100;
  const out = [];
  for (const inj of document.querySelectorAll(".injectionDiv")) {
    if (inj.querySelector(".blocklyToolbox")) continue;
    const svg = inj.querySelector(".blocklySvg");
    const r = svg ? svg.getBoundingClientRect() : null;
    out.push({
      host: String(inj.parentElement?.className ?? "(none)").slice(0, 60),
      svgBox: r ? `${px(r.width)}x${px(r.height)}` : "(no svg)",
      blockPaths: inj.querySelectorAll(".blocklyPath").length,
      hasFlyout: !!inj.querySelector(".blocklyFlyout"),
    });
  }
  return out;
}

const { chromium } = await import("playwright");
const browser = await launchChromium({ headless: !HEADED });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

// Seeded BEFORE first paint: AuthGate turns ?bypass=on into a URL rewrite +
// hard reload, which would reset Blockly's registry and silently invalidate the
// warm path. The localStorage flag skips that branch entirely.
await ctx.addInitScript(() => {
  try {
    window.localStorage.setItem("classlab_bypass", "1");
    const n = Number(window.sessionStorage.getItem("__docloads") ?? "0") + 1;
    window.sessionStorage.setItem("__docloads", String(n));
  } catch { /* ignore */ }
});

const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`PAGEERROR: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`CONSOLE: ${m.text()}`); });
const appLab = { chunkLoaded: false };
page.on("response", (r) => { if (/AppLabPanel-.*\.js(\?|$)/.test(r.url())) appLab.chunkLoaded = true; });

const docLoads = () => page.evaluate(() => Number(sessionStorage.getItem("__docloads") ?? "0"));
const tap = async (locator, why) => {
  try { await locator.click({ timeout: 6000 }); } catch { /* optional step */ void why; }
};
const dismissOverlays = async () => {
  for (const t of ["Let's gooo", "SKIP STORY", "Start building", "Got it"]) {
    await tap(page.getByText(t).first(), t);
    await sleep(700);
  }
};
const openPlannerStep = async () => {
  await tap(page.getByLabel(new RegExp(`^Step ${STEP}:`)).first(), `step ${STEP}`);
  await sleep(1800);
  await tap(page.getByText("🧩 Build it").first(), "Build it");
  await sleep(1500);
  await tap(page.getByText("Got it").first(), "Got it");
  await sleep(2500);
};

const report = { label: LABEL, base: BASE, plannerStep: STEP, cold: null, warm: null, errors };

// ── COLD: planner WebBlockLab, AppLabPanel never evaluated ───────────────────
console.log(`\n### ${LABEL} — COLD (planner-blocks step ${STEP}, AppLabPanel never loaded)`);
await page.goto(`${BASE}/projects/planner-blocks`, { waitUntil: "domcontentloaded" });
await sleep(4000);
await dismissOverlays();
await openPlannerStep();
report.cold = {
  documentLoads: await docLoads(),
  appLabChunkLoaded: appLab.chunkLoaded,
  url: page.url(),
  toolboxes: await page.evaluate(measureToolboxes),
  toolboxless: await page.evaluate(measureToolboxlessWorkspaces),
};
console.log(JSON.stringify(report.cold, null, 2));

// ── WARM: one document, AppLabPanel evaluated first ──────────────────────────
console.log(`\n### ${LABEL} — WARM (archery BlockLab -> logo -> planner step ${STEP}, SAME document)`);
await page.goto(`${BASE}/projects/archery-game`, { waitUntil: "domcontentloaded" });
await sleep(4000);
const docsAtWarmStart = await docLoads();
await dismissOverlays();
await tap(page.getByText("Light the Signal Lights").first(), "archery puzzle step");
await sleep(2500);
await tap(page.getByText("BlockLab", { exact: true }).first(), "BlockLab tab");
await sleep(4000);

// The AppLab surface itself: it must STILL be the continuous toolbox.
const appLabToolboxes = await page.evaluate(measureToolboxes);
console.log("  -- AppLab BlockLab (must stay continuous) --");
console.log(JSON.stringify(appLabToolboxes, null, 2));

// IN-APP navigation only — every hop is a React Router click, never a goto, or
// the document would reload and reset Blockly's registry.
await tap(page.locator("a[href='/']").first(), "ClassLab logo");
await sleep(2500);
await tap(page.locator("a[href='/projects']").first(), "Projects nav");
await sleep(2500);
await tap(page.getByText("Build Your Planner").first(), "Build Your Planner tile");
await sleep(4000);
await dismissOverlays();
await openPlannerStep();

const docsEnd = await docLoads();
report.warm = {
  documentLoadsAtWarmStart: docsAtWarmStart,
  documentLoadsAtEnd: docsEnd,
  // The whole warm path happened inside ONE document if no extra load was
  // recorded after the single goto that started it.
  sameJsContext: docsEnd === docsAtWarmStart,
  appLabChunkLoaded: appLab.chunkLoaded,
  url: page.url(),
  appLabToolboxes,
  toolboxes: await page.evaluate(measureToolboxes),
  toolboxless: await page.evaluate(measureToolboxlessWorkspaces),
};
console.log("  -- planner WebBlockLab AFTER AppLabPanel evaluated (same JS context) --");
console.log(JSON.stringify({ ...report.warm, appLabToolboxes: "(above)" }, null, 2));

await browser.close();
if (errors.length) console.log(`\npage errors (${errors.length}):\n` + errors.slice(0, 8).join("\n"));
if (OUT) { writeFileSync(OUT, JSON.stringify(report, null, 2)); console.log(`\nwrote ${OUT}`); }
