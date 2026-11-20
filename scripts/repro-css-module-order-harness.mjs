#!/usr/bin/env node
/**
 * repro-css-module-order-harness.mjs
 *
 * Deterministic, UI-free reproduction of the production crash
 *
 *     Error: CSS already injected
 *       at Object.it [as register] (blockly_compressed-*.js)
 *       at Jt (AppLabPanel-*.js)
 *
 * WHY THIS EXISTS
 * ---------------
 * @blockly/continuous-toolbox calls Blockly.Css.register() at MODULE scope.
 * Blockly's Css.register() throws "CSS already injected" if it runs after any
 * Blockly.inject(). The plugin is reachable only through the lazily-loaded
 * AppLabPanel chunk, while several eagerly-reachable surfaces (ConceptBeats'
 * hidden block previews, TeacherKeyBlocks, ReadOnlyBlocklyMirror, ...) call
 * Blockly.inject() long before that chunk is ever fetched. So the crash is a
 * pure MODULE EVALUATION ORDER bug, not a chunk-loading failure -- even though
 * the app ErrorBoundary reports it as "Something didn't load".
 *
 * This harness forces the two orders directly against the REAL built chunks in
 * client/dist/assets. No lesson, no router, no clicking.
 *
 *   FAIL ORDER  : import blockly chunk -> Blockly.inject(div) -> import AppLabPanel chunk
 *                 => must throw "CSS already injected"      (the production bug)
 *   SAFE ORDER  : import AppLabPanel chunk -> Blockly.inject(div)
 *                 => must NOT throw                         (negative control)
 *
 * The negative control matters: without it, "it threw" could just mean the
 * chunk is broken for some unrelated reason.
 *
 * EXIT CODES
 *   0  both expectations held (bug reproduced, or -- after a real fix -- see below)
 *   1  expectations violated
 *
 * USE AS A CI GATE
 *   Once the ordering is actually fixed, run with --expect-fixed: the FAIL
 *   ORDER must then stop throwing, and the gate fails if the bug comes back.
 *
 * USAGE
 *   node scripts/repro-css-module-order-harness.mjs            # assert the bug reproduces
 *   node scripts/repro-css-module-order-harness.mjs --build    # rebuild client/dist first
 *   node scripts/repro-css-module-order-harness.mjs --headed   # watch it
 *   node scripts/repro-css-module-order-harness.mjs --expect-fixed   # CI regression gate
 *
 * Run from the repo root so node resolves node_modules.
 */

import { spawn } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(REPO, "client", "dist");
const ASSETS = path.join(DIST, "assets");

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const PORT = Number(val("--port", "4399"));
const HEADED = has("--headed");
const EXPECT_FIXED = has("--expect-fixed");
const HARNESS_PATH = "/__blockly-module-order-harness__";

const log = (...a) => console.log(...a);

function sh(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd: REPO, stdio: "inherit", ...opts });
    p.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
    p.on("error", reject);
  });
}

/**
 * Chunk names are not stable -- a one-line source change can move Blockly into
 * the entry chunk and rename everything. So find the two modules by the code
 * that actually matters: the chunk carrying Blockly's Css guard, and the chunk
 * carrying the continuous-toolbox plugin.
 */
function findAssetByContent(marker, label) {
  const files = readdirSync(ASSETS).filter((f) => f.endsWith(".js"));
  const hit = files.filter((f) => readFileSync(path.join(ASSETS, f), "utf8").includes(marker));
  if (hit.length === 0) throw new Error(`no built chunk contains ${label} marker ${JSON.stringify(marker)}`);
  if (hit.length > 1) {
    throw new Error(
      `${label} marker ${JSON.stringify(marker)} appears in ${hit.length} chunks (${hit.join(", ")}) -- ` +
        `that is a DIFFERENT bug (duplicated module instances); this harness assumes one.`,
    );
  }
  return `/assets/${hit[0]}`;
}

/** The chunks a built chunk STATICALLY imports, as /assets/… urls. */
function staticImportsOf(assetUrl) {
  const src = readFileSync(path.join(ASSETS, path.basename(assetUrl)), "utf8");
  const out = [];
  for (const m of src.matchAll(/(?:^|[;}])\s*import\s*(?:[^"']*?from\s*)?["']\.\/([^"']+\.js)["']/g)) {
    const u = `/assets/${m[1]}`;
    if (!out.includes(u)) out.push(u);
  }
  return out;
}

async function startPreview() {
  const proc = spawn(
    "pnpm",
    ["-F", "@class-lab/client", "preview", "--port", String(PORT), "--strictPort"],
    { cwd: REPO, stdio: ["ignore", "pipe", "pipe"] },
  );
  const base = `http://localhost:${PORT}`;
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("vite preview did not start in 60s")), 60_000);
    const onData = (b) => {
      const s = b.toString();
      if (s.includes("Local:") || s.includes(String(PORT))) {
        clearTimeout(t);
        resolve();
      }
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    proc.on("exit", (c) => {
      clearTimeout(t);
      reject(new Error(`vite preview exited early (${c}) -- is port ${PORT} already in use?`));
    });
  });
  // give the server a beat to actually accept connections
  await new Promise((r) => setTimeout(r, 400));
  return { proc, base };
}

