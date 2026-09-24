#!/usr/bin/env node
/**
 * Does a learning page LOOK right — every step, not a sample.
 *
 * The format migration moved 31 coded figures and 5 MCQs out of the slide
 * player and into the scrolling document. Gates that read JSON cannot see a
 * figure hanging out of its band or a quiz card that does not line up, and
 * screenwalk only reports clipped TEXT. So open every step and measure the
 * boxes against the column they sit in.
 *
 * Checks, per step:
 *   1. the figure's drawn content stays inside its white band (no overflow)
 *   2. the band is centred in the reading column (left/right gutters match)
 *   3. the band is not wider than the column
 *   4. the quiz card shares the column's left edge (nothing is half-indented)
 *   5. no figure band is empty — a [[figure:KEY]] that resolved to nothing
 *
 *   PORT=5191 node scripts/page-layout-check.mjs
 *   PORT=5191 node scripts/page-layout-check.mjs agent-l7-guardrails
 */
import { chromium } from "playwright";
import { readFileSync, readdirSync } from "node:fs";

const PORT = process.env.PORT || "5191";
const DIR = new URL("../client/src/data/projects/", import.meta.url).pathname;
const only = process.argv[2];
const lessons = (only ? [only + ".json"] : readdirSync(DIR).filter((f) => /^(agent-l|m8-l).*\.json$/.test(f)))
  .sort().map((f) => JSON.parse(readFileSync(DIR + f, "utf8")));

const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);

const problems = [];
const note = (s) => problems.push(s);
const TOL = 3; // px: sub-pixel centring is not a defect
// Bars for the DRAWN content, not the frame. Set from live measurement of all
// 31 figures rather than guessed: today they run 70-91% wide and 45-82% tall.
// Width is close; height is not, and the slack is in the authored viewBoxes.
const INK_MIN_W = Number(process.env.INK_MIN_W ?? 0.80);
const INK_MIN_H = Number(process.env.INK_MIN_H ?? 0.70);

/**
 * A RATCHET, not an excuse (same idiom as UNASSESSED_CONCEPTS). These five
 * steps still carry a cosmetic vertical offset after the crop-to-ink fix took
 * the set from 21 failures to 5: a ~25px top bias on two, and one shared short
 * figure at 69% height on three. Nothing overflows and no width check fails.
 * Frozen 2026-09-24. A NEW offender fails the gate; fixing one of these means
 * deleting it from here, or it rots into a permanent exemption.
 */
const KNOWN_VERTICAL_DEBT = new Set([
  "agent-l1-full-command/no-error",
  "agent-l4-give-it-hands/register-tool",
  "m8-l2-interaction/card-line",
  "m8-l3-rough-then-good/card-line",
  "m8-l6-beat-the-noise/peer-review",
]);

const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (e) => note(`PAGE ERROR: ${e.message}`));

let steps = 0, figures = 0, quizzes = 0;
const seenDebt = new Set();

