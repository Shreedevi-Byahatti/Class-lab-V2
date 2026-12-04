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
 *   2. a teacher signs in through the real AuthGate form and passes whoami
 *   3. on lesson two's Tricky Ones bench, one tray run unlocks drawing (the
 *      beforeAfter gate), and drawing PUTs `aiStudioDrawings` inside the
 *      state blob (PUT /api/state/blip-l2-feed-it); the staging row carries it
 *   4. opening lesson four fires the ONE list request loadBlipCarry makes
 *      (GET /api/state) and its response carries lesson two's drawings, the
 *      exact row shape store.ts:loadBlipCarry reads (`row.state`)
 *   5. lesson four's finale bench (Crew-Ready, carryDrawings: true) says
 *      "Sorting with N cards you drew"
 *   6. (--student-token) the /play path: every /api/play/progress request the
 *      child's session makes is printed, so the per-sibling reads are visible
 *
 * Needs `.env.staging` at the repo root (STAGING_SUPABASE_URL, _ANON_KEY,
 * _SERVICE_ROLE_KEY). Creates one throwaway teacher on staging and removes it
 * and its rows at the end (--keep leaves them for inspection). Never touches
 * prod: the API is spawned with the staging keys in its environment, which
 * dotenv does not override (api/index.ts imports "dotenv/config"; existing
 * env wins), with every AI key blanked. Whatever the local api/.env points
 * at is only reported, never used.
 *
 * The two servers get fresh OS-assigned ports every run and each runs as its
 * own process group, killed as a group on every exit path. A run can neither
 * collide with nor leave behind a stale server (a crashed run on a fixed
 * :3399 used to leave tsx's inner node process alive, and the next run then
 * died on EADDRINUSE while its checks quietly passed against the old one).
 *
 * Every FAIL prints the page URL, a screenshot path (OS temp dir) and the
 * first lines on screen, so a failure explains itself without a rerun.
 *
 *   node scripts/blipcarry-staging.mjs [--student-token <token>] [--keep]
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { launchChromium } from "./lib/browser.cjs";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const ROOT = new URL("../", import.meta.url).pathname;
const require = createRequire(new URL("../api/package.json", import.meta.url));
const { createClient } = require("@supabase/supabase-js");

const args = process.argv.slice(2);
const KEEP = args.includes("--keep");
const STUDENT_TOKEN = args.includes("--student-token") ? args[args.indexOf("--student-token") + 1] : null;
const L2 = "blip-l2-feed-it", L4 = "blip-l4-new-eyes";

