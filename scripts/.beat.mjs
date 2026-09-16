import { chromium } from "playwright";
const [id, taskId, beat, out] = process.argv.slice(2);
const b = await chromium.launch({ headless: true });
const p = await (await b.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
await p.goto(`http://localhost:5186/projects/${id}?bypass=on`, { waitUntil: "domcontentloaded" });
await p.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
for (let i = 0; i < 3; i++) { const s = p.locator('button:has-text("Skip story")').first(); if (!(await s.count())) break; await s.click().catch(()=>{}); await p.waitForTimeout(250); }
await p.evaluate(() => window.__doodleSeed?.());
await p.waitForTimeout(400);
await p.evaluate((t) => window.__selectTask(t), taskId);
await p.waitForTimeout(900);
for (let i = 0; i < Number(beat); i++) {
  const n = p.locator('[data-beat-panel] button:has-text("Next"), [data-beat-panel] button:has-text("Continue")').first();
  if (await n.count()) { await n.click().catch(()=>{}); await p.waitForTimeout(550); }
}
await p.waitForTimeout(700);
await p.screenshot({ path: out });
await b.close();
