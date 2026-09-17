#!/usr/bin/env node
/**
 * blockly-inject-order-check — the invariant that keeps "CSS already injected"
 * from coming back.
 *
 * Blockly latches its stylesheet on the first `inject()`; `Css.register` throws
 * for ever after (`if (latched) throw Error("CSS already injected")`). The
 * continuous-toolbox stylesheet therefore MUST be registered before any inject
 * anywhere in the SPA. `lib/blockly/inject.ts` owns both: it registers the
 * scoped CSS at module scope and is the only place that calls Blockly.inject().
 * A module cannot inject without importing it, and ES modules evaluate imports
 * before their own body — so the ordering holds by construction, in dev, in
 * prod, under any Rollup chunking.
 *
 * That invariant is invisible to typecheck and build, so a new Blockly surface
 * added later could silently reopen a production outage. These rules enforce it.
 *
 *   node scripts/blockly-inject-order-check.mjs            # check
 *   node scripts/blockly-inject-order-check.mjs --self-test
 */
import { readFileSync, readdirSync, statSync, writeFileSync, unlinkSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "client", "src");
const INJECT_MODULE = "client/src/lib/blockly/inject.ts";
const PLUGIN_MODULE = "client/src/lib/blockly/continuousToolbox.ts";
const BARE_PLUGIN_RE = /^\s*import\s+["']@blockly\/continuous-toolbox["']\s*;?\s*$/m;

/** Comments explain this invariant at length and necessarily name the very
 *  calls the rules forbid, so every rule reads CODE only. */
const stripComments = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^[ \t]*\/\/.*$/gm, "");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(p)) out.push(p);
  }
  return out;
}

function check(files) {
  const errors = [];
  for (const file of files) {
    const rel = relative(ROOT, file);
    const src = stripComments(readFileSync(file, "utf8"));

    if (BARE_PLUGIN_RE.test(src)) {
      errors.push(`${rel}: bare \`import "@blockly/continuous-toolbox"\` registers NOTHING — the package's module scope is pure and the bundler drops the import outright.`);
    }
    if (rel !== PLUGIN_MODULE && /\bregisterContinuousToolbox\s*\(/.test(src)) {
      errors.push(`${rel}: do not call registerContinuousToolbox() — it overwrites Blockly's app-wide toolbox defaults and re-skins every other surface. ${PLUGIN_MODULE} registers the components under our own names instead.`);
    }
    if (rel !== relative(ROOT, join(ROOT, INJECT_MODULE)) && /Blockly\.inject\s*\(/.test(src)) {
      errors.push(`${rel}: call injectBlockly() from ${INJECT_MODULE} instead of Blockly.inject(). That module registers the continuous-toolbox CSS at module scope, and Blockly's stylesheet latch is one-shot — injecting around it reopens "CSS already injected".`);
    }
  }
  return errors;
}

if (process.argv.includes("--self-test")) {
  const cases = [
    ["direct Blockly.inject()", `import * as Blockly from "blockly/core";\nconst ws = Blockly.inject(el, {});\n`],
    ["bare plugin import", `import "@blockly/continuous-toolbox";\n`],
    ["global plugin registration", `import { registerContinuousToolbox } from "@blockly/continuous-toolbox";\nregisterContinuousToolbox();\n`],
  ];
  let missed = 0;
  for (const [name, body] of cases) {
    const tmp = join(SRC, "__gate_self_test__.tsx");
    writeFileSync(tmp, body);
    const caught = check([tmp]).length > 0;
    unlinkSync(tmp);
    if (!caught) missed++;
    console.log(`  ${caught ? "✓ caught" : "✗ MISSED"}  ${name}`);
  }
  console.log(missed ? `\n✗ self-test: ${missed} rule(s) do not fire` : "\n✓ self-test: every rule fires");
  process.exit(missed ? 1 : 0);
}

const errors = check(walk(SRC));
if (errors.length) {
  console.error("\n✗ Blockly inject-order invariant violated:\n");
  for (const e of errors) console.error("  • " + e);
  console.error(`\n  See ${INJECT_MODULE}.\n`);
  process.exit(1);
}
console.log("✓ blockly inject order: injectBlockly() is the only injection path; no global plugin registration");
