// Every play-look layout and format through every state (preview-quiz.html, the real quiz player), at two
// panel sizes. States: idle · wrong pick (one retry left) · retry spent (the right answer shown dashed) ·
// right pick · Check mode: selected, then checked · prediction: locked in. Per screen it measures: a tile's
// text cut off, the answers running past the panel, the question box needing a scrollbar, page errors.
// node scripts/stg-quiz-states.mjs <outDir>
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const out = process.argv[2] ?? "/tmp/quiz-states";
const origin = "http://localhost:5244";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const real = JSON.parse(readFileSync(new URL("../client/src/preview-quiz-cases.json", import.meta.url), "utf8"));
const rightOf = { pictures: "Testing it", "question-picture": "Making examples", "check-mode": "A circle named “Circle”" };
for (const c of real) rightOf[c.id] = c.beat.options.find((o) => o.correct)?.label;
const ids = [...real.map((c) => c.id), "pictures", "question-picture", "check-mode", "prediction"];
const browser = await chromium.launch();
const rows = [];
for (const [w, h, size] of [[1100, 600, "big"], [780, 520, "laptop"]]) {
  for (const id of ids) {
    // a fresh context per run: answers are saved, so every state starts from a clean question
    const states = id === "check-mode" ? ["idle", "selected", "checked-right"] : id === "prediction" ? ["idle", "locked"] : ["idle", "wrong", "retry-spent", "right"];
    for (const state of states) {
      const ctx = await browser.newContext({ viewport: { width: w + 80, height: h + 120 } });
      const page = await ctx.newPage();
      const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 140)));
      await page.goto(`${origin}/preview-quiz.html?case=${id}&w=${w}&h=${h}`); await sleep(1500);
      const tiles = page.locator("[data-quiz-option]");
      const labels = await tiles.allTextContents();
      const R = labels.findIndex((t) => rightOf[id] && t.includes(rightOf[id]));
      const wrongs = labels.map((_, k) => k).filter((k) => k !== R);
      if (state === "wrong") await tiles.nth(wrongs[0]).click();
      // two answers: the one wrong pick already spends the try, so there is no second wrong to tap
      if (state === "retry-spent") { await tiles.nth(wrongs[0]).click(); await sleep(500); if (wrongs[1] !== undefined && await tiles.nth(wrongs[1]).isEnabled()) await tiles.nth(wrongs[1]).click(); }
      if (state === "right") await tiles.nth(R).click();
      if (state === "selected") await tiles.nth(R).click();
      if (state === "checked-right") { await tiles.nth(R).click(); await sleep(300); await page.locator("[data-quiz-check]").click(); }
      if (state === "locked") await tiles.nth(1).click();
      await sleep(state === "idle" ? 200 : 700);
      const m = await page.evaluate(() => {
        const box = document.querySelector("[data-box]").getBoundingClientRect();
        const t = [...document.querySelectorAll("[data-quiz-option]")];
        const cut = t.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.trim().slice(0, 24));
        const past = t.filter((e) => { const r = e.getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1; }).length;
        const panel = document.querySelector("[data-quiz-option]")?.closest(".overflow-y-auto");
        return { layout: document.querySelector("[data-quiz-layout]")?.getAttribute("data-quiz-layout"), states: t.map((e) => e.getAttribute("data-quiz-state")), cut, past, scrolls: panel ? panel.scrollHeight > panel.clientHeight + 1 : null };
      });
      await page.screenshot({ path: `${out}/${size}-${id}-${state}.png`, clip: { x: 0, y: 0, width: w + 80, height: h + 90 } });
      rows.push({ size, id, state, ...m, errors });
      await ctx.close();
    }
  }
}
for (const r of rows) {
  const bad = r.cut.length || r.past || r.scrolls || r.errors.length;
  console.log(`${bad ? "CHECK" : "ok   "} ${r.size.padEnd(6)} ${r.id.padEnd(17)} ${r.state.padEnd(13)} layout=${r.layout} states=${r.states.join(",")}${r.cut.length ? " CUT:" + r.cut.join("|") : ""}${r.past ? " PAST:" + r.past : ""}${r.scrolls ? " SCROLLS" : ""}${r.errors.length ? " ERR:" + r.errors[0] : ""}`);
}
await browser.close();
