#!/usr/bin/env node
/**
 * check-api-esm-imports.mjs — LAYER 1 of the release-verification protocol.
 *
 * Fails if the ESM `api` package has a RELATIVE import that omits its explicit
 * .js / .json extension.
 *
 * WHY THIS EXISTS (incident 2026-08-08): `api` is ESM (`"type":"module"`).
 * Node's ESM loader REQUIRES an explicit extension on every relative specifier.
 * But `tsc` (the api uses `moduleResolution: "Bundler"`) and the api unit tests
 * (run under `tsx`) BOTH tolerate a missing extension — so `import x from
 * "./supabase"` passes typecheck, tests, and build, then the deployed
 * serverless function throws `ERR_MODULE_NOT_FOUND` at load and EVERY /api/*
 * request returns 500. `platformFlags.ts` did exactly this and locked every
 * teacher out of production.
 *
 * This check is the cheap, deterministic first line — it catches this entire
 * bug class in <1s, in CI, before a preview is even built. The Node-ESM
 * boot-test (layer 2) and the black-box `verify-release.mjs` eval (layer 3)
 * are the backstops for everything static analysis can't see.
 *
 * Deterministic + zero deps → runs anywhere Node runs.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API = path.join(ROOT, "api");

/** All non-test .ts/.tsx under api/, skipping node_modules + migrations. */
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "migrations" || name === "dist") continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

// Relative specifier in an import/export-from/side-effect-import.
const RE = /(?:from|import)\s*["'](\.\.?\/[^"']*)["']/g;

const offenders = [];
for (const file of walk(API)) {
  readFileSync(file, "utf8").split("\n").forEach((raw, i) => {
    const line = raw.replace(/\/\/.*$/, ""); // drop line comments
    let m;
    while ((m = RE.exec(line))) {
      const spec = m[1];
      if (!/\.(js|json)$/.test(spec)) {
        offenders.push({ file: path.relative(ROOT, file), line: i + 1, spec });
      }
    }
  });
}

if (offenders.length) {
  console.error(`\n✗ ${offenders.length} relative import(s) in the ESM api are MISSING a .js/.json extension:\n`);
  for (const o of offenders) {
    console.error(`  ${o.file}:${o.line}  →  "${o.spec}"   fix: "${o.spec}.js"`);
  }
  console.error(
    `\nNode ESM requires explicit extensions; each of these crashes the serverless\n` +
    `function at load (FUNCTION_INVOCATION_FAILED → every /api/* returns 500).\n`,
  );
  process.exit(1);
}
console.log("✓ api ESM imports: every relative specifier has an explicit .js/.json extension");
