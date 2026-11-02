#!/usr/bin/env node
/**
 * WP1 theme check (SPEC §7, §9.5, §10.3 WP1): the CodeAI Studio screens
 * follow the student's theme (light, dark, vibe), and every text token reads.
 *
 * What it proves, against the REAL CSS in a real Chromium:
 *   1. static: no literal colour in studioDashboard.css / studio-kit.css; the
 *      tokens are imported once from main.tsx, after index.css; the TopNav bar
 *      is the sheet's white bar (.cl-topbar, #ffffff in every theme) and its
 *      badges do not pulse (the sheet's one animation is the primary CTA).
 *   2. computed --page-bg differs per theme.
 *   3. the token contrast matrix: every text token on every studio surface,
 *      per theme, at 4.5:1 (surfaces are the translucent tokens composited
 *      over the page ground, the way they stack on screen).
 *   4. both --grad-cta stops against --text-on-accent, per theme, at 4.5:1.
 *   5. a pixel audit of the rendered pages: every text run inside .sd-root is
 *      measured against the pixels actually painted behind it (band art,
 *      scrimmed backdrop, glass, the CTA gradient), text hidden for the shot.
 *      4.5:1, or 3:1 for large text (24px, or 18.66px bold).
 *      Since 2026-10-30 also the child's /home and the child's module page
 *      (the .sd-sheet pages), plus the token matrix on a .sd-sheet root.
 *   6. chrome: every ink / ground pair of the white top bar (nav labels,
 *      hover, the active grad-nav pill at both stops, count badges, credits,
 *      XP, handle, tag, the narrow-width Menu button and its dropdown), the RoomDetail milestone chip, per theme; then the
 *      REAL TopNav (preview chrome=sheet) pixel-audited per theme.
 *   7. preview frames: a [data-theme] frame inside each app theme resolves
 *      --ctp-base, --page-bg and --text-dim to the FRAME's theme (9 pairs).
 *   8. densities (html zoom 1 / 1.1 / 1.2): no horizontal overflow, and the
 *      container query stacks the band on a 1024px iPad at 1.2.
 * Screenshots of the home and the module page in all 3 themes are saved.
 *
 *   node scripts/check-theme.mjs [--port 5181] [--shots <dir>]
 *
 * Safety: Vite is started in-process with configFile:false (so vite.config.ts
 * and its loadEnv of the repo .env are never used), a dummy env, an EMPTY
 * envDir, its own cacheDir and no /api proxy. Every browser request that is
 * not to this Vite server is aborted.
 */
import { chromium } from "playwright";
import { mkdirSync, mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLIENT = path.join(ROOT, "client");
const arg = (name, dflt) => {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};
const PORT = Number(arg("--port", "5181"));
const BASE = `http://127.0.0.1:${PORT}`;
const SHOTS = path.resolve(arg("--shots", process.env.SHOT_DIR ?? path.join(tmpdir(), "classlab-check-theme")));
mkdirSync(SHOTS, { recursive: true });
const THEMES = ["light", "dark", "vibe"];
const CTP_BASE = { light: "#eff1f5", dark: "#1e1e2e", vibe: "#0a0a14" };

let failed = 0;
let warned = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
};
const warn = (name, detail = "") => {
  warned++;
  console.log(`WARN  ${name}${detail ? "  " + detail : ""}`);
};

// ── 1. Static ────────────────────────────────────────────────────────────
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g;
for (const rel of ["client/src/pages/studioDashboard.css", "client/src/styles/studio-kit.css"]) {
  const hits = stripComments(readFileSync(path.join(ROOT, rel), "utf8")).match(LITERAL) ?? [];
  check(`no literal colour in ${rel}`, hits.length === 0, hits.slice(0, 5).join(" "));
}
{
  // studio-tokens.css: literals only inside the theme-delta and token blocks
  // (the whole file is the token block), never in a rule that styles an element.
  const css = stripComments(readFileSync(path.join(ROOT, "client/src/styles/studio-tokens.css"), "utf8"));
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const bad = blocks.filter(([, , body]) => body.split(";").some((d) => d.trim() && !d.trim().startsWith("--") && LITERAL.test(d)));
  LITERAL.lastIndex = 0;
  check("studio-tokens.css declares custom properties only", bad.length === 0, bad.map((b) => b[1].trim()).join(", "));
}
{
  const main = readFileSync(path.join(CLIENT, "src/main.tsx"), "utf8");
  const n = (main.match(/import "\.\/styles\/studio-tokens\.css";/g) ?? []).length;
  check("main.tsx imports studio-tokens.css exactly once, after index.css",
    n === 1 && main.indexOf('import "./index.css"') < main.indexOf('import "./styles/studio-tokens.css"'));
  const nav = readFileSync(path.join(CLIENT, "src/components/TopNav.tsx"), "utf8");
  const idx = readFileSync(path.join(CLIENT, "src/index.css"), "utf8");
  // Owner 2026-10-29 ("match the design exactly"): the sheet's white bar
  // (sheet-text.txt:461), as production had before WP1. Fixed white in every
  // theme, so its ink is the bar's own tokens, measured in section 6.
  const barRule = stripComments(idx).match(/\.cl-topbar \{([^}]*)\}/)?.[1] ?? "";
  check("TopNav bar is the sheet's white .cl-topbar (#ffffff in every theme)",
    nav.includes('className="cl-topbar ') && /--bar-bg:\s*#ffffff;/i.test(barRule) && /background-color:\s*var\(--bar-bg\)/.test(barRule) &&
    !/--ctp-mantle/.test(nav.match(/<header[\s\S]*?>/)?.[0] ?? "--ctp-mantle"));
  check("TopNav count badges are static (no snap-pulse: the one animation is the primary CTA)", !nav.includes("snap-pulse"));
  check("index.css theme scopes are [data-theme=x], not html[data-theme=x]",
    idx.includes(':root, [data-theme="dark"] {') && idx.includes('[data-theme="vibe"] {') && idx.includes('[data-theme="light"] {') &&
    !/^html\[data-theme="(dark|vibe|light)"\] \{/m.test(idx));
}

