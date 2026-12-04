#!/usr/bin/env node
/**
 * Layout gate for the coded lesson diagrams.
 *
 * These figures fail in ways review never catches and typecheck cannot see: a
 * caption three words too long silently runs past the frame, a name tag lands
 * on the label under it, a figure sits 40px left of centre so a page of them
 * looks drunk. So they get measured, in a real browser, against the real font.
 *
 * It measures in PAGE coordinates, not SVG user units, because the two diagram
 * families are built differently — DoodleDiagrams positions everything inside
 * one 500-wide viewBox, DoodleStoryDiagrams composes many small icon SVGs with
 * CSS flex — and only the rendered box is common ground. (An earlier version
 * read the first <svg>'s viewBox and reported phantom 1px overflows on every
 * flex figure, because it was measuring a bunting icon's own viewBox.)
 *
 *   1. OVERFLOW   painted outside the figure's own box
 *   2. COLLISION  two pieces of text on top of each other
 *   3. OFF-CENTRE content whose midpoint is far from the figure's
 *   4. DEAD SPACE a figure much taller than what it holds
 *
 *   pnpm check:diagrams              # needs the dev server on :5186
 *   pnpm check:diagrams --json       # machine-readable, for fixing in bulk
 */
import { launchChromium } from "./lib/browser.cjs";
import { chromium } from "playwright";

const URL = process.env.DIAGRAM_URL ?? "http://localhost:5186/preview-doodlediagrams.html";
const JSON_OUT = process.argv.includes("--json");
const TOL = { centre: 26, dead: 34, overlap: 2.5, edge: 1.5 };

const browser = await launchChromium();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForSelector("[data-diagram]", { timeout: 15000 });
await page.waitForTimeout(1000); // let entrance animations finish

const report = await page.evaluate((TOL) => {
  const out = [];
  const cards = document.querySelectorAll("[data-diagram]");

  for (const card of cards) {
    const key = card.getAttribute("data-diagram");
    // the figure itself: the aria-hidden box both families render
    const root = card.querySelector('[aria-hidden]') ?? card.querySelector("svg")?.parentElement;
    if (!root) continue;
    const R = root.getBoundingClientRect();
    if (!R.width || !R.height) continue;
    const issues = [];

    const visible = (el) => {
      const cs = getComputedStyle(el);
      return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) >= 0.05;
    };

    // painted leaves: svg shapes, and HTML elements whose own text is rendered
    const leaves = [];
    for (const el of root.querySelectorAll("rect,circle,ellipse,path,polyline,polygon,line,text,span,p,div")) {
      if (el.closest("defs") || !visible(el)) continue;
      const isSvg = el.ownerSVGElement != null || el.tagName.toLowerCase() === "svg";
      const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!isSvg && !ownText) continue; // a layout div paints nothing itself
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      leaves.push({ tag: el.tagName.toLowerCase(), isText: ownText || el.tagName.toLowerCase() === "text", text: (el.textContent || "").trim().slice(0, 34), r });
    }
    if (!leaves.length) continue;

    // 1 · overflow beyond the figure's own box
    const L = Math.min(...leaves.map((l) => l.r.left));
    const Rt = Math.max(...leaves.map((l) => l.r.right));
    const T = Math.min(...leaves.map((l) => l.r.top));
    const B = Math.max(...leaves.map((l) => l.r.bottom));
    if (L < R.left - TOL.edge) issues.push(`overflow left ${(L - R.left).toFixed(0)}`);
    if (Rt > R.right + TOL.edge) issues.push(`overflow right +${(Rt - R.right).toFixed(0)}`);
    if (T < R.top - TOL.edge) issues.push(`overflow top ${(T - R.top).toFixed(0)}`);
    if (B > R.bottom + TOL.edge) issues.push(`overflow bottom +${(B - R.bottom).toFixed(0)}`);

    // 2 · text on text. Two rendered strings sharing pixels is always wrong,
    //     and it is the fault that actually makes a figure unreadable.
    const texts = leaves.filter((l) => l.isText && l.text);
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i].r, b = texts[j].r;
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > TOL.overlap && iy > TOL.overlap) {
          issues.push(`text collision "${texts[i].text}" x "${texts[j].text}"`);
          i = texts.length; // one report per figure is enough to act on
          break;
        }
      }
    }

    // 3 · off-centre
    const mid = (L + Rt) / 2;
    const off = mid - (R.left + R.width / 2);
    if (Math.abs(off) > TOL.centre) issues.push(`off-centre by ${off.toFixed(0)}`);

    // 4 · dead space at the bottom
    const slack = R.bottom - B;
    if (slack > TOL.dead) issues.push(`dead space ${slack.toFixed(0)}px at the bottom`);

    if (issues.length) out.push({ key, issues });
  }
  return { total: cards.length, out };
}, TOL);

await browser.close();

if (JSON_OUT) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const bad = report.out.length;
  console.log(`\nchecked ${report.total} diagrams — ${bad} with layout problems\n`);
  for (const { key, issues } of report.out) {
    console.log(`  ${key}`);
    for (const i of issues) console.log(`      · ${i}`);
  }
  if (!bad) console.log("  ✓ all clean: inside the frame, no text collisions, centred, no dead space");
}
process.exit(report.out.length ? 1 : 0);
