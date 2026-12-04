// EVERY piece of text a child sees in the play quiz, in every state (PLAY-DESIGN-RULES.md 2): the question,
// the answers, the chips, the "tap an answer" hint, the Check button, the feedback strip, a prediction's
// "locked in" line, and the text drawn INSIDE a picture or figure (SVG labels). On-screen size = CSS px x
// every scale on the way up (an SVG label: its font size x the drawing's screen scale). Only
// 12 · 14 · 16 · 18 · 20 · 24 · 30 · 36 px may reach the screen; emoji are icons and are skipped.
// Offline :5244 preview (/preview-quiz.html?states=1). node scripts/stg-quiz-all-text-audit.mjs
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";
const origin = "http://localhost:5244";
const STANDARD = [12, 14, 16, 18, 20, 24, 30, 36];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await launchChromium();
const seen = new Map(); // "where | size" -> { n, sample, sizes }
for (const [w, h, size] of [[1227, 754, "big"], [850, 542, "mid"], [814, 675, "laptop"]]) {
  const page = await (await browser.newContext({ viewport: { width: 2 * w + 120, height: 1400 } })).newPage();
  await page.goto(`${origin}/preview-quiz.html?states=1&w=${w}&h=${h}`);
  await sleep(7000);
  const found = await page.evaluate(() => {
    const scaleOf = (el) => { let k = 1; for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const t = getComputedStyle(p).transform; if (t && t !== "none") { const m = t.match(/matrix\(([^,]+),\s*([^,]+)/); if (m) k *= Math.hypot(parseFloat(m[1]), parseFloat(m[2])); } } return k; };
    const isEmoji = (s) => !/[\p{L}\p{N}]/u.test(s);
    // a readable name for where a text sits, so one line covers every screen it appears on
    const where = (el) => {
      if (el.closest("[data-feedback-strip]")) return "feedback strip";
      if (el.closest("[data-question]")) return "question";
      if (el.closest("[data-quiz-check]")) return "Check button";
      if (el.closest("svg")) return el.closest("[data-quiz-option]") ? "answer picture: SVG label" : "figure: SVG label";
      const opt = el.closest("[data-quiz-option]");
      if (opt) return el.getAttribute("aria-hidden") != null || /rounded-full/.test(el.className) ? "answer chip" : "answer text";
      return `other: <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 40)}">`;
    };
    const out = [];
    for (const sec of document.querySelectorAll("section[data-state]")) {
      const box = sec.querySelector("[data-box]");
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.textContent.trim(); const el = n.parentElement;
        if (!text || isEmoji(text) || !el) continue;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; // not on screen
        const css = parseFloat(getComputedStyle(el).fontSize);
        const k = el instanceof SVGElement ? (el.getScreenCTM()?.a ?? 1) : scaleOf(el);
        out.push({ where: where(el), screen: Math.round(css * k * 10) / 10, css, text: text.slice(0, 30), case: sec.closest("div")?.parentElement?.querySelector("h2")?.firstChild?.textContent?.trim(), state: sec.getAttribute("data-state") });
      }
    }
    return out;
  });
  for (const f of found) {
    const key = `${size.padEnd(6)} ${f.where} | ${f.screen}px`;
    const s = seen.get(key) ?? { n: 0, samples: new Set(), ok: STANDARD.includes(f.screen), css: f.css };
    s.n++; if (s.samples.size < 3) s.samples.add(`${f.case}/${f.state}: "${f.text}"`); seen.set(key, s);
  }
  await page.close();
}
for (const [k, s] of [...seen].sort()) console.log(`${s.ok ? "ok          " : "NON-STANDARD"} ${k} (css ${s.css}px, ${s.n}x) e.g. ${[...s.samples].join(" · ")}`);
console.log(`${[...seen.values()].filter((s) => !s.ok).length} non-standard size groups`);
await browser.close();