/**
 * Runs inside the page. `order` is "inject-first" (the production order, must
 * throw) or "plugin-first" (the control, must not throw).
 */
async function runOrder({ blocklyUrl, pluginUrl, order }) {
  const out = { order, injected: false, pluginLoaded: false, threw: false, message: null, stack: null, where: null, pluginCssLive: false };

  /**
   * Did the plugin's stylesheet actually reach the document?
   *
   * Not crashing is only half a fix: `registerContinuousToolbox()` calls
   * `Css.register()` LAST, so a bare try/catch would leave the toolbox
   * REGISTERED but UNSTYLED (no round category bubbles, uncentred labels) and
   * still "pass". This asserts the rules are live in some stylesheet, wherever
   * they were put.
   */
  const pluginCssLive = () =>
    Array.from(document.styleSheets).some((sheet) => {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        return false; // cross-origin sheet
      }
      return Array.from(rules ?? []).some((r) => (r.selectorText ?? "").includes(".categoryBubble"));
    });

  const getBlockly = async () => {
    // `blocklyUrl` is a LIST of candidate chunks, not one file: which chunk ends
    // up holding blockly/core's namespace shim is a Rollup decision that moves
    // when the module graph changes (it used to sit in the same chunk as the
    // "CSS already injected" literal; splitting it out is legitimate). So try
    // each candidate and identify the namespace BY SHAPE, which survives any
    // rehash, re-minify or re-chunk.
    const tried = [];
    for (const url of blocklyUrl) {
      let mod;
      try {
        mod = await import(url);
      } catch (e) {
        tried.push(`${url}: import failed (${(e && e.message) || e})`);
        continue;
      }
      const ns = [mod, ...Object.values(mod)].find(
        (v) => v && typeof v === "object" && typeof v.inject === "function" && typeof v.Css === "object",
      );
      if (ns) return ns;
      tried.push(`${url}: no namespace-shaped export`);
    }
    throw new Error(`could not find the blockly/core namespace export. Tried:\n  ${tried.join("\n  ")}`);
  };

  const injectDetached = (Blockly) => {
    const div = document.createElement("div");
    div.style.cssText = "position:absolute;left:-9999px;top:0;width:400px;height:300px;";
    document.body.appendChild(div);
    // Same call shape ConceptBeats.tsx uses for its hidden block previews.
    const ws = Blockly.inject(div, { readOnly: true, scrollbars: false });
    return !!ws;
  };

  try {
    if (order === "inject-first") {
      const Blockly = await getBlockly();
      out.injected = injectDetached(Blockly);
      out.where = "importing the plugin chunk after inject";
      await import(pluginUrl);
      out.pluginLoaded = true;
      out.pluginCssLive = pluginCssLive();
    } else {
      out.where = "importing the plugin chunk first";
      await import(pluginUrl);
      out.pluginLoaded = true;
      const Blockly = await getBlockly();
      out.where = "injecting after the plugin registered";
      out.injected = injectDetached(Blockly);
      out.pluginCssLive = pluginCssLive();
    }
  } catch (err) {
    out.threw = true;
    out.message = String((err && err.message) || err);
    out.stack = String((err && err.stack) || "").split("\n").slice(0, 5).join("\n");
  }
  return out;
}

