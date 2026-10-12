#!/usr/bin/env node
/**
 * trainer-playtest — plays the LEGACY trainer bench like a child, in a real
 * browser, and asserts what the child would SEE: the gates, the locks, the
 * wall read and the 3-star bars.
 *
 * Companion to scripts/eval-trainer.ts, not a duplicate: eval-trainer proves
 * the DATASETS teach what the lesson claims; this proves the BENCH does.
 *
 * Retargeted 2026-10-12. Its four plays used to run on Lesson 1 steps
 * (the-flop, read-the-wall, find-the-junk, draw-your-own) that the My Hatch
 * rebuild replaced; L1-L3 now run on HatchStage, played by
 * scripts/hatch-playtest.mjs. The SAME bench mechanics still ship in L4-L9,
 * so each play moved to the live step that uses that gate:
 *   read the wall        → blip-l4-new-eyes / the-drop-hurts   (readWall)
 *   repair, don't purge  → blip-l5-break-it / poison-hunt      (cleanupTagged)
 *   before/after drawing → blip-l4-new-eyes / variety-fix      (drawnPerClass + beforeAfter)
 *   crate shut until run → no live step uses requireFailFirst any more; the
 *                          play is asserted ABSENT instead of silently dropped,
 *                          so a lesson that starts using it fails here first.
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

/* ── the crate-lock gate: asserted absent, not silently dropped ── */
{
  const index = JSON.parse(readFileSync(new URL("../client/src/data/projects/index.json", import.meta.url), "utf8"));
  const users = [];
  for (const id of index.filter((x) => x.startsWith("blip-"))) {
    const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
    for (const t of lesson.tasks) if (t.stageConfig?.gates?.requireFailFirst) users.push(`${id}/${t.id}`);
  }
  check("crate lock · no live step uses requireFailFirst (else add its play back here)", users, []);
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
const runTray = async (p) => { await p.getByText(/Run the tray →/).first().click({ timeout: 6000 }); await p.waitForTimeout(420 * 13 + 800); };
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

/* ── L4 the-drop-hurts: reading the wall is worth a star, guessing is not ── */
for (const mode of ["clean", "sloppy"]) {
  const p = await bench("blip-l4-new-eyes", "the-drop-hurts");
  await train(p); await runTray(p);
  const tiles = await trayTiles(p);
  const target = tiles.findIndex((l) => /^not close/.test(l));
  if (mode === "clean") {
    note("the wall reads:", tiles.map((l) => l.split(",")[0]).join(" · "));
    check("wall · exactly one card has the weakest match word", tiles.filter((l) => /^not close/.test(l)).length, 1);
  } else {
    const wrong = tiles.findIndex((l, i) => i !== target && /^very close/.test(l));
    await p.getByRole("button", { name: /^tray card, / }).nth(wrong).click();
    await p.waitForTimeout(500);
    const hint = await p.getByText(/Not that one/).first().innerText().catch(() => "");
    note("wrong tap says:", hint);
    // Percent is a Grade 6 idea; this cohort is Grades 3-5 (docs/ai-studio/DESIGN.md §A0).
    check("wall · a wrong tap gets a hint", hint.length > 0, true);
    check("wall · the hint uses no percentages", /%/.test(hint), false);
  }
  await p.getByRole("button", { name: /^tray card, / }).nth(target).click();
  await p.waitForTimeout(900);
  const s = await stars(p);
  check(`wall · ${mode} run earns ${mode === "clean" ? 3 : 2} stars`, s.n, mode === "clean" ? 3 : 2);
  if (mode === "sloppy") check("wall · the 2-star says what to do differently", /first try/i.test(s.text ?? ""), true);
  await p.close();
}

/* ── L5 poison-hunt: repairing beats purging (poison = Rockets cards 9-11) ── */
for (const mode of ["clean", "sloppy"]) {
  const p = await bench("blip-l5-break-it", "poison-hunt");
  await train(p); await runTray(p);
  if (mode === "clean") check("junk · the planted cards really cost marks", await trayScore(p), "6/9");
  if (mode === "sloppy") await removeExample(p, "Rockets", 1); // a perfectly good rocket, purged
  const first = mode === "sloppy" ? 8 : 9;
  for (let i = 0; i < 3; i++) await removeExample(p, "Rockets", first);
  await train(p); await runTray(p);
  const s = await stars(p);
  note(`${mode}: ${await trayScore(p)} · ${s.text ?? "no stars"}`);
  check(`junk · ${mode} run earns ${mode === "clean" ? 3 : 2} stars`, s.n, mode === "clean" ? 3 : 2);
  if (mode === "clean") check("junk · removing the poison restores a clean tray", await trayScore(p), "9/9");
  await p.close();
}

/* ── L4 variety-fix: the before/after gate cannot be satisfied backwards ── */
{
  const p = await bench("blip-l4-new-eyes", "variety-fix");
  await train(p);
  check("draw · drawing is refused until there is a BEFORE", (await p.getByText(/Run the tray FIRST/).count()) > 0, true);
  await runTray(p);
  const before = await trayScore(p);
  const doodle = async (kind) => {
    const box = await p.locator('canvas[width="200"]').first().boundingBox();
    const at = (x, y) => [box.x + x * box.width, box.y + y * box.height];
    const strokes = kind === "rocket"
      ? [[[0.5, 0.1], [0.65, 0.35], [0.65, 0.75], [0.35, 0.75], [0.35, 0.35], [0.5, 0.1]], [[0.35, 0.55], [0.2, 0.8]], [[0.65, 0.55], [0.8, 0.8]]]
      : kind === "robot"
        ? [[[0.5, 0.06], [0.5, 0.16]], [[0.35, 0.16], [0.65, 0.16], [0.65, 0.4], [0.35, 0.4], [0.35, 0.16]], [[0.3, 0.45], [0.7, 0.45], [0.7, 0.75], [0.3, 0.75], [0.3, 0.45]], [[0.4, 0.75], [0.4, 0.92]], [[0.6, 0.75], [0.6, 0.92]]]
        : [Array.from({ length: 25 }, (_, i) => [0.5 + 0.38 * Math.cos((i / 24) * 2 * Math.PI), 0.5 + 0.38 * Math.sin((i / 24) * 2 * Math.PI)]), Array.from({ length: 17 }, (_, i) => [0.5 + 0.14 * Math.cos((i / 16) * 2 * Math.PI), 0.5 + 0.14 * Math.sin((i / 16) * 2 * Math.PI)])];
    for (const s of strokes) {
      await p.mouse.move(...at(...s[0])); await p.mouse.down();
      for (const pt of s.slice(1)) await p.mouse.move(...at(...pt), { steps: 3 });
      await p.mouse.up();
    }
    await p.waitForTimeout(160);
  };
  for (const [kind, emoji] of [["rocket", "🚀"], ["rocket", "🚀"], ["robot", "🤖"], ["robot", "🤖"], ["donut", "🍩"], ["donut", "🍩"]]) {
    await doodle(kind);
    await p.getByText(new RegExp(`Add to ${emoji}`)).first().click({ timeout: 4000 }).catch(() => note(`no "Add to ${emoji}" button`));
    await p.waitForTimeout(200);
  }
  await train(p); await runTray(p);
  const chips = (await gateChips(p)).join(" · ");
  note(`before ${before} → after ${await trayScore(p)} · ${chips}`);
  check("draw · two of their own per class are counted", (chips.match(/draw your own: 2\/2/g) ?? []).length, 3);
  check("draw · the before/after comparison is on screen", /Before .* → after/i.test(chips), true);
  await p.close();
}

if (pageErrors.length) { console.log("\nPAGE ERRORS:"); pageErrors.forEach((e) => console.log("  " + e)); failures += pageErrors.length; }
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL BENCH PLAYS PASS");
await browser.close();
process.exit(failures ? 1 : 0);
