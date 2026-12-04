#!/usr/bin/env node
/**
 * repro-css-cold-blocklab.mjs — a DETERMINISTIC local reproduction of the
 * production crash
 *
 *     Error: CSS already injected
 *       at Object.<register> (blockly-*.js)
 *       at <registerContinuousToolbox> (AppLabPanel-*.js)   ← module scope
 *
 * which reaches the app ErrorBoundary as "Something didn't load. A part of the
 * app failed to load." (misleading copy: nothing failed to FETCH).
 *
 * ── WHAT ACTUALLY HAPPENS ────────────────────────────────────────────────────
 * 1. `@blockly/continuous-toolbox@7.0.9` calls `Blockly.Css.register()` inside
 *    `registerContinuousToolbox()` (node_modules/.../continuous-toolbox/src/index.ts:69),
 *    NOT at module scope — and AppLabPanel.tsx:15 calls that function at MODULE
 *    scope, so the register happens when AppLabPanel's lazy chunk EVALUATES.
 *    (This is why adding bare `import "@blockly/continuous-toolbox"` side-effect
 *    imports to the other injectors changed nothing: importing the package
 *    registers nothing — only calling the function does.)
 * 2. Blockly's `Css.register` throws "CSS already injected" once `Css.inject`
 *    has run, i.e. after ANY `Blockly.inject()` on the page
 *    (blockly_compressed: `if (injected) throw Error("CSS already injected")`).
 * 3. ConceptBeats' <BlockBeat> (ConceptBeats.tsx:1976) injects a hidden Blockly
 *    workspace to draw the "this is the real block" figure. LabConcepts stays
 *    MOUNTED even when it is not the active tab (EditorTabs.tsx:346), and the
 *    lesson opens on LabConcepts, so this inject happens BEFORE the child ever
 *    touches BlockLab. Once it has, clicking BlockLab evaluates AppLabPanel's
 *    chunk → register → throw.
 * 4. WHY IT LOOKED FLAKY: the FIRST time it throws, Vite's preload helper turns
 *    the module-evaluation rejection into a `vite:preloadError`, and
 *    main.tsx:21-34 silently RELOADS the page (capped to one reload per minute
 *    by sessionStorage "classlab:chunk-reload-at"). The child sees the lesson
 *    blink and reset, no error. The SECOND occurrence inside that minute hits
 *    the cap, the error propagates, and the ErrorBoundary screen appears.
 *
 * ── HOW THIS SCRIPT MAKES IT DETERMINISTIC ───────────────────────────────────
 * Default mode pre-stamps sessionStorage "classlab:chunk-reload-at" before the
 * first paint, which disables that one-shot auto-reload, so the very first
 * throw surfaces as a page error + the ErrorBoundary. Nothing else is faked:
 * the throw is real either way.
 *   --no-seed  drives the honest child-facing sequence instead: pass 1 silently
 *              reloads, pass 2 lands on the ErrorBoundary.
 *
 * ── RUNNING IT ───────────────────────────────────────────────────────────────
 *   cd <repo root>            # node must resolve the repo's node_modules
 *   pnpm build
 *   pnpm -F @class-lab/client preview --port 4801 --strictPort
 *   node scripts/repro-css-cold-blocklab.mjs            # default: seeded, all cases
 *   node scripts/repro-css-cold-blocklab.mjs --no-seed  # the real two-pass flow
 *   node scripts/repro-css-cold-blocklab.mjs --base=http://localhost:4801 --headed
 *
 * It does NOT reproduce under `pnpm dev` (unbundled ESM: no lazy chunk, no
 * Vite preload helper) — a production build is required.
 *
 * PASS is judged ONLY on the literal string "CSS already injected" appearing in
 * a pageerror/console error, or the ErrorBoundary text rendering.
 */

import { launchChromium } from "./lib/browser.cjs";
const { chromium } = await import("playwright");

const arg = (name, dflt) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : dflt;
};
const BASE = arg("base", "http://localhost:4801");
const HEADED = process.argv.includes("--headed");
const SEED = !process.argv.includes("--no-seed");
const ONLY = arg("only", null); // substring filter on the case name

/** The reload stamp main.tsx uses to cap its silent auto-reload. */
const RELOAD_KEY = "classlab:chunk-reload-at";

/**
 * Each case: a lesson, the step whose theory beats carry a REAL Blockly figure
 * (the pre-injector), and a viewport. `beatClicks` is an upper bound — the
 * driver stops as soon as Blockly's <style id="blockly-common-style"> exists.
 */
