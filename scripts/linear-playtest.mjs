#!/usr/bin/env node
/**
 * linear-playtest — play EVERY Line Lab board (linear-plans-g8) to its win,
 * headless, through the real LinearStage, and screenshot every phase.
 *
 * The one check the static gates cannot do: typecheck reads types and
 * validate-lessons reads schemas, but neither taps a month, drags a handle or
 * reads Ria's bubble. This does, and it asserts the content-review contracts:
 *   - the rate board hides the rate until the child NAMES it, and asks for a
 *     month-6 prediction after three taps
 *   - the fee answer is "The y-intercept", and the coach says so in those words
 *   - released triangles persist; the compare verdict names the slopes 1 and 3
 *   - the handles are m and b; every challenge locks on the right parameter
 *   - the matcher's round-2 coach line names Ana (never Ben's numbers)
 *   - the build board sends y = 4x + 2 and verifies it at 12 months
 *
 * Needs the client dev server and Playwright's Chromium:
 *   cd client && npx vite --port 5174
 *   PORT=5174 node scripts/linear-playtest.mjs        # all boards
 *   STEP=the-handles node scripts/linear-playtest.mjs  # one board
 *   SHOTS=/tmp/shots node scripts/linear-playtest.mjs  # screenshots dir
 * Playwright is resolved from the repo, then from the global npm root
 * (NODE_PATH); it is not a repo dependency.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch {
  try {
    const root = execSync("npm root -g", { encoding: "utf8" }).trim();
    ({ chromium } = require(`${root}/playwright`));
  } catch { console.error("needs Playwright: npm i -g playwright"); process.exit(2); }
}

const PORT = process.env.PORT || "5174";
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";
const SHOTS = process.env.SHOTS || "/tmp/linear-shots";
const ONLY = process.env.STEP || null;
mkdirSync(SHOTS, { recursive: true });

const DESIGN_W = 1200, DESIGN_H = 720;
/* plot geometry READ from linearEngine.ts at run time, so a window edit can
   never silently mis-aim every drag */
const engineSrc = readFileSync(new URL("../client/src/lib/blockly/stages/linearEngine.ts", import.meta.url), "utf8");
const winFrom = (name) => {
  const m = engineSrc.match(new RegExp(`export const ${name}: Window = \\{([^}]*)\\}`));
  if (!m) throw new Error(`cannot read ${name} from linearEngine.ts`);
  const o = Function(`return ({${m[1]}})`)();
  return { x0: o.x0, y0: o.y0, xScale: o.xScale, yScale: o.yScale, xPad: o.xPad ?? 0 };
};
const plotM = engineSrc.match(/export const PLOT = \{ left: (\d+), bottom: (\d+) \}/);
const PLOT = { left: Number(plotM[1]), bottom: Number(plotM[2]) };
const WIN = { triangle: winFrom("TRIANGLE_WINDOW"), control: winFrom("CONTROL_WINDOW") };

let fails = 0;
const rows = [];
const browser = await chromium.launch({ executablePath: EXEC, headless: true });

