#!/usr/bin/env node
// M8 L1 "Hatch's Voice" (batch 8.1, developer-only SIMULATION preview): play it
// in a real Chromium at 1366x768 (mouse) and 1180x820 (touch), as a STAGING
// student through the local api (scripts/buddy-sql/dev-api-staging.mjs, fake
// provider, AI keys blank) and the vite dev client. Wrong answers first, every
// board, reloads, and the failure states. Proves nothing completes and no XP
// is paid. Screenshots are numbered per viewport.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/hatch-m8-8.1-evidence CHROMIUM=... node scripts/voice-playtest.mjs
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-playtest";
const L1 = "voice-l1-hatchs-voice";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L1}.json`), "utf8"));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });

let fails = 0;
const log = [];
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  const line = `${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`;
  log.push(line); console.log(line);
};
const note = (s) => { log.push(`  ${s}`); console.log(`  ${s}`); };

// Fresh staging students for this run (one per pass).
const studentsFile = process.env.STUDENTS_FILE ?? join(OUT, "students.json"); // plaintext staging tokens: keep out of shared evidence
const mk = spawnSync("node", [join(ROOT, "scripts/buddy-sql/staging-preview-student.mjs"), studentsFile, "3"], { encoding: "utf8" });
if (mk.status !== 0) throw new Error(mk.stderr);
const STUDENTS = JSON.parse(readFileSync(studentsFile, "utf8")).students;

async function session(page, token) {
  await page.goto(`${ORIGIN}/play/${token}`, { waitUntil: "domcontentloaded" });
  await page.waitForURL((u) => !u.pathname.startsWith("/play/"), { timeout: 30000 });
  await page.waitForTimeout(800);
}
async function openLesson(page) {
  await page.goto(`${ORIGIN}/projects/${L1}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.waitForTimeout(1000);
}

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  let n = 0;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const shot = async (name) => { n++; await page.waitForTimeout(300); await page.screenshot({ path: join(OUT, `${vp}-${String(n).padStart(2, "0")}-${name}.png`) }); };
  const tap = async (loc) => { if (touch) await loc.tap({ timeout: 8000 }); else await loc.click({ timeout: 8000 }); await page.waitForTimeout(350); };
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const main = page.locator("main").first();
  const step = async (id) => { await page.evaluate((x) => window.__selectTask(x), id); await page.waitForTimeout(600); };
  const board = async (id) => {
    await step(id);
    const train = page.getByRole("button", { name: /Train time/ }).first();
    if (await train.count()) await tap(train);
    await tid("buddy-stage").waitFor({ state: "visible", timeout: 10000 });
  };
  const nextBtn = () => main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
  /** Every beat of a teaching step, one Next at a time, with a picture per beat.
   *  FAILS if it cannot reach the last beat the JSON declares. */
  const beatsThrough = async (id) => {
    const t = lesson.tasks.find((x) => x.id === id);
    const want = t.theory.beats.length;
    let seen = 1;
    await page.waitForTimeout(900); // let the diagram's pop-in finish
    await shot(`${id}-b1`);
    for (; seen < want; seen++) {
      const next = nextBtn();
      if (!(await next.count()) || !(await next.isEnabled())) break;
      await tap(next);
      await page.waitForTimeout(900);
      await shot(`${id}-b${seen + 1}`);
    }
    check(`${vp} ${id} · every beat shown (${want})`, seen, want);
  };
  const concepts = async () => {
    const tab = page.getByText("LabConcepts", { exact: true }).first();
    if (await tab.count()) await tap(tab);
  };
  const quiz = async (id) => {
    await step(id);
    await concepts();
    const t = lesson.tasks.find((x) => x.id === id);
    let q = 0;
    for (const b of t.theory.beats.filter((x) => x.type === "question")) {
      q++;
      const wrong = b.options.find((o) => !o.correct), right = b.options.find((o) => o.correct);
      await tap(page.getByRole("button", { name: wrong.label, exact: true }).first());
      check(`${vp} ${id} Q${q} · a wrong pick shows its own feedback`, (await main.innerText()).includes(wrong.feedback.slice(0, 40)), true);
      if (q === 1) await shot(`${id}-q1-wrong`);
      await tap(page.getByRole("button", { name: right.label, exact: true }).first());
      check(`${vp} ${id} Q${q} · the key is accepted`, (await main.innerText()).includes(right.feedback.slice(0, 40)), true);
      const nq = page.getByRole("button", { name: /Next question/ }).first();
      if (await nq.count()) await tap(nq);
    }
  };
  const progress = () => page.evaluate((id) => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("class-lab-v1"));
    const st = keys.map((k) => { try { return JSON.parse(localStorage.getItem(k) || "{}").state; } catch { return null; } }).find((s) => s?.projects?.[id]) ?? {};
    const p = st.projects?.[id] ?? {};
    return { xp: st.profile?.xp ?? 0, done: p.completedTaskIds ?? [], won: p.wonTaskIds ?? [], concepts: Object.keys(st.profile?.concepts ?? {}).length, completedAt: p.completedAt ?? null };
  }, L1);

  // ── student session (staging) ──
  await session(page, STUDENTS[idx].token);
  await openLesson(page);
  const before = await progress();
  // Story
  const begin = page.getByRole("button", { name: /Begin the story/ });
  if (await begin.count()) {
    await shot("intro");
    await tap(begin);
    for (let i = 0; i < 4; i++) {
      const o = page.locator("div.fixed.inset-0.z-\\[150\\]").first();
      if (!(await o.count())) break;
      const broken = await o.locator("img").evaluateAll((xs) => xs.filter((x) => !x.naturalWidth).length);
      check(`${vp} story slide ${i + 1} · its picture loads`, broken, 0);
      await shot(`story-${i + 1}`);
      await tap(o.locator("button").filter({ hasNotText: /skip|jump/i }).last());
      await page.waitForTimeout(500);
    }
  }
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);

  // 1 · paper-next-word, 2 · look-closely: every beat, with its picture
  for (const id of ["paper-next-word", "look-closely"]) {
    await step(id);
    await concepts();
    await beatsThrough(id);
  }

  // 3 · two-buddies: wrong pick, wrong reason, then right; card fields; reload
  await board("two-buddies");
  check(`${vp} two-buddies · both replies carry the SIMULATION badge`, await page.locator('[data-testid="vb-two"] [data-testid="vb-sim"]').count(), 2);
  await shot("two-buddies-look");
  await tap(tid("vb-two-pick-a"));
  check(`${vp} two-buddies · Buddy A is refused with a reason`, /gave the answer straight away/.test(await tid("buddy-stage").innerText()), true);
  await tap(tid("vb-two-pick-b"));
  await tap(tid("vb-two-why-longer"));
  check(`${vp} two-buddies · a wrong reason gets its own feedback`, /Longer is not the point/.test(await tid("buddy-stage").innerText()), true);
  await shot("two-buddies-wrong-reason");
  await tap(tid("vb-two-why-asks"));
  await tap(tid("vb-two-packet-plants"));
  await tap(tid("vb-two-level-4"));
  await tap(tid("vb-two-role-new-to-topic"));
  check(`${vp} two-buddies · done here, marked not counted`, await tid("vb-done").isVisible(), true);
  await shot("two-buddies-done");
  if (!touch) {
    const railNext = page.getByRole("button", { name: /Next step/ }).first();
    check(`${vp} two-buddies · the rail's forward door opens once the board is done`, await railNext.isEnabled(), true);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await board("two-buddies");
  check(`${vp} two-buddies · after reload the picks are still there`, await tid("vb-done").isVisible(), true);

  // 4 · crew-check (wrong, then right)
  await quiz("crew-check");

  // 5 · make-sense
  await step("make-sense");
  await concepts();
  await beatsThrough("make-sense");

  // 6 · fix-the-job (the debug step)
  await board("fix-the-job");
  await tap(tid("vb-fix-first-asked"));
  check(`${vp} fix-the-job · a wrong first verdict stays marked and is explained`, /Read the reply again/.test(await tid("buddy-stage").innerText()), true);
  await tap(tid("vb-fix-first-answered"));
  await tap(tid("vb-fix-try-R3a"));
  check(`${vp} fix-the-job · the rerun shows ITS OWN reply, badged`, await page.locator('[data-testid="vb-fix-run"] [data-testid="vb-sim"]').count(), 1);
  await tap(tid("vb-fix-run-answered"));
  check(`${vp} fix-the-job · judging the rerun by the job, not the reply, is refused`, /Look at the reply itself/.test(await tid("buddy-stage").innerText()), true);
  await shot("fix-the-job-wrong-run");
  await tap(tid("vb-fix-run-asked"));
  check(`${vp} fix-the-job · done once the rerun is judged by what it did`, await tid("vb-done").isVisible(), true);
  await tap(tid("vb-fix-try-R3c"));
  await tap(tid("vb-fix-run-hinted"));
  check(`${vp} fix-the-job · a second repair is kept as history`, (await tid("vb-fix-history").innerText()).includes("Try 2"), true);
  await shot("fix-the-job-done");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await board("fix-the-job");
  check(`${vp} fix-the-job · after reload both tries are still there`, (await tid("vb-fix-history").innerText()).includes("Try 2"), true);

  // 7 · my-buddy: the real routes (staging, simulation)
  await board("my-buddy");
  await tid("vb-my-card").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · the draft from Two Ways to Help fills grade and learner`, { level: await tid("vb-my-level-4").getAttribute("aria-pressed"), role: await tid("vb-my-role-new-to-topic").getAttribute("aria-pressed") }, { level: "true", role: "true" });
  await tap(tid("vb-my-name-Sprout"));
  await tid("vb-my-wording").fill("Call me on 98765 43210 for help");
  await tap(tid("vb-my-save"));
  await page.waitForTimeout(800);
  check(`${vp} my-buddy · private details in the card wording are refused`, /Leave out private details/.test(await tid("vb-my-card").innerText()), true);
  check(`${vp} my-buddy · nothing was saved (no revision chip)`, await tid("vb-my-revision").count(), 0);
  await tid("vb-my-wording").fill("Ask me one question first.");
  await tap(tid("vb-my-save"));
  await tid("vb-my-revision").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · the card is saved as revision 1`, (await tid("vb-my-revision").innerText()).trim(), "revision 1");
  await tap(tid("vb-my-save"));
  await page.waitForTimeout(800);
  check(`${vp} my-buddy · saving an unchanged card mints nothing`, /Nothing changed/.test(await tid("vb-my-card").innerText()), true);
  await tid("vb-my-question").fill("What is your favourite game?");
  await tap(tid("vb-my-ask"));
  await tid("vb-my-turn-note").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · an off-topic question is redirected, no reply`, { note: /study topic/.test(await tid("vb-my-turn-note").innerText()), turns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { note: true, turns: 0 });
  await shot("my-buddy-offtopic");
  // A network failure mid-ask: the work is kept and the SAME action can be retried.
  await page.route("**/api/play/buddy/turn", (r) => r.abort("failed"));
  await tid("vb-my-question").fill("How do roots take in water?");
  await tap(tid("vb-my-ask"));
  await tid("vb-my-retry").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · a failed ask keeps the question and offers a retry (never a fake reply)`, { kept: await tid("vb-my-question").inputValue(), retry: await tid("vb-my-retry").isVisible(), turns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { kept: "How do roots take in water?", retry: true, turns: 0 });
  await shot("my-buddy-unavailable");
  await page.unroute("**/api/play/buddy/turn");
  await tap(tid("vb-my-retry"));
  await page.locator('[data-testid="vb-turn-buddy"]').first().waitFor({ timeout: 20000 });
  const reply = page.locator('[data-testid="vb-turn-buddy"]').first();
  check(`${vp} my-buddy · the retry gets a reply badged SIMULATION with the card revision`, { sim: await reply.locator('[data-testid="vb-sim"]').count(), rev: /card revision 1/.test(await reply.innerText()) }, { sim: 1, rev: true });
  check(`${vp} my-buddy · the step still does not complete in simulation`, (await progress()).done.includes("my-buddy"), false);
  await shot("my-buddy-reply");
  // A second tab sends from the old chat head: the server says the chat moved.
  const p2 = await ctx.newPage();
  await p2.goto(`${ORIGIN}/projects/${L1}`, { waitUntil: "domcontentloaded" });
  await p2.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await p2.evaluate(() => window.__selectTask("my-buddy")); await p2.waitForTimeout(600);
  const t2 = p2.getByRole("button", { name: /Train time/ }).first(); if (await t2.count()) await t2.click();
  await p2.locator('[data-testid="vb-my-question"]').waitFor({ timeout: 15000 });
  await tid("vb-my-question").fill("Why do roots need water?");
  await tap(tid("vb-my-ask"));
  await page.waitForTimeout(1500);
  await p2.locator('[data-testid="vb-my-question"]').fill("What does the stem carry?");
  await p2.locator('[data-testid="vb-my-ask"]').click();
  await p2.locator('[data-testid="vb-my-turn-note"]').waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · a question sent from an old view is refused (stale chat), and that view refreshes`, /chat changed/.test(await p2.locator('[data-testid="vb-my-turn-note"]').innerText()), true);
  await p2.close();
  // Reload: the card and the conversation come back from the server.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await board("my-buddy");
  await tid("vb-my-revision").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · after reload the card and both answered questions are back`, { rev: (await tid("vb-my-revision").innerText()).trim(), buddyTurns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { rev: "revision 1", buddyTurns: 2 });
  // Distress: the help path, and the chat stops.
  await tid("vb-my-question").fill("Nobody cares about me");
  await tap(tid("vb-my-ask"));
  await tid("vb-my-stopped").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · distress gets the help path and the chat stops (no reply)`, { help: /trusted adult/.test(await tid("vb-my-turn-note").innerText()), buddyTurns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { help: true, buddyTurns: 2 });
  await shot("my-buddy-help");

  // 8 · big-check, 9 · recap
  await quiz("big-check");
  await step("what-we-learned");
  await concepts();
  const recapBeats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  let r = 0;
  for (; r < recapBeats; r++) {
    await page.waitForTimeout(900);
    await shot(`recap-${r + 1}`);
    const text = await main.innerText();
    if (r === 1) check(`${vp} recap · the evidence reads the saved card and says it is not counted`, { rev: /revision 1/.test(text), notCounted: /Not counted/.test(text) }, { rev: true, notCounted: true });
    if (r === 2) check(`${vp} recap · the practice status reads this device: all three saved, labelled not counted, no achievement claim`,
      { saved: await main.locator('g[data-saved="yes"]').count(), notCounted: /NOT COUNTED/.test(text), claim: /you did|you can now|today you/i.test(text) }, { saved: 3, notCounted: true, claim: false });
    if (r === 3) check(`${vp} recap · no line for home is made from a simulation`, /No line for home yet/.test(text), true);
    if (r === recapBeats - 1) break;
    const next = nextBtn();
    if (!(await next.count())) break;
    await tap(next);
  }
  check(`${vp} recap · every beat shown (${recapBeats})`, r + 1, recapBeats);

  // Nothing counted.
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── Codex 8.1 review: a FRESH student jumps straight to the recap ─────────
// Nothing was done, so nothing may be claimed: no achievement words, no saved
// rows, no buddy card, no line for home.
for (const [w, h, touch] of [[1366, 768, false], [1180, 820, true]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  await session(page, STUDENTS[2].token);
  await openLesson(page);
  const skip = page.getByText(/skip story/i).first();
  if (await skip.count()) { await skip.click().catch(() => {}); await page.waitForTimeout(500); }
  await page.evaluate(() => window.__selectTask("what-we-learned")); await page.waitForTimeout(800);
  const tab = page.getByText("LabConcepts", { exact: true }).first(); if (await tab.count()) await tab.click();
  const main = page.locator("main").first();
  const texts = [];
  for (let r = 0; r < 4; r++) {
    await page.waitForTimeout(900);
    texts.push(await main.innerText());
    await page.screenshot({ path: join(OUT, `${vp}-skip-to-recap-${r + 1}.png`) });
    if (r === 2) check(`${vp} skipped to the recap · every practice row says not done (0 saved)`, { saved: await main.locator('g[data-saved="yes"]').count(), notSaved: await main.locator('g[data-saved="no"]').count() }, { saved: 0, notSaved: 3 });
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < 3 && (await next.count())) { await next.click(); await page.waitForTimeout(400); }
  }
  const all = texts.join("\n");
  check(`${vp} skipped to the recap · no achievement claim anywhere`, /you did|you can now|today you|now you have|well done/i.test(all), false);
  check(`${vp} skipped to the recap · the buddy evidence says nothing is saved`, /No Buddy Card saved yet/.test(all), true);
  check(`${vp} skipped to the recap · no line for home`, /No line for home yet/.test(all), true);
  await ctx.close();
}

// ── a non-student (dev sandbox) session: the owned board explains itself ──
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/projects/${L1}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  const skip = page.getByText(/skip story/i).first();
  if (await skip.count()) { await skip.click().catch(() => {}); await page.waitForTimeout(500); }
  await page.evaluate(() => window.__selectTask("my-buddy")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-my-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Meet My Buddy says the buddy needs a student session (no fake chat)", await page.locator('[data-testid="vb-my-question"]').count(), 0);
  await page.screenshot({ path: join(OUT, "1366x768-sandbox-my-buddy.png") });
  await ctx.close();
}

await browser.close();
writeFileSync(join(OUT, "playtest.log"), log.join("\n") + "\n");
console.log(fails ? `${fails} FAILURE(S)` : "ALL L1 PREVIEW PLAYS PASS");
process.exit(fails ? 1 : 0);
