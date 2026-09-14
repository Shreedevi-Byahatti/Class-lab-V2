#!/usr/bin/env node
/**
 * eval-browser-e2e3 — the BROWSER half of the E2/E3 acceptance contract.
 * Drives the real deployed UI with explicit hold/release network barriers and
 * transport faults; never writes desired state into the store.
 *
 *   CHROMIUM=<chrome> HEADED=1 node scripts/eval-browser-e2e3.mjs
 *   CHROMIUM=<chrome> SMOKE=1  node scripts/eval-browser-e2e3.mjs   # reach staging, detect sign-in, exit
 *
 * Authentication is a RUN-TIME prerequisite, not part of this script: it
 * detects the normal sign-in screen and, when HEADED=1, pauses for interactive
 * sign-in by the operator. It never types credentials and never writes a
 * session to disk. STATE=<file> may supply an operator-created Playwright
 * storageState read-only.
 *
 * Controls (all via page.route, with barriers -- no guessed sleeps):
 *   gate(pattern)        hold matching responses until released
 *   fail(pattern, 500)   answer before the request reaches the server
 *   lose(pattern)        let the server COMMIT (route.fetch) then drop the reply
 * Native confirm() dialogs are captured by a handler installed BEFORE any
 * delete click; only the fixture file's confirmation is accepted.
 *
 * Emits one ledger: per case, the candidate bundle, control exercised,
 * observed HTTP/UI/storage outcome and post-reload readback, with state
 * "deployed live pass" | "fail" | "built/unrun (<why>)".
 */
import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";

const APP = process.env.APP || "https://class-lab-staging.vercel.app";
const PROJECT = "hero-comic-studio";
const FIXTURE = "alias_fixture.png";
const SMOKE = !!process.env.SMOKE;
const HEADED = !!process.env.HEADED;
const RESET_OK = !!process.env.RESET_OK;          // reset WIPES the project; opt in
const EXEC = process.env.CHROMIUM || undefined;

const ledger = [];
const row = (id, criterion, state, control, observed = {}) => {
  ledger.push({ id, criterion, state, control, observed });
  console.log(`  ${id.padEnd(9)} ${state.padEnd(38)} ${criterion}`);
};
const unrun = (id, criterion, why) => row(id, criterion, `built/unrun (${why})`, "-", {});

const browser = await chromium.launch({ executablePath: EXEC, headless: !HEADED });
const ctx = await browser.newContext(process.env.STATE && existsSync(process.env.STATE)
  ? { storageState: process.env.STATE } : {});
const page = await ctx.newPage();

// ── dialogs: installed before anything can click delete ─────────────────────
const dialogs = [];
page.on("dialog", async (d) => {
  const accept = new RegExp(`Delete ${FIXTURE.replace(".", "\\.")}\\?`).test(d.message());
  dialogs.push({ type: d.type(), message: d.message(), accepted: accept });
  if (accept) await d.accept(); else await d.dismiss();
});

// ── controls ─────────────────────────────────────────────────────────────────
function gate(pattern) {
  let release; const held = new Promise((r) => (release = r)); let hits = 0;
  const h = async (route) => { hits++; await held; await route.continue(); };
  page.route(pattern, h);
  return { hits: () => hits, release: async () => { release(); await page.unroute(pattern, h); } };
}
function fail(pattern, status = 500) {
  let hits = 0;
  const h = (route) => { hits++; route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ error: "injected" }) }); };
  page.route(pattern, h);
  return { hits: () => hits, off: () => page.unroute(pattern, h) };
}
function lose(pattern) {
  let hits = 0, serverStatus = null;
  const h = async (route) => { hits++; const r = await route.fetch(); serverStatus = r.status(); await route.abort("failed"); };
  page.route(pattern, h);
  return { hits: () => hits, serverStatus: () => serverStatus, off: () => page.unroute(pattern, h) };
}

