// First screen of every step at a given size: screenshot, page overflow, and text clipped by its box. Offline.
//   node sizes.cjs <outDir> <WxH> <lessonId...>
const ROOT = require("path").resolve(__dirname, "../../.."); // the repo root (this kit lives in docs/studio/play-kit)
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const [, , OUT, size, ...ids] = process.argv; const [W, H] = size.split("x").map(Number); const O = "http://localhost:5243";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}); const summary = [];
  for (const id of ids) {
    const lesson = JSON.parse(fs.readFileSync(`${ROOT}/client/src/data/projects/${id}.json`, "utf8"));
    const dir = path.join(OUT, `${id}-${size}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: W, height: H } });
    await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === O && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
    await p.goto(`${O}/projects/${id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 90000 }); await sleep(3500);
    await p.screenshot({ path: path.join(dir, "000-story.png") });
    await p.evaluate(async (lid) => { try { const m = await import("/src/store.ts"); m.useStore.getState().markIntroSeen(lid); } catch {} }, id);
    for (let k = 0; k < 12; k++) { const s = p.locator('[aria-label="Start the game"]:visible, button:visible:has-text("SKIP STORY"), button:visible:has-text("SKIP →"), button:visible:has-text("Let\'s go")').first(); if (!(await s.count())) break; await s.click({ timeout: 1500 }).catch(() => {}); await sleep(500); }
    const rows = [];
    for (let i = 0; i < lesson.tasks.length; i++) {
      const t = lesson.tasks[i];
      await p.evaluate((tid) => window.__selectTask && window.__selectTask(tid), t.id); await sleep(1300);
      const m = await p.evaluate(() => {
        const de = document.documentElement; const out = { hScroll: de.scrollWidth > innerWidth + 1, vScroll: de.scrollHeight > innerHeight + 1, clipped: [] };
        for (const el of document.querySelectorAll("body *")) {
          const s = getComputedStyle(el); if (s.visibility === "hidden" || s.display === "none") continue;
          const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 12 || r.bottom < 0 || r.top > innerHeight) continue;
          const clips = (s.overflowY === "hidden" || s.overflowX === "hidden" || s.textOverflow === "ellipsis");
          const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2);
          if (clips && hasText && (el.scrollHeight > el.clientHeight + 3 || el.scrollWidth > el.clientWidth + 3)) out.clipped.push(el.textContent.trim().replace(/\s+/g, " ").slice(0, 50));
        }
        return out;
      });
      await p.screenshot({ path: path.join(dir, `${String(i + 1).padStart(2, "0")}-${t.id}.png`) });
      rows.push({ n: i + 1, id: t.id, ...m });
    }
    const bad = rows.filter((r) => r.hScroll || r.clipped.length);
    summary.push({ id, size, steps: rows.length, hScroll: rows.filter((r) => r.hScroll).length, clippedSteps: rows.filter((r) => r.clipped.length).length, errors: errs.length });
    fs.writeFileSync(path.join(dir, "sizes.json"), JSON.stringify({ rows, errs }, null, 2));
    console.log(`${id} ${size}: ${rows.length} steps, page-wide scroll on ${rows.filter((r) => r.hScroll).length}, clipped text on ${rows.filter((r) => r.clipped.length).length}, errors ${errs.length}`);
    for (const r of bad.slice(0, 6)) console.log(`   step ${r.n} ${r.id}: ${r.hScroll ? "h-scroll " : ""}${r.clipped.slice(0, 3).map((c) => JSON.stringify(c)).join(" ")}`);
    await ctx.close();
  }
  await b.close();
})();
