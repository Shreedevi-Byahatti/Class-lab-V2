#!/usr/bin/env node
/**
 * blockly-surface-fingerprint.mjs — proves the surfaces that inject a Blockly
 * workspace with NO toolbox are untouched once the AppLab chunk has evaluated.
 *
 * TeacherKeyBlocks, ReadOnlyBlocklyMirror and ConceptBeats' hidden block figures
 * all inject read-only workspaces without a toolbox, and none of them is
 * reachable offline (a teacher room needs Supabase). So instead of clicking to
 * them, this loads the REAL built AppLabPanel chunk first — putting the page in
 * exactly the state a teacher is in after opening BlockLab — and then injects
 * with each surface's own option shape, straight from its source.
 *
 * That is the order that matters: in the baseline build, importing that chunk
 * runs registerContinuousToolbox(), whose TOOLBOX_ITEM and FLYOUT_INFLATER
 * writes replace Blockly's app-wide defaults for the rest of the JS context.
 * Anything those defaults touch would show up as a DOM difference here.
 *
 * Output is a normalised fingerprint (ids stripped, they are allocation-order
 * counters) meant to be diffed between a baseline and a fixed build.
 *
 * USAGE (run from the repo root; serve a dist yourself and pass its origin)
 *   node scripts/blockly-surface-fingerprint.mjs --base http://127.0.0.1:PORT --dist path/to/dist --out fp.json
 */
import { launchChromium } from "./lib/browser.cjs";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const val = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const BASE = val("--base", null);
const DIST = val("--dist", null);
const OUT = val("--out", null);
if (!BASE || !DIST) throw new Error("--base and --dist are required");

const ASSETS = path.join(DIST, "assets");
function findAsset(marker, label) {
  const hits = readdirSync(ASSETS)
    .filter((f) => f.endsWith(".js"))
    .filter((f) => readFileSync(path.join(ASSETS, f), "utf8").includes(marker));
  if (hits.length !== 1) throw new Error(`${label}: marker ${JSON.stringify(marker)} matched ${hits.length} chunks (${hits.join(", ")})`);
  return `/assets/${hits[0]}`;
}
const blocklyUrl = findAsset("CSS already injected", "blockly-core");
const appLabUrl = findAsset('classList.add("categoryBubble")', "continuous-toolbox / AppLabPanel");
console.log(`· blockly chunk    : ${blocklyUrl}`);
console.log(`· AppLabPanel chunk: ${appLabUrl}`);