// ── Vite, in-process, dummy env ──────────────────────────────────────────
const vitePkg = JSON.parse(readFileSync(path.join(CLIENT, "node_modules/vite/package.json"), "utf8"));
const reactPkg = JSON.parse(readFileSync(path.join(CLIENT, "node_modules/@vitejs/plugin-react/package.json"), "utf8"));
const pick = (exp) => (typeof exp === "string" ? exp : exp.default ?? exp.import?.default ?? exp.import);
const { createServer } = await import(pathToFileURL(path.join(CLIENT, "node_modules/vite", pick(vitePkg.exports["."].import ?? vitePkg.exports["."]))).href);
const react = (await import(pathToFileURL(path.join(CLIENT, "node_modules/@vitejs/plugin-react", pick(reactPkg.exports["."]))).href)).default;

process.env.VITE_SUPABASE_URL = "http://127.0.0.1:9";
process.env.VITE_SUPABASE_ANON_KEY = "check-not-a-key";
const emptyEnvDir = mkdtempSync(path.join(tmpdir(), "check-theme-env-"));
process.chdir(CLIENT); // tailwind.config.ts content globs resolve from cwd
const server = await createServer({
  configFile: false,
  root: CLIENT,
  envDir: emptyEnvDir,
  cacheDir: path.join(tmpdir(), `classlab-vite-cache-check-theme-${PORT}`),
  plugins: [react()],
  resolve: { alias: { "@": path.join(CLIENT, "src") } },
  server: { port: PORT, strictPort: true, host: "127.0.0.1", hmr: false },
  optimizeDeps: { exclude: ["pyodide"] },
  logLevel: "error",
});
await server.listen();

const browser = await chromium.launch({ executablePath: existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined });
let exitCode = 0;
try {
  await run();
} catch (e) {
  console.error(e);
  failed++;
} finally {
  await browser.close();
  await server.close();
  console.log(`\n${failed ? "FAILED" : "OK"}: ${failed} failed, ${warned} warnings. Screenshots: ${SHOTS}`);
  exitCode = failed ? 1 : 0;
}
process.exit(exitCode);

// ─────────────────────────────────────────────────────────────────────────
async function openPage(query, { width = 1460, height = 900 } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.route("**/*", (route) => {
    const u = route.request().url();
    return u.startsWith(BASE) || u.startsWith("data:") || u.startsWith("blob:") ? route.continue() : route.abort();
  });
  await page.goto(`${BASE}/preview-dashboard.html?${query}`);
  await page.waitForFunction(() => !!window.__dashboardReady, null, { timeout: 60000 });
  await page.waitForTimeout(300);
  return { page, errs };
}

async function setTheme(page, theme, zoom = "1") {
  await page.evaluate(([t, z]) => {
    document.documentElement.setAttribute("data-theme", t);
    document.documentElement.style.zoom = z;
  }, [theme, zoom]);
  await page.waitForTimeout(120);
}

/** Static module page in the CodeAI Studio layout, built ONLY from the
 *  studio classes, so the module-page surfaces (hero, rows, rail) are
 *  measured before WP3's ModulePage rewrite lands. Copy is the real
 *  How AI Works lesson list. */
