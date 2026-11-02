#!/usr/bin/env node
/**
 * hatch-playtest — plays My Hatch (Module 7 L1-L3) like a child, in the REAL
 * workspace, offline, and asserts what the child sees. Replaces the L1
 * coverage scripts/trainer-playtest.mjs had (that script now plays the same
 * legacy bench gates on L4-L5).
 *
 * Passes, in one browser profile so the ledger carries between lessons:
 *   normal + wrong/recovery   every board in L1-L3, every quiz question
 *                             answered wrong first, then right (24 questions)
 *   change re-locks           after L1 is done, a new card locks BOTH forward
 *                             doors until it is taught and checked again
 *   reload / carry / revisit  reload keeps L1 done; L2 sees L1's cards; L1
 *                             revisited after L2 and L3 stays done
 *   viewports                 1366x768 play; 1024x768, 1180x820 and a
 *                             900x700 narrow canvas replay every board
 *   touch + keyboard          a hasTouch context taps choices and DRAWS with
 *                             real touch events; a choice is pressed by key
 *   round 2 (Codex R2)        revisit L1 after L3 (add, Teach, repeat Teach),
 *                             L3 refuses old comparison evidence and is redone
 *                             with a new control + new fresh check, an older
 *                             unbound control record must be decided again,
 *                             and a fresh profile where nothing is scorable
 *                             records "none matched" honestly; XP never repaid
 *   forward acceptance        a fresh profile plays each lesson from its story
 *                             to its recap with the child's own controls only
 *                             (desktop, then a touch tablet), checks the
 *                             bottommost action, PageDown and sideways shift
 * SKIP_REPLAY=1 skips only the viewport replays (iteration); evidence = full run.
 *
 * Every screenshot is written to OUT with a manifest (manifest.json) naming
 * lesson, step, state, viewport and input. Looking at them is a separate,
 * human step: this script captures, it does not judge pixels.
 *
 * Offline only: the client must run with a dummy Supabase (.env.local) and
 * NO api process.  cd client && npx vite --port 5231 --strictPort
 *   PORT=5231 OUT=/tmp/hatch-shots node scripts/hatch-playtest.mjs
 * CHROMIUM=/path/to/chromium overrides the browser binary.
 */
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("hatch-playtest needs Playwright (pnpm browsers:install). Nothing was tested.");
  process.exit(2);
}
const PORT = process.env.PORT || "5199";
// ORIGIN (e.g. the staging app) replays the same plays against a deployed build.
if (!process.env.ORIGIN) {
  const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
  await requirePreviewServer(PORT);
}
const ORIGIN = process.env.ORIGIN || `http://localhost:${PORT}`;
const OUT = process.env.OUT || "/tmp/hatch-playtest";
const EXEC = process.env.CHROMIUM || (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
mkdirSync(OUT, { recursive: true });

let failures = 0;
const manifest = [];
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  if (!ok) failures++;
};
const note = (...a) => console.log("     ", ...a);
const lessonJson = (id) => JSON.parse(readFileSync(new URL(`../client/src/data/projects/${id}.json`, import.meta.url), "utf8"));

const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const pageErrors = [];
let vp = "1366x768", input = "mouse";

