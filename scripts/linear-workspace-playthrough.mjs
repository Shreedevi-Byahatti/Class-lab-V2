#!/usr/bin/env node
/**
 * linear-workspace-playthrough — play the WHOLE Grade 8 lesson, all 11 steps,
 * in the REAL workspace page (/projects/linear-plans-g8), headless.
 *
 * linear-playtest.mjs proves each Line Lab board wins in isolation; this proves
 * the lesson as a child meets it: onboarding overlay, every slide of every
 * step in order, every question answered, every hands-on panel done, every
 * board played to its win INSIDE the workspace, and the rail advancing to the
 * next step each time, through to "All done!". Every non-API page error fails
 * the run. A screenshot of every slide, board phase and step change lands in
 * SHOTS.
 *
 * Needs the client dev server in DEV mode (the auth gate is bypassed) with any
 * VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY values (the page never reaches
 * the API here; /api/* failing with 500 is expected and ignored):
 *   cd client && VITE_SUPABASE_URL=http://localhost:9/x VITE_SUPABASE_ANON_KEY=x npx vite --port 5174
 *   PORT=5174 node scripts/linear-workspace-playthrough.mjs
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(`${execSync("npm root -g", { encoding: "utf8" }).trim()}/playwright`)); }

const PORT = process.env.PORT || "5174";
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";
const SHOTS = process.env.SHOTS || "/tmp/linear-workspace-shots";
mkdirSync(SHOTS, { recursive: true });
const lesson = JSON.parse(readFileSync(new URL("../client/src/data/projects/linear-plans-g8.json", import.meta.url), "utf8"));

const DESIGN_W = 1200, DESIGN_H = 720;
const engineSrc = readFileSync(new URL("../client/src/lib/blockly/stages/linearEngine.ts", import.meta.url), "utf8");
const winFrom = (name) => {
  const m = engineSrc.match(new RegExp(`export const ${name}: Window = \\{([^}]*)\\}`));
  const o = Function(`return ({${m[1]}})`)();
  return { x0: o.x0, y0: o.y0, xScale: o.xScale, yScale: o.yScale, xPad: o.xPad ?? 0 };
};
const plotM = engineSrc.match(/export const PLOT = \{ left: (\d+), bottom: (\d+) \}/);
const PLOT = { left: Number(plotM[1]), bottom: Number(plotM[2]) };
const WIN = { triangle: winFrom("TRIANGLE_WINDOW"), control: winFrom("CONTROL_WINDOW") };

const IGNORE = /500 \(Internal Server Error\)|ERR_TUNNEL_CONNECTION_FAILED|saveProject failed|Failed to load resource|\/api\//;
const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const errs = [];
p.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 200)));
p.on("console", (m) => { if (m.type() === "error" && !IGNORE.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
let fails = 0; const notes = []; let shotN = 0;
const fail = (msg) => { fails++; notes.push("FAIL " + msg); console.log("  ✗ " + msg); };
const shot = async (name) => { shotN++; await p.screenshot({ path: `${SHOTS}/${String(shotN).padStart(3, "0")}-${name}.png` }); };
const svgSel = "svg[role=img][aria-label^='Graph of']";
const coach = async () => (await p.locator("[data-testid=coach]").innerText()).trim();
const toScreen = async (w, x, y) => {
  const b = await p.locator(svgSel).boundingBox();
  const dx = PLOT.left + w.xPad + (x - w.x0) * w.xScale, dy = PLOT.bottom - (y - w.y0) * w.yScale;
  return { x: b.x + (dx / DESIGN_W) * b.width, y: b.y + (dy / DESIGN_H) * b.height };
};
const dragTo = async (testId, w, x, y) => {
  const h = await p.locator(`[data-testid=${testId}] > circle`).first().boundingBox();
  const to = await toScreen(w, x, y);
  await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await p.mouse.down();
  await p.mouse.move(to.x, to.y, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(120);
};
const click = async (testId) => p.click(`[data-testid=${testId}]`, { force: true });

/* ── the five boards, inside the workspace ── */
const BOARD = {
  "watch-it-change": async () => {
    await click("r-predict-1");
    for (let m = 1; m <= 3; m++) { await click(`month-${m}`); await p.waitForTimeout(150); }
    await p.waitForSelector("[data-testid=r-mid-1]"); await shot("rate-mid-prediction"); await click("r-mid-1");
    for (let m = 4; m <= 6; m++) { await click(`month-${m}`); await p.waitForTimeout(150); }
    await p.waitForSelector("[data-testid=r-rate-1]"); await click("r-rate-1");
    await p.waitForSelector("[data-testid=fee-toggle]"); await click("fee-toggle"); await p.waitForTimeout(500); await shot("rate-fee-off"); await click("fee-toggle");
    await p.waitForSelector("[data-testid=fee-ask-1]"); await click("fee-ask-1"); await p.waitForTimeout(2200); await shot("rate-done");
  },
  "the-triangle": async () => {
    await click("r1-same");
    for (const x2 of [4, 6, 8]) await dragTo("handle-t2", WIN.triangle, x2, 2 * x2 + 10);
    await shot("triangle-sizes"); await click("lock-r1"); await click("cmp-1"); await shot("triangle-verdict"); await click("finish");
  },
  "the-handles": async () => {
    const W = WIN.control;
    await click("pick-m"); await dragTo("handle-tilt", W, 8, 34); await p.waitForSelector("[data-testid=lock]"); await shot("handles-1"); await click("lock");
    await click("pick-b"); await dragTo("handle-start", W, 0, 12); await p.waitForSelector("[data-testid=lock]"); await click("lock");
    await click("pick-m"); await dragTo("handle-tilt", W, 7.4, -2); await p.waitForSelector("[data-testid=lock]"); await shot("handles-3"); await click("lock");
    await click("pick-m"); await dragTo("handle-tilt", W, 8, 12); await p.waitForSelector("[data-testid=lock]"); await click("lock");
    await p.waitForSelector("[data-testid=finish]"); await click("finish");
  },
  "the-matcher": async () => {
    const pickSet = async (m, b) => {
      const cards = p.locator("[data-testid^=mcard-]"); const n = await cards.count();
      for (let i = 0; i < n; i++) {
        const c = cards.nth(i); const cat = await c.getAttribute("data-cat"); const txt = (await c.innerText()).replace(/\s+/g, " ");
        let ok = false;
        if (cat === "equation") ok = txt.includes(`y = ${m}x + ${b}`);
        if (cat === "table") ok = txt.includes(`$${b}`) && txt.includes(`$${b + m}`) && txt.includes(`$${b + 2 * m}`);
        if (cat === "graph") ok = (await c.locator("svg").getAttribute("aria-label"))?.includes(`initial value $${b}, rate $${m}`);
        if (ok) await c.click();
      }
    };
    await pickSet(3, 4); await click("match-check"); await p.waitForSelector("[data-testid=clue-1]"); await shot("matcher-prove"); await click("clue-1");
    await p.waitForTimeout(300); await pickSet(5, 2); await click("match-check"); await p.waitForTimeout(300); await shot("matcher-done");
  },
  "build-plan-b": async () => {
    const W = WIN.control;
    await dragTo("handle-start", W, 0, 2); await dragTo("handle-tilt", W, 8, 34);
    await p.waitForSelector("[data-testid=finish]"); await shot("build-matched"); await click("finish");
  },
};

