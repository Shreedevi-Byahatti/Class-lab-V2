#!/usr/bin/env node
/**
 * world-playtest — plays Teach the Machine Lesson 8 ("Make It Do Something")
 * in the REAL workspace (offline: ?bypass=on, dummy .env.local) and asserts what
 * the child sees in the rebuilt rail (played audit M-05/M-06, L7-02..05):
 *   each block step starts from the plan, carrying earlier blocks → ▶ → the
 *   ⭕/🔺 tests open the planned world → an empty rule, a missing play block
 *   and a wrong world each get their own words → a live drawing a PERSON
 *   checks moves the world → a caught wrong guess moves nothing.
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

const rule = (label, world, action, y) => ({ type: "doodle_when_checked", x: 20, y, fields: { LABEL: label }, inputs: { DO: { block: { type: "world_open", fields: { WORLD: world }, ...(action ? { next: { block: { type: "world_play", fields: { ACTION: action } } } } : {}) } } } });
const prog = (...rules) => ({ blocks: { languageVersion: 0, blocks: rules } });
// the harness plan (lib/doodle/devSeed seededL7Plan): ⭕ → Ocean, fish swim · 🔺 → Space, rocket launch
const PROGRAM_A = prog(rule("circle", "ocean", "fish-swim", 20));
const PROGRAM_AB = prog(rule("circle", "ocean", "fish-swim", 20), rule("triangle", "space", "rocket-launch", 260));

async function openStep(taskId, { seed = true } = {}) {
  await page.goto(`http://localhost:${PORT}/projects/doodle-l8-studio-swap?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  // On a lesson's FIRST visit the story deck fades in a moment AFTER the page
  // is ready; wait for it briefly, a seen deck is simply absent.
  const skip = page.getByRole("button", { name: /skip/i }).first();
  await skip.waitFor({ state: "visible", timeout: 5000 }).then(() => skip.click()).catch(() => {});
  if (seed) await page.evaluate(() => window.__doodleSeed());
  await page.evaluate((id) => window.__selectTask(id), taskId);
  await page.waitForTimeout(400);
  const tab = page.getByRole("button", { name: /BlockLab/ }).or(page.getByText(/BlockLab/).first());
  if (await tab.count()) await tab.first().click().catch(() => {});
  await page.waitForFunction(() => typeof window.__loadWs === "function", null, { timeout: 30000 });
  await page.waitForTimeout(600); // the per-step load lands ~60ms after mount
}
async function load(program) { const n = await page.evaluate((p) => window.__loadWs(p), program); await page.waitForTimeout(250); return n; }
const blocks = () => page.evaluate(() => window.__ws.getTopBlocks(true).map((b) => `${b.type}${b.getFieldValue("LABEL") ? ":" + b.getFieldValue("LABEL") : ""}${b.getFieldValue("WORLD") ? ":" + b.getFieldValue("WORLD") : ""}${b.getFieldValue("ACTION") ? ":" + b.getFieldValue("ACTION") : ""}`));
const go = async () => {
  if ((await page.locator('[data-listening="1"]').count()) === 0) await page.locator('button[aria-label="Play"]').filter({ hasText: "▶️" }).first().click();
  await page.waitForSelector('[data-listening="1"]', { timeout: 10000 });
};
const stop = async () => { const b = page.locator('button[aria-label="Stop"]').first(); if (await b.count()) await b.click().catch(() => {}); await page.waitForTimeout(300); };
const msg = async () => ((await page.getByTestId("world-msg").count()) ? await page.getByTestId("world-msg").innerText() : "");
const waitMsg = async (re, ms = 6000) => { try { await page.waitForFunction((src) => new RegExp(src).test(document.querySelector('[data-testid="world-msg"]')?.textContent ?? ""), re.source, { timeout: ms }); return true; } catch { return false; } };
async function stroke(testId, pts) {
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

// ── step 3: build the ⭕ blocks ─────────────────────────────────────────────
await openStep("build-circle-blocks");
check("L8: the world rail mounts, the plan drawn as pictures", (await page.locator("[data-world]").count()) === 1 && (await page.getByTestId("world-plan").count()) === 1);
const seeded = (await blocks()).join(",");
check("L8: blocks start from the plan: the ⭕ hat, with Ocean and fish swim loose beside it", seeded === "doodle_when_checked:circle,world_open:ocean,world_play:fish-swim", seeded);
await page.getByTestId("codecheck-circle").click();
check("L8: a test before ▶ says 'Press ▶ first.'", /Press ▶ first\./.test(await msg()));
check("L8: the rail's one next action is to snap the blocks", /Snap 🌍 and 🎬 into ✅ when ⭕/.test(await page.getByTestId("world-steps").innerText()));
// empty rule (L7-02/L7-13)
await load(prog({ type: "doodle_when_checked", x: 20, y: 20, fields: { LABEL: "circle" } }));
await go(); await page.getByTestId("codecheck-circle").click();
check("L8: an empty ⭕ rule says so", await waitMsg(/Your ⭕ blocks are empty/), await msg());
await stop();
// missing play block (L7-04)
await load(prog(rule("circle", "ocean", null, 20)));
await go(); await page.getByTestId("codecheck-circle").click();
check("L8: a missing play block is named, and the bench is not stuck on 'wait'", await waitMsg(/Add a 🎬 play block/) && (await page.locator('[data-busy="0"]').count()) === 1, await msg());
// auto-restart on change while running (L7-05): add the play block now
await load(PROGRAM_A);
await page.waitForTimeout(1500);
check("L8: changing the blocks while running starts again (listening, no stale 'Not there yet')", (await page.locator('[data-listening="1"]').count()) === 1 && !/Not there yet/.test(await page.locator("body").innerText()));
await page.getByTestId("codecheck-circle").click();
check("L8: the ⭕ test opens the planned world and plays", await waitMsg(/Your ⭕ blocks work!/) && (await page.locator('[data-world="ocean"]').count()) === 1, await msg());
await page.waitForFunction(() => document.querySelector('[data-listening="0"]') !== null, null, { timeout: 8000 }).catch(() => {});
check("L8: one shape needed: the run finishes, the step is won", /Next Level/.test(await page.locator("body").innerText()));
await shot("l8-circle");
// wrong world (L7-03): mismatch named in words, step not passed
await openStep("build-circle-blocks", { seed: false });
await load(prog(rule("circle", "garden", "flower-bloom", 20)));
await go(); await page.getByTestId("codecheck-circle").click();
check("L8: a world that is not the plan is named: 'Your plan says 🌊 Ocean. Your blocks open 🌷 Garden.'", await waitMsg(/Your plan says 🌊 Ocean\. Your blocks open 🌷 Garden\./), await msg());
await stop();
await load(PROGRAM_A); // leave step 3 holding the right blocks, as a child would

// ── step 4: the ⭕ blocks are carried, the 🔺 hat is added ─────────────────
await openStep("build-triangle-blocks", { seed: false });
const carried = (await blocks()).join(",");
check("L8: step 4 carries the ⭕ rule and adds the 🔺 hat with Space and rocket loose", carried === "doodle_when_checked:circle,doodle_when_checked:triangle,world_open:space,world_play:rocket-launch", carried);
await load(PROGRAM_AB);
await go();
await page.getByTestId("codecheck-triangle").click();
check("L8: 🔺 test opens Space", await waitMsg(/Your 🔺 blocks work!/), await msg());
await page.waitForSelector('[data-busy="0"]', { timeout: 8000 });
await page.getByTestId("codecheck-circle").click();
check("L8: ⭕ test in the same run, then the step is won", await waitMsg(/Your ⭕ blocks work!/) && await page.waitForFunction(() => /Next Level/.test(document.body.innerText), null, { timeout: 8000 }).then(() => true).catch(() => false));
await shot("l8-both");

// ── step 5: live — a checked guess moves the world; a caught one does not ──
await openStep("draw-check-watch", { seed: false });
const live = (await blocks()).filter((b) => b.startsWith("doodle_when_checked")).length;
check("L8: the live step carries both rules", live === 2, (await blocks()).join(","));
await go();
await stroke("doodle-test-pad", zigzagPts);
await page.getByTestId("doodle-guess").click();
await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
await page.getByTestId("world-neither").click();
check("L8: a caught wrong guess: 'Good catch!', and no world opens", await waitMsg(/Good catch! You stopped the wrong world\./) && (await page.locator('[data-world=""]').count()) === 1);
check("L8: one catch is not enough: the step waits for a world to move", (await page.locator('[data-listening="1"]').count()) === 1);
for (let tries = 0; tries < 3 && (await page.locator('[data-listening="1"]').count()); tries++) {
  await stroke("doodle-test-pad", circlePts(0.5, 0.5, 0.3));
  await page.getByTestId("doodle-guess").click();
  await page.getByTestId("doodle-verdict").waitFor({ timeout: 5000 });
  const said = (await page.getByTestId("doodle-verdict").innerText()).split("\n")[0];
  await page.getByTestId(/Circle/.test(said) ? "world-yes" : "world-no").click();
  await page.waitForTimeout(2600);
}
check("L8: a checked circle moves the planned world", /Ocean moved!/.test(await msg()) || (await page.locator('[data-world="ocean"]').count()) === 1, await msg());
check("L8: move + catch: the step is won", await page.waitForFunction(() => /Next Level/.test(document.body.innerText), null, { timeout: 8000 }).then(() => true).catch(() => false));
check("L8: no percentage, no 'signal', no trace dots in the rail", !/%|signal|→ … →/.test(await page.locator("[data-world]").innerText()));
await shot("l8-live");
// the celebration is built from the record: their worlds, the move and the catch
await page.evaluate(() => window.__selectTask("it-moves"));
await page.waitForTimeout(500);
const concepts = page.getByText(/LabConcepts/).first();
if (await concepts.count()) await concepts.click().catch(() => {});
await page.getByTestId("doodle-celebrate-plan").waitFor({ timeout: 8000 }).catch(() => {});
const plan = (await page.getByTestId("doodle-celebrate-plan").count()) ? await page.getByTestId("doodle-celebrate-plan").innerText() : "";
const caught = (await page.getByTestId("doodle-celebrate-caught").count()) ? await page.getByTestId("doodle-celebrate-caught").innerText() : "";
check("L8: the celebration shows THEIR worlds and the wrong guess they caught", /Ocean/.test(plan) && /Space/.test(plan) && /You caught/.test(caught), `${plan.replace(/\n/g, " ")} · ${caught}`);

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
  ["doodle-l8-studio-swap", "pick-your-worlds", "💾 Save"],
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