function moduleMock() {
  return `
<div class="sd-root" id="mock">
  <div class="sd-wrap">
    <a class="sd-back" href="#">&larr; Back to home</a>
    <section class="sd-hero">
      <div class="sd-hero-art" style="background-image:url(/tiny/blip/three-crates.jpg)"></div>
      <div class="sd-hero-body">
        <div class="sd-eyebrow">Module 07 · AI Studio</div>
        <h1>How AI Actually Works</h1>
        <p class="sd-hero-desc">Hatch Blip, feed it cards, train it and test it. Find out where an AI gets confused, and why.</p>
        <div class="sd-meta"><span>9 lessons</span><span>45 min each</span><span>Grades 3-5</span></div>
      </div>
      <div class="sd-hero-resume">
        <div class="sd-resume-k">Pick up where you left off</div>
        <div class="sd-resume-t">04 · The New-Eyes Test</div>
        <div class="sd-resume-s">Step 4 of 12</div>
        <a class="sd-btn primary lg pulse" href="#">Continue lesson</a>
      </div>
    </section>
    <div class="sd-cols">
      <section class="sd-panel">
        <div class="sd-panel-h"><h2>Lessons in this module</h2><span class="n">9 lessons</span></div>
        <div class="sd-rows">
          <a class="sd-row is-done" href="#"><span class="sd-num is-done">&#10003;</span><span class="sd-row-thumb" style="background-image:url(/tiny/blip/hatch-crew-crate.webp)"></span>
            <span class="sd-row-body"><span class="sd-row-title">Hatch <span class="sd-chip">Data</span></span><p class="sd-row-sum">Wake Blip up and give it its very first cards.</p></span>
            <span class="sd-status done"><span class="ic">&#10003;</span><span class="lab">Completed</span><span class="det">3 days ago</span></span>
            <span class="sd-action"><span class="sd-btn sm">Open</span></span></a>
          <a class="sd-row is-done" href="#"><span class="sd-num is-done">&#10003;</span><span class="sd-row-thumb" style="background-image:url(/tiny/blip/l2-drop-arrives.jpg)"></span>
            <span class="sd-row-body"><span class="sd-row-title">Feed It <span class="sd-chip">Training data</span></span><p class="sd-row-sum">Sort the cards so Blip learns the right thing.</p></span>
            <span class="sd-status done"><span class="ic">&#10003;</span><span class="lab">Completed</span><span class="det">2 days ago</span></span>
            <span class="sd-action"><span class="sd-btn sm">Open</span></span></a>
          <a class="sd-row is-current" href="#"><span class="sd-num is-current">4</span><span class="sd-row-thumb" style="background-image:url(/tiny/blip/eye-lit.webp)"></span>
            <span class="sd-row-body"><span class="sd-row-title">The New-Eyes Test <span class="sd-chip">Testing</span></span><p class="sd-row-sum">Show Blip cards it has never seen. Does it still know?</p></span>
            <span class="sd-status inprogress"><span class="sd-ring" style="--p:0.33"></span><span class="lab">You are here</span><span class="det">Step 4 of 12</span></span>
            <span class="sd-action"><span class="sd-btn sm">Continue</span></span></a>
          <a class="sd-row is-next" href="#"><span class="sd-num is-next">5</span><span class="sd-row-thumb" style="background-image:url(/tiny/blip/cards-table.webp)"></span>
            <span class="sd-row-body"><span class="sd-row-title">Break It <span class="sd-chip quiet">Bias</span></span><p class="sd-row-sum">Find the cards that trick Blip, and fix its training.</p></span>
            <span class="sd-status next"><span class="ic">5</span><span class="lab">Up next</span><span class="det">45 min</span></span>
            <span class="sd-action"><span class="sd-chev">&rsaquo;</span></span></a>
          <a class="sd-row" href="#"><span class="sd-num is-todo">6</span><span class="sd-row-thumb" style="background-image:url(/tiny/blip/blip-asleep.webp)"></span>
            <span class="sd-row-body"><span class="sd-row-title">Drop Day</span><p class="sd-row-sum">Blip goes out into the world. Will it be ready?</p></span>
            <span class="sd-status todo"><span class="ic">6</span><span class="lab">Not started</span><span class="det">45 min</span></span>
            <span class="sd-action"><span class="sd-chev">&rsaquo;</span></span></a>
          <div class="sd-row is-coming"><span class="sd-num is-coming">10</span><span class="sd-row-thumb" style="background-image:url(/tiny/blip/hatch-eye-dark.webp)"></span>
            <span class="sd-row-body"><span class="sd-row-title">Final lesson</span><p class="sd-row-sum">Your own AI, on your wall.</p></span>
            <span class="sd-status coming"><span class="ic"><svg class="sd-lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7" rx="1.8"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg></span><span class="lab">Coming soon</span><span class="det">Your teacher opens this one</span></span>
            <span class="sd-action"></span></div>
        </div>
      </section>
      <aside class="sd-rail">
        <section class="sd-panel"><h3>Module progress</h3><span class="sd-bar" role="progressbar" aria-valuetext="3 of 9 lessons"><i style="width:33%"></i></span>
          <div class="sd-frac"><span>3 <span class="dim">of 9 lessons</span></span><span>40 <span class="dim">of 108 steps</span></span></div></section>
        <section class="sd-panel"><h3>What you will learn</h3><ul class="sd-skills">
          <li class="done"><span class="tick">&#10003;</span>Data</li><li class="done"><span class="tick">&#10003;</span>Training data</li>
          <li><span class="tick"></span>Testing</li><li class="coming"><span class="tick"></span>Bias</li></ul></section>
        <section class="sd-panel sd-nextmod"><div class="head"><span class="k">Next module</span><span class="sd-pill locked">Locked</span></div>
          <div class="body"><span class="art" style="background-image:url(/tiny/blip/hatch-drop-yard.webp)"></span><span><div class="t">Directing AI</div><div class="s">Grades 3-5 · 9 lessons</div></span></div>
          <div class="u"><svg class="sd-lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7" rx="1.8"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>Opens after this module</div></section>
      </aside>
    </div>
  </div>
</div>`;
}

