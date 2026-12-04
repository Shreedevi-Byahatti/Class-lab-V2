#!/usr/bin/env node
/**
 * screenwalk-any — a screen sweep that runs on ANY commit.
 *
 * WHY THIS EXISTS. scripts/screenwalk.mjs drives the lesson with
 * `window.__selectTask` and asserts on `[data-beat-panel]`. Both of those are
 * instrumentation added on agent/paid-classes-g1-2 — neither exists on
 * production. So screenwalk cannot run against prod at all: it waits 30s for the
 * hook, throws, and writes zero screenshots. A comparison built on it is not a
 * comparison; it is one side and an empty set.
 *
 * This walks the lesson the way a child does — clicking the rail's "Next step"
 * arrow, whose accessible name is identical on both trees — and asserts only on
 * generic DOM. No hooks, so branch and prod are measured by the same ruler.
 *
 *   PORT=5186 OUT=/tmp/a node screenwalk-any.mjs <lessonId>
 */
import { launchChromium } from "./lib/browser.cjs";
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const { chromium } = await import("playwright");

const ROOT = process.env.ROOT ?? process.cwd();
const PORT = process.env.PORT ?? "5186";
const OUT = process.env.OUT ?? "/tmp/walk";
const id = process.argv[2];
mkdirSync(OUT, { recursive: true });

const lesson = JSON.parse(readFileSync(join(ROOT, "client/src/data/projects", `${id}.json`), "utf8"));
const browser = await launchChromium();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));

async function dismissStory() {
  for (let i = 0; i < 3; i++) {
    const s = page.locator('button:has-text("Skip story"), button:has-text("SKIP STORY")').first();
    if (!(await s.count())) return;
    await s.click().catch(() => {});
    await page.waitForTimeout(250);
  }
}
/** Every visible leaf whose text does not fit the box it is drawn in. */
const clipped = () => page.evaluate(() => {
  const out = [];
  for (const el of Array.from(document.querySelectorAll("body *"))) {
    if (el.children.length) continue;
    const t = (el.textContent || "").trim();
    if (t.length < 4) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 6 || r.bottom < 0 || r.top > innerHeight) continue;
    const st = getComputedStyle(el);
    if (st.visibility === "hidden" || st.opacity === "0") continue;
    if ((st.overflowX !== "visible" || st.textOverflow === "ellipsis") && el.scrollWidth > el.clientWidth + 1) out.push(t.slice(0, 60));
  }
  return out;
});

await page.goto(`http://localhost:${PORT}/projects/${id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[aria-label="Next step"], [aria-label^="Step 1"]', { timeout: 40000 });
await dismissStory();
await page.waitForTimeout(600);

const cut = new Set();
let shots = 0;
for (let i = 0; i < lesson.tasks.length; i++) {
  await dismissStory();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${id}-${String(i + 1).padStart(2, "0")}.png` });
  shots++;
  for (const c of await clipped()) cut.add(c);
  const next = page.locator('[aria-label="Next step"]').first();
  if (!(await next.count()) || (await next.isDisabled().catch(() => true))) break;
  await next.click().catch(() => {});
  await page.waitForTimeout(700);
}
await browser.close();
console.log(`${id}: ${shots} steps walked | cut-off: ${cut.size} | pageerrors: ${errs.length}`);
for (const c of [...cut].sort()) console.log(`    ✂ ${c}`);
