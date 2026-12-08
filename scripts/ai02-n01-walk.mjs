/**
 * Offline walk of AI02 N01 "Meet the guessing machine" (ai02-n01-guessing-machine): every step and beat in order,
 * each held reveal, every part of the "Add one example" board, both quizzes (one wrong answer each, to show its
 * feedback), the step 9 board (one drawing) and the step 10 debug board (the wrong one found and named), with a
 * screenshot per screen named <seq>-s<step>-<what>.png.
 *
 * OFFLINE BY CONSTRUCTION. Start ONLY the client with dummy Supabase env, never `pnpm dev` or the api:
 *   cd client && VITE_SUPABASE_URL=http://localhost:9 VITE_SUPABASE_ANON_KEY=dummy npx vite --port 5243
 * Every request that is not same-origin is aborted, and so is same-origin /api/. Nothing is saved anywhere.
 *
 *   node scripts/ai02-n01-walk.mjs http://localhost:5243 <outDir> [width height] [--key]
 * --key: only the key screens (for the 1024x768 pass).
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const origin = process.argv[2] ?? "http://localhost:5243";
const out = process.argv[3] ?? "screens/ai02-n01";
const width = Number(process.argv[4] ?? 1366), height = Number(process.argv[5] ?? 768);
const keyOnly = process.argv.includes("--key");
const lesson = JSON.parse(readFileSync(new URL("../client/src/data/projects/ai02-n01-guessing-machine.json", import.meta.url), "utf8"));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }));
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
const blocked = [];
await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin === origin && !u.pathname.startsWith("/api/")) return r.continue(); blocked.push(u.origin + u.pathname); return r.abort(); });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(10000);

let seq = 0, step = 1, beat = 1, qn = 0;
const shots = [];
const settle = async () => {
  // wait for images to decode and transitions to end
  await page.waitForTimeout(450);
  await page.evaluate(async () => { await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))); }).catch(() => {});
  await page.waitForTimeout(250);
};
const KEY = /s01-b1|s01-b2|s02-b2|s02-b5|s02-puzzle|s04-b3-reveal|s05-board-part3|s05-board-part4-neither|s05-board-part6-right|s05-b3|s06-q1-wrong|s08-b4-reveal|s08-b5|s09-board-answer|s10-board-named|s11-q2|s12-b2/;
/** the step the lesson is on: the title bar's "N of 13" */
const readStep = async () => {
  const n = await page.evaluate((total) => { const re = new RegExp(`^(\\d+) of ${total}$`); for (const el of document.querySelectorAll("span,div")) { const t = (el.textContent ?? "").trim(); if (el.children.length === 0 && re.test(t) && el.offsetParent) return Number(t.match(re)[1]); } return null; }, lesson.tasks.length).catch(() => null);
  if (n && n !== step) { step = n; beat = 1; qn = 0; }
};
const shot = async (what) => {
  await settle();
  await readStep();
  const name = `${String(++seq).padStart(3, "0")}-s${String(step).padStart(2, "0")}-${what}`;
  if (keyOnly && !KEY.test(name)) return;
  const f = `${name}${keyOnly ? `-${width}` : ""}.png`;
  await page.screenshot({ path: join(out, f) });
  shots.push(f);
};
const tid = async (id, wait = 250) => { await page.getByTestId(id).first().click(); await page.waitForTimeout(wait); };
const visibleButtons = async () => page.locator("button:visible").evaluateAll((bs) => bs.map((b) => b.textContent.trim().replace(/\s+/g, " ")).filter(Boolean));
const press = async (re) => { const b = page.locator("button:visible").filter({ hasText: re }).last(); if (await b.count()) { await b.click(); await page.waitForTimeout(250); return true; } return false; };
const task = async () => { const loc = page.locator("[data-activity-frame]:visible").first(); return (await loc.count()) ? ((await loc.getAttribute("data-activity-task")) ?? "") : ""; };