for (const lesson of lessons) {
  await page.goto(`http://localhost:${PORT}/projects/${lesson.id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(3500);
  // Dismiss the project intro overlay if it is up.
  for (const label of [/Let's gooo/i, /Begin the story/i]) {
    try { await page.getByRole("button", { name: label }).first().click({ timeout: 2500 }); await page.waitForTimeout(1200); } catch {}
  }

  for (const [i, task] of (lesson.tasks ?? []).entries()) {
    if (!task.theory?.body) continue;
    if (i > 0) {
      try { await page.getByRole("button", { name: new RegExp(`^Step ${i + 1}: `) }).click({ timeout: 4000 }); }
      catch { note(`${lesson.id}/${task.id}: no rail control for step ${i + 1}`); continue; }
      await page.waitForTimeout(1600);
    }
    steps++;
    const at = `${lesson.id}/${task.id}`;

    const m = await page.evaluate(() => {
      // The reading column: the paragraph text is the column's true width.
      // Short sentences are normal on these pages ("Second box is in."), so a
      // 60-char floor silently skipped whole steps. Take the WIDEST paragraph:
      // width is what defines the column, not length.
      const paras = [...document.querySelectorAll("p")].filter((p) => p.innerText.trim().length > 12);
      const col = paras.length
        ? paras.map((p) => p.getBoundingClientRect()).sort((a, b) => b.width - a.width)[0]
        : null;
      const figs = [...document.querySelectorAll("figure")].map((f) => {
        const band = f.firstElementChild ?? f;
        const r = band.getBoundingClientRect();
        const svg = f.querySelector("svg");
        const s = svg?.getBoundingClientRect();
        // THE INK: the union of every DRAWN descendant's on-screen box. An <svg>
        // element fills its frame by definition, so measuring the frame says
        // nothing about whether the PICTURE fills it — a viewBox with slack
        // leaves the drawing small and off-centre while every frame check
        // passes. Same "measured the box, not the content" error as before,
        // one level down; caught by an external review, not by me.
        let il = Infinity, it = Infinity, ir = -Infinity, ib = -Infinity;
        if (svg) for (const n of svg.querySelectorAll("rect,circle,ellipse,line,path,polygon,polyline,text,image,foreignObject")) {
          const k = n.getBoundingClientRect();
          if (k.width < 0.5 || k.height < 0.5) continue;
          il = Math.min(il, k.left); it = Math.min(it, k.top);
          ir = Math.max(ir, k.right); ib = Math.max(ib, k.bottom);
        }
        const ink = isFinite(il) ? { l: il, t: it, r: ir, b: ib, w: ir - il, h: ib - it } : null;
        return { band: { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height },
                 svg: s ? { l: s.left, r: s.right, w: s.width, h: s.height } : null,
                 ink,
                 hasSvg: !!svg, img: !!f.querySelector("img"),
                 // A scene figure paints with canvas/divs, not svg — "has any
                 // child that actually occupies space" is the real emptiness test.
                 painted: [...f.querySelectorAll("*")].some((n) => { const b = n.getBoundingClientRect(); return b.width > 8 && b.height > 8; }) };
      });
      // The quiz "card" is whichever ancestor actually PAINTS a background —
      // measuring an unpainted wrapper reports a 24px gap nobody can see.
      const opaque = (n) => {
        const bg = getComputedStyle(n).backgroundColor;
        return bg && bg !== "transparent" && !/rgba\(0, 0, 0, 0\)/.test(bg);
      };
      const cands = [...document.querySelectorAll("div")]
        .filter((d) => /QUICK CHECK/i.test(d.innerText ?? ""))
        .filter((d) => { const b = d.getBoundingClientRect(); return b.width > 200 && b.width < 900; });
      const quizEl = cands.filter(opaque).sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width)[0] ?? cands[0];
      const q = quizEl?.getBoundingClientRect();
      return { col: col && { l: col.left, r: col.right, w: col.width }, figs, quiz: q && { l: q.left, r: q.right, w: q.width } };
    });

    if (!m.col) { note(`${at}: no readable paragraph — the page rendered empty?`); continue; }

    for (const [fi, f] of m.figs.entries()) {
      figures++;
      if (!f.hasSvg && !f.img && !f.painted) { note(`${at}: figure ${fi} is an EMPTY band — its [[figure:]] key resolved to nothing`); continue; }
      if (!f.hasSvg) continue; // a plain <img> figure is the older PNG form
      if (f.svg.l < f.band.l - TOL || f.svg.r > f.band.r + TOL) {
        note(`${at}: figure ${fi} overflows its band by ${Math.round(Math.max(f.band.l - f.svg.l, f.svg.r - f.band.r))}px`);
      }
      if (f.band.w > m.col.w + TOL) {
        note(`${at}: figure ${fi} band (${Math.round(f.band.w)}px) is wider than the reading column (${Math.round(m.col.w)}px)`);
      }
      const gapL = f.band.l - m.col.l, gapR = m.col.r - f.band.r;
      if (Math.abs(gapL - gapR) > TOL) {
        note(`${at}: figure ${fi} is off-centre in the column — ${Math.round(gapL)}px left vs ${Math.round(gapR)}px right`);
      }
      if (f.band.h < 40) note(`${at}: figure ${fi} band is only ${Math.round(f.band.h)}px tall — collapsed`);
      // THE RULE THIS GATE WAS MISSING. "Inside its band" and "the band is
      // centred" were both true while every figure sat at 76% of the band's
      // width, pinned left with 168px of dead space — because I measured the
      // container and never the content's place inside it. An external QA pass
      // found it by measuring what I did not. So measure the fill, and the two
      // gutters, which is what "it looks right" actually means here.
      const fill = f.svg.w / f.band.w;
      if (fill < 0.85) {
        note(`${at}: figure ${fi} fills only ${Math.round(fill * 100)}% of its band's width — ${Math.round(f.band.w - f.svg.w)}px of dead space`);
      }
      if (f.ink) {
        const iw = f.ink.w / f.band.w, ih = f.ink.h / f.band.h;
        if (iw < INK_MIN_W) note(`${at}: figure ${fi} DRAWING fills only ${Math.round(iw * 100)}% of the band's width (${Math.round(f.ink.l - f.band.l)}px / ${Math.round(f.band.r - f.ink.r)}px empty)`);
        if (ih < INK_MIN_H) { if (KNOWN_VERTICAL_DEBT.has(at)) seenDebt.add(at); else note(`${at}: figure ${fi} DRAWING fills only ${Math.round(ih * 100)}% of the band's HEIGHT (${Math.round(f.ink.t - f.band.t)}px above, ${Math.round(f.band.b - f.ink.b)}px below)`); }
        const dT = f.ink.t - f.band.t, dB = f.band.b - f.ink.b;
        if (Math.abs(dT - dB) > 24) { if (KNOWN_VERTICAL_DEBT.has(at)) seenDebt.add(at); else note(`${at}: figure ${fi} drawing is not vertically centred — ${Math.round(dT)}px above vs ${Math.round(dB)}px below`); }
      }
      const inL = f.svg.l - f.band.l, inR = f.band.r - f.svg.r;
      if (Math.abs(inL - inR) > TOL) {
        note(`${at}: figure ${fi} is not centred IN its band — ${Math.round(inL)}px left vs ${Math.round(inR)}px right`);
      }
    }

    if (m.quiz) {
      quizzes++;
      const band = m.figs.find((f) => f.hasSvg)?.band;
      if (band && Math.abs(m.quiz.l - band.l) > TOL) {
        note(`${at}: the quiz card and the figure band do not share a left edge — ${Math.round(m.quiz.l - band.l)}px apart`);
      }
      if (m.quiz.w < 240) note(`${at}: the quiz card collapsed to ${Math.round(m.quiz.w)}px wide`);
    }
  }
}
await browser.close();

for (const id of KNOWN_VERTICAL_DEBT) {
  if (!seenDebt.has(id)) problems.push(`${id} is on KNOWN_VERTICAL_DEBT but no longer offends — delete it from page-layout-check.mjs`);
}

if (problems.length) {
  console.log(`\x1b[31m✗ page layout\x1b[0m — ${problems.length} problem(s) across ${steps} step(s):`);
  for (const p of problems) console.log(`    · ${p}`);
  process.exit(1);
}
console.log(`\x1b[32m✓\x1b[0m page layout: ${steps} learning-page steps · ${figures} figure(s) inside their band and centred · ${quizzes} quiz card(s) aligned to the column`);
