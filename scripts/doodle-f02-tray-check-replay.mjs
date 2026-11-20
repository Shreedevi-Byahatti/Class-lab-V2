#!/usr/bin/env node
/**
 * doodle-f02-tray-check-replay: QA finding F-02, played the way it was found.
 *
 * Lesson 2 "Draw teaching cards": 3 circles and ONE TRIANGLE go in the Circle
 * tray, 4 triangles in the Triangle tray. Then "Check before you teach":
 *
 *   before the fix  "All right" on both trays passed with the triangle still
 *                   in Circle (QA screenshots D-030, D-032, D-033, D-034);
 *   after the fix   the step cannot reach "Both trays checked" until the child
 *                   names that card Triangle and it moves, the old card stays
 *                   in the record (retired, with the name it had), and the
 *                   teacher's board record reports the correction.
 *
 * Offline: the bench preview (/preview-doodle.html) with no API and no
 * database. A fresh headless browser context, so no learner's storage is used.
 *     pnpm -F @class-lab/client exec vite --port 5191 --strictPort
 *     PORT=5191 SHOTS=<dir> node scripts/doodle-f02-tray-check-replay.mjs
 * Exit 0 = the fix holds; 1 = a check failed (or the bug reproduced).
 */
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("needs Playwright: pnpm browsers:install"); process.exit(2); }

const PORT = process.env.PORT || "5191";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const BASE = `http://localhost:${PORT}/preview-doodle.html`;
const SHOTS = process.env.SHOTS;

