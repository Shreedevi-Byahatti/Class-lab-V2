/**
 * Font-size audit for Teach the Machine L1-L5 (offline, dev client on :5244, no API).
 * For every non-board slide of every step, at three window sizes, records:
 *   - the smallest auto-fit scale on the slide (StackSlide FitBox `data-fit-scale`), which shrinks
 *     a diagram's text below its authored size;
 *   - every rendered text size in the lesson stage, as on-screen px (computed size x fit scale).
 *   node scripts/stg-fit-scale-audit.mjs > out.json
 */
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const origin = "http://localhost:5244";
const IDS = ["doodle-l1-meet-ai", "doodle-l2-make-examples", "doodle-l3-how-it-answers", "doodle-l4-find-where", "doodle-l5-make-better"];
const SIZES = [[1470, 695], [1194, 834], [1920, 907]];
const STANDARD = new Set([12, 14, 16, 18, 20, 24, 30, 36]);
const out = [];
const browser = await launchChromium();
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  for (const id of IDS) {
    const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
    await page.goto(`${origin}/projects/${id}?bypass=on`); await page.waitForTimeout(2500);
    for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(300); } else break; }
    for (const t of lesson.tasks) {
      await page.evaluate((tid) => window.__selectTask(tid), t.id); await page.waitForTimeout(700);
      for (let s = 0; s < 14; s++) {
        if (await page.locator("[data-activity-frame]:visible").count()) break; // a board: audited from code
        const m = await page.evaluate(() => {
          const stage = document.querySelector("main"); if (!stage) return null;
          const fitEls = [...document.querySelectorAll("[data-fit-scale]")]; const fits = fitEls.map((e) => parseFloat(e.getAttribute("data-fit-scale"))); const figs = fitEls.filter((e) => parseFloat(e.getAttribute("data-fit-scale")) < 0.999).map((e) => e.parentElement.getAttribute("data-figure"));
          // every scale on the way up: the diagram FitBox AND the player's own transform (it once hid a 1.14x slide)
          const scaleOf = (el) => { let s = 1; for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const t = getComputedStyle(a).transform; if (t && t !== "none") { const m = t.match(/matrix\(([^,]+),\s*([^,]+)/); if (m) s *= Math.hypot(parseFloat(m[1]), parseFloat(m[2])); } } return s; };
          const sizes = {}; const tw = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT); let n;
          while ((n = tw.nextNode())) { const t = n.textContent.trim(); if (!t || /^\p{Extended_Pictographic}/u.test(t)) continue; const el = n.parentElement; if (!el.offsetParent || el.closest("aside, nav, [data-rail]")) continue;
            const px = Math.round(parseFloat(getComputedStyle(el).fontSize) * scaleOf(el) * 10) / 10; (sizes[px] = sizes[px] || new Set()).add(t.slice(0, 24)); }
          return { figs, minFit: fits.length ? Math.min(...fits) : 1, sizes: Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, [...v].slice(0, 2)])) };
        });
        if (m) out.push({ size: `${w}x${h}`, lesson: id, task: t.id, slide: s, ...m });
        const pill = page.getByTestId("stack-reveal"); if (await pill.isVisible().catch(() => false)) { await pill.click(); await page.waitForTimeout(250); continue; }
        const next = page.locator("button:visible").filter({ hasText: /^Next →$|^Next part of this step/ }).last();
        const before = await page.evaluate(() => document.body.innerText.length);
        if (!(await next.count()) || await next.isDisabled().catch(() => true)) break;
        await next.click(); await page.waitForTimeout(450);
        const cur = await page.evaluate(() => window.location.href);
        if ((await page.evaluate(() => document.body.innerText.length)) === before && cur) { /* same slide text: keep going */ }
      }
    }
  }
  await ctx.close();
}
await browser.close();
// summary: per size, the non-standard on-screen text sizes and the most-shrunk slides
const summary = {};
for (const r of out) {
  const s = (summary[r.size] = summary[r.size] || { slides: 0, shrunk: [], nonStandard: {} });
  s.slides++;
  if (r.minFit < 0.999) s.shrunk.push(`${r.figs.join("+")} x${r.minFit}`);
  for (const [px, ex] of Object.entries(r.sizes)) if (!STANDARD.has(Number(px))) (s.nonStandard[px] = s.nonStandard[px] || new Set()).add(`${r.lesson.replace("doodle-", "").slice(0, 2)}/${r.task}: ${ex[0]}`);
}
for (const s of Object.values(summary)) { s.shrunkCount = s.shrunk.length; s.shrunk = s.shrunk.slice(0, 12); s.nonStandard = Object.fromEntries(Object.entries(s.nonStandard).sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, `${v.size} slides, e.g. ${[...v].slice(0, 2).join(" | ")}`])); }
console.log(JSON.stringify(summary, null, 2));