async function newPage(ctx) {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 160)));
  return p;
}
async function shot(p, lesson, step, state) {
  const file = `${vp}-${input}-${lesson.replace("blip-", "")}-${step}-${state}.png`;
  await p.waitForTimeout(250);
  await p.screenshot({ path: join(OUT, file) });
  manifest.push({ file, lesson, step, state, viewport: vp, input, inspected: false });
}
async function open(p, lesson) {
  await p.goto(`${ORIGIN}/projects/${lesson}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await p.waitForTimeout(1200);
  const skip = p.getByText(/skip story/i).first();
  if (await skip.count()) { await skip.click().catch(() => {}); await p.waitForTimeout(500); }
}
async function step(p, id) {
  await p.evaluate((x) => window.__selectTask(x), id);
  await p.waitForTimeout(500);
}
async function labTabActive(p) {
  return p.getByText("Lab", { exact: true }).first().evaluate((el) =>
    getComputedStyle(el.closest(".group")).backgroundColor === "rgb(244, 241, 251)");
}
async function board(p, id) {
  await step(p, id);
  const t = p.getByRole("button", { name: /Train time/ }).first();
  if (await t.count()) await t.click();
  // A mounted board can sit behind LabConcepts after a rapid task change.
  // Playwright may call that board visible while the screenshot shows teaching.
  // Open the learner's Lab tab explicitly and assert the foreground surface.
  if (!(await labTabActive(p))) await p.getByText("Lab", { exact: true }).first().click();
  await p.locator('[data-testid="hatch-stage"]').waitFor({ state: "visible", timeout: 10000 });
  await p.waitForTimeout(300);
}
// A board's forward button lives in the Lab band at the bottom while its step is
// open (Frame's data-band-action names which board button it is); once the step
// is done the board keeps its own. Either way the same test id finds it.
const tid = (p, id) => p.locator(`[data-testid="${id}"], [data-band-action="${id}"] [data-testid="lab-band-next"]`).first();
/** The button is off: disabled in the board, or the band shows its hint instead. */
async function off(p, id) {
  if (await p.locator(`[data-band-action="${id}"] [data-testid="lab-band-hint"]`).count()) return true;
  return tid(p, id).isDisabled();
}
async function press(p, id) {
  const l = tid(p, id);
  try {
    if (input === "touch") await l.tap({ timeout: 5000 }); else await l.click({ timeout: 5000 });
  } catch (e) {
    // Say what the child was looking at when the play could not continue.
    console.log(`\nSTOPPED at ${id}. Board text:\n${(await p.locator(".hb-board").first().innerText().catch(() => "(none)")).slice(0, 1800)}`);
    await p.screenshot({ path: join(OUT, `STOPPED-${id}.png`) }).catch(() => {});
    throw e;
  }
  await p.waitForTimeout(160);
}
async function doors(p) {
  const saved = await p.locator(".hb-saved").count();
  // the VISIBLE forward door: the board band's "Next step" is rendered but
  // hidden wherever the rail shows its own (one Next step on screen)
  const rail = await p.locator("button:visible", { hasText: /Next step|Finish the training first/ }).first().innerText().catch(() => "");
  return { board: saved > 0, rail: /Next step/.test(rail) };
}
const text = (p, id) => tid(p, id).innerText().catch(() => "");

/** Draw on a pad with real pointer input. `v` varies the hand so no two
 *  drawings are pixel twins (the fresh-check rule refuses twins). */
const SHAPES = {
  rocket: (v) => [[[0.5, 0.08], [0.64 + v, 0.32], [0.64 + v, 0.74], [0.36 - v, 0.74], [0.36 - v, 0.32], [0.5, 0.08]], [[0.36, 0.55], [0.2, 0.82 + v]], [[0.64, 0.55], [0.8, 0.82 + v]]],
  robot: (v) => [[[0.5, 0.05], [0.5, 0.15]], [[0.35 - v, 0.15], [0.65 + v, 0.15], [0.65 + v, 0.4], [0.35 - v, 0.4], [0.35 - v, 0.15]], [[0.28, 0.45], [0.72, 0.45], [0.72, 0.76 + v], [0.28, 0.76 + v], [0.28, 0.45]], [[0.4, 0.76], [0.4, 0.93]], [[0.6, 0.76], [0.6, 0.93]]],
  donut: (v) => [Array.from({ length: 25 }, (_, i) => [0.5 + (0.38 - v) * Math.cos((i / 24) * 6.2832), 0.5 + 0.38 * Math.sin((i / 24) * 6.2832)]), Array.from({ length: 17 }, (_, i) => [0.5 + 0.13 * Math.cos((i / 16) * 6.2832), 0.5 + (0.13 + v) * Math.sin((i / 16) * 6.2832)])],
};
async function draw(p, padId, kind, v = 0) {
  const pad = tid(p, padId);
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.locator("canvas").first().boundingBox();
  // v also shrinks and shifts the whole drawing: a few pad pixels of wobble
  // vanish on the engine's 32x32 grid, and twins are refused (correctly).
  const sc = 1 - v * 1.6, dx = v * 0.9, dy = -v * 0.5;
  const at = ([x, y]) => ({ x: box.x + (0.5 + (x - 0.5) * sc + dx) * box.width, y: box.y + (0.5 + (y - 0.5) * sc + dy) * box.height });
  const strokes = SHAPES[kind](v);
  if (input === "touch") {
    const cdp = await p.context().newCDPSession(p);
    for (const s of strokes) {
      const pts = s.map(at);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pts[0]] });
      for (const pt of pts.slice(1)) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [pt] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    await cdp.detach();
  } else {
    for (const s of strokes) {
      const pts = s.map(at);
      await p.mouse.move(pts[0].x, pts[0].y); await p.mouse.down();
      for (const pt of pts.slice(1)) await p.mouse.move(pt.x, pt.y, { steps: 2 });
      await p.mouse.up();
    }
  }
  await p.waitForTimeout(150);
}
/** Judge every open run row by reading it; optionally get row 0 wrong first. */
async function judgeAll(p, { wrongFirst = false, unclearRow = -1, allUnclear = false } = {}) {
  const rows = p.locator('[data-testid="hb-run"] .hb-runrow');
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const t = await rows.nth(i).innerText();
    const it = /It is: (\w+)/.exec(t)?.[1], said = /said: (\w+)/.exec(t)?.[1];
    const right = it === said ? "matches" : "different";
    if (wrongFirst && i === 0) {
      await press(p, `hb-judge-0-${right === "matches" ? "different" : "matches"}`);
      check("run · a judgment that contradicts the row is marked and blocks Save",
        { verdict: await tid(p, "hb-judge-0-" + (right === "matches" ? "different" : "matches")).getAttribute("data-verdict"), save: await off(p, "hb-save-run") },
        { verdict: "wrong", save: true });
    }
    const choice = `hb-judge-${i}-${allUnclear || i === unclearRow ? "unclear" : right}`;
    const before = i === 0 && !judgeAll.checked ? await tid(p, choice).boundingBox() : null;
    await press(p, choice);
    if (before) {
      // 2026-10-13: a ✓ widened the button and pushed the row's answers onto a
      // new line (L3). Selecting must not move or resize it. And while answers
      // are being judged, the board's Look/Do/Check chips must read Check.
      judgeAll.checked = true;
      const after = await tid(p, choice).boundingBox();
      check("run · selecting an answer does not move or resize its button",
        { dw: Math.round(Math.abs(after.width - before.width)), dy: Math.round(Math.abs(after.y - before.y)) }, { dw: 0, dy: 0 });
      check("run · while answers are judged the phase chips read Check", await p.locator(".hb-board").first().getAttribute("data-phase"), "check");
    }
  }
  return n;
}


/* ── batch 4 helpers: L9 boards ── */
async function visitorTest(q, { partner = true } = {}) {
  if (partner) {
    await press(q, "hb-vis-artist-partner-2");
    // The visitor names a robot but draws a donut-like shape: a real miss, so
    // pass 1 plays the exhibit's "change it" route (repair check, fresh tray).
    for (const [name, kind, v] of [["rocket", "rocket", 0.27], ["robot", "donut", 0.29], ["donut", "donut", 0.27]]) {
      await draw(q, "hb-vis-pad", kind, v); await press(q, `hb-vis-name-${name}`); await press(q, "hb-vis-reserve");
    }
    await press(q, "hb-vis-seal");
  } else await press(q, "hb-vis-town");
  await press(q, "hb-guess-2"); await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
}
async function staleExhibit(q, { wrongFirst = false } = {}) {
  if (wrongFirst) {
    await press(q, "hb-stale-spot-match");
    check("L9 stale · 'they match' is refused", /Read the version on each label/.test(await q.locator(".hb-board").innerText()), true);
  }
  await press(q, "hb-stale-spot-versions"); await press(q, "hb-stale-run");
  if (wrongFirst) {
    await press(q, "hb-stale-claim-keep-old");
    check("L9 stale · keeping version 2's score is refused", (await doors(q)).board, false);
  }
  await press(q, "hb-stale-claim-current");
}
async function myExhibit(q, { wrongFirst = false, change = true } = {}) {
  if (change && (await tid(q, "hb-ex-change").count())) {
    await press(q, "hb-ex-change"); await press(q, "hb-ex-teach");
    await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
  } else if (await tid(q, "hb-ex-keep").count()) await press(q, "hb-ex-keep");
  if (await tid(q, "hb-ex-tray").count()) {
    await press(q, "hb-ex-tray");
    await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
    if (wrongFirst) {
      await press(q, "hb-ex-watch-every-drawing");
      check("L9 exhibit · a watch-out the grid does not show is refused (Save stays off)", await off(q, "hb-ex-report-save"), true);
      await press(q, "hb-ex-watch-every-drawing");
    }
    await press(q, "hb-ex-watch-small-tray");
    const cell = q.locator('[data-testid^="hb-ex-watch-cell"]');
    if (await cell.count()) { await cell.first().click(); await q.waitForTimeout(150); } else await press(q, "hb-ex-watch-no-else");
    await press(q, "hb-ex-report-save");
  }
  if (wrongFirst) {
    await press(q, "hb-ex-obs-overclaim");
    check("L9 exhibit · an observation beyond the visitor test is refused", {
      verdict: await tid(q, "hb-ex-obs-overclaim").getAttribute("data-verdict"),
      saveChoices: await tid(q, "hb-ex-why-bounded").count(),
    }, { verdict: "wrong", saveChoices: 0 });
  }
  await press(q, "hb-ex-obs-observed"); await q.waitForTimeout(150);
  if (wrongFirst) {
    await press(q, "hb-ex-why-visitors-taught");
    check("L9 exhibit · 'the visitor's drawings taught it' is refused", (await doors(q)).board, false);
  }
  await press(q, "hb-ex-why-bounded");
}

/* ── batch 4 helpers: L7/L8 boards ── */
const READ_IDS = ["rocket", "else", "donut", "else", "robot", "unclear"]; // hatch-l7-ghosts, in belt order
const NAME_ID = { Rocket: "rocket", Robot: "robot", Donut: "donut", Something: "else" };
async function ghostTray(q, { wrongFirst = false } = {}) {
  for (let i = 0; i < READ_IDS.length; i++) {
    if (wrongFirst && i === 1) {
      await press(q, "hb-ghost-read-1-robot");
      check("L7 belt · calling the mailbox a robot is refused", /not a rocket, robot or donut/.test(await q.locator(".hb-board").innerText()), true);
    }
    if (wrongFirst && i === 5) {
      await press(q, "hb-ghost-read-5-else");
      check("L7 belt · filing the scribble as Something Else is refused (unclear stays unclear)", /Can't tell/.test(await q.locator(".hb-board").innerText()), true);
    }
    await press(q, `hb-ghost-read-${i}-${READ_IDS[i]}`);
  }
  await press(q, "hb-ghost-run");
  const rows = q.locator('[data-testid="hb-ghost-belt"] .hb-runrow');
  for (let i = 0; i < READ_IDS.length; i++) {
    const said = NAME_ID[/Lab Hatch said: (\w+)/.exec(await rows.nth(i).innerText())?.[1]];
    const j = READ_IDS[i] === "unclear" ? "unclear" : said === READ_IDS[i] ? "matches" : "different";
    if (wrongFirst && i === 1) {
      await press(q, "hb-ghost-judge-1-matches");
      check("L7 belt · trusting the long bar (mailbox matches) is refused", await tid(q, "hb-ghost-judge-1-matches").getAttribute("data-verdict"), "wrong");
    }
    await press(q, `hb-ghost-judge-${i}-${j}`);
  }
  if (wrongFirst) {
    await press(q, "hb-ghost-why-long-right");
    check("L7 belt · 'a long bar means right' is refused", (await doors(q)).board, false);
  }
  await press(q, "hb-ghost-why-closeness");
}
async function elseRepair(q, { wrongFirst = false } = {}) {
  const shelf = tid(q, "hb-else-shelf-else");
  if (wrongFirst) {
    await shelf.locator('[data-card="e7-else-house"]').click();
    await q.waitForTimeout(150);
    check("L7 else · moving a real outside object to Robot is refused", /not a robot/.test(await q.locator(".hb-board").innerText()), true);
  }
  for (const id of ["e7-misfiled-1", "e7-misfiled-2", "e7-misfiled-3"]) {
    await tid(q, "hb-else-shelf-else").locator(`[data-card="${id}"]`).click();
    await q.waitForTimeout(150);
  }
  await press(q, "hb-else-teach");
  if (wrongFirst) {
    await press(q, "hb-else-obs-all-fixed");
    check("L7 else · 'every unknown is fixed now' is refused", (await doors(q)).board, false);
  }
  await press(q, "hb-else-obs-both");
}
async function journalAll(q, { wrongFirst = false } = {}) {
  let first = true;
  for (let guard = 0; guard < 8; guard++) {
    const why = q.locator('[data-testid$="-close-example"][data-testid^="hb-ghosts-why-"]');
    if (!(await why.count())) break;
    if (wrongFirst && first) {
      const tidv = await why.first().getAttribute("data-testid");
      await press(q, tidv.replace("close-example", "careless"));
      check("L7 journal · 'Hatch was careless' is refused", /no feelings or effort/.test(await q.locator(".hb-board").innerText()), true);
    }
    first = false;
    await why.first().click();
    await q.waitForTimeout(300);
  }
}
async function myGhosts(q, { wrongFirst = false, addElse = true } = {}) {
  await press(q, "hb-ghosts-tray");
  await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
  await journalAll(q, { wrongFirst });
  if (addElse) {
    await press(q, "hb-ghosts-add-else");
    await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
    // 2026-10-13: the v4 pick stayed ticked on the v5 rerun but was not saved
    // for it, so the limit panel never appeared. Same session, no reload: no
    // reason may show as chosen before the child chooses one for THIS run.
    check("L7 journal · on the Something Else rerun no reason looks chosen before the child picks (no stale tick)",
      await q.locator('[data-testid="hb-ghosts-journal"] button[aria-pressed="true"]').count(), 0);
    const wrongRobot = q.locator('[data-testid="hb-ghosts-journal"] .hb-runrow').filter({ hasText: /robot, named/i }).first();
    check("L7 journal · the four-name example includes a misnamed taught robot", await wrongRobot.count(), 1);
    if (await wrongRobot.count()) {
      const reason = wrongRobot.locator('[data-testid$="-never-taught"]').first();
      await reason.click();
      check("L7 journal · 'never taught' is refused for a robot that was taught", await reason.getAttribute("data-verdict"), "wrong");
    }
    await journalAll(q);
    check("L7 journal · after the rerun's reasons are chosen, the limit panel opens (journal complete, no re-click)", await tid(q, "hb-ghosts-limit").count(), 1);
  } else await press(q, "hb-ghosts-skip-else");
  if (wrongFirst) {
    await press(q, "hb-ghosts-limit-knows-all");
    check("L7 limit · 'it now knows every object' is refused", (await doors(q)).board, false);
  }
  await press(q, "hb-ghosts-limit-small-tray");
}
async function gridRun(q, { wrongFirst = false } = {}) {
  await press(q, "hb-map-tray");
  await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
  const off = q.locator('[data-testid="hb-map-grid"] td.is-off button');
  const nOff = await off.count();
  for (let i = 0; i < nOff; i++) { await off.nth(i).click(); await q.waitForTimeout(150); }
  if (!nOff) { await q.locator('[data-testid="hb-map-grid"] td.is-diag button').first().click(); await q.waitForTimeout(150); }
  if (wrongFirst && (await tid(q, "hb-map-why-grid-guess").count())) {
    await press(q, "hb-map-why-grid-guess");
    check("L8 map · 'the grid guessed these' is refused", /makes no guesses/.test(await q.locator(".hb-board").innerText()), true);
  }
  for (const ok of ["hb-map-why-never-taught", "hb-map-why-closer-example", "hb-map-why-sample"]) {
    if (await tid(q, ok).count()) { await press(q, ok); break; }
  }
  return nOff;
}
async function myReport(q, { wrongFirst = false, repair = true } = {}) {
  if (repair && (await tid(q, "hb-report-repair").count())) {
    await press(q, "hb-report-repair"); await press(q, "hb-report-teach");
    await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
    {
      const sc = tid(q, "hb-report-compare-score");
      const txt = (await sc.count()) ? await sc.innerText() : "";
      const m = [...txt.matchAll(/(\d+) of (\d+) matched/g)].map((x) => +x[1]);
      const verdict = (await sc.count()) ? await sc.getAttribute("data-verdict") : null;
      const want = m.length === 2 ? (m[1] < m[0] ? "worse" : m[1] > m[0] ? "better" : "the same") : "?";
      console.log(`      L8 repair check: version scores ${m.join(" -> ")} (${verdict})`);
      check("L8 repair · the same-tray score line states both versions and an honest verdict", verdict === want && (verdict !== "worse" || /WORSE/.test(txt)) && !/better/i.test(verdict === "worse" ? txt : ""), true);
    }
    await press(q, "hb-report-fresh");
    await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
  } else await press(q, "hb-report-keep");
  if (wrongFirst) {
    await press(q, "hb-report-watch-every-drawing");
    check("L8 report · a watch-out the grid does not show is refused (Save stays off)", await off(q, "hb-report-save"), true);
    await press(q, "hb-report-watch-every-drawing");
  }
  const cell = q.locator('[data-testid^="hb-report-watch-cell"]');
  await press(q, "hb-report-watch-small-tray");
  if (await cell.count()) { await cell.first().click(); await q.waitForTimeout(150); }
  else await press(q, "hb-report-watch-no-else");
  await press(q, "hb-report-save");
}
async function reportFix(q, { wrongFirst = false } = {}) {
  if (wrongFirst) check("L8 fix · the pooled report cannot be rebuilt as it is", await off(q, "hb-fix-rebuild"), true);
  await press(q, "hb-fix-keep-A");
  if (wrongFirst) check("L8 fix · two copies of run B are refused as double counting", /counts the same nine drawings twice/.test(await q.locator(".hb-board").innerText()), true);
  await press(q, "hb-fix-keep-B2");
  await press(q, "hb-fix-rebuild");
  if (wrongFirst) {
    await press(q, "hb-fix-claim-pooled");
    check("L8 fix · the old pooled total is refused", (await doors(q)).board, false);
  }
  await press(q, "hb-fix-claim-exact");
}

/** Every question of a quiz step: a wrong option first, then the key. */
async function quiz(p, lesson, stepId) {
  const t = lessonJson(lesson).tasks.find((x) => x.id === stepId);
  await step(p, stepId);
  let qn = 0;
  for (const b of t.theory.beats.filter((x) => x.type === "question")) {
    qn++;
    const wrong = b.options.find((o) => !o.correct), right = b.options.find((o) => o.correct);
    await p.getByRole("button", { name: wrong.label, exact: true }).first().click({ timeout: 6000 });
    await p.waitForTimeout(350);
    const body = await p.locator("main").innerText();
    check(`${lesson.replace("blip-", "")} ${stepId} Q${qn} · wrong pick shows its own feedback`, body.includes(wrong.feedback.slice(0, 40)), true);
    if (qn === 1) await shot(p, lesson, stepId, "q1-wrong");
    await p.getByRole("button", { name: right.label, exact: true }).first().click({ timeout: 6000 });
    await p.waitForTimeout(350);
    check(`${lesson.replace("blip-", "")} ${stepId} Q${qn} · key accepted with its feedback`, (await p.locator("main").innerText()).includes(right.feedback.slice(0, 40)), true);
    const next = p.getByRole("button", { name: /Next question/ }).first();
    if (await next.count()) { await next.click(); await p.waitForTimeout(350); }
  }
  // The quiz's own "Next →" is what completes the step (markTaskComplete).
  await p.locator("main").getByRole("button", { name: "Next →", exact: true }).first().click({ timeout: 5000 });
  await p.waitForTimeout(600);
  return qn;
}

process.on("unhandledRejection", async (e) => {
  console.log("\nSTOPPED:", String(e?.message ?? e).split("\n")[0]);
  for (const pg of browser.contexts().flatMap((c) => c.pages())) {
    console.log("BOARD TEXT:", (await pg.locator(".hb-board").first().innerText().catch(() => "(none)")).slice(0, 1200));
    await pg.screenshot({ path: join(OUT, "STOPPED.png") }).catch(() => {});
  }
  process.exit(1);
});

// ONLY_FORWARD=1 runs only pass 5 (iteration); evidence = full run.
if (!process.env.ONLY_FORWARD) {
// ══ PASS 1 · 1366x768, mouse: play everything ══════════════════════════════
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const p = await newPage(ctx);

// ── L1 ──
await open(p, "blip-l1-hatch");
await board(p, "lab-hatch");
await shot(p, "blip-l1-hatch", "lab-hatch", "look");
await press(p, "hb-guess-rocket"); await press(p, "hb-ask");
await shot(p, "blip-l1-hatch", "lab-hatch", "do-answer");
await press(p, "hb-add-rocket"); await press(p, "hb-lab-teach"); await press(p, "hb-ask-again");
check("L1 lab · both runs saved, both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l1-hatch", "lab-hatch", "check-saved");

await board(p, "fix-the-name");
await press(p, "hb-show-nearest");
await press(p, "hb-name-fix1-rocket-1-robot");
await press(p, "hb-fix-teach"); await press(p, "hb-fix-rerun");
check("L1 repair · renaming a right card is caught", /no longer fits/.test(await p.locator(".hb-note").last().innerText()), true);
check("L1 repair · and the step stays locked", await doors(p), { board: false, rail: false });
await shot(p, "blip-l1-hatch", "fix-the-name", "wrong-rename");
await press(p, "hb-name-fix1-rocket-1-rocket"); await press(p, "hb-name-fix1-rocket-2-rocket");
await press(p, "hb-fix-teach"); await press(p, "hb-fix-rerun");
check("L1 repair · fixed, taught, rechecked: both doors open", await doors(p), { board: true, rail: true });
check("L1 repair · saved view shows the wrong teaching card and corrected name", /changed from/.test(await text(p, "hb-label-fix-saved-evidence")), true);
await shot(p, "blip-l1-hatch", "fix-the-name", "check-saved");

await board(p, "my-hatch");
await shot(p, "blip-l1-hatch", "my-hatch", "look-empty");
await draw(p, "hb-teach-pad", "rocket"); await press(p, "hb-teach-name-rocket"); await press(p, "hb-add");
await draw(p, "hb-teach-pad", "robot"); await press(p, "hb-teach-name-robot"); await press(p, "hb-add");
await press(p, "hb-teach");
check("L1 mine · version 1 saved", /version 1/.test(await text(p, "hb-version")), true);
await draw(p, "hb-test-pad", "rocket", 0.04); await press(p, "hb-test-name-rocket"); await press(p, "hb-ask-mine");
await judgeAll(p, { wrongFirst: true });
await shot(p, "blip-l1-hatch", "my-hatch", "judging");
await press(p, "hb-save-run");
check("L1 mine · checked prediction saved, both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l1-hatch", "my-hatch", "check-saved");
// an untaught change re-locks BOTH doors (review P1)
await press(p, "hb-add-another");
await draw(p, "hb-teach-pad", "robot", 0.05); await press(p, "hb-teach-name-robot"); await press(p, "hb-add");
check("L1 mine · a new untaught card locks both doors", await doors(p), { board: false, rail: false });
await shot(p, "blip-l1-hatch", "my-hatch", "changed-locked");
await press(p, "hb-teach");
await judgeAll(p); await press(p, "hb-save-run");
check("L1 mine · taught and rechecked: both doors open again", await doors(p), { board: true, rail: true });
const ledgerHash = async () => p.evaluate(() => { const s = localStorage.getItem("class-lab-v1") ?? ""; const h = JSON.parse(s).state.projects["blip-l1-hatch"]?.hatch; const str = JSON.stringify(h); let x = 0x811c9dc5; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16); });
await p.waitForTimeout(700); // the store writes behind a 400ms throttle (store.ts createThrottledStorage)
const before = await ledgerHash();
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForFunction(() => typeof window.__selectTask === "function");
await p.waitForTimeout(1200);
await board(p, "my-hatch");
check("L1 reload · ledger identical after reload", await ledgerHash(), before);
check("L1 reload · still done, both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l1-hatch", "my-hatch", "after-reload");
note(`L1 ledger hash ${before}`);
const q1 = (await quiz(p, "blip-l1-hatch", "crew-check")) + (await quiz(p, "blip-l1-hatch", "big-check"));

// ── historical credit vs current validity (review of 998bc29e, item 4) ──
// A rail row starts with ✓ only when the step counts as done NOW.
const railDone = async (title) => p.evaluate((t) => [...document.querySelectorAll("button")].some((b) => b.innerText.includes(t) && /^\s*✓/.test(b.innerText)), title);
const revs = async () => p.evaluate(() => { const st = JSON.parse(localStorage.getItem("class-lab-v1")).state.projects["blip-l1-hatch"]; return { done: st.completedTaskIds.includes("big-check"), xp: (st.xpAwardedTaskIds ?? []).includes("big-check"), rev: st.taskRevisions?.["big-check"] ?? null }; });
check("revision · finishing the rewritten quiz records its revision", await revs(), { done: true, xp: true, rev: "hatch-2026-10" });
// Simulate a child who finished the OLD big-check: completion + XP, no revision.
await p.goto(`${ORIGIN}/tiny/blip/crate-found.jpg`);
// Their saved picks sit under the plain key (the old questions), so move this
// run's answers there: they must stay as history and must NOT lock the rewrite.
await p.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("class-lab-v1")); delete raw.state.projects["blip-l1-hatch"].taskRevisions["big-check"]; localStorage.setItem("class-lab-v1", JSON.stringify(raw));
  const q = JSON.parse(localStorage.getItem("classlab.quiz.v1") ?? "{}");
  for (const k of Object.keys(q)) if (k.startsWith("blip-l1-hatch::big-check@")) { q[k.replace(/@[^:]+/, "")] = q[k]; delete q[k]; }
  localStorage.setItem("classlab.quiz.v1", JSON.stringify(q));
});
const oldPicks = async () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("classlab.quiz.v1"))).filter((k) => k.startsWith("blip-l1-hatch::big-check::")).length);
await open(p, "blip-l1-hatch");
await step(p, "big-check");
const oldDone = await revs();
check("revision · an old completion keeps its record and XP", { done: oldDone.done, xp: oldDone.xp }, { done: true, xp: true });
check("revision · but does not count as done for the rewritten quiz", await railDone("Ready to Explain"), false);
check("revision · the old questions' picks are still saved as history", await oldPicks(), 5);
check("revision · the rewritten questions open unanswered", await p.locator("main button[disabled]").filter({ hasText: /Whether/ }).count(), 0);
await shot(p, "blip-l1-hatch", "big-check", "old-credit-not-current");
await quiz(p, "blip-l1-hatch", "big-check");
check("revision · answering the rewritten quiz makes it current again", await revs(), { done: true, xp: true, rev: "hatch-2026-10" });
check("revision · and the old picks are still there afterwards", await oldPicks(), 5);
check("revision · and the rail shows it done", await railDone("Ready to Explain"), true);

// ── L2 ──
await open(p, "blip-l2-feed-it");
await board(p, "lab-queue");
await press(p, "hb-q-0-rocket");
check("L2 queue · a name by position is marked", await tid(p, "hb-q-0-rocket").getAttribute("data-verdict"), "wrong");
await shot(p, "blip-l2-feed-it", "lab-queue", "wrong-pick");
for (const id of ["hb-q-0-robot", "hb-q-1-donut", "hb-q-2-aside", "hb-q-3-rocket"]) await press(p, id);
check("L2 queue · saved, both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l2-feed-it", "lab-queue", "check-saved");

await board(p, "find-the-copy");
await p.locator('[data-testid="hb-dup-shelf"] [data-card="dup2-robot-a"]').click();
await p.locator('[data-testid="hb-dup-shelf"] [data-card="dup2-robot-c"]').click();
await press(p, "hb-compare");
check("L2 copy · two different drawings are told apart", /different drawings/.test(await p.locator(".hb-board").innerText()), true);
await p.locator('[data-testid="hb-dup-shelf"] [data-card="dup2-robot-a"]').click();
await p.locator('[data-testid="hb-dup-shelf"] [data-card="dup2-robot-b"]').click();
await press(p, "hb-compare"); await press(p, "hb-remove-1");
await press(p, "hb-claim-4");
check("L2 copy · the wrong count is marked and blocks the retest", { v: await tid(p, "hb-claim-4").getAttribute("data-verdict"), off: await off(p, "hb-retest") }, { v: "wrong", off: true });
await shot(p, "blip-l2-feed-it", "find-the-copy", "wrong-claim");
await press(p, "hb-claim-3"); await press(p, "hb-retest");
check("L2 copy · saved, both doors open", await doors(p), { board: true, rail: true });
check("L2 copy · saved view keeps the duplicate and before/after evidence", { cards: await tid(p, "hb-dup-saved-evidence").locator(".hb-card").count(), sides: await p.locator(".hb-board .hb-compare .hb-side").count() }, { cards: 2, sides: 2 });
await shot(p, "blip-l2-feed-it", "find-the-copy", "check-saved");

await board(p, "my-collection");
check("L2 grow · Lesson 1's cards are carried in", (await p.locator('[data-testid="hb-my-shelf"] .hb-card').count()) >= 3, true);
await shot(p, "blip-l2-feed-it", "my-collection", "look-carried");
await draw(p, "hb-teach-pad", "donut"); await press(p, "hb-teach-name-donut"); await press(p, "hb-keep");
await tid(p, "hb-reason-kind").click();
await press(p, "hb-crew-open-crew2-donut"); await press(p, "hb-crew-name-crew2-donut-donut");
await p.getByRole("button", { name: "Keep: It is clear" }).click();
await press(p, "hb-crew-open-crew2-unclear"); await press(p, "hb-crew-aside-unclear");
await draw(p, "hb-teach-pad", "rocket", 0.06); await press(p, "hb-teach-name-rocket"); await press(p, "hb-keep");
await tid(p, "hb-reason-style").click();
check("L2 grow · untaught, the step is still locked", await doors(p), { board: false, rail: false });
await press(p, "hb-teach");
check("L2 grow · taught: both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l2-feed-it", "my-collection", "check-saved");
const q2 = (await quiz(p, "blip-l2-feed-it", "crew-check")) + (await quiz(p, "blip-l2-feed-it", "big-check"));

// ── L3 ──
await open(p, "blip-l3-train-test");
await board(p, "fair-test");
check("L3 fair · cannot seal an incomplete set", await off(p, "hb-seal"), true);
await draw(p, "hb-reserve-pad", "rocket", 0.2); await press(p, "hb-reserve-name-rocket"); await press(p, "hb-reserve");
await p.locator('[data-testid="hb-reserved"] .hb-card').first().click(); await press(p, "hb-reserved-remove");
check("L3 fair · a reserved drawing can be taken out again", await p.locator('[data-testid="hb-reserved"] .hb-card').count(), 0);
let v = 0.02;
for (const k of ["rocket", "rocket", "robot", "robot", "donut", "donut"]) {
  await draw(p, "hb-reserve-pad", k, (v += 0.03)); await press(p, `hb-reserve-name-${k}`); await press(p, "hb-reserve");
}
await press(p, "hb-seal");
check("L3 fair · Run waits for a prediction", await off(p, "hb-run-btn"), true);
await press(p, "hb-guess-5"); await press(p, "hb-run-btn");
await judgeAll(p, { wrongFirst: true, unclearRow: 3 });
await shot(p, "blip-l3-train-test", "fair-test", "judging");
await press(p, "hb-save-run");
const rep = await text(p, "hb-report");
check("L3 fair · the unclear row is outside the denominator", /out of 5 matched · 1 not sure/.test(rep), true);
check("L3 fair · saved, both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l3-train-test", "fair-test", "check-report");

await board(p, "two-versions");
if (await tid(p, "hb-keep-unchanged").count()) {
  note("every scored drawing matched: keep-unchanged path");
  await press(p, "hb-keep-unchanged");
} else {
  note("a miss: weakness path");
  const weakText = await tid(p, "hb-weak").innerText();
  const kind = (/It is (\w+)/.exec(weakText)?.[1] ?? "Robot").toLowerCase();
  note(`weakness: ${weakText.replace(/\n/g, " ")}`);
  await press(p, "hb-weak");
  await draw(p, "hb-teach-pad", kind, 0.09); await press(p, `hb-teach-name-${kind}`); await press(p, "hb-add"); await press(p, "hb-teach");
}
await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
await press(p, "hb-control-0");
await draw(p, "hb-fresh-pad", "rocket", 0.05); await press(p, "hb-fresh-name-rocket"); await press(p, "hb-fresh-add");
check("L3 fresh · a twin of an earlier test drawing is refused at the pad", /already tested this exact drawing/.test(await tid(p, "hb-fresh").innerText()), true);
await shot(p, "blip-l3-train-test", "two-versions", "fresh-twin-refused");
await p.getByRole("button", { name: /Clear/ }).last().click();
for (const [k, w] of [["rocket", 0.13], ["robot", 0.15], ["donut", 0.11]]) {
  await draw(p, "hb-fresh-pad", k, w); await press(p, `hb-fresh-name-${k}`); await press(p, "hb-fresh-add");
}
await press(p, "hb-fresh-seal"); await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
check("L3 versions · completed comparison opens at its beginning", await p.locator(".hb-body").first().evaluate((el) => el.scrollTop), 0);
const claims = await p.locator('[data-testid="hb-report"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-claim")));
note("report claims:", claims.join(", "));
check("L3 versions · control, both runs and a fresh check: both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l3-train-test", "two-versions", "check-saved");

await board(p, "fix-the-report");
await press(p, "hb-show-hidden"); await press(p, "hb-honest-4-out-of-4");
check("L3 report · '4 out of 4' is refused", await off(p, "hb-honest-ok"), true);
await shot(p, "blip-l3-train-test", "fix-the-report", "wrong-total");
await press(p, "hb-honest-4-out-of-6"); await press(p, "hb-honest-ok");
await press(p, "hb-show-hidden"); await press(p, "hb-honest-4-out-of-6"); await press(p, "hb-honest-ok");
check("L3 report · both reports honest: both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l3-train-test", "fix-the-report", "check-saved");
const q3 = (await quiz(p, "blip-l3-train-test", "crew-check")) + (await quiz(p, "blip-l3-train-test", "big-check"));
check("quizzes · every question of L1-L3 answered wrong then right", q1 + q2 + q3, 24);

// ── revisit L1 after L2 + L3 (later lessons must not re-lock it) ──
await open(p, "blip-l1-hatch");
await board(p, "my-hatch");
check("L1 revisit · still done after L2 and L3 taught newer versions", await doors(p), { board: true, rail: true });
await shot(p, "blip-l1-hatch", "my-hatch", "revisit-after-l3");

// ══ ROUND 2 (Codex R2-01 / R2-02): revisit and retrain, real controls only ══
// Nothing below writes completion. Learner actions are clicks and drawings;
// the one storage edit (C) recreates a record shape older code saved.
const state = async () => p.evaluate(() => JSON.parse(localStorage.getItem("class-lab-v1")).state);
const xpNow = async () => (await state()).profile.xp;
const shelfN = async () => p.locator('[data-testid="hb-my-shelf"] .hb-card').count();
const versionN = async () => Number(/version (\d+)/.exec(await text(p, "hb-version"))?.[1] ?? 0);

// A · return to L1 after L3: add a card, Teach, Teach again.
const xpA = await xpNow(), cardsA = await shelfN(), vA = await versionN();
await press(p, "hb-add-another");
await draw(p, "hb-teach-pad", "rocket", 0.17); await press(p, "hb-teach-name-rocket"); await press(p, "hb-add");
check("R2 L1 revisit · a new card locks both doors", await doors(p), { board: false, rail: false });
await press(p, "hb-teach");
check("R2 L1 revisit · Teach keeps every later lesson's card and adds one version", { cards: await shelfN(), v: await versionN() }, { cards: cardsA + 1, v: vA + 1 });
await judgeAll(p); await press(p, "hb-save-run");
check("R2 L1 revisit · taught and rechecked: validity recovers", await doors(p), { board: true, rail: true });
await press(p, "hb-teach");
check("R2 L1 revisit · a repeat Teach keeps the same version", { v: await versionN(), msg: /keeps the same version/.test(await tid(p, "hb-teach").evaluate((el) => (el.closest("[data-band-action]") ? document.querySelector(".lab-band-status") : el.parentElement).innerText)) }, { v: vA + 1, msg: true });
check("R2 L1 revisit · still open after the repeat Teach", await doors(p), { board: true, rail: true });
check("R2 L1 revisit · no XP paid again for finished steps", await xpNow(), xpA);
await shot(p, "blip-l1-hatch", "my-hatch", "r2-revisit-retaught");

// B · L3's comparison was made on the old version: it must be made again.
const xpB = await xpNow();
await open(p, "blip-l3-train-test");
await board(p, "two-versions");
check("R2 L3 · old comparison evidence is refused after the L1 change", await doors(p), { board: false, rail: false });
check("R2 L3 · the old control is not shown as current", await p.locator(".hb-badge", { hasText: "control: matched in both" }).count(), 0);
await shot(p, "blip-l3-train-test", "two-versions", "r2-evidence-refused");
await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
check("R2 L3 · rerun on the new version asks for a NEW control", { control: await tid(p, "hb-control-0").count() > 0 || await tid(p, "hb-control-none").count() > 0, done: (await doors(p)).board }, { control: true, done: false });
if (await tid(p, "hb-control-0").count()) await press(p, "hb-control-0"); else await press(p, "hb-control-none");
check("R2 L3 · the old fresh tray is not offered again (it informed a Teach)", { run: await p.getByText("Run the fresh check").count(), draw: await tid(p, "hb-fresh-pad").count() }, { run: 0, draw: 1 });
for (const [k, w] of [["rocket", 0.21], ["robot", 0.19], ["donut", 0.07]]) {
  await draw(p, "hb-fresh-pad", k, w); await press(p, `hb-fresh-name-${k}`); await press(p, "hb-fresh-add");
}
await press(p, "hb-fresh-seal"); await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
check("R2 L3 · new comparison, new control, new fresh check: both doors open", await doors(p), { board: true, rail: true });
const claimsB = await p.locator('[data-testid="hb-report"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-claim")));
check("R2 L3 · the new fresh check is reported as fresh", claimsB[claimsB.length - 1], "fresh");
check("R2 L3 · no XP paid again for redoing a finished step", await xpNow(), xpB);
await p.waitForTimeout(700); // the store writes behind a 400ms throttle
const runsL3 = (await state()).projects["blip-l3-train-test"].hatch.runs.length;
note(`L3 runs on record: ${runsL3} (fair test, before/after, fresh, and the redo's after + fresh)`);
check("R2 L3 · historical runs are kept", runsL3, 5);
await shot(p, "blip-l3-train-test", "two-versions", "r2-redone");

// C · a record saved before R2-02 had no model/test-set/run binding.
// Recreate that shape for this lesson's keep/control facts, then reload.
const xpC = await xpNow();
await p.waitForTimeout(700);
await p.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("class-lab-v1"));
  for (const l of raw.state.projects["blip-l3-train-test"].hatch.labs) {
    if (l.taskId === "two-versions" && (l.kind === "control" || l.kind === "keep-unchanged")) {
      for (const k of ["modelId", "testSetId", "baseRunId", "runId"]) delete l.data[k];
    }
  }
  localStorage.setItem("class-lab-v1", JSON.stringify(raw));
});
await open(p, "blip-l3-train-test");
await board(p, "two-versions");
check("R2 old record · an unbound control is history: the decision is asked again", { doors: await doors(p), ask: await tid(p, "hb-control-0").count() + await tid(p, "hb-control-none").count() > 0 }, { doors: { board: false, rail: false }, ask: true });
check("R2 old record · the step stays in the completion record", (await state()).projects["blip-l3-train-test"].completedTaskIds.includes("two-versions"), true);
await shot(p, "blip-l3-train-test", "two-versions", "r2-old-unbound-control");
if (await tid(p, "hb-control-0").count()) await press(p, "hb-control-0"); else await press(p, "hb-control-none");
check("R2 old record · one new control decision reopens it", await doors(p), { board: true, rail: true });
check("R2 old record · XP unchanged", await xpNow(), xpC);

