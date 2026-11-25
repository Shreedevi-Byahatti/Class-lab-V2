/**
 * Offline walk of Teach the Machine Lesson 3, "How Does It Answer?" (doodle-l3-how-it-answers):
 * onboarding, every slide, every held reveal, every board, both checkpoints, a screenshot per screen.
 *
 * Two runs:
 *   mine      first plays Lesson 2's maker + Teach for real (four drawings, one look, Teach), so
 *             Lesson 3 tests the child's OWN picture AI from the Lesson 2 ledger
 *   practice  a fresh device with no Lesson 2: Lesson 3 uses the practice picture AI and says so
 *
 * OFFLINE BY CONSTRUCTION. Start ONLY the client with dummy Supabase env, never `pnpm dev` or the
 * api. Every request that is not same-origin is aborted, and so is same-origin /api/.
 *
 *   node scripts/doodle-l3-how-it-answers-walk.mjs http://localhost:5243 <outDir> [width height] [mine|practice]
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lookOnlyAudit } from "./lib/look-only-audit.mjs";

const origin = process.argv[2] ?? "http://localhost:5243";
const out = process.argv[3] ?? "screens/doodle-l3-how-it-answers";
const sizes = process.argv[4] ? [[Number(process.argv[4]), Number(process.argv[5])]] : [[1490, 700], [1194, 834]];
const modes = process.argv[6] ? [process.argv[6]] : ["mine", "practice"];
const ID = "doodle-l3-how-it-answers";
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
  // a real pen drawing on a pad, in the pad's own pixels
  const draw = async (pad, shape, wobble = 0) => {
    const b = await page.locator(`[data-testid="${pad}"] canvas`).boundingBox();
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * (0.3 + wobble);
    const star = Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
    const pts = shape === "star" ? star : shape === "circle"
      ? Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI) * (1 - wobble)])
      : [[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8], [cx, cy - r]];
    await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
    for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y, { steps: shape === "circle" ? 2 : shape === "star" ? 5 : 10 });
    await page.mouse.up(); await page.waitForTimeout(150);
  };
  const skipOverlay = async () => { for (let k = 0; k < 6; k++) { const sk = page.getByText(/^Skip/).first(); if (await sk.isVisible().catch(() => false)) { await sk.click(); await page.waitForTimeout(400); } else break; } };

  // ── mine: make a real Lesson 2 picture AI first (the maker and Teach boards, as a child would)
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
    for (let k = 0; k < 6 && !(await page.getByTestId("tv-ask").isVisible().catch(() => false)); k++) { await press(/^Next part of this step|^Next →$|Let's try!/); }
    await tid("tv-ask", 3700); await tid("m8l2-teach", 1500);
    report.push({ size: tag, lesson2: (await page.getByTestId("taught-examples").count()) ? "taught" : "NOT taught" });
  }

  const puzzles = {
    compare: async () => {
      // a tap board now (Ask the picture AI), no drag
      await shot("compare-1"); await page.getByTestId("compare-ask").click(); await page.waitForTimeout(900); await shot("compare-sweeping");
      await page.waitForTimeout(2200); await shot("compare-answer"); await page.waitForTimeout(2800);
      await page.getByTestId("compare-ask").click(); await page.waitForTimeout(3200); await shot("compare-answer-2"); await page.waitForTimeout(2800); await shot("compare-done");
    },
    itself: async () => {
      await shot("itself-1");
      const first = (await page.locator('[data-testid^="finds-"]').first().getAttribute("data-testid")).slice(6);
      await dragTo(first, "ai", "itself-dragging"); await page.waitForTimeout(3200); await shot("itself-same-one");
      await page.waitForTimeout(2600); await shot("itself-count");
      await tid("count-more"); await shot("itself-count-look-again"); await tid("count-same"); await shot("itself-done");
    },
    sort: async () => {
      await shot("sort-1");
      // one drawing a round now (A, B, C, D), the two boxes are the answers: a wrong box first, then the right ones
      const box = async (b) => { await page.getByTestId(`tpl-box-${b}`).click(); await page.waitForTimeout(700); };
      await box("new"); await shot("sort-a-look-again"); await box("taught");
      await box("new"); await box("new"); await box("taught"); await shot("sort-done");
    },
    habit: async () => {
      // think, ask, check, twice; round 2 (rounded corners): the child thinks Circle, it says Triangle (right)
      await shot("habit-1"); await tid("think-circle"); await shot("habit-thought"); await tid("habit-ask", 1500); await shot("habit-said");
      await tid("fit-not"); await shot("habit-look-again"); await tid("fit-fits"); await shot("habit-done");
      await tid("habit-next"); await shot("habit-2"); await tid("think-circle"); await shot("habit-2-thought"); await tid("habit-ask", 1500); await shot("habit-2-differ");
      await tid("fit-not"); await shot("habit-2-corners"); await tid("fit-fits"); await shot("habit-2-done");
    },
    friend: async () => {
      await shot("friend-1"); await tid("friend-start"); await shot("friend-test-1");
      await tid("friend-fair"); await shot("friend-look-again"); await tid("friend-not", 300);
      await tid("friend-fair", 300); await tid("friend-not", 300); await shot("friend-count");
      await tid("friend-count-3"); await shot("friend-count-look-again"); await tid("friend-count-1"); await shot("friend-done");
    },
    mine: async () => {
      await shot("mine-1");
      report.push({ size: tag, practiceNote: (await page.getByText(/This is a practice picture AI/).count()) > 0, practiceTag: (await page.getByLabel("a picture AI: Practice").count()) > 0 });
      // test 1: a circle (it fits); test 2: a STAR, which it must call Circle or Triangle: does not fit, something else
      for (const [k, shape] of [[1, "circle"], [2, "star"]]) {
        await draw("m8l3-pad", shape, 0.04); await tid("mine-done-drawing"); if (k === 1) await shot("mine-think");
        await tid(`mine-think-${shape === "star" ? "unsure" : shape}`); await tid("mine-ask", 1500); if (k === 1) await shot("mine-said");
        const said = (await page.getByTestId("l3-says").textContent())?.trim().toLowerCase();
        if (shape === "star") {
          await tid("mine-fit-not"); await shot("mine-star-checked"); await shot("mine-star-really");
          await tid(`mine-really-${said}`); await shot("mine-star-really-same-look-again");
          await tid("mine-really-other"); await shot("mine-star-something-else");
          report.push({ size: tag, starSaid: said, starHint: (await page.getByText(/It can only say Circle or Triangle/).count()) > 0 });
        } else { await tid(said === shape ? "mine-fit-fits" : "mine-fit-not"); await shot(`mine-checked-${k}`); }
        await page.waitForTimeout(2800);
      }
      await shot("mine-done");
      const trials = await page.evaluate((id) => { const raw = Object.entries(localStorage).find(([, v]) => v.includes('"datasetVersions"')); if (!raw) return null; const s = JSON.parse(raw[1]); const find = (o) => { if (!o || typeof o !== "object") return null; if (o.projects?.[id]?.doodle) return o.projects[id].doodle; for (const v of Object.values(o)) { const f = find(v); if (f) return f; } return null; }; const l = find(s); return l ? { cards: l.cards.length, trials: l.trials.map((t) => `${t.predicted}/${t.returned}/${t.judgment}`) } : "none"; }, ID);
      report.push({ size: tag, savedTests: trials });
    },
  };
  const which = async () => {
    const loc = page.locator("[data-activity-frame]:visible").first();
    const task = (await loc.count()) ? ((await loc.getAttribute("data-activity-task")) ?? "") : "";
    return /^Watch it compare/.test(task) ? "compare" : /^Test one of/.test(task) ? "itself" : /^Taught with/.test(task) ? "sort"
      : /^Our testing habit/.test(task) ? "habit" : /^Is it really perfect/.test(task) ? "friend" : /^Test (my|the practice) picture AI/.test(task) ? "mine" : null;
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
