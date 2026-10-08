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
 * A boot-broken function returns 500 on EVERY route (even /api/health, defined
 * after the failing import). So `api.health == 200` alone would have caught the
 * incident. Wired as a REQUIRED status check on the preview, this makes a
 * boot-broken deploy un-mergeable — the structural fix, not a reminder.
 *
 *   node scripts/verify-release.mjs https://<preview>.vercel.app   # a preview
 *   node scripts/verify-release.mjs                                # prod default
 *   VERIFY_BASE_URL=... node scripts/verify-release.mjs            # via env (CI)
 *
 * PROTECTED PREVIEWS: Vercel preview URLs sit behind Deployment Protection
 * (SSO), which serves an auth page (HTML) for every path to unauthenticated
 * callers. Provide VERCEL_AUTOMATION_BYPASS_SECRET (Vercel → Deployment
 * Protection → "Protection Bypass for Automation") and this sends the
 * x-vercel-protection-bypass header so the eval reaches the real app. Prod is
 * public, so no secret is needed there.
 *
 * Exit 0 iff EVERY check passes. Add cases as we learn — this file is the living
 * definition of "a deploy is allowed to serve traffic".
 */
const BASE = (process.argv[2] || process.env.VERIFY_BASE_URL || "https://classlab-brightchamps.vercel.app").replace(/\/+$/, "");
const BYPASS = process.env.VERCEL_AUTOMATION_BYPASS_SECRET || process.env.VERCEL_PROTECTION_BYPASS || "";
const TIMEOUT_MS = 20_000;
// Header-only bypass (stateless). We deliberately do NOT send
// x-vercel-set-bypass-cookie: a valid header returns content directly, and the
// cookie flow adds an SSO redirect that a stateless checker shouldn't chase.
const BYPASS_HEADERS = BYPASS ? { "x-vercel-protection-bypass": BYPASS } : {};

async function http(method, pathname, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(BASE + pathname, {
      method,
      headers: { ...BYPASS_HEADERS, ...(opts.headers || {}) },
      body: opts.body,
      signal: ctrl.signal,
      // Don't chase redirects: a valid bypass returns the API/app directly; a
      // 3xx to vercel.com/sso means Deployment Protection wasn't bypassed —
      // we want to SEE that (and report it), not follow it into "fetch failed".
      redirect: "manual",
    });
    return { status: r.status, text: await r.text() };
  } catch (e) {
    return { status: 0, text: `network: ${e?.message ?? e}` };
  } finally {
    clearTimeout(timer);
  }
}

console.log(`\nrelease-verify — ${BASE}${BYPASS ? "  (protection-bypass on)" : ""}\n`);

// ── Preflight: the real API ALWAYS returns JSON. If /api/health comes back as
//    an HTML page, we're being served a gate (Vercel Deployment Protection /
//    SSO), not the app — the per-check failures would be misleading. Fail
//    LOUDLY + actionably instead. (A genuinely CRASHED function returns a 500
//    with plaintext "FUNCTION_INVOCATION_FAILED", not HTML — that correctly
//    flows through to the health check below and fails there.)
const pre = await http("GET", "/api/health");
const preRedirected = pre.status >= 300 && pre.status < 400;      // 302 → vercel.com/sso
const preIsHtml = /^\s*<(?:!doctype|html)/i.test(pre.text);       // inline SSO page
if (preRedirected || preIsHtml) {
  console.error(
    `✗ /api/health did not return the API (HTTP ${pre.status}${preRedirected ? " → SSO redirect" : ", HTML"}).\n` +
    `  This deployment is behind Vercel Deployment Protection and the bypass isn't taking.\n\n` +
    (BYPASS
      ? `  A bypass secret WAS sent but Vercel rejected it. The value in the GitHub secret\n` +
        `  VERCEL_AUTOMATION_BYPASS_SECRET must EXACTLY match a current secret under Vercel →\n` +
        `  Settings → Deployment Protection → "Protection Bypass for Automation". Re-copy it\n` +
        `  (no stray spaces/newline) and update the GitHub secret.\n`
      : `  Fix (one-time): Vercel → Project → Settings → Deployment Protection → enable\n` +
        `  "Protection Bypass for Automation", then add the secret as the GitHub Actions\n` +
        `  secret VERCEL_AUTOMATION_BYPASS_SECRET. Prod is public, so prod needs no secret.\n`),
  );
  process.exit(2);
}

const results = [];
const check = (name, pass, detail = "") => results.push({ name, pass: !!pass, detail });