// ── the servers die with this process, whichever way it leaves ────────────
// Both are spawned detached, so each is its own process group and the kill
// reaches tsx's inner node process and vite's, not just the launcher.
const kids = [];
const killAll = () => {
  for (const k of kids) {
    try { process.kill(-k.pid, "SIGKILL"); } catch { try { k.kill("SIGKILL"); } catch {} }
  }
};
process.on("exit", killAll);
const die = (msg) => { console.error(`\n✗ ${msg}`); process.exit(2); };
const parseEnv = (text) => Object.fromEntries(text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")]; }));
// Playwright's first line says "timeout"; the lines that say WHY (an overlay
// intercepting the click, an element never visible) sit further down.
const why = (e) => { const lines = String(e?.message ?? e).split("\n"); return [lines[0], ...lines.slice(1).filter((l) => /intercepts pointer|not visible|not enabled|strict mode|resolved to|waiting for/.test(l)).slice(0, 3)].map((l) => l.trim()).join(" · "); };

// A port the OS hands out is free by definition; a fixed one is a fixed fight.
const freePort = () => new Promise((resolve, reject) => {
  const s = createServer(); s.unref();
  s.once("error", reject);
  s.listen(0, () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
// Listen the way the API does (no host, the wildcard) so a stale server on
// :: is seen even on macOS, where a 127.0.0.1 probe can bind beside it.
const held = (port) => new Promise((resolve) => {
  const s = createServer(); s.unref();
  s.once("error", () => resolve(true));
  s.listen(port, () => s.close(() => resolve(false)));
});

// ── 1. staging, and provably not prod ─────────────────────────────────────
const envFile = `${ROOT}.env.staging`;
if (!existsSync(envFile)) die("no .env.staging at the repo root. This script only runs against staging (see CLAUDE.md §4)");
const E = parseEnv(readFileSync(envFile, "utf8"));
const SB_URL = E.STAGING_SUPABASE_URL, SB_ANON = E.STAGING_SUPABASE_ANON_KEY, SB_SERVICE = E.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!SB_URL || !SB_ANON || !SB_SERVICE) die(".env.staging needs STAGING_SUPABASE_URL, STAGING_SUPABASE_ANON_KEY and STAGING_SUPABASE_SERVICE_ROLE_KEY");
console.log(`staging: ${SB_URL}`);
// Where the local dev env points, for the log only. The API and the client
// are spawned with the staging keys explicitly either way, so a local env
// aimed at prod cannot leak into this run.
for (const f of ["api/.env", ".env", "client/.env"]) {
  if (!existsSync(ROOT + f)) continue;
  const P = parseEnv(readFileSync(ROOT + f, "utf8"));
  const u = P.SUPABASE_URL || P.VITE_SUPABASE_URL;
  if (u) console.log(`${f}: ${u === SB_URL ? "already points at staging" : "points elsewhere; this run uses .env.staging regardless"}`);
}

const sb = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const TEST_EMAIL = `blipcarry-${Date.now()}@staging.classlab.test`;
const TEST_PASS = randomBytes(12).toString("base64url") + "Aa1!";

let uid = null;
const cleanup = async () => {
  killAll();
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
let page = null;
const report = (ok, name, detail) => { results.push({ ok, name }); console.log(`${ok === null ? "SKIP" : ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`); };
// A FAIL says where the page was, what it showed and where a screenshot went,
// so the next run is never the first time anyone sees the screen.
const fail = async (name, detail, label) => {
  report(false, name, detail);
  if (!page) return;
  try {
    const file = `${tmpdir()}/blipcarry-staging-${label}-${Date.now()}.png`;
    await page.screenshot({ path: file });
    const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").trim().slice(0, 400);
    console.log(`      at ${page.url()}\n      screenshot: ${file}\n      on screen: ${text || "(nothing)"}`);
  } catch {}
};

try {
  // ── 2. a throwaway teacher on staging ────────────────────────────────────
  {
    const { data, error } = await sb.auth.admin.createUser({ email: TEST_EMAIL, password: TEST_PASS, email_confirm: true });
    if (error) die(`could not create the test teacher on staging: ${error.message}`);
    uid = data.user.id;
    console.log(`test teacher: ${TEST_EMAIL} (${uid})`);
  }

  const API_PORT = await freePort(), CLIENT_PORT = await freePort();
  for (const [port, what] of [[3399, "API"], [5387, "client"]]) {
    if (await held(port)) console.log(`note: :${port} is still held, most likely an earlier run's ${what}. This run uses its own ports; free it with: lsof -ti tcp:${port} | xargs kill`);
  }
  console.log(`ports: api :${API_PORT}, client :${CLIENT_PORT}`);

  // ── 3. the real API, on staging keys, no AI keys, this teacher an admin ─
  // tsx is run straight from api/node_modules (no npx layer to outlive).
  const tsxCli = `${ROOT}api/node_modules/tsx/dist/cli.mjs`;
  const [apiBin, apiArgs] = existsSync(tsxCli) ? [process.execPath, [tsxCli, "index.ts"]] : ["npx", ["tsx", "index.ts"]];
  const api = spawn(apiBin, apiArgs, {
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
    detached: true,
  });
  kids.push(api);
  let apiGone = null; const apiErr = [];
  api.on("exit", (code, sig) => { apiGone = code ?? sig ?? "?"; });
  api.stdout.on("data", (d) => { if (process.env.VERBOSE) process.stdout.write("[api] " + d); });
  api.stderr.on("data", (d) => { apiErr.push(String(d)); if (apiErr.length > 20) apiErr.shift(); process.stderr.write("[api] " + d); });
  let up = false;
  for (let i = 0; i < 60 && !up && apiGone === null; i++) {
    await sleep(1000);
    try { const r = await fetch(`http://127.0.0.1:${API_PORT}/api/state`); up = r.status === 401; } catch {}
  }
  const apiName = "the API is up on staging keys and its auth gate is live";
  if (up) report(true, apiName, `GET /api/state without a token → 401 on :${API_PORT}`);
  else await fail(apiName, apiGone !== null ? `the API process exited (${apiGone}) before it listened: ${apiErr.join("").trim().split("\n").at(-1) ?? ""}` : `never answered 401 on :${API_PORT} in 60 s`, "api");
  if (!up) throw new Error("api");

  // ── 4. the real client, pointed at the staging auth + this API ───────────
  const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--port", String(CLIENT_PORT), "--strictPort"], {
    cwd: `${ROOT}client`,
    // vite.config.ts loads the ROOT .env with loadEnv(mode, "..", ""), and
    // process.env has priority over .env files, so these win over the prod
    // values the root .env still carries (CLAUDE.md §4). SERVER_PORT is what
    // the /api proxy targets.
    env: { ...process.env, VITE_SUPABASE_URL: SB_URL, VITE_SUPABASE_ANON_KEY: SB_ANON, SERVER_PORT: String(API_PORT), CLIENT_PORT: String(CLIENT_PORT) },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  kids.push(vite);
  let vup = false, viteGone = null; const viteErr = [];
  vite.on("exit", (code, sig) => { viteGone = code ?? sig ?? "?"; });
  vite.stdout.on("data", (d) => { if (/ready in|Local:/.test(String(d))) vup = true; });
  vite.stderr.on("data", (d) => { viteErr.push(String(d)); if (viteErr.length > 20) viteErr.shift(); process.stderr.write("[vite] " + d); });
  for (let i = 0; i < 120 && !vup && viteGone === null; i++) await sleep(500);
  const proxyName = "the client proxies /api to the staging-keyed API";
  if (!vup) {
    await fail(proxyName, viteGone !== null ? `vite exited (${viteGone}) before it was ready: ${viteErr.join("").trim().split("\n").at(-1) ?? ""}` : `vite printed no "ready" line in 60 s on :${CLIENT_PORT}`, "vite");
    throw new Error("vite");
  }
  // Vite binds `localhost`, which on macOS with Node 17+ resolves to ::1
  // first, so a probe at 127.0.0.1 can be refused while the browser (which
  // also says localhost) gets through. Ask the way the browser will, and
  // then send the browser to whichever host answered.
  let HOST = null; const tried = [];
  for (const host of ["localhost", "127.0.0.1"]) {
    try { const r = await fetch(`http://${host}:${CLIENT_PORT}/api/state`); tried.push(`${host}: HTTP ${r.status}`); if (r.status === 401) { HOST = host; break; } }
    catch (e) { tried.push(`${host}: ${e?.cause?.code ?? e?.message ?? e}`); }
  }
  if (HOST) report(true, proxyName, `401 through the proxy (${tried.at(-1)})`);
  else await fail(proxyName, `no 401 through the proxy: ${tried.join(" | ")}`, "proxy");
  if (!HOST) throw new Error("proxy");
  const BASE = `http://${HOST}:${CLIENT_PORT}`;

  let browser;
  try { browser = await launchChromium(); }
  catch (e) { throw new Error(`Playwright could not start Chromium (${why(e)}). Once per machine: pnpm browsers:install, then rerun.`); }
  page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  // A cold vite compiles the workspace on the first request.
  page.setDefaultNavigationTimeout(90000);
  await page.addInitScript(() => {
    // The dev server auto-bypasses AuthGate (computeBypass: import.meta.env.DEV
    // unless classlab_dev_bypass_off is set), which would hide the very login
    // this run is here to exercise, and send no JWT with any request. Turn
    // it off before the app script reads it.
    try { localStorage.setItem("classlab_dev_bypass_off", "1"); localStorage.removeItem("classlab_bypass"); } catch {}
    // The change-of-device case, on one device: once lesson two has saved,
    // the script sets this flag and the next page load drops every local
    // project row, so lesson four's finale can only be fed by the server
    // carry (blipCarry is not persisted: store.ts partialize).
    try {
      if (sessionStorage.getItem("__dropLocalRows") === "1") {
        sessionStorage.removeItem("__dropLocalRows");
        const raw = localStorage.getItem("class-lab-v1");
        if (raw) { const v = JSON.parse(raw); if (v?.state) { v.state.projects = {}; localStorage.setItem("class-lab-v1", JSON.stringify(v)); } }
      }
    } catch {}
    // A fresh account has profile.onboarded false, and App.tsx mounts
    // OnboardingModal (fixed, z-200) over the whole app until an avatar is
    // picked. Seed the persisted store BEFORE any app script, the way
    // check:blipcarry does: the store hydrates on import and its throttled
    // storage writes back, so a seed set after load is overwritten.
    try {
      // Once: an init script runs on EVERY navigation, and re-seeding would
      // wipe what the store has persisted since (the flag above does that
      // deliberately, exactly once).
      if (!localStorage.getItem("class-lab-v1")) localStorage.setItem("class-lab-v1", JSON.stringify({ state: { profile: {
        handle: "tester", tag: "0001", avatarId: "hero", status: "online", customStatus: "",
        xp: 0, badges: [], streakDays: 0, lastActiveDay: "", onboarded: true, concepts: {},
        credits: { balance: 25, starter: 25 }, theme: "light", density: "compact",
      }, projects: {} }, version: 0 }));
    } catch {}
  });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  const stateCalls = [], whoami = [];
  page.on("response", async (r) => {
    const u = new URL(r.url());
    if (u.pathname === "/api/auth/whoami") { whoami.push(r.status()); return; }
    if (!u.pathname.startsWith("/api/state")) return;
    const req = r.request();
    let reqBody = null, resBody = null;
    try { reqBody = req.postDataJSON(); } catch {}
    try { resBody = await r.json(); } catch {}
    stateCalls.push({ method: req.method(), path: u.pathname, status: r.status(), reqBody, resBody });
  });
  const onScreen = async () => (await page.evaluate(() => document.body.innerText).catch(() => "")) ?? "";

  // ── 5. sign in through the real form ─────────────────────────────────────
  await page.goto(`${BASE}/projects/${L2}`);
  await page.locator('input[type="email"]').fill(TEST_EMAIL, { timeout: 30000 });
  await page.locator('input[type="password"]').fill(TEST_PASS);
  await page.locator('button[type="submit"]').click();
  // AuthGate: signInWithPassword, then /api/auth/whoami decides. Refused shows
  // NotInvitedScreen ("ClassLab is invite-only"); accepted shows the lesson
  // behind its intro overlay. The sign-in form's own "Access is invite-only."
  // line is a different string, so it cannot be mistaken for the refusal.
  let gate = "pending";
  for (let i = 0; i < 60 && gate === "pending"; i++) {
    await sleep(500);
    const text = await onScreen();
    if (/ClassLab is invite-only/.test(text)) gate = "refused";
    else if (!(await page.locator('input[type="password"]').count()) && /skip story|Let's gooo|Tricky Ones/i.test(text)) gate = "in";
  }
  const loginName = "the teacher signed in through AuthGate and passed whoami on staging";
  if (gate === "in") report(true, loginName, `${TEST_EMAIL}, whoami HTTP ${whoami.at(-1) ?? "?"}`);
  else await fail(loginName, gate === "refused"
    ? `whoami refused ${TEST_EMAIL} (HTTP ${whoami.at(-1) ?? "?"}): ADMIN_EMAILS did not reach the API, or resolveTeacher could not write the teachers row (see the [api] lines above)`
    : `not in the lesson after 30 s (whoami: ${whoami.join(",") || "never called"}; page errors: ${errs.slice(0, 2).join(" | ") || "none"})`, "login");
  if (gate !== "in") throw new Error("login");

  // A lesson opened for the first time shows its storyboard onboarding
  // (onboarding.ts, RoboOnboardingOverlay) once its row has loaded, which can
  // be a beat AFTER the rail is on screen, and a cold vite compiles the
  // workspace on first request. So: wait for the workspace, then give the
  // overlay a few seconds to show, and skip it if it does. A lesson without a
  // deck shows the plain intro card and its "Let's gooo" button instead.
  const skip = () => page.getByText(/skip story/i).first();
  const intro = () => page.getByRole("button", { name: /Let's gooo/i });
  const settle = async () => {
    await Promise.race([
      skip().waitFor({ state: "visible", timeout: 60000 }),
      intro().waitFor({ state: "visible", timeout: 60000 }),
      page.getByText("Lab", { exact: true }).first().waitFor({ state: "visible", timeout: 60000 }),
    ]).catch(() => {});
    for (let i = 0; i < 12; i++) {
      for (const el of [skip(), intro()]) {
        if (await el.isVisible().catch(() => false)) {
          await el.click({ timeout: 5000 }).catch(() => {});
          await el.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
          return;
        }
      }
      await sleep(500);
    }
  };
  // On a story step the rail lists every step (SproutSidebar.tsx tocItems);
  // a tile's onClick selects it, locked or not, and the step opens on its
  // beats. "The Bench" is the workspace tab that shows the trainer for the
  // current step (ProjectWorkspacePage.tsx: isMathPuzzle → TrainerStage).
  const openBench = async (stepRe) => {
    await settle();
    const tile = page.getByRole("button", { name: stepRe }).filter({ visible: true }).first();
    // The overlay can open under the first try; close it and try once more.
    try { await tile.click({ timeout: 10000 }); }
    catch { await settle(); await tile.click({ timeout: 10000 }); }
    await sleep(800);
    await page.getByText("Lab", { exact: true }).filter({ visible: true }).first().click({ timeout: 8000 });
    await sleep(1500);
  };
  const clickText = (re) => page.getByText(re).filter({ visible: true }).first().click({ timeout: 8000 });

  // ── 6. lesson two's bench (tricky-ones: allowDraw, beforeAfter) ─────────
  let benchWhy = "";
  try { await openBench(/Tricky Ones/i); } catch (e) { benchWhy = why(e); }
  const cv = page.locator('canvas[width="200"]').first();
  await cv.waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
  const benchUp = (await cv.count()) > 0;
  const benchName = "lesson two's drawing bench is on screen";
  if (benchUp) report(true, benchName, "The Tricky Ones, The Bench tab, drawing canvas found");
  else await fail(benchName, benchWhy || "no drawing canvas after selecting The Tricky Ones and The Bench", "bench");
  if (!benchUp) throw new Error("bench");

  // beforeAfter (TrainerStage.tsx:559): the "Add to" buttons stay locked
  // until the tray has run once, and the tray needs a trained model. So:
  // TRAIN, run the tray, let the cards finish ("Testing…" goes away), then
  // check the lock line is gone before drawing.
  let unlocked = false, unlockWhy = "";
  try {
    await clickText(/^⚡ TRAIN$/);
    await page.getByText(/^TRAINED ✓$/).first().waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
    await clickText(/^Run the tray →$/);
    await sleep(600);
    await page.getByText(/^Testing…$/).first().waitFor({ state: "hidden", timeout: 30000 }).catch(() => {});
    await sleep(600);
    unlocked = (await page.getByText(/Run the tray first, for a before/).count()) === 0;
    if (!unlocked) unlockWhy = "the before-lock line is still on screen after TRAIN and Run the tray";
  } catch (e) { unlockWhy = why(e); }
  const unlockName = "one tray run unlocks drawing on the bench (beforeAfter)";
  if (unlocked) report(true, unlockName, "TRAIN, Run the tray, lock gone");
  else await fail(unlockName, unlockWhy, "unlock");
  if (!unlocked) throw new Error("unlock");

  const doodle = async (kind) => {
    await cv.scrollIntoViewIfNeeded();
    const b = await cv.boundingBox(); if (!b) return false;
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.32;
    await page.mouse.move(cx, cy - r); await page.mouse.down();
    if (kind % 2 === 0) for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r; await page.mouse.move(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, { steps: 3 }); }
    else for (let i = 0; i <= 20; i++) { const t = (i / 20) * Math.PI * 2; await page.mouse.move(cx + Math.cos(t) * r * 0.8, cy + Math.sin(t) * r * 0.8, { steps: 2 }); }
    await page.mouse.up(); await sleep(150); return true;
  };
  // One card into each of the first two buckets (rocket, robot). The button
  // is disabled until the canvas has ink, so it is checked after the doodle.
  let added = 0, addWhy = "";
  for (let i = 0; i < 2 && !addWhy; i++) {
    if (!(await doodle(i))) { addWhy = "the drawing canvas has no box"; break; }
    const add = page.getByRole("button", { name: /^Add to / }).nth(i);
    if (!(await add.isEnabled().catch(() => false))) { addWhy = `"Add to" button ${i + 1} stayed disabled after a drawing`; break; }
    await add.click({ timeout: 5000 }); added++; await sleep(400);
  }

  // ── 7. the save: PUT /api/state/<L2> carries the drawings ───────────────
  // addAiStudioDrawing → the store's 500 ms debounce → saveProject →
  // apiSaveState (store.ts). Thirty seconds is generous on purpose.
  let put = null;
  for (let i = 0; i < 60 && !put; i++) { await sleep(500); put = stateCalls.find((c) => c.method === "PUT" && c.path === `/api/state/${L2}` && c.reqBody?.state?.aiStudioDrawings?.length >= 1); }
  const putName = "drawing saves aiStudioDrawings through PUT /api/state/<lesson two>";
  if (put && put.status < 300) report(true, putName, `${put.reqBody.state.aiStudioDrawings.length} card(s), HTTP ${put.status}`);
  else await fail(putName, put ? `the PUT came back HTTP ${put.status}: ${JSON.stringify(put.resBody ?? null).slice(0, 200)}` : `${added} card(s) added${addWhy ? ", " + addWhy : ""}; no PUT with drawings in 30 s (calls: ${JSON.stringify(stateCalls.map((c) => `${c.method} ${c.path} ${c.status}`))})`, "put");
  {
    const { data, error } = await sb.from("project_states").select("state").eq("user_id", uid).eq("project_id", L2).maybeSingle();
    const n = data?.state?.aiStudioDrawings?.length ?? 0;
    const rowName = "the staging row for lesson two carries the drawings";
    if (!error && n >= 1) report(true, rowName, `${n} card(s) in project_states.state.aiStudioDrawings`);
    else await fail(rowName, error ? error.message : `${n} card(s) in project_states.state.aiStudioDrawings`, "row");
  }

  // ── 8. the carry: opening lesson four lists the account's rows ──────────
  // Local rows are dropped on this navigation (see the init script), so
  // from here on the drawings can only arrive from staging.
  await page.evaluate(() => sessionStorage.setItem("__dropLocalRows", "1"));
  stateCalls.length = 0;
  await page.goto(`${BASE}/projects/${L4}`);
  let list = null;
  for (let i = 0; i < 60 && !list; i++) { await sleep(500); list = stateCalls.find((c) => c.method === "GET" && c.path === "/api/state"); }
  const rows = list?.resBody?.projectStates ?? [];
  const l2row = rows.find((r) => r.project_id === L2);
  const carried = l2row?.state?.aiStudioDrawings?.length ?? 0;
  const listName = "lesson four makes loadBlipCarry's one GET /api/state, and it returns lesson two's drawings";
  if (list && list.status === 200 && carried >= 1) report(true, listName, `HTTP ${list.status}, ${rows.length} row(s), lesson two: ${carried} card(s)`);
  else await fail(listName, list ? `HTTP ${list.status}, ${rows.length} row(s), lesson two: ${carried} card(s)` : `no GET /api/state in 30 s (calls: ${JSON.stringify(stateCalls.map((c) => `${c.method} ${c.path} ${c.status}`))})`, "list");

  // ── 9. the finale bench sorts with the carried cards ────────────────────
  // crew-ready has carryDrawings: true (blip-l4-new-eyes.json), and the
  // rail lets a teacher select it directly, so this is a hard check.
  let finaleWhy = "";
  try { await openBench(/Crew-Ready/i); } catch (e) { finaleWhy = why(e); }
  await page.getByText(/Sorting with \d+ cards? you drew/).first().waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
  const chip = (await onScreen()).match(/Sorting with (\d+) cards? you drew/);
  const finaleName = "the finale bench (Crew-Ready) sorts with the carried cards";
  if (chip && Number(chip[1]) >= 1) report(true, finaleName, `${chip[0]}, with the local rows dropped first, so they came from staging`);
  else await fail(finaleName, finaleWhy || 'no "Sorting with N cards you drew" line on the Crew-Ready bench', "finale");

  // ── 10. the /play path, when given a token ──────────────────────────────
  if (STUDENT_TOKEN) {
    const kid = await browser.newPage({ viewport: { width: 1440, height: 980 } });
    const playCalls = [];
    kid.on("response", (r) => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/play/progress")) playCalls.push(`${r.request().method()} ${u.pathname}${u.search} ${r.status()}`); });
    await kid.goto(`${BASE}/play/${STUDENT_TOKEN}`);
    await sleep(8000);
    await kid.goto(`${BASE}/projects/${L4}`);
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
  if (!results.some((r) => r.ok === false)) await fail("run completed", why(e), "crash");
} finally {
  await cleanup();
}
const failed = results.filter((r) => r.ok === false).length;
console.log(failed ? `\n${failed} FAILED` : "\nALL STAGING CARRY CHECKS PASS (skips listed above)");
process.exit(failed ? 1 : 0);