async function mountMock(page) {
  await page.evaluate((html) => {
    document.getElementById("root").innerHTML = `<div style="height:100%">${html}</div>`;
  }, moduleMock());
  await page.waitForTimeout(400);
}

/** In-page helpers, installed once per page. */
async function installHelpers(page) {
  await page.evaluate(() => {
    const parse = (s) => {
      s = s.trim();
      if (s === "transparent") return [0, 0, 0, 0];
      let m = s.match(/^rgba?\(([^)]+)\)$/);
      if (m) {
        const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
        return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] ?? 1];
      }
      m = s.match(/^color\(srgb ([^)]+)\)$/);
      if (m) {
        const [rgb, a] = m[1].split("/");
        const p = rgb.trim().split(/\s+/).map(Number);
        return [p[0], p[1], p[2], a === undefined ? 1 : Number(a)];
      }
      throw new Error("unparsed colour: " + s);
    };
    const resolve = (scope, expr) => {
      const probe = document.createElement("span");
      probe.style.color = expr;
      scope.appendChild(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      return parse(c);
    };
    const over = (fg, bg) => {
      const a = fg[3];
      return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
    };
    const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const ratio = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
    window.__th = { parse, resolve, over, lum, ratio, hex };
  });
}

/** Token matrix for the theme currently on <html>. */
async function tokenMatrix(page, sel = ".sd-root") {
  return page.evaluate((sel) => {
    const { resolve, over, ratio, hex } = window.__th;
    const root = document.querySelector(sel);
    const T = (n) => resolve(root, `var(${n})`);
    const page = T("--page-bg");
    const stack = (...layers) => layers.reduce((bg, n) => over(T(n), bg), page);
    const surfaces = {
      "page-bg": page,
      glass: stack("--glass"),
      "glass-strong": stack("--glass-strong"),
      "glass-dim": stack("--glass-dim"),
      "subtle/glass": stack("--glass", "--subtle"),
      "subtle-hover/glass": stack("--glass", "--subtle-hover"),
      "subtle/glass-strong": stack("--glass-strong", "--subtle"),
      "tint-current/glass": stack("--glass", "--tint-current"),
      "tint-current-hover/glass": stack("--glass", "--sd-tint-current-hover"),
      "tint-next/glass": stack("--glass", "--tint-next"),
      "tint-done/glass": stack("--glass", "--tint-done"),
      "tint-concept/glass": stack("--glass", "--tint-concept"),
      "tint-locked/glass-dim": stack("--glass-dim", "--tint-locked"),
      // a pill laid on band art sits on the page ground (studioDashboard.css)
      "tint-current/page-bg": stack("--tint-current"),
      "tint-next/page-bg": stack("--tint-next"),
    };
    const texts = ["--text-display", "--text-title", "--text-strong", "--text-body", "--text-muted", "--text-quiet", "--text-dim", "--pink", "--amber", "--green", "--purple"];
    const rows = [];
    for (const t of texts) {
      const c = T(t);
      for (const [s, bg] of Object.entries(surfaces)) rows.push({ text: t, surface: s, ratio: ratio(c, bg), fg: hex(c), bg: hex(bg) });
    }
    const onAccent = T("--text-on-accent");
    const cta = [["pink stop", T("--snap-pink")], ["yellow stop", T("--snap-yellow")]].map(([k, c]) => ({ k, ratio: ratio(onAccent, c), fg: hex(onAccent), bg: hex(c) }));
    return { pageBg: hex(page), rows, cta, ctpBase: hex(T("--ctp-base")), textDim: hex(T("--text-dim")), nTexts: texts.length };
  }, sel);
}

/** Text runs inside .sd-root with their colour, size and exact glyph boxes. */
async function textRuns(page, sel = ".sd-root", ignore = null) {
  return page.evaluate(([sel, ignore]) => {
    const { parse } = window.__th;
    const EMOJI = /\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]*/gu;
    const out = [];
    for (const root of document.querySelectorAll(sel)) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.nodeValue;
        if (!text.trim()) continue;
        const el = n.parentElement;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
        const fill = cs.webkitTextFillColor;
        if (fill && parse(fill)[3] === 0) continue; // gradient-clipped text: not a flat colour
        const rects = [];
        let i = 0;
        const segs = [];
        for (const m of text.matchAll(EMOJI)) { segs.push([i, m.index]); i = m.index + m[0].length; }
        segs.push([i, text.length]);
        for (const [a, b] of segs) {
          if (!text.slice(a, b).trim()) continue;
          const r = document.createRange();
          r.setStart(n, a);
          r.setEnd(n, b);
          for (const q of r.getClientRects()) if (q.width > 1 && q.height > 1) rects.push([q.left, q.top, q.width, q.height]);
        }
        if (!rects.length) continue;
        const size = parseFloat(cs.fontSize);
        const weight = Number(cs.fontWeight) || 400;
        out.push({ text: text.trim().slice(0, 40), color: parse(cs.color), size, weight, rects, el: el.className || el.tagName, ignored: !!(ignore && el.closest(ignore)) });
      }
    }
    return out;
  }, [sel, ignore]);
}

