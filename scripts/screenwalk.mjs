#!/usr/bin/env node
/**
 * screenwalk — one PNG per step, of the screen a child actually sees.
 *
 * WHY THIS EXISTS. Every other gate in this repo reads the DOM or the JSON:
 * `doodle-beatwalk` asserts a figure MOUNTED, `diagram-layout-check` measures
 * boxes, `validate:lessons` checks the contract. All three passed green while
 * the child's own first block rendered wider than the workspace it lived in and
 * sat under the toolbar. Nothing that reads text can see that. This tool takes
 * the picture so a human (or I) can look.
 *
 * Per step it captures up to two surfaces:
 * It also ASSERTS what a picture makes obvious but no static gate can see:
 * that no visible text on the screen is cut off by its own box. That is how
 * the rail's truncated step titles were found.
 *
 *   <lesson>-NN-<task>-teach.png   the concept panel as the step opens
 *   <lesson>-NN-<task>-work.png    after the "Let's try!" handoff (the rail or
 *                                  BlockLab the child then works in)
 *
 * ⚠ THIS TOOL ONLY RUNS ON A BRANCH THAT HAS ITS INSTRUMENTATION.
 * It drives the lesson with `window.__selectTask` and asserts on
 * `[data-beat-panel]`. Both were added by the Teach the Machine branch; NEITHER
 * exists on production. Point this at a prod checkout and it waits 30s for the
 * hook, throws, and writes ZERO screenshots — while a wrapping script that only
 * greps the summary line reports nothing wrong. A "branch vs prod" comparison
 * built on it is one side and an empty set, and that mistake was made and
 * reported as evidence before it was caught.
 *
 * For any cross-commit comparison use scripts/screenwalk-any.mjs, which clicks
 * the rail's "Next step" arrow (identical accessible name on both trees) and
 * asserts on generic DOM, so both sides are measured by the same ruler.
 *
 * MANUAL tool: needs the client dev server on PORT (default 5186) + Playwright.
 *     pnpm -F @class-lab/client dev --port 5186 --strictPort
 *     node scripts/screenwalk.mjs doodle-l1-two-jobs,doodle-l2-teach-it
 *     OUT=/tmp/shots WIDTH=1280 node scripts/screenwalk.mjs blip-l1-hatch
 */
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("screenwalk needs Playwright: pnpm browsers:install"); process.exit(2); }

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.PORT || "5186";
const OUT = process.env.OUT || "/tmp/screenwalk";
const W = Number(process.env.WIDTH || 1280);
const H = Number(process.env.HEIGHT || 860);
const lessons = (process.argv[2] || "").split(",").filter(Boolean);
if (!lessons.length) { console.error("usage: node scripts/screenwalk.mjs <lessonId>[,<lessonId>…]"); process.exit(2); }
mkdirSync(OUT, { recursive: true });

const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);

const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
const page = await ctx.newPage();
let errs = [];
page.on("pageerror", (e) => errs.push(e.message.slice(0, 140)));

// The story deck mounts a beat or two AFTER the workspace is interactive, so a
// single dismiss at load misses it and it then covers a later screenshot.
async function dismissStory() {
  for (let i = 0; i < 3; i++) {
    const skip = page.locator('button:has-text("Skip story"), button:has-text("SKIP STORY")').first();
    if (!(await skip.count())) return;
    await skip.click().catch(() => {});
    await page.waitForTimeout(250);
  }
}

/** Every visible element whose text does not fit the box it is drawn in. */
async function clipped() {
  return page.evaluate(() => {
    const out = [];
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      if (el.children.length) continue;                   // leaf text only
      const t = (el.textContent || "").trim();
      if (t.length < 4) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 6) continue;         // not on screen
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const st = getComputedStyle(el);
      if (st.visibility === "hidden" || st.opacity === "0") continue;
      const hidden = st.overflowX !== "visible" || st.textOverflow === "ellipsis";
      if (hidden && el.scrollWidth > el.clientWidth + 1) out.push(t.slice(0, 60));
    }
    return out;
  });
}

let shots = 0;
let clips = 0;
for (const id of lessons) {
  const lesson = JSON.parse(readFileSync(join(ROOT, "client/src/data/projects", `${id}.json`), "utf8"));
  console.log(`\n── ${id}  (${lesson.tasks.length} steps)`);
  await page.goto(`http://localhost:${PORT}/projects/${id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await dismissStory();
  // Seed what a child would have built in earlier lessons, so later steps show
  // their real screen instead of the honest "teach it first" refusal.
  await page.evaluate(() => window.__doodleSeed?.()).catch(() => {});
  await page.waitForTimeout(400);

  for (let i = 0; i < lesson.tasks.length; i++) {
    const task = lesson.tasks[i];
    const n = String(i + 1).padStart(2, "0");
    errs = [];
    await page.evaluate((t) => window.__selectTask(t), task.id);
    await page.waitForTimeout(900);
    await dismissStory();
    await page.screenshot({ path: `${OUT}/${id}-${n}-${task.id}-teach.png` });
    shots++;
    const cut = await clipped();
    if (cut.length) { clips += cut.length; console.log(`  ✂ ${n} ${task.id}: text cut off — ${cut.join(" | ")}`); }

    // Beats that declare an `interaction` are hands-on work inside the panel —
    // 22 of them across the module, and no sweep had ever photographed one.
    // (The first one looked at was giving the answer away before the child
    // chose.) Walk to each and save it.
    const beats = task.theory?.beats ?? [];
    for (let bi = 0; bi < beats.length; bi++) {
      if (!beats[bi].interaction) continue;
      await page.evaluate((t) => window.__selectTask(t), task.id);
      await page.waitForTimeout(700);
      for (let k = 0; k < bi; k++) {
        const n = page.locator('[data-beat-panel] button:has-text("Next"), [data-beat-panel] button:has-text("Continue")').first();
        if (await n.count()) { await n.click().catch(() => {}); await page.waitForTimeout(550); }
      }
      await page.waitForTimeout(600);
      await dismissStory();
      await page.screenshot({ path: `${OUT}/${id}-${n}-${task.id}-int${bi}-${beats[bi].interaction}.png` });
      shots++;
      const c2 = await clipped();
      if (c2.length) { clips += c2.length; console.log(`  ✂ ${n} ${task.id} int${bi}: ${c2.join(" | ")}`); }
    }

    await page.evaluate((t) => window.__selectTask(t), task.id);
    await page.waitForTimeout(700);
    const cta = page.locator('button:has-text("Let\'s try"), button:has-text("Try it"), button:has-text("Start")').first();
    if (await cta.count()) {
      await cta.click().catch(() => {});
      await page.waitForTimeout(1600);
      await dismissStory();
      await page.screenshot({ path: `${OUT}/${id}-${n}-${task.id}-work.png` });
      shots++;
    }
    console.log(`  ${n} ${task.id}${errs.length ? `   ⚠ ${errs[0]}` : ""}`);
  }
}
await browser.close();
console.log(`\n${shots} screen(s) → ${OUT}`);
console.log(clips ? `✗ ${clips} piece(s) of text are cut off by their own box` : "✓ no text is cut off by its own box");
process.exit(clips ? 1 : 0);
