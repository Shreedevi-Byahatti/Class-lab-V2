#!/usr/bin/env node
/**
 * agent-playtest-all — bring up everything `playtest:agent` needs, run it, tear
 * it down again.
 *
 * WHY THIS EXISTS. The first three attempts at playing these lessons all failed
 * for environment reasons and none of them for lesson reasons: the client env
 * was in client/.env.local when vite's envDir is the REPO ROOT, so the app
 * booted blank; and the API was down, so no code step could run at all. A
 * playtest that is hard to start correctly is a playtest nobody runs, and the
 * whole point of it is that it finds what the static gates cannot.
 *
 * THE SAFETY PROPERTY, and it is the reason this is a script rather than a
 * paragraph in a README. CLAUDE.md section 4: `.env`, `api/.env` and
 * `client/.env` all still point at PRODUCTION Supabase. An API started by
 * accident with those would let a playtest write to real classroom data. So:
 *
 *   - staging credentials are read ONLY from `.env.staging` (STAGING_* keys);
 *   - the resolved URL is compared against every Supabase URL found in the
 *     production env files, and the run ABORTS if they match;
 *   - no AI provider key is passed to the API at all, so nothing can spend.
 *
 * Usage:  node scripts/agent-playtest-all.mjs [--only <lessonId>]
 */
import { spawn } from "node:child_process";
import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.PORT || "5191";
const API_PORT = process.env.SERVER_PORT || "3001";
const children = [];
const log = (m) => console.log(`[setup] ${m}`);

function parseEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}
async function readEnvFile(p) {
  try { return parseEnv(await readFile(p, "utf8")); } catch { return null; }
}
async function exists(p) { try { await access(p); return true; } catch { return false; } }

/* ── 1. staging credentials, and ONLY staging ─────────────────────────────── */
// A worktree's root is not the main checkout, so look in both.
const gitCommonDir = await new Promise((res) => {
  const p = spawn("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: ROOT });
  let s = ""; p.stdout.on("data", (d) => (s += d)); p.on("close", () => res(s.trim()));
});
const mainCheckout = gitCommonDir ? dirname(gitCommonDir) : ROOT;
// Deduped: in the main checkout both resolve to the same file, and listing it
// twice in the failure message reads like a bug in the script.
const candidates = [...new Set([join(ROOT, ".env.staging"), join(mainCheckout, ".env.staging")])];
let staging = null, stagingPath = null;
for (const c of candidates) {
  const e = await readEnvFile(c);
  if (e?.STAGING_SUPABASE_URL) { staging = e; stagingPath = c; break; }
}
if (!staging) {
  console.error(
    `\nNo .env.staging with STAGING_SUPABASE_URL found. Looked in:\n  ${candidates.join("\n  ")}\n\n` +
    `This script will NOT fall back to api/.env, which points at production.\n`,
  );
  process.exit(2);
}
log(`staging credentials from ${stagingPath}`);

/* ── 2. refuse to run against production ──────────────────────────────────── */
const prodUrls = new Set();
for (const p of [join(ROOT, "api/.env"), join(ROOT, ".env"), join(mainCheckout, "api/.env"), join(mainCheckout, ".env")]) {
  const e = await readEnvFile(p);
  for (const k of ["SUPABASE_URL", "VITE_SUPABASE_URL"]) if (e?.[k]) prodUrls.add(e[k]);
}
if (prodUrls.has(staging.STAGING_SUPABASE_URL)) {
  console.error(
    `\nABORT: the staging Supabase URL is identical to one configured in a production env file.\n` +
    `Refusing to start an API that would write to real classroom data.\n`,
  );
  process.exit(2);
}
log(`target is NOT any production URL (${prodUrls.size} prod url(s) checked)`);

/* ── 3. the client env, where vite actually looks ─────────────────────────── */
// vite.config sets envDir to the REPO ROOT, so client/.env.local is ignored.
// Dummy values are correct here: the client only needs createClient() not to
// throw, and the API is what talks to staging.
const rootEnvLocal = join(ROOT, ".env.local");
if (!(await exists(rootEnvLocal))) {
  await writeFile(rootEnvLocal, "VITE_SUPABASE_URL=https://dummy.invalid\nVITE_SUPABASE_ANON_KEY=dummy-anon-key-not-real\n");
  log(`wrote ${rootEnvLocal} with DUMMY values (gitignored; vite's envDir is the repo root, not client/)`);
} else {
  log(".env.local already present at the repo root");
}

/* ── 4. bring up the API against staging, with no AI keys ─────────────────── */
function start(name, cmd, args, opts) {
  const c = spawn(cmd, args, { ...opts, stdio: "ignore" });
  children.push({ name, c });
  c.on("error", (e) => console.error(`[${name}] ${e.message}`));
  return c;
}
async function waitFor(url, label, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(2000) }); if (r.status) { log(`${label} up (${r.status})`); return true; } } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

// Deliberately NOT forwarding OPENAI_API_KEY / FAL_KEY / ANTHROPIC_API_KEY.
const { OPENAI_API_KEY, FAL_KEY, ANTHROPIC_API_KEY, ...cleanEnv } = process.env;
start("api", "npx", ["tsx", "index.ts"], {
  cwd: join(ROOT, "api"),
  env: {
    ...cleanEnv,
    SUPABASE_URL: staging.STAGING_SUPABASE_URL,
    SUPABASE_ANON_KEY: staging.STAGING_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: staging.STAGING_SUPABASE_SERVICE_ROLE_KEY,
    SERVER_PORT: API_PORT,
  },
});
start("vite", "npx", ["vite", "--port", PORT, "--strictPort"], { cwd: join(ROOT, "client"), env: cleanEnv });

const apiUp = await waitFor(`http://127.0.0.1:${API_PORT}/api/health`, `api :${API_PORT}`);
const viteUp = await waitFor(`http://localhost:${PORT}/`, `vite :${PORT}`);
if (!apiUp || !viteUp) {
  console.error("\nCould not bring both servers up. Nothing was played.\n");
  for (const { c } of children) c.kill();
  process.exit(2);
}

/* ── 5. play ──────────────────────────────────────────────────────────────── */
const only = process.argv.includes("--only") ? ["--only", process.argv[process.argv.indexOf("--only") + 1]] : [];
const code = await new Promise((res) => {
  const p = spawn(process.execPath, [join(ROOT, "scripts/agent-playtest.mjs"), ...only], {
    cwd: ROOT, stdio: "inherit", env: { ...cleanEnv, PORT },
  });
  p.on("close", res);
});

for (const { name, c } of children) { log(`stopping ${name}`); c.kill(); }
process.exit(code ?? 1);