async function board(step, play) {
  if (ONLY && ONLY !== step) return;
  const p = await browser.newPage({ viewport: { width: 1400, height: 860 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
  const notes = [];
  const t0 = Date.now();
  let shotN = 0;
  const shot = async (name) => { shotN++; await p.screenshot({ path: `${SHOTS}/${step}-${String(shotN).padStart(2, "0")}-${name}.png` }); };
  const coach = async () => (await p.locator("[data-testid=coach]").innerText()).trim();
  const expect = (cond, msg) => { if (!cond) { fails++; notes.push("FAIL " + msg); } };
  const expectCoach = async (re, msg) => { const c = await coach(); expect(re.test(c), `${msg}: coach = "${c}"`); };
  /* drag from a handle to a DATA point, through the real pointer pipeline */
  const svgBox = async () => await p.locator("svg[role=img][aria-label^='Graph of']").boundingBox();
  const toScreen = async (w, x, y) => {
    const b = await svgBox();
    const dx = PLOT.left + w.xPad + (x - w.x0) * w.xScale;
    const dy = PLOT.bottom - (y - w.y0) * w.yScale;
    return { x: b.x + (dx / DESIGN_W) * b.width, y: b.y + (dy / DESIGN_H) * b.height };
  };
  const dragTo = async (testId, w, x, y) => {
    /* the handle's <g> box includes its label, so aim at the hit circle */
    const h = await p.locator(`[data-testid=${testId}] > circle`).first().boundingBox();
    const to = await toScreen(w, x, y);
    await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await p.mouse.down();
    await p.mouse.move(to.x, to.y, { steps: 12 });
    await p.mouse.up();
    await p.waitForTimeout(120);
  };
  try {
    await p.goto(`http://localhost:${PORT}/preview-linear.html?step=${step}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.waitForTimeout(1200);
    await play({ p, shot, coach, expect, expectCoach, dragTo, notes });
    /* the win is HELD ~2s (plus 1.8s on the rate board): wait for it, never sleep for it */
    await p.waitForFunction(() => /WIN/.test(document.querySelector("[data-testid=win-banner]")?.textContent ?? ""), null, { timeout: 8000 })
      .catch(() => {});
    const win = await p.locator("[data-testid=win-banner]").innerText();
    expect(/WIN/.test(win), `no win banner (${win})`);
  } catch (e) { fails++; notes.push("THREW " + String(e.message ?? e).slice(0, 160)); }
  if (errs.length) { fails++; notes.push("PAGE ERRORS " + errs.join(" | ")); }
  rows.push({ step, ms: Date.now() - t0, notes });
  await p.close();
}

/* ── 1. watch-it-change (rate) ─────────────────────────────────────────── */
await board("watch-it-change", async ({ p, shot, expect, expectCoach }) => {
  await shot("predict");
  await p.click("[data-testid=r-predict-1]");
  /* the next month pulses (a CSS scale animation), so Playwright's stability
     wait never settles: force the click at the box centre */
  for (let m = 1; m <= 3; m++) { await p.click(`[data-testid=month-${m}]`, { force: true }); await p.waitForTimeout(150); }
  /* three taps → the month-6 prediction card; the rate line is still hidden */
  await p.waitForSelector("[data-testid=r-mid-1]", { timeout: 5000 });
  const tbl = await p.locator("[data-testid=live-table]").innerText();
  expect(!/rate of change/.test(tbl), `rate leaked before it was named: "${tbl.replace(/\s+/g, " ")}"`);
  expect(/month 12: \?/.test(tbl), `month-12 value leaked early: "${tbl.replace(/\s+/g, " ")}"`);
  await shot("mid-prediction");
  await p.click("[data-testid=r-mid-1]");
  for (let m = 4; m <= 6; m++) { await p.click(`[data-testid=month-${m}]`, { force: true }); await p.waitForTimeout(150); }
  await p.waitForSelector("[data-testid=r-rate-1]", { timeout: 5000 });
  await expectCoach(/You predicted \$22/, "month-6 prediction quoted back");
  await shot("name-the-rate");
  await p.click("[data-testid=r-rate-0]"); // wrong: +$1
  await expectCoach(/Compare two rows/, "wrong rate nudges to adjacent rows");
  await p.click("[data-testid=r-rate-1]"); // +$2
  await p.waitForSelector("[data-testid=fee-toggle]", { timeout: 5000 });
  await expectCoach(/Rate of change: \$2 per month/, "rate named");
  await p.click("[data-testid=fee-toggle]"); await p.waitForTimeout(600);
  await shot("fee-removed");
  await p.click("[data-testid=fee-toggle]"); await p.waitForTimeout(300);
  await p.waitForSelector("[data-testid=fee-ask-1]", { timeout: 5000 });
  const ask = await p.locator("[data-testid=fee-ask-1]").innerText();
  expect(ask === "The y-intercept", `fee answer option reads "${ask}"`);
  await p.click("[data-testid=fee-ask-0]"); // wrong: the slope
  await expectCoach(/parallel/, "wrong fee answer names parallel lines");
  await p.click("[data-testid=fee-ask-1]");
  await expectCoach(/y-intercept changed from 0 to 10/, "fee answer in Grade 8 words");
  await p.waitForTimeout(2200);
  await shot("done");
});

/* ── 2. the-triangle ───────────────────────────────────────────────────── */
await board("the-triangle", async ({ p, shot, expect, expectCoach, dragTo }) => {
  await p.click("[data-testid=r1-same]");
  await shot("drag-start");
  /* t1 = 2, t2 = 3 to begin; three more runs: 2, 4, 6 */
  for (const x2 of [4, 6, 8]) await dragTo("handle-t2", WIN.triangle, x2, 2 * x2 + 10);
  const ghosts = await p.locator("svg[role=img][aria-label^='Graph of'] g[opacity='0.55'] path").count();
  expect(ghosts >= 3, `released triangles persist on the graph: ${ghosts} ghost outlines (want 3)`);
  const ratio = await p.locator("[data-testid=ratio]").innerText();
  expect(/rise \$12 ÷ run 6 =\s+\$2 per month/.test(ratio), `ratio chip = "${ratio.replace(/\s+/g, " ")}"`);
  await shot("three-sizes-persist");
  await p.click("[data-testid=lock-r1]");
  await expectCoach(/rise ÷ run = 2/, "lock names the ratio");
  await shot("compare-predict");
  await p.click("[data-testid=cmp-1]");
  const card = await p.locator("[data-testid=task-text]").first().innerText();
  expect(/Slopes compared: 1 against 3/.test(card), `compare mission = "${card}"`);
  const body = await p.locator("body").innerText();
  expect(/Line B has the greater slope/.test(body), "verdict names Line B's greater slope");
  expect(!/Line B wins/.test(body), "no 'Line B wins'");
  await shot("compare-verdict");
  await p.click("[data-testid=finish]");
});

/* ── 3. the-handles ────────────────────────────────────────────────────── */
await board("the-handles", async ({ p, shot, expect, expectCoach, dragTo }) => {
  const W = WIN.control;
  const labels = await p.locator("svg[role=img][aria-label^='Graph of'] text").evaluateAll((els) => els.map((e) => e.textContent ?? ""));
  expect(labels.some((t) => /m · slope/.test(t)) && labels.some((t) => /b · y-intercept/.test(t)), `handle labels: ${labels.join(" | ")}`);
  await shot("challenge-1");
  // 1 steeper: m 2 → 3 via the m handle at x = 8 (pivot on b = 10 → y = 34)
  await p.click("[data-testid=pick-m]");
  await dragTo("handle-tilt", W, 8, 34);
  await p.waitForSelector("[data-testid=lock]", { timeout: 4000 });
  await expectCoach(/Steeper: m increased, and b stayed the same/, "steeper reaction");
  const chips = await p.locator("[data-testid=param-chips]").innerText();
  expect(/m = 3/.test(chips) && /b = 10/.test(chips), `param chips = "${chips}"`);
  await p.click("[data-testid=lock]");
  await expectCoach(/slope increased/, "steeper lock note (formal)");
  await shot("challenge-2");
  // 2 shift: b 10 → 12 via the b handle
  await p.click("[data-testid=pick-b]");
  await dragTo("handle-start", W, 0, 12);
  await p.waitForSelector("[data-testid=lock]", { timeout: 4000 });
  await p.click("[data-testid=lock]");
  await expectCoach(/y-intercept changed/, "shift lock note (formal)");
  await shot("challenge-3");
  // 3 decreasing: drag m well below the intercept
  await p.click("[data-testid=pick-m]");
  await dragTo("handle-tilt", W, 7.4, -2);
  await p.waitForSelector("[data-testid=lock]", { timeout: 4000 });
  const tbl = await p.locator("[data-testid=live-table]").innerText();
  expect(/not a real bill/.test(tbl), `negative cost is named as the model's number: "${tbl.replace(/\s+/g, " ")}"`);
  await p.click("[data-testid=lock]");
  await expectCoach(/negative slope/i, "decreasing lock note");
  await shot("challenge-4");
  // 4 flat: m back to 0 (line is m = -2, b = 12; the m handle sits at x = 8)
  await p.click("[data-testid=pick-m]");
  await dragTo("handle-tilt", W, 8, 12);
  await p.waitForSelector("[data-testid=lock]", { timeout: 4000 });
  await p.click("[data-testid=lock]");
  await p.waitForSelector("[data-testid=finish]", { timeout: 4000 });
  await shot("all-four");
  await p.click("[data-testid=finish]");
  await expectCoach(/m controls the slope/, "win line names m and b");
});

/* ── 4. the-matcher ────────────────────────────────────────────────────── */
await board("the-matcher", async ({ p, shot, expect, expectCoach }) => {
  const pickSet = async (m, b) => {
    const cards = p.locator("[data-testid^=mcard-]");
    const n = await cards.count();
    for (let i = 0; i < n; i++) {
      const c = cards.nth(i);
      const cat = await c.getAttribute("data-cat");
      const txt = (await c.innerText()).replace(/\s+/g, " ");
      let ok = false;
      if (cat === "equation") ok = txt.includes(`y = ${m}x + ${b}`);
      if (cat === "table") ok = txt.includes(`$${b}`) && txt.includes(`$${b + m}`) && txt.includes(`$${b + 2 * m}`);
      if (cat === "graph") ok = (await c.locator("svg").getAttribute("aria-label"))?.includes(`initial value $${b}, rate $${m}`);
      if (ok) await c.click();
    }
  };
  await shot("story-1");
  await pickSet(3, 4);
  await p.click("[data-testid=match-check]");
  await p.waitForSelector("[data-testid=clue-1]", { timeout: 4000 });
  await shot("prove-it");
  await p.click("[data-testid=clue-0]");
  await expectCoach(/same numbers is not enough/, "numbers-alone clue feedback");
  await p.click("[data-testid=clue-1]");
  await expectCoach(/Ana's set is proved: rate \$3 per week, initial value \$4/, "round-2 opener names ANA");
  await shot("story-2");
  await pickSet(5, 2);
  await p.click("[data-testid=match-check]");
  await p.waitForTimeout(300);
  await expectCoach(/Ben: rate of change \$5 per week, initial value \$2/, "round-2 win names BEN's numbers");
  await shot("both-matched");
});

/* ── 5. build-plan-b ───────────────────────────────────────────────────── */
await board("build-plan-b", async ({ p, shot, expect, expectCoach, dragTo }) => {
  const W = WIN.control;
  await shot("start");
  await dragTo("handle-start", W, 0, 2);
  await expectCoach(/The y-intercept is right/, "b matched, m still wrong");
  await dragTo("handle-tilt", W, 8, 34);
  await p.waitForSelector("[data-testid=finish]", { timeout: 4000 });
  const ro = await p.locator("[data-testid=target-readout]").innerText();
  expect(/\$4 per month ✓/.test(ro) && /\$2 ✓/.test(ro), `target readout = "${ro.replace(/\s+/g, " ")}"`);
  await shot("matched");
  await p.click("[data-testid=finish]");
  await expectCoach(/y = 4x \+ 2.*4\(12\) \+ 2 = \$50/, "win verifies the equation at 12 months");
  await p.waitForTimeout(300);
  await shot("sent");
});

await browser.close();
for (const r of rows) console.log(`${r.notes.length ? "✗" : "✓"} ${r.step.padEnd(16)} ${String(r.ms).padStart(6)}ms ${r.notes.join(" · ")}`);
console.log(fails ? `\n${fails} failure(s)` : `\nOK — ${rows.length} board(s) played to the win. Screenshots in ${SHOTS}`);
process.exit(fails ? 1 : 0);