async function main() {
  if (has("--build") || !existsSync(ASSETS)) {
    log("· building client (production build -- the bug does not exist under vite dev)…");
    await sh("pnpm", ["build"]);
  }
  if (!existsSync(ASSETS)) throw new Error(`no built assets at ${ASSETS}; run with --build`);

  // ".categoryBubble" is from the plugin's OWN CSS string, i.e. the exact text
  // handed to Blockly.Css.register(). (The old marker "ContinuousFlyout" is
  // ambiguous: AppLabPanel.tsx carries that same literal as a plugin NAME in its
  // inject config, so it matches a chunk that holds no plugin code at all.)
  const pluginUrl = findAssetByContent(".categoryBubble", "continuous-toolbox");

  // Candidates for the chunk exporting blockly/core's namespace. "CSS already
  // injected" is the literal Css.register() throws, so its chunk is always
  // Blockly core -- but core can be split (the raw compressed bundle in one
  // chunk, the ESM shim that re-exports `inject`/`Css` in another), in which
  // case the namespace lives in a chunk the plugin statically imports. Offer
  // both and let getBlockly() pick by shape.
  const blocklyUrl = [
    findAssetByContent("CSS already injected", "blockly-core"),
    ...staticImportsOf(pluginUrl),
  ].filter((u, i, a) => a.indexOf(u) === i);

  log(`· blockly-core candidates : ${blocklyUrl.join(", ")}`);
  log(`· continuous-toolbox chunk: ${pluginUrl}`);
  if (blocklyUrl.includes(pluginUrl)) {
    log("  (same chunk -- the plugin can no longer evaluate after an inject; that IS the fix)");
  }

  const { proc, base } = await startPreview();
  log(`· vite preview     : ${base}`);

  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: !HEADED });
  const results = {};
  try {
    for (const order of ["inject-first", "plugin-first"]) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      // The app entry chunk mounts React into #root at module scope, so the
      // harness page provides one. Served from the preview origin so the
      // relative chunk imports resolve exactly as they do in production.
      await page.route(`**${HARNESS_PATH}*`, (route) =>
        route.fulfill({
          status: 200,
          contentType: "text/html; charset=utf-8",
          body: `<!doctype html><html><head><meta charset="utf-8"><title>blockly module-order harness</title></head><body><div id="root"></div></body></html>`,
        }),
      );
      await page.goto(`${base}${HARNESS_PATH}`, { waitUntil: "domcontentloaded" });
      results[order] = await page.evaluate(runOrder, { blocklyUrl, pluginUrl, order });
      await ctx.close();
    }
  } finally {
    await browser.close();
    proc.kill("SIGTERM");
  }

  const fail = results["inject-first"];
  const safe = results["plugin-first"];

  log("\n--- results -------------------------------------------------------");
  log("FAIL ORDER  (inject -> import the continuous-toolbox chunk):");
  log(`    injected before import : ${fail.injected}`);
  log(`    threw                  : ${fail.threw}`);
  log(`    message                : ${fail.message ?? "(none)"}`);
  log(`    plugin CSS live in DOM : ${fail.pluginCssLive}`);
  if (fail.stack) log(fail.stack.split("\n").map((l) => `    | ${l.trim()}`).join("\n"));
  log("SAFE ORDER  (import the continuous-toolbox chunk -> inject):  [negative control]");
  log(`    plugin chunk loaded    : ${safe.pluginLoaded}`);
  log(`    injected after         : ${safe.injected}`);
  log(`    threw                  : ${safe.threw}`);
  log(`    message                : ${safe.message ?? "(none)"}`);
  log(`    plugin CSS live in DOM : ${safe.pluginCssLive}`);
  log("-------------------------------------------------------------------\n");

  const problems = [];
  if (!fail.injected) problems.push("FAIL ORDER: Blockly.inject() itself did not run -- the harness proved nothing");
  if (!safe.pluginLoaded) problems.push("SAFE ORDER: the plugin chunk failed to load at all");
  if (safe.threw) problems.push(`SAFE ORDER (control) threw, so a throw is not evidence of the order bug: ${safe.message}`);

  const reproduced = fail.threw && /CSS already injected/i.test(fail.message ?? "");
  if (fail.threw && !reproduced) {
    problems.push(`FAIL ORDER threw something else: ${fail.message}`);
  }

  if (EXPECT_FIXED) {
    if (reproduced) problems.push("REGRESSION: the module-order bug is back -- loading the continuous-toolbox chunk after an inject still throws 'CSS already injected'");
    // Not throwing is only half of it. A bare try/catch would also "not throw"
    // while silently dropping the plugin's stylesheet, leaving the toolbox
    // registered but unstyled. Both orders must end with the rules live.
    if (!fail.pluginCssLive) {
      problems.push("FAIL ORDER: no crash, but the continuous-toolbox stylesheet never reached the document -- the toolbox would render unstyled");
    }
    if (!safe.pluginCssLive) {
      problems.push("SAFE ORDER: the continuous-toolbox stylesheet never reached the document");
    }
    if (problems.length) {
      console.error("GATE FAILED:\n  - " + problems.join("\n  - "));
      process.exit(1);
    }
    log("GATE PASSED: the continuous-toolbox chunk loads cleanly after a Blockly.inject().");
    process.exit(0);
  }

  if (problems.length) {
    console.error("HARNESS INCONCLUSIVE:\n  - " + problems.join("\n  - "));
    process.exit(1);
  }
  if (!reproduced) {
    console.error("NOT REPRODUCED: the fail order did not throw 'CSS already injected'.");
    process.exit(1);
  }
  log("REPRODUCED: 'CSS already injected' thrown purely by module evaluation order, no lesson UI involved.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
