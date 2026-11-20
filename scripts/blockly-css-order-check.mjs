#!/usr/bin/env node
/**
 * blockly-css-order-check — the gate that keeps "CSS already injected" dead.
 *
 * WHY THIS EXISTS. Blockly latches its stylesheet on the first
 * `Blockly.inject()`; any `Blockly.Css.register()` after that THROWS. The
 * @blockly/continuous-toolbox plugin hides one such register inside
 * `registerContinuousToolbox()`, and that function was being called at the
 * module scope of a React.lazy component — so on a lesson whose concept beats
 * drew a real Blockly figure, the figure injected first and opening BlockLab
 * threw. Every block lesson on production went to the ErrorBoundary.
 * `typecheck`, `build` and the unit tests were all green throughout: this is a
 * MODULE-ORDER fault, invisible to every gate the repo had.
 *
 * WHAT IT ENFORCES (four rules, all purely static, <1s):
 *
 *   1. Every module that calls `Blockly.inject(` imports
 *      `@/lib/blockly/continuousToolboxCss` and CALLS `ensureContinuousToolboxCss()`
 *      at module scope. ES modules evaluate imports before their own body, so
 *      that single rule makes "register before inject" a property of the
 *      language instead of a property of how Rollup happened to chunk today.
 *      A SEVENTH injector cannot silently reopen the bug.
 *
 *   2. No bare `import "@blockly/continuous-toolbox";` anywhere. It looks like
 *      an ordering fix and is a no-op — importing the package registers
 *      nothing, and Rollup elides the import entirely (proven: the built bytes
 *      did not change). Six of these shipped as a "fix" that fixed nothing.
 *
 *   3. Only continuousToolboxComponents.ts may import the plugin at all, and
 *      nobody may call the plugin's `registerContinuousToolbox()` — that is the
 *      function whose UNSCOPED `Blockly.Css.register` + default-class overrides
 *      both crash lessons and restyle every other Blockly toolbox in the app.
 *
 *   4. Our scoped copy of the plugin's stylesheet still matches the plugin's
 *      own, rule for rule. A version bump that changes the plugin CSS makes
 *      this fail instead of silently shipping a stale AppLab palette.
 *
 * Usage:  node scripts/blockly-css-order-check.mjs
 *         node scripts/blockly-css-order-check.mjs --self-test   (proves it fails)
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "client/src");
const CSS_MODULE = join(SRC, "lib/blockly/continuousToolboxCss.ts");
const COMPONENTS_MODULE = "client/src/lib/blockly/continuousToolboxComponents.ts";
/** pnpm keeps the plugin under client/node_modules (it is a client dependency). */
const PLUGIN_SRC = ["client/node_modules/@blockly/continuous-toolbox/src/index.ts",
  "node_modules/@blockly/continuous-toolbox/src/index.ts"]
  .map((p) => join(ROOT, p)).find((p) => existsSync(p));

const CSS_IMPORT_RE = /from\s+["']@\/lib\/blockly\/continuousToolboxCss["']/;
/** The call must sit at column 0 — i.e. module scope, not inside a function. */
const CSS_CALL_RE = /^ensureContinuousToolboxCss\(\);?\s*$/m;
const BARE_PLUGIN_IMPORT_RE = /^\s*import\s+["']@blockly\/continuous-toolbox["']\s*;?\s*$/m;
const ANY_PLUGIN_IMPORT_RE = /["']@blockly\/continuous-toolbox["']/;
const PLUGIN_REGISTER_CALL_RE = /(?<![A-Za-z0-9_])registerContinuousToolbox\s*\(/;

const failures = [];
const fail = (file, msg) => failures.push(`${file}\n      ${msg}`);

/* ── collect sources ─────────────────────────────────────────────────────── */
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(p) && !/\.d\.ts$/.test(p)) out.push(p);
  }
  return out;
}
/**
 * Strip COMMENTS (string literals are kept — import specifiers live in them),
 * so a rule never fires on prose. These files explain the bug at length, and a
 * gate that matches the explanation instead of the code is a gate that lies.
 */
function code(src) {
  let out = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; out += "\n"; continue; }
    if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); i = e < 0 ? src.length : e + 1; out += " "; continue; }
    if (c === '"' || c === "'" || c === "`") {
      const q = c; out += q;
      for (i++; i < src.length && src[i] !== q; i++) { if (src[i] === "\\") { out += src[i] + (src[i + 1] ?? ""); i++; } else out += src[i]; }
      out += q; continue;
    }
    out += c;
  }
  return out;
}
const files = walk(SRC).map((p) => {
  const src = readFileSync(p, "utf8");
  return { path: p, rel: relative(ROOT, p), src, code: code(src) };
});

