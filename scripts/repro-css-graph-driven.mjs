#!/usr/bin/env node
/**
 * Graph-driven reproduction of the production crash
 *
 *     Error: CSS already injected
 *       at Object.it [as register]  (blockly-<hash>.js:3:3832)
 *       at io                        (AppLabPanel-<hash>.js:29:311)
 *       at                           (AppLabPanel-<hash>.js:...)
 *
 * WHY IT HAPPENS (read off the build graph, then realised in a browser)
 *
 *   chunk  blockly-<hash>.js          Blockly core. Owns the module-level flag
 *                                     `pu` (the "css injected" latch). `Css.register`
 *                                     (minified `it`) throws once `pu` is true;
 *                                     `Css.inject` (minified `Kn`) is what sets it
 *                                     and what appends <style id="blockly-common-style">.
 *
 *   chunk  AppLabPanel-<hash>.js      The ONLY chunk holding @blockly/continuous-toolbox
 *                                     (ContinuousFlyout / ContinuousToolbox / .categoryBubble).
 *                                     It statically imports blockly-<hash>.js and calls
 *                                     `registerContinuousToolbox()` (minified `io`) at
 *                                     MODULE SCOPE — AppLabPanel.tsx:15.
 *                                     Reached ONLY through a dynamic import from
 *                                     ProjectWorkspacePage-<hash>.js (React.lazy).
 *
 *   chunk  ProjectWorkspacePage-<hash>.js
 *                                     STATICALLY imports blockly-<hash>.js, and contains
 *                                     ConceptBeats' BlockBeat (ConceptBeats.tsx:1976) which
 *                                     calls Blockly.inject() to draw hidden block previews.
 *
 * So the order that breaks is reachable by a plain lesson flow:
 *   1. open /projects/archery-game            -> ProjectWorkspacePage chunk + Blockly core evaluate
 *   2. step 2 "Light the Signal Lights" -> LabConcepts -> advance to the beat that carries
 *      `explainer.blocks` (archery-game.json tasks[1].theory.beats[2])
 *                                              -> Blockly.inject() -> `pu = true`
 *   3. click the BlockLab tab                  -> AppLabPanel chunk evaluates for the FIRST time
 *                                              -> registerContinuousToolbox() -> Css.register() -> THROW
 *
 * WHY IT LOOKED UNREPRODUCIBLE
 *   The module throw rejects Vite's __vitePreload, which dispatches `vite:preloadError`.
 *   main.tsx:21 listens for that and calls window.location.reload() (once per 60s, stamped in
 *   sessionStorage under "classlab:chunk-reload-at"). After the reload the workspace lands
 *   straight on BlockLab, so AppLabPanel evaluates BEFORE any inject and everything works —
 *   the crash silently repairs itself and looks like a flake. This script runs BOTH phases:
 *     PHASE 1 - untouched app: proves the reload + the stamp (the mask).
 *     PHASE 2 - stamp pre-seeded so the reload is suppressed: proves the raw throw and the
 *               "Something didn't load" ErrorBoundary screen teachers actually see.
 *
 * USAGE (from the repo root, so node resolves node_modules)
 *     pnpm build
 *     pnpm -F @class-lab/client preview --port 4310 --strictPort   # in another shell
 *     node scripts/repro-css-graph-driven.mjs                      # or --url http://localhost:4310
 *
 * Exit code 0 = reproduced, 1 = did NOT reproduce.
 */
import { launchChromium } from "./lib/browser.cjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = path.join(ROOT, "client/dist/assets");
const urlArg = process.argv.indexOf("--url");
const BASE = urlArg > -1 ? process.argv[urlArg + 1] : "http://localhost:4310";
const LESSON = `${BASE}/projects/archery-game?bypass=on`;

const ok = (m) => console.log(`  \x1b[32m✔\x1b[0m ${m}`);
const bad = (m) => console.log(`  \x1b[31m✘\x1b[0m ${m}`);
let failed = false;
const expect = (cond, m) => (cond ? ok(m) : (bad(m), (failed = true)));