// ── L4 New Eyes (batch 3) ──
const L4P = "blip-l4-new-eyes";
await open(p, L4P);
await board(p, "other-hands");
check("L4 other hands · nothing saved yet: both doors closed", await doors(p), { board: false, rail: false });
await shot(p, L4P, "other-hands", "look");
await press(p, "hb-oh-artist-partner-1");
await draw(p, "hb-oh-pad", "rocket", 0.23); await press(p, "hb-oh-name-rocket"); await press(p, "hb-oh-reserve");
await draw(p, "hb-oh-pad", "rocket", 0.25); await press(p, "hb-oh-name-rocket"); await press(p, "hb-oh-reserve");
check("L4 other hands · one of each: a second rocket is refused", /One of each/.test(await p.locator(".hb-board").innerText()), true);
await p.getByRole("button", { name: /Clear/ }).last().click();
await draw(p, "hb-oh-pad", "robot", 0.34); await press(p, "hb-oh-name-robot"); await press(p, "hb-oh-reserve");
await draw(p, "hb-oh-pad", "donut", 0.36); await press(p, "hb-oh-name-donut"); await press(p, "hb-oh-reserve");
await press(p, "hb-oh-seal");
await press(p, "hb-guess-2"); await press(p, "hb-run-btn");
await judgeAll(p, { wrongFirst: true });
await shot(p, L4P, "other-hands", "judging");
await press(p, "hb-save-run");
check("L4 other hands · saved: both doors open", await doors(p), { board: true, rail: true });
check("L4 other hands · the report names whose drawings they were", /Partner 1/.test(await text(p, "hb-report")), true);
await p.waitForTimeout(700);
check("L4 other hands · every test card carries the pseudonym, no real name", await p.evaluate(() => JSON.parse(localStorage.getItem("class-lab-v1")).state.projects["blip-l4-new-eyes"].hatch.cards.filter((c) => c.intent === "test").map((c) => c.artist)), ["partner-1", "partner-1", "partner-1"]);
await shot(p, L4P, "other-hands", "check-saved");

