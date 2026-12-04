// The quiz-look change must not touch any lesson that does not opt in (Suneet 2026-11-12: "check mcq live in
// demo lessons and all other, it should not break anything"). For one quiz step per lesson, the same steps run
// on the OLD build (:5245, a clean copy of staging 975288c5) and the NEW one (:5244): open the step, Start the
// quiz if it has an intro, capture the question panel's HTML, tap a wrong answer, capture again. Identical HTML
// = nothing changed for that lesson. node scripts/stg-quiz-regression.mjs <cases.json> <outDir>
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const cases = JSON.parse(readFileSync(process.argv[2], "utf8"));
const out = process.argv[3] ?? "/tmp/quiz-regression";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await launchChromium();

async function run(origin, c, tag) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  try {
    await page.goto(`${origin}/projects/${c.lesson}?bypass=on`, { waitUntil: "domcontentloaded" });
    await sleep(3500);
    for (let k = 0; k < 4; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await sleep(500); } else break; }
    await page.evaluate((id) => window.__selectTask?.(id), c.task); await sleep(1500);
    // reach the question: Start an intro, else page forward until the first answer shows
    const find = () => page.evaluate((label) => {
      const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent && x.textContent.includes(label));
      const panel = b?.closest(".overflow-y-auto");
      return panel ? panel.outerHTML : null;
    }, c.first);
    let html = await find();
    for (let k = 0; k < 10 && !html; k++) {
      const start = page.getByTestId("quiz-start");
      if (await start.isVisible().catch(() => false)) await start.click();
      else {
        const nx = page.locator("button", { hasText: /^(Next\s*→|👀.*)$/ }).first();
        if (await nx.isVisible().catch(() => false) && await nx.isEnabled()) await nx.click(); else break;
      }
      await sleep(1100); html = await find();
    }
    if (!html) return { tag, reached: false, errors };
    await page.screenshot({ path: `${out}/${c.lesson}-${tag}-1.png` });
    let after = null;
    if (c.wrong) {
      // never the header's profile button: its random demo number ("#4527") can contain a short answer like "4"
      await page.locator("button", { hasText: c.wrong }).filter({ hasNotText: /devbypass/ }).first().click().catch(() => {});
      await sleep(1300); after = await find();
      await page.screenshot({ path: `${out}/${c.lesson}-${tag}-2.png` });
    }
    return { tag, reached: true, html, after, errors };
  } catch (e) { return { tag, reached: false, errors: [...errors, String(e).slice(0, 160)] }; }
  finally { await ctx.close(); }
}

const rows = [];
for (const c of cases) {
  const a = await run("http://localhost:5245", c, "old");
  const b = await run("http://localhost:5244", c, "new");
  const same = a.reached && b.reached && a.html === b.html && a.after === b.after;
  rows.push({ lesson: c.lesson, task: c.task, play: !!c.quizLook, reachedOld: a.reached, reachedNew: b.reached, sameFirst: a.html === b.html, sameAfterWrong: a.after === b.after, same, errorsOld: a.errors, errorsNew: b.errors });
  console.log(`${same ? "SAME   " : c.quizLook ? "CHANGED (play look, expected)" : "DIFF!! "} ${c.lesson} / ${c.task}  reached ${a.reached}/${b.reached}  newErrors ${b.errors.length}`);
}
writeFileSync(`${out}/result.json`, JSON.stringify(rows, null, 1));
await browser.close();
