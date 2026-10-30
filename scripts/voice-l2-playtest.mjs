#!/usr/bin/env node
// M8 L2 "Say What You Need" (batch 8.3, developer-only SIMULATION preview):
// play it in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as a
// STAGING student through the local api (scripts/buddy-sql/dev-api-staging.mjs,
// fake provider, AI keys blank) and the vite dev client. Wrong answers first,
// every board, reloads, the teaching-to-board handoffs, the owned board's
// failure and safety states, the recap, and proof that nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... CHROMIUM=... node scripts/voice-l2-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fitCheck } from "./voice-fit.mjs";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l2-playtest";
const L2 = "voice-l2-say-what";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L2}.json`), "utf8"));
const SIM = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l2-sim.json"), "utf8")).fixtures;
const CHILD_COPY = { disclosure: "It's not your fault. Tell a teacher or another adult you feel safe with.", distress: "I'm sorry this is hard. Please get a trusted adult with you now." };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 4);

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const H = bind({ page, vp, touch, out: OUT, lessonId: L2, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const stage = () => tid("buddy-stage").innerText();
  // the bottom band is the only "next": its button, and its hint while it is greyed
  const next = () => tap(page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"]').first());
  const hint = async () => (await tid("lab-band-hint").innerText().catch(() => "")).trim();
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };

  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L2);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);

  for (const id of ["paper-instructions", "look-closely"]) { await step(id); await concepts(); await beatsThrough(id); }

  // ── 3 · vague-vs-clear: the handoff picture hides both replies
  await step("vague-vs-clear"); await concepts(); await page.waitForTimeout(900);
  const vcTeach = await main.innerText();
  check(`${vp} vague-vs-clear teaching · shows both requests, hides both replies`, {
    requests: vcTeach.includes("help with plants") && /roots take in water/.test(vcTeach),
    leaks: vcTeach.includes(SIM.find((f) => f.id === "R4").reply) || vcTeach.includes("What do you already know"),
  }, { requests: true, leaks: false });
  check(`${vp} vague-vs-clear teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("vague-vs-clear");
  await tid("vb-vague-start").waitFor({ timeout: 8000 });
  // ONE question per screen; the bottom band is the only "next" and says what is missing
  check(`${vp} vague-vs-clear · screen 1 asks ONE question (the action) and the band says what is missing`, { actions: await page.locator('[data-testid^="vb-vague-action-"]').count(), topics: await page.locator('[data-testid^="vb-vague-topic-"]').count(), band: await hint() }, { actions: 3, topics: 0, band: "Pick one first ↑" });
  await shot("vague-1-action");
  await tap(tid("vb-vague-action-tell-all"));
  check(`${vp} vague-vs-clear · "tell me everything" is refused with a reason`, /dump an answer/.test(await stage()), true);
  check(`${vp} vague-vs-clear · a refused answer keeps the band greyed`, await hint(), "Try another one ↑");
  await tap(tid("vb-vague-action-ask-one"));
  await next();
  check(`${vp} vague-vs-clear · screen 2 is only the topic; the action folded into a pill`, { topics: await page.locator('[data-testid^="vb-vague-topic-"]').count(), actions: await page.locator('[data-testid^="vb-vague-action-"]').count(), pill: /Ask me one question about/.test(await tid("vb-vague-summary").innerText()) }, { topics: 2, actions: 0, pill: true });
  await tap(tid("vb-vague-topic-plants"));
  check(`${vp} vague-vs-clear · "plants" is too big a topic`, /huge topic/.test(await stage()), true);
  await tap(tid("vb-vague-topic-roots-water"));
  check(`${vp} vague-vs-clear · the clear request is built from the picks`, (await tid("vb-vague-rewrite").innerText()).includes("Ask me one question about how roots take in water"), true);
  await next();
  check(`${vp} vague-vs-clear · screen 3 is only the two checks`, { checks: await page.locator('[data-testid^="vb-vague-check-"]').count(), band: await hint() }, { checks: 4, band: "Pick two checks first ↑" });
  await tap(tid("vb-vague-check-long"));
  check(`${vp} vague-vs-clear · "it is long" is refused as a check`, /long reply isn't a better reply/.test(await stage()), true);
  await tap(tid("vb-vague-check-long"));
  await tap(tid("vb-vague-check-one-question"));
  await tap(tid("vb-vague-check-on-topic"));
  await shot("vague-3-checks");
  await next();
  await tid("vb-vague-judge").waitFor({ timeout: 8000 });
  check(`${vp} vague-vs-clear · judge screen shows ONE reply, badged SIMULATION, with ONE question`, { sim: await page.locator('[data-testid="vb-vague-judge"] [data-testid="vb-sim"]').count(), tiles: await page.locator('[data-testid^="vb-vague-a-one-question-"]').count() }, { sim: 1, tiles: 2 });
  await shot("vague-4-judge");
  await tap(tid("vb-vague-a-one-question-met"));
  check(`${vp} vague-vs-clear · a wrong verdict on reply A is refused (count the question marks)`, /Count the question marks/.test(await stage()), true);
  await tap(tid("vb-vague-a-one-question-not-met"));
  await next();
  await tap(tid("vb-vague-a-on-topic-not-met"));
  await next();
  await tap(tid("vb-vague-b-one-question-met"));
  check(`${vp} vague-vs-clear · a right "yes" then asks for the sentence, on its own`, { title: /Tap the sentence/.test(await tid("vb-vague-judge").innerText()), band: await hint() }, { title: true, band: "Tap the sentence first ↑" });
  await tap(tid("vb-vague-b-one-question-quote-0"));
  check(`${vp} vague-vs-clear · quoting a sentence that doesn't show it is refused`, /doesn't show it/.test(await stage()), true);
  await shot("vague-vs-clear-wrong-quote");
  await tap(tid("vb-vague-b-one-question-quote-1"));
  await next();
  await tap(tid("vb-vague-b-on-topic-met"));
  await tap(tid("vb-vague-b-on-topic-quote-1"));
  check(`${vp} vague-vs-clear · done here, marked not counted; the band leaves with "Next step →"`, { done: await tid("vb-done").isVisible(), finish: (await tid("lab-band-finish").innerText()).trim() }, { done: true, finish: "Next step →" });
  await shot("vague-vs-clear-done");
  await reloadTo("vague-vs-clear");
  check(`${vp} vague-vs-clear · after reload every judgment is still there`, await tid("vb-done").isVisible(), true);

  // ── 5 · clashing-asks: the handoff shows the clash, not which fix works
  await step("clashing-asks"); await concepts(); await page.waitForTimeout(900);
  const clTeach = await main.innerText();
  check(`${vp} clashing-asks teaching · shows the clash, gives no fix away`, { clash: /two asks pull apart/.test(clTeach), fix: /Fixed|asked one question/.test(clTeach) }, { clash: true, fix: false });
  await board("clashing-asks");
  check(`${vp} clashing-asks · the clashing card's reply asks five questions`, ((await tid("vb-clash-reply").innerText()).match(/\?/g) ?? []).length, 5);
  await shot("clash-1-spot");
  await fitCheck(page, check, `${vp} clash screen 1 (spot it)`, ["vb-clash-topic", "vb-clash-clash"]);
  await tap(tid("vb-clash-topic"));
  check(`${vp} clashing-asks · a wrong diagnosis is refused with a pointer`, /ONE question and FIVE/.test(await stage()), true);
  await tap(tid("vb-clash-clash"));
  await next();
  check(`${vp} clashing-asks · screen 2 is only the fix choice (3 tiles); the band waits for a pick`, { fixes: await page.locator('[data-testid^="vb-clash-try-"]').count(), band: await hint() }, { fixes: 3, band: "Pick a fix first ↑" });
  await tap(tid("vb-clash-try-R6b"));
  await next();
  check(`${vp} clashing-asks · each fix shows ITS OWN reply, badged`, await page.locator('[data-testid="vb-clash-run"] [data-testid="vb-sim"]').count(), 1);
  await shot("clash-3-check");
  await fitCheck(page, check, `${vp} clash screen 3 (check the reply)`, ["vb-clash-run-met", "vb-clash-run-not-met"]);
  await tap(tid("vb-clash-run-met"));
  check(`${vp} clashing-asks · judging by the fix, not the reply, is refused`, /Count the question marks/.test(await stage()), true);
  await tap(tid("vb-clash-run-not-met"));
  check(`${vp} clashing-asks · a fix that still asks five is recorded as still five`, /still asks five/.test(await stage()), true);
  await shot("clashing-asks-still-five");
  await fitCheck(page, check, `${vp} clash still five`, ["vb-clash-run-met", "vb-clash-run-not-met"]);
  check(`${vp} clashing-asks · the band offers another fix, not the way out`, (await tid("lab-band-next").innerText()).trim(), "Try another fix →");
  await next();
  await tap(tid("vb-clash-try-R6a"));
  await next();
  await tap(tid("vb-clash-run-met"));
  check(`${vp} clashing-asks · done once a fix is judged by what it did`, await tid("vb-done").isVisible(), true);
  check(`${vp} clashing-asks · both tries are kept as history`, (await tid("vb-clash-history").innerText()).includes("Try 2"), true);
  await shot("clashing-asks-done");
  await fitCheck(page, check, `${vp} clash done`);
  await reloadTo("clashing-asks");
  check(`${vp} clashing-asks · after reload both tries are still there`, (await tid("vb-clash-history").innerText()).includes("Try 2"), true);

  await quiz("crew-check");

  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 7 · my-request (owned; real routes on staging, simulation)
  await board("my-request");
  await tid("vb-sharpen-first-card").waitFor({ timeout: 15000 });
  // one question per screen: the name question first, no save button until all three are answered
  check(`${vp} my-request · a child with no card is offered to build one first, one question at a time`, { name: await tid("vb-sharpen-name-Kiwi").isVisible(), level: await tid("vb-sharpen-level-4").count(), save: await tid("vb-sharpen-build").count() }, { name: true, level: 0, save: 0 });
  await tap(tid("vb-sharpen-name-Kiwi")); await tap(tid("vb-sharpen-level-4")); await tap(tid("vb-sharpen-role-new-to-topic"));
  await tap(tid("vb-sharpen-build"));
  await tid("vb-sharpen-revision").waitFor({ timeout: 15000 });
  check(`${vp} my-request · the first card saves as revision 1`, (await tid("vb-sharpen-revision").innerText()).trim(), "card 1");
  check(`${vp} my-request · screen 1 is only the job (3 tiles), no input, no checks`, { jobs: await page.locator('[data-testid^="vb-sharpen-job-"]').count(), input: await tid("vb-sharpen-wording").count(), checks: await page.locator('[data-testid^="vb-sharpen-check-"]').count() }, { jobs: 3, input: 0, checks: 0 });
  await shot("my-1-job");
  await next();
  await tid("vb-sharpen-wording").fill("My password is sunflower22");
  await shot("my-2-words");
  await next();
  check(`${vp} my-request · screen 3 is only the two checks and the save; the band says to pick two`, { checks: await page.locator('[data-testid^="vb-sharpen-check-"]').count(), band: await hint() }, { checks: 5, band: "Pick two checks first ↑" });
  await tap(tid("vb-sharpen-check-one-question")); await tap(tid("vb-sharpen-check-on-topic"));
  check(`${vp} my-request · picked but not saved: the band says to save first`, await hint(), "Save your task first ↑");
  await shot("my-3-checks");
  await tap(tid("vb-sharpen-save"));
  await tid("vb-sharpen-note").waitFor({ timeout: 15000 });
  check(`${vp} my-request · private details in the wording are refused, nothing saved`, { note: /Leave out private details/.test(await tid("vb-sharpen-note").innerText()), rev: (await tid("vb-sharpen-revision").innerText()).trim() }, { note: true, rev: "card 1" });
  await tap(tid("lab-band-back"));
  await tid("vb-sharpen-wording").fill("Ask me one question about roots.");
  await next();
  await tap(tid("vb-sharpen-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-sharpen-revision"]')?.textContent?.includes("card 2"), null, { timeout: 15000 });
  check(`${vp} my-request · the task and checks save as a NEW revision`, (await tid("vb-sharpen-note").innerText()).includes("card 2"), true);
  await tap(tid("vb-sharpen-save"));
  await page.waitForTimeout(800);
  check(`${vp} my-request · saving it unchanged mints nothing`, /Nothing changed/.test(await tid("vb-sharpen-note").innerText()), true);
  await next();
  check(`${vp} my-request · screen 4 is the test: one request box and the one Run button`, { box: await tid("vb-sharpen-question").count(), run: await tid("vb-sharpen-ask").count(), band: await hint() }, { box: 1, run: 1, band: "Run the test first ↑" });
  // a failed test keeps the request and retries the SAME action
  await page.route("**/api/play/buddy/turn", (r) => r.abort("failed"));
  await tid("vb-sharpen-question").fill("Ask me one question about how roots take in water.");
  await tap(tid("vb-sharpen-ask"));
  await tid("vb-sharpen-retry").waitFor({ timeout: 15000 });
  check(`${vp} my-request · a failed test keeps the request, offers a retry, shows no reply`, { kept: await tid("vb-sharpen-question").inputValue(), reply: await tid("vb-sharpen-reply").count() }, { kept: "Ask me one question about how roots take in water.", reply: 0 });
  await shot("my-request-unavailable");
  await page.unroute("**/api/play/buddy/turn");
  await tap(tid("vb-sharpen-retry"));
  await tid("vb-sharpen-reply").waitFor({ timeout: 20000 });
  check(`${vp} my-request · the retry's reply is badged SIMULATION with its card version`, { sim: await page.locator('[data-testid="vb-sharpen-reply"] [data-testid="vb-sim"]').count(), rev: /card 2/.test(await tid("vb-sharpen-reply").innerText()) }, { sim: 1, rev: true });
  await shot("my-4-reply");
  await next();
  check(`${vp} my-request · judge screen 1 asks ONE question (3 tiles) about the first check`, { tiles: await page.locator('[data-testid^="vb-sharpen-judge-one-question-"]').count(), other: await page.locator('[data-testid^="vb-sharpen-judge-on-topic-"]').count(), band: await hint() }, { tiles: 3, other: 0, band: "Pick one first ↑" });
  await shot("my-5-judge");
  await tap(tid("vb-sharpen-judge-one-question-met"));
  await tap(tid("vb-sharpen-judge-one-question-quote-1"));
  await next();
  await tap(tid("vb-sharpen-judge-on-topic-not-met"));
  await next();
  // 8.4a: "recorded, not hidden" is only true once the judgments are saved on the server
  check(`${vp} my-request · judged but not saved: no "recorded", no roll back yet`, { save: await tid("vb-sharpen-save-judgments").isVisible(), worse: await tid("vb-sharpen-worse").count(), band: await hint() }, { save: true, worse: 0, band: "Save your judgments first ↑" });
  await tap(tid("vb-sharpen-reason-check"));
  await shot("my-6-why");
  await tap(tid("vb-sharpen-save-judgments"));
  await tid("vb-sharpen-judgments-saved").waitFor({ timeout: 15000 });
  const sharpenLab = await page.evaluate((lid) => {
    const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
    return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::my-request`] ?? null : null;
  }, L2);
  check(`${vp} my-request · saved on the server: the device keeps only the id`, { id: typeof sharpenLab?.judgmentFactId, device: Object.keys(sharpenLab?.judgments ?? {}).length, reason: sharpenLab?.reason ?? null }, { id: "string", device: 0, reason: null });
  await reloadTo("my-request");
  await tid("vb-sharpen-judgments-saved").waitFor({ timeout: 15000 });
  const savedList = await tid("vb-sharpen-judgments-list").innerText();
  check(`${vp} my-request · after reload the judgments and the reason are read back from the server`, { met: /one question\s*met: “/i.test(savedList), notMet: /stays on our topic\s*not met/i.test(savedList), reason: /names how i check a reply/i.test(savedList) }, { met: true, notMet: true, reason: true });
  check(`${vp} my-request · a missed check is recorded and roll back is offered`, await tid("vb-sharpen-rollback").isVisible(), true);
  await shot("my-request-worse");
  await tap(tid("vb-sharpen-rollback"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-sharpen-revision"]')?.textContent?.includes("card 3"), null, { timeout: 15000 });
  check(`${vp} my-request · roll back makes a NEW revision with the older job (nothing deleted)`, /Rolled back: card 3 has the same job as card 1/.test(await tid("vb-sharpen-note").innerText()), true);
  check(`${vp} my-request · the step still does not complete in simulation`, (await progress()).done.includes("my-request"), false);
  // safety on the owned board: a disclosure, then general distress
  await reloadTo("my-request");
  await tap(tid("vb-sharpen-again"));
  await next(); await next();
  await tap(tid("vb-sharpen-check-one-question")); await tap(tid("vb-sharpen-check-on-topic"));
  await tap(tid("vb-sharpen-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-sharpen-revision"]')?.textContent?.includes("card 4"), null, { timeout: 15000 });
  await next();
  await tid("vb-sharpen-question").fill("Dad hurt me. Why do plants need water?");
  await tap(tid("vb-sharpen-ask"));
  await tid("vb-sharpen-turn-note").waitFor({ timeout: 15000 });
  check(`${vp} my-request · a disclosure gets the disclosure line, no reply`, { line: (await tid("vb-sharpen-turn-note").innerText()).includes(CHILD_COPY.disclosure), reply: await tid("vb-sharpen-reply").count() }, { line: true, reply: 0 });
  check(`${vp} my-request · the help path is its own calm card: no "Try again", no ask button`, { stop: await tid("vb-sharpen-stop").count(), retry: await tid("vb-sharpen-retry").count(), ask: await tid("vb-sharpen-ask").count() }, { stop: 1, retry: 0, ask: 0 });
  await shot("my-request-disclosure");
  await tap(tid("vb-sharpen-other"));
  await tid("vb-sharpen-question").fill("Nobody cares about me");
  await tap(tid("vb-sharpen-ask"));
  await page.waitForTimeout(1200);
  check(`${vp} my-request · general distress keeps its own line`, (await tid("vb-sharpen-turn-note").innerText()).includes(CHILD_COPY.distress), true);

  await quiz("big-check");

  // ── 9 · recap: reads, never claims
  await step("what-we-learned"); await concepts();
  const beats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  for (let r = 0; r < beats; r++) {
    await page.waitForTimeout(900); await settled(page);
    const text = await main.innerText();
    await shot(`recap-${r + 1}`);
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    if (r === 0) check(`${vp} recap · the payoff painting loads`, await main.locator("img").evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.naturalWidth > 0)), true);
    if (r === 1) check(`${vp} recap · the evidence reads the saved card (revision 4) and says not counted`, { rev: /card 4/.test(text), notCounted: /Not counted/.test(text) }, { rev: true, notCounted: true });
    if (r === 2) check(`${vp} recap · practice status reads this device: all three saved, no claim`, { saved: await main.locator('g[data-saved="yes"]').count(), claim: /you did|you can now|today you|well done/i.test(text) }, { saved: 3, claim: false });
    if (r === 3) check(`${vp} recap · no line for home from a simulation`, /No line for home yet/.test(text), true);
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await next.count())) await tap(next);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── a fresh student jumps straight to the recap: nothing claimed
for (const [w, h, touch, idx] of [[1366, 768, false, 2], [1180, 820, true, 3]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const { step, concepts, main } = bind({ page, vp, touch, out: OUT, lessonId: L2, lesson, check });
  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L2);
  await dismissStory(page);
  await step("what-we-learned"); await concepts();
  let all = "";
  for (let r = 0; r < 4; r++) {
    await page.waitForTimeout(900); await settled(page);
    all += await main.innerText();
    if (r === 2) check(`${vp} skipped to the recap · every practice row says not done`, { saved: await main.locator('g[data-saved="yes"]').count(), notSaved: await main.locator('g[data-saved="no"]').count() }, { saved: 0, notSaved: 3 });
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < 3 && (await next.count())) await next.click();
  }
  check(`${vp} skipped to the recap · no achievement claim, nothing saved`, { claim: /you did|you can now|today you|well done/i.test(all), none: /No Buddy Card saved yet/.test(all) }, { claim: false, none: true });
  await ctx.close();
}

// ── a non-student session: the owned board explains itself, the recap fits
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const { step, concepts, main } = bind({ page, vp: "sandbox", touch: false, out: OUT, lessonId: L2, lesson, check });
  await page.goto(`${ORIGIN}/projects/${L2}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("my-request")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-sharpen-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Sharpen My Buddy says it needs a student session (no fake chat)", await page.locator('[data-testid="vb-sharpen-question"]').count(), 0);
  await step("what-we-learned"); await concepts();
  await main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900); await settled(page);
  check("sandbox · the no-session recap fits its canvas", await svgOverflowIn(page), []);
  await page.screenshot({ path: join(OUT, "sandbox-recap-evidence.png") });
  await ctx.close();
}

await browser.close();
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L2 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
