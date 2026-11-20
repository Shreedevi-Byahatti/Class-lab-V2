#!/usr/bin/env node
/**
 * Guards the one invariant behind the "CSS already injected" production crash:
 *
 *   registerContinuousToolbox() ends in Blockly.Css.register(), and Blockly's
 *   Css latch is a ONE-SHOT — it throws forever once any workspace has been
 *   injected. So the registration must run before the FIRST Blockly.inject() in
 *   the whole app, in every order a child can click.
 *
 * client/src/lib/blockly/inject.ts owns both: it registers at module scope and
 * exports injectBlockly(). A module cannot call injectBlockly() without having
 * statically imported it, and ES modules evaluate static imports before their
 * own body — so the order is guaranteed by construction, in dev and in any
 * chunking Rollup picks. This check fails the build if anything steps outside it.
 *
 * Run: node scripts/blockly-inject-check.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "client", "src");
const OWNER = path.join(SRC, "lib", "blockly", "inject.ts");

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

    if (file !== OWNER && /\bBlockly\.inject\s*\(/.test(code)) {
      problems.push(`${at}  calls Blockly.inject() directly — use injectBlockly() from "@/lib/blockly/inject"`);
    }
    if (file !== OWNER && /\bregisterContinuousToolbox\s*\(/.test(code)) {
      problems.push(`${at}  calls registerContinuousToolbox() outside inject.ts — there must be exactly one call site`);
    }
    if (/^\s*import\s+["']@blockly\/continuous-toolbox["']/.test(code)) {
      problems.push(`${at}  bare side-effect import of @blockly/continuous-toolbox registers NOTHING (the package has no module-scope effect and declares no "sideEffects", so it is tree-shaken away) — import injectBlockly from "@/lib/blockly/inject" instead`);
    }
  });
}

const owner = readFileSync(OWNER, "utf8");
const ownerRel = path.relative(ROOT, OWNER);
if (!/^ensureContinuousToolbox\(\);\s*$/m.test(owner)) {
  problems.push(`${ownerRel}  must call ensureContinuousToolbox() at MODULE SCOPE, so registration precedes any importer's body`);
}
// The order guarantee above only covers paths that go through this module. The
// guard is what makes a LATE registration safe too, and it is the half that is
// easy to delete by accident while "simplifying".
if (!/isCssLatchError/.test(owner) || !/appendLateStylesheet/.test(owner)) {
  problems.push(`${ownerRel}  lost its late-registration guard — a registration that runs after a Blockly.inject() must neither throw nor silently drop the plugin's stylesheet`);
}

if (problems.length) {
  console.error("blockly-inject-check FAILED:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}
console.log(`blockly-inject-check OK — ${files.length} files scanned; every Blockly injection goes through lib/blockly/inject.ts`);