await board(p, "new-artist-claim");
for (const i of [0, 1, 2]) await press(p, `hb-prov-open-${i}`);
await press(p, "hb-prov-pick-0");
check("L4 provenance · a drawing by the new artist is not the leak", /drawn by the new artist/.test(await p.locator(".hb-board").innerText()), true);
await shot(p, L4P, "new-artist-claim", "wrong-pick");
await press(p, "hb-prov-pick-1"); await press(p, "hb-prov-replace"); await press(p, "hb-prov-rerun");
await press(p, "hb-prov-claim-keep");
check("L4 provenance · keeping the old score is refused", { board: (await doors(p)).board, why: /not a new artist's drawing/.test(await p.locator(".hb-board").innerText()) }, { board: false, why: true });
await press(p, "hb-prov-claim-honest");
check("L4 provenance · honest claim saved: both doors open, score 2 to 1 of 3", { doors: await doors(p), score: /from 2 of 3 to 1 of 3/.test(await p.locator(".hb-board").innerText()) }, { doors: { board: true, rail: true }, score: true });
check("L4 provenance · saved view keeps original, crop, and both test rows", { source: await tid(p, "hb-prov-saved-evidence").count(), rows: await p.locator(".hb-board .hb-side .hb-runrow").count() }, { source: 1, rows: 6 });
await shot(p, L4P, "new-artist-claim", "check-saved");

await board(p, "my-variety");
if (await tid(p, "hb-vf-weak").count()) {
  const weakText = await tid(p, "hb-vf-weak").innerText();
  const kind = (/It is (\w+)/.exec(weakText)?.[1] ?? "Robot").toLowerCase();
  note(`L4 variety: a miss, ${weakText.replace(/\n/g, " ")}`);
  await press(p, "hb-vf-weak");
  await draw(p, "hb-teach-pad", kind, 0.27); await press(p, `hb-teach-name-${kind}`); await press(p, "hb-add"); await press(p, "hb-teach");
  await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
  check("L4 variety · the same drawings rerun: not done without a control and a fresh check", (await doors(p)).board, false);
  if (await tid(p, "hb-vf-control-0").count()) await press(p, "hb-vf-control-0");
  else if (await tid(p, "hb-vf-control-1").count()) await press(p, "hb-vf-control-1");
  else if (await tid(p, "hb-vf-control-2").count()) await press(p, "hb-vf-control-2");
  else await press(p, "hb-vf-control-none");
  await press(p, "hb-vf-fresh-artist-partner-2");
  for (const [k, w] of [["rocket", 0.29], ["robot", 0.31], ["donut", 0.24]]) { await draw(p, "hb-vf-fresh-pad", k, w); await press(p, `hb-vf-fresh-name-${k}`); await press(p, "hb-vf-fresh-reserve"); }
  await press(p, "hb-vf-fresh-seal"); await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
} else {
  note("L4 variety: nothing missed, keep path");
  await press(p, "hb-vf-why-0");
}
check("L4 variety · saved: both doors open", await doors(p), { board: true, rail: true });
await shot(p, L4P, "my-variety", "check-saved");
const q4 = (await quiz(p, L4P, "crew-check")) + (await quiz(p, L4P, "big-check"));
check("L4 quizzes · every question answered wrong then right", q4, 8);
await step(p, "what-we-learned"); await p.waitForTimeout(500);
await p.locator("main").locator("button", { hasText: /^Next →$/ }).first().click(); await p.waitForTimeout(600);
check("L4 recap · the evidence names whose drawings were tested", /Partner 1/.test(await p.locator("main").innerText()), true);
await shot(p, L4P, "what-we-learned", "evidence");

// ── L5 Break and Repair (batch 3) ──
const L5P = "blip-l5-break-it";
const myHatchNow = async () => p.evaluate(() => { const st = JSON.parse(localStorage.getItem("class-lab-v1")).state.projects; return Object.values(st).flatMap((x) => x.hatch?.models ?? []).map((m) => m.id).sort().join(","); });
await p.waitForTimeout(700);
const modelsBefore = await myHatchNow();
await open(p, L5P);
await board(p, "sandbox-sabotage");
check("L5 sabotage · nothing saved yet: both doors closed", await doors(p), { board: false, rail: false });
await press(p, "hb-sab-copy");
await p.locator('[data-testid="hb-sab-shelf"] .hb-card').first().click();
const toBtn = p.locator('[data-testid^="hb-sab-to-"]').first();
await toBtn.click();
await press(p, "hb-sab-guess-0");
await shot(p, L5P, "sandbox-sabotage", "predicting");
await press(p, "hb-sab-run");
check("L5 sabotage · before/after saved: both doors open", await doors(p), { board: true, rail: true });
note(`L5 sabotage: ${(await text(p, "hb-sab-result")).split("\n")[0]}`);
await shot(p, L5P, "sandbox-sabotage", "check-saved");
await p.waitForTimeout(700);
check("L5 sabotage · My Hatch has no new model: only the copy changed", await myHatchNow(), modelsBefore);

await board(p, "junk-fault");
await press(p, "hb-junk-show");
await press(p, "hb-junk-rename");
check("L5 junk · renaming the junk to Rocket is refused, even though it would flip the answer", { board: (await doors(p)).board, why: /hides the problem/.test(await p.locator(".hb-board").innerText()) }, { board: false, why: true });
await shot(p, L5P, "junk-fault", "wrong-fix");
await press(p, "hb-junk-remove"); await press(p, "hb-junk-teach"); await press(p, "hb-junk-save");
check("L5 junk · junk out, check and control run: both doors open", await doors(p), { board: true, rail: true });
check("L5 junk · saved view keeps cause, before/after check and control", { cause: await tid(p, "hb-junk-saved-evidence").count(), rows: await p.locator(".hb-board .hb-side .hb-runrow").count(), result: /Same check: Rocket.*Same control: Robot/s.test(await p.locator(".hb-board").innerText()) }, { cause: 1, rows: 4, result: true });
await shot(p, L5P, "junk-fault", "check-saved");

await board(p, "sabotage-report");
await press(p, "hb-rep5-repair");
const whyIds = await p.locator('[data-testid^="hb-rep5-why-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
const wrongWhy = whyIds.find((id) => /tired|bad/.test(id));
await press(p, wrongWhy);
check("L5 report · a reason that does not fit the rows blocks Save", await off(p, "hb-rep5-save"), true);
await press(p, whyIds.find((id) => /travel|far/.test(id)));
await press(p, "hb-rep5-discard"); await press(p, "hb-rep5-watch-0");
await shot(p, L5P, "sabotage-report", "before-save");
await press(p, "hb-rep5-save");
check("L5 report · saved with three rows and an explicit copy decision: both doors open", await doors(p), { board: true, rail: true });
await p.waitForTimeout(700);
check("L5 report · My Hatch still has no new model after the whole lesson", await myHatchNow(), modelsBefore);
await shot(p, L5P, "sabotage-report", "check-saved");
const q5 = (await quiz(p, L5P, "crew-check")) + (await quiz(p, L5P, "big-check"));
check("L5 quizzes · every question answered wrong then right", q5, 8);
await step(p, "what-we-learned"); await p.waitForTimeout(500);
await p.locator("main").locator("button", { hasText: /^Next →$/ }).first().click(); await p.waitForTimeout(600);
check("L5 recap · the evidence says it was a PRACTICE copy", /Practice copy/.test(await p.locator("main").innerText()), true);
await shot(p, L5P, "what-we-learned", "evidence");

// ── L6 Who Is Missing? (batch 3) ──
const L6P = "blip-l6-unfair";
await open(p, L6P);
await board(p, "style-case");
check("L6 case · the groups are equal and the scores differ", /boxy robots: 2 out of 4 matched/.test(await text(p, "hb-case-groups")) && /round robots: 4 out of 4 matched/.test(await text(p, "hb-case-groups")), true);
await press(p, "hb-case-pick-round");
check("L6 case · the better-served style is not accepted", /that one did better/.test(await p.locator(".hb-board").innerText()), true);
await press(p, "hb-case-pick-boxy");
await press(p, "hb-case-add-round");
check("L6 case · adding to the biggest pile is refused", (await doors(p)).board, false);
await shot(p, L6P, "style-case", "wrong-add");
await press(p, "hb-case-add-boxy");
check("L6 case · weaker style + missing example: both doors open", await doors(p), { board: true, rail: true });
await shot(p, L6P, "style-case", "check-saved");

await board(p, "style-audit");
await press(p, "hb-audit-tray");
await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
const auditText = await text(p, "hb-audit-groups");
note(`L6 audit: ${auditText.split("\n")[0]}`);
if (await tid(p, "hb-teach-panel").count()) {
  const weakBoxy = /boxy robots did worse|Boxy robots did worse/i.test(await p.locator(".hb-board").innerText());
  await draw(p, "hb-teach-pad", "robot", weakBoxy ? 0.02 : 0.12); await press(p, "hb-teach-name-robot"); await press(p, "hb-add"); await press(p, "hb-teach");
  await press(p, "hb-run-btn"); await judgeAll(p); await press(p, "hb-save-run");
}
await press(p, "hb-audit-note-person");
check("L6 audit · a note about a person or everyone is refused", (await doors(p)).board, false);
await press(p, "hb-audit-note-these");
check("L6 audit · 'on these drawings' saved: both doors open", await doors(p), { board: true, rail: true });
await shot(p, L6P, "style-audit", "check-saved");

await board(p, "denominator-dashboard");
await press(p, "hb-dash-open");
await press(p, "hb-dash-first-equal");
check("L6 dashboard · 'equally good' from matched counts alone is refused", /not the same as two right out of four/.test(await p.locator(".hb-board").innerText()), true);
await shot(p, L6P, "denominator-dashboard", "wrong-conclusion");
await press(p, "hb-dash-first-not-equal"); await press(p, "hb-dash-recheck");
await press(p, "hb-dash-second-always");
check("L6 dashboard · 'always' from eight drawings is refused", (await doors(p)).board, false);
await press(p, "hb-dash-second-honest");
check("L6 dashboard · honest equal-group conclusion saved: both doors open", await doors(p), { board: true, rail: true });
check("L6 dashboard · saved view keeps old and fresh denominators", { old: await tid(p, "hb-dash-saved-shown").count(), fresh: await tid(p, "hb-dash-saved-fresh").count() }, { old: 1, fresh: 1 });
await shot(p, L6P, "denominator-dashboard", "check-saved");
const q6 = (await quiz(p, L6P, "crew-check")) + (await quiz(p, L6P, "big-check"));
check("L6 quizzes · every question answered wrong then right", q6, 8);
await step(p, "what-we-learned"); await p.waitForTimeout(500);
await p.locator("main").locator("button", { hasText: /^Next →$/ }).first().click(); await p.waitForTimeout(600);
check("L6 recap · the evidence gives each style's score on these drawings", /style tray: boxy \d of 3, round \d of 3/.test(await p.locator("main").innerText()), true);
await shot(p, L6P, "what-we-learned", "evidence");
// A fresh L7 learner already owns the L1–L6 work. Reuse this exact local
// checkpoint for focused story-to-recap forward walks of L7–L9.
await ctx.storageState({ path: join(OUT, "after-l6.json") });

// ── L7 Ghosts in Its Eyes (batch 4) ──
const L7P = "blip-l7-ghosts";
await open(p, L7P);
await board(p, "ghost-tray");
await ghostTray(p, { wrongFirst: true });
check("L7 belt · read, judged, reason saved: both doors open", await doors(p), { board: true, rail: true });
check("L7 belt · saved cards, answers and nearest examples stay visible", await tid(p, "hb-ghost-saved-belt").count() === 1 && await p.locator('[data-testid="hb-ghost-saved-belt"] .hb-runrow').count() === 6 && await p.locator('[data-testid="hb-ghost-saved-belt"] .hb-near').count() >= 1, true);
await shot(p, L7P, "ghost-tray", "check-saved");
await board(p, "else-repair");
check("L7 else · before the repair the robot recheck reads Something Else", /says Something Else/.test(await p.locator(".hb-board").innerText()), true);
await elseRepair(p, { wrongFirst: true });
check("L7 else · labels repaired and both rechecks recorded: both doors open", await doors(p), { board: true, rail: true });
check("L7 else · saved moved cards and both before/after checks stay visible", await tid(p, "hb-else-saved-compare").count() === 1 && await p.locator('[data-testid="hb-else-saved-compare"] .hb-side').count() === 2, true);
await shot(p, L7P, "else-repair", "check-saved");
await board(p, "my-ghosts");
await myGhosts(p, { wrongFirst: true, addElse: true });
check("L7 my ghosts · journal, Something Else version and a limit: both doors open", await doors(p), { board: true, rail: true });
check("L7 my ghosts · the same visitor tray was run on both versions", await tid(p, "hb-ghosts-compare").count(), 1);
await shot(p, L7P, "my-ghosts", "check-saved");
const q7 = (await quiz(p, L7P, "crew-check")) + (await quiz(p, L7P, "big-check"));
check("L7 quizzes · every question answered wrong then right", q7, 8);
await step(p, "what-we-learned"); await p.waitForTimeout(500);
await p.locator("main").locator("button", { hasText: /^Next →$/ }).first().click(); await p.waitForTimeout(600);
check("L7 recap · the evidence reads the Ghost Journal and the limit", /Ghost Journal: \d+ wrong name/.test(await p.locator("main").innerText()) && /Limit: /.test(await p.locator("main").innerText()), true);
await shot(p, L7P, "what-we-learned", "evidence");

// ── L8 The Ghost Map (batch 4) ──
const L8P = "blip-l8-ghost-map";
await open(p, L8P);
await board(p, "grid-run");
const nOff8 = await gridRun(p, { wrongFirst: true });
note(`L8 map: ${nOff8} off-diagonal cell(s) opened`);
check("L8 map · run, every shaded number opened, one pattern explained: both doors open", await doors(p), { board: true, rail: true });
await shot(p, L8P, "grid-run", "check-saved");
await board(p, "my-report");
// Saved so a targeted run can replay the repair with a different crate.
await ctx.storageState({ path: join(OUT, "before-l8-report.json") });
await myReport(p, { wrongFirst: true, repair: true });
check("L8 report · saved for the current version: both doors open", await doors(p), { board: true, rail: true });
check("L8 report · the current report shows its grid and two watch-outs", (await tid(p, "hb-report-current").count()) === 1 && (await p.locator('[data-testid="hb-report-current"] .hb-watch li').count()) === 2, true);
await shot(p, L8P, "my-report", "check-saved");
await board(p, "grid-run");
check("L8 map · after the repair the first map is called history", /it is history now/.test(await p.locator(".hb-board").innerText()), true);
await board(p, "report-fix");
await reportFix(p, { wrongFirst: true });
check("L8 fix · one version, one run, exact total: both doors open", await doors(p), { board: true, rail: true });
check("L8 fix · saved version/run exclusions and before/after remain", await tid(p, "hb-fix-saved-runs").count() === 1 && await p.locator('[data-testid="hb-fix-saved-runs"] .hb-runrow').count() === 3, true);
await shot(p, L8P, "report-fix", "check-saved");
const q8 = (await quiz(p, L8P, "crew-check")) + (await quiz(p, L8P, "big-check"));
check("L8 quizzes · every question answered wrong then right", q8, 8);
await step(p, "what-we-learned"); await p.waitForTimeout(500);
await p.locator("main").locator("button", { hasText: /^Next →$/ }).first().click(); await p.waitForTimeout(600);
check("L8 recap · the evidence reads the current report and names its tray", /Report: version \d+ on (a fresh|the Ghost Map) tray, \d+ of \d+ matched\./.test((await p.locator("main").innerText()).replace(/\s+/g, " ")), true);
await shot(p, L8P, "what-we-learned", "evidence");

// ── L9 Drop Day, the Module 7 capstone (batch 4) ──
const L9P = "blip-l9-drop-day";
await open(p, L9P);
await board(p, "visitor-test");
await visitorTest(p, { partner: true });
check("L9 visitor · a partner's drawings run and judged: both doors open", await doors(p), { board: true, rail: true });
check("L9 visitor · the drawings were tested, not taught", /tested, not taught/.test(await p.locator(".hb-board").innerText()), true);
await shot(p, L9P, "visitor-test", "check-saved");
await board(p, "stale-exhibit");
await staleExhibit(p, { wrongFirst: true });
check("L9 stale · the displayed version's own result chosen: both doors open", await doors(p), { board: true, rail: true });
check("L9 stale · saved comparison and nine checked drawings remain", await tid(p, "hb-stale-saved-compare").count() === 1 && await p.locator('[data-testid="hb-stale-saved-compare"] .hb-minirow').count() === 9, true);
await shot(p, L9P, "stale-exhibit", "check-saved");
await board(p, "my-exhibit");
check("L9 exhibit · a visitor miss offers the change route", await tid(p, "hb-ex-change").count(), 1);
await myExhibit(p, { wrongFirst: true, change: true });
check("L9 exhibit · after the change the exhibit is reported on the exhibit tray and says it changed", /exhibit tray/.test(await text(p, "hb-exhibit-card")) && /changed: added two robot examples/.test(await text(p, "hb-exhibit-card")), true);
check("L9 exhibit · My Exhibit saved for the current version: both doors open", await doors(p), { board: true, rail: true });
check("L9 exhibit · the exhibit card shows the report, the visitor test and the limit", (await tid(p, "hb-exhibit-card").count()) === 1 && /Visitor test: .*Limit: /s.test(await text(p, "hb-exhibit-card")), true);
check("L9 exhibit · observation names a real item-level result, not an invented visitor quote", /Observation: In .*test, a drawing marked .* was named .* by version \d+\./.test(await text(p, "hb-exhibit-card")) && !/said:/.test(await text(p, "hb-exhibit-card")), true);
// 2026-10-13: the rerun of the SAME visitor drawings after the change is a
// repair check; it must not stand in for the visitor test.
check("L9 exhibit · after a change the visitor rerun is saved as a repair check, the visitor test keeps its first version",
  /Repair check: the same visitor drawings on version \d+: .*not a fresh test/.test(await text(p, "hb-exhibit-card")) && /Visitor test: Partner \d: .* on version \d+/.test(await text(p, "hb-exhibit-card")), true);
await shot(p, L9P, "my-exhibit", "check-saved");
const q9 = (await quiz(p, L9P, "crew-check")) + (await quiz(p, L9P, "big-check"));
check("L9 quizzes · every question answered wrong then right", q9, 8);
await step(p, "what-we-learned"); await p.waitForTimeout(500);
await p.locator("main").locator("button", { hasText: /^Next →$/ }).first().click(); await p.waitForTimeout(600);
check("L9 recap · the evidence reads My Exhibit", /My Exhibit: version \d+, \d+ of \d+ matched/.test(await p.locator("main").innerText()), true);
// Recap lines are SVG text wrapped to the card, so compare without whitespace.
const squash = (s) => s.replace(/\s+/g, "");
check("L9 recap · a partner's visitor test is named as a partner's, and the repair check keeps its provenance",
  squash(await p.locator("main").innerText()).includes("Visitortest:apartner'sdrawings") && squash(await p.locator("main").innerText()).includes("Repaircheck:thesamevisitordrawings"), true);
await shot(p, L9P, "what-we-learned", "evidence");

// ══ PASS 2 · replay every board at the other sizes (reload state) ══════════
const BOARDS = { "blip-l1-hatch": ["lab-hatch", "fix-the-name", "my-hatch"], "blip-l2-feed-it": ["lab-queue", "find-the-copy", "my-collection"], "blip-l3-train-test": ["fair-test", "two-versions", "fix-the-report"], "blip-l4-new-eyes": ["other-hands", "new-artist-claim", "my-variety"], "blip-l5-break-it": ["sandbox-sabotage", "junk-fault", "sabotage-report"], "blip-l6-unfair": ["style-case", "style-audit", "denominator-dashboard"], "blip-l7-ghosts": ["ghost-tray", "else-repair", "my-ghosts"], "blip-l8-ghost-map": ["grid-run", "my-report", "report-fix"], "blip-l9-drop-day": ["visitor-test", "stale-exhibit", "my-exhibit"] };
// SKIP_REPLAY=1 skips only this pass, for quick iteration; evidence runs use the full suite.
if (process.env.SKIP_REPLAY) note("SKIP_REPLAY: viewport replays NOT run");
for (const [w, h] of process.env.SKIP_REPLAY ? [] : [[1024, 768], [1180, 820], [900, 700]]) {
  vp = `${w}x${h}`;
  await p.setViewportSize({ width: w, height: h });
  for (const [lesson, steps] of Object.entries(BOARDS).filter(([id]) => !process.env.REPLAY_LESSONS || process.env.REPLAY_LESSONS.split(",").some((k) => id.startsWith(`blip-${k}-`)))) {
    await open(p, lesson);
    for (const s of steps) {
      await board(p, s);
      // Seen once (1024, L3 fair-test after a reload): the screenshot showed
      // the concept slide although the board had become visible. Never let a
      // DOM check stand in for what is on screen: re-check visibility right
      // before the shot, and say so if the board had to be reopened.
      await p.waitForTimeout(600);
      if (!(await tid(p, "hatch-stage").isVisible())) {
        note(`${vp} ${lesson}/${s}: board was replaced by the concept slide after it appeared; reopened`);
        await board(p, s);
      }
      const over = await p.locator(".hb-root").evaluate((r) => r.scrollWidth > r.clientWidth);
      const visible = await tid(p, "hatch-stage").isVisible() && await labTabActive(p);
      // A comparison board (L3 two-versions, L4 my-variety) binds its evidence
      // to the My Hatch version it compared. Once a later lesson teaches a new
      // version (L4 and L6 do in pass 1), the board reopens BY DESIGN and asks
      // for that version on the same drawings (R2-01/R2-02). Accept exactly
      // that, never a silent unsaved board.
      const saved = (await doors(p)).board;
      const boardText = await p.locator(".hb-board").innerText().catch(() => "");
      const reopened = !saved && (/Run (My Hatch )?version \d+ on the SAME/i.test(boardText)
        || (lesson === "blip-l8-ghost-map" && s === "my-report" && /Earlier reports \(history\)/.test(boardText) && /Repair check: version \d+ on the SAME Ghost Map tray/.test(boardText)));
      if (reopened) note(`${vp} ${lesson}/${s}: reopened for a newer My Hatch version (by design)`);
      check(`${vp} ${lesson.replace("blip-", "")}/${s} · saved state replays on screen (or reopens for a newer version), no sideways scroll`, { saved: saved || reopened, over, visible }, { saved: true, over: false, visible: true });
      if (lesson === "blip-l7-ghosts" && s === "my-ghosts" && reopened) {
        check(`${vp} L7 historical Ghost Journal · wrong names, reasons and limit remain`, {
          history: await tid(p, "hb-ghosts-history").count(),
          why: /Why:/.test(await text(p, "hb-ghosts-history")),
          limit: /Limit:/.test(await text(p, "hb-ghosts-history")),
        }, { history: 1, why: true, limit: true });
      }
      if (lesson === "blip-l8-ghost-map" && s === "my-report" && await tid(p, "hb-report-history").count()) {
        check(`${vp} L8 historical report · its grid and watch-outs remain available`, {
          grids: await tid(p, "hb-report-history").locator(".hb-grid-wrap").count(),
          watchOuts: await tid(p, "hb-report-history").locator(".hb-watch li").count(),
        }, { grids: 1, watchOuts: 2 });
        // Repair check first, then the fresh tray: never two run panels at once.
        check(`${vp} L8 reopened report · one run offered at a time`, { runPanels: await tid(p, "hb-run").count() }, { runPanels: 1 });
      }
      await shot(p, lesson, s, "replay");
    }
  }
}
await ctx.close();

// ══ PASS 3 · touch and keyboard, fresh profile, L1 ════════════════════════
vp = "1024x768"; input = "touch";
const tctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
const t = await newPage(tctx);
await open(t, "blip-l1-hatch");
await board(t, "lab-hatch");
await press(t, "hb-guess-robot"); await press(t, "hb-ask");
check("touch · tapping a choice works", /Lab Hatch said/.test(await t.locator(".hb-board").innerText()), true);
await board(t, "my-hatch");
await draw(t, "hb-teach-pad", "rocket", 0.03); await press(t, "hb-teach-name-rocket");
check("touch · a finger drawing enables Add", await tid(t, "hb-add").isEnabled(), true);
await press(t, "hb-add");
check("touch · the finger drawing is saved as a card", await t.locator('[data-testid="hb-my-shelf"] .hb-card').count(), 1);
await shot(t, "blip-l1-hatch", "my-hatch", "touch-card");
input = "keyboard";
await board(t, "lab-hatch");
const trybtn = t.getByRole("button", { name: /Try the experiment again/ });
if (await trybtn.count()) await trybtn.click();
await tid(t, "hb-guess-rocket").focus(); await t.keyboard.press("Space");
check("keyboard · Space on a focused choice selects it", await tid(t, "hb-guess-rocket").getAttribute("aria-pressed"), "true");
await tid(t, "hb-ask").focus(); await t.keyboard.press("Enter");
check("keyboard · Enter on Ask runs it", /Lab Hatch said/.test(await t.locator(".hb-board").innerText()), true);
await tid(t, "hb-add-rocket").focus(); await t.keyboard.press("Shift+Tab"); await t.keyboard.press("Tab");
// The platform draws focus as a 2px mauve box-shadow (index.css *:focus-visible).
check("keyboard · a focused board control shows the platform focus ring", await t.evaluate(() => { const cs = getComputedStyle(document.activeElement); return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2) || /rgba?\(/.test(cs.boxShadow); }), true);
await shot(t, "blip-l1-hatch", "lab-hatch", "keyboard");
await tctx.close();

// ══ PASS 4 · same version, nothing scorable (Codex R2-02), fresh profile ═══
// Every fair-test row is honestly "not sure": nothing can be a successful
// control, so the child keeps the version, reruns it, and RECORDS that no
// drawing matched both times instead of picking one.
vp = "1366x768"; input = "mouse";
const dctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const d = await newPage(dctx);
await open(d, "blip-l1-hatch");
await board(d, "my-hatch");
await draw(d, "hb-teach-pad", "rocket"); await press(d, "hb-teach-name-rocket"); await press(d, "hb-add");
await draw(d, "hb-teach-pad", "robot"); await press(d, "hb-teach-name-robot"); await press(d, "hb-add");
await press(d, "hb-teach");
await draw(d, "hb-test-pad", "rocket", 0.04); await press(d, "hb-test-name-rocket"); await press(d, "hb-ask-mine");
await judgeAll(d); await press(d, "hb-save-run");
await open(d, "blip-l3-train-test");
await board(d, "fair-test");
let w = 0.02;
for (const k of ["rocket", "rocket", "robot", "robot", "donut", "donut"]) {
  await draw(d, "hb-reserve-pad", k, (w += 0.03)); await press(d, `hb-reserve-name-${k}`); await press(d, "hb-reserve");
}
await press(d, "hb-seal"); await press(d, "hb-guess-3"); await press(d, "hb-run-btn");
await judgeAll(d, { allUnclear: true }); await press(d, "hb-save-run");
check("R2 unscored · a run with every row 'not sure' is saved honestly", /0 out of 0 matched · 6 not sure|6 not sure/.test(await text(d, "hb-report")), true);
await board(d, "two-versions");
check("R2 unscored · nothing scorable: keep-unchanged is offered, with its reason", { keep: await tid(d, "hb-keep-unchanged").count(), why: /could be scored/.test(await d.locator(".hb-board").innerText()) }, { keep: 1, why: true });
await press(d, "hb-keep-unchanged");
await press(d, "hb-run-btn"); await judgeAll(d); await press(d, "hb-save-run");
check("R2 unscored · same version rerun: no drawing can be picked as a control", { pick: await d.locator('[data-testid^="hb-control-"]:not([data-testid="hb-control-none"])').count(), none: await tid(d, "hb-control-none").count() }, { pick: 0, none: 1 });
const after = d.locator('[data-testid="hb-report"]').last();
check("R2 unscored · the same-version rerun is labelled a repeat, never 'Fresh test'", { repeat: await after.getAttribute("data-repeat"), fresh: /Fresh test/.test(await after.innerText()) }, { repeat: "true", fresh: false });
await shot(d, "blip-l3-train-test", "two-versions", "r2-none-matched");
await press(d, "hb-control-none");
for (const [k, x] of [["rocket", 0.14], ["robot", 0.16], ["donut", 0.12]]) {
  await draw(d, "hb-fresh-pad", k, x); await press(d, `hb-fresh-name-${k}`); await press(d, "hb-fresh-add");
}
await press(d, "hb-fresh-seal"); await press(d, "hb-run-btn"); await judgeAll(d); await press(d, "hb-save-run");
check("R2 unscored · recorded 'none matched' + fresh check: both doors open", await doors(d), { board: true, rail: true });
await d.waitForTimeout(700);
await d.reload({ waitUntil: "domcontentloaded" });
await d.waitForFunction(() => typeof window.__selectTask === "function");
await d.waitForTimeout(1200);
await board(d, "two-versions");
check("R2 unscored · the 'none matched' finding survives reload", { doors: await doors(d), none: await tid(d, "hb-control-none").count() }, { doors: { board: true, rail: true }, none: 0 });
await shot(d, "blip-l3-train-test", "two-versions", "r2-none-matched-reloaded");
await dctx.close();

} // end of passes 1-4 (skipped by ONLY_FORWARD)

// ══ PASS 5 · forward acceptance: story → every step → recap, child's controls only ══
// No __selectTask, no skip: the story plays, slides move on their own "Next →",
// boards open from "Train time!", quizzes are answered natively, and each
// finished board is left by its own "Next →" or the rail's "Next step",
// alternately. Desktop, then a landscape tablet with touch input.
const BOARD_ACT = {
  "blip-l1-hatch": {
    "lab-hatch": async (q) => { await press(q, "hb-guess-rocket"); await press(q, "hb-ask"); await press(q, "hb-add-rocket"); await press(q, "hb-lab-teach"); await press(q, "hb-ask-again"); },
    "fix-the-name": async (q) => { await press(q, "hb-show-nearest"); await press(q, "hb-name-fix1-rocket-2-rocket"); await press(q, "hb-fix-teach"); await press(q, "hb-fix-rerun"); },
    "my-hatch": async (q) => {
      await draw(q, "hb-teach-pad", "rocket"); await press(q, "hb-teach-name-rocket"); await press(q, "hb-add");
      await draw(q, "hb-teach-pad", "robot"); await press(q, "hb-teach-name-robot"); await press(q, "hb-add");
      await press(q, "hb-teach");
      await draw(q, "hb-test-pad", "rocket", 0.04); await press(q, "hb-test-name-rocket"); await press(q, "hb-ask-mine");
      await judgeAll(q); await press(q, "hb-save-run");
    },
  },
  "blip-l2-feed-it": {
    "lab-queue": async (q) => { for (const id of ["hb-q-0-robot", "hb-q-1-donut", "hb-q-2-aside", "hb-q-3-rocket"]) await press(q, id); },
    "find-the-copy": async (q) => {
      await q.locator('[data-testid="hb-dup-shelf"] [data-card="dup2-robot-a"]').click(); await q.locator('[data-testid="hb-dup-shelf"] [data-card="dup2-robot-b"]').click();
      await press(q, "hb-compare"); await press(q, "hb-remove-1"); await press(q, "hb-claim-3"); await press(q, "hb-retest");
    },
    "my-collection": async (q) => {
      await draw(q, "hb-teach-pad", "donut"); await press(q, "hb-teach-name-donut"); await press(q, "hb-keep"); await press(q, "hb-reason-kind");
      await press(q, "hb-crew-open-crew2-donut"); await press(q, "hb-crew-name-crew2-donut-donut"); await q.getByRole("button", { name: "Keep: It is clear" }).click();
      await press(q, "hb-crew-open-crew2-unclear"); await press(q, "hb-crew-aside-unclear");
      await draw(q, "hb-teach-pad", "rocket", 0.06); await press(q, "hb-teach-name-rocket"); await press(q, "hb-keep"); await press(q, "hb-reason-style");
      await draw(q, "hb-teach-pad", "robot", 0.07); await press(q, "hb-teach-name-robot"); await press(q, "hb-keep"); await press(q, "hb-reason-style");
      await bottomAndKeys(q, "blip-l2-feed-it", "my-collection");
      await press(q, "hb-teach");
    },
  },
  "blip-l4-new-eyes": {
    "other-hands": async (q) => {
      if (input === "touch") await press(q, "hb-oh-town");
      else {
        await press(q, "hb-oh-artist-partner-3");
        for (const [k, w] of [["rocket", 0.22], ["robot", 0.2], ["donut", 0.19]]) { await draw(q, "hb-oh-pad", k, w); await press(q, `hb-oh-name-${k}`); await press(q, "hb-oh-reserve"); }
        await press(q, "hb-oh-seal");
      }
      await press(q, "hb-guess-2"); await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
    },
    "new-artist-claim": async (q) => {
      for (const i of [0, 1, 2]) await press(q, `hb-prov-open-${i}`);
      await press(q, "hb-prov-pick-1"); await press(q, "hb-prov-replace"); await press(q, "hb-prov-rerun"); await press(q, "hb-prov-claim-honest");
    },
    "my-variety": async (q) => {
      if (!(await tid(q, "hb-vf-weak").count())) { await press(q, "hb-vf-why-0"); return; }
      const kind = (/It is (\w+)/.exec(await tid(q, "hb-vf-weak").innerText())?.[1] ?? "Robot").toLowerCase();
      await press(q, "hb-vf-weak"); await draw(q, "hb-teach-pad", kind, 0.26); await press(q, `hb-teach-name-${kind}`); await press(q, "hb-add"); await press(q, "hb-teach");
      await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
      const ctl = ["hb-vf-control-0", "hb-vf-control-1", "hb-vf-control-2"];
      let pickedCtl = false;
      for (const c of ctl) if (!pickedCtl && (await tid(q, c).count())) { await press(q, c); pickedCtl = true; }
      if (!pickedCtl) await press(q, "hb-vf-control-none");
      if (input === "touch") await press(q, "hb-vf-fresh-town");
      else {
        await press(q, "hb-vf-fresh-artist-partner-4");
        for (const [k, w] of [["rocket", 0.3], ["robot", 0.28], ["donut", 0.23]]) { await draw(q, "hb-vf-fresh-pad", k, w); await press(q, `hb-vf-fresh-name-${k}`); await press(q, "hb-vf-fresh-reserve"); }
        await press(q, "hb-vf-fresh-seal");
      }
      await bottomAndKeys(q, "blip-l4-new-eyes", "my-variety");
      await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
      // 2026-10-13: the prepared town set was titled "Fresh other-hands check"
      // and then qualified "not a fresh test". One truthful label now.
      const board = await q.locator(".hb-board").innerText();
      if (input === "touch") check("L4 variety · the town-set second check is labelled practice, never fresh",
        { practice: /More town-set drawings \(prepared practice, not a fresh test\)/.test(board), fresh: /Fresh other-hands check/.test(board) }, { practice: true, fresh: false });
      else check("L4 variety · a partner's new drawings are labelled a fresh other-hands check", /Fresh other-hands check/.test(board), true);
    },
  },
  "blip-l5-break-it": {
    "sandbox-sabotage": async (q) => {
      await press(q, "hb-sab-copy");
      const card = q.locator('[data-testid="hb-sab-shelf"] .hb-card').first();
      if (input === "touch") await card.tap(); else await card.click();
      const to = q.locator('[data-testid^="hb-sab-to-"]').first();
      if (input === "touch") await to.tap(); else await to.click();
      await press(q, "hb-sab-guess-none"); await press(q, "hb-sab-run");
    },
    "junk-fault": async (q) => { await press(q, "hb-junk-show"); await press(q, "hb-junk-remove"); await press(q, "hb-junk-teach"); await press(q, "hb-junk-save"); },
    "sabotage-report": async (q) => {
      await press(q, "hb-rep5-repair");
      const ok = (await q.locator('[data-testid^="hb-rep5-why-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")))).find((id) => /travel|far/.test(id));
      await press(q, ok); await press(q, "hb-rep5-keep"); await press(q, "hb-rep5-watch-2");
      await bottomAndKeys(q, "blip-l5-break-it", "sabotage-report");
      await press(q, "hb-rep5-save");
    },
  },
  "blip-l9-drop-day": {
    "visitor-test": async (q) => { await visitorTest(q, { partner: false }); },
    "stale-exhibit": async (q) => { await staleExhibit(q); },
    "my-exhibit": async (q) => { await myExhibit(q, { change: false }); },
  },
  "blip-l7-ghosts": {
    "ghost-tray": async (q) => { await ghostTray(q); },
    "else-repair": async (q) => { await elseRepair(q); },
    "my-ghosts": async (q) => { await myGhosts(q, { addElse: false }); },
  },
  "blip-l8-ghost-map": {
    "grid-run": async (q) => { await gridRun(q); },
    "my-report": async (q) => { await bottomAndKeys(q, "blip-l8-ghost-map", "my-report"); await myReport(q, { repair: false }); },
    "report-fix": async (q) => { await reportFix(q); },
  },
  "blip-l6-unfair": {
    "style-case": async (q) => { await press(q, "hb-case-pick-boxy"); await press(q, "hb-case-add-boxy"); },
    "style-audit": async (q) => {
      await press(q, "hb-audit-tray"); await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
      if (await tid(q, "hb-teach-panel").count()) {
        await draw(q, "hb-teach-pad", "robot", 0.05); await press(q, "hb-teach-name-robot"); await press(q, "hb-add"); await press(q, "hb-teach");
        await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
      }
      await bottomAndKeys(q, "blip-l6-unfair", "style-audit");
      await press(q, "hb-audit-note-these");
    },
    "denominator-dashboard": async (q) => {
      await press(q, "hb-dash-open"); await press(q, "hb-dash-first-not-equal"); await press(q, "hb-dash-recheck"); await press(q, "hb-dash-second-honest");
    },
  },
  "blip-l3-train-test": {
    "fair-test": async (q) => {
      let x = 0.02;
      for (const k of ["rocket", "rocket", "robot", "robot", "donut", "donut"]) { await draw(q, "hb-reserve-pad", k, (x += 0.03)); await press(q, `hb-reserve-name-${k}`); await press(q, "hb-reserve"); }
      await press(q, "hb-seal"); await press(q, "hb-guess-5"); await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
    },
    "two-versions": async (q) => {
      if (await tid(q, "hb-keep-unchanged").count()) await press(q, "hb-keep-unchanged");
      else {
        const kind = (/It is (\w+)/.exec(await tid(q, "hb-weak").innerText())?.[1] ?? "Robot").toLowerCase();
        await press(q, "hb-weak"); await draw(q, "hb-teach-pad", kind, 0.09); await press(q, `hb-teach-name-${kind}`); await press(q, "hb-add"); await press(q, "hb-teach");
      }
      await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
      await press(q, (await tid(q, "hb-control-0").count()) ? "hb-control-0" : "hb-control-none");
      for (const [k, x] of [["rocket", 0.13], ["robot", 0.15], ["donut", 0.11]]) { await draw(q, "hb-fresh-pad", k, x); await press(q, `hb-fresh-name-${k}`); await press(q, "hb-fresh-add"); }
      await press(q, "hb-fresh-seal");
      await bottomAndKeys(q, "blip-l3-train-test", "two-versions");
      await press(q, "hb-run-btn"); await judgeAll(q); await press(q, "hb-save-run");
    },
    "fix-the-report": async (q) => {
      await press(q, "hb-show-hidden"); await press(q, "hb-honest-4-out-of-6"); await press(q, "hb-honest-ok");
      await press(q, "hb-show-hidden"); await press(q, "hb-honest-4-out-of-6"); await press(q, "hb-honest-ok");
    },
  },
};
/** The board's bottommost enabled action must be reachable by keyboard and
 *  sit fully above the footer once focused; PageDown must scroll the body. */
async function bottomAndKeys(q, lesson, s) {
  const body = q.locator(".hb-body").first();
  await body.evaluate((b) => { b.scrollTop = 0; });
  const before = await body.evaluate((b) => b.scrollTop);
  await body.focus(); // a keyboard user reaches it with Tab: it is a focusable region
  await q.keyboard.press("PageDown"); await q.waitForTimeout(350);
  const scrollable = await body.evaluate((b) => b.scrollHeight > b.clientHeight + 4);
  const after = await body.evaluate((b) => b.scrollTop);
  check(`${vp} ${lesson.replace("blip-", "")}/${s} · PageDown scrolls a long board`, scrollable ? after > before : "fits", scrollable ? true : "fits");
  const last = body.locator("button:not([disabled])").last();
  if (!(await last.count())) {
    // The forward action now lives in the band, not the body. A keyboard child
    // must still reach it: Tab to the band's button exactly as the body loop
    // below does (G6-8 review of d272acf1: the old check only looked at it).
    const next = q.locator('[data-testid="lab-band-next"]:visible').first();
    if (await next.count()) {
      for (let i = 0; i < 80; i++) { if (await next.evaluate((el) => el === document.activeElement)) break; await q.keyboard.press("Tab"); }
      const reached = await next.evaluate((el) => el === document.activeElement);
      const clear = await next.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 1; });
      check(`${vp} ${lesson.replace("blip-", "")}/${s} · the band's forward action is reached by Tab and is fully visible`, { reached, clear }, { reached: true, clear: true });
    } else {
      // No live forward action on this screen (done, or waiting on a choice):
      // what is missing is said on screen (band hint, or the title-bar hint
      // when the empty band is hidden), and nothing needs reaching.
      const said = await q.evaluate(() => !!document.querySelector('[data-testid="lab-band-hint"], [data-testid="hb-title-hint"], [data-testid="lab-band-finish"], .lab-title-status'));
      check(`${vp} ${lesson.replace("blip-", "")}/${s} · no forward action yet, and the screen says what is next`, said, true);
    }
    await shot(q, lesson, s, "bottom-action-focused");
    return;
  }
  for (let i = 0; i < 60; i++) { if (await last.evaluate((el) => el === document.activeElement)) break; await q.keyboard.press("Tab"); }
  const reached = await last.evaluate((el) => el === document.activeElement);
  const clear = await q.evaluate(() => { const a = document.activeElement.getBoundingClientRect(); const f = document.querySelector(".hb-body").getBoundingClientRect(); return a.bottom <= f.bottom + 1 && a.top >= 0; });
  check(`${vp} ${lesson.replace("blip-", "")}/${s} · the bottommost action is reached by Tab and is fully visible`, { reached, clear }, { reached: true, clear: true });
  await shot(q, lesson, s, "bottom-action-focused");
}
/** Press like the input in use. On touch, a finger taps the spot it sees:
 *  Playwright's own click scrolls the target into view first, and mid-
 *  transition that scrolled the workspace sideways (an artifact no finger
 *  causes; checked 2026-10-12). Waits for the target to stop moving. */
const covered = [];
let toastWaits = 0;
async function hit(q, loc) {
  await loc.waitFor({ state: "visible", timeout: 8000 });
  let a = await loc.boundingBox();
  for (let i = 0; i < 20; i++) { await q.waitForTimeout(120); const b = await loc.boundingBox(); if (b && a && b.x === a.x && b.y === a.y) break; a = b; }
  // A child taps what is on top. If something else covers the target, wait
  // like a child would. The reward toasts (XP, badge, level; Toaster.tsx, gone
  // after 3.5 s each) are expected to sit there briefly, so waiting behind them
  // is counted, not reported (Suneet, 2026-10-30). Anything ELSE on top is a
  // real overlap and is reported with what covered it.
  const t0 = Date.now();
  const whatsOnTop = () => loc.evaluate((el, [x, y]) => {
    const e = document.elementFromPoint(x, y);
    if (!e) return "nothing";
    if (e === el || el.contains(e)) return "target";
    if (e.closest('.fixed[role="status"][aria-live="polite"]')) return "toast";
    return `${e.tagName.toLowerCase()}.${String(e.className || "").split(/\s+/).slice(0, 3).join(".")}`.slice(0, 60);
  }, [a.x + a.width / 2, a.y + a.height / 2]);
  let other = "";
  for (let top = await whatsOnTop(); top !== "target" && Date.now() - t0 < 15000; top = await whatsOnTop()) {
    if (top !== "toast") other = top;
    await q.waitForTimeout(200);
  }
  const waited = Date.now() - t0;
  if (waited > 250 && !other) toastWaits += 1;
  if (waited > 250 && other) covered.push(`${vp} ${input}: "${((await loc.innerText().catch(() => "")) || "").replace(/\s+/g, " ").slice(0, 28)}" covered ~${Math.round(waited / 100) / 10}s by ${other}`);
  if (input === "touch") await q.touchscreen.tap(a.x + a.width / 2, a.y + a.height / 2); else await loc.click();
}
const sideways = (q) => q.evaluate(() => document.querySelector("main")?.scrollLeft ?? 0);
async function forwardLesson(q, lesson) {
  const L = lessonJson(lesson);
  // A deployed origin can drop one request: retry the load, never the plays.
  for (let a = 0; ; a++) {
    try { await q.goto(`${ORIGIN}/projects/${lesson}?bypass=on`, { waitUntil: "domcontentloaded", timeout: 60000 }); break; }
    catch (e) { if (!process.env.ORIGIN || a >= 2) throw e; note(`${lesson}: page load failed (${e.message.split("\n")[0]}), retrying`); }
  }
  // A deployed build has no DEV hooks: wait for the workspace instead.
  if (process.env.ORIGIN) await q.getByText(/Step \d+ of \d+|Begin the story/).first().waitFor({ state: "attached", timeout: 60000 });
  else await q.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await q.waitForTimeout(1500);
  const begin = q.getByRole("button", { name: /Begin the story/ });
  if (await begin.count()) await begin.click();
  const broken = [];
  for (let i = 0; i < 8; i++) {
    await q.waitForTimeout(800);
    const o = q.locator("div.fixed.inset-0.z-\\[150\\]").first();
    if (!(await o.count())) break;
    for (const im of await o.locator("img").evaluateAll((xs) => xs.map((x) => ({ src: x.currentSrc, w: x.naturalWidth })))) if (!im.w) broken.push(im.src);
    if (i === 0) await shot(q, lesson, "story", "slide-1");
    await o.locator("button").filter({ hasNotText: /skip|jump/i }).last().click();
  }
  check(`${vp} ${lesson.replace("blip-", "")} story · every slide picture loads`, broken, []);
  let boardsLeft = 0;
  for (let guard = 0; guard < 120; guard++) {
    const n = Number(/Step (\d+) of/.exec(await q.getByText(/Step \d+ of \d+/).first().innerText().catch(() => ""))?.[1] ?? 0);
    const t = L.tasks[n - 1];
    if (!t) break;
    const isBoard = !!t.stageConfig?.owned;
    const isQuiz = (t.theory?.beats ?? []).some((b) => b.type === "question");
    const main = q.locator("main").first();
    if (isBoard) {
      const train = main.getByRole("button", { name: /Train time/ });
      if (!(await q.locator('[data-testid="hatch-stage"]').isVisible())) {
        await hit(q, (await train.count()) ? train : main.locator("button", { hasText: "Next →" }).first());
        await q.waitForTimeout(500);
        continue;
      }
      await BOARD_ACT[lesson][t.id](q);
      // Seen intermittently on the touch tablet (2026-10-12): straight after a
      // board's last action the workspace showed the step's LabConcepts again,
      // hiding the board's Next. Say what was clicked last when it happens.
      await q.waitForTimeout(400);
      if (!(await q.locator('[data-testid="hatch-stage"]').isVisible())) {
        const clicks = await q.evaluate(() => (window.__clicks ?? []).slice(-6));
        note(`${vp} ${lesson}/${t.id}: the board left the screen after its last action. Last events:`);
        clicks.forEach((c) => note(`    ${c}`));
        check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: the finished board stays on screen`, false, true);
        await board(q, t.id);
      }
      // On a touch tablet the rail is a strip of step tiles (pointer: coarse),
      // so its forward control is the next step's tile, not "Next step".
      // The strip's tiles are `.focus-tile` buttons named by title; a closed
      // step carries `is-lock` (it is not `disabled`).
      const nextTile = q.locator(`.focus-strip__icons button.focus-tile[title^="Step ${n + 1}:"]`).first();
      // Observed 2026-10-12: on the strip the NEXT tile stays locked until the
      // step is completed by advancing, and the strip/sheet has no "Next step".
      // So a tablet child's forward control after a board is the board's Next.
      if (input === "touch") check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: board done, its Next is open`, (await doors(q)).board, true);
      else check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: board done, both doors open`, await doors(q), { board: true, rail: true });
      await shot(q, lesson, t.id, "forward-done");
      if (!(await q.locator('[data-testid="hatch-stage"]').isVisible())) {
        const log = await q.evaluate(() => ({ clicks: (window.__clicks ?? []).slice(-8), flips: (window.__flips ?? []).slice(-4), now: Math.round(performance.now()) }));
        note(`${vp} ${lesson}/${t.id}: the finished board LEFT the screen before Next (now ${log.now}ms). Board disappearances: ${JSON.stringify(log.flips)}`);
        log.clicks.forEach((c) => note(`    ${c}`));
        check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: the finished board stays on screen until Next`, false, true);
        await board(q, t.id);
      }
      // ONE standard "Next step" on screen: the rail's on a desktop, the board's
      // copy of the same pill only where the rail footer is hidden (touch/≤1024).
      const visibleNext = await q.evaluate(() => [...document.querySelectorAll("button")]
        .filter((b) => /Next step/.test(b.textContent ?? "") && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== "hidden").length);
      check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: exactly one standard Next step is visible`, visibleNext, 1);
      boardsLeft++;
      await hit(q, q.locator("button:visible", { hasText: "Next step" }).first());
      await q.waitForTimeout(700);
      const n2 = Number(/Step (\d+) of/.exec(await q.getByText(/Step \d+ of \d+/).first().innerText())?.[1] ?? 0);
      check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: the standard Next step moves on, nothing shifted sideways`, { step: n2, sideways: await sideways(q) }, { step: n + 1, sideways: 0 });
      if (input === "touch") check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: the strip shows the finished step unlocked and the next one current`,
        { done: !/is-lock/.test((await q.locator(`.focus-strip__icons button.focus-tile[title^="Step ${n}:"]`).first().getAttribute("class")) ?? ""), cur: /is-cur/.test((await nextTile.getAttribute("class")) ?? "") }, { done: true, cur: true });
      continue;
    }
    if (isQuiz) {
      for (const b of t.theory.beats.filter((x) => x.type === "question")) {
        if (b.image) {
          const base = b.image.split("/").pop().replace(/\.\w+$/, "");
          await q.waitForTimeout(400);
          const shown = await q.locator("main img").evaluateAll((xs, bn) => xs.some((x) => x.currentSrc.includes(bn) && x.naturalWidth > 0 && x.getBoundingClientRect().height > 40), base);
          check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: the question's picture is on screen (${base})`, shown, true);
          await shot(q, lesson, t.id, `question-picture-${base}`);
        }
        const key = b.options.find((o) => o.correct);
        const keyBtn = q.getByRole("button", { name: key.label, exact: true }).first();
        await hit(q, keyBtn);
        await q.waitForTimeout(350);
        const took = (await q.locator("main").innerText()).includes(key.feedback.slice(0, 30));
        check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: tapping the answer registers ("${key.label.slice(0, 24)}")`, took, true);
        const nq = q.getByRole("button", { name: /Next question/ }).first();
        if (await nq.count()) { await hit(q, nq); await q.waitForTimeout(450); }
      }
      if (t.id === "crew-check" && lesson === "blip-l2-feed-it") await shot(q, lesson, t.id, "forward-quiz-picture");
    }
    // 2026-10-13: an SVG line does not wrap; a long saved watch-out ran off the
    // L5 parent card. Every text in the slide's pictures must sit inside its
    // own viewBox (recap evidence, parent line, every teaching diagram).
    const spill = await main.evaluate((m) => [...m.querySelectorAll("svg[viewBox] text")].flatMap((t) => {
      const svg = t.ownerSVGElement; const vb = svg.viewBox.baseVal; const b = t.getBBox();
      return b.width && (b.x < vb.x - 1 || b.x + b.width > vb.x + vb.width + 1 || b.y + b.height > vb.y + vb.height + 2) ? [t.textContent.slice(0, 40)] : [];
    }));
    if (spill.length) check(`${vp} ${lesson.replace("blip-", "")}/${t.id} · forward: picture text stays inside its picture`, spill, []);
    if (t.id === "what-we-learned") {
      // The recap's saved evidence and the line for home carry the longest
      // child-chosen text: shoot both, at every forward size, for inspection.
      const w = (await main.innerText()).replace(/\s+/g, "");
      if (w.includes("FORSOMEONEATHOME")) await shot(q, lesson, t.id, "forward-parent-line");
      else if (w.includes("Yoursavedevidence")) await shot(q, lesson, t.id, "forward-evidence");
    }
    if (lesson === "blip-l9-drop-day" && t.id === "what-we-learned") {
      const words = (await main.innerText()).replace(/\s+/g, "");
      if (words.includes("FORSOMEONEATHOME")) check(`${vp} l9 recap · the parent line claims only what was recorded (solo, no "out loud")`,
        { solo: words.includes("alone") && words.includes("preparedpracticedrawings"), outLoud: /outloud/.test(words) }, { solo: true, outLoud: false });
      if (words.includes("Yoursavedevidence")) check(`${vp} l9 recap · a solo visitor test is called solo, never a partner's`,
        { solo: words.includes("Visitortest:solopractice"), partner: words.includes("partner'sdrawings") }, { solo: true, partner: false });
    }
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (!(await next.count())) { note(`${lesson}/${t.id}: no Next → or Finish →`); break; }
    const finishing = /Finish/.test(await next.innerText());
    await hit(q, next);
    await q.waitForTimeout(800);
    if (finishing) break;
  }
  await q.waitForTimeout(700);
  check(`${vp} ${lesson.replace("blip-", "")} · forward: the workspace never shifted sideways`, await sideways(q), 0);
  const st = await q.evaluate((id) => JSON.parse(localStorage.getItem("class-lab-v1")).state.projects[id], lesson);
  const missing = L.tasks.map((t) => t.id).filter((id) => !(st?.completedTaskIds ?? []).includes(id));
  check(`${vp} ${lesson.replace("blip-", "")} · forward: all ${L.tasks.length} steps completed, recap included`, missing, []);
  const revised = L.tasks.filter((t) => t.revision).map((t) => [t.id, st?.taskRevisions?.[t.id] === t.revision]);
  check(`${vp} ${lesson.replace("blip-", "")} · forward: revised steps done at their current revision`, revised.every(([, ok]) => ok), true);
  await shot(q, lesson, "end", "forward-complete");
}
// TABLET_ONLY=1 runs only the touch tablet; FWD_LESSONS=l1,l2 limits lessons
// (both for iterating on a tablet-only problem; evidence = the full run).
const FWD_ALL = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it", "blip-l6-unfair", "blip-l7-ghosts", "blip-l8-ghost-map", "blip-l9-drop-day"];
const FWD = process.env.FWD_LESSONS ? FWD_ALL.filter((id) => process.env.FWD_LESSONS.split(",").some((k) => id.startsWith(`blip-${k}-`))) : FWD_ALL;
for (const [w, h, touch] of [[1366, 768, false], [1180, 820, true]].filter(([, , t]) => !process.env.TABLET_ONLY || t)) {
  vp = `${w}x${h}`; input = touch ? "touch" : "mouse";
  const fctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch,
    ...(process.env.FWD_FROM_L6 ? { storageState: join(OUT, "after-l6.json") } : {}) });
  // Event log for the diagnosis above: what the last taps and clicks landed on.
  await fctx.addInitScript(() => {
    const log = (e) => {
      const el = e.target instanceof Element ? e.target : null;
      const btn = el?.closest("button,a,[role=button]");
      const what = (btn ?? el)?.outerHTML?.replace(/\s+/g, " ").slice(0, 140) ?? String(e.target);
      (window.__clicks ??= []).push(`${Math.round(performance.now())}ms ${e.type} ${what}`);
      if (window.__clicks.length > 40) window.__clicks.shift();
    };
    for (const t of ["click", "touchend", "pointerup"]) addEventListener(t, log, true);
    // When a mounted, visible board stops being visible, note when and what
    // the active tab button says (the flip seen on the tablet).
    let was = false;
    setInterval(() => {
      const st = document.querySelector('[data-testid="hatch-stage"]');
      const vis = !!st && st.getClientRects().length > 0 && getComputedStyle(st).visibility !== "hidden" && st.offsetParent !== null;
      if (was && !vis) (window.__flips ??= []).push(`${Math.round(performance.now())}ms board hidden; last event: ${(window.__clicks ?? []).slice(-1)[0] ?? "none"}`);
      was = vis;
    }, 50);
  });
  const f = await newPage(fctx);
  for (const lesson of FWD) await forwardLesson(f, lesson);
  await fctx.close();
}

if (toastWaits) console.log(`\n(${toastWaits} taps waited a moment for a reward toast to clear: expected, not a problem.)`);
if (covered.length) { console.log(`\nA forward control was covered by something other than a reward toast (${covered.length}x):`); covered.forEach((c) => console.log("  " + c)); }
writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`\n${manifest.length} screenshots in ${OUT} (manifest.json; inspected=false until a person looks)`);
if (pageErrors.length) { console.log("\nPAGE ERRORS:"); pageErrors.forEach((e) => console.log("  " + e)); failures += pageErrors.length; }
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL MY HATCH PLAYS PASS");
await browser.close();
process.exit(failures ? 1 : 0);
