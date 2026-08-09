#!/usr/bin/env node
/**
 * verify-release.mjs — LAYER 3, the RELEASE-READINESS EVAL.
 *
 * Black-box assertions against a DEPLOYED base URL — a Vercel PREVIEW before
 * merge, PROD after. It exercises the three axes the 2026-08-08 incident
 * violated, all at once:
 *   • ARTIFACT   — the built serverless function, not the source under tsx
 *   • RUNTIME    — Node ESM as Vercel runs it, not the lenient dev loader
 *   • INTERFACE  — real HTTP to /api/* and /, the way users hit it
 *
 * A boot-broken function returns 500 on EVERY route (even /api/health, which is
 * defined after the failing import). So the single check `api.health == 200`
 * would have caught the incident. Wired as a REQUIRED status check on the
 * preview deployment, this makes a boot-broken deploy un-mergeable — the
 * structural fix, not a reminder.
 *
 *   node scripts/verify-release.mjs https://<preview>.vercel.app   # a preview
 *   node scripts/verify-release.mjs                                # prod default
 *   VERIFY_BASE_URL=... node scripts/verify-release.mjs            # via env (CI)
 *
 * Exit 0 iff EVERY check passes. Add cases as we learn — this file is the
 * living definition of "a deploy is allowed to serve traffic".
 */
const BASE = (process.argv[2] || process.env.VERIFY_BASE_URL || "https://classlab-brightchamps.vercel.app").replace(/\/+$/, "");
const TIMEOUT_MS = 20_000;

async function http(method, pathname, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(BASE + pathname, { method, headers: opts.headers, body: opts.body, signal: ctrl.signal });
    return { status: r.status, text: await r.text() };
  } catch (e) {
    return { status: 0, text: `network: ${e?.message ?? e}` };
  } finally {
    clearTimeout(timer);
  }
}

const results = [];
const check = (name, pass, detail = "") => results.push({ name, pass: !!pass, detail });

// ── 1. The function BOOTS. /api/health → 200 {ok:true}. The load-time crash
//       that took prod down would fail exactly here.
{
  const r = await http("GET", "/api/health");
  let ok = false, env = null;
  try { const j = JSON.parse(r.text); ok = j.ok === true; env = j.env ?? null; } catch { /* not json */ }
  check("api.health → 200 & ok:true (function booted)", r.status === 200 && ok, `HTTP ${r.status}`);
  check("api.health → env.supabase present (server can reach its DB config)", !!env?.supabase, env ? `supabase=${env.supabase}` : "no env block");
}

// ── 2. The AUTH path runs (requireAuth executes) — unauthenticated protected
//       route must be 401, and MUST NOT be 500 (crash) or 200 (open).
{
  const r = await http("GET", "/api/rooms");
  check("api.rooms unauth → 401 (auth path alive, not crashed, not open)", r.status === 401, `HTTP ${r.status}: ${r.text.slice(0, 80)}`);
}

// ── 3. The STUDENT path runs — a junk play token is a clean 4xx, never 500.
{
  const r = await http("POST", "/api/play/hello", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: "z".repeat(20) }),
  });
  check("api.play/hello junk → 4xx (route runs, not 500)", r.status >= 400 && r.status < 500, `HTTP ${r.status}`);
}

// ── 4. The CLIENT shell serves (the SPA is reachable, assets referenced).
{
  const r = await http("GET", "/");
  const looksLikeApp = /id=["']root["']/.test(r.text) && /<script/i.test(r.text);
  check("client / → 200 & app shell present", r.status === 200 && looksLikeApp, `HTTP ${r.status}`);
}

const failed = results.filter((r) => !r.pass);
console.log(`\nrelease-verify — ${BASE}\n`);
for (const r of results) console.log(`  ${r.pass ? "✓" : "✗"} ${r.name}${r.detail ? "  — " + r.detail : ""}`);
console.log(`\n${failed.length === 0 ? "✅ RELEASE OK" : "❌ " + failed.length + " CHECK(S) FAILED — do NOT ship/merge"}  (${results.length - failed.length}/${results.length})\n`);
process.exit(failed.length === 0 ? 0 : 1);
