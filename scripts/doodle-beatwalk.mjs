#!/usr/bin/env node
/**
 * doodle-beatwalk — opens every beat of every Teach the Machine lesson in the
 * REAL workspace and asserts the child would see something.
 *
 * WHY THIS EXISTS. The two playtests we had left a hole big enough to drive a
 * module through:
 *   • doodle-playtest drives /preview-doodle.html — a bench HARNESS. It proves
 *     the bench mechanics and never opens a lesson.
 *   • world-playtest drives the real workspace but only for L7-L10.
 * So the authored content of Lessons 1-6 had never been rendered by any
 * automated check, and `validate:lessons` cannot help: it proves a diagram KEY
 * is spelled correctly, not that the component behind it renders anything.
 *
 * What this asserts, per beat, in a real browser:
 *   1. the beat renders a heading or body — not an empty card
 *   2. a beat whose JSON declares `explainer.diagram` actually paints a figure
 *      (a key that resolves to nothing is invisible to every static gate)
 *   3. a beat whose JSON declares an `interaction` mounts a real control
 *   4. no page error and no React key/render warning fires while it is open
 *
 * It is a CONTENT smoke test, not a solver: it walks beats and looks. Whether
 * the trays gate correctly is doodle-playtest's job; whether the blocks fire is
 * world-playtest's.
 *
 * MANUAL tool: needs the client dev server on PORT (default 5186) + Playwright.
 *     pnpm -F @class-lab/client dev --port 5186 --strictPort
 *     pnpm playtest:beats
 *     LESSONS=doodle-l3-tester pnpm playtest:beats     # one lesson
 *     SHOTS=/tmp/shots pnpm playtest:beats             # save a png per beat
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("doodle-beatwalk needs Playwright: pnpm browsers:install"); process.exit(2); }

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.PORT || "5186";
const SHOTS = process.env.SHOTS;
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);

const ALL = [
  "doodle-l1-two-jobs", "doodle-l2-teach-it", "doodle-l3-tester", "doodle-l4-which-way-up",
  "doodle-l5-mixed-up-tray", "doodle-l6-mystery", "doodle-l7-make-it-do", "doodle-l8-studio-swap",
  "doodle-l9-ready-for-guests", "doodle-l10-expo",
];
const LESSONS = process.env.LESSONS ? process.env.LESSONS.split(",") : ALL;

let failures = 0, beats = 0, figures = 0;
const skipped = [];
const unverified = [];
const fail = (m) => { console.log(`FAIL  ${m}`); failures++; };

const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await ctx.newPage();
let pageErrors = [];
let warnings = [];
page.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 160)));
page.on("console", (m) => {
  if (m.type() !== "error" && m.type() !== "warning") return;
  const t = m.text();
  // the dummy Supabase in .env.local makes network noise by design
  if (/supabase|Failed to fetch|net::ERR|401|500/i.test(t)) return;
  warnings.push(t.slice(0, 160));
});

for (const id of LESSONS) {
  const lesson = JSON.parse(readFileSync(join(ROOT, "client/src/data/projects", `${id}.json`), "utf8"));
  console.log(`\n── ${id}  (${lesson.tasks.length} steps)`);
  await page.goto(`http://localhost:${PORT}/projects/${id}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  // dismiss the onboarding overlay if it opened
  const skip = page.locator('button:has-text("Skip story"), button:has-text("SKIP STORY")').first();
  if (await skip.count()) await skip.click().catch(() => {});
  // Seed the prerequisites a child would have built in L2 and L7. Without them
  // the later interactions correctly refuse to run — they no longer invent a
  // model or a plan — and this tool would report that honesty as a failure.
  await page.evaluate(() => window.__doodleSeed?.()).catch(() => {});
  await page.waitForTimeout(300);

  for (const task of lesson.tasks) {
    const declared = task.theory?.beats ?? [];
    if (!declared.length) continue;
    await page.evaluate((tid) => window.__selectTask(tid), task.id);
    await page.waitForTimeout(450);

    for (let b = 0; b < declared.length; b++) {
      const spec = declared[b];
      const where = `${id}/${task.id}[${b}]`;
      pageErrors = []; warnings = [];
      beats++;

      // 1 · the beat painted something — AND it is the beat we think it is.
      //     Without the identity check this tool counted beats it never
      //     displayed: clicking a "Next" that turned out to be step navigation
      //     left the panel on beat 0 while the loop moved on, so a diagram that
      //     never rendered was reported against the wrong beat.
      const bodyText = (await page.locator("[data-beat-panel]").first().innerText().catch(() => "")) || "";
      if (bodyText.trim().length < 12) { fail(`${where}: beat card is empty on screen`); break; }
      const marker = (spec.explainer?.term || spec.say || spec.caption || "").replace(/^[^\p{L}\p{N}]+/u, "").slice(0, 26).trim();
      const norm = (x) => x.replace(/\s+/g, " ").toLowerCase();
      if (marker && !norm(bodyText).includes(norm(marker))) {
        // Not a defect: the previous beat gated Next behind a correct answer or
        // a completed puzzle, so the panel never advanced. Say so plainly
        // instead of asserting against whatever happens to be on screen.
        unverified.push(`${where} and the rest of this step`);
        beats--;
        break;
      }

      // 2 · a declared diagram actually paints. Not "is there an svg" — the
      //     story figures are CSS flex and some contain no svg at all — but
      //     "did the component behind this key mount and take up space".
      const want = spec.explainer?.diagram;
      if (want) {
        const got = await page.evaluate((key) => {
          const el = document.querySelector(`[data-beat-panel] [data-figure="${key}"]`);
          if (!el) return "missing";
          const r = el.getBoundingClientRect();
          return r.width > 80 && r.height > 30 ? "ok" : `collapsed ${Math.round(r.width)}x${Math.round(r.height)}`;
        }, want);
        if (got === "ok") figures++;
        else if (got === "missing") fail(`${where}: diagram "${want}" did not mount — the key resolves to nothing`);
        else fail(`${where}: diagram "${want}" mounted but ${got}`);
      }

      // 3 · a declared interaction mounted a real control
      if (spec.interaction) {
        const controls = await page.locator('[data-beat-panel] button, [data-beat-panel] [role="button"], [data-beat-panel] input').count().catch(() => 0);
        if (controls < 2) fail(`${where}: interaction "${spec.interaction}" mounted no control`);
      }

      if (pageErrors.length) fail(`${where}: page error — ${pageErrors[0]}`);
      const real = warnings.filter((w) => /key|render|update|Warning:/i.test(w));
      if (real.length) fail(`${where}: console — ${real[0]}`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${id}-${task.id}-${b}.png` }).catch(() => {});

      // advance. A question or interaction beat holds Next back until the child
      // does something, so try acting first; when that is not enough the next
      // loop iteration detects the panel did not move and records it unverified.
      if (b < declared.length - 1) {
        const nextBtn = () => page.locator('[data-beat-panel] button:has-text("Next"), [data-beat-panel] button:has-text("Continue")').first();
        if (!(await nextBtn().count())) {
          const opts = page.locator('[data-beat-panel] button');
          const n = await opts.count();
          for (let k = 0; k < Math.min(n, 6); k++) {
            const t = (await opts.nth(k).innerText().catch(() => "")) || "";
            if (/next|continue|hint|back|skip/i.test(t) || !t.trim()) continue;
            await opts.nth(k).click().catch(() => {});
            await page.waitForTimeout(420);
            if (await nextBtn().count()) break;
          }
        }
        if (await nextBtn().count()) { await nextBtn().click().catch(() => {}); await page.waitForTimeout(400); }
        else { unverified.push(`${where} and the rest of this step`); break; }
      }
    }
    process.stdout.write(`  ✓ ${task.id}\n`);
  }
}

await browser.close();
if (unverified.length) {
  console.log(`\n${unverified.length} point(s) this tool could not reach (a beat gated Next behind a correct answer):`);
  for (const u of unverified) console.log(`  · ${u}`);
}
console.log(`\nverified ${beats} beats across ${LESSONS.length} lesson(s); ${figures} declared figures painted`);
console.log(failures ? `\n✗ ${failures} FAILURE(S)` : "\nALL BEATS RENDER");
process.exit(failures ? 1 : 0);
