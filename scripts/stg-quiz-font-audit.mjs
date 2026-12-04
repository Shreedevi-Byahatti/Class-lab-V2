// On-screen text sizes of the play quiz (CSS px x every scale on the way up), the same rule as the Learn-slide
// font audit (stg-fit-scale-audit.mjs): only 12 · 14 · 16 · 18 · 20 · 24 · 30 · 36 px may reach the screen.
// Offline :5244, teacher view. node scripts/stg-quiz-font-audit.mjs
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
const origin = "http://localhost:5244";
const STANDARD = [12, 14, 16, 18, 20, 24, 30, 36];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await launchChromium();
for (const [lesson, step] of [["doodle-l1-meet-ai", "Checkpoint 1"], ["doodle-l4-find-where", "Checkpoint 1"]]) {
  for (const [w, h] of [[1920, 907], [1470, 695], [1194, 834]]) {
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 907 } })).newPage();
    await page.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
    await page.goto(`${origin}/projects/${lesson}?bypass=on`); await sleep(4000);
    const skip = page.getByText(/skip story/i).first(); if (await skip.isVisible().catch(() => false)) { await skip.click(); await sleep(1000); }
    await page.locator("button").filter({ hasText: new RegExp(step) }).filter({ hasText: /XP/ }).first().click(); await sleep(1200);
    await page.setViewportSize({ width: w, height: h }); await sleep(900);
    await page.getByTestId("quiz-start").click(); await sleep(1200);
    const r = await page.evaluate(() => {
      // on-screen px = CSS px x every transform scale on the way up (a rendered-height ratio picks up sub-pixel
      // rounding: a 27.5px line over a 28px offsetHeight read as x0.982)
      const scaleOf = (el) => { let k = 1; for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const t = getComputedStyle(p).transform; if (t && t !== "none") { const m = t.match(/matrix\(([^,]+),\s*([^,]+)/); if (m) k *= Math.hypot(parseFloat(m[1]), parseFloat(m[2])); } } return k; };
      const onScreen = (el) => Math.round(parseFloat(getComputedStyle(el).fontSize) * scaleOf(el) * 10) / 10;
      const q = [...document.querySelectorAll("p")].find((p) => p.offsetParent && /\?$/.test(p.innerText.trim()));
      const opt = document.querySelector("[data-quiz-option] span.font-extrabold:last-child");
      const chip = document.querySelector("[data-quiz-option] span[aria-hidden]");
      const k = opt ? scaleOf(opt) : null;
      return { layout: document.querySelector("[data-quiz-layout]")?.getAttribute("data-quiz-layout"), scale: k && Math.round(k * 1000) / 1000,
        question: q && { css: getComputedStyle(q).fontSize, screen: onScreen(q) }, answer: opt && { css: getComputedStyle(opt).fontSize, screen: onScreen(opt) }, chip: chip && { css: getComputedStyle(chip).fontSize, screen: onScreen(chip) } };
    });
    const bad = ["question", "answer", "chip"].filter((k) => r[k] && !STANDARD.includes(r[k].screen));
    console.log(`${bad.length ? "NON-STANDARD" : "ok          "} ${lesson.padEnd(22)} ${w}x${h} layout=${r.layout} scale=${r.scale} question ${r.question?.css}->${r.question?.screen} answer ${r.answer?.css}->${r.answer?.screen} chip ${r.chip?.css}->${r.chip?.screen}${bad.length ? "  (" + bad.join(", ") + ")" : ""}`);
    await page.close();
  }
}
await browser.close();