/** Runs in the page. */
async function run({ blocklyUrl, appLabUrl }) {
  const out = { appLabImported: false, appLabError: null, surfaces: {} };
  const getBlockly = async () => {
    const mod = await import(blocklyUrl);
    const ns = Object.values(mod).find(
      (v) => v && typeof v === "object" && typeof v.inject === "function" && typeof v.Css === "object",
    );
    if (!ns) throw new Error("no blockly/core namespace in the blockly chunk");
    return ns;
  };

  // Load the AppLab chunk FIRST — the state a teacher's tab is in after opening
  // BlockLab once. In the baseline build this is where the global registry
  // defaults get replaced.
  try {
    await import(appLabUrl);
    out.appLabImported = true;
  } catch (e) {
    out.appLabError = String(e?.message ?? e);
  }

  const Blockly = await getBlockly();
  const registry = Blockly.registry;
  // THE requirement-1 assertion. Class NAMES are minified to noise, so compare
  // by identity against the classes Blockly itself ships: if either of these two
  // registry defaults is no longer Blockly's own class, every toolbox and every
  // flyout in the app has been altered for the rest of this JS context.
  const catClass = registry.getClass(registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName);
  const inflaterClass = registry.getClass(registry.Type.FLYOUT_INFLATER, "block");
  out.globalDefaults = {
    toolboxItemCategoryIsBlocklyToolboxCategory: catClass === Blockly.ToolboxCategory,
    toolboxItemCategoryExtendsToolboxCategory: !!catClass && catClass !== Blockly.ToolboxCategory && catClass.prototype instanceof Blockly.ToolboxCategory,
    flyoutInflaterBlockIsBlocklyBlockFlyoutInflater: inflaterClass === Blockly.BlockFlyoutInflater,
    flyoutInflaterBlockExtendsBlockFlyoutInflater: !!inflaterClass && inflaterClass !== Blockly.BlockFlyoutInflater && inflaterClass.prototype instanceof Blockly.BlockFlyoutInflater,
  };

  const host = (h) => {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;left:-9999px;top:0;width:640px;height:" + h + "px;";
    document.body.appendChild(d);
    return d;
  };
  const fingerprint = (div) => {
    const inj = div.querySelector(".injectionDiv");
    if (!inj) return { injected: false };
    const px = (n) => Math.round(n * 100) / 100;
    const svg = inj.querySelector(".blocklySvg");
    const r = svg ? svg.getBoundingClientRect() : null;
    // Blockly mints its filter/pattern ids from Math.random() and its element
    // ids from an allocation counter, so both differ run to run in the SAME
    // build. Normalise them away; everything left is structural.
    const html = inj.outerHTML
      .replace(/(blockly[A-Za-z]*(?:Pattern|Filter|Clip|Gradient|Path)?)[0-9.]{6,}/g, "$1#")
      .replace(/blockly-[0-9a-z]+/g, "blockly-#")
      .replace(/\s+/g, " ");
    return {
      injected: true,
      svgBox: r ? `${px(r.width)}x${px(r.height)}` : null,
      hasToolbox: !!inj.querySelector(".blocklyToolbox"),
      hasFlyout: !!inj.querySelector(".blocklyFlyout"),
      categories: inj.querySelectorAll(".blocklyToolboxCategory").length,
      categoryBubbles: inj.querySelectorAll(".categoryBubble").length,
      elementCount: inj.querySelectorAll("*").length,
      classHistogram: (() => {
        const h = {};
        inj.querySelectorAll("*").forEach((e) => {
          const c = String(e.className?.baseVal ?? e.className ?? "");
          c.split(/\s+/).filter(Boolean).forEach((k) => { h[k] = (h[k] ?? 0) + 1; });
        });
        return h;
      })(),
      htmlLength: html.length,
      htmlHead: html.slice(0, 400),
    };
  };

  // Option shapes copied verbatim from each component's own Blockly.inject call.
  const CONFIGS = {
    // client/src/components/workspace/TeacherKeyBlocks.tsx
    TeacherKeyBlocks: {
      readOnly: true, renderer: "zelos",
      zoom: { controls: false, wheel: false, pinch: false, startScale: 0.62 },
      move: { scrollbars: false, drag: false, wheel: false },
      sounds: false,
    },
    // client/src/components/rooms/ReadOnlyBlocklyMirror.tsx
    ReadOnlyBlocklyMirror: {
      readOnly: true, renderer: "zelos", trashcan: false, scrollbars: true,
      zoom: { controls: false, wheel: false, startScale: 0.8 },
      move: { drag: true, wheel: true, scrollbars: true },
    },
    // client/src/components/concepts/ConceptBeats.tsx (hidden block figure)
    ConceptBeatsFigure: {
      renderer: "zelos", readOnly: true, sounds: false, trashcan: false,
      move: { scrollbars: false, drag: false, wheel: false },
    },
  };

  for (const [name, opts] of Object.entries(CONFIGS)) {
    const div = host(320);
    try {
      const ws = Blockly.inject(div, opts);
      // A couple of real blocks, so the fingerprint covers rendered geometry and
      // not just an empty canvas.
      Blockly.serialization.workspaces.load(
        { blocks: { languageVersion: 0, blocks: [
          { type: "controls_repeat_ext", x: 20, y: 20,
            inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 4 } } } } },
        ] } },
        ws,
      );
      Blockly.svgResize(ws);
      out.surfaces[name] = fingerprint(div);
    } catch (e) {
      out.surfaces[name] = { injected: false, error: String(e?.message ?? e) };
    }
  }
  return out;
}

const { chromium } = await import("playwright");
const browser = await launchChromium({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
await page.route("**/__blockly-surface-fingerprint__*", (route) =>
  route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>` }),
);
await page.goto(`${BASE}/__blockly-surface-fingerprint__`, { waitUntil: "domcontentloaded" });
const result = await page.evaluate(run, { blocklyUrl, appLabUrl });
await browser.close();

console.log(JSON.stringify(result, null, 2));
if (OUT) { writeFileSync(OUT, JSON.stringify(result, null, 2)); console.log(`wrote ${OUT}`); }
