/**
 * Offline walk of Teach the Machine Lesson 1, "What Is AI?" (doodle-l1-meet-ai): onboarding,
 * every slide state, every held reveal, the three tap puzzles, the predict board and both
 * checkpoints, with a screenshot per screen. Adapted from doodle-l1-name-check-walk.mjs.
 *
 * OFFLINE BY CONSTRUCTION. Start ONLY the client with dummy Supabase env, never `pnpm dev` or the
 * api. Every request that is not same-origin is aborted, and so is same-origin /api/. Proves
 * rendering and the child's path, NOT server save or the teacher's record.
 *
 *   node scripts/doodle-l1-meet-ai-walk.mjs http://localhost:5243 <outDir> [width height]
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lookOnlyAudit } from "./lib/look-only-audit.mjs";

const origin = process.argv[2] ?? "http://localhost:5243";
const out = process.argv[3] ?? "screens/doodle-l1-meet-ai";
const sizes = process.argv[4] ? [[Number(process.argv[4]), Number(process.argv[5])]] : [[1440, 900], [1194, 834], [1280, 800]];
const lesson = JSON.parse(readFileSync(new URL("../client/src/data/projects/doodle-l1-meet-ai.json", import.meta.url), "utf8"));
mkdirSync(out, { recursive: true });
const report = [];

async function walk(width, height) {
  const ctx = await chromium.launchPersistentContext(process.env.STG_PROFILE, { viewport: { width, height }, headless: process.env.STG_HEADED !== "1" });
  const apiLog = [];
  ctx.on("response", (res) => { const u = new URL(res.url()); if (u.pathname.startsWith("/api/")) apiLog.push(`${res.request().method()} ${u.pathname} ${res.status()}`); });
  const blocked = [];
  await ctx.route("**/api/ai/**", (r) => { blocked.push(r.request().url()); return r.abort(); });
  { const tok = (await import("node:fs")).readFileSync(process.env.STG_TOKEN_FILE, "utf8").trim(); const p0 = ctx.pages()[0] ?? await ctx.newPage(); await p0.goto(origin + "/play/" + tok); await p0.waitForTimeout(5000); }
  const page = await ctx.newPage();
  const errors = [];
  const overflow = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  let n = 0;
  const shot = async (name) => { await page.waitForTimeout(350); const f = `${width}x${height}-${String(++n).padStart(3, "0")}-${name}.png`; await page.screenshot({ path: join(out, f) }); await lookOnlyAudit(page, f);
    // the activity stage must fit its board: anything it scrolls past is a child who cannot see it
    const o = await page.evaluate(() => { const st = document.querySelector("[data-activity-stage]"); if (!st || !st.offsetParent) return null; return { x: st.scrollWidth - st.clientWidth, y: st.scrollHeight - st.clientHeight }; }).catch(() => null);
    if (o && (o.x > 2 || o.y > 2)) overflow.push(`${name} x${o.x} y${o.y}`);
    return f; };
  const visibleButtons = async () => page.locator("button:visible").evaluateAll((bs) => bs.map((b) => b.textContent.trim().replace(/\s+/g, " ")).filter(Boolean));
  // while the onboarding overlay is up, only its own buttons can be pressed
  const scope = async () => { const o = page.locator("div.fixed.inset-0.z-\\[150\\]:visible"); return (await o.count()) ? o.last() : page; };
  const press = async (re) => { const b = (await scope()).locator("button:visible").filter({ hasText: re }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(200); return true; } return false; };
  const label = async (name) => { await page.getByLabel(name, { exact: true }).first().click(); await page.waitForTimeout(150); };
  const done = new Set();

  const tid = async (id) => { await page.getByTestId(id).click(); await page.waitForTimeout(180); };
  // The boards are tap-only now (play templates, 2026-11-12). Each old drag is done by the taps that do the
  // same thing, so every call keeps its meaning (wrong tries included):
  //   a name onto a drawing (MatchLinks)  tap the drawing, then the name
  //   an item into a box (RoundChoice)    tap the box (the item is the current round)
  //   a drawing into the picture AI       tap that drawing        a name for a fix   tap the name
  const BOXES = new Set(["steps", "examples", "could", "never", "fits", "taught", "new"]);
  const tapsFor = (piece, slot) => {
    if (piece === "wrong") return ["demo-wrong"];
    if (BOXES.has(slot) || (slot === "fix" && piece.startsWith("agree-"))) return [`tpl-box-${slot}`];
    if (slot === "circle" || slot === "triangle") return [`tpl-left-${slot}`, `tpl-right-name-${piece}`];
    if (slot === "ai") return [piece === "new" ? "demo-new" : piece.includes("/") ? `ask-${piece}` : `finds-${piece}`];
    return [`name-${piece}`]; // "mine", "fix", "drawing": the name, tapped
  };
  const dragTo = async (piece, slot, peek) => {
    if (peek) await shot(peek);
    for (const id of tapsFor(piece, slot)) { await page.getByTestId(id).click(); await page.waitForTimeout(260); }
    await page.waitForTimeout(500); // a sorted item flies to its box (420ms); a wrong pair flashes (600ms)
  };
  const puzzles = {
    // ActivityFrame turns (components/concepts/DoodleM8L1Activities): one wrong try each, to see the look-again line
    make: async () => {
      await shot("make-examples"); await dragTo("triangle", "circle", "make-dragging"); await shot("make-look-again");
      await dragTo("circle", "circle"); await shot("make-one-done"); await dragTo("triangle", "triangle"); await shot("make-done");
    },
    sort: async () => {
      await page.waitForTimeout(900); await shot("sort-1");
      // the drag demo must hide with the lesson when the child opens another tab (G6-8 critique P1-1)
      const demoShown = async () => page.locator("[data-drag-demo]").evaluateAll((els) => els.some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !!e.offsetParent; }));
      const before = await demoShown();
      await page.getByText("LabChat", { exact: true }).first().click().catch(() => {}); await page.waitForTimeout(500);
      const onChat = await demoShown(); await shot("sort-labchat-tab");
      await page.getByText("LabConcepts", { exact: true }).first().click().catch(() => {}); await page.waitForTimeout(500);
      report.push({ size: `${width}x${height}`, demoBefore: before, demoOnLabChat: onChat }); await dragTo("step-pencil", "examples", "sort-dragging"); await shot("sort-look-again");
      await dragTo("step-pencil", "steps"); await shot("sort-right"); await dragTo("example-circle", "examples");
      await dragTo("step-red", "steps"); await shot("sort-3"); await dragTo("example-triangle", "examples"); await shot("sort-done");
    },
    ask: async () => {
      await page.waitForTimeout(900); await shot("ask-1");
      const refs = await page.locator('[data-activity-options] [data-testid^="ask-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").slice(4)));
      for (let k = 0; k < refs.length; k++) {
        // the child guesses first (never marked), then the picture AI answers
        await dragTo(refs[k], "ai", k === 0 ? "ask-dragging" : undefined); if (k === 0) await shot("ask-guess");
        await tid(k === 1 ? "guess-circle" : "guess-triangle"); if (k === 0) await shot("ask-looking");
        await page.waitForTimeout(1300); if (k === 0) await shot("ask-answer");
        if (k === 0) { await tid("fit-not"); await shot("ask-look-again"); await tid("fit-unsure"); await shot("ask-unsure"); }
        await tid("fit-fits"); await shot(`ask-checked-${k + 1}`); await page.waitForTimeout(1500);
      }
      await shot("ask-done");
    },
    check: async () => {
      await shot("check-1"); await tid("fit-unsure"); await shot("check-unsure"); await tid("fit-fits"); await page.waitForTimeout(1400);
      await shot("check-2"); await tid("fit-fits"); await shot("check-look-again"); await tid("fit-not"); await shot("check-2-right");
      // the child decides: drags the right name onto the wrong answer's drawing (one wrong try first)
      await dragTo("circle", "fix"); await shot("check-fix-look-again"); await dragTo("triangle", "fix"); await shot("check-fixed"); await page.waitForTimeout(1400);
      await tid("fit-fits"); await page.waitForTimeout(1400); await shot("check-done");
    },
  };
  // each ActivityFrame turn is known by its task line (the header's one verb-first task)
  const which = async () => {
    const loc = page.locator("[data-activity-frame]:visible").first();
    const task = (await loc.count()) ? ((await loc.getAttribute("data-activity-task")) ?? "") : "";
    return /^Match each drawing/.test(task) ? "make" : /^Steps, or examples/.test(task) ? "sort" : /^Ask the picture AI/.test(task) ? "ask" : /^Find the wrong answer/.test(task) ? "check" : null;
  };

  await page.goto(origin + "/projects/doodle-l1-meet-ai");
  { const hold = page.locator("[data-onboarding-hold]"); await hold.waitFor({ state: "attached", timeout: 4000 }).catch(() => {}); await hold.waitFor({ state: "detached", timeout: 30000 }).catch(() => {}); }
  await page.waitForTimeout(1500);
  await page.locator("button:visible").filter({ hasText: /start!|Begin|Next|Let.s/ }).first().waitFor({ timeout: 30000 }).catch(() => {});
  await shot("open");
  for (let guard = 0; guard < 160; guard++) {
    const buttons = await visibleButtons();
    const p = await which();
    if (p && !done.has(p)) { done.add(p); await puzzles[p](); continue; }
    const finish = buttons.find((b) => /^Finish/.test(b));
    if (finish) { await shot("final"); await press(/^Finish/); await shot("finished"); break; }
    const start = page.getByTestId("quiz-start"); if (await start.isVisible().catch(() => false)) { await shot("quiz-start"); await start.click(); await page.waitForTimeout(200); continue; }
    const pill = page.getByTestId("stack-reveal"); if (await pill.isVisible().catch(() => false)) { await pill.click(); await page.waitForTimeout(200); await shot("reveal"); continue; }
    let moved = false;
    for (const re of [/Begin the story$/, /Let's start!$/, /✨$/, /Let's try!/, /^Next question/, /^Next part of this step/, /^Next step\s*→$/, /^Next →$/, /^Let’s begin →$/, /^Continue/, /^Begin/, /^Start/]) {
      if (await press(re)) { moved = true; await shot(re.source.replace(/[^a-z]/gi, "").slice(0, 18) || "step"); break; }
    }
    if (!moved) {
      const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const beat = lesson.tasks.flatMap((t) => t.theory?.beats ?? []).find((b) => b.type === "question" && buttons.some((x) => x.endsWith(b.options.find((o) => o.correct).label)) && buttons.some((x) => x.endsWith(b.options.find((o) => !o.correct).label)));
      const check = async () => { const c = page.locator("[data-quiz-check]:visible"); if (await c.count()) { await c.click(); await page.waitForTimeout(200); } };
      if (beat) { if (process.env.QUIZ_SHOTS) await shot("quiz-q"); await press(new RegExp(`${esc(beat.options.find((o) => !o.correct).label)}$`)); await check(); await shot("quiz-wrong-feedback"); await press(new RegExp(`${esc(beat.options.find((o) => o.correct).label)}$`)); await check(); await shot("quiz-right"); continue; }
      report.push({ size: `${width}x${height}`, stuck: true, buttons });
      await shot("stuck");
      break;
    }
  }
  report.push({ size: `${width}x${height}`, errors, overflow, blocked: [...new Set(blocked)].slice(0, 12), shots: n, puzzles: [...done] });
  const counts = {}; for (const a of apiLog) counts[a] = (counts[a] ?? 0) + 1;
  report.push({ size: `${width}x${height}`, api: counts });
  await ctx.close();
}

for (const [w, h] of sizes) await walk(w, h);
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