/* ── the run ── */
try {
  /* against a PRODUCTION build (vite preview) the dev auth bypass is off:
     ?bypass=on sets the per-device flag and reloads (AuthGate.computeBypass) */
  const query = process.env.BYPASS ? "?bypass=on" : "";
  await p.goto(`http://localhost:${PORT}/projects/linear-plans-g8${query}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForTimeout(process.env.BYPASS ? 7000 : 4000);
  await shot("onboarding");
  const skip = p.getByRole("button", { name: /Skip story/i });
  if (await skip.count()) { await skip.first().click(); await p.waitForTimeout(800); }
  for (let ti = 0; ti < lesson.tasks.length; ti++) {
    const task = lesson.tasks[ti];
    console.log(`▶ step ${ti + 1}/11 ${task.id}`);
    await p.waitForTimeout(600);
    /* land on the deck: after a board the Line Lab tab may still be up */
    if (!(await p.getByRole("button", { name: /^(Next →|Let's try! →)$/ }).count()) && !(await p.getByText("tap an answer").count())) {
      const deckTab = p.getByText("LabConcepts", { exact: true });
      if (await deckTab.count()) { await deckTab.first().click({ force: true }); await p.waitForTimeout(600); }
    }
    const header = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    if (!header.includes(`${ti + 1} of 11`)) fail(`${task.id}: rail does not show step ${ti + 1} of 11`);
    /* slides: page every beat, answering questions and doing the panels */
    const beats = task.theory?.beats ?? [];
    for (let i = 0; i < beats.length; i++) {
      const b = beats[i];
      await p.waitForTimeout(350); await shot(`${task.id}-slide-${i + 1}-${b.type}`);
      if (b.type === "question") {
        const pick = b.options.find((o) => o.correct) ?? b.options[0];
        await p.getByRole("button", { name: pick.label, exact: true }).first().click({ force: true });
        await p.waitForTimeout(350);
      } else if (b.type === "unplugged") {
        if (b.interaction === "linear-tap-intercept") { await click("intercept-0"); }
        if (b.interaction === "linear-build-rule") { await click("chip-2"); await click("slot-rate"); await click("chip-10"); await click("slot-start"); await click("rule-check"); }
        await p.waitForTimeout(350); await shot(`${task.id}-slide-${i + 1}-done`);
      }
      if (i < beats.length - 1) {
        const next = p.getByRole("button", { name: /^Next( question)? →$/ }).first();
        try { await next.waitFor({ timeout: 6000 }); await next.click(); }
        catch { fail(`${task.id}: beat ${i + 1} (${b.type}) has no Next button`); break; }
      }
    }
    /* the deck's LAST button is the step's action: "Next →" completes a teach
       step and advances (the rail reads "Read, then Continue" until then);
       "Let's try! →" on a board step drops into the Line Lab tab */
    const isBoard = task.stageType === "linear";
    /* the last step has no next step, so its deck ends with "Finish →" */
    const last = p.getByRole("button", { name: isBoard ? /^Let's try! →$/ : (ti === lesson.tasks.length - 1 ? /^(Finish|Next) →$/ : /^Next →$/) }).first();
    try { await last.waitFor({ timeout: 6000 }); await last.click(); await p.waitForTimeout(900); }
    catch { fail(`${task.id}: the deck's last button (${isBoard ? "Let's try!" : "Next"}) never appeared`); }
    /* the board, when this step has one */
    if (isBoard) {
      /* the board is the "Line Lab" centre tab (LabBoard is the whiteboard) */
      if (!(await p.locator(svgSel).count())) {
        const tab = p.getByText("Line Lab", { exact: true });
        if (await tab.count()) await tab.first().click({ force: true });
        await p.waitForTimeout(800);
      }
      if (!(await p.locator(svgSel).count())) { fail(`${task.id}: board not on screen`); }
      else {
        await shot(`${task.id}-board`);
        try { await BOARD[task.id](); } catch (e) { fail(`${task.id}: board play threw: ${String(e.message ?? e).slice(0, 140)}`); }
        await p.waitForTimeout(2600);
        await shot(`${task.id}-board-won`);
      }
    }
    /* after a board win: the splash's "Next Level →" or the rail's "Next step →".
       The bare "→" arrow merely browses and is never used: it would leave the
       step incomplete with its XP locked. */
    if (isBoard && ti < lesson.tasks.length - 1) {
      let advanced = false;
      for (const name of [/^Next Level →$/, /^Next step\s*→$/]) {
        const btn = p.getByRole("button", { name }).first();
        try { await btn.waitFor({ timeout: 5000 }); } catch { continue; }
        /* the "+25 XP" toast can sit over the rail button: click the element itself */
        if (await btn.isEnabled()) { await btn.evaluate((el) => el.click()); advanced = true; break; }
      }
      if (!advanced) { const rail = (await p.locator("body").innerText()).match(/Finish the activity first|Run your program first/); fail(`${task.id}: board step did not unlock the rail (${rail?.[0] ?? "no lock text"})`); }
      await p.waitForTimeout(900);
    }
    await shot(`${task.id}-advanced`);
    /* the step must now be complete: its rail card shows earned XP, not a lock */
    if (ti === lesson.tasks.length - 1) {
      const txt = (await p.locator("body").innerText()).replace(/\s+/g, " ");
      if (!/All done!|Finish 🎉|complete/i.test(txt)) fail("last step does not read as complete");
    }
  }
} catch (e) { fail("run threw: " + String(e.message ?? e).slice(0, 200)); }
if (errs.length) fail("page errors: " + errs.join(" | "));
await browser.close();
console.log(fails ? `\n${fails} failure(s):\n${notes.join("\n")}` : `\nOK — the whole lesson plays end to end in the real workspace page. Screenshots in ${SHOTS}`);
process.exit(fails ? 1 : 0);