/* ------------------------------------------------------------------ */
/* Part 1 — the build graph                                            */
/* ------------------------------------------------------------------ */
console.log("\n=== 1. BUILD GRAPH (client/dist/assets) ===\n");
if (!fs.existsSync(ASSETS)) {
  console.error(`No build at ${ASSETS}. Run: pnpm build`);
  process.exit(1);
}
const jsFiles = fs.readdirSync(ASSETS).filter((f) => f.endsWith(".js"));
const src = Object.fromEntries(jsFiles.map((f) => [f, fs.readFileSync(path.join(ASSETS, f), "utf8")]));
const only = (needle) => jsFiles.filter((f) => src[f].includes(needle));

const [pluginChunk] = only("ContinuousFlyout");
const [coreChunk] = only("CSS already injected");
const workspaceChunk = jsFiles.find((f) => /^ProjectWorkspacePage-/.test(f));

const staticImportsOf = (f) =>
  [...src[f].matchAll(/(?:^|[;}\n])import\s*(?:[^"';]*?from\s*)?["']\.\/([^"']+\.js)["']/g)].map((m) => m[1]);
const dynamicImportsOf = (f) =>
  [...src[f].matchAll(/import\s*\(\s*["']\.\/([^"']+\.js)["']\s*\)/g)].map((m) => m[1]);

console.log(`  plugin chunk    : ${pluginChunk}`);
console.log(`  blockly core    : ${coreChunk}`);
console.log(`  workspace chunk : ${workspaceChunk}\n`);

expect(only("ContinuousFlyout").length === 1, `@blockly/continuous-toolbox lives in exactly one chunk (${pluginChunk}) — no duplication`);
expect(pluginChunk !== coreChunk, "the plugin is NOT in the Blockly core chunk");
expect(staticImportsOf(pluginChunk).includes(coreChunk), `${pluginChunk} statically imports ${coreChunk}`);
expect(staticImportsOf(workspaceChunk).includes(coreChunk), `${workspaceChunk} statically imports ${coreChunk} (core evaluates as soon as a lesson opens)`);
expect(!staticImportsOf(workspaceChunk).includes(pluginChunk), `${workspaceChunk} does NOT statically import ${pluginChunk}`);
expect(dynamicImportsOf(workspaceChunk).includes(pluginChunk), `${workspaceChunk} reaches ${pluginChunk} only via dynamic import (React.lazy)`);
expect(jsFiles.filter((f) => staticImportsOf(f).includes(pluginChunk)).length === 0, `nothing statically imports ${pluginChunk} — nothing can pull it in early`);
// registerContinuousToolbox() sits at module scope of the plugin chunk, AFTER the component defs.
const io = src[pluginChunk].match(/\}(\w{2,3})\(\);const/);
expect(!!io, `the plugin chunk calls registerContinuousToolbox() ("${io?.[1]}()") at MODULE SCOPE — evaluation alone registers`);
expect(/\bpu\b[^]{0,20}throw Error\("CSS already injected"\)/.test(src[coreChunk]) || src[coreChunk].includes('if(pu)throw Error("CSS already injected")'),
  "Blockly core: Css.register throws once the `pu` (already-injected) latch is set");
expect(only("blockly-common-style").length === 1 && only("blockly-common-style")[0] === coreChunk,
  '<style id="blockly-common-style"> is created only by Blockly Css.inject — so its presence proves the latch is set');

console.log(`
  => Load order that breaks:
       ${workspaceChunk}
         -> ${coreChunk}            (evaluated, latch OFF)
         -> ConceptBeats Blockly.inject()          (latch ON, style tag appears)
         -> dynamic import ${pluginChunk}
              -> module scope registerContinuousToolbox() -> Css.register() -> THROW
`);

/* ------------------------------------------------------------------ */
/* Part 2 — realise that order in a browser                            */
/* ------------------------------------------------------------------ */
const { chromium } = await import("playwright");

const res = await fetch(BASE).catch(() => null);
if (!res || !res.ok) {
  console.error(`\nNo preview server at ${BASE}.\n  pnpm build\n  pnpm -F @class-lab/client preview --port 4310 --strictPort\n`);
  process.exit(1);
}

/** Drive a lesson to the beat that injects Blockly, then open BlockLab. */
async function run({ suppressReloadMask }) {
  const browser = await launchChromium();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));

  await page.addInitScript(([suppress]) => {
    window.__loadId = Math.random().toString(36).slice(2, 8);
    window.__preloadErrors = [];
    window.addEventListener("vite:preloadError", (e) => window.__preloadErrors.push(String(e.payload?.message ?? e.payload)), true);
    if (suppress) {
      // main.tsx:21 reloads on vite:preloadError at most once per 60s, stamped here.
      // Pre-seeding the stamp suppresses that reload so the real error surfaces.
      try { sessionStorage.setItem("classlab:chunk-reload-at", String(Date.now())); } catch { /* ignore */ }
    }
  }, [suppressReloadMask]);

  const latchOn = () => page.evaluate(() => !!document.getElementById("blockly-common-style"));

  await page.goto(LESSON, { waitUntil: "networkidle", timeout: 60_000 });
  await page.waitForTimeout(1500);
  const skip = page.getByText("Skip story", { exact: false }).first();
  if (await skip.count()) { await skip.click(); await page.waitForTimeout(1200); }

  // Step 2 is the first puzzle; its theory beats carry the block figure.
  await page.getByText("Light the Signal Lights", { exact: false }).first().click({ force: true });
  await page.waitForTimeout(2500);
  await page.getByText("LabConcepts", { exact: true }).first().click();
  await page.waitForTimeout(3000);
  for (let i = 0; i < 4 && !(await latchOn()); i++) {
    await page.locator("button", { hasText: /^Next/ }).last().click({ force: true });
    await page.waitForTimeout(2500);
  }

  const injectedBefore = await latchOn();
  const appLabFetchedBefore = await page.evaluate(() =>
    performance.getEntriesByType("resource").some((r) => /AppLabPanel/.test(r.name)));
  const loadIdBefore = await page.evaluate(() => window.__loadId);

  await page.getByText("BlockLab", { exact: true }).first().click({ force: true });
  await page.waitForTimeout(8000);

  const out = {
    injectedBefore,
    appLabFetchedBefore,
    reloaded: (await page.evaluate(() => window.__loadId)) !== loadIdBefore,
    reloadStamp: await page.evaluate(() => sessionStorage.getItem("classlab:chunk-reload-at")),
    preloadErrors: await page.evaluate(() => window.__preloadErrors),
    boundaryVisible: /Something didn't load/.test(await page.evaluate(() => document.body.innerText)),
    cssStack: consoleErrors.find((t) => t.includes("CSS already injected")) ?? null,
  };
  await browser.close();
  return out;
}

