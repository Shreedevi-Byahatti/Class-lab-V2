#!/usr/bin/env node
/**
 * Drawing-carry against a REAL server: the staging Supabase, through the real
 * API and the real client. Everything else in this repo exercises the carry
 * with the network stubbed (check:blipcarry) or the bench mounted bare
 * (playtest:module7). This is the one that pays for a round trip.
 *
 * What it proves, in order:
 *   1. the API boots against STAGING and its auth gate is live (a bare
 *      GET /api/state answers 401), and the client proxies to it
 *   2. a teacher signs in through the real AuthGate form
 *   3. drawing on lesson two's bench PUTs `aiStudioDrawings` inside the state
 *      blob (PUT /api/state/blip-l2-feed-it), and the staging row carries it
 *   4. opening lesson four fires the ONE list request loadBlipCarry makes
 *      (GET /api/state) and its response carries lesson two's drawings — the
 *      exact row shape store.ts:loadBlipCarry reads (`row.state`)
 *   5. if the sidebar lets a teacher jump to the finale, the bench says
 *      "Sorting with N cards you drew"; otherwise that line is a SKIP, not a
 *      pass
 *   6. (--student-token) the /play path: every /api/play/progress request the
 *      child's session makes is printed, so the per-sibling reads are visible
 *
 * Needs `.env.staging` at the repo root (STAGING_SUPABASE_URL, _ANON_KEY,
 * _SERVICE_ROLE_KEY). Creates one throwaway teacher on staging and removes it
 * and its rows at the end (--keep leaves them for inspection). Never touches
 * prod: the API is spawned with the staging keys in its environment, which
 * dotenv does not override (api/index.ts imports "dotenv/config"; existing
 * env wins), with every AI key blanked. Whatever the local api/.env points
 * at, prod or the staging it was repointed to, is only reported, never used.
 *
 *   node scripts/blipcarry-staging.mjs [--student-token <token>] [--keep]
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const ROOT = new URL("../", import.meta.url).pathname;
const require = createRequire(new URL("../api/package.json", import.meta.url));
const { createClient } = require("@supabase/supabase-js");

const args = process.argv.slice(2);
const KEEP = args.includes("--keep");
const STUDENT_TOKEN = args.includes("--student-token") ? args[args.indexOf("--student-token") + 1] : null;
const API_PORT = 3399, CLIENT_PORT = 5387;
const L2 = "blip-l2-feed-it", L4 = "blip-l4-new-eyes";

const die = (msg) => { console.error(`\n✗ ${msg}`); process.exit(2); };
const parseEnv = (text) => Object.fromEntries(text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")]; }));

// ── 1. staging, and provably not prod ─────────────────────────────────────
const envFile = `${ROOT}.env.staging`;
if (!existsSync(envFile)) die("no .env.staging at the repo root — this script only runs against staging (see CLAUDE.md §4)");
const E = parseEnv(readFileSync(envFile, "utf8"));
const SB_URL = E.STAGING_SUPABASE_URL, SB_ANON = E.STAGING_SUPABASE_ANON_KEY, SB_SERVICE = E.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!SB_URL || !SB_ANON || !SB_SERVICE) die(".env.staging needs STAGING_SUPABASE_URL, STAGING_SUPABASE_ANON_KEY and STAGING_SUPABASE_SERVICE_ROLE_KEY");
console.log(`staging: ${SB_URL}`);
// Where the local dev env points, for the log only. The API and the client
// are spawned with the staging keys explicitly either way, so a local env
// aimed at prod cannot leak into this run, and one already aimed at staging
// (a repointed .env with .env.prodbak-* beside it) is simply confirmed.
for (const f of ["api/.env", ".env", "client/.env"]) {
  if (!existsSync(ROOT + f)) continue;
  const P = parseEnv(readFileSync(ROOT + f, "utf8"));
  const u = P.SUPABASE_URL || P.VITE_SUPABASE_URL;
  if (u) console.log(`${f}: ${u === SB_URL ? "already points at staging" : "points elsewhere; this run uses .env.staging regardless"}`);
}

const sb = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const TEST_EMAIL = `blipcarry-${Date.now()}@staging.classlab.test`;
const TEST_PASS = randomBytes(12).toString("base64url") + "Aa1!";

const kids = [];
const kill = () => { for (const k of kids) { try { k.kill("SIGKILL"); } catch {} } };
let uid = null;
const cleanup = async () => {
  kill();
  if (KEEP || !uid) return;
  try {
    await sb.from("project_states").delete().eq("user_id", uid);
    await sb.from("teachers").delete().eq("id", uid);
    await sb.auth.admin.deleteUser(uid);
    console.log(`cleaned up ${TEST_EMAIL}`);
  } catch (e) { console.warn("cleanup failed (remove by hand):", TEST_EMAIL, e?.message ?? e); }
};
process.on("SIGINT", async () => { await cleanup(); process.exit(130); });

const results = [];
const report = (ok, name, detail) => { results.push({ ok, name }); console.log(`${ok === null ? "SKIP" : ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`); };

try {
  // ── 2. a throwaway teacher on staging ────────────────────────────────────
  {
    const { data, error } = await sb.auth.admin.createUser({ email: TEST_EMAIL, password: TEST_PASS, email_confirm: true });
    if (error) die(`could not create the test teacher on staging: ${error.message}`);
    uid = data.user.id;
    console.log(`test teacher: ${TEST_EMAIL} (${uid})`);
  }

  // ── 3. the real API, on staging keys, no AI keys, this teacher an admin ─
  const api = spawn("npx", ["tsx", "index.ts"], {
    cwd: `${ROOT}api`,
    env: {
      ...process.env,
      NODE_ENV: "development", VERCEL: "",
      SUPABASE_URL: SB_URL, SUPABASE_ANON_KEY: SB_ANON, SUPABASE_SERVICE_ROLE_KEY: SB_SERVICE,
      SERVER_PORT: String(API_PORT), APP_ORIGIN: `http://localhost:${CLIENT_PORT}`,
      // ADMIN_EMAILS makes resolveTeacher (api/_utils/auth.ts) create the
      // teachers row itself, so no invite has to be planted.
      ADMIN_EMAILS: TEST_EMAIL,
      FAL_KEY: "", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", RESEND_API_KEY: "",
      CLASSLAB_BYPASS_USER_ID: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  kids.push(api);
  api.stdout.on("data", (d) => { if (process.env.VERBOSE) process.stdout.write("[api] " + d); });
  api.stderr.on("data", (d) => process.stderr.write("[api] " + d));
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    await sleep(1000);
    try { const r = await fetch(`http://127.0.0.1:${API_PORT}/api/state`); up = r.status === 401; } catch {}
  }
  report(up, "the API is up on staging keys and its auth gate is live", up ? `GET /api/state without a token → 401` : "never answered 401 on :" + API_PORT);
  if (!up) throw new Error("api");

  // ── 4. the real client, pointed at the staging auth + this API ───────────
  const vite = spawn("node", ["node_modules/vite/bin/vite.js", "--port", String(CLIENT_PORT), "--strictPort"], {
    cwd: `${ROOT}client`,
    // vite.config.ts loads the ROOT .env with loadEnv(mode, "..", ""), and
    // process.env has priority over .env files — so these win over the prod
    // values the root .env still carries (CLAUDE.md §4).
    env: { ...process.env, VITE_SUPABASE_URL: SB_URL, VITE_SUPABASE_ANON_KEY: SB_ANON, SERVER_PORT: String(API_PORT), CLIENT_PORT: String(CLIENT_PORT) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  kids.push(vite);
  let vup = false;
  vite.stdout.on("data", (d) => { if (/ready in|Local:/.test(String(d))) vup = true; });
  vite.stderr.on("data", (d) => process.stderr.write("[vite] " + d));
  for (let i = 0; i < 120 && !vup; i++) await sleep(500);
  if (!vup) throw new Error("vite never came up on :" + CLIENT_PORT);
  {
    // Vite binds `localhost`, which on macOS with Node 17+ resolves to ::1
    // first, so a probe at 127.0.0.1 can be refused while the browser (which
    // also says localhost) gets through. Ask the way the browser will, and
    // say what actually came back.
    let proxied = false; const tried = [];
    for (const host of ["localhost", "127.0.0.1"]) {
      try { const r = await fetch(`http://${host}:${CLIENT_PORT}/api/state`); tried.push(`${host}: HTTP ${r.status}`); if (r.status === 401) { proxied = true; break; } }
      catch (e) { tried.push(`${host}: ${e?.cause?.code ?? e?.message ?? e}`); }
    }
    report(proxied, "the client proxies /api to the staging-keyed API", proxied ? `401 through the proxy (${tried.at(-1)})` : `no 401 through the proxy: ${tried.join(" | ")}`);
    if (!proxied) throw new Error("proxy");
  }

  let browser;
  try { browser = await chromium.launch(); }
  catch (e) { die(`Playwright could not start Chromium (${String(e?.message ?? e).split("\n")[0]}). Once per machine: pnpm browsers:install, then rerun.`); }
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  const stateCalls = [];
  page.on("response", async (r) => {
    const u = new URL(r.url()); if (!u.pathname.startsWith("/api/state")) return;
    const req = r.request();
    let reqBody = null, resBody = null;
    try { reqBody = req.postDataJSON(); } catch {}
    try { resBody = await r.json(); } catch {}
    stateCalls.push({ method: req.method(), path: u.pathname, status: r.status(), reqBody, resBody });
  });

  // ── 5. sign in through the real form ─────────────────────────────────────
  await page.goto(`http://localhost:${CLIENT_PORT}/projects/${L2}`);
  await page.locator('input[type="email"]').fill(TEST_EMAIL, { timeout: 30000 });
  await page.locator('input[type="password"]').fill(TEST_PASS);
  await page.locator('button[type="submit"]').click();
  await sleep(6000);
  const signedIn = (await page.locator('input[type="password"]').count()) === 0;
  report(signedIn, "the teacher signed in through AuthGate against staging auth", signedIn ? TEST_EMAIL : "the password field is still on screen");
  if (!signedIn) throw new Error("login");

  // ── 6. draw on lesson two's bench (tricky-ones, the allowDraw step) ─────
  try { await page.getByRole("button", { name: /Let's gooo/i }).click({ timeout: 5000 }); } catch {}
  await sleep(2500);
  // The sidebar tile's onClick selects any step (SproutSidebar.tsx:245).
  try { await page.getByRole("button", { name: /Tricky Ones/i }).first().click({ timeout: 5000 }); } catch { try { await page.getByText(/Tricky Ones/i).first().click({ timeout: 5000 }); } catch {} }
  await sleep(2000);
  try { await page.getByRole("button", { name: /Train time/i }).click({ timeout: 4000 }); } catch {}
  try { await page.getByText("The Bench", { exact: true }).first().click({ timeout: 4000 }); } catch {}
  await sleep(2500);
  const cv = page.locator('canvas[width="200"]').first();
  const benchUp = (await cv.count()) > 0;
  report(benchUp, "lesson two's drawing bench is on screen", benchUp ? "canvas found" : "no drawing canvas — the step could not be reached");
  if (!benchUp) throw new Error("bench");
  const doodle = async (kind) => {
    const b = await cv.boundingBox(); if (!b) return false;
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.32;
    await page.mouse.move(cx, cy - r); await page.mouse.down();
    if (kind % 2 === 0) for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r; await page.mouse.move(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, { steps: 3 }); }
    else for (let i = 0; i <= 20; i++) { const t = (i / 20) * Math.PI * 2; await page.mouse.move(cx + Math.cos(t) * r * 0.8, cy + Math.sin(t) * r * 0.8, { steps: 2 }); }
    await page.mouse.up(); await sleep(150); return true;
  };
  for (let i = 0; i < 2; i++) { await doodle(i); await page.getByText(/Add to/).nth(i).click({ timeout: 5000 }); await sleep(400); }

  // ── 7. the save: PUT /api/state/<L2> carries the drawings ───────────────
  let put = null;
  for (let i = 0; i < 40 && !put; i++) { await sleep(500); put = stateCalls.find((c) => c.method === "PUT" && c.path === `/api/state/${L2}` && c.reqBody?.state?.aiStudioDrawings?.length >= 1); }
  report(!!put && put.status < 300, "drawing saves aiStudioDrawings through PUT /api/state/<lesson two>", put ? `${put.reqBody.state.aiStudioDrawings.length} card(s), HTTP ${put.status}` : `no such PUT seen (calls: ${JSON.stringify(stateCalls.map((c) => `${c.method} ${c.path} ${c.status}`))})`);
  {
    const { data, error } = await sb.from("project_states").select("state").eq("user_id", uid).eq("project_id", L2).maybeSingle();
    const n = data?.state?.aiStudioDrawings?.length ?? 0;
    report(!error && n >= 1, "the staging row for lesson two carries the drawings", error ? error.message : `${n} card(s) in project_states.state.aiStudioDrawings`);
  }

  // ── 8. the carry: opening lesson four lists the account's rows ──────────
  stateCalls.length = 0;
  await page.goto(`http://localhost:${CLIENT_PORT}/projects/${L4}`);
  let list = null;
  for (let i = 0; i < 40 && !list; i++) { await sleep(500); list = stateCalls.find((c) => c.method === "GET" && c.path === "/api/state"); }
  const rows = list?.resBody?.projectStates ?? [];
  const l2row = rows.find((r) => r.project_id === L2);
  const carried = l2row?.state?.aiStudioDrawings?.length ?? 0;
  report(!!list && list.status === 200 && carried >= 1, "lesson four makes loadBlipCarry's one GET /api/state, and it returns lesson two's drawings", list ? `HTTP ${list.status}, ${rows.length} row(s), lesson two: ${carried} card(s)` : "no GET /api/state seen");

  // ── 9. the finale, if the sidebar lets a teacher jump there ─────────────
  try { await page.getByRole("button", { name: /Let's gooo/i }).click({ timeout: 4000 }); } catch {}
  await sleep(2000);
  try { await page.getByRole("button", { name: /Crew-Ready/i }).first().click({ timeout: 4000 }); } catch { try { await page.getByText(/Crew-Ready/i).first().click({ timeout: 4000 }); } catch {} }
  await sleep(2000);
  try { await page.getByRole("button", { name: /Train time/i }).click({ timeout: 4000 }); } catch {}
  try { await page.getByText("The Bench", { exact: true }).first().click({ timeout: 4000 }); } catch {}
  await sleep(3000);
  const chip = (await page.evaluate(() => document.body.innerText)).match(/Sorting with (\d+) cards? you drew/);
  if (chip) report(Number(chip[1]) >= 1, "the finale bench sorts with the carried cards", chip[0]);
  else report(null, "the finale bench sorts with the carried cards", "the Crew-Ready bench could not be reached from here; the row-level proof above stands");

  // ── 10. the /play path, when given a token ──────────────────────────────
  if (STUDENT_TOKEN) {
    const kid = await browser.newPage({ viewport: { width: 1440, height: 980 } });
    const playCalls = [];
    kid.on("response", (r) => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/play/progress")) playCalls.push(`${r.request().method()} ${u.pathname}${u.search} ${r.status()}`); });
    await kid.goto(`http://localhost:${CLIENT_PORT}/play/${STUDENT_TOKEN}`);
    await sleep(8000);
    await kid.goto(`http://localhost:${CLIENT_PORT}/projects/${L4}`);
    await sleep(8000);
    const perSibling = playCalls.filter((c) => /GET \/api\/play\/progress\?projectId=blip-/.test(c));
    report(perSibling.length >= 1, "a /play session asks for each sibling lesson's row (GET /api/play/progress?projectId=)", perSibling.length ? perSibling.join(" | ") : `no per-lesson reads; play calls seen: ${playCalls.join(" | ") || "none"} (blip lessons are teacher-preview, so a child may not be able to open them: catalog.ts:103)`);
    await kid.close();
  } else {
    report(null, "the /play session path", "pass --student-token <token> from a staging room to exercise it");
  }

  if (errs.length) report(false, "no page errors", errs.slice(0, 3).join(" | "));
  await browser.close();
} catch (e) {
  if (!results.some((r) => r.ok === false)) report(false, "run completed", e?.message ?? String(e));
} finally {
  await cleanup();
}
const failed = results.filter((r) => r.ok === false).length;
console.log(failed ? `\n${failed} FAILED` : "\nALL STAGING CARRY CHECKS PASS (skips listed above)");
process.exit(failed ? 1 : 0);
