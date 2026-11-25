/**
 * Offline walk of Teach the Machine Lesson 2, "What Do Examples Teach It?" (doodle-l2-make-examples):
 * onboarding, every slide state, every held reveal, the five ActivityFrame turns (drawing real
 * shapes on the pad with the mouse, dragging names, checking, pressing Teach) and both checkpoints,
 * with a screenshot per screen. Adapted from doodle-l1-meet-ai-walk.mjs.
 *
 * OFFLINE BY CONSTRUCTION. Start ONLY the client with dummy Supabase env, never `pnpm dev` or the
 * api. Every request that is not same-origin is aborted, and so is same-origin /api/. Proves
 * rendering, the child's path and the LOCAL ledger (it reads the store after Teach), NOT server save.
 *
 *   node scripts/doodle-l2-make-examples-walk.mjs http://localhost:5243 <outDir> [width height]
 */
import { chromium, webkit } from "playwright";
// ENGINE=webkit walks the lesson in Safari's engine (stage test plan R7)
const engine = process.env.ENGINE === "webkit" ? webkit : chromium;
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lookOnlyAudit } from "./lib/look-only-audit.mjs";

const origin = process.argv[2] ?? "http://localhost:5243";
const out = process.argv[3] ?? "screens/doodle-l2-make-examples";
const sizes = process.argv[4] ? [[Number(process.argv[4]), Number(process.argv[5])]] : [[1440, 900], [1194, 834], [1280, 800]];
const ID = "doodle-l2-make-examples";
const lesson = JSON.parse(readFileSync(new URL(`../client/src/data/projects/${ID}.json`, import.meta.url), "utf8"));
mkdirSync(out, { recursive: true });
const report = [];

