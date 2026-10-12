#!/usr/bin/env node
/**
 * trainer-playtest — plays the LEGACY trainer bench like a child, in a real
 * browser, and asserts what the child would SEE: the gates, the locks, the
 * wall read and the 3-star bars.
 *
 * Companion to scripts/eval-trainer.ts, not a duplicate: eval-trainer proves
 * the DATASETS teach what the lesson claims; this proves the BENCH does.
 *
 * Retargeted twice on 2026-10-12. The My Hatch rebuild moved L1-L6 onto
 * HatchStage (played by scripts/hatch-playtest.mjs), so the legacy bench now
 * ships only in L7-L9. Each play moved to the live step that uses its gate:
 *   read the wall        → blip-l7-ghosts / meet-the-ghost     (readWallWrong:
 *                          the bright MISS, the only wall read still shipped)
 *   repair, don't purge  → blip-l7-ghosts / too-humble         (cleanupTagged)
 *   before, then after   → blip-l8-ghost-map / fix-the-worst   (beforeAfter, crate)
 * Gates no live step uses any more (requireFailFirst, readWall, drawnPerClass)
 * are asserted ABSENT instead of silently dropped, so a lesson that starts
 * using one again fails here first and its play gets written back.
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

/* ── gates with no live step: asserted absent, not silently dropped ── */
{
  const index = JSON.parse(readFileSync(new URL("../client/src/data/projects/index.json", import.meta.url), "utf8"));
  for (const gate of ["requireFailFirst", "readWall", "drawnPerClass"]) {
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

/* ── L7 meet-the-ghost: reading the wall is worth a star, guessing is not ── */
// readWallWrong: the target is a MISS wearing the brightest match word.
for (const mode of ["clean", "sloppy"]) {
  const p = await bench("blip-l7-ghosts", "meet-the-ghost");
  await train(p); await runTray(p);
  const tiles = await trayTiles(p);
  const RANK = { "very close": 3, close: 2, "not close": 1 };
  const word = (l) => l.split(",")[0];
  const misses = tiles.map((l, i) => ({ l, i })).filter(({ l }) => /, wrong$/.test(l));
  const bright = Math.max(...misses.map(({ l }) => RANK[word(l)] ?? 0));
  const target = misses.find(({ l }) => RANK[word(l)] === bright)?.i ?? -1;
  if (mode === "clean") {
    note("the wall reads:", tiles.map((l) => `${word(l)}${/wrong$/.test(l) ? " ✗" : ""}`).join(" · "));
    check("wall · the tray shows at least one miss to catch", misses.length > 0, true);
    check("wall · the brightest miss is not a 'not close' one (it is a ghost, not a scribble)", bright > 1, true);
  } else {
    const right = tiles.findIndex((l) => /, right$/.test(l));
    await p.getByRole("button", { name: /^tray card, / }).nth(right).click();
    await p.waitForTimeout(500);
    const hint = await p.getByText(/That one is RIGHT|That card is right/).first().innerText({ timeout: 2000 }).catch(() => "");
    note("tapping a right card says:", hint);
    check("wall · tapping a right card gets a hint", hint.length > 0, true);
    check("wall · the hint uses no percentages", /%/.test(hint), false);
  }
  await p.getByRole("button", { name: /^tray card, / }).nth(target).click();
  await p.waitForTimeout(900);
  check(`wall · ${mode}: the gate reads "Caught it"`, (await gateChips(p)).some((c) => /Caught it/.test(c)), true);
  const s = await stars(p);
  check(`wall · ${mode} run earns ${mode === "clean" ? 3 : 2} stars`, s.n, mode === "clean" ? 3 : 2);
  await p.close();
}

/* ── L7 too-humble: repairing beats purging (planted = Something Else cards 13-15) ── */
for (const mode of ["clean", "sloppy"]) {
  const p = await bench("blip-l7-ghosts", "too-humble");
  await train(p); await runTray(p, 6);
  const dirty = await trayScore(p);
  if (mode === "clean") note(`with the mislabelled robots in: ${dirty}`);
  if (mode === "sloppy") await removeExample(p, "Something Else", 1); // a perfectly good card, purged
  const first = mode === "sloppy" ? 12 : 13;
  for (let i = 0; i < 3; i++) await removeExample(p, "Something Else", first);
  check(`junk · ${mode}: every planted card is out`, (await gateChips(p)).some((c) => /found and taken out/.test(c)), true);
  await train(p); await runTray(p, 6);
  const s = await stars(p);
  note(`${mode}: ${dirty} → ${await trayScore(p)} · ${s.text ?? "no stars"}`);
  check(`junk · ${mode} run earns ${mode === "clean" ? 3 : 2} stars`, s.n, mode === "clean" ? 3 : 2);
  if (mode === "sloppy") check("junk · the 2-star names the purge", /ONLY/.test(s.text ?? ""), true);
  await p.close();
}

/* ── L8 fix-the-worst: the before/after gate cannot be satisfied backwards ── */
{
  const p = await bench("blip-l8-ghost-map", "fix-the-worst");
  await train(p);
  check("before/after · the crate is held until there is a BEFORE", (await gateChips(p)).some((c) => /Run the tray FIRST/.test(c)), true);
  await runTray(p, 24);
  const before = await trayScore(p);
  for (let i = 0; i < 4; i++) {
    await p.getByRole("button", { name: "feed card" }).first().click({ timeout: 4000 });
    await p.waitForTimeout(250);
  }
  const mid = (await gateChips(p)).join(" · ");
  check("before/after · fed but not re-run: the gate asks for another run", /run the tray again/i.test(mid), true);
  await train(p); await runTray(p, 24);
  const chips = (await gateChips(p)).join(" · ");
  note(`before ${before} → after ${await trayScore(p)} · ${chips}`);
  check("before/after · the comparison is on screen", /Before .* → after/i.test(chips), true);
  await p.close();
}

if (pageErrors.length) { console.log("\nPAGE ERRORS:"); pageErrors.forEach((e) => console.log("  " + e)); failures += pageErrors.length; }
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL BENCH PLAYS PASS");
await browser.close();
process.exit(failures ? 1 : 0);
