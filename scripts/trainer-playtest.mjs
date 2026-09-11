#!/usr/bin/env node
/**
 * trainer-playtest — plays the trainer bench like a child, in a real browser,
 * and asserts what the child would SEE: the gates, the locks, the miss
 * explainer and the 3-star bars.
 *
 * This is the companion to scripts/eval-trainer.ts, not a duplicate of it.
 * eval-trainer proves the DATASETS teach what the lesson claims (headless, no
 * browser, runs in CI). This proves the BENCH does — that the crate really
 * locks, that the before/after gate really refuses to be satisfied backwards,
 * that a guessed answer really costs a star. Neither one can catch the other's
 * failures: a perfect dataset behind a broken lock still fails a live class.
 *
 * MANUAL tool, not a CI gate: it needs Playwright, which this repo does not
 * declare as a dependency (nothing else here drives a browser), plus the
 * client dev server. It drives the preview harness rather than the lesson, so
 * a step is reachable without walking the seven before it:
 *
 *     npm i -g playwright && npx playwright install chromium   # once
 *     pnpm --filter @class-lab/client dev      # or: npx vite --port 5199
 *     pnpm playtest:trainer                    # PORT=5199 by default
 *
 * CHROMIUM=/path/to/chromium overrides the browser binary.
 *
 * Static-green is not played-working: typecheck and eval:trainer both passed
 * while the flop step was unwinnable, because nothing had pressed the buttons.
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
// Resolved at runtime, so a missing Playwright says what to install instead of
// throwing ERR_MODULE_NOT_FOUND at whoever runs the repo's scripts in order.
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
const BASE = `http://127.0.0.1:${PORT}/preview-trainer.html`;
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";

let failures = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failures++;
};
const note = (...a) => console.log("     ", ...a);

const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const pageErrors = [];

async function bench(step) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  page.on("pageerror", (e) => pageErrors.push(`${step}: ${e.message.slice(0, 160)}`));
  await page.goto(`${BASE}?step=${step}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.getByText(/^⚡ TRAIN$/).waitFor({ timeout: 30000 });
  return page;
}
const train = async (p) => { await p.getByText(/^⚡ TRAIN$/).first().click({ timeout: 6000 }); await p.waitForTimeout(1100); };
const runTray = async (p) => { await p.getByText(/Run the tray →/).first().click({ timeout: 6000 }); await p.waitForTimeout(420 * 7 + 800); };
const trayScore = (p) => p.locator("text=/^\\d\\/6$/").first().innerText().catch(() => "?");
const gateChips = async (p) => (await p.locator("text=/^(✅|⬜)/").allInnerTexts().catch(() => [])).map((t) => t.replace(/\n/g, " ").trim());
const feedable = (p) => p.locator('button[aria-label="feed card"]:not([disabled])').count();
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
  for (let i = 0; i < (await t.count()); i++) out.push((await t.nth(i).getAttribute("aria-label")) ?? "");
  return out;
}
async function deleteFromStars(p, idx) {
  const t = p.getByRole("button", { name: "example in Stars" });
  await t.nth(idx).click({ timeout: 4000 });
  await p.waitForTimeout(250);
  await p.locator("text=✕").first().click({ timeout: 3000 });
  await p.waitForTimeout(300);
}

/* ── the-flop: the authored one-card trap, and the lock that makes it real ── */
{
  const p = await bench("the-flop");
  check("flop · the crate is shut until the tray has been run",
    { cards: (await p.getByRole("button", { name: "feed card" }).count()) > 0, clickable: await feedable(p), saysWhy: (await p.getByText(/Crate shut/).count()) > 0 },
    { cards: true, clickable: 0, saysWhy: true });
  await train(p); await runTray(p);
  const flop = await trayScore(p);
  note("one card per class scores", flop);
  check("flop · one card per class really flops", flop !== "6/6", true);
  check("flop · the miss names the memory that caused it", (await p.getByText(/closest card it remembers/i).count()) > 0, true);
  check("flop · the crate opens once they have seen it", (await feedable(p)) > 0, true);
  for (let i = await feedable(p); i > 0; i = await feedable(p)) {
    await p.locator('button[aria-label="feed card"]:not([disabled])').first().click({ timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(60);
  }
  await train(p); await runTray(p);
  check("flop · feeding it more fixes it", (await stars(p)).n, 3);
  await p.close();
}

/* ── read-the-wall: reading it is worth a star, guessing is not ── */
for (const mode of ["clean", "sloppy"]) {
  const p = await bench("read-the-wall");
  await train(p); await runTray(p);
  const tiles = await trayTiles(p);
  const target = tiles.findIndex((l) => /not close/.test(l));
  if (mode === "clean") {
    note("the wall reads:", tiles.map((l) => l.replace("tray card, ", "")).join(" · "));
    check("wall · exactly one card is the least sure", tiles.filter((l) => /not close/.test(l)).length, 1);
  } else {
    const wrong = tiles.findIndex((l, i) => i !== target && /very close/.test(l));
    await p.getByRole("button", { name: /^tray card, / }).nth(wrong).click();
    await p.waitForTimeout(500);
    const hint = await p.getByText(/Not that one/).first().innerText().catch(() => "");
    note("wrong tap says:", hint);
    // Percent is a Grade 6 idea; this cohort is Grades 3-5 (docs/ai-studio/DESIGN.md §A0).
    check("wall · the hint uses no percentages", /%/.test(hint), false);
  }
  await p.getByRole("button", { name: /^tray card, / }).nth(target).click();
  await p.waitForTimeout(900);
  const s = await stars(p);
  check(`wall · ${mode} run earns ${mode === "clean" ? 3 : 2} stars`, s.n, mode === "clean" ? 3 : 2);
  if (mode === "sloppy") check("wall · the 2-star says what to do differently", /first try/.test(s.text ?? ""), true);
  await p.close();
}

/* ── find-the-junk: repairing beats purging ── */
for (const mode of ["clean", "sloppy"]) {
  const p = await bench("find-the-junk");
  await train(p); await runTray(p);
  if (mode === "clean") check("junk · the planted card really costs a mark", await trayScore(p), "5/6");
  if (mode === "sloppy") await deleteFromStars(p, 0); // a perfectly good star, purged
  await deleteFromStars(p, (await p.getByRole("button", { name: "example in Stars" }).count()) - 1);
  await train(p); await runTray(p);
  const s = await stars(p);
  check(`junk · ${mode} run earns ${mode === "clean" ? 3 : 2} stars`, s.n, mode === "clean" ? 3 : 2);
  if (mode === "clean") check("junk · removing it restores a clean tray", await trayScore(p), "6/6");
  else check("junk · the 2-star says what to do differently", /ONLY the junk/.test(s.text ?? ""), true);
  await p.close();
}

/* ── draw-your-own: the before/after gate cannot be satisfied backwards ── */
{
  const p = await bench("draw-your-own");
  await train(p);
  check("draw · adding cards is refused until there is a BEFORE",
    (await p.getByText(/Run the tray FIRST/).count()) > 0, true);
  await runTray(p);
  const before = await trayScore(p);
  const doodle = async (kind) => {
    const box = await p.locator('canvas[width="200"]').first().boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2, r = box.width * 0.32;
    await p.mouse.move(cx, cy - r); await p.mouse.down();
    if (kind === "star") for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 === 0 ? r : r * 0.45; await p.mouse.move(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, { steps: 3 }); }
    else for (let i = 1; i <= 24; i++) { const t = (i / 24) * Math.PI * 2, hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); await p.mouse.move(cx + (hx / 20) * r, cy - (hy / 20) * r, { steps: 2 }); }
    await p.mouse.up(); await p.waitForTimeout(160);
  };
  for (const [kind, label] of [["star", "Add to ⭐"], ["star", "Add to ⭐"], ["heart", "Add to 💛"], ["heart", "Add to 💛"]]) {
    await doodle(kind);
    await p.getByText(new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).first().click({ timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(200);
  }
  await train(p); await runTray(p);
  note(`before ${before} → after ${await trayScore(p)}`);
  check("draw · the before/after comparison is on screen", /Before .* → after/.test((await gateChips(p)).join(" ")), true);
  check("draw · their own cards pass the step", ((await stars(p)).n ?? 0) >= 2, true);
  await p.close();
}

if (pageErrors.length) { console.log("\nPAGE ERRORS:"); pageErrors.forEach((e) => console.log("  " + e)); failures += pageErrors.length; }
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL BENCH PLAYS PASS");
await browser.close();
process.exit(failures ? 1 : 0);
