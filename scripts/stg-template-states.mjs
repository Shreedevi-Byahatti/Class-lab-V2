// Every play template (client/src/components/templates) in every state, on the three real lesson panels, in
// the real player (/preview-templates.html, offline :5244). Per screen (PLAY-DESIGN-RULES.md):
//   the board does not scroll; nothing sits under the feedback strip; every text is a standard size
//   (12 14 16 18 20 · glyphs and emoji excepted); the tile states and the strip tone; page errors.
// node scripts/stg-template-states.mjs <outDir> [caseId ...]
import { chromium } from "playwright";
const out = process.argv[2] ?? "/tmp/template-states";
const only = process.argv.slice(3);
const origin = "http://localhost:5244";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CASES = ["choice-single", "choice-confirm", "choice-multi", "choice-words", "match", "reveal", "rounds"].filter((c) => !only.length || only.includes(c));
const STANDARD = ["12px", "14px", "16px", "18px", "20px"];
const browser = await chromium.launch();
const rows = [];
for (const screen of ["mid", "laptop", "big"]) {
  for (const id of CASES) {
    const ctx = await browser.newContext({ viewport: { width: 2600, height: 1500 } });
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    await page.goto(`${origin}/preview-templates.html?case=${id}&screen=${screen}`);
    await sleep(7500); // the longest script is 6 taps, 650ms apart, after the board mounts
    const panels = await page.evaluate(() => [...document.querySelectorAll("section[data-state]")].map((sec) => {
      const frame = sec.querySelector("[data-activity-frame] .play-type");
      const strip = sec.querySelector("[data-feedback-strip]");
      const stripTop = strip?.getBoundingClientRect().top;
      const tiles = [...sec.querySelectorAll("[data-activity-frame] button, [data-activity-frame] [data-testid]")];
      const under = strip ? tiles.filter((t) => { const r = t.getBoundingClientRect(); return r.height && r.bottom > stripTop + 1; }).length : 0;
      const off = {};
      for (const el of sec.querySelectorAll("[data-activity-frame] *")) {
        if (el.tagName === "STYLE" || ![...el.childNodes].some((n) => n.nodeType === 3 && /[A-Za-z0-9]/.test(n.textContent))) continue;
        const fs = getComputedStyle(el).fontSize;
        if (!["12px", "14px", "16px", "18px", "20px"].includes(fs)) off[fs] = el.textContent.trim().slice(0, 24);
      }
      return {
        state: sec.getAttribute("data-state"),
        scrolls: frame ? frame.scrollHeight > frame.clientHeight + 1 : null,
        under, off,
        strip: strip?.getAttribute("data-feedback-strip") ?? "-",
        tiles: [...sec.querySelectorAll("[data-tile-state]")].map((t) => t.getAttribute("data-tile-state")[0]).join(""),
        check: !!sec.querySelector("[data-quiz-check]"),
      };
    }));
    const secs = page.locator("section[data-state]");
    for (let k = 0; k < panels.length; k++) await secs.nth(k).screenshot({ path: `${out}/${screen}-${id}-${k}-${panels[k].state.replace(/[^a-z0-9]+/gi, "-")}.png` });
    for (const p of panels) rows.push({ screen, id, ...p, errors });
    await ctx.close();
  }
}
for (const r of rows) {
  const bad = r.scrolls || r.under || Object.keys(r.off).length || r.errors.length;
  console.log(`${bad ? "CHECK" : "ok   "} ${r.screen.padEnd(6)} ${r.id.padEnd(15)} ${r.state.padEnd(32)} strip=${r.strip.padEnd(8)} tiles=${r.tiles}${r.check ? " [Check]" : ""}${r.scrolls ? " SCROLLS" : ""}${r.under ? " UNDER-STRIP:" + r.under : ""}${Object.keys(r.off).length ? " OFF-SCALE:" + JSON.stringify(r.off) : ""}${r.errors.length ? " ERR:" + r.errors[0] : ""}`);
}
console.log(`${rows.length} screens, ${rows.filter((r) => r.scrolls || r.under || Object.keys(r.off).length || r.errors.length).length} to check`);
await browser.close();
