// L1 "Find the wrong answer" has no slides, so it must land in Studio (2026-11-12 staging play: a rail jump
// left it on an empty LabConcepts). Checks the rail jump and Next from "Be the checker". Offline :5244.
import { chromium } from "playwright";
const origin = "http://localhost:5244";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1920, height: 907 } })).newPage();
await page.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
const where = () => page.evaluate(() => ({ studioBoard: !!document.querySelector("[data-studio-activity] [data-activity-frame]"), task: document.querySelector("[data-activity-frame]")?.getAttribute("data-activity-task") ?? null }));
const rail = (t) => page.locator("button").filter({ hasText: new RegExp(t) }).filter({ hasText: /XP/ }).first();
await page.goto(`${origin}/projects/doodle-l1-meet-ai?bypass=on`); await sleep(4000);
const skip = page.getByText(/skip story/i).first(); if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1200); }
await rail("Find the wrong answer").click(); await sleep(2000);
const railJump = await where();
await rail("Be the checker").click(); await sleep(2000);
for (let i = 0; i < 8; i++) {
  if ((await where()).studioBoard) break;
  const n = page.locator("button", { hasText: /^(Next\s*→|Next step\s*→)$/ }).first();
  if (!(await n.isVisible().catch(() => false))) break;
  if (!(await n.isEnabled())) { await page.locator("button", { hasText: /Let.s check/ }).first().click(); await sleep(1500); continue; }
  await n.click(); await sleep(1500);
}
console.log(JSON.stringify({ railJump, fromBeTheChecker: await where() }));
await browser.close();
