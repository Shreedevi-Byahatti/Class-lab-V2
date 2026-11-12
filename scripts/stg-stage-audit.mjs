/**
 * The play stage engine audit (docs/ai-studio/g1-2/STAGE-ENGINE-TEST-PLAN.md, R4), Teach the Machine L1-L5.
 * Offline dev client on :5244, teacher view. Every slide of every step, and the FIRST screen of every board
 * (LabConcepts and Studio), at the three real screens. Per screen:
 *   k            the stage scale the frame / slide got (data-stage-k): must be 1 / 1.29 / 1.44 by screen
 *   inScale      texts that sit inside a CSS scale transform (must be 0: type is fixed)
 *   off          on-screen text sizes off the type scale (12 14 16 18 20 24 30 36)
 *   scroll       a board frame that scrolls (must be false)
 *   node scripts/stg-stage-audit.mjs
 */
import { chromium, webkit } from "playwright";
// ENGINE=webkit runs the same checks in Safari's engine (test plan R7)
const engine = process.env.ENGINE === "webkit" ? webkit : chromium;
import { readFileSync } from "node:fs";
const origin = "http://localhost:5244";
const IDS = ["doodle-l1-meet-ai", "doodle-l2-make-examples", "doodle-l3-how-it-answers", "doodle-l4-find-where", "doodle-l5-make-better"];
const SIZES = process.env.SIZES ? JSON.parse(process.env.SIZES) : [[1470, 695], [1194, 834], [1920, 907]];
const STANDARD = new Set([12, 14, 16, 18, 20, 24, 30, 36]);
const browser = await engine.launch();
const rows = [];
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin === origin && !u.pathname.startsWith("/api/") ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 140)));
  page.on("console", (m) => { if (m.type() === "error" && /ResizeObserver/.test(m.text())) errors.push("ResizeObserver: " + m.text().slice(0, 100)); });
  for (const id of IDS) {
    const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
    await page.goto(`${origin}/projects/${id}?bypass=on`); await page.waitForTimeout(2500);
    for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(300); } else break; }
    for (const t of lesson.tasks) {
      await page.evaluate((tid) => window.__selectTask(tid), t.id); await page.waitForTimeout(800);
      for (let s = 0; s < 16; s++) {
        const m = await page.evaluate(() => {
          const scaleOf = (el) => { let k = 1; for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const t = getComputedStyle(a).transform; if (t && t !== "none") { const mm = t.match(/matrix\(([^,]+),\s*([^,]+)/); if (mm) k *= Math.hypot(parseFloat(mm[1]), parseFloat(mm[2])); } } return k; };
          const stage = document.querySelector("main"); if (!stage) return null;
          const frame = document.querySelector("[data-activity-frame]");
          const kEl = frame ?? document.querySelector("[data-stage-k]");
          const sizes = {}; let inScale = 0; const inScaleEx = [];
          const tw = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT); let n;
          while ((n = tw.nextNode())) {
            const t = n.textContent.trim(); if (!t || !/[A-Za-z0-9]/.test(t)) continue;
            const el = n.parentElement; if (!el.offsetParent || el.closest("aside, nav, [data-rail], style")) continue;
            if (el.closest("svg")) continue; // a drawing's own glyphs (step badges); counted by the slide audit
            const k = scaleOf(el); if (Math.abs(k - 1) > 0.01 && el.closest("[data-beat-panel]")) { inScale++; if (inScaleEx.length < 2) inScaleEx.push(t.slice(0, 20)); }
            const px = Math.round(parseFloat(getComputedStyle(el).fontSize) * k * 10) / 10; (sizes[px] = sizes[px] || []).length < 2 && sizes[px].push(t.slice(0, 20));
          }
          const body = frame?.querySelector(".play-type");
          return { board: frame?.getAttribute("data-activity-task") ?? null, k: kEl ? Number(kEl.getAttribute(frame ? "data-stage-k" : "data-stage-k")) : null, inScale, inScaleEx, sizes,
            scroll: body && body.scrollHeight > body.clientHeight + 1 ? body.scrollHeight - body.clientHeight : 0 };
        });
        if (m) rows.push({ size: `${w}x${h}`, lesson: id.replace("doodle-", "").slice(0, 2), task: t.id, slide: s, ...m });
        if (m?.board) break; // a board: its first screen is audited; its states are the template-states check
        const pill = page.getByTestId("stack-reveal"); if (await pill.isVisible().catch(() => false)) { await pill.click(); await page.waitForTimeout(250); continue; }
        const next = page.locator("button:visible").filter({ hasText: /^Next →$|^Next part of this step/ }).last();
        if (!(await next.count()) || await next.isDisabled().catch(() => true)) break;
        await next.click(); await page.waitForTimeout(450);
      }
    }
  }
  rows.push({ size: `${w}x${h}`, errors });
  await ctx.close();
}
await browser.close();
const out = {};
for (const r of rows) {
  const s = (out[r.size] = out[r.size] || { screens: 0, boards: 0, k: {}, inScale: [], off: {}, scroll: [], errors: [] });
  if (r.errors) { s.errors = r.errors.slice(0, 3); continue; }
  s.screens++; if (r.board) s.boards++;
  s.k[r.k] = (s.k[r.k] ?? 0) + 1;
  if (r.inScale) s.inScale.push(`${r.lesson}/${r.task}: ${r.inScaleEx.join(" | ")}`);
  for (const [px, ex] of Object.entries(r.sizes)) if (!STANDARD.has(Number(px))) (s.off[px] = s.off[px] || []).length < 3 && s.off[px].push(`${r.lesson}/${r.task}: ${ex[0]}`);
  if (r.scroll) s.scroll.push(`${r.lesson}/${r.task} ${r.board ?? ""} +${r.scroll}px`);
}
for (const s of Object.values(out)) s.inScale = s.inScale.slice(0, 6);
console.log(JSON.stringify(out, null, 1));
