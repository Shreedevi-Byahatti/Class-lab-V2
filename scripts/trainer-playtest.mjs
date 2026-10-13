#!/usr/bin/env node
/**
 * trainer-playtest — plays the LEGACY trainer bench like a child, in a real
 * browser, and asserts what the child would SEE: the gates, the locks, the
 * wall read and the 3-star bars.
 *
 * Companion to scripts/eval-trainer.ts, not a duplicate: eval-trainer proves
 * the DATASETS teach what the lesson claims; this proves the BENCH does.
 *
 * Retargeted four times on 2026-10-12. The My Hatch rebuild moved all nine
 * Module 7 lessons onto HatchStage (played by scripts/hatch-playtest.mjs), so
 * NO live lesson runs the legacy bench any more. What is left here:
 *   - the legacy bench is asserted to have no live step at all, and every gate
 *     it had is asserted ABSENT, so a lesson that starts using one again fails
 *     here first and its play gets written back. The last plays ran on L7/L8
 *     (wall read, repair-not-purge, before/after: git ffe4f35f) and L9
 *     (sound-check smoke) before this rebuild.
 *
 * MANUAL tool, not a CI gate: it needs Playwright plus a client server.
 *     cd client && npx vite --port 5199 --strictPort
 *     pnpm playtest:trainer                    # PORT=5199 by default
 * CHROMIUM=/path/to/chromium overrides the browser binary.
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { readFileSync, existsSync } from "node:fs";
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error(
    "trainer-playtest needs Playwright, which this repo does not depend on.\n" +
    "  npm i -g playwright && npx playwright install chromium\n" +
    "Then start the client dev server and re-run. Nothing was tested.",
  );
  process.exit(2);
}

const PORT = process.env.PORT || "5199";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const BASE = `http://localhost:${PORT}/preview-trainer.html`;
const EXEC = process.env.CHROMIUM || (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);

let failures = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failures++;
};
const note = (...a) => console.log("     ", ...a);

/* ── the legacy bench itself: no live step uses it ── */
{
  const index = JSON.parse(readFileSync(new URL("../client/src/data/projects/index.json", import.meta.url), "utf8"));
  const legacy = [];
  for (const id of index.filter((x) => x.startsWith("blip-"))) {
    const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
    for (const t of lesson.tasks) if (t.stageType === "trainer" && !t.stageConfig?.owned) legacy.push(`${id}/${t.id}`);
  }
  check("legacy bench · no live Module 7 step runs it (else write its play back here)", legacy, []);
}

/* ── gates with no live step: asserted absent, not silently dropped ── */
{
  const index = JSON.parse(readFileSync(new URL("../client/src/data/projects/index.json", import.meta.url), "utf8"));
  for (const gate of ["requireFailFirst", "readWall", "drawnPerClass", "readWallWrong", "cleanupTagged", "beforeAfter", "trayMin", "finishRound", "roundMin", "showMin"]) {
    const users = [];
    for (const id of index.filter((x) => x.startsWith("blip-"))) {
      const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
      for (const t of lesson.tasks) if (t.stageConfig?.gates?.[gate]) users.push(`${id}/${t.id}`);
    }
    check(`absent · no live step uses ${gate} (else add its play back here)`, users, []);
  }
}

const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const pageErrors = [];

// Bench helpers, unused while no live step runs the legacy bench: kept so a
// play can be written back the day a lesson uses one of its gates again.
async function bench(lesson, step) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  page.on("pageerror", (e) => pageErrors.push(`${step}: ${e.message.slice(0, 160)}`));
  await page.goto(`${BASE}?lesson=${lesson}&step=${step}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.getByText(/^⚡ TRAIN$/).waitFor({ timeout: 30000 });
  return page;
}
const train = async (p) => { await p.getByText(/^⚡ TRAIN$/).first().click({ timeout: 6000 }); await p.waitForTimeout(1100); };
const runTray = async (p, cards = 13) => { await p.getByText(/Run the tray →/).first().click({ timeout: 6000 }); await p.waitForTimeout(420 * cards + 800); };
const trayScore = (p) => p.locator("text=/^\\d+\\/\\d+$/").first().innerText().catch(() => "?");
const gateChips = async (p) => (await p.locator("text=/^(✅|⬜)/").allInnerTexts().catch(() => [])).map((t) => t.replace(/\n/g, " ").trim());
async function stars(p) {
  const el = p.locator('[aria-label$="of 3 stars"]').last();
  if (!(await el.count())) return { n: null, text: null };
  return {
    n: Number(((await el.getAttribute("aria-label")) ?? "").match(/^(\d)/)?.[1] ?? -1),
    text: (await el.locator("xpath=..").innerText().catch(() => "")).replace(/\n+/g, " | "),
  };
}
async function trayTiles(p) {
  const t = p.getByRole("button", { name: /^tray card, / });
  const out = [];
  for (let i = 0; i < (await t.count()); i++) out.push(((await t.nth(i).getAttribute("aria-label")) ?? "").replace(/^tray card, /, ""));
  return out;
}
async function removeExample(p, bucket, n) {
  await p.getByRole("button", { name: `example in ${bucket}, card ${n}`, exact: true }).click({ timeout: 4000 });
  await p.waitForTimeout(250);
  await p.locator("text=✕").first().click({ timeout: 3000 });
  await p.waitForTimeout(300);
}

if (pageErrors.length) { console.log("\nPAGE ERRORS:"); pageErrors.forEach((e) => console.log("  " + e)); failures += pageErrors.length; }
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL BENCH PLAYS PASS");
await browser.close();
process.exit(failures ? 1 : 0);
