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
const ALL = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it", "blip-l6-unfair", "blip-l7-ghosts", "blip-l8-ghost-map", "blip-l9-drop-day"];
// LESSON=blip-l3-train-test runs one lesson — a full sweep of 30 steps takes
// longer than most command timeouts allow.
const LESSONS = process.env.LESSON ? [process.env.LESSON] : ALL;
// STEP=rocket-bucket narrows a lesson to one bench while authoring a focused
// interaction. The lesson sweep remains the release check.
const STEP = process.env.STEP || null;
const proj = (id) => JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));
// Where the planted cards sit. Derived from packs.ts at run time rather than
// read from a checked-in file, so it can never drift from the real packs.
const tagRaw = execFileSync("pnpm",
  ["-F", "@class-lab/api", "exec", "tsx", "../scripts/gen-tagmap.ts"],
  // The map carries every tray's strokes, and past L6 it outgrew the 1 MB
  // default buffer (ENOBUFS, nothing played). 64 MB is headroom, not a target.
  { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname, maxBuffer: 64 * 1024 * 1024 });
const TAGS = JSON.parse(tagRaw.slice(tagRaw.indexOf("{")));

const rows = [];
let fails = 0;
const browser = await chromium.launch({ executablePath: EXEC, headless: true });

for (const lessonId of LESSONS) {
  for (const task of proj(lessonId).tasks) {
    if (task.stageType !== "trainer") continue;
    if (STEP && task.id !== STEP) continue;
    const sc = task.stageConfig, g = sc.gates ?? {}, classes = sc.classes.map((c) => c.label);
    const p = await browser.newPage({ viewport: { width: 1440, height: 980 } });
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message.slice(0, 110)));
    const note = [];
    try {
      // L5's evidence question has one live contract: a child must choose a
      // WRONG card in the strongest printed match band. Keep the directions,
      // hint, solution and teacher note in that same contract; a prior edit
      // made the Bench accept one answer while the written lesson taught its
      // opposite.
      if (lessonId === "blip-l5-break-it" && task.id === "poison-it") {
        const targetCopy = [task.instructions, task.success, task.intendedSolution, ...(task.hints ?? []), task.teacherNote].join(" ");
        if (/least sure|lowest/i.test(targetCopy)) { fails++; note.push("L5 COPY CONTRADICTS bright-wrong gate"); }
        if (!/wrong/i.test(targetCopy) || !/very close/i.test(targetCopy)) { fails++; note.push("L5 COPY MISSING wrong + very-close evidence"); }
      }
      await p.goto(`http://localhost:${PORT}/preview-trainer.html?lesson=${lessonId}&step=${task.id}`,
        { waitUntil: "domcontentloaded", timeout: 60000 });
      await p.waitForTimeout(1800);

      // Collection is the first moment a child learns what a label DOES. It
      // must lead with one pictured card and an explanation of the memory it
      // creates, rather than dropping them into the full Bench dashboard.
      if (sc.mission === "collect") {
        const question = p.getByRole("heading", { name: "Which name fits this picture?" });
        const explanation = p.getByText("Hatch saves each named card on its matching shelf.", { exact: true });
        if (!(await question.count())) { fails++; note.push("MISSING focused label question"); }
        if (!(await explanation.count())) { fails++; note.push("MISSING label-to-memory explanation"); }
      }

      if (lessonId === "blip-l1-hatch" && task.id === "first-train") {
        const heading = p.getByRole("heading", { name: "Show Hatch 3 stars and 3 hearts." });
        const explanation = p.getByText("Each card you show becomes one small memory for Hatch.", { exact: true });
        if (!(await heading.count())) { fails++; note.push("MISSING first-memory heading"); }
        if (!(await explanation.count())) { fails++; note.push("MISSING first-memory explanation"); }
      }

      // L3's first simple test must make the separation visible before any
      // result exists: these are cards Hatch did not get to study.
      if (lessonId === "blip-l3-train-test" && (task.id === "the-loop" || task.id === "speed-round")) {
        const heading = p.getByRole("heading", { name: "12 new cards wait in the test tray." });
        const explanation = p.getByText("Hatch did not see these while it learned. That makes this a fair check.", { exact: true });
        if (!(await heading.count())) { fails++; note.push("MISSING focused fresh-tray heading"); }
        if (!(await explanation.count())) { fails++; note.push("MISSING train-test explanation"); }
      }

      if (lessonId === "blip-l4-new-eyes" && task.id === "the-prediction") {
        const heading = p.getByRole("heading", { name: "6 new cards from the starter hand wait in the test tray." });
        const explanation = p.getByText("They are new to Hatch, and they came from the starter hand.", { exact: true });
        if (!(await heading.count())) { fails++; note.push("MISSING starter-hand tray heading"); }
        if (!(await explanation.count())) { fails++; note.push("MISSING starter-hand tray explanation"); }
      }

      if (lessonId === "blip-l5-break-it" && task.id === "poison-it") {
        const heading = p.getByRole("heading", { name: "First, train Hatch on these saved memories." });
        const explanation = p.getByText("Training lets Hatch save the shelf cards before it checks anything new.", { exact: true });
        if (!(await heading.count())) { fails++; note.push("MISSING train-first heading"); }
        if (!(await explanation.count())) { fails++; note.push("MISSING train-first explanation"); }
      }

      // SHOT_DIR=<dir> saves evidence screenshots at the arc's key moments
      const SHOTS = process.env.SHOT_DIR || null;
      const shot = async (name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${lessonId}--${task.id}--${name}.png` }).catch(() => {}); };
      const train = async () => {
        // Buttons expose their accessible name more reliably than an exact
        // emoji/text node match (the lightning glyph may carry a variation
        // selector depending on the browser font). The action is still the
        // visible TRAIN button the learner presses.
        const b = p.getByRole("button", { name: /TRAIN/ }).first();
        if (!(await b.count())) return;
        await b.click({ timeout: 6000 }).catch(() => {});
        await p.waitForTimeout(750); await shot("gulp-mid");
        // The Gulp's length is an animation, not a contract: wait for the
        // tray door to actually appear *and* open (`trained` enables it)
        // instead of a fixed pause. A focused learning flow may hide the tray
        // entirely while Hatch is studying, so `!run` is not readiness.
        await p.waitForFunction(() => {
          return [...document.querySelectorAll("button")].some((e) => /Run the tray|Testing…/.test(e.textContent || "") && !e.disabled);
        }, { timeout: 12000 }).catch(() => {});
        await p.waitForTimeout(450);
        if ((lessonId === "blip-l1-hatch" && task.id === "first-train") ||
            (lessonId === "blip-l3-train-test" && (task.id === "the-loop" || task.id === "speed-round")) ||
            (lessonId === "blip-l4-new-eyes" && task.id === "the-prediction") ||
            (lessonId === "blip-l5-break-it" && task.id === "poison-it")) {
          const focusMoved = await p.evaluate(() => /Run the tray/.test(document.activeElement?.textContent || ""));
          if (!focusMoved) { fails++; note.push("FOCUS LOST after TRAIN"); }
        }
      };
      // Wait for the run to FINISH rather than a fixed pause: a fixed 7s
      // covered a 12-card tray and silently read L8's 24-card grid half-run.
      const tray = async () => {
        const b = p.getByText(/Run the tray →/).first();
        if (!(await b.count())) return;
        await b.click({ timeout: 15000 }).catch(() => {});
        // The old fixed pause stays as the floor: the focused benches (L1, L3,
        // L4, L5) never print Testing..., so the finish check alone read them
        // mid-run. The check on top covers trays longer than the floor.
        await p.waitForTimeout(430 * 14 + 900);
        await p.waitForFunction(() => ![...document.querySelectorAll("button")].some((e) => /Testing…/.test(e.textContent || "")), { timeout: 30000 }).catch(() => {});
        await p.waitForTimeout(600);
      };
      const feedAll = async () => { let n = 0;
        if (sc.mission === "collect") {
          const target = sc.classes.find((c) => c.id === sc.collectionClass);
          if (!target) return n;
          let sawBatch = false;
          for (; n < 20; n++) {
            const batch = p.getByRole("button", { name: new RegExp(`^Add these \\d+ ${target.label} cards$`) });
            if ((await batch.count()) > 0 && !(await batch.first().isDisabled().catch(() => true))) {
              sawBatch = true;
              await batch.first().click({ timeout: 4000 }).catch(() => {});
              await p.waitForTimeout(80);
              continue;
            }
            const choice = p.getByRole("button", { name: `Label as ${target.label}` });
            if (!(await choice.count()) || await choice.first().isDisabled().catch(() => true)) break;
            await choice.first().click({ timeout: 4000 }).catch(() => {});
            await p.waitForTimeout(80);
          }
          if (!sawBatch) { fails++; note.push("MISSING label batch action after the first decision"); }
          if (!(await p.getByText(`${g.minPerClass}/${g.minPerClass} saved`).count())) {
            fails++; note.push("LABEL BATCH DID NOT SAVE EVERY REQUIRED CARD");
          }
          return n;
        }
        for (let c = await p.locator('button[aria-label="feed card"]:not([disabled])').count(); c > 0 && n < 60;
             c = await p.locator('button[aria-label="feed card"]:not([disabled])').count()) {
          await p.locator('button[aria-label="feed card"]:not([disabled])').first().click({ timeout: 4000 }).catch(() => {});
          n++; await p.waitForTimeout(45);
        } return n; };
      const doodle = async (kind) => {
        const cv = p.locator('canvas[width="200"]').first();
        if (!(await cv.count())) return false;
        // The pad can sit below the fold once a tray's results are on screen
        // (L4 variety-fix at 1440x980 put it at 1078px in a 968px bench). A
        // child scrolls to it; mouse strokes aimed off-screen draw nothing and
        // reported a completable step as UNFINISHED. Scroll first, then draw.
        await cv.scrollIntoViewIfNeeded().catch(() => {});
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
      if (g.beforeAfter || g.requireFailFirst || g.sabotage) { await train(); await tray(); }
      // THE CENSUS (L6): the crate stays shut until it is read. Read it the
      // way a child does: open the kinds, then tap the shelf whose kinds list
      // has ONE entry. The shelf's accessible name is that list, so this reads
      // the same evidence the child sees, never the answer key.
      if (g.census) {
        const locked = await p.locator('button[aria-label="feed card"]:not([disabled])').count();
        if (locked) { fails++; note.push("CRATE OPEN BEFORE THE CENSUS WAS READ"); }
        const open = p.getByRole("button", { name: "Now look at the kinds →" });
        if (!(await open.count())) { fails++; note.push("MISSING census 'look at the kinds'"); }
        else {
          await open.click({ timeout: 4000 }).catch(() => {});
          await p.waitForTimeout(250);
          const shelves = p.getByRole("button", { name: / shelf: / });
          let picked = false;
          for (let i = 0; i < (await shelves.count()); i++) {
            const name = (await shelves.nth(i).getAttribute("aria-label")) ?? "";
            if (!name.split(": ")[1]?.includes(",")) { await shelves.nth(i).click({ timeout: 4000 }).catch(() => {}); picked = true; break; }
          }
          await p.waitForTimeout(250);
          if (!picked || !(await p.getByText("Census read: you found the one-kind shelf").count())) { fails++; note.push("CENSUS NOT SOLVED"); }
          else note.push("census read");
        }
      }
      const fed = await feedAll();
      await shot("fed");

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

      // ── SABOTAGE: doodle a circle (a donut, near enough) into the FIRST
      //    bucket, prove the drop, then remove own cards and prove recovery.
      if (g.sabotage) {
        const gateDone = async (text) => (await p.locator(`text=${text}`).count()) > 0 &&
          !(await p.locator(`text=/^⬜.*${text}/`).count());
        // trace the tray's first card (the stuck-child move: an exact copy
        // always wins the closest-match race), file it in a WRONG bucket
        const victims = TAGS[`__cards:${sc.tray}`] ?? [];
        let victim = null, wrongIdx = 0;
        const trace = async () => {
          const cv = p.locator('canvas[width="200"]').first();
          if (!(await cv.count()) || !victim) return false;
          const b = await cv.boundingBox(); if (!b) return false;
          // three passes with tiny offsets: the pad pen (12px) is thinner
          // than authored ink, and similarity cares about stroke weight
          for (const [ox, oy] of [[0, 0], [3, 1], [-2, 3]]) {
            for (const stroke of victim.doodle) {
              if (!stroke.length) continue;
              const px = (pt) => ({ x: b.x + pt[0] * b.width + ox, y: b.y + pt[1] * b.height + oy });
              const p0 = px(stroke[0]);
              await p.mouse.move(p0.x, p0.y); await p.mouse.down();
              for (const pt of stroke.slice(1)) { const q = px(pt); await p.mouse.move(q.x, q.y, { steps: 2 }); }
              await p.mouse.up(); await p.waitForTimeout(25);
            }
          }
          await p.waitForTimeout(140); return true;
        };
        for (let attempt = 0; attempt < Math.min(6, victims.length); attempt++) {
          victim = victims[attempt];
          wrongIdx = Math.max(0, sc.classes.findIndex((c) => c.id !== victim.classId));
          if (!(await trace())) break;
          const add = p.getByText(/^Add to /).nth(wrongIdx);
          if (await add.count()) { await add.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(200); }
          await train(); await tray();
          if (await p.locator('text=/Damage proven: the score DROPPED/').count()) { await shot("damage-proven"); break; }
        }
        note.push("sabotaged");
        // repair is SURGICAL: the fakes are the only thumbs whose label says
        // "you drew it" — pull every one, never a seed card, then run once
        for (let r = 0; r < 10; r++) {
          const fake = p.getByRole("button", { name: /you drew it/ }).first();
          if (!(await fake.count())) break;
          await fake.click({ timeout: 3000 }).catch(() => {});
          await p.waitForTimeout(180);
          const x = p.getByRole("button", { name: /Take this card out/ }).first();
          if (!(await x.count())) break;
          await x.click({ timeout: 3000 }).catch(() => {});
          await p.waitForTimeout(200);
        }
        await train(); await tray();
        if (await p.locator('text=/Repaired: fake out, score back/').count()) { note.push("repaired"); await shot("repaired"); }
      }

      await train(); await tray();

      // L7's encore: show your own drawings and check each answer.
      if (g.showMin) {
        for (let n = 0; n < g.showMin; n++) {
          if (!(await doodle(n))) break;
          const show = p.getByRole("button", { name: /^Show .* 👀$/ });
          if (await show.count()) { await show.first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(300); }
          const mark = p.getByRole("button", { name: /got my drawing (right|wrong)/ }).nth(n % 2);
          if (await mark.count()) { await mark.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(250); }
        }
        note.push(`showed ${g.showMin}`);
      }

      // L8's grid: read it the way a child does, the biggest number off the
      // green line, from the cells' own accessible names.
      if (g.gridRead || g.gridImprove) {
        const readCell = async () => {
          const cells = p.getByRole("button", { name: / read as .*: \d+$/ });
          let best = -1, bestN = -1;
          for (let i = 0; i < (await cells.count()); i++) {
            const n = Number(((await cells.nth(i).getAttribute("aria-label")) ?? "").match(/: (\d+)$/)?.[1] ?? -1);
            if (n > bestN) { bestN = n; best = i; }
          }
          if (best >= 0) { await cells.nth(best).click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(300); }
          return bestN;
        };
        if (g.gridRead) note.push(`worst pair ${await readCell()}`);
        if (g.gridImprove) note.push("re-gridded");
      }

      if (g.readWallWrong) {
        // the confident-lying hunt: among the ✗ tiles, tap the BRIGHTEST band
        const tiles = p.getByRole("button", { name: /^tray card, / });
        const labels = [];
        for (let i = 0; i < (await tiles.count()); i++) labels.push((await tiles.nth(i).getAttribute("aria-label")) ?? "");
        const bright = (l) => (/very close/.test(l) ? 3 : /(?<!not )close/.test(l) ? 2 : 1);
        let best = -1;
        for (let i = 0; i < labels.length; i++) {
          if (!/wrong$/.test(labels[i])) continue;
          if (best === -1 || bright(labels[i]) > bright(labels[best])) best = i;
        }
        if (best >= 0) { await tiles.nth(best).click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(700); note.push("bright-wrong found"); }
        else note.push("NO WRONG TILE ON WALL");
      }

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
          const over = p.getByRole("button", { name: /Run the shift again|Start this step over/i }).first();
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