/** Screenshot with text hidden, then measure each run against its own pixels. */
async function pixelAudit(page, label, sel = ".sd-root", ignore = null) {
  if (sel === ".sd-root" || sel === ".mp-root") {
    const sdH = await page.evaluate((sel) => Math.max(...[...document.querySelectorAll(sel)].map((r) => r.scrollHeight)), sel);
    const vp = page.viewportSize();
    await page.setViewportSize({ width: vp.width, height: Math.min(Math.max(sdH, vp.height), 6000) });
    await page.waitForTimeout(250);
  }
  let runs = await textRuns(page, sel, ignore);
  if (ignore) {
    // Decorative glyphs the page draws faint on purpose (aria-hidden, said in
    // the row's spoken label): listed as a WARN, never silently dropped.
    const skipped = runs.filter((r) => r.ignored);
    runs = runs.filter((r) => !r.ignored);
    if (skipped.length) warn(`${label}: ${skipped.length} decorative glyph runs not held to text contrast`, `${ignore}: ${[...new Set(skipped.map((r) => r.text))].join(" ")}`);
  }
  await page.addStyleTag({ content: `${sel}, ${sel} * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; } .sd-btn.pulse { animation: none !important; }` });
  await page.waitForTimeout(200);
  const png = (await page.screenshot({ type: "png" })).toString("base64");
  const res = await page.evaluate(async ([b64, runs]) => {
    const { ratio } = window.__th;
    const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
    const bmp = await createImageBitmap(blob);
    const cv = new OffscreenCanvas(bmp.width, bmp.height);
    const cx = cv.getContext("2d");
    cx.drawImage(bmp, 0, 0);
    const out = [];
    for (const r of runs) {
      const vals = [];
      for (const [x, y, w, h] of r.rects) {
        const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
        const ww = Math.min(bmp.width - x0, Math.ceil(w)), hh = Math.min(bmp.height - y0, Math.ceil(h));
        if (ww <= 0 || hh <= 0) continue;
        const d = cx.getImageData(x0, y0, ww, hh).data;
        for (let i = 0; i < d.length; i += 4) vals.push(ratio(r.color, [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]));
      }
      if (!vals.length) continue;
      vals.sort((a, b) => a - b);
      const p02 = vals[Math.floor(vals.length * 0.02)];
      const large = r.size >= 24 || (r.size >= 18.66 && r.weight >= 700);
      out.push({ text: r.text, el: r.el, min: vals[0], p02, need: large ? 3 : 4.5 });
    }
    return out;
  }, [png, runs]);
  const bad = res.filter((r) => r.p02 < r.need);
  const worst = [...res].sort((a, b) => a.p02 / a.need - b.p02 / b.need)[0];
  check(`${label}: pixel audit, ${res.length} text runs at 4.5:1 (3:1 large) over what is painted behind them`,
    bad.length === 0 && res.length > 10,
    bad.length
      ? bad.slice(0, 8).map((b) => `"${b.text}" (${b.el}) ${b.p02.toFixed(2)} < ${b.need}`).join(" | ")
      : `worst: "${worst?.text}" ${worst?.p02.toFixed(2)}:1 (needs ${worst?.need})`);
}

