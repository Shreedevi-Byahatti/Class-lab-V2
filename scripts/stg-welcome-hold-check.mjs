// The welcome card must never arrive on top of a lesson already in progress. The lesson's server
// load is held for 6 s (as staging did, 9-15 s); at 2 s the lesson must be covered and Next not
// clickable; at 8 s the welcome card must be up. Offline client on :5244, ?bypass=on (teacher view).
import { chromium } from "playwright";
const origin = "http://localhost:5244";
const browser = await chromium.launch();
const out = [];
for (const id of ["doodle-l1-meet-ai", "doodle-l3-how-it-answers"]) {
  const ctx = await browser.newContext({ viewport: { width: 1470, height: 695 } });
  await ctx.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.startsWith("/api/state/")) { await new Promise((res) => setTimeout(res, 6000)); return r.fulfill({ status: 404, body: "{}" }); }
    return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort();
  });
  const page = await ctx.newPage();
  await page.goto(`${origin}/projects/${id}?bypass=on`);
  await page.waitForTimeout(2000);
  const at2 = await page.evaluate(() => {
    const hold = document.querySelector("[data-onboarding-hold]");
    const next = [...document.querySelectorAll("button")].find((b) => /^Next →$/.test(b.textContent.trim()) && b.offsetParent);
    let nextCovered = null;
    if (next) { const r = next.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); nextCovered = !next.contains(top); }
    return { hold: !!hold, nextCovered };
  });
  await page.waitForTimeout(6500);
  const at8 = await page.evaluate(() => ({ hold: !!document.querySelector("[data-onboarding-hold]"), card: /Begin the story/.test(document.body.innerText) }));
  out.push({ id, at2, at8 });
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 2));