// ── 1. The function BOOTS. /api/health → 200 {ok:true}. The load-time crash
//       that took prod down would fail exactly here.
{
  let ok = false, env = null;
  try { const j = JSON.parse(pre.text); ok = j.ok === true; env = j.env ?? null; } catch { /* not json */ }
  check("api.health → 200 & ok:true (function booted)", pre.status === 200 && ok, `HTTP ${pre.status}`);
  check("api.health → env.supabase present (server can reach its DB config)", !!env?.supabase, env ? `supabase=${env.supabase}` : "no env block");
}

// ── 2. The AUTH path runs (requireAuth executes) — unauthenticated protected
//       route must be 401, and MUST NOT be 500 (crash) or 200 (open).
{
  const r = await http("GET", "/api/rooms");
  check("api.rooms unauth → 401 (auth path alive, not crashed, not open)", r.status === 401, `HTTP ${r.status}: ${r.text.slice(0, 80)}`);
}

// ── 2b. The TOOLS router mounted and is guarded. tools.routes.ts is the
//       AI-image route (deploy-affecting; imports node:crypto): an
//       unauthenticated generation must be 401, never 500 (boot/import crash)
//       and never 200 (open spend).
{
  const r = await http("POST", "/api/tools/image", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  check("api.tools/image unauth → 401 (image route mounted, auth path alive)", r.status === 401, `HTTP ${r.status}: ${r.text.slice(0, 80)}`);
}

// ── 2c. The LESSON-AI routes mounted and are guarded (Quiz Master live AI;
//       deploy-affecting). Unauthenticated → 401, never 500 (boot crash) and
//       never 200 (open spend on a paid model).
for (const path of ["/api/play/ai/lesson", "/api/ai/lesson"]) {
  const r = await http("POST", path, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ projectId: "agent-l1-full-command", taskId: "x", kind: "text", prompt: "hi" }),
  });
  check(`api${path.replace("/api", "")} unauth → 401 (route mounted, guarded)`, r.status === 401, `HTTP ${r.status}: ${r.text.slice(0, 80)}`);
}

// ── 3. The STUDENT path runs — a junk play token is a clean 4xx, never 500.
{
  const r = await http("POST", "/api/play/hello", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: "z".repeat(20) }),
  });
  check("api.play/hello junk → 4xx (route runs, not 500)", r.status >= 400 && r.status < 500, `HTTP ${r.status}`);
}

// ── 3b. MALFORMED bodies get ANSWERED. This is the gate check 3 could not make.
// Check 3 sends { token: "z".repeat(20) } — 20 chars, which PASSES HelloBody's
// .min(16). The parse succeeds and the handler returns a clean 404, so check 3
// stayed green for months over a live defect.
//
// A body that FAILS the schema used to throw inside an async express@4 handler,
// whose rejection express cannot forward (lib/router/layer.js wraps the call in
// a SYNCHRONOUS try/catch). The request was then never answered at all —
// measured on staging 2026-08-16: no response until the client gave up at 40s.
//
// So the assertion here is NOT "some status" — a hang produces no status. It is
// "a real answer came back, and it was a 4xx". http() reports an aborted request
// as status 0, which is precisely the hang signature we must fail on.
for (const [label, body] of [
  ["empty object", "{}"],
  ["token too short", '{"token":"abc"}'],
  ["token wrong type", '{"token":123}'],
]) {
  const r = await http("POST", "/api/play/hello", {
    headers: { "Content-Type": "application/json" },
    body,
  });
  check(
    `api.play/hello malformed (${label}) → answered 4xx, not a hang`,
    r.status >= 400 && r.status < 500,
    r.status === 0 ? `NO RESPONSE (${r.text}) — the async-rejection hang is back` : `HTTP ${r.status}`,
  );
}

// ── 3c. The function still serves after malformed input (no poisoned instance).
{
  const r = await http("GET", "/api/health");
  check("api.health still 200 after malformed input", r.status === 200, `HTTP ${r.status}`);
}

// ── 4. The CLIENT shell serves (the SPA is reachable, assets referenced).
{
  const r = await http("GET", "/");
  const looksLikeApp = /id=["']root["']/.test(r.text) && /<script/i.test(r.text);
  check("client / → 200 & app shell present", r.status === 200 && looksLikeApp, `HTTP ${r.status}`);
}

const failed = results.filter((r) => !r.pass);
for (const r of results) console.log(`  ${r.pass ? "✓" : "✗"} ${r.name}${r.detail ? "  — " + r.detail : ""}`);
console.log(`\n${failed.length === 0 ? "✅ RELEASE OK" : "❌ " + failed.length + " CHECK(S) FAILED — do NOT ship/merge"}  (${results.length - failed.length}/${results.length})\n`);
process.exit(failed.length === 0 ? 0 : 1);