let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`); if (!ok) failures++; };

const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
const wins = [];
page.on("console", (m) => { const t = m.text(); if (t.startsWith("WIN ")) wins.push(t.slice(4)); });

const open = async (step) => { await page.goto(`${BASE}?step=${step}`, { waitUntil: "domcontentloaded", timeout: 60000 }); await page.getByTestId("doodle-bench").waitFor({ timeout: 30000 }); };
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const btn = (re) => page.getByRole("button", { name: re });
async function stroke(testId, pts) {
  const box = await page.getByTestId(testId).locator("canvas").boundingBox();
  const at = ([x, y]) => [box.x + x * box.width, box.y + y * box.height];
  const [x0, y0] = at(pts[0]);
  await page.mouse.move(x0, y0); await page.mouse.down();
  for (const p of pts.slice(1)) { const [x, y] = at(p); await page.mouse.move(x, y, { steps: 4 }); }
  await page.mouse.up(); await page.waitForTimeout(60);
}
const circlePts = (cx = 0.5, cy = 0.5, r = 0.3, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const trianglePts = (cx = 0.5, cy = 0.55, r = 0.32, rot = -Math.PI / 2) => Array.from({ length: 4 }, (_, i) => { const a = rot + (i / 3) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const ledgerL2 = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("preview-doodle-ledgers") ?? "{}")["doodle-l2-teach-it"]);
// the store's write to localStorage is throttled (store.ts persist), so wait for it
const boardLines = async (done = (l) => !!l) => {
  let lines = null;
  for (let i = 0; i < 24; i++) {
    lines = await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) {
        try { const v = JSON.parse(localStorage.getItem(k)); const r = v?.state?.projects?.["doodle-l2-teach-it"]?.boardRecords?.["look-at-your-trays"]; if (r) return r.lines; } catch { /* not ours */ }
      }
      return null;
    });
    if (done(lines)) return lines;
    await page.waitForTimeout(250);
  }
  return lines;
};

// ── S4: the child's mistake, made the way Ava made it ──────────────────────
await open("draw-teaching-cards");
await btn("reset ledger").click();
await open("draw-teaching-cards");
for (const pts of [circlePts(0.5, 0.5, 0.3), circlePts(0.52, 0.48, 0.22), circlePts(0.45, 0.5, 0.33), trianglePts(0.5, 0.56, 0.3)]) { await stroke("doodle-pad", pts); await btn(/Put it in the Circle tray/).click(); }
for (const pts of [trianglePts(), trianglePts(0.5, 0.55, 0.26, -Math.PI / 2 + 0.2), trianglePts(0.5, 0.56, 0.34, -Math.PI / 2 - 0.15), trianglePts(0.48, 0.55, 0.24)]) { await stroke("doodle-pad", pts); await btn(/Put it in the Triangle tray/).click(); }
await page.waitForTimeout(200);
check("S4 setup: 4 + 4 saved, one triangle in the Circle tray", wins.includes("draw-teaching-cards"));

// ── S5: Check before you teach ─────────────────────────────────────────────
await open("look-at-your-trays");
const inTray = (id) => page.getByTestId(`doodle-review-${id}`).getByTestId("doodle-review-card");
const prompt = () => page.locator(".play-prompt h2").innerText();
await shot("f02-01-trays-with-triangle-in-circle");

if (await page.getByTestId("doodle-review-ok-circle").count()) {
  // the build before the fix: the tray-level stamp
  await page.getByTestId("doodle-review-ok-circle").click();
  await page.getByTestId("doodle-review-ok-triangle").click();
  await page.waitForTimeout(250);
  await shot("f02-02-before-fix-both-trays-checked");
  const passed = wins.includes("look-at-your-trays") && /Both trays checked/.test(await prompt());
  check("F-02: a triangle in Circle must not pass the tray check", !passed, passed ? "REPRODUCED: 'All right' passed it" : "");
} else {
  check("no tray-level 'All right' stamp", (await btn(/All right/).count()) === 0);
  const say = async (card, ans) => { await card.click(); await page.getByTestId(`doodle-review-say-${ans}`).click(); await page.waitForTimeout(150); };
  const namedIn = async (id) => page.getByTestId(`doodle-review-${id}`).locator('[data-testid="doodle-review-card"][data-checked="1"]').count();
  const events = async () => ((await ledgerL2()).trayChecks ?? []).filter((e) => e.taskId === "look-at-your-trays");
  const reloadStep = async () => { await page.reload({ waitUntil: "domcontentloaded" }); await page.getByTestId("doodle-bench").waitFor({ timeout: 30000 }); await page.waitForTimeout(200); };

  // every Circle card called Circle, the triangle too
  for (let i = 0; i < 4; i++) await say(inTray("circle").nth(i), "circle");
  const look = page.getByTestId("doodle-review-look-again");
  check("calling the triangle Circle is sent back to look again", (await look.count()) === 1, (await look.count()) ? await look.innerText() : "no look-again");
  await shot("f02-03-look-again-on-triangle");
  await page.getByTestId("doodle-review-close").click();
  await say(inTray("triangle").nth(0), "triangle");
  await say(inTray("triangle").nth(1), "triangle");
  const triId = (await events()).find((e) => e.kind === "name" && e.result === "look-again")?.cardId;
  check("the first wrong name is a saved event on the card's id", !!triId && (await events()).some((e) => e.kind === "name" && e.cardId === triId && e.answer === "circle" && e.result === "look-again"));

  // ── close/reload in the middle of the step ──
  await reloadStep();
  check("reload mid-step: named cards stay named (3 of 4 Circle, 2 of 4 Triangle)", (await namedIn("circle")) === 3 && (await namedIn("triangle")) === 2, `${await namedIn("circle")} / ${await namedIn("triangle")}`);
  check("reload mid-step: the first wrong name is still saved", (await events()).filter((e) => e.kind === "name" && e.cardId === triId && e.result === "look-again").length === 1);
  check("reload mid-step: not done", !/Both trays checked/.test(await prompt()));
  await shot("f02-04-after-reload-mid-step");
  await say(inTray("triangle").nth(2), "triangle");
  await say(inTray("triangle").nth(3), "triangle");
  check("not done with the triangle still in Circle", !/Both trays checked/.test(await prompt()), await prompt());

  // ── the child names it Triangle: it moves; Undo reverses the move only ──
  await say(inTray("circle").nth(3), "triangle");
  check("named Triangle, the card moves", (await inTray("circle").count()) === 3 && (await inTray("triangle").count()) === 5);
  const beforeUndo = await events();
  await page.getByTestId("doodle-review-undo").click(); await page.waitForTimeout(200);
  const afterUndo = await events();
  check("Undo puts the card back in Circle, not named", (await inTray("circle").count()) === 4 && (await inTray("triangle").count()) === 4 && (await namedIn("circle")) === 3);
  check("Undo is saved as its own event; no earlier event changed", afterUndo.length === beforeUndo.length + 1 && afterUndo.at(-1).kind === "undo" && JSON.stringify(afterUndo.slice(0, -1)) === JSON.stringify(beforeUndo));
  await reloadStep();
  check("reload after Undo: the restored card is still not named", (await inTray("circle").count()) === 4 && (await namedIn("circle")) === 3);
  await say(inTray("circle").nth(3), "circle");
  check("the restored triangle still cannot be called Circle", (await page.getByTestId("doodle-review-look-again").count()) === 1);
  await page.getByTestId("doodle-review-say-triangle").click(); await page.waitForTimeout(200);
  check("still not done: the Circle tray is short", !/Both trays checked/.test(await prompt()));
  await shot("f02-05-moved-circle-tray-short");

  // a triangle drawn for the short Circle tray is refused; a circle is taken
  await stroke("doodle-review-pad", trianglePts(0.5, 0.56, 0.3));
  await btn(/Put it in the/).click(); await page.waitForTimeout(150);
  check("a triangle drawn for the Circle tray is refused", (await inTray("circle").count()) === 3 && (await page.getByTestId("doodle-review-pad-note").count()) === 1);
  await page.getByRole("button", { name: /Clear/ }).first().click();
  await stroke("doodle-review-pad", circlePts(0.5, 0.5, 0.28));
  await btn(/Put it in the/).click(); await page.waitForTimeout(250);
  check("Both trays checked only after the move and a full Circle tray", wins.includes("look-at-your-trays") && /Both trays checked/.test(await prompt()), await prompt());
  await shot("f02-06-both-trays-checked-after-correction");

  // the record
  const l = await ledgerL2();
  const train = l.cards.filter((c) => c.drawnAs === "train");
  const tri = train.find((c) => c.id === triId);
  check("history kept: the triangle's first card is retired, still named Circle", !!tri?.retiredAt && tri.intendedClassId === "circle");
  check("the correction is a new live card with the same picture, named Triangle", train.some((c) => !c.retiredAt && c.intendedClassId === "triangle" && c.b64 === tri?.b64));
  check("live trays: 4 Circle + 5 Triangle", train.filter((c) => !c.retiredAt && c.intendedClassId === "circle").length === 4 && train.filter((c) => !c.retiredAt && c.intendedClassId === "triangle").length === 5);
  const audit = (l.audits ?? []).filter((x) => x.taskId === "look-at-your-trays").at(-1);
  check("an audit row in the old shape saves the counts (9 checked, 1 moved, 0 out, no dataset)", !!audit && audit.checked === 9 && audit.moved === 1 && audit.out === 0 && audit.datasetId === null, JSON.stringify(audit));
  const lines = await boardLines((l) => !!l && !l.some((x) => /Not finished yet/.test(x)));
  console.log("      board record:", JSON.stringify(lines));
  check("board record is the finished one", !!lines && !lines.some((x) => /Not finished yet/.test(x)));
  check("board record reports the move", !!lines?.some((x) => /moved from Circle to Triangle/.test(x)));
  check("board record keeps the first decision", !!lines?.some((x) => /first said 'Circle' then looked again/.test(x)));
  check("board record names the card drawn on the pad", !!lines?.some((x) => /Drew 1 more for the Circle tray/.test(x)));

  // ── revisit the finished step ──
  await reloadStep();
  check("revisit after finishing: both trays still checked, nothing unchecked", /Both trays checked/.test(await prompt()) && (await namedIn("circle")) === 4 && (await namedIn("triangle")) === 5);
  await shot("f02-07-revisit-finished");

  // Teach uses the corrected trays
  await open("teach-it");
  await page.getByTestId("doodle-teach").click(); await page.waitForTimeout(400);
  const t = await ledgerL2();
  const ds = t.datasetVersions[t.datasetVersions.length - 1];
  check("Teach: the retired card is not taught", !!ds && !ds.cardIds.includes(triId));
  check("Teach: the moved picture is taught as Triangle", !!ds && Object.entries(ds.labels).some(([id, lab]) => lab === "triangle" && t.cards.find((c) => c.id === id)?.b64 === tri?.b64));

  // ── an OLDER client saved this ledger: it drops trayChecks, keeps cards + audits ──
  await page.evaluate(() => { const m = JSON.parse(sessionStorage.getItem("preview-doodle-ledgers")); delete m["doodle-l2-teach-it"].trayChecks; sessionStorage.setItem("preview-doodle-ledgers", JSON.stringify(m)); });
  await open("look-at-your-trays");
  check("after an old-client save: shown as checked earlier, not unchecked", (await page.getByTestId("doodle-review-earlier").count()) === 1 && (await namedIn("circle")) === 4 && (await namedIn("triangle")) === 5 && /Both trays checked/.test(await prompt()));
  check("after an old-client save: the correction is still in the cards", (await inTray("circle").count()) === 4 && (await inTray("triangle").count()) === 5);
  await shot("f02-08-after-old-client-save");

  // ── worse: the old client's save came from a stale copy, so the triangle is
  //    un-retired (old merge: local card wins) and back in the Circle tray ──
  await page.evaluate((id) => { const m = JSON.parse(sessionStorage.getItem("preview-doodle-ledgers")); const c = m["doodle-l2-teach-it"].cards.find((x) => x.id === id); delete c.retiredAt; sessionStorage.setItem("preview-doodle-ledgers", JSON.stringify(m)); }, triId);
  await open("look-at-your-trays");
  check("stale old save: the triangle back in Circle is NOT shown as checked", (await inTray("circle").count()) === 5 && (await namedIn("circle")) === 4 && !/Both trays checked/.test(await prompt()));
  await shot("f02-09-stale-old-save-triangle-needs-naming");
  const back = inTray("circle").nth(3);
  await say(back, "circle");
  check("stale old save: it still cannot be called Circle", (await page.getByTestId("doodle-review-look-again").count()) === 1);
  await page.getByTestId("doodle-review-say-triangle").click(); await page.waitForTimeout(250);
  check("stale old save: named Triangle, it moves and the step is checked again", (await inTray("circle").count()) === 4 && /Both trays checked/.test(await prompt()));

  // ── a step finished before this version (no events, no audit), marked done ──
  await page.waitForTimeout(1500); // the store's throttled write lands first, so it cannot overwrite the edit below
  await page.evaluate(() => {
    const m = JSON.parse(sessionStorage.getItem("preview-doodle-ledgers")); m["doodle-l2-teach-it"].audits = []; delete m["doodle-l2-teach-it"].trayChecks; sessionStorage.setItem("preview-doodle-ledgers", JSON.stringify(m));
    for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)); const p = v?.state?.projects?.["doodle-l2-teach-it"]; if (p) { p.completedTaskIds = [...new Set([...(p.completedTaskIds ?? []), "look-at-your-trays"])]; localStorage.setItem(k, JSON.stringify(v)); } } catch { /* not ours */ } }
  });
  await open("look-at-your-trays");
  check("legacy completed step: shown as checked earlier, not newly unchecked", (await page.getByTestId("doodle-review-earlier").count()) === 1 && /Both trays checked/.test(await prompt()),
    `earlier=${await page.getByTestId("doodle-review-earlier").count()} prompt=${await prompt()} named=${await namedIn("circle")}/${await inTray("circle").count()}, ${await namedIn("triangle")}/${await inTray("triangle").count()}`);
  await shot("f02-10-legacy-completed-step");
  // control: the same ledger, step NOT complete → the child names the cards
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)); const p = v?.state?.projects?.["doodle-l2-teach-it"]; if (p) { p.completedTaskIds = (p.completedTaskIds ?? []).filter((x) => x !== "look-at-your-trays"); localStorage.setItem(k, JSON.stringify(v)); } } catch { /* not ours */ } } });
  await open("look-at-your-trays");
  check("control: not complete and nothing saved → cards to name (no false 'earlier')", (await page.getByTestId("doodle-review-earlier").count()) === 0 && (await namedIn("circle")) === 0);

  // ── taught cards cannot be moved from here (Teach already used them) ──
  await inTray("circle").nth(0).click();
  check("a taught card opens read-only: no move or take-out", (await page.getByTestId("doodle-review-say-out").count()) === 0 && (await page.getByText(/taught already/).count()) === 1);
  await page.getByTestId("doodle-review-close").click();

  // ── a fresh lesson: a take-out is counted as out, not as a move ──
  await open("draw-teaching-cards");
  await btn("reset ledger").click();
  await open("draw-teaching-cards");
  for (const pts of [circlePts(0.5, 0.5, 0.3), circlePts(0.52, 0.48, 0.22), circlePts(0.45, 0.5, 0.33), circlePts(0.55, 0.52, 0.2)]) { await stroke("doodle-pad", pts); await btn(/Put it in the Circle tray/).click(); }
  for (const pts of [trianglePts(), trianglePts(0.5, 0.55, 0.26, -Math.PI / 2 + 0.2), trianglePts(0.5, 0.56, 0.34, -Math.PI / 2 - 0.15), trianglePts(0.48, 0.55, 0.24)]) { await stroke("doodle-pad", pts); await btn(/Put it in the Triangle tray/).click(); }
  await open("look-at-your-trays");
  await inTray("circle").nth(0).click();
  await page.getByTestId("doodle-review-say-out").click(); await page.waitForTimeout(120);
  if (await page.getByTestId("doodle-review-look-again").count()) { await page.getByTestId("doodle-review-say-out").click(); await page.waitForTimeout(150); }
  await stroke("doodle-review-pad", circlePts(0.5, 0.5, 0.27));
  await btn(/Put it in the/).click(); await page.waitForTimeout(200);
  for (const k of ["circle", "triangle"]) { const n = await inTray(k).count(); for (let i = 0; i < n; i++) if ((await inTray(k).nth(i).getAttribute("data-checked")) !== "1") await say(inTray(k).nth(i), k); }
  await page.waitForTimeout(300);
  const outAudit = ((await ledgerL2()).audits ?? []).filter((x) => x.taskId === "look-at-your-trays").at(-1);
  check("take-out: step done and the audit counts 1 out, 0 moved", /Both trays checked/.test(await prompt()) && outAudit?.out === 1 && outAudit?.moved === 0, JSON.stringify(outAudit));
}

check("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
