#!/usr/bin/env node
/**
 * module-7-playthrough — open EVERY trainer step in lessons 1-5 and finish it.
 *
 * The one check that matters, and the one nothing else performs. eval-trainer
 * reasons about gates from the outside; validate-lessons reads schemas;
 * typecheck reads types. None of them press a button. Four steps once shipped
 * that no input could complete, through all three of those gates green.
 *
 * Needs Playwright (not a repo dependency) and the client dev server:
 *   pnpm -F @class-lab/client dev          # or npx vite --port 5174
 *   PORT=5174 node scripts/module-7-playthrough.mjs
 *  Browser scripts need Playwright's Chromium once per machine: pnpm browsers:install
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("needs Playwright: npm i -g playwright && npx playwright install chromium"); process.exit(2); }

const PORT = process.env.PORT || "5174";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";
const ALL = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"];
// LESSON=blip-l3-train-test runs one lesson — a full sweep of 30 steps takes
// longer than most command timeouts allow.
const LESSONS = process.env.LESSON ? [process.env.LESSON] : ALL;
const proj = (id) => JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
// Where the planted cards sit. Derived from packs.ts at run time rather than
// read from a checked-in file, so it can never drift from the real packs.
const tagRaw = execFileSync("pnpm",
  ["-F", "@class-lab/api", "exec", "tsx", "../scripts/gen-tagmap.ts"],
  { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname });
const TAGS = JSON.parse(tagRaw.slice(tagRaw.indexOf("{")));

const rows = [];
let fails = 0;
const browser = await chromium.launch({ executablePath: EXEC, headless: true });

for (const lessonId of LESSONS) {
  for (const task of proj(lessonId).tasks) {
    if (task.stageType !== "trainer") continue;
    const sc = task.stageConfig, g = sc.gates ?? {}, classes = sc.classes.map((c) => c.label);
    const p = await browser.newPage({ viewport: { width: 1440, height: 980 } });
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message.slice(0, 110)));
    const note = [];
    try {
      await p.goto(`http://127.0.0.1:${PORT}/preview-trainer.html?lesson=${lessonId}&step=${task.id}`,
        { waitUntil: "domcontentloaded", timeout: 60000 });
      await p.waitForTimeout(1800);

      const train = async () => { const b = p.getByText(/^⚡ TRAIN$/).first(); if (await b.count()) { await b.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(1100); } };
      const tray = async () => { const b = p.getByText(/Run the tray →/).first(); if (await b.count()) { await b.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(430 * 14 + 900); } };
      const feedAll = async () => { let n = 0;
        for (let c = await p.locator('button[aria-label="feed card"]:not([disabled])').count(); c > 0 && n < 60;
             c = await p.locator('button[aria-label="feed card"]:not([disabled])').count()) {
          await p.locator('button[aria-label="feed card"]:not([disabled])').first().click({ timeout: 4000 }).catch(() => {});
          n++; await p.waitForTimeout(45);
        } return n; };
      const doodle = async (kind) => {
        const cv = p.locator('canvas[width="200"]').first();
        if (!(await cv.count())) return false;
        const b = await cv.boundingBox(); if (!b) return false;
        const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.32;
        await p.mouse.move(cx, cy - r); await p.mouse.down();
        if (kind % 2 === 0) for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r; await p.mouse.move(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, { steps: 3 }); }
        else { for (let i = 0; i <= 20; i++) { const t = (i / 20) * Math.PI * 2; await p.mouse.move(cx + Math.cos(t) * r * 0.8, cy + Math.sin(t) * r * 0.8, { steps: 2 }); } }
        await p.mouse.up(); await p.waitForTimeout(140); return true;
      };

      // ── the child's moves, in the order the step offers them ──
      // Two gates deliberately hold the crate shut until the child has RUN the
      // tray once: beforeAfter wants a "before", requireFailFirst wants them to
      // feel the flop. Feeding before that run silently does nothing.
      if (g.beforeAfter || g.requireFailFirst) { await train(); await tray(); }
      const fed = await feedAll();

      if (g.drawnPerClass) {
        for (let ci = 0; ci < classes.length; ci++) {
          for (let k = 0; k < g.drawnPerClass; k++) {
            if (!(await doodle(ci + k))) break;
            const add = p.getByText(new RegExp(`Add to`)).nth(ci);
            if (await add.count()) { await add.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(160); }
          }
        }
      }

      if (g.cleanupTagged) {
        const planted = TAGS[sc.seedPack] ?? [];
        const byClass = {};
        for (const t of planted) (byClass[t.classId] ??= []).push(t.indexInClass);
        for (const [cid, idxs] of Object.entries(byClass)) {
          const label = sc.classes.find((c) => c.id === cid)?.label;
          for (const i of idxs.sort((a, b) => b - a)) {           // highest index first
            const thumbs = p.getByRole("button", { name: `example in ${label}` });
            if (i >= (await thumbs.count())) continue;
            await thumbs.nth(i).click({ timeout: 4000 }).catch(() => {});
            await p.waitForTimeout(200);
            const x = p.getByRole("button", { name: /remove|delete|✕/i }).first();
            if (await x.count()) await x.click({ timeout: 3000 }).catch(() => {});
            else await p.locator("text=✕").first().click({ timeout: 3000 }).catch(() => {});
            await p.waitForTimeout(220);
          }
        }
        note.push(`removed ${planted.length} planted`);
      }

      await train(); await tray();

      if (g.readWall) {
        const tiles = p.getByRole("button", { name: /^tray card, / });
        const labels = [];
        for (let i = 0; i < (await tiles.count()); i++) labels.push((await tiles.nth(i).getAttribute("aria-label")) ?? "");
        const rank = (l) => (/not close/.test(l) ? 0 : /(?<!very )close/.test(l) ? 1 : 2);
        let best = 0; for (let i = 1; i < labels.length; i++) if (rank(labels[i]) < rank(labels[best])) best = i;
        const lowestBand = labels.filter((l) => rank(l) === rank(labels[best])).length;
        note.push(`wall: ${lowestBand} card(s) in the lowest band`);
        await tiles.nth(best).click({ timeout: 4000 }).catch(() => {});
        await p.waitForTimeout(700);
      }

      if (sc.mode === "game" || g.finishRound) {
        // The shift is an INSPECTION: the Blip sorts, the child says whether
        // each answer is right. At least one card per belt is misread (two,
        // when the carried cards tip a second one), and a child cannot know
        // which until they look — so this does what a careful child does:
        // judge, see which slots turn red, start over, and get them right the
        // second time.
        const judgeAll = async (wrongAt) => {
          for (let i = 0; i < 12; i++) {
            const yes = p.getByRole("button", { name: /got this card right/ });
            const no = p.getByRole("button", { name: /got this card wrong/ });
            if (!(await yes.count()) || (await yes.isDisabled().catch(() => true))) break;
            await (wrongAt.has(i) ? no : yes).click({ timeout: 4000 }).catch(() => {});
            await p.waitForTimeout(300);
          }
          await p.waitForTimeout(500);
        };
        await judgeAll(new Set());                // first pass: agree with everything
        if (!(await p.locator('[aria-label$="of 3 stars"]').count())) {
          // Find every card we got wrong from the slots that turned red.
          const slots = p.locator('div[title*="you missed it"]');
          const idx = new Set();
          if (await slots.count()) {
            const all = await p.locator('div[title*=" sorted this "]').all();
            for (let i = 0; i < all.length; i++) {
              const t = (await all[i].getAttribute("title")) ?? "";
              if (/you missed it/.test(t)) idx.add(i);
            }
          }
          const over = p.getByRole("button", { name: /Run the shift again|Start this bench over/i }).first();
          if (await over.count()) { await over.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(900); }
          await judgeAll(idx);
          note.push(`inspected; misread card${idx.size === 1 ? "" : "s"} ${[...idx].map((i) => `#${i + 1}`).join(", ") || "none found"}`);
        }
      }
      await p.waitForTimeout(600);

      const strip = p.locator('[aria-label$="of 3 stars"]');
      const done = (await strip.count()) > 0;
      const stars = done ? Number(((await strip.last().getAttribute("aria-label")) ?? "").match(/^(\d)/)?.[1] ?? -1) : 0;
      const score = await p.locator("text=/^\\d+\\/\\d+$/").first().innerText().catch(() => "—");
      const open = (await p.locator("text=/^⬜/").allInnerTexts().catch(() => [])).map((t) => t.replace(/\n/g, " ").trim());

      if (!done) { fails++; note.push(`UNFINISHED — open: ${open.join(" | ") || "(no gate rows)"}`); }
      if (errs.length) { fails++; note.push(`PAGEERROR ${errs[0]}`); }
      const row = { lesson: lessonId.replace("blip-", ""), step: task.id, done, stars, score, fed, note: note.join("; ") };
      rows.push(row);
      console.log(`${(row.done ? "✓" : "✗")} ${row.lesson.padEnd(14)} ${row.step.padEnd(20)} ${row.stars}★ ${String(row.score).padEnd(6)} fed=${String(row.fed).padEnd(3)} ${row.note}`);
    } catch (e) {
      fails++;
      rows.push({ lesson: lessonId.replace("blip-", ""), step: task.id, done: false, stars: 0, score: "—", fed: 0, note: `THREW ${String(e).slice(0, 90)}` });
    }
    await p.close();
  }
}
await browser.close();

console.log("\nlesson         step                 done ★  score  fed  notes");
console.log("─".repeat(112));
for (const r of rows) {
  console.log(`${r.lesson.padEnd(14)} ${r.step.padEnd(20)} ${(r.done ? " ✓ " : " ✗ ")}  ${r.stars}  ${String(r.score).padEnd(6)} ${String(r.fed).padEnd(4)} ${r.note}`);
}
const unfinished = rows.filter((r) => !r.done);
console.log(`\n${rows.length} trainer steps played · ${rows.length - unfinished.length} completable · ${unfinished.length} NOT`);
if (unfinished.length) console.log("UNFINISHABLE: " + unfinished.map((r) => `${r.lesson}/${r.step}`).join(", "));
process.exit(fails ? 1 : 0);