async function run() {
  // ── 2-4. Tokens per theme ──────────────────────────────────────────────
  const { page, errs } = await openPage("page=home&scenario=mid");
  check("preview harness renders without page errors", errs.length === 0, errs.join(" | "));
  await installHelpers(page);
  const byTheme = {};
  for (const theme of THEMES) {
    await setTheme(page, theme);
    byTheme[theme] = await tokenMatrix(page);
  }
  const bgs = THEMES.map((t) => byTheme[t].pageBg);
  check("computed --page-bg differs per theme", new Set(bgs).size === 3, THEMES.map((t, i) => `${t} ${bgs[i]}`).join(", "));
  for (const theme of THEMES) {
    const { rows, cta } = byTheme[theme];
    const bad = rows.filter((r) => r.ratio < 4.5);
    const worst = [...rows].sort((a, b) => a.ratio - b.ratio)[0];
    const n = byTheme[theme].nTexts;
    check(`${theme}: token matrix, ${rows.length} pairs (${n} text tokens x ${rows.length / n} surfaces) at 4.5:1`, bad.length === 0,
      bad.length
        ? bad.slice(0, 10).map((b) => `${b.text} on ${b.surface} ${b.ratio.toFixed(2)} (${b.fg} on ${b.bg})`).join(" | ")
        : `worst: ${worst.text} on ${worst.surface} ${worst.ratio.toFixed(2)}:1`);
    for (const c of cta) check(`${theme}: --text-on-accent on --grad-cta ${c.k} >= 4.5`, c.ratio >= 4.5, `${c.ratio.toFixed(2)}:1 (${c.fg} on ${c.bg})`);
  }
  await page.close();

  // ── 3b. The sheet pages' tokens (.sd-sheet: the child's /home and the
  //  module page, 2026-10-30): same matrix on the child's /home root, where
  //  --page-bg is the sheet canvas and --text-dim the sheet's dim.
  {
    const { page, errs } = await openPage("page=home&student=g4&scenario=mid&opened=4");
    check("child /home (.sd-sheet) renders without page errors", errs.length === 0, errs.join(" | "));
    await installHelpers(page);
    for (const theme of THEMES) {
      await setTheme(page, theme);
      const m = await tokenMatrix(page, ".sd-root.sd-sheet");
      const bad = m.rows.filter((r) => r.ratio < 4.5);
      const worst = [...m.rows].sort((a, b) => a.ratio - b.ratio)[0];
      check(`${theme}: .sd-sheet token matrix, ${m.rows.length} pairs (${m.nTexts} text tokens x ${m.rows.length / m.nTexts} surfaces) at 4.5:1`, bad.length === 0,
        bad.length
          ? bad.slice(0, 10).map((b) => `${b.text} on ${b.surface} ${b.ratio.toFixed(2)} (${b.fg} on ${b.bg})`).join(" | ")
          : `worst: ${worst.text} on ${worst.surface} ${worst.ratio.toFixed(2)}:1`);
    }
    await page.close();
  }

  // ── 7. Preview frames: 9 pairs ─────────────────────────────────────────
  {
    const { page } = await openPage("page=home&scenario=mid");
    await installHelpers(page);
    const bad = [];
    for (const outer of THEMES) {
      await setTheme(page, outer);
      for (const inner of THEMES) {
        const got = await page.evaluate((inner) => {
          const { resolve, hex } = window.__th;
          const f = document.createElement("div");
          f.setAttribute("data-theme", inner);
          f.className = "sd-root";
          document.body.appendChild(f);
          const r = { ctpBase: hex(resolve(f, "var(--ctp-base)")), pageBg: hex(resolve(f, "var(--page-bg)")), textDim: hex(resolve(f, "var(--text-dim)")) };
          f.remove();
          return r;
        }, inner);
        const want = { ctpBase: CTP_BASE[inner], pageBg: byTheme[inner].pageBg, textDim: byTheme[inner].textDim };
        for (const k of Object.keys(want)) if (got[k].toLowerCase() !== want[k].toLowerCase()) bad.push(`${inner} frame in ${outer} app: ${k} ${got[k]} != ${want[k]}`);
      }
    }
    check("a [data-theme] frame resolves --ctp-base, --page-bg, --text-dim to the frame's theme (9 pairs)", bad.length === 0, bad.join(" | "));
    await page.close();
  }

  // ── 6. Chrome: nav bar, nav badges, RoomDetail milestone chip ──────────
  {
    const { page } = await openPage("page=home&scenario=mid");
    await installHelpers(page);
    for (const theme of THEMES) {
      await setTheme(page, theme);
      const r = await page.evaluate(() => {
        const { resolve, over, ratio, hex, parse } = window.__th;
        const bar = document.createElement("header");
        bar.className = "cl-topbar";
        bar.innerHTML = `<a class="nav-link">Home</a><a class="nav-link nav-link-active">Modules <span class="cl-nav-badge">3</span></a>` +
          `<a class="nav-link">Concepts <span class="cl-nav-badge">3</span></a>` +
          `<button class="cl-credits"><span>600</span><span class="den">/600</span></button>` +
          `<button class="cl-credits is-low"><span>9</span></button><button class="cl-credits is-out"><span>0</span></button>` +
          `<div class="cl-xp"><span class="cl-level">11</span><span class="cl-xp-label">440/575 XP</span></div>` +
          `<span class="cl-handle">coder</span><span class="cl-tag">#2135</span><span class="cl-bar-chip">Leave room <span class="den">/3</span></span><span class="cl-bar-chip warn">Exit</span>` +
          // The narrow-width Menu button (on the bar) and its dropdown (below
          // the bar, so it follows the theme like the other popovers).
          `<button class="cl-menu-btn" aria-expanded="false">Menu</button><button class="cl-menu-btn" aria-expanded="true">Menu</button>` +
          `<div class="cl-menu-panel"><a class="cl-mnav-item">Library <span class="cl-nav-badge">3</span></a>` +
          `<a class="cl-mnav-item is-active">Projects <span class="cl-nav-badge">3</span></a></div>`;
        document.body.appendChild(bar);
        const q = (sel) => bar.querySelector(sel);
        const ink = (el) => parse(getComputedStyle(el).color);
        const bg = (el) => parse(getComputedStyle(el).backgroundColor);
        const barBg = parse(getComputedStyle(bar).backgroundColor);
        const C = (e) => resolve(bar, e);
        const base = C("var(--ctp-base)");
        const pair = (fg, ground) => ({ r: ratio(fg, ground), d: `${hex(fg)} on ${hex(ground)}` });
        // The active pill's two gradient stops, read from the token itself.
        const stops = (getComputedStyle(bar).getPropertyValue("--bar-grad-nav").match(/#[0-9a-f]{6}|rgba?\([^)]*\)/gi) ?? []).map((c) => C(c));
        const active = q(".nav-link-active");
        const chip = (acc) => {
          // Same formula as RoomDetailPage MilestoneChip.
          const bgc = over(C(`color-mix(in srgb, var(${acc}) 14%, transparent)`), base);
          const fg = C(`color-mix(in srgb, var(${acc}), var(--ctp-text) 68%)`);
          return { r: ratio(fg, bgc), d: `${hex(fg)} on ${hex(bgc)}` };
        };
        const out = {
          barBg: hex(barBg),
          stopsN: stops.length,
          pairs: {
            "nav label on the bar": pair(ink(bar.children[0]), barBg),
            "nav hover label on hover ground": pair(C("var(--bar-ink-strong)"), C("var(--bar-hover-bg)")),
            "active pill ink, first grad-nav stop": pair(ink(active), stops[0] ?? [1, 1, 1, 1]),
            "active pill ink, last grad-nav stop": pair(ink(active), stops[stops.length - 1] ?? [1, 1, 1, 1]),
            "count badge (inactive item)": pair(ink(bar.children[2].querySelector(".cl-nav-badge")), bg(bar.children[2].querySelector(".cl-nav-badge"))),
            "count badge (active item)": pair(ink(active.querySelector(".cl-nav-badge")), bg(active.querySelector(".cl-nav-badge"))),
            "credits number": pair(ink(q(".cl-credits")), bg(q(".cl-credits"))),
            "credits denominator": pair(ink(q(".cl-credits .den")), bg(q(".cl-credits"))),
            "credits running low": pair(ink(q(".cl-credits.is-low")), bg(q(".cl-credits.is-low"))),
            "credits empty": pair(ink(q(".cl-credits.is-out")), bg(q(".cl-credits.is-out"))),
            "level disc ink, first stop": pair(ink(q(".cl-level")), stops[0] ?? [1, 1, 1, 1]),
            "level disc ink, last stop": pair(ink(q(".cl-level")), stops[stops.length - 1] ?? [1, 1, 1, 1]),
            "XP label on the XP pill": pair(ink(q(".cl-xp-label")), bg(q(".cl-xp"))),
            "handle on the bar": pair(ink(q(".cl-handle")), barBg),
            "#tag on the bar": pair(ink(q(".cl-tag")), barBg),
            "bar chip": pair(ink(q(".cl-bar-chip")), bg(q(".cl-bar-chip"))),
            "bar chip denominator": pair(ink(q(".cl-bar-chip .den")), bg(q(".cl-bar-chip"))),
            "bar chip (warn)": pair(ink(q(".cl-bar-chip.warn")), bg(q(".cl-bar-chip.warn"))),
            "Menu button": pair(ink(q('.cl-menu-btn[aria-expanded="false"]')), bg(q('.cl-menu-btn[aria-expanded="false"]'))),
            "Menu button (open)": pair(ink(q('.cl-menu-btn[aria-expanded="true"]')), bg(q('.cl-menu-btn[aria-expanded="true"]'))),
            "Menu link on the dropdown": pair(ink(q(".cl-mnav-item")), bg(q(".cl-menu-panel"))),
            "Menu active link, first grad-nav stop": pair(ink(q(".cl-mnav-item.is-active")), stops[0] ?? [1, 1, 1, 1]),
            "Menu active link, last grad-nav stop": pair(ink(q(".cl-mnav-item.is-active")), stops[stops.length - 1] ?? [1, 1, 1, 1]),
            "Menu count badge": pair(ink(q(".cl-mnav-item .cl-nav-badge")), bg(q(".cl-mnav-item .cl-nav-badge"))),
            "Menu count badge (active link)": pair(ink(q(".cl-mnav-item.is-active .cl-nav-badge")), bg(q(".cl-mnav-item.is-active .cl-nav-badge"))),
          },
          chipShipped: chip("--ctp-green"),
          chipMilestone: chip("--ctp-mauve"),
        };
        bar.remove();
        return out;
      });
      check(`${theme}: the top bar is white`, r.barBg.toLowerCase() === "#ffffff", r.barBg);
      check(`${theme}: grad-nav has two stops to measure`, r.stopsN >= 2, String(r.stopsN));
      for (const [name, p] of Object.entries(r.pairs)) check(`${theme}: bar ${name} >= 4.5`, p.r >= 4.5, `${p.r.toFixed(2)}:1 (${p.d})`);
      check(`${theme}: RoomDetail "Shipped" chip >= 4.5`, r.chipShipped.r >= 4.5, `${r.chipShipped.r.toFixed(2)}:1 (${r.chipShipped.d})`);
      check(`${theme}: RoomDetail milestone chip >= 4.5`, r.chipMilestone.r >= 4.5, `${r.chipMilestone.r.toFixed(2)}:1 (${r.chipMilestone.d})`);
    }
    await page.close();
  }

  // ── 6b. The REAL TopNav (preview chrome=sheet), per theme ─────────────
  for (const theme of THEMES) {
    const { page, errs } = await openPage(`page=home&student=g4&scenario=mid&chrome=sheet&theme=${theme}`, { width: 1440 });
    await installHelpers(page);
    await page.waitForLoadState("networkidle");
    const n = await page.evaluate(() => document.querySelectorAll("header.cl-topbar").length);
    check(`${theme}: the real TopNav renders the white bar`, n === 1, `${n} header.cl-topbar`);
    check(`${theme}: TopNav preview has no page errors`, errs.length === 0, errs.join(" | "));
    await page.screenshot({ path: path.join(SHOTS, `${theme}-topnav.png`), clip: { x: 0, y: 0, width: 1440, height: 60 } });
    await pixelAudit(page, `${theme} TopNav`, "header.cl-topbar");
    await page.close();
  }

  // ── 5. Pixel audit + screenshots, density 1 ────────────────────────────
  for (const theme of THEMES) {
    for (const [name, query, mock] of [
      ["home-mid", "page=home&scenario=mid", false],
      ["home-fresh", "page=home&scenario=fresh", false],
      ["module-studio-mock", "page=home&scenario=mid", true],
      // The child's /home on the sheet tokens (.sd-sheet), the sheet's state.
      ["child-home-mid", "page=home&student=g4&scenario=mid&opened=4", false],
      ["child-home-fresh", "page=home&student=g4&scenario=fresh", false],
    ]) {
      const { page, errs } = await openPage(query);
      await installHelpers(page);
      if (mock) await mountMock(page);
      await setTheme(page, theme);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SHOTS, `${theme}-${name}.png`) });
      check(`${theme} ${name}: no page errors`, errs.length === 0, errs.join(" | "));
      await pixelAudit(page, `${theme} ${name}`);
      await page.close();
    }
    // The child's module page (.mp-root.sd-sheet), frame 02's state.
    {
      const { page, errs } = await openPage("page=module&module=coding-fundamentals&student=g1&scenario=mid");
      await installHelpers(page);
      await setTheme(page, theme);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SHOTS, `${theme}-child-module-mid.png`) });
      check(`${theme} child-module-mid: no page errors`, errs.length === 0, errs.join(" | "));
      await pixelAudit(page, `${theme} child-module-mid`, ".mp-root", ".mp-stars, .mp-chev");
      await page.close();
    }
    // Production's module page as it stands (WP3 rewrites it onto these tokens).
    const { page } = await openPage("page=module&module=how-ai-works&scenario=mid");
    await setTheme(page, theme);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(SHOTS, `${theme}-module-production-today.png`), fullPage: true });
    await page.close();
  }

  // ── 8. Densities ───────────────────────────────────────────────────────
  for (const theme of THEMES) {
    const overflow = [];
    for (const zoom of ["1", "1.1", "1.2"]) {
      for (const [w, h] of [[1460, 900], [1024, 768]]) {
        for (const mock of [false, true]) {
          const { page } = await openPage("page=home&scenario=mid", { width: w, height: h });
          if (mock) await mountMock(page);
          await setTheme(page, theme, zoom);
          const r = await page.evaluate(() => {
            const root = document.querySelector(".sd-root");
            const band = document.querySelector(".sd-band");
            const hero = document.querySelector(".sd-hero");
            const cols = (el) => (el ? getComputedStyle(el).gridTemplateColumns.split(" ").length : null);
            return {
              overflowX: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, root.scrollWidth - root.clientWidth),
              band: cols(band), hero: cols(hero), pageBg: getComputedStyle(root).backgroundColor,
            };
          });
          const label = `${theme} ${mock ? "module" : "home"} ${w}px zoom ${zoom}`;
          if (r.overflowX > 0) overflow.push(`${label}: ${r.overflowX}px`);
          if (w === 1024 && zoom === "1.2") {
            // 1024 / 1.2 = 853 CSS px of studio: the 1000px container query
            // stacks the band/hero even though the 1024px viewport media query does not.
            const n = mock ? r.hero : r.band;
            check(`${label}: container query stacks the ${mock ? "hero" : "band"} (2 columns, not 3)`, n === 2, `columns ${n}`);
          }
          await page.close();
        }
      }
    }
    check(`${theme}: no horizontal overflow, home + module, 1460 and 1024 wide, zoom 1 / 1.1 / 1.2 (12 renders)`, overflow.length === 0, overflow.join(" | "));
  }
}
