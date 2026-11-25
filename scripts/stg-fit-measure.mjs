// For the slides that still scale: the diagram's natural size vs. the box it must fit, at 1470x695.
import { chromium } from "playwright";
const origin = "http://localhost:5244";
const targets = [["doodle-l2-make-examples", "my-own-picture-ai", "m8l2-today"], ["doodle-l2-make-examples", "paper-examples", "m8l2-paper-steps"], ["doodle-l3-how-it-answers", "paper-picture-ai", "m8l3-paper-ai"], ["doodle-l5-make-better", "make-it-better", "m8l5-today"], ["doodle-l5-make-better", "same-drawings", "m8l5-same-drawings"]];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1470, height: 695 } })).newPage();
await page.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
for (const [id, task, fig] of targets) {
  await page.goto(`${origin}/projects/${id}?bypass=on`); await page.waitForTimeout(2000);
  for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(300); } else break; }
  await page.evaluate((t) => window.__selectTask(t), task); await page.waitForTimeout(600);
  for (let s = 0; s < 8; s++) {
    const m = await page.evaluate((f) => { const b = document.querySelector(`[data-figure="${f}"]`); if (!b) return null; const i = b.firstElementChild; return { box: [b.clientWidth, b.clientHeight], natural: [i.scrollWidth, i.scrollHeight], scale: i.getAttribute("data-fit-scale") }; }, fig);
    if (m) { console.log(fig, JSON.stringify(m)); break; }
    const pill = page.getByTestId("stack-reveal"); if (await pill.isVisible().catch(() => false)) { await pill.click(); await page.waitForTimeout(200); continue; }
    await page.locator("button:visible").filter({ hasText: /^Next →$/ }).last().click().catch(() => {}); await page.waitForTimeout(400);
  }
}
await browser.close();
