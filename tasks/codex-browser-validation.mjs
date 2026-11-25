#!/usr/bin/env node
/**
 * eval-browser-e2e3 — the BROWSER half of the E2/E3 acceptance contract.
 * Drives the real deployed UI with explicit hold/release network barriers and
 * transport faults; never writes desired state into the store.
 *
 *   CHROMIUM=<chrome> HEADED=1 node scripts/eval-browser-e2e3.mjs
 *   CHROMIUM=<chrome> SMOKE=1  node scripts/eval-browser-e2e3.mjs   # reach staging, detect sign-in, exit
 *
 * Authentication is a RUN-TIME prerequisite: the script detects the normal
 * sign-in screen and, under HEADED=1, pauses for interactive sign-in. It never
 * types credentials and never persists a session. STATE=<file> may supply an
 * operator-created Playwright storageState, read-only.
 *
 * Discipline (each was a review finding against the first draft):
 *  - every case allocates a UNIQUE name from a run nonce and keeps the SAME
 *    program, name and bytes across failure and retry -- recovery of THAT
 *    identity is what is under test;
 *  - every verdict comes from lib/e2e3-predicates.mjs, where the review's
 *    counterexamples are shown to be rejected (eval-e2e3-predicates.mjs);
 *  - controls are awaited on install, required to have intercepted, and
 *    released in `finally`, so a fault cannot leak into the next case;
 *  - runPython requires a per-run marker in the output and FAILS on timeout,
 *    so stale accumulated console text can never satisfy a result;
 *  - the alias to delete is chosen from OBSERVABLE UI metadata (the rendered
 *    image's natural size), not DOM order, and UI removal is asserted BEFORE
 *    any reload could hide broken client reconciliation.
 */
import { chromium } from "/Users/suneetjagdev/class-lab/.claude/worktrees/student-output/node_modules/playwright/index.mjs";
import { existsSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { artifactMatches, pngInfo, delVerdict, rerunVerdict, lostVerdict, rejectVerdict, e2Verdict, e2FailureVerdict, resetVerdict } from "/Users/suneetjagdev/class-lab/.claude/worktrees/student-output/scripts/lib/e2e3-predicates.mjs";

const APP = process.env.APP || "https://class-lab-staging.vercel.app";
const PROJECT = "hero-comic-studio";
const ROOM=process.env.ROOM==='1';
const STATE_PATH=ROOM?'/api/rooms/bf24c223-c2db-4e72-970f-e2b59617e1db/me/progress':`/api/state/${PROJECT}`;
const FIXTURE = "alias_fixture.png";
const SMOKE = !!process.env.SMOKE, HEADED = !!process.env.HEADED, RESET_OK = !!process.env.RESET_OK;
const NONCE = randomBytes(3).toString("hex");
const uname = (c) => `${c}_${NONCE}.png`;                 // unique per case, per run

const CASES = {
  E2a: "project state first: Run disabled until library arrives; exact known-file readback after release",
  E2b: "library first: Run disabled until project state settles",
  E2c: "library failure: visible explanation, Run becomes usable",
  E3del: "delete one ALIAS (chosen by rendered size): set gone immediately from UI, listing and object; control state as expected",
  E3rerun: "observed deletion of a unique artifact, then IDENTICAL rerun re-saves it; single row; decoded + Python reopen after reload",
  E3reject: "save rejected before forwarding; IDENTICAL retry of the same name saves once with correct bytes",
  E3lost: "server commits, reply dropped; IDENTICAL retry converges to one correct row",
  E3reset: "save, reset in-app WITHOUT navigation, IDENTICAL rerun, reload: one correct row",
};
const ledger = [];
const record = (id, state, control, observed = {}) => { ledger.push({ id, criterion: CASES[id] ?? id, state, control, observed }); console.log(`  ${id.padEnd(8)} ${state.padEnd(40)} ${CASES[id] ?? id}`, JSON.stringify(observed)); };
const unrun = (id, why, control = "-") => record(id, `built/unrun (${why})`, control);

if (APP !== "https://class-lab-staging.vercel.app") throw new Error("Staging only");
const browser = await chromium.connectOverCDP('http://127.0.0.1:9237');
const ctx = browser.contexts()[0] || await browser.newContext();
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', e => console.log('PAGEERROR',e.message));
// ── dialogs: installed before anything can click delete; fixture + this run's names only
const dialogs = [];
page.on("dialog", async (d) => {
  const ok = new RegExp(`Delete (${FIXTURE.replace(".", "\\.")}|\\w+_${NONCE}\\.png)\\?`).test(d.message());
  dialogs.push({ type: d.type(), message: d.message(), accepted: ok });
  if (ok) await d.accept(); else await d.dismiss();
});

// ── controls: awaited on install, tracked, released in finally ───────────────
const live = new Set();
async function gate(pattern) {
  let release; const held = new Promise((r) => (release = r)); let hits = 0;
  const h = async (route) => { hits++; await held; try { await route.continue(); } catch(e) { if (!/already handled|closed|disposed/.test(String(e))) throw e; } };
  await page.route(pattern, h);
  const c = { hits: () => hits, release: async () => { release(); await page.unroute(pattern, h).catch(() => {}); live.delete(c); } };
  live.add(c); return c;
}
async function fail(pattern, status = 500) {
  let hits = 0;
  const h = (route) => { hits++; route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ error: "injected" }) }); };
  await page.route(pattern, h);
  const c = { hits: () => hits, release: async () => { await page.unroute(pattern, h).catch(() => {}); live.delete(c); } };
  live.add(c); return c;
}
async function lose(pattern) {
  let hits = 0, serverStatus = null;
  const h = async (route) => { hits++; const r = await route.fetch(); serverStatus = r.status(); await route.abort("failed"); };
  await page.route(pattern, h);
  const c = { hits: () => hits, serverStatus: () => serverStatus, release: async () => { await page.unroute(pattern, h).catch(() => {}); live.delete(c); } };
  live.add(c); return c;
}
const releaseAll = async () => { for (const c of [...live]) await c.release(); };

