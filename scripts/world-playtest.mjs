#!/usr/bin/env node
/**
 * world-playtest — plays Teach the Machine Lesson 7 in the REAL workspace
 * (offline: ?bypass=on, dummy .env.local) and asserts the live loop:
 *   two `when a checked drawing is …` rules → GO → Check my code traces both
 *   stacks → a real drawing → real guess → a PERSON confirms → the programmed
 *   world reacts → Neither emits nothing.
 *
 * MANUAL tool: needs the client dev server on PORT (default 5186) and
 * Playwright's Chromium.  pnpm playtest:world
 * Uses the DEV-only hooks: window.__loadWs (AppLabPanel), window.__selectTask
 * and window.__doodleSeed (ProjectWorkspacePage).
 */
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("world-playtest needs Playwright: pnpm browsers:install"); process.exit(2); }
const PORT = process.env.PORT || "5186";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const SHOTS = process.env.SHOTS;

let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) failures++; };

const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await ctx.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 200)));
const consoleLog = [];
page.on("console", (m) => consoleLog.push(`${m.type()}: ${m.text().slice(0, 140)}`));
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}.png` }); };

const rule = (label, world, action, y) => ({ type: "doodle_when_checked", x: 20, y, fields: { LABEL: label }, inputs: { DO: { block: { type: "world_open", fields: { WORLD: world }, next: { block: { type: "world_play", fields: { ACTION: action } } } } } } });
const PROGRAM_A = { blocks: { languageVersion: 0, blocks: [rule("circle", "ocean", "fish-swim", 20)] } };
const PROGRAM_AB = { blocks: { languageVersion: 0, blocks: [rule("circle", "ocean", "fish-swim", 20), rule("triangle", "space", "rocket-launch", 240)] } };

async function openStep(taskId) {
  await page.goto(`http://localhost:${PORT}/projects/doodle-l7-make-it-do?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  // On a lesson's FIRST visit the story deck fades in a moment AFTER the page
  // is ready, so a one-shot "is there a Skip?" check could race it and lose:
  // the deck then sat over the next click and the run timed out (flaky, seen
  // 3 of 4 runs under load). Wait for it briefly; a seen deck simply is absent.
  const skip = page.getByRole("button", { name: /skip/i }).first();
  await skip.waitFor({ state: "visible", timeout: 5000 }).then(() => skip.click()).catch(() => {});
  await page.evaluate(() => window.__doodleSeed());
  await page.evaluate((id) => window.__selectTask(id), taskId);
  await page.waitForTimeout(400);
  // the BlockLab pseudo-tab hosts the panel + the world stage
  const tab = page.getByRole("button", { name: /BlockLab/ }).or(page.getByText(/BlockLab/).first());
  if (await tab.count()) await tab.first().click().catch(() => {});
  await page.waitForFunction(() => typeof window.__loadWs === "function", null, { timeout: 30000 });
  await page.waitForTimeout(500); // the per-step load (and the seeded hat) lands ~60ms after mount
}
async function waitTrace(sel, label) {
  try { await page.waitForSelector(sel, { timeout: 8000 }); return true; }
  catch {
    console.log(`     [${label}] traces:`, (await traces()).join(" | ") || "(none)");
    console.log(`     [${label}] listening:`, await page.locator("[data-listening]").getAttribute("data-listening"));
    console.log(`     [${label}] blocks:`, await page.evaluate(() => window.__ws.getAllBlocks(false).map((b) => `${b.type}${b.getFieldValue("LABEL") ? ":" + b.getFieldValue("LABEL") : ""}`).join(",")));
    console.log(`     [${label}] console:`, consoleLog.slice(-10).join(" | "));
    return false;
  }
}
async function load(program) { const n = await page.evaluate((p) => window.__loadWs(p), program); await page.waitForTimeout(200); return n; }
// the BlockLab panel's own ▶️ (the header has another button named Play)
const go = async () => {
  await page.locator('button[aria-label="Play"]').filter({ hasText: "▶️" }).first().click();
  try { await page.waitForSelector('[data-listening="1"]', { timeout: 10000 }); }
  catch (e) { console.log("     console:", consoleLog.slice(-12).join(" | ")); throw e; }
};
const settle = () => page.waitForSelector('[data-busy="0"]', { timeout: 8000 });
const traces = () => page.locator("[data-trace]").evaluateAll((els) => els.map((e) => e.getAttribute("data-trace")));
async function stroke(testId, pts) {
  // The pad now lives in the RIGHT RAIL with the rest of the world stage (the
  // arrangement Hawkeye and World Cup use), so it can sit below the rail's fold.
  // boundingBox() reports scroll-adjusted coordinates, so without this the mouse
  // moved to a point outside the viewport and the stroke never reached the pad.
  const pad = page.getByTestId(testId).locator("canvas");
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  const at = ([x, y]) => [box.x + x * box.width, box.y + y * box.height];
  const [x0, y0] = at(pts[0]); await page.mouse.move(x0, y0); await page.mouse.down();
  for (const p of pts.slice(1)) { const [x, y] = at(p); await page.mouse.move(x, y, { steps: 4 }); }
  await page.mouse.up(); await page.waitForTimeout(60);
}
const circlePts = (cx = 0.5, cy = 0.5, r = 0.3, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const zigzagPts = [[0.1, 0.6], [0.25, 0.3], [0.4, 0.6], [0.55, 0.3], [0.7, 0.6], [0.85, 0.3]];

// ── step 4: one rule, one code check ─────────────────────────────────────
await openStep("build-response-one");
check("L7: the world stage mounts in the right rail", (await page.locator("[data-world]").count()) === 1);
const seeded = await page.evaluate(() => window.__ws.getAllBlocks(false).map((b) => b.type).join(","));
check("L7: the workspace starts with ONE seeded hat and nothing else", seeded === "doodle_when_checked", `blocks: ${seeded || "(none)"}`);
check("L7: a code check before GO is refused", await (async () => { await page.getByTestId("codecheck-circle").click(); return /GO first/.test(await page.locator("body").innerText()); })());
const n1 = await load(PROGRAM_A);
check("L7: a one-rule program loads (3 blocks)", n1 === 3, `${n1} blocks`);
await go();
check("L7: after GO the stage is listening", (await page.locator('[data-listening="1"]').count()) === 1);
await page.getByTestId("codecheck-circle").click();
await page.waitForSelector('[data-trace="codecheck:circle:ocean:fish-swim:ok"]', { timeout: 8000 });
check("L7: Check my code ⭕ traces event → Ocean → fish swim", true);
check("L7: the scene shows the Ocean", (await page.locator('[data-world="ocean"]').count()) === 1);
await page.waitForFunction(() => document.querySelector('[data-listening="0"]') !== null, null, { timeout: 8000 });
check("L7: with one label needed, the run finishes after the first trace", true);
await shot("l7-step4");

// ── step 6: two rules, both code checks ──────────────────────────────────
await openStep("make-both-work");
await load(PROGRAM_AB);
await go();
await page.getByTestId("codecheck-triangle").click();
check("L7: stack B is heard too (both handlers registered before the hold)", await waitTrace('[data-trace="codecheck:triangle:space:rocket-launch:ok"]', "step6-B"));
check("L7: run still listening after one of two labels", (await page.locator('[data-listening="1"]').count()) === 1);
await settle();
await page.getByTestId("codecheck-circle").click();
check("L7: stack A traced in the same run", await waitTrace('[data-trace="codecheck:circle:ocean:fish-swim:ok"]', "step6-A"));
await page.waitForFunction(() => document.querySelector('[data-listening="0"]') !== null, null, { timeout: 8000 }).catch(() => {});
check("L7: both labels traced → the run finishes", (await traces()).length === 2 && (await page.locator("[data-listening]").getAttribute("data-listening")) === "0", (await traces()).join(" | "));
await shot("l7-step6");

// ── step 7: live — draw, real guess, human check, world reacts; Neither = nothing ──
await openStep("draw-check-discover");
await load(PROGRAM_AB);
await go();
await settle();
await stroke("doodle-test-pad", zigzagPts);
await page.getByTestId("doodle-guess").click();
await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
await page.getByRole("button", { name: /Neither group/ }).click();
await page.waitForTimeout(400);
check("L7: Neither emits no trace and opens no world", (await traces()).length === 0 && (await page.locator('[data-world=""]').count()) === 1);
await stroke("doodle-test-pad", circlePts(0.5, 0.5, 0.3));
await page.getByTestId("doodle-guess").click();
await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
const v = await page.getByTestId("doodle-verdict").innerText();
check("L7: the REAL model guessed on the child's drawing", /Machine guess: .*(Circle|Triangle)/.test(v.split("\n")[0]), v.split("\n")[0]);
const saidCircle = /Circle/.test(v.split("\n")[0]);
if (saidCircle) await page.getByRole("button", { name: /Use this guess/ }).click();
else { await page.getByRole("button", { name: /Not what I drew/ }).click(); await page.getByRole("button", { name: /Circle$/ }).click(); }
await page.waitForSelector(`[data-trace="${saidCircle ? "model" : "human"}:circle:ocean:fish-swim:ok"]`, { timeout: 8000 });
check("L7: a confirmed live drawing opens the Ocean and plays fish swim", true);
await page.waitForFunction(() => document.querySelector('[data-listening="0"]') !== null, null, { timeout: 8000 });
check("L7: the live step finishes after one confirmed signal", true);
check("L7: no percentage anywhere", !/%/.test(await page.locator("[data-world]").innerText()));
await shot("l7-step7");


// ── mount smoke: every Lessons 7-10 puzzle renders inside the real LabConcepts ──
async function puzzleMounts(lesson, taskId, text, clicks = 4) {
  await page.goto(`http://localhost:${PORT}/projects/${lesson}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  // On a lesson's FIRST visit the story deck fades in a moment AFTER the page
  // is ready, so a one-shot "is there a Skip?" check could race it and lose:
  // the deck then sat over the next click and the run timed out (flaky, seen
  // 3 of 4 runs under load). Wait for it briefly; a seen deck simply is absent.
  const skip = page.getByRole("button", { name: /skip/i }).first();
  await skip.waitFor({ state: "visible", timeout: 5000 }).then(() => skip.click()).catch(() => {});
  await page.evaluate(() => window.__doodleSeed());
  await page.evaluate((id) => window.__selectTask(id), taskId);
  await page.waitForTimeout(400);
  const concepts = page.getByText(/LabConcepts/).first();
  if (await concepts.count()) await concepts.click().catch(() => {});
  for (let i = 0; i < clicks; i++) {
    if ((await page.locator("body").innerText()).includes(text)) return true;
    // The beat advance now has a DISTINCT accessible name. Five controls used to
    // answer to "Next" at once (story deck, beat, step rail, quiz, bench), which
    // is exactly why this had to pin `exact: true` on the glyph.
    const next = page.getByRole("button", { name: "Next part of this step", exact: true }).first();
    if (!(await next.count()) || !(await next.isEnabled())) break;
    await next.click(); await page.waitForTimeout(350);
  }
  return (await page.locator("body").innerText()).includes(text);
}
for (const [lesson, task, text] of [
  ["doodle-l7-make-it-do", "what-runs-first", "Put these blocks in a working order"],
  ["doodle-l7-make-it-do", "choose-two-worlds", "Two different worlds, one action each"],
  ["doodle-l8-studio-swap", "guess-or-program", "where does the trace FIRST go wrong"],
  ["doodle-l9-ready-for-guests", "guests-four-steps", "Tap them in order"],
  ["doodle-l9-ready-for-guests", "make-your-portfolio-page", "my exhibit page"],
  ["doodle-l9-ready-for-guests", "finish-important-first", "Sort what the guest noticed"],
  ["doodle-l10-expo", "choose-final-change", "Choose ONE change"],
  ["doodle-l10-expo", "maker-microphone", "Expo code challenge"],
]) check(`mount: ${lesson} · ${task}`, await puzzleMounts(lesson, task, text));

check("no page errors", pageErrors.length === 0, pageErrors.join(" | "));
await browser.close();
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL PLAYED");
process.exit(failures ? 1 : 0);