const CASES = [
  { name: "archery-1440",  project: "archery-game",        step: /Light the Signal Lights/,  beatClicks: 5, viewport: { width: 1440, height: 900 } },
  { name: "archery-1024",  project: "archery-game",        step: /Light the Signal Lights/,  beatClicks: 5, viewport: { width: 1024, height: 768 } },
  { name: "archery-1280",  project: "archery-game",        step: /Beat the Breakers/,        beatClicks: 5, viewport: { width: 1280, height: 800 } },
  { name: "worldcup-1440", project: "world-cup-penalties", step: /check: before the semi/,   beatClicks: 8, viewport: { width: 1440, height: 900 } },
  { name: "worldcup-1024", project: "world-cup-penalties", step: /check: before the semi/,   beatClicks: 8, viewport: { width: 1024, height: 768 } },
  // robo-big-day-out has NO concept beat carrying a Blockly figure (verified in
  // client/src/data/projects/robo-big-day-out.json — every `blocks` key there is
  // starterBlocks/solutionBlocks, never a theory beat), so on a plain playthrough
  // nothing injects Blockly before BlockLab and AppLabPanel registers first.
  // Kept in the run so the report stays honest about which lessons this hits.
  { name: "robo-1440",     project: "robo-big-day-out",    step: /Out the front door/,       beatClicks: 6, viewport: { width: 1440, height: 900 }, expectNoRepro: true },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function drive(page, c, appLab) {
  const hasBlocklyCss = () => page.evaluate(() => !!document.getElementById("blockly-common-style"));
  const boundary = () => page.evaluate(() => document.body.innerText.includes("Something didn't load"));

  await page.goto(`${BASE}/projects/${c.project}?bypass=on`, { waitUntil: "domcontentloaded" });
  await sleep(3000);

  // The lesson opens on its story overlay; jump straight into the workspace.
  await page.locator("text=SKIP STORY").first().click({ timeout: 5000 }).catch(() => {});
  await sleep(1500);

  // Open the step whose beats hold the REAL Blockly figure.
  await page.getByText(c.step).first().click({ timeout: 8000 })
    .catch(() => console.log(`    (could not click step ${c.step})`));
  await sleep(2500);

  // Advance the beat player until Blockly has actually injected. Quiz beats
  // only advance once an option is picked, so tap one first (a no-op on the
  // explainer beats, whose cards have no ○ option rows).
  let injected = await hasBlocklyCss();
  for (let i = 0; i < c.beatClicks && !injected; i++) {
    await page.locator("text=/^○/").first().click({ timeout: 2500 }).catch(() => {});
    await sleep(800);
    await page.getByText(/^Next/).first().click({ timeout: 4000 }).catch(() => {});
    await sleep(1600);
    injected = await hasBlocklyCss();
  }
  // The precondition is only meaningful while AppLabPanel has NOT evaluated: if
  // BlockLab mounted first it is AppLabPanel's own inject that wrote the style,
  // and registration already happened safely.
  console.log(`    precondition — Blockly injected before BlockLab: ${injected} (AppLabPanel chunk already loaded: ${appLab.loaded})`);

  await page.getByText("BlockLab", { exact: true }).first().click({ timeout: 8000 })
    .catch(() => console.log("    (could not click the BlockLab tab)"));
  await sleep(6000);

  const onBoundary = await boundary();
  console.log(`    after BlockLab click: ErrorBoundary=${onBoundary}`);
  return { injected, onBoundary };
}

const browser = await launchChromium({ headless: !HEADED });
const results = [];

for (const c of CASES) {
  if (ONLY && !c.name.includes(ONLY)) continue;
  console.log(`\n=== ${c.name}  (${c.project} @ ${c.viewport.width}x${c.viewport.height}, seed=${SEED}) ===`);
  const ctx = await browser.newContext({ viewport: c.viewport });
  if (SEED) {
    // Disable main.tsx's one-shot silent reload so the FIRST throw is visible.
    await ctx.addInitScript((key) => {
      try { sessionStorage.setItem(key, String(Date.now())); } catch { /* ignore */ }
    }, RELOAD_KEY);
  }
  const page = await ctx.newPage();
  const seen = [];
  const appLab = { loaded: false };
  page.on("pageerror", (e) => seen.push(`PAGEERROR: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") seen.push(`CONSOLE: ${m.text()}`); });
  page.on("response", (r) => { if (/AppLabPanel-.*\.js(\?|$)/.test(r.url())) appLab.loaded = true; });

  let onBoundary = false;
  const passes = SEED ? 1 : 2; // unseeded: pass 1 is eaten by the silent reload
  for (let p = 1; p <= passes; p++) {
    if (passes > 1) console.log(`  -- pass ${p} --`);
    ({ onBoundary } = await drive(page, c, appLab));
  }

  const cssErr = seen.filter((s) => s.includes("CSS already injected"));
  const pass = cssErr.length > 0 || onBoundary;
  console.log(pass
    ? `  RESULT: REPRODUCED  (${cssErr.length} "CSS already injected" error(s), ErrorBoundary=${onBoundary})`
    : `  RESULT: not reproduced`);
  if (cssErr.length) console.log(`  ${cssErr[0].split("\n").slice(0, 4).join("\n  ")}`);
  results.push({ name: c.name, pass, cssErr: cssErr.length, onBoundary, expectNoRepro: !!c.expectNoRepro });
  await ctx.close();
}

await browser.close();

console.log("\n──────── SUMMARY ────────");
for (const r of results) {
  const note = r.expectNoRepro ? "  (expected: this lesson has no Blockly concept figure)" : "";
  console.log(`${r.pass ? "REPRO   " : "no-repro"}  ${r.name}  (cssErrors=${r.cssErr}, boundary=${r.onBoundary})${note}`);
}
const expected = results.filter((r) => !r.expectNoRepro);
const ok = expected.length > 0 && expected.every((r) => r.pass);
console.log(ok
  ? `\nOverall: REPRODUCED in ${expected.filter((r) => r.pass).length}/${expected.length} expected cases`
  : "\nOverall: NOT reproduced in every expected case");
process.exit(ok ? 0 : 1);