async function walk(width, height) {
  const ctx = await engine.launchPersistentContext(process.env.STG_PROFILE, { viewport: { width, height }, headless: process.env.STG_HEADED !== "1" });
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
    const o = await page.evaluate(() => { const st = document.querySelector("[data-activity-stage]"); if (!st || !st.offsetParent) return null; const b = document.querySelector("[data-activity-options]"); const ins = document.querySelector("[data-activity-instruction]"); const dsp = document.querySelector("[data-activity-display]"); const sb = st.getBoundingClientRect().bottom; const poke = [...st.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().bottom > sb + 2).map((e) => e.tagName + "." + String(e.className).slice(0, 40) + "@" + Math.round(e.getBoundingClientRect().bottom - sb)).slice(-3).join(" | "); return { poke, x: st.scrollWidth - st.clientWidth, y: st.scrollHeight - st.clientHeight, st: st.clientHeight, bar: b ? b.offsetHeight : 0, ins: ins ? ins.offsetHeight : 0, dsp: dsp ? dsp.offsetHeight : 0 }; }).catch(() => null);
    if (o && (o.x > 2 || o.y > 2)) overflow.push(`${name} x${o.x} y${o.y} st${o.st} bar${o.bar} ins${o.ins} dsp${o.dsp} poke[${o.poke}]`);
    return f; };
  const visibleButtons = async () => page.locator("button:visible").evaluateAll((bs) => bs.map((b) => b.textContent.trim().replace(/\s+/g, " ")).filter(Boolean));
  const scope = async () => { const o = page.locator("div.fixed.inset-0.z-\\[150\\]:visible"); return (await o.count()) ? o.last() : page; };
  const press = async (re) => { const b = (await scope()).locator("button:visible").filter({ hasText: re }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(200); return true; } return false; };
  const done = new Set();
  const tid = async (id, wait = 180) => { await page.getByTestId(id).click(); await page.waitForTimeout(wait); };
  const strip = async () => (await page.locator("[data-activity-stage]").first().getAttribute("data-activity-hint").catch(() => null));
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
  // a real pen drawing on the pad, in the pad's own pixels
  const draw = async (shape) => {
    const b = await page.locator('[data-testid="m8l2-pad"] canvas').boundingBox();
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.32;
    const pts = shape === "circle"
      ? Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI)])
      : [[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8], [cx, cy - r]];
    await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
    for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y, { steps: shape === "circle" ? 2 : 10 });
    await page.mouse.up(); await page.waitForTimeout(150);
  };
  const makeOne = async (shape, k) => {
    await draw(shape); if (k === 1) await shot("make-drawn");
    await tid("done-drawing"); if (k === 1) await shot("make-name");
    await dragTo(shape, "mine", k === 1 ? "make-dragging" : undefined); if (k === 1) await shot("make-check");
    await tid("fit-fits"); await shot(`make-saved-${k}`);
  };
  const puzzles = {
    say: async () => {
      await shot("say-1"); await dragTo("fish", "could", "say-dragging"); await shot("say-look-again");
      await dragTo("fish", "never"); await shot("say-right"); await dragTo("circle", "could"); await dragTo("house", "never"); await shot("say-done");
    },
    // the wrong name, shown for real: ask → add a triangle named Circle → guess, ask again → fix (one wrong try) → asks itself
    wrongname: async () => {
      // one thing a step: the new triangle + Ask (TV in the rail), then the two cards and the one sticker to tap
      const says = () => page.getByTestId("tv-says").first().textContent().catch(() => null);
      await shot("wrongname-1"); await tid("tv-ask"); await shot("wrongname-looking"); await page.waitForTimeout(1300); await shot("wrongname-says-triangle");
      const first = await says();
      await page.waitForTimeout(2200); await shot("wrongname-cards"); await tid("sticker-tag"); await shot("wrongname-circle-sticker");
      await tid("tv-ask"); await page.waitForTimeout(1400); await shot("wrongname-says-circle");
      const said = await says();
      await page.waitForTimeout(2600); await tid("sticker-tag"); await shot("wrongname-fixed-sticker");
      await tid("tv-ask"); await page.waitForTimeout(1400); await shot("wrongname-fixed");
      const fixed = await says();
      if (first !== "Triangle" || said !== "Circle" || fixed !== "Triangle") throw new Error(`wrong-name board said ${first} / ${said} / ${fixed}`);
      report.push({ size: `${width}x${height}`, wrongNameDemo: { withWrongExample: said, afterFix: fixed } });
    },
    agree: async () => {
      // a sort: each card into "the name fits" or "fix the name" (two wrong drops), then fix the wrong one
      await shot("agree-1"); await dragTo("agree-1", "fits", "agree-dragging");
      await dragTo("agree-2", "fix"); await shot("agree-look-again"); await dragTo("agree-2", "fits");
      await dragTo("agree-3", "fits"); await shot("agree-3-look-again"); await dragTo("agree-3", "fix");
      await dragTo("agree-4", "fits"); await shot("agree-sorted");
      await dragTo("triangle", "drawing"); await shot("agree-fix-wrong"); await dragTo("circle", "drawing"); await shot("agree-done");
    },
    make: async () => {
      await shot("make-1");
      await makeOne("circle", 1);
      // a wrong name: Triangle on a circle, said to fit → the board asks to look again, never saves it
      await draw("circle"); await tid("done-drawing"); await dragTo("triangle", "mine"); await tid("fit-fits");
      const caught = await strip(); await shot("make-wrong-caught");
      await tid("fit-not"); await shot("make-fix-name"); await dragTo("circle", "mine"); await tid("fit-fits"); await shot("make-saved-2");
      await makeOne("triangle", 3); await makeOne("triangle", 4);
      report.push({ size: `${width}x${height}`, wrongNameCaught: caught === "again" });
    },
    ready: async () => {
      await shot("ready-1"); await tid("fit-not"); await shot("ready-look-again"); await tid("fit-fits"); await page.waitForTimeout(1300);
      // three cards: the wrong name is the LAST one
      await shot("ready-2"); await tid("fit-fits"); await page.waitForTimeout(1300);
      await shot("ready-3"); await tid("fit-fits"); await shot("ready-3-look-again"); await tid("fit-not"); await shot("ready-found");
      await dragTo("circle", "drawing"); await shot("ready-fix-wrong"); await dragTo("triangle", "drawing"); await shot("ready-fixed"); await page.waitForTimeout(1300);
      await shot("ready-done");
    },
    teach: async () => {
      // ask (not taught: "I don't know yet"), Teach, ask again (it answers from the four); the TV is in the rail
      const says = () => page.getByTestId("tv-says").first().textContent().catch(() => null);
      await shot("teach-1"); await tid("tv-ask"); await page.waitForTimeout(1300); await shot("teach-before");
      const before = await says();
      await page.waitForTimeout(2300); await shot("teach-ready");
      await tid("m8l2-teach", 400); await shot("teach-flying"); await page.waitForTimeout(900); await shot("teach-taught");
      await tid("tv-ask"); await page.waitForTimeout(1300); await shot("teach-done");
      const after = await says();
      if (before !== "I don't know yet" || !after || after === before) throw new Error(`Teach board said ${before} / ${after}`);
      report.push({ size: `${width}x${height}`, teach: { before, after } });
      // the REAL ledger in the store: four child examples, one dataset of those four, one child model
      const ledger = await page.evaluate((id) => { const raw = Object.entries(localStorage).find(([, v]) => v.includes('"datasetVersions"')); if (!raw) return null; const s = JSON.parse(raw[1]); const find = (o) => { if (!o || typeof o !== "object") return null; if (o.projects?.[id]?.doodle) return o.projects[id].doodle; for (const v of Object.values(o)) { const f = find(v); if (f) return f; } return null; }; return find(s); }, ID);
      report.push({ size: `${width}x${height}`, ledger: ledger ? { cards: ledger.cards.filter((c) => !c.retiredAt).length, datasets: ledger.datasetVersions.map((d) => d.cardIds.length), models: ledger.modelVersions.map((m) => `${m.source}/k${m.k}`) } : "not found in localStorage" });
    },
  };
  const which = async () => {
    const loc = page.locator("[data-activity-frame]:visible").first();
    const task = (await loc.count()) ? ((await loc.getAttribute("data-activity-task")) ?? "") : "";
    return /^Could the picture AI/.test(task) ? "say" : /^What does a wrong name do/.test(task) ? "wrongname" : /^Does the name fit\?/.test(task) ? "agree" : /^Make my examples/.test(task) ? "make"
      : /^Ready for Teach/.test(task) ? "ready" : /^Teach my picture AI/.test(task) ? "teach" : null;
  };

  await page.goto(origin + `/projects/${ID}`);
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
    // the onboarding overlay sits over the first slide: close it first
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
      const check = async () => { const c = page.locator("[data-quiz-check]:visible"); if (await c.count()) { await c.click(); await page.waitForTimeout(200); } };
      if (beat) { if (process.env.QUIZ_SHOTS) await shot("quiz-q"); await press(new RegExp(`${esc(beat.options.find((o) => !o.correct).label)}$`)); await check(); await shot("quiz-wrong-feedback"); await press(new RegExp(`${esc(beat.options.find((o) => o.correct).label)}$`)); await check(); await shot("quiz-right"); continue; }
      report.push({ size: `${width}x${height}`, stuck: true, buttons, task: await which() });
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