/** draw a big upright triangle on the board's pad */
async function drawTriangle() {
  const pad = page.getByTestId("m8l3-pad").first();
  const b = await pad.boundingBox();
  const p = (x, y) => [b.x + b.width * x, b.y + b.height * y];
  const pts = [p(0.5, 0.16), p(0.84, 0.8), p(0.16, 0.8), p(0.5, 0.16)];
  await page.mouse.move(...pts[0]); await page.mouse.down();
  for (let k = 1; k < pts.length; k++) await page.mouse.move(...pts[k], { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(200);
}

const boards = {
  "What will the rule machine say?": async () => {
    await shot("puzzle"); await tid("rule-go"); await shot("puzzle-wrong-go"); await tid("rule-picks"); await shot("puzzle-wrong-picks"); await tid("rule-stop"); await shot("puzzle-right");
  },
  // the longer path: example 1 (standing up) does not help, Neither, then example 2 too, and it changes
  "Add one example": async () => {
    await shot("board-part1-pick"); await tid("add-option-1", 300); await shot("board-part1-picked"); await page.waitForTimeout(1500);
    await shot("board-part2-guess"); await tid("add-guess-2", 300); await shot("board-part2-guessed"); await page.waitForTimeout(1400);
    await shot("board-part3-ask"); await tid("add-ask", 300); await page.waitForTimeout(1800);
    await shot("board-part4-which"); await tid("add-changed-2"); await shot("board-part4-wrong"); await tid("add-changed-3"); await shot("board-part4-neither");
    await tid("add-more", 300); await shot("board-part5-added"); await tid("add-ask", 300); await page.waitForTimeout(1800);
    await shot("board-part6-which"); await tid("add-changed-2"); await shot("board-part6-right");
  },
  "Ask the picture AI": async () => {
    await page.waitForTimeout(600); await shot("ask-1");
    const refs = await page.locator('[data-activity-options] [data-testid^="ask-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
    for (let k = 0; k < refs.length; k++) {
      await tid(refs[k]); if (k === 0) await shot("ask-guess");
      await tid(k === 1 ? "guess-triangle" : "guess-circle"); await page.waitForTimeout(1400); if (k === 0) await shot("ask-answer");
      await tid("fit-fits"); if (k === 0) await shot("ask-checked"); await page.waitForTimeout(1500);
    }
    await shot("ask-done");
  },
  "Draw, guess, check": async () => {
    await shot("board-draw"); await drawTriangle(); await shot("board-drawn"); await tid("mine-done-drawing");
    await shot("board-guess"); await tid("mine-think-triangle"); await shot("board-guessed"); await tid("mine-ask"); await page.waitForTimeout(1400);
    await shot("board-answer");
    const said = (await page.getByTestId("l3-says").first().textContent().catch(() => "")) ?? "";
    await tid(/triangle/i.test(said) ? "mine-fit-fits" : "mine-fit-not"); await shot("board-checked");
    if (!/triangle/i.test(said)) { await tid("mine-really-triangle"); await shot("board-really"); }
    await page.waitForTimeout(2800); await shot("board-round1-done");
  },
  "Find the wrong answer": async () => {
    await shot("board-1"); await tid("fit-fits"); await page.waitForTimeout(1400);
    await shot("board-2"); await tid("fit-fits"); await page.waitForTimeout(1400);
    await shot("board-3"); await tid("fit-fits"); await shot("board-3-look-again"); await tid("fit-not"); await shot("board-3-found");
    await tid("name-circle"); await shot("board-name-wrong"); await tid("name-triangle"); await shot("board-named"); await page.waitForTimeout(1500); await shot("board-done");
  },
};
const done = new Set();

await page.goto(origin + "/projects/ai02-n01-guessing-machine?bypass=on");
await page.locator("button:visible").filter({ hasText: /Let's start!/ }).first().waitFor({ timeout: 60000 });
await shot("intro-card");
await press(/Let's start!/); await page.waitForTimeout(900);

let wrongDone = new Set();
const quizStep = new Set(["quick-quiz", "final-quiz"]);
for (let guard = 0; guard < 200; guard++) {
  const t = await task();
  if (t && boards[t] && !done.has(t)) { done.add(t); await boards[t](); continue; }
  const start = page.getByTestId("quiz-start");
  if (await start.isVisible().catch(() => false)) { await shot("quiz-start"); await start.click(); await page.waitForTimeout(300); qn = 0; continue; }
  const pill = page.getByTestId("stack-reveal");
  if (await pill.isVisible().catch(() => false)) { await shot(`b${beat}`); await pill.click(); await page.waitForTimeout(300); await shot(`b${beat}-reveal`); beat = -beat; continue; }
  const buttons = await visibleButtons();
  // a quiz question: one wrong answer on the first question of each quiz, then the right one
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const enabledQuiz = await page.locator("button:visible[data-quiz-option]:not([disabled])").count();
  const qb = enabledQuiz ? lesson.tasks.flatMap((x) => x.theory?.beats ?? []).find((b) => b.type === "question" && b.options.every((o) => buttons.some((x) => x.endsWith(o.label)))) : null;
  if (qb) {
    qn++;
    await shot(`q${qn}`);
    if (!wrongDone.has(step)) { wrongDone.add(step); await press(new RegExp(`${esc(qb.options.find((o) => !o.correct).label)}$`)); await shot(`q${qn}-wrong`); }
    await press(new RegExp(`${esc(qb.options.find((o) => o.correct).label)}$`)); await shot(`q${qn}-right`);
    beat = -1;
    continue;
  }
  await readStep();
  if (beat > 0 && !(t && boards[t])) await shot(`b${beat}`);
  const finish = buttons.find((b) => /^Finish/.test(b));
  if (finish) { await press(/^Finish/); await page.waitForTimeout(1200); await shot("finished"); break; }
  let moved = false;
  for (const re of [/Let.s try!/, /^Next question/, /^Next part of this step/, /^Next step\s*→$/, /^Next →$/, /^Continue/]) {
    if (await press(re)) {
      moved = true;
      beat = Math.abs(beat) + 1;
      await page.waitForTimeout(500);
      break;
    }
  }
  if (!moved) { await shot("stuck"); console.log("STUCK", buttons); break; }
}
writeFileSync(join(out, keyOnly ? `report-${width}.json` : "report.json"), JSON.stringify({ size: `${width}x${height}`, errors, blocked: [...new Set(blocked)], shots }, null, 2));
console.log(JSON.stringify({ errors, blocked: [...new Set(blocked)].slice(0, 10), shots: shots.length, boards: [...done] }, null, 2));
await browser.close();