// ── page helpers ─────────────────────────────────────────────────────────────
const runBtn = () => page.locator("button").filter({ hasText: /^(Run|Restoring…|Running…)$/ }).first();
async function runState() { const b = runBtn(); if (!(await b.count())) return null; return { label: (await b.textContent())?.trim(), disabled: await b.isDisabled() }; }
async function openCodeStep() {
  const intro=page.getByRole('button',{name:"Let's gooo →",exact:true});
  if(await intro.isVisible()) await intro.click();
  await page.getByRole('button',{name:'Step 4: Run your first code, then edit it ▶️✏️',exact:true}).waitFor({timeout:30000});
  await page.getByRole('button',{name:'Step 4: Run your first code, then edit it ▶️✏️',exact:true}).click();
  const tryIt=page.getByRole('button',{name:"Let's try! →",exact:true});
  if (await tryIt.isVisible()) await tryIt.click();
  else await page.getByRole('button',{name:/^(○ |● )?first-code\.py$/}).first().click();
  await page.locator('.cm-content').first().waitFor({timeout:15000});
}
async function runPython(code,caseId) {
  const mark=`MK-${NONCE}-${caseId}-${Date.now()}`;
  await openCodeStep();
  await page.locator('.cm-content').first().fill(`${code}\nprint('${mark}')\n`);
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.trim()==='Run'&&!b.disabled),null,{timeout:45000});
  await runBtn().click();
  await page.waitForFunction(m=>Array.from(document.querySelectorAll('pre')).some(p=>p.textContent.includes(m)),mark,{timeout:90000});
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.trim()==='Run'&&!b.disabled),null,{timeout:90000});
  const output=await page.locator('pre').filter({hasText:mark}).last().innerText();
  return output.split('\n').map(l=>l.trim()).filter(l=>l&&!l.includes(mark)).join('\n');
}
async function reloadAndList() {
  const p = page.waitForResponse((r) => r.url().includes("/api/library") && r.request().method() === "GET", { timeout: 30000 }).catch(() => null);
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  const r = await p; return r ? ((await r.json()).assets ?? []) : null;
}
const fetchBytes = async (url) => Buffer.from(await page.evaluate(async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Array.from(new Uint8Array(await r.arrayBuffer())); }, url));
// Storage listing is authoritative for deletion; a cached public GET is not.
async function storedObjectPresent(publicURL){
 const u=new URL(publicURL);
 if(u.host!=='wbtxcesxuabjuykhqljc.supabase.co')throw new Error('Not staging storage');
 const path=u.pathname.split('/object/public/class-lab/')[1];
 if(!path)throw new Error('Unexpected storage URL');
 const cut=path.lastIndexOf('/'),prefix=path.slice(0,cut),name=path.slice(cut+1);
 const e={};for(const l of readFileSync('/Users/suneetjagdev/class-lab/.env.staging','utf8').split('\n')){const m=l.match(/^([A-Z_]+)=(.*)$/);if(m)e[m[1]]=m[2].trim().replace(/^["']|["']$/g,'');}
 if(new URL(e.STAGING_SUPABASE_URL).host!==u.host)throw new Error('Staging environment mismatch');
 const r=await fetch(`${e.STAGING_SUPABASE_URL}/storage/v1/object/list/class-lab`,{method:'POST',headers:{apikey:e.STAGING_SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${e.STAGING_SUPABASE_SERVICE_ROLE_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({prefix,search:name,limit:100})});
 if(!r.ok)throw new Error(`Storage listing HTTP ${r.status}`);
 return (await r.json()).some(o=>o.name===name&&o.id);
}
const rowsNamed = (assets, name) => (assets ?? []).filter((a) => a.filename === name);
/** Save a known artifact through the real Run path and return its expected identity. */
async function saveKnown(caseId, name, w, h, rgb) {
  const code = `from PIL import Image\nImage.new('RGB',(${w},${h}),(${rgb.join(",")})).save('${name}')`;
  await runPython(code, caseId);
  const rows = rowsNamed(await reloadAndList(), name);
  const blob = rows[0] ? await fetchBytes(rows[0].public_url) : Buffer.alloc(0);
  return { code, rows, expected: { width: w, height: h, sha256: pngInfo(blob).ok ? pngInfo(blob).sha256 : undefined }, blob };
}
const readbackCode = (name) => `from PIL import Image\nim=Image.open('${name}')\nprint('READ', im.size, im.getpixel((0,0)))`;
const expectRead = (w, h, [r, g, b]) => `READ (${w}, ${h}) (${r}, ${g}, ${b})`;

async function finish(code = 0) {
  await releaseAll();
  const cases = ledger.filter((l) => l.id in CASES);
  const n = (s) => cases.filter((l) => l.state.startsWith(s)).length;
  console.log("\n  dialogs captured:", JSON.stringify(dialogs));
  console.log("\nLEDGER_JSON " + JSON.stringify({ app: APP, bundle, nonce: NONCE, ledger, dialogs }));
  console.log(`\n  cases: ${n("deployed live pass")} live pass · ${n("fail")} fail · ${n("built/unrun")} built/unrun   (AUTH is a precondition row, not a case)\n`);
  process.exit(code || (n("fail") ? 1 : 0)); // browser server survives runner exit
}

// ── boot ─────────────────────────────────────────────────────────────────────
await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
const bundle = ((await page.content()).match(/\/assets\/index-[A-Za-z0-9._-]+\.js/) || ["?"])[0];
console.log(`\nbrowser E2/E3 — ${APP}  bundle ${bundle}  run ${NONCE}\n`);
const signInVisible = async () => (await page.getByText("Sign in with your teacher account.").count()) > 0 || (await page.locator('input[type="password"]').count()) > 0;
if (await signInVisible()) {
  record("AUTH", SMOKE ? "built/unrun (no teacher session in this environment)" : "waiting for interactive sign-in", "detect sign-in screen", { bundle });
  if (SMOKE) { for (const id of Object.keys(CASES)) unrun(id, "no teacher session in this environment"); await finish(); }
  if (!HEADED) { console.error("\n✗ sign-in required: re-run with HEADED=1 and sign in when the window opens (nothing is typed for you)\n"); await finish(2); }
  console.log("\n  → sign in in the open window (10-minute cap; nothing is typed for you)\n");
  const t0 = Date.now(); while (await signInVisible()) { if (Date.now() - t0 > 600000) { console.error("✗ sign-in not completed"); await finish(2); } await page.waitForTimeout(2000); }
  await page.waitForTimeout(3000);
} else record("AUTH", "session present", "detect sign-in screen", { bundle });

if(ROOM){
 await page.goto(`${APP}/rooms`,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/Codex Output Validation — Staging/}).click();
 await page.getByRole('button',{name:'🚪 Leave room',exact:true}).waitFor({timeout:20000});
 console.log('CONTEXT teacher room, state endpoint',STATE_PATH);
}
// ── E2a: project first, library held; exact known-file readback ─────────────
if (!process.env.CASE || process.env.CASE.split(",").includes("E2a")) {
try {
  const known = await saveKnown("E2a", uname("e2a"), 12, 6, [255, 0, 255]);
  const g = await gate("**/api/library**");
  const stateDone = page.waitForResponse((r) => r.url().includes(STATE_PATH), { timeout: 30000 }).then(() => true).catch(() => false);
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  const otherCompleted = await stateDone; await openCodeStep().catch(() => {});
  const whileHeld = await runState(); const heldHits = g.hits();
  await g.release();
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Run" && !b.disabled), null, { timeout: 30000 }).catch(() => {});
  const after = await runState();
  const readback = await runPython(readbackCode(uname("e2a")), "E2a").catch((e) => `ERR ${e.message.slice(0, 80)}`);
  const v = e2Verdict({ heldHits, otherCompleted, whileHeld, after, readback, expectedReadback: expectRead(12, 6, [255, 0, 255]) });
  record("E2a", v.ok ? "deployed live pass" : "fail", `gate /api/library (${heldHits} held) while /api/state completed`, { whileHeld, after, readback, why: v.why, savedRows: known.rows.length });
} catch (e) { record("E2a", "fail", "gate /api/library", { error: String(e).slice(0, 200) }); } finally { await releaseAll(); }

}
// ── E2b: library first, project state held ──────────────────────────────────
if (!process.env.CASE || process.env.CASE.split(",").includes("E2b")) {
try {
  const g = await gate(`**${STATE_PATH}`);
  const libDone = page.waitForResponse((r) => r.url().includes("/api/library") && r.request().method() === "GET", { timeout: 30000 }).then(() => true).catch(() => false);
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" });
  const otherCompleted = await libDone; await openCodeStep().catch(() => {});
  const whileHeld = await runState(); const heldHits = g.hits();
  await g.release();
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Run" && !b.disabled), null, { timeout: 30000 }).catch(() => {});
  const after = await runState();
  const v = e2Verdict({ heldHits, otherCompleted, whileHeld, after });
  record("E2b", v.ok ? "deployed live pass" : "fail", `gate /api/state (${heldHits} held) while /api/library completed`, { whileHeld, after, why: v.why });
} catch (e) { record("E2b", "fail", "gate /api/state", { error: String(e).slice(0, 200) }); } finally { await releaseAll(); }

}
// ── E2c: library failure ─────────────────────────────────────────────────────
if (!process.env.CASE || process.env.CASE.split(",").includes("E2c")) {
try {
  const f = await fail("**/api/library**", 500);
  await page.goto(`${APP}/projects/${PROJECT}`, { waitUntil: "domcontentloaded" }); await openCodeStep().catch(() => {});
  const visibleNote = await page.getByText(/could not be loaded/).first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
  const runUsable = await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Run" && !b.disabled), null, { timeout: 20000 }).then(() => true).catch(() => false);
  const hits = f.hits(); await f.release();
  const v = e2FailureVerdict({ interceptedHits: hits, visibleNote, runUsable });
  record("E2c", v.ok ? "deployed live pass" : "fail", `fail /api/library → 500 (${hits} intercepted)`, { visibleNote, runUsable, why: v.why });
} catch (e) { record("E2c", "fail", "fail /api/library", { error: String(e).slice(0, 200) }); } finally { await releaseAll(); }

}
// ── E3del: choose an ALIAS by its rendered size, delete, assert immediately ──
if (!process.env.CASE || process.env.CASE.split(",").includes("E3del")) {
try {
  const listing = await reloadAndList(); const fixtureRows = rowsNamed(listing, FIXTURE);
  const byPath = {}; for (const a of fixtureRows) (byPath[(a.public_url || "").split("?")[0]] ??= []).push(a);
  const aliasGroup = Object.values(byPath).find((g) => g.length > 1) ?? []; const control = Object.values(byPath).find((g) => g.length === 1)?.[0] ?? null;
  if (aliasGroup.length < 2) { unrun("E3del", `fixture has ${aliasGroup.length} alias rows; run fixture:alias --create`); }
  else {
    const aliasDims = pngInfo(await fetchBytes(aliasGroup[0].public_url)); // observable identity of the alias object
    // classify each rendered row by the natural size of the image it shows
    const delBtns = page.locator(`[aria-label="Delete ${FIXTURE}"]`); const n = await delBtns.count();
    let targetIdx = -1;
    for (let i = 0; i < n && targetIdx < 0; i++) {
      const rowEl = delBtns.nth(i).locator('..');
      await rowEl.getByRole('button',{name:FIXTURE,exact:true}).click();
      const preview=page.getByRole('img',{name:FIXTURE,exact:true});
      await preview.waitFor({timeout:15000});
      await page.waitForFunction(name=>Array.from(document.images).some(im=>im.alt===name&&im.complete&&im.naturalWidth>0),FIXTURE,{timeout:20000});
      const dims=await preview.evaluate(im=>({w:im.naturalWidth,h:im.naturalHeight}));
      await page.getByRole('button',{name:'Close',exact:true}).click();
      if (dims && dims.w === aliasDims.width && dims.h === aliasDims.height) targetIdx = i;
    }
    if (targetIdx < 0) { unrun("E3del", "could not identify an alias row from rendered image size", "classify rows by natural image size"); }
    else {
      const before = await delBtns.count(); const dialogsBefore = dialogs.length;
      const delP = page.waitForResponse((r) => r.request().method() === "DELETE" && r.url().includes("/api/library/"), { timeout: 20000 });
      await delBtns.nth(targetIdx).click({ force: true });
      const dr = await delP; const body = await dr.json().catch(() => ({}));
      await page.waitForTimeout(500);
      const after = await page.locator(`[aria-label="Delete ${FIXTURE}"]`).count();     // BEFORE any reload
      const next = rowsNamed(await reloadAndList(), FIXTURE);
      const sharedObj = await storedObjectPresent(aliasGroup[0].public_url);
      const ctlObj = control ? await storedObjectPresent(control.public_url) : false;
      const v = delVerdict({ dialogAccepted: dialogs.slice(dialogsBefore).some((d) => d.accepted), http: dr.status(), aliasIds: aliasGroup.map((a) => a.id), deletedIds: body.deletedIds, removedFromListing: fixtureRows.map((a) => a.id).filter((id) => !next.some((r) => r.id === id)), uiDeleteButtonsBefore: before, uiDeleteButtonsAfter: after, sharedObjectPresent: sharedObj, controlId: control?.id, controlDeletedEarlier: false, controlObjectPresent: ctlObj, nextRows: next });
      record("E3del", v.ok ? "deployed live pass" : "fail", `click Delete on row #${targetIdx} (rendered ${aliasDims.width}×${aliasDims.height}) + native confirm`, { http: dr.status(), deletedIds: body.deletedIds, uiBefore: before, uiAfter: after, why: v.why });
    }
  }
} catch (e) { record("E3del", "fail", "click Delete", { error: String(e).slice(0, 200) }); }

}
// ── E3rerun: observed deletion of a UNIQUE artifact, then identical rerun ────
if (!process.env.CASE || process.env.CASE.split(",").includes("E3rerun")) {
try {
  const name = uname("rerun"), w = 12, h = 6, rgb = [255, 0, 255];
  const k = await saveKnown("E3rerun", name, w, h, rgb);
  let deletionEstablished = false;
  if (k.rows.length === 1) {
    const btn = page.locator(`[aria-label="Delete ${name}"]`).first();
    if (await btn.count()) {
      const delP = page.waitForResponse((r) => r.request().method() === "DELETE" && r.url().includes("/api/library/"), { timeout: 20000 });
      await btn.click({ force: true }); const dr = await delP;
      deletionEstablished = dr.status() === 200 && rowsNamed(await reloadAndList(), name).length === 0;
    }
  }
  await runPython(k.code, "E3rerun");                               // IDENTICAL program, name, bytes
  const rows = rowsNamed(await reloadAndList(), name);
  const blob = rows[0] ? await fetchBytes(rows[0].public_url) : Buffer.alloc(0);
  const pythonReadback = await runPython(readbackCode(name), "E3rerun").catch((e) => `ERR ${e.message.slice(0, 60)}`);
  const v = rerunVerdict({ deletionEstablished, name, rowsForName: rows.length, blob, expected: k.expected, pythonReadback, expectedReadback: expectRead(w, h, rgb) });
  record("E3rerun", v.unrun ? "built/unrun (prerequisite deletion not established)" : v.ok ? "deployed live pass" : "fail", "save → observed UI delete → identical rerun → reload", { deletionEstablished, rows: rows.length, pythonReadback, why: v.why });
} catch (e) { record("E3rerun", "fail", "save/delete/rerun", { error: String(e).slice(0, 200) }); }

}
// ── E3reject: rejected before forwarding, IDENTICAL retry of the same name ──
if (!process.env.CASE || process.env.CASE.split(",").includes("E3reject")) {
try {
  const name = uname("reject"), w = 9, h = 9, rgb = [255, 0, 0];
  const code = `from PIL import Image\nImage.new('RGB',(${w},${h}),(${rgb.join(",")})).save('${name}')`;
  const f = await fail("**/api/tools/output", 500);
  await runPython(code, "E3reject").catch(() => {});
  const hits = f.hits(); await f.release();
  const rowsAfterRejection = rowsNamed(await reloadAndList(), name).length;
  await runPython(code, "E3reject");                                  // SAME program, SAME name
  const rows = rowsNamed(await reloadAndList(), name);
  const blob = rows[0] ? await fetchBytes(rows[0].public_url) : Buffer.alloc(0);
  const pythonReadback=await runPython(readbackCode(name),'E3reject-read');
  if(pythonReadback!==expectRead(w,h,rgb)) throw new Error('Wrong Python readback '+pythonReadback);
  const v = rejectVerdict({ interceptedHits: hits, rowsAfterRejection, rowsAfterRetry: rows.length, blob, expected: { width: w, height: h } });
  record("E3reject", v.ok ? "deployed live pass" : "fail", `fail POST /api/tools/output → 500 (${hits} intercepted), then identical retry`, { rowsAfterRejection, rowsAfterRetry: rows.length, why: v.why });
} catch (e) { record("E3reject", "fail", "fail POST /output", { error: String(e).slice(0, 200) }); } finally { await releaseAll(); }

}
// ── E3lost: server commits, reply dropped, IDENTICAL retry ──────────────────
if (!process.env.CASE || process.env.CASE.split(",").includes("E3lost")) {
try {
  const name = uname("lost"), w = 7, h = 7, rgb = [0, 0, 255];
  const code = `from PIL import Image\nImage.new('RGB',(${w},${h}),(${rgb.join(",")})).save('${name}')`;
  const l = await lose("**/api/tools/output");
  await runPython(code, "E3lost").catch(() => {});
  const hits = l.hits(), serverStatus = l.serverStatus(); await l.release();
  await runPython(code, "E3lost");                                    // SAME program, SAME name
  const rows = rowsNamed(await reloadAndList(), name);
  const blob = rows[0] ? await fetchBytes(rows[0].public_url) : Buffer.alloc(0);
  const pythonReadback=await runPython(readbackCode(name),'E3lost-read');
  if(pythonReadback!==expectRead(w,h,rgb)) throw new Error('Wrong Python readback '+pythonReadback);
  const v = lostVerdict({ interceptedHits: hits, serverStatus, rowsForName: rows.length, blob, expected: { width: w, height: h } });
  record("E3lost", v.ok ? "deployed live pass" : "fail", `route.fetch then abort (server ${serverStatus}, ${hits} intercepted), then identical retry`, { serverStatus, rows: rows.length, why: v.why });
} catch (e) { record("E3lost", "fail", "lose POST /output", { error: String(e).slice(0, 200) }); } finally { await releaseAll(); }

}
// ── E3reset: save, reset IN-APP without navigation, identical rerun ─────────
if (!RESET_OK) unrun("E3reset", "RESET_OK=1 not set; reset wipes the disposable project");
else try {
  const name = uname("reset"), w = 5, h = 5, rgb = [0, 128, 0];
  const k = await saveKnown("E3reset", name, w, h, rgb); const savedBeforeReset = k.rows.length === 1;
  await runPython(k.code, 'E3reset-prime'); // ensure file is present in THIS interpreter before reset
  const urlBefore = page.url();
  let navigatedDuringReset=false;
  const onNav=frame=>{if(frame===page.mainFrame()) navigatedDuringReset=true;};
  page.on('framenavigated',onNav);
  await page.locator("header button, nav button").filter({ hasText: /#\w+/ }).first().click();
  await page.getByRole("button", { name: /Settings/ }).first().click();
  await page.getByRole("button", { name: /Reset…/ }).first().click();
  await page.locator('[role="dialog"] input, input').last().fill("RESET");
  await page.getByRole("button", { name: /Yes, wipe everything/ }).click();
  await page.waitForTimeout(1500);
  // Observed IN-APP, before any reload: the URL did not change (no navigation,
  // so the interpreter singleton kept the file) and the Output folder no longer
  // renders the artifact's row. The first draft evaluated `null` into an empty
  // list here and was therefore always true -- a false pass.
  const outputRowsAfterWipe = await page.locator(`[aria-label="Delete ${name}"]`).count();
  page.off('framenavigated',onNav);
  const resetObservedWithoutNavigation = !navigatedDuringReset && page.url() === urlBefore && outputRowsAfterWipe === 0;
  await runPython(k.code, "E3reset");                                 // interpreter singleton kept the file; IDENTICAL rerun
  const rows = rowsNamed(await reloadAndList(), name);
  const blob = rows[0] ? await fetchBytes(rows[0].public_url) : Buffer.alloc(0);
  const pythonReadback = await runPython(readbackCode(name), "E3reset").catch((e) => `ERR ${e.message.slice(0, 60)}`);
  const v = resetVerdict({ savedBeforeReset, resetObservedWithoutNavigation, rowsAfterReload: rows.length, blob, expected: k.expected, pythonReadback, expectedReadback: expectRead(w, h, rgb) });
  record("E3reset", v.ok ? "deployed live pass" : "fail", "save → Settings/Reset…/RESET/wipe (no navigation) → identical rerun → reload", { savedBeforeReset, rows: rows.length, pythonReadback, why: v.why });
} catch (e) { record("E3reset", "fail", "reset flow", { error: String(e).slice(0, 200) }); }

await finish();
