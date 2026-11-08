/**
 * Offline walk of the paid Doodle L1 (doodle-l1-name-check): every slide state,
 * every held reveal, both native quizzes and all five Studio puzzles (namer, inspect, compare, debug, sign), with a
 * screenshot per screen, at desktop and landscape tablet with the rail open.
 *
 * OFFLINE BY CONSTRUCTION. Start ONLY the client (`cd client && npx vite --port
 * 5241 --strictPort`), never `pnpm dev` or the api: client/.env and api/.env
 * target production. Every request that is not same-origin is aborted, and so is
 * same-origin /api/ (Vite would proxy it to :3001). Proves rendering and the
 * child's path, NOT server save or the teacher's record.
 *
 *   node scripts/doodle-l1-name-check-walk.mjs http://localhost:5241 <outDir>
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const origin = process.argv[2] ?? "http://localhost:5241";
const out = process.argv[3] ?? "screens/doodle-l1-name-check";
const lesson = JSON.parse(readFileSync(new URL("../client/src/data/projects/doodle-l1-name-check.json", import.meta.url), "utf8"));
mkdirSync(out, { recursive: true });
const report = [];

async function walk(width, height) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height } });
  const blocked = [];
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin === origin && !u.pathname.startsWith("/api/")) return r.continue(); blocked.push(u.origin + u.pathname); return r.abort(); });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  let n = 0;
  // SETTLE=1: wait for XP toasts and confetti to clear, so the screenshot shows the designed screen
  const shot = async (name) => { if (process.env.SETTLE) await page.waitForTimeout(2600); const f = `${width}x${height}-${String(++n).padStart(3, "0")}-${name}.png`; await page.screenshot({ path: join(out, f) }); await probeRoles(f); return f; };
  // screen roles (2026-11-09): Learn never offers a run; every Studio board shows the machine bar
  const roles = [];
  const probeRoles = async (f) => {
    const r = await page.evaluate(() => {
      const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
      const inStudio = (el) => !!el.closest(".l1p, .l1p-action-row");
      const runOutside = [...document.querySelectorAll("button")].filter((b) => vis(b) && /▶|Run the picture AI|Run it again/.test(b.textContent) && !inStudio(b)).map((b) => b.textContent.trim());
      const studio = [...document.querySelectorAll(".l1p")].filter(vis);
      const noBar = studio.filter((x) => !vis(x.querySelector("[data-testid=l1p-machine]"))).length;
      return { runOutside, noBar };
    });
    if (r.runOutside.length || r.noBar) roles.push({ shot: f, ...r });
  };
  const visibleButtons = async () => page.locator("button:visible").evaluateAll((bs) => bs.map((b) => b.textContent.trim().replace(/\s+/g, " ")).filter(Boolean));
  const press = async (re) => { const b = page.locator("button:visible").filter({ hasText: re }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(150); return true; } return false; };
  const byId = async (id) => { await page.getByTestId(id).click(); await page.waitForTimeout(90); };
  const tapPic = async (fx, fy) => { const box = await page.locator(".l1p-pic.is-tappable svg").boundingBox(); await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy); await page.waitForTimeout(90); };
  const draw = async (pts) => { const pad = await page.getByTestId("l1-pair-pad").locator("canvas").boundingBox(); await page.mouse.move(pad.x + pts[0][0] * pad.width, pad.y + pts[0][1] * pad.height); await page.mouse.down(); for (const [x, y] of pts.slice(1)) await page.mouse.move(pad.x + x * pad.width, pad.y + y * pad.height, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(90); };
  const ring = (cx, cy, r) => Array.from({ length: 25 }, (_, i) => [cx + r * Math.cos((i / 24) * 2 * Math.PI), cy + r * Math.sin((i / 24) * 2 * Math.PI)]);
  // tap the tappable drawing ON its line: at vertex i, or between vertices i and i+1 (the
  // drawing's own polyline, in 0..100 units), plus a small finger offset (dx, dy in 0..1)
  const tapLine = async (i, between = false, dx = 0.02, dy = 0.02) => {
    const svg = page.locator(".l1p-pic.is-tappable svg");
    const pts = (await svg.locator("polyline").first().getAttribute("points")).trim().split(/\s+/).map((p) => p.split(",").map(Number));
    const a = pts[i % pts.length], b = pts[(i + 1) % pts.length];
    const [x, y] = between ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a;
    await tapPic(x / 100 + dx, y / 100 + dy);
  };
  const feedback = async () => (await page.locator(".l1p-feedback:visible").last().textContent())?.trim() ?? "";
  const lines = []; // every feedback line the walk met, for the report
  const note = async (where) => lines.push(`${where}: ${await feedback()}`);

  const puzzles = {
    namer: async () => {
      // 1 circle: a contradiction (Triangle + a round edge), changed; then a corner mark on a circle is refused once
      // one question per screen: name → Use this name → clue → Next (→ keep/change if they disagree)
      await shot("A-name-1"); await byId("name-triangle"); await byId("namer-submit"); await byId("clue-edge"); await tapLine(3); await note("A1-edge-on-circle"); await byId("namer-next"); await shot("A-contradiction-question");
      await byId("namer-change"); await byId("name-circle"); await byId("namer-submit"); await byId("clue-corner"); await tapLine(5); await note("A1-corner-on-circle"); await shot("A-corner-on-circle-look-again");
      await byId("clue-edge"); await tapLine(5); await note("A1-edge-ok"); await shot("A-clue-marked"); await byId("namer-next");
      await shot("A-run-1"); await byId("namer-run"); await note("A1-run"); await shot("A-result-1-same"); await byId("namer-save");
      // 2 triangle: the empty middle is not a mark; a corner mid-side is a straight side; then the corner itself
      await byId("name-triangle"); await byId("namer-submit"); await byId("clue-corner"); await tapPic(0.5, 0.55); await note("A2-middle"); await shot("A-tap-middle");
      await tapLine(0, true, 0, 0); await note("A2-corner-mid-side"); await shot("A-corner-on-straight-side");
      await tapLine(0); await note("A2-corner-ok"); await byId("namer-next");
      await byId("namer-run"); await note("A2-run"); await shot("A-result-2-same"); await byId("namer-save");
      // 3 her drawing: Not sure. A round-edge mark on her flat top gets a look-again; the honest
      // clue is the Flat side chip (her drawing only). Step 10 shows this answer back
      await shot("A-her-drawing"); await byId("name-unsure"); await byId("namer-submit"); await shot("A-her-drawing-unsure");
      await byId("clue-edge"); await tapLine(12); await note("A3-round-edge-on-flat-top"); await shot("A-her-round-edge-look-again");
      await byId("clue-flat"); await tapLine(12); await note("A3-flat-side"); await shot("A-her-flat-side"); await byId("namer-next");
      // her drawing: the child says Same or Different. Not sure vs Circle is different; "same" once gets a look-again
      await shot("A-run-her"); await byId("namer-run"); await shot("A-result-her"); await byId("namer-said-same"); await note("A3-said-same"); await shot("A-her-said-same-look-again");
      await byId("namer-said-different"); await note("A3-said-different"); await shot("A-her-said-different"); await byId("namer-save");
    },
    inspect: async () => { await shot("B-choose"); await byId("choose-1"); await byId("inspect-choose"); await shot("B-predict"); await byId("predict-circle"); await byId("predict-submit"); await byId("run"); await shot("B-actual-card"); await byId("fit-doesnt-fit"); await note("B-wrong-check"); await shot("B-look-again"); await byId("inspect-change"); await byId("fit-fits"); await note("B-fits"); await shot("B-check-ok"); await byId("inspect-save"); },
    // C: one change, new name. Guess "same" (a fair guess that turns out wrong), run the rounded
    // triangle first (a real Circle), then the pointy one; misread the names once; pick "sides" once
    compare: async () => {
      await shot("C-predict"); await byId("predict-same"); await byId("compare-predict");
      await shot("C-choose"); await byId("choose-2"); await byId("find-run"); await note("C-rounded-run"); await shot("C-rounded-result");
      await byId("choose-1"); await byId("find-run"); await shot("C-both-results");
      await byId("compare-same"); await note("C-misread-same"); await shot("C-misread"); await byId("compare-different"); await note("C-different"); await byId("compare-next");
      await shot("C-what-changed"); await byId("changed-sides"); await note("C-sides-wrong"); await shot("C-sides-look-again"); await byId("changed-corners"); await note("C-corners"); await shot("C-corners-found"); await byId("compare-save");
    },
    debug: async () => { await shot("Debug-sheet"); await byId("clue-edge"); await tapLine(10); await note("Debug-edge"); await byId("debug-next"); await byId("tick-doesnt-fit"); await note("Debug-keeps-checkers-error"); await shot("Debug-look-again"); await byId("tick-fits"); await byId("debug-tick-next"); await byId("rerun"); },
    // D: her sign. Triangle first (a look-again), then Circle on a flat side (a look-again), then a round corner
    sign: async () => {
      await shot("D-sign-board"); await byId("sign-triangle"); await tapLine(6); await note("D-triangle"); await shot("D-triangle-look-again");
      await byId("sign-circle"); await tapLine(12); await note("D-circle-on-flat-side"); await shot("D-flat-side");
      await tapLine(6); await note("D-circle-round-corner"); await shot("D-round-corner"); await byId("sign-save"); await note("D-sign-up");
    },
    pair: async () => {
      await byId("intent-circle"); await draw(ring(0.5, 0.5, 0.07)); await byId("pair-draw1-done"); await note("D-tiny-first"); await shot("D-tiny-refused");
      await page.getByRole("button", { name: /Undo/ }).first().click(); await page.waitForTimeout(90);
      await draw(ring(0.32, 0.35, 0.2)); await shot("D-first-drawing"); await byId("pair-draw1-done");
      await byId("clue-edge"); await tapLine(6); await note("D-edge-on-own-drawing"); await byId("pair-clue-next");
      await draw(ring(0.62, 0.62, 0.05)); await byId("pair-draw2-done"); await note("D-small-second"); await shot("D-too-small-refused");
      await page.getByRole("button", { name: /Undo/ }).first().click(); await page.waitForTimeout(90);
      await draw(ring(0.64, 0.62, 0.17)); await byId("pair-draw2-done"); await byId("predict-same"); await byId("pair-run"); await shot("D-two-results");
      await byId("fit-1-fits"); await byId("fit-2-fits"); await note("D-both-checked"); await shot("D-checked"); await byId("pair-save");
    },
  };

  await page.goto(origin + "/projects/doodle-l1-name-check?bypass=on");
  await page.waitForTimeout(1500);
  await page.locator("button:visible").filter({ hasText: /start!|Begin|Next|Let.s/ }).first().waitFor({ timeout: 30000 }).catch(() => {});
  await shot("open");
  for (let guard = 0; guard < 140; guard++) {
    const buttons = await visibleButtons();
    const puzzleEl = page.locator("[data-testid^=l1-puzzle-]");
    if (await puzzleEl.count()) {
      const id = (await puzzleEl.getAttribute("data-testid")).replace("l1-puzzle-", "");
      if (!report.find((r) => r.size === `${width}x${height}` && r.puzzle === id)) {
        await puzzles[id]();
        await shot(`${id}-done`);
        report.push({ size: `${width}x${height}`, puzzle: id, done: true });
      }
    }
    // a native question: answer wrong once (feedback), then right
    const q = page.locator("[data-testid=quiz-options], .quiz-options, [role=radiogroup]");
    const finish = buttons.find((b) => /^Finish/.test(b));
    if (finish) { await shot("final"); await press(/^Finish/); await shot("finished"); break; }
    let moved = false;
    const pill = page.getByTestId("stack-reveal"); if (await pill.isVisible().catch(() => false)) { await pill.click(); await page.waitForTimeout(150); await shot("reveal"); continue; }
    for (const re of [/Let's start!$/, /✨$/, /Let's try!/, /^Next question/, /^Next part of this step/, /^Next step\s*→$/, /^Next →$/, /^Continue/, /^Begin/, /^Start/]) {
      if (await press(re)) { moved = true; await shot(re.source.replace(/[^a-z]/gi, "").slice(0, 18) || "step"); break; }
    }
    if (!moved) {
      // maybe a question waiting for an answer: click the correct option from the JSON
      const task = lesson.tasks.find((t) => t.theory?.beats?.some((b) => b.type === "question" && buttons.some((x) => x.endsWith(b.options.find((o) => o.correct).label))));
      const beat = task?.theory.beats.find((b) => b.type === "question" && buttons.some((x) => x.endsWith(b.options.find((o) => o.correct).label)));
      // submit:"confirm": a tap only selects, the Check button submits (first checked answer is scored)
      const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const check = async () => { const c = page.locator("[data-quiz-check]:visible"); if (await c.count()) { await c.click(); await page.waitForTimeout(150); } };
      if (beat) { await press(new RegExp(`${esc(beat.options.find((o) => !o.correct).label)}$`)); await shot("quiz-selected"); await check(); await shot("quiz-wrong-feedback"); await press(new RegExp(`${esc(beat.options.find((o) => o.correct).label)}$`)); await check(); await shot("quiz-right"); continue; }
      report.push({ size: `${width}x${height}`, stuck: true, buttons });
      await shot("stuck");
      break;
    }
  }
  // reload: progress and puzzle evidence come back from localStorage
  await page.reload(); await page.waitForTimeout(1200); await shot("after-reload");
  report.push({ size: `${width}x${height}`, errors, blocked: [...new Set(blocked)].slice(0, 12), shots: n, feedback: lines, roles });
  await browser.close();
}

await walk(1440, 900);
await walk(1194, 834);
await walk(1280, 800); // narrow desktop
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
