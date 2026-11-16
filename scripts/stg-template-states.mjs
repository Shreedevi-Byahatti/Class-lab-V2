// Every play template (client/src/components/templates) in every state, on the three real lesson panels, in
// the real player (/preview-templates.html, offline :5244). Per screen (PLAY-DESIGN-RULES.md):
//   the board does not scroll; nothing sits under the feedback strip; every text is a standard size
//   (12 14 16 18 20 · glyphs and emoji excepted); the tile states and the strip tone; page errors.
// node scripts/stg-template-states.mjs <outDir> [caseId ...]
import { chromium, webkit } from "playwright";
// ENGINE=webkit runs the same checks in Safari's engine (test plan R7)
const engine = process.env.ENGINE === "webkit" ? webkit : chromium;
const out = process.argv[2] ?? "/tmp/template-states";
const only = process.argv.slice(3);
const origin = "http://localhost:5244";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CASES = ["choice-single", "choice-confirm", "choice-multi", "choice-words", "match", "reveal", "rounds", "rounds-drag", "match-drag", "run"].filter((c) => !only.length || only.includes(c));
const STANDARD = ["12px", "14px", "16px", "18px", "20px"];
const browser = await engine.launch();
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
      // ON-SCREEN size = CSS px x every transform scale on the way up (a scaled board once hid here)
      const scaleOf = (el) => { let k = 1; for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const t = getComputedStyle(p).transform; if (t && t !== "none") { const m = t.match(/matrix\(([^,]+),\s*([^,]+)/); if (m) k *= Math.hypot(parseFloat(m[1]), parseFloat(m[2])); } } return k; };
      const off = {};
      for (const el of sec.querySelectorAll("[data-activity-frame] *")) {
        if (el.tagName === "STYLE" || ![...el.childNodes].some((n) => n.nodeType === 3 && /[A-Za-z0-9]/.test(n.textContent))) continue;
        const px = Math.round(parseFloat(getComputedStyle(el).fontSize) * scaleOf(el) * 10) / 10;
        if (![12, 14, 16, 18, 20].includes(px)) off[px + "px"] = el.textContent.trim().slice(0, 24);
      }
      // tile text never touches a side: every text inside a tile keeps 12px or more from the tile's edges
      const tight = [];
      for (const tile of sec.querySelectorAll("[data-activity-frame] [data-tile-state], [data-activity-frame] [data-mark]")) {
        const tr = tile.getBoundingClientRect();
        for (const el of tile.querySelectorAll("span")) {
          if (![...el.childNodes].some((n) => n.nodeType === 3 && /[A-Za-z0-9]/.test(n.textContent))) continue;
          const r = el.getBoundingClientRect(); if (!r.width) continue;
          const gap = Math.min(r.left - tr.left, tr.right - r.right);
          if (gap < 12) tight.push(`${el.textContent.trim().slice(0, 16)}:${Math.round(gap)}px`);
        }
      }
      return {
        tight,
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
  const bad = r.scrolls || r.under || Object.keys(r.off).length || r.errors.length || r.tight.length;
  console.log(`${bad ? "CHECK" : "ok   "} ${r.screen.padEnd(6)} ${r.id.padEnd(15)} ${r.state.padEnd(32)} strip=${r.strip.padEnd(8)} tiles=${r.tiles}${r.check ? " [Check]" : ""}${r.scrolls ? " SCROLLS" : ""}${r.under ? " UNDER-STRIP:" + r.under : ""}${Object.keys(r.off).length ? " OFF-SCALE:" + JSON.stringify(r.off) : ""}${r.tight.length ? " TIGHT:" + r.tight.join(",") : ""}${r.errors.length ? " ERR:" + r.errors[0] : ""}`);
}
console.log(`${rows.length} screens, ${rows.filter((r) => r.scrolls || r.under || Object.keys(r.off).length || r.errors.length || r.tight.length).length} to check`);
await browser.close();
