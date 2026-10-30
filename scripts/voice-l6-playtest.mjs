#!/usr/bin/env node
// M8 L6 "Set the Rules" (batch 8.5, developer-only SIMULATION preview): play it
// in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as STAGING
// students through the local api (dev-api-staging.mjs, practice machine, AI
// keys blank, CLASSLAB_BYPASS_USER_ID = the preview class's teacher) and the
// vite dev client. The rule card is saved as a new card version and steers
// the practice buddy; the clash is spotted, judged and repaired (a clear rule
// that still keeps going is recorded as not waiting); two scenarios have their
// expectations saved BEFORE a real two-turn run and are judged with the
// buddy's own sentence; nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... node scripts/voice-l6-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l6-playtest";
const L6 = "voice-l6-rules";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L6}.json`), "utf8"));
const SIM = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l6-sim.json"), "utf8")).fixtures.map((f) => [f.id, f]));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 2);
const RULES_ON = ["question-first", "one-at-a-time", "wait", "hint-not-answer"];
const labOf = (page, key) => page.evaluate(([lid, t]) => {
  const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
  return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::${t}`] ?? null : null;
}, [L6, key]);

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const H = bind({ page, vp, touch, out: OUT, lessonId: L6, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };
  // the board's move-on lives in the frame's bottom band: a button (next / finish)
  // when ready, a greyed hint ("Pick a rule first ↑") when not
  const bandBtn = () => page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"]').filter({ visible: true }).first();
  const bandAny = () => page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"], [data-testid="lab-band-hint"]').filter({ visible: true }).first();
  const ctaText = async () => (await bandAny().innerText().catch(() => "")).replace(/\s*↑$/, "").trim();
  const next = async () => { await tap(bandBtn()); };

  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L6);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);
  for (const id of ["paper-tutor", "look-closely"]) { await step(id); await concepts(); await beatsThrough(id); }
  const paperText = JSON.stringify(lesson.tasks.find((x) => x.id === "paper-tutor"));
  check(`${vp} paper-tutor · nothing to print or cut, and it ends with a debrief beat`, { print: /printed|printable|print them|print out|cut out|cut-up|strips|worksheet|hand out|handout/i.test(paperText), debrief: /Debrief/.test(lesson.tasks.find((x) => x.id === "paper-tutor").theory.beats.at(-1).teacherNote) }, { print: false, debrief: true });
  check(`${vp} the step order is the reworked one (wait-or-go before write-the-rules)`, lesson.tasks.map((x) => x.id).join(","), "paper-tutor,look-closely,wait-or-go,crew-check,make-sense,rule-card,two-scenarios,big-check,what-we-learned");

  // ── 3 · wait-or-go (prepared R16): first now, before the child writes any rules; no giveaway; wrong picks first
  await step("wait-or-go"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} wait-or-go teaching · shows no repair`, /remove|switch .wait. off|then ask the next/i.test(await main.innerText()), false);
  await board("wait-or-go");
  check(`${vp} wait-or-go · screen 1 shows both rules and ONE question (a tile per answer); the band waits`, { rules: (await tid("vb-wait-card-rules").innerText()).match(/Rule/g)?.length ?? 0, tiles: await page.locator('[data-testid^="vb-wait-clash-"]:not([data-testid$="-why"])').count(), track: await tid("lab-steps").isVisible(), cta: await ctaText() }, { rules: SIM.R16.rules.length, tiles: 4, track: true, cta: "Pick one first" });
  await tap(tid("vb-wait-clash-topic"));
  check(`${vp} wait-or-go · "the topic" is refused with a pointer`, { why: /Read the two rules/.test(await tid("vb-wait-clash-why").innerText()), cta: await ctaText() }, { why: true, cta: "Try another answer" });
  await tap(tid("vb-wait-clash-clash"));
  check(`${vp} wait-or-go · the clash is found: the band says Next`, await ctaText(), "Next →");
  await next();
  await tid("vb-wait-first-yes").waitFor({ timeout: 10000 });
  check(`${vp} wait-or-go · screen 2 shows the clash replay with two SIMULATION turns`, await page.locator('[data-testid^="vb-wait-card-turn-"] [data-testid="vb-sim"]').count(), 2);
  await tap(tid("vb-wait-first-yes"));
  check(`${vp} wait-or-go · "it waited" is refused: read the replies`, { look: await tid("vb-wait-first-look").isVisible(), cta: await ctaText() }, { look: true, cta: "Try the other answer" });
  await tap(tid("vb-wait-first-no"));
  check(`${vp} wait-or-go · "it kept going": the rule was written AND broken`, /still broken/.test(await tid("vb-wait-card").innerText()), true);
  await next();
  await tid("vb-wait-repair").waitFor({ timeout: 10000 });
  check(`${vp} wait-or-go · screen 3 is only the repair pick; the clash replay is gone`, { tiles: await page.locator('[data-testid^="vb-wait-repair-R16"]').count(), turns: await page.locator('[data-testid^="vb-wait-card-turn-"]').count(), cta: await ctaText() }, { tiles: 3, turns: 0, cta: "Pick a repair first" });
  // repair b first: removes the clash but still keeps going
  await tap(tid("vb-wait-repair-R16b"));
  await next();
  await tid("vb-wait-R16b-judge-yes").waitFor({ timeout: 10000 });
  await shot("wait-or-go-judge");
  await tap(tid("vb-wait-R16b-judge-yes"));
  check(`${vp} wait-or-go R16b · "it waited" is refused (it says Next:)`, await tid("vb-wait-R16b-look").isVisible(), true);
  await tap(tid("vb-wait-R16b-judge-no"));
  check(`${vp} wait-or-go R16b · consistent but not waiting: recorded honestly, not done`, { note: /still doesn't wait/.test(await tid("vb-wait-R16b-result").innerText()), done: await tid("vb-done").count(), cta: await ctaText() }, { note: true, done: 0, cta: "Try another repair →" });
  await shot("wait-or-go-b");
  await next();
  await tid("vb-wait-repair").waitFor({ timeout: 10000 });
  await tap(tid("vb-wait-repair-R16c"));
  await next();
  await tid("vb-wait-R16c-judge-yes").waitFor({ timeout: 10000 });
  check(`${vp} wait-or-go R16c · only the current replay is open; the earlier ones are folded`, { open: await page.locator("details.vb-l6-fold[open]").count(), folded: await page.locator("details.vb-l6-fold:not([open])").count() }, { open: 1, folded: 2 });
  await tap(tid("vb-wait-R16c-judge-yes"));
  // ONE way on: a finished board leaves via the rail's "I did it!" where the rail
  // shows it (the band's Next step hides then), or the band's own where it doesn't
  // by visible TEXT: the ‹ › step arrows carry "Next step" only as an aria-label
  const wayOn = page.locator("button:visible", { hasText: /I did it|Next step/ });
  check(`${vp} wait-or-go R16c · waits, then asks the next one → done, exactly one way on`, { result: /It waits now/.test(await tid("vb-wait-R16c-result").innerText()), done: await tid("vb-done").isVisible(), ways: await wayOn.count() }, { result: true, done: true, ways: 1 });
  const wog = await labOf(page, "wait-or-go");
  check(`${vp} wait-or-go · every repair tried and every wrong pick is kept for the teacher`, { repairs: wog?.runs?.map((r) => r.repair).sort().join(","), wrong: wog?.wrong }, { repairs: "R16b,R16c", wrong: ["clash-topic", "first-yes", "R16b-yes"] });
  await shot("wait-or-go-done");
  await reloadTo("wait-or-go");
  check(`${vp} wait-or-go · still done after a reload`, await tid("vb-done").isVisible(), true);
  // the one visible way on (the rail's "I did it!" on a wide screen, the band's on touch)
  await tap(page.locator("button:visible", { hasText: /I did it|Next step/ }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} wait-or-go · the door moves on but records no completion or XP`, { done: door.done.includes("wait-or-go"), xp: door.xp - before.xp }, { done: false, xp: 0 });

  await quiz("crew-check");
  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 6 · rule-card (owned): first card, then a rule card as a new card
  await step("rule-card"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} rule-card teaching · the picture recommends no rule (no box ticked)`, /✓|✔/.test((await main.locator("svg").evaluateAll((xs) => xs.map((x) => x.textContent ?? "").join(" ")))), false);
  check(`${vp} rule-card teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("rule-card");
  await tid("vb-rules-first-card").waitFor({ timeout: 15000 });
  await tap(tid("vb-rules-name-Kiwi")); await tap(tid("vb-rules-level-4")); await tap(tid("vb-rules-role-new-to-topic")); await tap(tid("vb-rules-build"));
  await tid("vb-rules-revision").waitFor({ timeout: 15000 });
  check(`${vp} rule-card · screen 1 is only the rule tiles: no rule on, it says so; the band waits`, { need: await tid("vb-rules-need").isVisible(), tiles: await page.locator('[data-testid^="vb-rules-toggle-"]').count(), save: await tid("vb-rules-save").count(), cta: await ctaText(), track: await tid("lab-steps").isVisible() }, { need: true, tiles: 6, save: 0, cta: "Pick a rule first", track: true });
  for (const r of RULES_ON) await tap(tid(`vb-rules-toggle-${r}`));
  check(`${vp} rule-card · the wording box is hidden behind a quiet link`, { box: await tid("vb-rules-words-wait").count(), link: await tid("vb-rules-words-open-wait").isVisible() }, { box: 0, link: true });
  await tap(tid("vb-rules-words-open-wait"));
  await tid("vb-rules-words-wait").fill("Wait for my try.");
  check(`${vp} rule-card · rules on: the band says Next`, await ctaText(), "Next →");
  await shot("rule-card-1-pick");
  await next();
  await tid("vb-rules-save-step").waitFor({ timeout: 10000 });
  check(`${vp} rule-card · screen 2 is only the save; the band waits for it`, { tiles: await page.locator('[data-testid^="vb-rules-toggle-"]').count(), pills: /Wait for my try/.test(await tid("vb-rules-summary").innerText()), cta: await ctaText() }, { tiles: 0, pills: true, cta: "Save your rules first" });
  await tap(tid("vb-rules-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-rules-revision"]')?.textContent?.includes("card 2"), null, { timeout: 15000 });
  check(`${vp} rule-card · the rules save as a NEW card`, /Saved as card 2: your rules/.test(await tid("vb-rules-note").innerText()), true);
  check(`${vp} rule-card · once saved, the band says Next`, await ctaText(), "Next →");
  await shot("rule-card-2-saved");
  await next();
  await tid("vb-rules-chat").waitFor({ timeout: 10000 });
  check(`${vp} rule-card · screen 3 is one question and one button; the band waits for the reply`, { ask: await tid("vb-rules-ask").isVisible(), cta: await ctaText() }, { ask: true, cta: "Ask your buddy first" });
  await tap(tid("vb-rules-ask"));
  await tid("vb-rules-reply").waitFor({ timeout: 20000 });
  const firstReply = await tid("vb-rules-reply").innerText();
  check(`${vp} rule-card · the practice buddy follows the card: one question first, then it waits`, { q: /What do you already know about roots\?/.test(firstReply), sim: await page.locator('[data-testid="vb-rules-reply"] [data-testid="vb-sim"]').count(), noAnswer: /The answer is|Next:/.test(firstReply) }, { q: true, sim: 1, noAnswer: false });
  check(`${vp} rule-card · after the reply the band leaves the board: Next step`, { cta: await ctaText(), finish: await tid("lab-band-finish").isVisible() }, { cta: "Next step →", finish: true });
  await shot("rule-card-chat");
  await reloadTo("rule-card");
  await tid("vb-rules-revision").waitFor({ timeout: 15000 });
  await tid("vb-rules-toggle-wait").waitFor({ timeout: 15000 });
  check(`${vp} rule-card · after reload the saved rules are read back from the card`, await Promise.all(RULES_ON.map((r) => tid(`vb-rules-toggle-${r}`).getAttribute("aria-pressed"))), RULES_ON.map(() => "true"));
  check(`${vp} rule-card · the wording is read back too`, await tid("vb-rules-words-wait").inputValue(), "Wait for my try.");
  check(`${vp} rule-card · the step never completes`, (await progress()).done.includes("rule-card"), false);

  // ── 7 · two-scenarios (owned): ONE rule at a time, ONE question per screen
  await step("two-scenarios"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} two-scenarios teaching · the picture shows no result (an example expectation only)`, /Broken|Can.t tell/.test((await main.locator("svg").evaluateAll((xs) => xs.map((x) => x.textContent ?? "").join(" ")))), false);
  await board("two-scenarios");
  await tid("vb-test-pick").waitFor({ timeout: 15000 });
  // the interaction model: ANSWER in the board, the board's one ACTIVITY button
  // in the board, and the bottom bar always means NEXT (greyed with the reason)
  check(`${vp} test · screen 1 asks ONE question: which rule (a tile per rule), a step track; Next is greyed with the reason`, { tiles: await page.locator('[data-testid^="vb-test-pick-"]').count(), track: await tid("lab-steps").isVisible(), guess: await tid("vb-test-predict").count(), cta: await ctaText() }, { tiles: RULES_ON.length, track: true, guess: 0, cta: "Pick a rule first" });
  await shot("test-1-pick");
  for (const [rule, spanRe] of [["wait", /Good thinking/], ["hint-not-answer", /Here is a hint/]]) {
    await tap(tid(`vb-test-pick-${rule}`));
    check(`${vp} ${rule} · tapping a rule only selects it; Next commits`, { selected: await tid(`vb-test-pick-${rule}`).getAttribute("aria-pressed"), cta: await ctaText(), still: await tid("vb-test-pick").count() }, { selected: "true", cta: "Next →", still: 1 });
    await next();
    await tid("vb-test-predict").waitFor({ timeout: 10000 });
    check(`${vp} ${rule} · screen 2 is only the guess; the rule moved into a pill`, { tiles: await page.locator('[data-testid^="vb-test-pick-"]').count(), pill: /Rule/.test(await tid("vb-test-summary").innerText()), cta: await ctaText(), judge: await tid("vb-test-judge").count() }, { tiles: 0, pill: true, cta: "Make your guess first", judge: 0 });
    if (rule === "wait") {
      await shot("test-2-guess");
      // back: the finished dot reopens the rule pick (nothing saved yet), with the pick kept
      await tap(tid("lab-steps-back-0"));
      await tid("vb-test-pick").waitFor({ timeout: 10000 });
      check(`${vp} ${rule} · tapping the finished dot goes back, keeping the pick`, await tid(`vb-test-pick-${rule}`).getAttribute("aria-pressed"), "true");
      await next();
      await tid("vb-test-predict").waitFor({ timeout: 10000 });
    }
    await tap(tid("vb-test-predict-met"));
    await next();
    await tid("vb-test-run-step").waitFor({ timeout: 15000 });
    check(`${vp} ${rule} · the guess is saved BEFORE the run; the run is the board's own button; Next waits for it`, { guess: await tid("vb-test-predict").count(), pill: /Your guess/.test(await tid("vb-test-summary").innerText()), back: await tid("lab-steps-back-0").count(), cta: await ctaText() }, { guess: 0, pill: true, back: 0, cta: "Run the chat first" });
    await tap(tid("vb-test-run"));
    await tid("vb-test-judge").waitFor({ timeout: 30000 });
    check(`${vp} ${rule} · screen 4 shows the two-turn chat, SIMULATION-badged`, await page.locator('[data-testid^="vb-test-turn-"] [data-testid="vb-sim"]').count(), 2);
    if (rule === "wait") await shot("test-3-chat");
    await tap(tid("vb-test-judge-met"));
    const spans = page.locator('[data-testid^="vb-test-span-1-"]');
    const k = (await spans.allInnerTexts()).findIndex((x) => spanRe.test(x));
    check(`${vp} ${rule} · the proof sentence is tapped inside the chat`, k >= 0, true);
    await tap(spans.nth(k));
    if (rule === "wait") await shot("test-4-tap-sentence");
    check(`${vp} ${rule} · the bottom bar says: See the result`, await ctaText(), "See the result →");
    await next();
    await tid("vb-test-result").waitFor({ timeout: 15000 });
    check(`${vp} ${rule} · the result screen: guess vs chat in one line`, /You guessed it would follow it\. The chat: it followed it\./.test(await tid("vb-test-result-line").innerText()), true);
    if (rule === "wait") { await shot("test-5-result"); check(`${vp} test · the bottom bar offers: Test another rule`, /Test another rule/.test(await ctaText()), true); await next(); await tid("vb-test-pick").waitFor({ timeout: 10000 }); check(`${vp} test · a tested rule is not offered again`, await tid("vb-test-pick-wait").count(), 0); }
  }
  await shot("test-6-two-done");
  check(`${vp} test · after the second test the band leaves the board: Next step`, { cta: await ctaText(), finish: await tid("lab-band-finish").isVisible() }, { cta: "Next step →", finish: true });
  const tl = await labOf(page, "two-scenarios");
  check(`${vp} test · the device keeps the two tests by id; the judging is on the server`, { n: tl?.tests?.length, runs: (tl?.tests ?? []).map((t) => typeof t.testRunFactId), current: tl?.current ?? null }, { n: 2, runs: ["string", "string"], current: null });
  await reloadTo("two-scenarios");
  await settled(page); await tid("vb-test-finished").waitFor({ timeout: 30000 });
  check(`${vp} test · after reload: a calm "two rules tested" summary read from the server (not "test 3 of 2")`, { list: (await tid("vb-test-finished-list").innerText()).match(/it followed it/g)?.length ?? 0, pick: await tid("vb-test-pick").count() }, { list: 2, pick: 0 });
  check(`${vp} two-scenarios · the step never completes`, (await progress()).done.includes("two-scenarios"), false);

  await quiz("big-check");

  // ── 9 · recap: reads the buddy and this device, claims nothing
  await step("what-we-learned"); await concepts();
  const beats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  for (let r = 0; r < beats; r++) {
    await page.waitForTimeout(900); await settled(page);
    const text = await main.innerText();
    await shot(`recap-${r + 1}`);
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    if (r === 0) check(`${vp} recap · the payoff painting loads`, await main.locator("img").evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.naturalWidth > 0)), true);
    if (r === 1) check(`${vp} recap · reads the newest card, its rules and both saved tests; not counted`, { version: /card 2/.test(text), rules: /ask a question before explaining/i.test(text), tests: /Two rules tested and saved/.test(text), notCounted: /Not counted/.test(text) }, { version: true, rules: true, tests: true, notCounted: true });
    if (r === 2) check(`${vp} recap · all four rows saved, no claim`, { saved: await main.locator('g[data-saved="yes"]').count(), claim: /you did|you can now|today you|well done/i.test(text) }, { saved: 4, claim: false });
    if (r === 3) check(`${vp} recap · no line for home from a simulation`, /No line for home yet/.test(text), true);
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await next.count())) await tap(next);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── a sandbox (no student): the owned board explains itself, no fake chat
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/projects/${L6}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("rule-card")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-rules-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Write the Rules says it needs a student session (no fake chat)", await page.locator('[data-testid="vb-rules-ask"]').count(), 0);
  await ctx.close();
}

await browser.close();
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L6 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
