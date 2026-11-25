// The play quiz look (lesson quizLook "play", 2026-11-12): intro, a fresh question, a wrong pick, a right
// pick (mid-animation), the next question. Offline :5244, teacher view. node scripts/stg-quiz-look-shots.mjs <outDir>
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const origin = "http://localhost:5244";
const out = process.argv[2] ?? "/tmp/quiz-look";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const report = {};
for (const [lesson, step, w, h, tag] of [["doodle-l1-meet-ai", "Checkpoint 1", 1920, 907, "l1"], ["doodle-l5-make-better", "Checkpoint 2", 1470, 695, "l5"]]) {
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 907 } })).newPage();
  await page.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${origin}/projects/${lesson}?bypass=on`); await sleep(4000);
  const skip = page.getByText(/skip story/i).first(); if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1200); }
  await page.locator("button").filter({ hasText: new RegExp(step) }).filter({ hasText: /XP/ }).first().click(); await sleep(1500);
  await page.setViewportSize({ width: w, height: h }); await sleep(800);
  const shot = (n) => page.screenshot({ path: `${out}/${tag}-${n}.png` });
  await shot("1-intro");
  await page.getByTestId("quiz-start").click(); await sleep(1200);
  await shot("2-question");
  const fit = await page.evaluate(() => { const o = [...document.querySelectorAll("[data-quiz-option]")]; const r = o.map((e) => e.getBoundingClientRect()); return { tiles: o.length, bottom: Math.round(Math.max(...r.map((x) => x.bottom))), vh: innerHeight, tileW: Math.round(r[0]?.width ?? 0), tileH: Math.round(r[0]?.height ?? 0) }; });
  // the right answer from the lesson file (tiles are shuffled): one wrong pick first (it shakes), then the right one
  const json = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${lesson}.json`, import.meta.url), "utf8"));
  const q = json.tasks.find((t) => t.title === step).theory.beats.find((b) => b.options?.length);
  const right = q.options.find((o) => o.correct).label;
  const tiles = page.locator("[data-quiz-option]");
  const labels = await tiles.allTextContents();
  const rightAt = labels.findIndex((t) => t.includes(right));
  const wrongAt = labels.findIndex((t, k) => k !== rightAt);
  await tiles.nth(wrongAt).click(); await sleep(140); await shot("3-wrong-shake"); await sleep(900); await shot("3b-after-wrong");
  await tiles.nth(rightAt).click(); await sleep(160); await shot("4-right-pop"); await sleep(900); await shot("4b-after-right");
  // the next question, with the numbered trail below
  const next = page.locator("button", { hasText: /^Next question/ }).first();
  if (await next.isVisible().catch(() => false)) { await next.click(); await sleep(1000); await shot("5-next-question"); }
  report[tag] = { size: `${w}x${h}`, fit, rightAt, errors };
  await page.close();
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