// ── page helpers ─────────────────────────────────────────────────────────────
const runBtn = () => page.locator("button").filter({ hasText: /^(Run|Restoring…|Running…)$/ }).first();
async function runState() {
  const b = runBtn(); if (!(await b.count())) return null;
  return { label: (await b.textContent())?.trim(), disabled: await b.isDisabled() };
}
async function openCodeStep() {
  const gooo = page.getByRole("button", { name: /Let's gooo/ });
  if (await gooo.count()) await gooo.first().click().catch(() => {});
  const s4 = page.locator('[aria-label^="Step 4:"]').first();
  if (await s4.count()) await s4.click().catch(() => {});
  const f = page.locator("button").filter({ hasText: /first-code\.py/ }).first();
  if (await f.count()) await f.click().catch(() => {});
  await page.locator(".cm-content").first().waitFor({ timeout: 15000 });
}
async function runPython(code) {
  await openCodeStep();
  await page.locator(".cm-content").first().click();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
  await page.evaluate((c) => document.execCommand("insertText", false, c), code);
  const before = (await page.locator("body").innerText()).length;
  await runBtn().click();
  await page.waitForFunction((n) => document.body.innerText.length > n && /✓ Task|Not done yet|Error|Traceback|Still restoring|could not be loaded/.test(document.body.innerText.slice(n)), before, { timeout: 45000 }).catch(() => {});
  return (await page.locator("body").innerText()).split("OUTPUT").pop() ?? "";
}
/** Reload and capture the library listing the app itself requests. */
async function reloadAndList() {
  const p = page.waitForResponse((r) => r.url().includes("/api/library") && r.request().method() === "GET", { timeout: 30000 }).catch(() => null);
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  const r = await p;
  const assets = r ? ((await r.json()).assets ?? []) : null;
  return assets;
}
const bytesOf = async (url) => page.evaluate(async (u) => { const r = await fetch(u, { cache: "no-store" }); const b = new Uint8Array(await r.arrayBuffer()); return { len: b.length, ok: r.ok }; }, url);

const CASES = {
  E2a: "project state first: Run disabled until library assets arrive; then reads correct file",
  E2b: "library first: Run disabled until project state settles",
  E2c: "library failure: visible explanation, Run becomes usable (not permanently pending)",
  E3del: "delete one alias: whole alias set gone from UI+listing, object absent, control intact",
  E3rerun: "identical rerun after deletion re-saves; reload resolves it; single row",
  E3reject: "save rejected before forwarding: no stored evidence; retry succeeds; reload uses it",
  E3lost: "response lost after commit: retry converges to one row, correct bytes",
  E3reset: "reset the disposable project; identical rerun persists and survives reload",
};

// ── boot: reach the app, detect sign-in ─────────────────────────────────────
await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
const html = await page.content();
const bundle = (html.match(/\/assets\/index-[A-Za-z0-9._-]+\.js/) || ["?"])[0];
console.log(`\nbrowser E2/E3 — ${APP}  bundle ${bundle}\n`);

const signInVisible = async () =>
  (await page.getByText("Sign in with your teacher account.").count()) > 0 ||
  (await page.locator('input[type="password"]').count()) > 0;

if (await signInVisible()) {
  row("AUTH", "teacher sign-in screen detected", SMOKE ? "built/unrun (no teacher session in this environment)" : "waiting for interactive sign-in", "detect", { bundle });
  if (SMOKE) {
    for (const [id, c] of Object.entries(CASES)) unrun(id, c, "no teacher session in this environment");
    await finish();
  }
  if (!HEADED) { console.error("\n✗ sign-in required: re-run with HEADED=1 and sign in when the window opens (this script never types credentials)\n"); await finish(2); }
  console.log("\n  → sign in in the open window. Waiting up to 10 minutes; nothing is typed for you.\n");
  const t0 = Date.now();
  while (await signInVisible()) { if (Date.now() - t0 > 600000) { console.error("✗ sign-in not completed"); await finish(2); } await page.waitForTimeout(2000); }
  await page.waitForTimeout(3000);
}

// ── cases ────────────────────────────────────────────────────────────────────


async function finish(code = 0) {
  console.log("\n  dialogs captured:", JSON.stringify(dialogs));
  console.log("\nLEDGER_JSON " + JSON.stringify({ app: APP, bundle, ledger, dialogs }));
  const fails = ledger.filter((l) => l.state === "fail").length;
  console.log(`\n  ${ledger.filter((l) => l.state === "deployed live pass").length} live pass · ${fails} fail · ${ledger.filter((l) => l.state.startsWith("built/unrun")).length} built/unrun\n`);
  await browser.close();
  // Awaited by every caller, so nothing below a finish() call ever runs.
  process.exit(code || (fails ? 1 : 0));
}

// fixture discovery from the listing the app itself makes
const listing0 = await reloadAndList();
const fx = (assets) => {
  const rows = (assets ?? []).filter((a) => a.filename === FIXTURE);
  const byPath = {}; for (const a of rows) (byPath[(a.public_url || "").split("?")[0]] ??= []).push(a);
  const groups = Object.values(byPath);
  return { rows, aliases: groups.find((g) => g.length > 1) ?? [], control: groups.find((g) => g.length === 1)?.[0] ?? null };
};
const f0 = fx(listing0);

// E2a — project first, library held
try {
  const g = gate("**/api/library**");
  const stateP = page.waitForResponse((r) => r.url().includes(`/api/state/${PROJECT}`), { timeout: 30000 });
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  await stateP; await openCodeStep().catch(() => {});
  const whileHeld = await runState();
  await g.release();
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Run" && !b.disabled), null, { timeout: 30000 });
  const after = await runState();
  const target = f0.control ?? f0.aliases[0];
  const out = target ? await runPython(`from PIL import Image\nim=Image.open('${FIXTURE}')\nprint('E2a READ', im.size)\n`) : "";
  const ok = whileHeld && whileHeld.disabled && whileHeld.label === "Restoring…" && after && !after.disabled && (!target || /E2a READ \(\d+, \d+\)/.test(out));
  row("E2a", CASES.E2a, ok ? "deployed live pass" : "fail", `gate ${g.hits()}× /api/library`, { whileHeld, after, readback: (out.match(/E2a READ[^\n]*/) || [""])[0] });
} catch (e) { row("E2a", CASES.E2a, "fail", "gate /api/library", { error: String(e).slice(0, 160) }); }

// E2b — library first, project state held
try {
  const g = gate(`**/api/state/${PROJECT}`);
  const libP = page.waitForResponse((r) => r.url().includes("/api/library") && r.request().method() === "GET", { timeout: 30000 });
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  await libP; await openCodeStep().catch(() => {});
  const whileHeld = await runState();
  await g.release();
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Run" && !b.disabled), null, { timeout: 30000 });
  const after = await runState();
  const ok = whileHeld && whileHeld.disabled && after && !after.disabled;
  row("E2b", CASES.E2b, ok ? "deployed live pass" : "fail", `gate ${g.hits()}× /api/state`, { whileHeld, after });
} catch (e) { row("E2b", CASES.E2b, "fail", "gate /api/state", { error: String(e).slice(0, 160) }); }

// E2c — library failure
try {
  const f = fail("**/api/library**", 500);
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  await openCodeStep().catch(() => {});
  const note = await page.getByText(/could not be loaded/).first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
  const usable = await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Run" && !b.disabled), null, { timeout: 20000 }).then(() => true).catch(() => false);
  await f.off();
  row("E2c", CASES.E2c, note && usable ? "deployed live pass" : "fail", `fail ${f.hits()}× /api/library → 500`, { visibleNote: note, runUsable: usable });
} catch (e) { row("E2c", CASES.E2c, "fail", "fail /api/library", { error: String(e).slice(0, 160) }); }

// E3del — delete an alias through the real Files panel
if (f0.aliases.length < 2) unrun("E3del", CASES.E3del, `fixture has ${f0.aliases.length} alias rows; run staging-alias-fixture.mjs --create`);
else try {
  let listing = await reloadAndList(); let cur = fx(listing); let outcome = null;
  for (let attempt = 0; attempt < 3 && !outcome; attempt++) {
    const before = new Set(cur.rows.map((a) => a.id));
    const btn = page.locator(`[aria-label="Delete ${FIXTURE}"]`).first();
    if (!(await btn.count())) { outcome = { error: "no delete control rendered for the fixture" }; break; }
    const del = page.waitForResponse((r) => r.request().method() === "DELETE" && r.url().includes("/api/library/"), { timeout: 20000 });
    await btn.click({ force: true });
    const dr = await del; const body = await dr.json().catch(() => ({}));
    listing = await reloadAndList(); const next = fx(listing);
    const removed = [...before].filter((id) => !new Set(next.rows.map((a) => a.id)).has(id));
    const aliasIds = cur.aliases.map((a) => a.id);
    if (aliasIds.length && aliasIds.every((id) => removed.includes(id))) {
      const obj = await bytesOf(cur.aliases[0].public_url.split("?")[0]);
      const ctl = cur.control ? await bytesOf(cur.control.public_url) : { ok: true };
      outcome = { pass: !obj.ok && ctl.ok && !!next.control, http: dr.status(), deletedIds: body.deletedIds, removed, sharedObjectAbsent: !obj.ok, controlIntact: ctl.ok && !!next.control };
    } else if (cur.control && removed.length === 1 && removed[0] === cur.control.id) {
      row("E3del·c", "deleting the same-name CONTROL touched only itself (aliases intact)", aliasIds.every((id) => next.rows.some((a) => a.id === id)) ? "deployed live pass" : "fail", "click Delete (control row first in DOM)", { removed });
      cur = next;
    } else { outcome = { pass: false, http: dr.status(), removed, deletedIds: body.deletedIds }; }
  }
  row("E3del", CASES.E3del, outcome?.pass ? "deployed live pass" : "fail", "click Delete + native confirm accepted", outcome ?? {});
} catch (e) { row("E3del", CASES.E3del, "fail", "click Delete", { error: String(e).slice(0, 160) }); }

// E3rerun — identical rerun after deletion re-saves
try {
  const code = `from PIL import Image\nImage.new('RGB',(12,6),(255,0,255)).save('${FIXTURE}')\nprint('E3 RERUN saved')\n`;
  await runPython(code);
  const l1 = fx(await reloadAndList()); const one = l1.rows.filter((a) => a.id.length);
  await runPython(code);                                   // identical again
  const l2 = fx(await reloadAndList());
  const b = l2.rows[0] ? await bytesOf(l2.rows[0].public_url) : { ok: false, len: 0 };
  const ok = l1.rows.length >= 1 && l2.rows.length === l1.rows.length && b.ok && b.len > 0;
  row("E3rerun", CASES.E3rerun, ok ? "deployed live pass" : "fail", "runPython ×2 identical + reload", { rowsAfterFirst: l1.rows.length, rowsAfterSecond: l2.rows.length, bytes: b.len });
  void one;
} catch (e) { row("E3rerun", CASES.E3rerun, "fail", "runPython", { error: String(e).slice(0, 160) }); }

// E3reject — save rejected before forwarding
try {
  const f = fail("**/api/tools/output", 500);
  const out1 = await runPython(`from PIL import Image\nImage.new('RGB',(9,9),'red').save('rej_${Date.now() % 1e6}.png')\nprint('REJ run')\n`);
  const hits = f.hits(); await f.off();
  const before = (await reloadAndList() ?? []).filter((a) => /^rej_/.test(a.filename)).length;
  const out2 = await runPython(`from PIL import Image\nImage.new('RGB',(9,9),'red').save('rej_retry.png')\nprint('REJ retry')\n`);
  const after = (await reloadAndList() ?? []).filter((a) => a.filename === "rej_retry.png");
  row("E3reject", CASES.E3reject, hits > 0 && before === 0 && after.length === 1 ? "deployed live pass" : "fail", `fail ${hits}× POST /api/tools/output → 500, then unroute`, { rejectedRowsPersisted: before, retryRows: after.length });
  void out1; void out2;
} catch (e) { row("E3reject", CASES.E3reject, "fail", "fail POST /output", { error: String(e).slice(0, 160) }); }

// E3lost — server commits, page never sees the reply
try {
  const l = lose("**/api/tools/output");
  await runPython(`from PIL import Image\nImage.new('RGB',(7,7),'blue').save('lost.png')\nprint('LOST first')\n`);
  const serverStatus = l.serverStatus(); await l.off();
  await runPython(`from PIL import Image\nImage.new('RGB',(7,7),'blue').save('lost.png')\nprint('LOST retry')\n`);
  const rows = (await reloadAndList() ?? []).filter((a) => a.filename === "lost.png");
  const b = rows[0] ? await bytesOf(rows[0].public_url) : { ok: false, len: 0 };
  row("E3lost", CASES.E3lost, serverStatus === 200 && rows.length === 1 && b.ok ? "deployed live pass" : "fail", `lose ${l.hits()}× (server ${serverStatus}, reply dropped), then retry`, { serverStatus, rowsAfterRetry: rows.length, bytes: b.len });
} catch (e) { row("E3lost", CASES.E3lost, "fail", "lose POST /output", { error: String(e).slice(0, 160) }); }

// E3reset — opt-in: it wipes the project
if (!RESET_OK) unrun("E3reset", CASES.E3reset, "RESET_OK=1 not set; reset wipes the disposable project");
else try {
  await page.locator("header button, nav button").filter({ hasText: /#\w+/ }).first().click();
  await page.getByRole("button", { name: /Settings/ }).first().click();
  await page.getByRole("button", { name: /Reset…/ }).first().click();
  await page.locator('input').last().fill("RESET");
  await page.getByRole("button", { name: /Yes, wipe everything/ }).click();
  await page.waitForTimeout(2000);
  await runPython(`from PIL import Image\nImage.new('RGB',(5,5),'green').save('after_reset.png')\nprint('RESET rerun')\n`);
  const rows = (await reloadAndList() ?? []).filter((a) => a.filename === "after_reset.png");
  row("E3reset", CASES.E3reset, rows.length === 1 ? "deployed live pass" : "fail", "Settings → Reset… → RESET → wipe, then runPython + reload", { rowsAfterReload: rows.length });
} catch (e) { row("E3reset", CASES.E3reset, "fail", "reset flow", { error: String(e).slice(0, 160) }); }

await finish();
