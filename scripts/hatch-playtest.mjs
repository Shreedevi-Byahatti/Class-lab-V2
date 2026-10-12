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
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT);
const ORIGIN = `http://localhost:${PORT}`;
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
async function board(p, id) {
  await step(p, id);
  const t = p.getByRole("button", { name: /Train time/ }).first();
  if (await t.count()) await t.click();
  await p.locator('[data-testid="hatch-stage"]').waitFor({ timeout: 10000 });
  await p.waitForTimeout(300);
}
const tid = (p, id) => p.locator(`[data-testid="${id}"]`).first();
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
  const foot = (await p.locator(".hb-foot").first().innerText().catch(() => "")) || "";
  const rail = await p.getByRole("button", { name: /Next step|Finish the training first/ }).first().innerText().catch(() => "");
  return { board: /Saved/.test(foot), rail: /Next step/.test(rail) };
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
async function judgeAll(p, { wrongFirst = false, unclearRow = -1 } = {}) {
  const rows = p.locator('[data-testid="hb-run"] .hb-runrow');
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const t = await rows.nth(i).innerText();
    const it = /It is: (\w+)/.exec(t)?.[1], said = /said: (\w+)/.exec(t)?.[1];
    const right = it === said ? "matches" : "different";
    if (wrongFirst && i === 0) {
      await press(p, `hb-judge-0-${right === "matches" ? "different" : "matches"}`);
      check("run · a judgment that contradicts the row is marked and blocks Save",
        { verdict: await tid(p, "hb-judge-0-" + (right === "matches" ? "different" : "matches")).getAttribute("data-verdict"), save: await tid(p, "hb-save-run").isDisabled() },
        { verdict: "wrong", save: true });
    }
    await press(p, `hb-judge-${i}-${i === unclearRow ? "unclear" : right}`);
  }
  return n;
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
check("L2 copy · the wrong count is marked and blocks the retest", { v: await tid(p, "hb-claim-4").getAttribute("data-verdict"), off: await tid(p, "hb-retest").isDisabled() }, { v: "wrong", off: true });
await shot(p, "blip-l2-feed-it", "find-the-copy", "wrong-claim");
await press(p, "hb-claim-3"); await press(p, "hb-retest");
check("L2 copy · saved, both doors open", await doors(p), { board: true, rail: true });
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
check("L3 fair · cannot seal an incomplete set", await tid(p, "hb-seal").isDisabled(), true);
await draw(p, "hb-reserve-pad", "rocket", 0.2); await press(p, "hb-reserve-name-rocket"); await press(p, "hb-reserve");
await p.locator('[data-testid="hb-reserved"] .hb-card').first().click(); await press(p, "hb-reserved-remove");
check("L3 fair · a reserved drawing can be taken out again", await p.locator('[data-testid="hb-reserved"] .hb-card').count(), 0);
let v = 0.02;
for (const k of ["rocket", "rocket", "robot", "robot", "donut", "donut"]) {
  await draw(p, "hb-reserve-pad", k, (v += 0.03)); await press(p, `hb-reserve-name-${k}`); await press(p, "hb-reserve");
}
await press(p, "hb-seal");
check("L3 fair · Run waits for a prediction", await tid(p, "hb-run-btn").isDisabled(), true);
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
const claims = await p.locator('[data-testid="hb-report"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-claim")));
note("report claims:", claims.join(", "));
check("L3 versions · control, both runs and a fresh check: both doors open", await doors(p), { board: true, rail: true });
await shot(p, "blip-l3-train-test", "two-versions", "check-saved");

await board(p, "fix-the-report");
await press(p, "hb-show-hidden"); await press(p, "hb-honest-4-out-of-4");
check("L3 report · '4 out of 4' is refused", await tid(p, "hb-honest-ok").isDisabled(), true);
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

// ══ PASS 2 · replay every board at the other sizes (reload state) ══════════
const BOARDS = { "blip-l1-hatch": ["lab-hatch", "fix-the-name", "my-hatch"], "blip-l2-feed-it": ["lab-queue", "find-the-copy", "my-collection"], "blip-l3-train-test": ["fair-test", "two-versions", "fix-the-report"] };
for (const [w, h] of [[1024, 768], [1180, 820], [900, 700]]) {
  vp = `${w}x${h}`;
  await p.setViewportSize({ width: w, height: h });
  for (const [lesson, steps] of Object.entries(BOARDS)) {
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
      const visible = await tid(p, "hatch-stage").isVisible();
      check(`${vp} ${lesson.replace("blip-", "")}/${s} · saved state replays on screen, no sideways scroll`, { saved: (await doors(p)).board, over, visible }, { saved: true, over: false, visible: true });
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
await shot(t, "blip-l1-hatch", "lab-hatch", "keyboard");
await tctx.close();

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`\n${manifest.length} screenshots in ${OUT} (manifest.json; inspected=false until a person looks)`);
if (pageErrors.length) { console.log("\nPAGE ERRORS:"); pageErrors.forEach((e) => console.log("  " + e)); failures += pageErrors.length; }
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL MY HATCH PLAYS PASS");
await browser.close();
process.exit(failures ? 1 : 0);