console.log("=== 2. PHASE 1 — untouched app (the crash masks itself) ===\n");
const p1 = await run({ suppressReloadMask: false });
expect(p1.injectedBefore, "ConceptBeats injected Blockly before BlockLab was opened (latch ON)");
expect(!p1.appLabFetchedBefore, "the AppLabPanel chunk had NOT been fetched yet — it evaluates after the latch");
expect(p1.reloaded, "clicking BlockLab reloaded the page (main.tsx vite:preloadError handler)");
expect(!!p1.reloadStamp, 'sessionStorage["classlab:chunk-reload-at"] was written — that handler is the only writer');

console.log("\n=== 3. PHASE 2 — auto-reload suppressed (the real crash) ===\n");
const p2 = await run({ suppressReloadMask: true });
expect(p2.injectedBefore, "ConceptBeats injected Blockly before BlockLab was opened (latch ON)");
expect(!p2.appLabFetchedBefore, "the AppLabPanel chunk had NOT been fetched yet");
expect(p2.preloadErrors.some((m) => m === "CSS already injected"),
  `the AppLabPanel dynamic import rejected with "CSS already injected" (x${p2.preloadErrors.length}, = lazyRetry's 3 attempts)`);
expect(!!p2.cssStack, "the throw reached the console with its stack");
expect(p2.boundaryVisible, 'the ErrorBoundary rendered "Something didn\'t load" — the exact production symptom');

if (p2.cssStack) console.log("\n  --- captured stack ---\n" + p2.cssStack.split("\n").slice(0, 4).map((l) => "  " + l).join("\n"));

console.log(failed ? "\n\x1b[31mNOT REPRODUCED\x1b[0m\n" : "\n\x1b[32mREPRODUCED\x1b[0m\n");
process.exit(failed ? 1 : 0);
