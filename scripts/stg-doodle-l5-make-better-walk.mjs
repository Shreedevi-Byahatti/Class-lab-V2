/**
 * Offline walk of Teach the Machine Lesson 5, "Can I Make It Better?" (doodle-l5-make-better):
 * onboarding, every slide, every held reveal, every board, both checkpoints, a screenshot per screen.
 *
 * Two runs:
 *   mine      first plays Lesson 2's maker + Teach and Lesson 4's fool-it board for real, so Lesson 5
 *             works on the child's OWN picture AI and their saved tricky drawing
 *   practice  a fresh device with no Lesson 2 or 4: the practice picture AI and Lesson 1's drawing
 *
 * OFFLINE BY CONSTRUCTION. Start ONLY the client with dummy Supabase env, never `pnpm dev` or the
 * api. Every request that is not same-origin is aborted, and so is same-origin /api/.
 *
 *   node scripts/doodle-l5-make-better-walk.mjs http://localhost:5243 <outDir> [width height] [mine|practice]
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lookOnlyAudit } from "./lib/look-only-audit.mjs";

const origin = process.argv[2] ?? "http://localhost:5243";
const out = process.argv[3] ?? "screens/doodle-l5-make-better";
const sizes = process.argv[4] ? [[Number(process.argv[4]), Number(process.argv[5])]] : [[1490, 700], [1194, 834]];
const modes = process.argv[6] ? [process.argv[6]] : ["mine", "practice"];
const ID = "doodle-l5-make-better";
const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${ID}.json`, import.meta.url), "utf8"));
mkdirSync(out, { recursive: true });
const report = [];

async function walk(width, height, mode) {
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
  const tag = `${width}x${height}-${mode}`;
  const shot = async (name) => { await page.waitForTimeout(350); const f = `${tag}-${String(++n).padStart(3, "0")}-${name}.png`; await page.screenshot({ path: join(out, f) }); await lookOnlyAudit(page, f);
    // the activity stage must fit its board: anything it scrolls past is a child who cannot see it
    const o = await page.evaluate(() => { const st = document.querySelector("[data-activity-stage]"); if (!st || !st.offsetParent) return null; return { x: st.scrollWidth - st.clientWidth, y: st.scrollHeight - st.clientHeight }; }).catch(() => null);
    if (o && (o.x > 2 || o.y > 2)) overflow.push(`${name} x${o.x} y${o.y}`);
    return f; };
  const visibleButtons = async () => page.locator("button:visible").evaluateAll((bs) => bs.map((b) => b.textContent.trim().replace(/\s+/g, " ")).filter(Boolean));
  const scope = async () => { const o = page.locator("div.fixed.inset-0.z-\\[150\\]:visible"); return (await o.count()) ? o.last() : page; };
  const press = async (re) => { const b = (await scope()).locator("button:visible").filter({ hasText: re }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(200); return true; } return false; };
  const tid = async (id, wait = 180) => { await page.getByTestId(id).click(); await page.waitForTimeout(wait); };
  const visible = async (id) => page.getByTestId(id).isVisible().catch(() => false);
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
  // a real pen drawing on a pad, in the pad's own pixels; "turned" is a triangle pointing DOWN
  const draw = async (pad, shape, wobble = 0) => {
    const b = await page.locator(`[data-testid="${pad}"] canvas`).boundingBox();
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * (0.3 + wobble);
    const pts = shape === "circle"
      ? Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI) * (1 - wobble)])
      : shape === "turned" ? [[cx, cy + r], [cx + r, cy - r * 0.8], [cx - r, cy - r * 0.8], [cx, cy + r]]
      : [[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8], [cx, cy - r]];
    await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
    for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y, { steps: shape === "circle" ? 2 : 10 });
    await page.mouse.up(); await page.waitForTimeout(150);
  };
  const skipOverlay = async () => { for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(400); } else break; } };
  const ledgerOf = (id) => page.evaluate((id) => { const raw = Object.entries(localStorage).find(([, v]) => v.includes('"datasetVersions"')); if (!raw) return null; const s = JSON.parse(raw[1]); const find = (o) => { if (!o || typeof o !== "object") return null; if (o.projects?.[id]?.doodle) return o.projects[id].doodle; for (const v of Object.values(o)) { const f = find(v); if (f) return f; } return null; }; const l = find(s); return l ? { cards: l.cards.length, trials: l.trials.map((t) => `${t.predicted}/${t.returned}/${t.judgment}${t.taskId ? "@" + t.taskId : ""}`) } : "none"; }, id);

  // ── mine: a real Lesson 2 picture AI, then Lesson 3's two fair tests (as a child would)
  if (mode === "mine" && !process.env.STG_PROFILE) {
    await page.goto(origin + "/projects/doodle-l2-make-examples");
  { const hold = page.locator("[data-onboarding-hold]"); await hold.waitFor({ state: "attached", timeout: 4000 }).catch(() => {}); await hold.waitFor({ state: "detached", timeout: 30000 }).catch(() => {}); }
    await page.waitForTimeout(2500); await skipOverlay();
    await page.evaluate(() => window.__selectTask("make-my-examples")); await page.waitForTimeout(800);
    for (let k = 0; k < 6 && !(await page.locator('[data-activity-task="Make my examples"]:visible').count()); k++) { await press(/^Next part of this step|^Next →$|Let's try!/); }
    for (const [shape, wob] of [["circle", 0], ["circle", 0.08], ["triangle", 0], ["triangle", 0.05]]) {
      await draw("m8l2-pad", shape, wob); await tid("done-drawing"); await dragTo(shape, "mine"); await tid("fit-fits", 1800);
    }
    await page.evaluate(() => window.__selectTask("press-teach")); await page.waitForTimeout(800);
    for (let k = 0; k < 6 && !(await visible("tv-ask")); k++) { await press(/^Next part of this step|^Next →$|Let's try!/); }
    await tid("tv-ask", 3700); await tid("m8l2-teach", 1500);
    await page.goto(origin + "/projects/doodle-l4-find-where");
  { const hold = page.locator("[data-onboarding-hold]"); await hold.waitFor({ state: "attached", timeout: 4000 }).catch(() => {}); await hold.waitFor({ state: "detached", timeout: 30000 }).catch(() => {}); }
    await page.waitForTimeout(2500); await skipOverlay();
    await page.evaluate(() => window.__selectTask("fool-it")); await page.waitForTimeout(800);
    for (let k = 0; k < 6 && !(await visible("fool-looked")); k++) { await press(/^Next part of this step|^Next →$|Let's try!/); }
    await tid("fool-looked"); await tid("fool-pick-triangle"); await draw("m8l4-pad", "turned", 0.02);
    await tid("fool-done-drawing"); await tid("fool-think-circle"); await tid("fool-ask", 1500);
    const said4 = (await page.getByTestId("l3-says").textContent())?.trim().toLowerCase();
    await tid(said4 === "triangle" ? "fool-fit-fits" : "fool-fit-not");
    report.push({ size: tag, lesson4Trick: said4, lesson4: await ledgerOf("doodle-l4-find-where") });

  }

  // tap the first choice that is right: a wrong one shows "Look again" and is retried
  const lookAgain = async () => (await page.getByText(/^Look again|Look again\./).count()) > 0;
  const firstRight = async (ids) => { for (const id of ids) { await tid(id, 250); if (!(await lookAgain())) return id; } return null; };
  const pickTile = async (label) => { await page.locator("button").filter({ hasText: label }).first().click(); await page.waitForTimeout(150); };
  const puzzles = {
    which: async () => {
      await shot("which-1"); await tid("which-a"); await shot("which-a-look-again"); await tid("which-b"); await shot("which-b");
      await tid("which-name-no"); await shot("which-name-look-again"); await tid("which-name-yes"); await shot("which-done");
    },
    before: async () => {
      await shot("before-1");
      const trickLabel = mode === "mine" ? "My tricky drawing" : "Lesson 1's drawing";
      await pickTile(trickLabel); await pickTile(mode === "mine" ? "Another one like my tricky drawing" : "Another turned one"); await pickTile("A tall, thin one"); await shot("before-picked-3");
      await tid("before-test"); await shot("before-circle-hint");
      report.push({ size: tag, circleHint: (await page.getByText(/A circle it got right/).count()) > 0 });
      await pickTile("A tall, thin one"); await pickTile("A circle"); await tid("before-test"); await shot("before-ask-1");
      for (let k = 0; k < 3; k++) { await tid("before-ask", 1300); if (k === 0) await shot("before-mark-1"); await firstRight(["before-right", "before-wrong"]); if (k === 0) await shot("before-marked-1"); }
      await shot("before-done");
    },
    teach: async () => {
      await shot("teach-1"); await draw("m8l5-pad", "turned", 0.03); await shot("teach-drawn"); await tid("teach-done-drawing");
      await tid("teach-name-circle"); await shot("teach-name-look-again"); await tid("teach-name-triangle");
      await tid("teach-fit-not"); await tid("teach-fit-fits"); await shot("teach-ready"); await tid("teach-press", 1700); await shot("teach-done");
    },
    after: async () => {
      await shot("after-1"); await tid("after-start");
      const rows = [];
      for (let k = 0; k < 3; k++) {
        if (k === 0) await shot("after-think-1");
        await tid(k % 2 ? "after-changed" : "after-same"); if (k === 0) await shot("after-ask-1");
        await tid("after-ask", 1300); if (k === 0) await shot("after-ran-1");
        await firstRight(["after-right", "after-wrong"]); await page.waitForTimeout(200);
      }
      await shot("after-done");
      for (let k = 0; k < 3; k++) rows.push(((await page.getByTestId(`after-${k}`).textContent()) ?? "").replace(/\s+/g, " "));
      report.push({ size: tag, after: rows, lesson5: await ledgerOf(ID) });
    },
    fixed: async () => {
      // the claim alone first, then one drawing per screen (the record builds up in the rail), then the claim judged
      await shot("fixed-1"); await tid("fixed-start"); await shot("fixed-drawing-1");
      for (let k = 0; k < 4; k++) { await firstRight(["fixed-got-better", "fixed-got-worse", "fixed-stayed-wrong", "fixed-stayed-right"]); if (k === 0) await shot("fixed-sorted-1"); }
      await shot("fixed-question"); await tid("fixed-fixed"); await shot("fixed-look-again"); await tid("fixed-wrong"); await shot("fixed-done");
      const rows = [];
      for (let k = 0; k < 4; k++) rows.push(((await page.getByTestId(`fixed-${k}`).textContent()) ?? "").replace(/\s+/g, " "));
      report.push({ size: tag, fixed: rows });
    },
  };
  const which = async () => {
    const loc = page.locator("[data-activity-frame]:visible").first();
    const task = (await loc.count()) ? ((await loc.getAttribute("data-activity-task")) ?? "") : "";
    return /^Which example do we add/.test(task) ? "which" : /^Before: test them/.test(task) ? "before" : /^Teach it the missing kind/.test(task) ? "teach" : /^After: test them again/.test(task) ? "after" : /^Is it fixed/.test(task) ? "fixed" : null;
  };

  const done = new Set();
  await page.goto(origin + `/projects/${ID}`);
  { const hold = page.locator("[data-onboarding-hold]"); await hold.waitFor({ state: "attached", timeout: 4000 }).catch(() => {}); await hold.waitFor({ state: "detached", timeout: 30000 }).catch(() => {}); }
  await page.waitForTimeout(1500);
  await page.locator("button:visible").filter({ hasText: /start!|Begin|Next|Let.s/ }).first().waitFor({ timeout: 30000 }).catch(() => {});
  await shot("open");
  for (let guard = 0; guard < 200; guard++) {
    const buttons = await visibleButtons();
    const p = await which();
    if (p && !done.has(p)) { done.add(p); await puzzles[p](); continue; }
    const finish = buttons.find((b) => /^Finish/.test(b));
    if (finish) { await shot("final"); await press(/^Finish/); await shot("finished"); break; }
    const overlay = (await page.locator("div.fixed.inset-0.z-\\[150\\]:visible").count()) > 0;
    const start = page.getByTestId("quiz-start"); if (!overlay && await start.isVisible().catch(() => false)) { await shot("quiz-start"); await start.click(); await page.waitForTimeout(200); continue; }
    const pill = page.getByTestId("stack-reveal"); if (!overlay && await pill.isVisible().catch(() => false)) { await pill.click(); await page.waitForTimeout(200); await shot("reveal"); continue; }
    let moved = false;
    for (const re of [/Begin the story$/, /Let's start!$/, /✨$/, /Let's try!/, /^Next question/, /^Next part of this step/, /^Next step\s*→$/, /^Next →$/, /^Let’s begin →$/, /^Continue/, /^Begin/, /^Start/]) {
      if (await press(re)) { moved = true; await shot(re.source.replace(/[^a-z]/gi, "").slice(0, 18) || "step"); break; }
    }
    if (!moved) {
      const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const beat = lesson.tasks.flatMap((t) => t.theory?.beats ?? []).find((b) => b.type === "question" && buttons.some((x) => x.endsWith(b.options.find((o) => o.correct).label)) && buttons.some((x) => x.endsWith(b.options.find((o) => !o.correct).label)));
      if (beat) { if (process.env.QUIZ_SHOTS) await shot("quiz-q"); await press(new RegExp(`${esc(beat.options.find((o) => !o.correct).label)}$`)); await shot("quiz-wrong-feedback"); await press(new RegExp(`${esc(beat.options.find((o) => o.correct).label)}$`)); await shot("quiz-right"); continue; }
      report.push({ size: tag, stuck: true, buttons, task: await which() });
      await shot("stuck");
      break;
    }
  }
  report.push({ size: tag, errors, overflow, blocked: [...new Set(blocked)].slice(0, 12), shots: n, puzzles: [...done] });
  const counts = {}; for (const a of apiLog) counts[a] = (counts[a] ?? 0) + 1;
  report.push({ size: `${width}x${height}`, api: counts });
  await ctx.close();
}

for (const [w, h] of sizes) for (const m of modes) await walk(w, h, m);
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