/* ── rules 1-3 ───────────────────────────────────────────────────────────── */
const injectors = [];
for (const f of files) {
  if (BARE_PLUGIN_IMPORT_RE.test(f.code)) {
    fail(f.rel, 'bare `import "@blockly/continuous-toolbox";` is a PROVEN NO-OP (Rollup elides it). ' +
      'Import "@/lib/blockly/continuousToolboxCss" and call ensureContinuousToolboxCss() instead.');
  }
  if (ANY_PLUGIN_IMPORT_RE.test(f.code) && f.rel !== COMPONENTS_MODULE) {
    fail(f.rel, `only ${COMPONENTS_MODULE} may import @blockly/continuous-toolbox.`);
  }
  if (PLUGIN_REGISTER_CALL_RE.test(f.code) && f.rel !== COMPONENTS_MODULE) {
    fail(f.rel, "do not call the plugin's registerContinuousToolbox(): its Blockly.Css.register is " +
      "unscoped (restyles every toolbox in the app) and crashes if any inject() already ran. " +
      "Use registerContinuousToolboxComponents() + ensureContinuousToolboxCss().");
  }
  // The CSS module names Blockly.inject() in its diagnostic string; it never
  // calls it. Exempt it by path so the reported count stays honest.
  if (f.rel === relative(ROOT, CSS_MODULE)) continue;
  if (!/Blockly\.inject\(/.test(f.code)) continue;
  injectors.push(f.rel);
  if (!CSS_IMPORT_RE.test(f.code)) {
    fail(f.rel, 'calls Blockly.inject() but does not import "@/lib/blockly/continuousToolboxCss". ' +
      "Blockly latches its stylesheet on the first inject; a plugin stylesheet registered after that " +
      'throws "CSS already injected" and the lesson dies on the ErrorBoundary.');
  } else if (!CSS_CALL_RE.test(f.code)) {
    fail(f.rel, "imports continuousToolboxCss but never calls ensureContinuousToolboxCss() at module " +
      "scope (column 0, above the component). An unused import can be tree-shaken away; a call cannot.");
  }
}

/* ── rule 4: our scoped CSS still matches the plugin's ───────────────────── */
function rules(css) {
  // -> Map<selector-without-scope, normalized declaration body>
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    const body = m[2].split(";").map((d) => d.trim().replace(/\s+/g, " ")).filter(Boolean).sort().join("; ");
    out.push([sel, body]);
  }
  return out;
}

if (!PLUGIN_SRC) {
  fail("@blockly/continuous-toolbox", "plugin source not found — cannot verify our scoped stylesheet is current. " +
    "Run pnpm install.");
} else {
  const pluginSrc = readFileSync(PLUGIN_SRC, "utf8");
  const pluginCss = pluginSrc.match(/Blockly\.Css\.register\(\s*`([\s\S]*?)`\s*\)/)?.[1];
  const ourSrc = readFileSync(CSS_MODULE, "utf8");
  const scope = ourSrc.match(/CONTINUOUS_TOOLBOX_SCOPE\s*=\s*["']([^"']+)["']/)?.[1];
  const ourCss = ourSrc.match(/const SCOPED_CSS\s*=\s*`([\s\S]*?)`;/)?.[1];
  if (!pluginCss) fail(relative(ROOT, PLUGIN_SRC), "could not find the plugin's Blockly.Css.register(`...`) payload.");
  else if (!ourCss || !scope) fail(relative(ROOT, CSS_MODULE), "could not find SCOPED_CSS / CONTINUOUS_TOOLBOX_SCOPE.");
  else {
    const want = rules(pluginCss);
    const got = rules(ourCss.replaceAll("${CONTINUOUS_TOOLBOX_SCOPE}", scope));
    const prefix = `.${scope} `;
    if (want.length !== got.length) {
      fail(relative(ROOT, CSS_MODULE),
        `the plugin's stylesheet has ${want.length} rules, our scoped copy has ${got.length}. ` +
        "@blockly/continuous-toolbox changed its CSS — re-scope it here.");
    } else {
      for (let i = 0; i < want.length; i++) {
        const [wSel, wBody] = want[i];
        const [gSel, gBody] = got[i];
        if (gSel !== prefix + wSel) {
          fail(relative(ROOT, CSS_MODULE), `rule ${i + 1}: expected selector "${prefix}${wSel}", found "${gSel}". ` +
            "Every selector must carry the scope class, or the plugin's styling leaks onto every other toolbox.");
        }
        if (gBody !== wBody) {
          fail(relative(ROOT, CSS_MODULE), `rule ${i + 1} (${wSel}): declarations drifted from the plugin.\n` +
            `      plugin: ${wBody}\n      ours:   ${gBody}`);
        }
      }
    }
  }
}

/* ── report ──────────────────────────────────────────────────────────────── */
if (process.argv.includes("--self-test")) {
  console.log("Blockly.inject() call sites found:");
  for (const i of injectors) console.log("  " + i);
}
if (failures.length) {
  console.error(`\n✖ blockly-css-order-check: ${failures.length} problem(s)\n`);
  for (const f of failures) console.error("  - " + f + "\n");
  console.error("Background: client/src/lib/blockly/continuousToolboxCss.ts\n");
  process.exit(1);
}
console.log(`✓ blockly-css-order-check: ${injectors.length} Blockly.inject() call site(s), ` +
  "all register the continuous-toolbox stylesheet before injecting; " +
  "no bare plugin imports; scoped stylesheet matches @blockly/continuous-toolbox.");
