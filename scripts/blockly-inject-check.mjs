#!/usr/bin/env node
/**
 * Guards the two invariants behind the "CSS already injected" production crash
 * and behind the app-wide toolbox re-skin that a naive fix for it caused.
 *
 * INVARIANT 1 — ORDER.  Blockly's Css latch is a ONE-SHOT: `Blockly.Css.register`
 *   throws "CSS already injected" forever once any workspace has been injected.
 *   The continuous-toolbox stylesheet must therefore be registered before the
 *   FIRST Blockly.inject() in the whole app, in every order a child can click.
 *   client/src/lib/blockly/inject.ts owns both halves — it registers at module
 *   scope and exports injectBlockly(). A module cannot call injectBlockly()
 *   without statically importing it, and ES modules evaluate static imports
 *   before their own body, so the order holds by construction in dev, in prod
 *   and under any chunking Rollup picks. A SEVENTH injector that reached for
 *   Blockly.inject() directly would reopen the crash; this check fails first.
 *
 * INVARIANT 2 — SCOPE.  registerContinuousToolbox() overwrites two Blockly
 *   registry DEFAULTS (TOOLBOX_ITEM/"category" and FLYOUT_INFLATER/"block"), so
 *   calling it anywhere re-skins every toolbox in the SPA — WebBlockLab's
 *   planner palette included — from the moment that module evaluates, for the
 *   rest of the JS context. Nothing may call it. lib/blockly/continuousToolbox.ts
 *   registers the components under ClassLab-prefixed names instead, and
 *   AppLabPanel opts in per workspace.
 *
 * Run: node scripts/blockly-inject-check.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "client", "src");
const INJECT_OWNER = path.join(SRC, "lib", "blockly", "inject.ts");
const PLUGIN_OWNER = path.join(SRC, "lib", "blockly", "continuousToolbox.ts");

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(p)) files.push(p);
  }
})(SRC);

const problems = [];
for (const file of files) {
  const rel = path.relative(ROOT, file);
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    const at = `${rel}:${i + 1}`;
    const code = line.replace(/\/\/.*$/, "");
    if (/^\s*\*/.test(line)) return; // block-comment body

    if (file !== INJECT_OWNER && /\bBlockly\.inject\s*\(/.test(code)) {
      problems.push(`${at}  calls Blockly.inject() directly — use injectBlockly() from "@/lib/blockly/inject", or the continuous-toolbox CSS may register after it and throw "CSS already injected"`);
    }
    if (/\bregisterContinuousToolbox\s*\(/.test(code)) {
      problems.push(`${at}  calls registerContinuousToolbox() — it OVERWRITES Blockly's TOOLBOX_ITEM/"category" and FLYOUT_INFLATER/"block" defaults, re-skinning every toolbox in the app. Use CONTINUOUS_TOOLBOX_PLUGINS from "@/lib/blockly/continuousToolbox" instead.`);
    }
    if (/^\s*import\s+["']@blockly\/continuous-toolbox["']/.test(code)) {
      problems.push(`${at}  bare side-effect import of @blockly/continuous-toolbox registers NOTHING (the package body only declares classes, so Rollup elides the import) — import injectBlockly from "@/lib/blockly/inject" instead`);
    }
    if (
      file !== PLUGIN_OWNER &&
      /from\s+["']@blockly\/continuous-toolbox["']/.test(code)
    ) {
      problems.push(`${at}  imports @blockly/continuous-toolbox directly — lib/blockly/continuousToolbox.ts is the only module allowed to, so the per-workspace scoping stays in one place`);
    }
  });
}

const injectOwner = readFileSync(INJECT_OWNER, "utf8");
if (!/^Blockly\.Css\.register\(CONTINUOUS_TOOLBOX_CSS\);\s*$/m.test(injectOwner)) {
  problems.push(`${path.relative(ROOT, INJECT_OWNER)}  must call Blockly.Css.register(CONTINUOUS_TOOLBOX_CSS) at MODULE SCOPE`);
}

// Scoped CSS is only half of "the DOM and the CSS travel together" — the other
// half is the class that turns it on, which has to be on the element AppLabPanel
// injects into. Without it the continuous DOM renders with none of its styling.
const applab = readFileSync(path.join(SRC, "components", "workspace", "AppLabPanel.tsx"), "utf8");
if (!/CONTINUOUS_TOOLBOX_SCOPE/.test(applab) || !/CONTINUOUS_TOOLBOX_PLUGINS/.test(applab)) {
  problems.push("client/src/components/workspace/AppLabPanel.tsx  must use BOTH CONTINUOUS_TOOLBOX_PLUGINS (inject config) and CONTINUOUS_TOOLBOX_SCOPE (container class) — the continuous DOM and its CSS have to travel together");
}

const cssOwner = readFileSync(path.join(SRC, "lib", "blockly", "continuousToolboxCss.ts"), "utf8");
const bare = cssOwner
  .split("\n")
  .map((l, i) => [l, i + 1])
  .filter(([l]) => /^\s*\.(blockly|category)[A-Za-z]*\s*\{/.test(l));
for (const [, n] of bare) {
  problems.push(`client/src/lib/blockly/continuousToolboxCss.ts:${n}  unscoped selector — every rule must be prefixed with \${CONTINUOUS_TOOLBOX_SCOPE}, or it styles every Blockly toolbox in the app`);
}

if (problems.length) {
  console.error("blockly-inject-check FAILED:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}
console.log(
  `blockly-inject-check OK — ${files.length} files scanned; every Blockly injection goes through lib/blockly/inject.ts, ` +
    `and the continuous toolbox is opted into per workspace (no global Blockly default is replaced).`,
);
