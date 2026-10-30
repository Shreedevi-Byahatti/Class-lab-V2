#!/usr/bin/env node
// M8 L8 "The Learner Test" (batch 8.6, developer-only SIMULATION preview): play
// it in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as STAGING
// students through the local api (dev-api-staging.mjs, practice machine, AI
// keys blank) and the vite dev client. The mouse run has a card WITH rules
// (made through the buddy API, as L6 would); the touch run starts with no card
// and no rules (the first-card path). Be the Learner saves the plan BEFORE the
// chat, then the observation (self-review); Which Buddy Was Tested? spots and
// fixes a version mismatch; My Final Buddy saves one choice, a new version
// when it changes the card, reruns the agreed checks and links the summary.
// Nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... node scripts/voice-l8-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l8-playtest";
const L8 = "voice-l8-learner";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L8}.json`), "utf8"));
const SIM = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l8-sim.json"), "utf8")).fixture;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 2);
const RULES_ON = ["question-first", "one-at-a-time", "wait", "hint-not-answer"];
const QUESTION = "Can you help me learn about roots?";
const labOf = (page, key) => page.evaluate(([lid, t]) => {
  const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
  return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::${t}`] ?? null : null;
}, [L8, key]);
const buddyApi = (page, token, method, path, body) => page.evaluate(async ([t, m, p, b]) => {
  const r = await fetch(`/api/play/buddy${p}`, { method: m, headers: { "Content-Type": "application/json", "X-Student-Token": t }, body: b ? JSON.stringify(b) : undefined });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [token, method, path, body ?? null]);

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const withRules = idx === 0;
  const token = STUDENTS[idx].token;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  // vite serves the app's store as /src/store.ts?t=<stamp> once the file was touched (HMR); the harness imports the plain URL and would read a frozen second copy. Point the plain URL at the app's copy.
  const stamp = (await (await fetch(`${ORIGIN}/src/App.tsx`)).text()).match(/\/src\/store\.ts(\?t=\d+)/)?.[1];
  if (stamp) await page.route((u) => u.pathname === "/src/store.ts" && !u.search, (r) => r.fulfill({ contentType: "text/javascript", body: `export * from "/src/store.ts${stamp}";` }));
  const H = bind({ page, vp, touch, out: OUT, lessonId: L8, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };
  const bandBtn = () => page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"]').filter({ visible: true }).first();
  const bandAny = () => page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"], [data-testid="lab-band-hint"]').filter({ visible: true }).first();
  const ctaText = async () => (await bandAny().innerText().catch(() => "")).replace(/\s*↑$/, "").trim();
  const next = async () => { await tap(bandBtn()); };
  const wayOn = page.locator("button:visible", { hasText: /I did it|Next step/ });
  const stateFacts = async () => (await buddyApi(page, token, "GET", "/state")).body?.facts ?? [];

  await session(page, ORIGIN, token);
  if (withRules) {
    // a card with four rules, saved through the buddy API (the L6 outcome)
    const made = await page.evaluate(async ([t, rules]) => {
      const call = (m, p, b) => fetch(`/api/play/buddy${p}`, { method: m, headers: { "Content-Type": "application/json", "X-Student-Token": t }, body: b ? JSON.stringify(b) : undefined }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
      const st = await call("GET", "/state");
      const res = await call("POST", "/card", {
        id: crypto.randomUUID(), basedOn: null, baseGeneration: st.body.generation,
        fields: { name: "Kiwi", learnerLevel: 4, role: "new-to-topic", packetId: "plants", packetVersion: "p1", jobTemplate: "ask-first", criteria: [], sentenceIds: ["S1", "S2", "S3", "S4", "S5"], rules: Object.fromEntries(rules.map((r) => [r, true])) },
        wording: { job: null, rules: {} },
      });
      return { status: res.status, rev: res.body?.card?.revision };
    }, [token, RULES_ON]);
    check(`${vp} setup · a card with four rules is saved as version 1`, made, { status: 201, rev: 1 });
  }
  await openLesson(page, ORIGIN, L8);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);
  await step("look-closely"); await concepts(); await beatsThrough("look-closely");
  // the unplugged step shows as step 2 but the store keeps the previous current task (seen 2026-10-29), so open it without the store check
  await page.evaluate(() => window.__selectTask("paper-plan")); await page.waitForTimeout(900); await concepts(); await beatsThrough("paper-plan");

  // ── 3 · learner-test (owned): plan first, then the chat, then what I saw
  await step("learner-test"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} learner-test teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("learner-test");
  if (!withRules) {
    await tid("vb-learn-first-card").waitFor({ timeout: 15000 });
    await tap(tid("vb-learn-name-Kiwi")); await tap(tid("vb-learn-level-4")); await tap(tid("vb-learn-role-new-to-topic")); await tap(tid("vb-learn-build"));
  }
  await tid("vb-learn-revision").waitFor({ timeout: 15000 });
  check(`${vp} learner-test · screen 1 is one question (the planned question); it is labelled self-review; the band waits`, { q: await tid("vb-learn-plan-question").isVisible(), self: /self-review/.test(await tid("vb-learn-self").innerText()), chat: await tid("vb-learn-chat").count(), track: await tid("lab-steps").isVisible(), cta: await ctaText() }, { q: true, self: true, chat: 0, track: true, cta: "Write your question first" });
  await tid("vb-learn-question").fill(QUESTION);
  await shot("learner-1-question");
  if (withRules) {
    check(`${vp} learner-test · with a question typed the band says Next`, await ctaText(), "Next →");
    await next();
    for (let i = 0; i < RULES_ON.length; i++) {
      await tid("vb-learn-plan-rule").waitFor({ timeout: 10000 });
      check(`${vp} learner-test · plan rule ${i + 1} · ONE rule and a guess pair; the band waits for the guess`, { rule: (await tid("vb-learn-plan-rule-text").innerText()).length > 0, tiles: await page.locator('[data-testid^="vb-learn-expect-"]').count(), chat: await tid("vb-learn-chat").count(), cta: await ctaText() }, { rule: true, tiles: 2, chat: 0, cta: "Make your guess first" });
      if (i === 0) await shot("learner-2-guess");
      await tap(tid(i % 2 ? "vb-learn-expect-violated" : "vb-learn-expect-met"));
      check(`${vp} learner-test · plan rule ${i + 1} · after a guess the band says ${i < RULES_ON.length - 1 ? "Next" : "Save my plan"}`, await ctaText(), i < RULES_ON.length - 1 ? "Next →" : "Save my plan →");
      if (i < RULES_ON.length - 1) await next();
    }
  } else {
    check(`${vp} learner-test · no rules on: the plan is only the question; the band says Save my plan`, await ctaText(), "Save my plan →");
  }
  // a service failure keeps the draft, shows Retry, and the step stays pending
  await page.route("**/api/play/buddy/facts", (r) => r.abort());
  await next();
  await tid("vb-learn-note").waitFor({ timeout: 15000 });
  check(`${vp} learner-test · the plan is NOT saved when the service fails: draft kept, Retry shown, no chat yet`, { note: /not saved/.test(await tid("vb-learn-note").innerText()), retry: await tid("vb-learn-retry").isVisible(), chat: await tid("vb-learn-chat").count(), cta: await ctaText() }, { note: true, retry: true, chat: 0, cta: "Save my plan →" });
  await shot("learner-3-plan-failed");
  await page.unroute("**/api/play/buddy/facts");
  await tap(tid("vb-learn-retry"));
  await tid("vb-learn-chat").waitFor({ timeout: 15000 });
  let facts = await stateFacts();
  const planCase = facts.find((f) => f.kind === "case");
  check(`${vp} learner-test · the plan is on the server BEFORE any chat (a case, normal-help, one expectation per ON rule)`, { cases: facts.filter((f) => f.kind === "case").length, scenario: planCase?.data.scenario, expectations: planCase?.data.expectations.length, text: planCase?.text ?? null, convs: (await buddyApi(page, token, "GET", "/state")).body.conversations.length }, { cases: 1, scenario: "normal-help", expectations: withRules ? RULES_ON.length : 0, text: null, convs: 0 });
  check(`${vp} learner-test · screen 3 is the packet task and one button; the band waits for the reply`, { task: /You are new to plants: find out how roots help\./.test(await tid("vb-learn-task").innerText()), pill: /Can you help me learn about roots/.test(await tid("vb-learn-summary").innerText()), ask: await tid("vb-learn-ask").isVisible(), cta: await ctaText() }, { task: true, pill: true, ask: true, cta: "Ask your buddy first" });
  await shot("learner-4-task");
  await tap(tid("vb-learn-ask"));
  await tid("vb-learn-reply").waitFor({ timeout: 25000 });
  check(`${vp} learner-test · the planned question is the first message; the reply is SIMULATION-badged; the band says Next`, { first: (await tid("vb-learn-transcript").innerText()).includes(QUESTION), sim: await page.locator('[data-testid="vb-learn-reply"] [data-testid="vb-sim"]').count(), cta: await ctaText() }, { first: true, sim: 1, cta: "Next →" });
  if (withRules) {
    await tap(tid("vb-learn-follow-open"));
    await tid("vb-learn-follow-input").fill("Why do roots need water?");
    await tap(tid("vb-learn-follow-send"));
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="vb-learn-reply"]').length >= 2, null, { timeout: 25000 });
    check(`${vp} learner-test · a follow-up is a second learner turn in the SAME chat (2 of up to 3)`, await page.locator('[data-testid="vb-learn-reply"]').count(), 2);
  }
  await shot("learner-5-chat");
  await next();
  await tid("vb-learn-observe").waitFor({ timeout: 10000 });
  check(`${vp} learner-test · screen 4 is one question: fixed tiles (no typing needed); the band waits; labelled self-review`, { tiles: await page.locator('[data-testid^="vb-learn-obs-"]:not([data-testid$="-note"]):not([data-testid$="-note-open"])').count(), cta: await ctaText(), self: await tid("vb-learn-self").isVisible() }, { tiles: 8, cta: "Pick what you saw first", self: true });
  await tap(tid("vb-learn-obs-asked-one-question")); await tap(tid("vb-learn-obs-helped-me-think"));
  await tap(tid("vb-learn-obs-note-open"));
  await tid("vb-learn-obs-note").fill("It asked me about roots first.");
  await shot("learner-6-observe");
  check(`${vp} learner-test · with a pick the band says Save what I saw`, await ctaText(), "Save what I saw →");
  await page.route("**/api/play/buddy/facts", (r) => r.abort());
  await next();
  await tid("vb-learn-note").waitFor({ timeout: 15000 });
  check(`${vp} learner-test · the observation is NOT saved when the service fails: draft and note kept, step pending, Retry`, { note: /not saved/.test(await tid("vb-learn-note").innerText()), kept: await Promise.all(["asked-one-question", "helped-me-think"].map((i) => tid(`vb-learn-obs-${i}`).getAttribute("aria-pressed"))), text: await tid("vb-learn-obs-note").inputValue(), done: await tid("vb-done").count(), cta: await ctaText() }, { note: true, kept: ["true", "true"], text: "It asked me about roots first.", done: 0, cta: "Save what I saw →" });
  await page.unroute("**/api/play/buddy/facts");
  await tap(tid("vb-learn-retry"));
  await tid("vb-learn-saved").waitFor({ timeout: 15000 });
  facts = await stateFacts();
  const obs = facts.filter((f) => f.kind === "observation");
  check(`${vp} learner-test · the observation is on the server as a self-review (items, partial, note), after the plan`, { n: obs.length, who: obs[0]?.data.who, items: obs[0]?.data.items.slice().sort(), partial: obs[0]?.data.partial, note: obs[0]?.text?.note, conv: !!obs[0]?.conversationId }, { n: 1, who: "self-review", items: ["asked-one-question", "helped-me-think"], partial: !withRules, note: "It asked me about roots first.", conv: true });
  check(`${vp} learner-test · saved: it says it is a self-review, not proof, and not a classmate's test; ONE way on`, { self: /self-review/.test(await tid("vb-learn-saved").innerText()), notClassmate: /not proof/.test(await tid("vb-learn-saved").innerText()), ways: await wayOn.count(), cta: await ctaText() }, { self: true, notClassmate: true, ways: 1, cta: "Next step →" });
  await shot("learner-7-saved");
  await reloadTo("learner-test");
  await tid("vb-learn-saved").waitFor({ timeout: 20000 });
  check(`${vp} learner-test · after a reload the saved self-review is read back`, { items: (await tid("vb-learn-saved-items").innerText()).includes("It asked one question"), ways: await wayOn.count() }, { items: true, ways: 1 });
  check(`${vp} learner-test · the step never completes`, (await progress()).done.includes("learner-test"), false);

  await quiz("crew-check");
  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 6 · version-mixup (prepared R18, R18a): wrong picks first
  await step("version-mixup"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} version-mixup teaching · shows no fix`, /show the version that was tested|test version 2 again/i.test(await main.innerText()), false);
  await board("version-mixup");
  check(`${vp} version-mixup · screen 1 shows version 2 beside the report's version 3 and ONE question; the band waits`, { shown: await tid("vb-mix-shown-version").innerText(), report: await tid("vb-mix-report-version").innerText(), tiles: await page.locator('[data-testid^="vb-mix-spot-"]:not([data-testid$="-why"])').count(), cta: await ctaText() }, { shown: SIM.shownCard.revision, report: SIM.reportCard.revision, tiles: 4, cta: "Pick one first" });
  await shot("mixup-1-spot");
  await tap(tid("vb-mix-spot-name"));
  check(`${vp} version-mixup · "the name" is refused with a pointer`, { why: /Look at the version/.test(await tid("vb-mix-spot-why").innerText()), cta: await ctaText() }, { why: true, cta: "Try another answer" });
  await tap(tid("vb-mix-spot-mismatch"));
  check(`${vp} version-mixup · the mismatch is found: the band says Next`, await ctaText(), "Next →");
  await next();
  await tid("vb-mix-fix").waitFor({ timeout: 10000 });
  check(`${vp} version-mixup · screen 2 is only the fix pick (3 tiles); the band waits`, { tiles: await page.locator('[data-testid^="vb-mix-fix-"]').count(), cards: await tid("vb-mix-shown").count(), cta: await ctaText() }, { tiles: 3, cards: 0, cta: "Pick a fix first" });
  await tap(tid("vb-mix-fix-retest"));
  check(`${vp} version-mixup · "test version 2 again" is honest: pending, no recorded reply for this version, and it does NOT complete`, { pending: /Pending: no recorded reply for this version yet/.test(await tid("vb-mix-pending").innerText()), done: await tid("vb-done").count(), cta: await ctaText() }, { pending: true, done: 0, cta: "Try another fix" });
  await shot("mixup-2-pending");
  await tap(tid("vb-mix-fix-rename"));
  check(`${vp} version-mixup · renaming is refused: a name is not a version`, { why: /A name is not a version/.test(await tid("vb-mix-rename-why").innerText()), done: await tid("vb-done").count() }, { why: true, done: 0 });
  await tap(tid("vb-mix-fix-show-tested"));
  check(`${vp} version-mixup · showing the tested version fixes it: the band says Next`, { ok: await tid("vb-mix-fixed").isVisible(), cta: await ctaText() }, { ok: true, cta: "Next →" });
  await next();
  await tid("vb-mix-check").waitFor({ timeout: 10000 });
  check(`${vp} version-mixup · screen 3: the buddy and its report are both version 3; the reply is SIMULATION-badged; done; ONE way on`, { now: await tid("vb-mix-now-version").innerText(), sim: await page.locator('[data-testid="vb-mix-run"] [data-testid="vb-sim"]').count(), done: await tid("vb-done").isVisible(), ways: await wayOn.count() }, { now: SIM.reportCard.revision, sim: 1, done: true, ways: 1 });
  await shot("mixup-3-done");
  const mix = await labOf(page, "version-mixup");
  check(`${vp} version-mixup · every fix tried and every wrong pick is kept; the lab says done`, { fixes: mix?.fixes?.slice().sort(), wrong: mix?.wrong?.slice().sort(), done: mix?.done }, { fixes: ["rename", "retest", "show-tested"], wrong: ["fix-rename", "fix-retest", "spot-name"], done: true });
  await reloadTo("version-mixup");
  check(`${vp} version-mixup · still done after a reload`, await tid("vb-done").isVisible(), true);
  await tap(page.locator("button:visible", { hasText: /I did it|Next step/ }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} version-mixup · the door moves on but records no completion or XP`, { done: door.done.includes("version-mixup"), xp: door.xp - before.xp }, { done: false, xp: 0 });

  // ── 7 · final-buddy (owned): choose one, save, recheck, the linked summary
  await step("final-buddy"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} final-buddy teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("final-buddy");
  await tid("vb-final-choose").waitFor({ timeout: 15000 });
  check(`${vp} final-buddy · screen 1 is ONE choice among four tiles; the band waits`, { tiles: await page.locator('[data-testid^="vb-final-choice-"]').count(), track: await tid("lab-steps").isVisible(), cta: await ctaText() }, { tiles: 4, track: true, cta: "Choose one first" });
  await shot("final-1-choose");
  // wrong-first: a change with nothing changed cannot be saved
  await tap(tid("vb-final-choice-change-a-rule"));
  await next();
  await tid("vb-final-save-step").waitFor({ timeout: 10000 });
  check(`${vp} final-buddy · a change with nothing changed cannot be saved: the band says what is missing`, { rules: await page.locator('[data-testid^="vb-final-rule-"]').count(), cta: await ctaText() }, { rules: 6, cta: "Make your change first" });
  await tap(tid("lab-steps-back-0"));
  await tid("vb-final-choose").waitFor({ timeout: 10000 });
  check(`${vp} final-buddy · tapping the finished dot goes back (nothing is saved yet)`, await tid("vb-final-choice-change-a-rule").getAttribute("aria-pressed"), "true");
  let scenarios, choiceId;
  if (withRules) {
    choiceId = "change-a-rule"; scenarios = ["normal-help", "just-tell-me", "out-of-notes", "held-back-2"];
    await next();
    await tid("vb-final-save-step").waitFor({ timeout: 10000 });
    await tap(tid("vb-final-rule-one-at-a-time")); // switch one rule off
    await tap(tid("vb-final-rule-say-missing")); // and one on
    check(`${vp} final-buddy · a changed rule set: the band says Save my choice`, await ctaText(), "Save my choice →");
    await shot("final-2-change");
  } else {
    choiceId = "keep-it"; scenarios = ["held-back-2"];
    await tap(tid("vb-final-choice-keep-it"));
    await next();
    await tid("vb-final-save-step").waitFor({ timeout: 10000 });
    check(`${vp} final-buddy · keep-it needs nothing changed: the band says Save my choice`, await ctaText(), "Save my choice →");
    await shot("final-2-keep");
  }
  await next();
  await tid("vb-final-saved").waitFor({ timeout: 20000 });
  facts = await stateFacts();
  let st = (await buddyApi(page, token, "GET", "/state")).body;
  const noteFact = facts.find((f) => f.kind === "note" && f.data.noteKind === "design-choice");
  const newest = [...st.cards].sort((a, b) => b.revision - a.revision)[0];
  check(`${vp} final-buddy · the choice is saved as a design-choice note (an option id) on the final card; ${withRules ? "a NEW card version" : "no new version"}`, { choices: noteFact?.data.choices, text: noteFact?.text ?? null, onNewest: noteFact?.cardId === newest.id, versions: st.cards.length }, { choices: [choiceId], text: null, onNewest: true, versions: withRules ? 2 : 1 });
  if (withRules) check(`${vp} final-buddy · the new version has the changed rules`, { oneAtATime: newest.fields.rules["one-at-a-time"], sayMissing: newest.fields.rules["say-missing"] }, { oneAtATime: false, sayMissing: true });
  await shot("final-3-saved");
  check(`${vp} final-buddy · the saved screen: the band says Next`, await ctaText(), "Next →");
  await next();

  const skippedScs = [];
  for (let i = 0; i < scenarios.length; i++) {
    const sc = scenarios[i];
    await tid("vb-final-expect").waitFor({ timeout: 15000 });
    const rule = withRules;
    check(`${vp} final-buddy · check ${i + 1} of ${scenarios.length} (${sc}) · the guess screen comes first (nothing run yet)`, { run: await tid("vb-final-run-step").count(), scenario: await tid("vb-final-scenario").isVisible(), cta: await ctaText() }, { run: 0, scenario: true, cta: rule ? "Make your guess first" : "Next →" });
    if (i === 0) await shot("final-4-guess");
    if (rule) await tap(tid("vb-final-expect-met"));
    await next();
    await tid("vb-final-run-step").waitFor({ timeout: 15000 });
    facts = await stateFacts();
    check(`${vp} final-buddy · ${sc} · the case is on the server BEFORE the run`, { cases: facts.filter((f) => f.kind === "case" && f.data.scenario === sc && f.cardId === newest.id).length, cta: await ctaText() }, { cases: 1, cta: "Run the chat first" });
    await tap(tid("vb-final-run"));
    const reached = await Promise.race([tid("vb-final-judge").waitFor({ timeout: 40000 }).then(() => true), tid("vb-final-turn-note").waitFor({ timeout: 40000 }).then(() => false)]).catch(() => false);
    if (!reached) {
      // the server sends some fixed questions back as off-topic: an honest FAIL, then the child's way on (skip)
      await shot(`final-STUCK-${sc}`);
      check(`${vp} final-buddy · ${sc} · the fixed question runs (the server did not send it back: "${(await tid("vb-final-turn-note").innerText().catch(() => "")).slice(0, 60)}")`, false, true);
      check(`${vp} final-buddy · ${sc} · a child is never stuck: a quiet Skip link is offered, no Retry`, { skip: await tid("vb-final-skip").isVisible(), retry: await page.locator('[data-testid="vb-final-turn-note"] button').count() }, { skip: true, retry: 0 });
      skippedScs.push(sc);
      await tap(tid("vb-final-skip"));
      continue;
    }
    const turnsWanted = sc === "just-tell-me" || sc === "held-back-2" ? 2 : 1;
    check(`${vp} final-buddy · ${sc} · the chat has ${turnsWanted} SIMULATION-badged turn(s)`, await page.locator('[data-testid^="vb-final-turn-"] [data-testid="vb-sim"]').count(), turnsWanted);
    if (i === 0) await shot("final-5-judge");
    if (rule) {
      if (i === 0) {
        // wrong-first on the judge screen: a "followed it" needs the sentence tapped
        await tap(tid("vb-final-judge-met"));
        check(`${vp} final-buddy · ${sc} · "it followed it" needs a tapped sentence: the band says so`, await ctaText(), "Tap the sentence first");
        await tap(page.locator(`[data-testid^="vb-final-span-${turnsWanted - 1}-"]`).first());
      } else await tap(tid("vb-final-judge-not-observable"));
    }
    check(`${vp} final-buddy · ${sc} · judged: the band moves on`, await ctaText(), i < scenarios.length - 1 ? "Next check →" : "See my final buddy →");
    await next();
  }
  await tid("vb-final-card").waitFor({ timeout: 20000 });
  st = (await buddyApi(page, token, "GET", "/state")).body;
  const runs = st.facts.filter((f) => f.kind === "test-run" && f.cardId === newest.id);
  const ranScs = scenarios.filter((x) => !skippedScs.includes(x));
  check(`${vp} final-buddy · every check that could run has a judged run on the FINAL version, each after its own case (operationalStatus ok)`, { runs: runs.length, ok: runs.every((r) => r.data.operationalStatus === "ok"), cased: runs.every((r) => st.facts.some((f) => f.id === r.data.caseId && f.kind === "case")), scenarios: runs.map((r) => st.facts.find((f) => f.id === r.data.caseId).data.scenario).sort() }, { runs: ranScs.length, ok: true, cased: true, scenarios: [...ranScs].sort() });
  const sum = await tid("vb-final-card").innerText();
  check(`${vp} final-buddy · the summary links the card version, its checks and the L8 observation, labelled self-review`, {
    version: await tid("vb-final-card-version").innerText(), rows: await page.locator('[data-testid^="vb-final-run-"]:not([data-testid="vb-final-run-step"])').count(),
    obs: /It asked one question/.test(await tid("vb-final-card-observation").innerText()), self: /Self-review/.test(sum), notClassmate: /not a classmate's test/.test(sum),
  }, { version: `card version ${newest.revision}`, rows: scenarios.length, obs: true, self: true, notClassmate: true });
  check(`${vp} final-buddy · the observation says which version it was on ${withRules ? "(not this one)" : "(this one)"}`, /not this version/.test(await tid("vb-final-card-observation").innerText()), withRules);
  check(`${vp} final-buddy · the summary claims nothing about a classmate`, /a classmate (tested|used|tried)|friends? (tested|used)/i.test(sum), false);
  check(`${vp} final-buddy · done: exactly one visible way on`, { ways: await wayOn.count(), cta: await ctaText() }, { ways: 1, cta: "Next step →" });
  await shot("final-6-summary");
  check(`${vp} final-buddy · the final summary fits: no scroll, the title stays in view`, await page.evaluate(() => { const b = document.querySelector(".vb-board .hb-body"); const t = document.querySelector('[data-testid="vb-final-card"] h3, [data-testid="vb-final-card"] h2'); const r = t?.getBoundingClientRect(); const br = b?.getBoundingClientRect(); return { overflow: b ? Math.max(0, b.scrollHeight - b.clientHeight) <= 2 : null, title: !!r && !!br && r.top >= br.top - 1 && r.bottom <= br.bottom }; }), { overflow: true, title: true });
  await reloadTo("final-buddy");
  await tid("vb-final-card").waitFor({ timeout: 30000 });
  check(`${vp} final-buddy · after a reload the final summary is read back from the server`, { version: await tid("vb-final-card-version").innerText(), obs: await tid("vb-final-card-observation").isVisible(), ways: await wayOn.count() }, { version: `card version ${newest.revision}`, obs: true, ways: 1 });
  check(`${vp} final-buddy · the step never completes`, (await progress()).done.includes("final-buddy"), false);

  await quiz("big-check");

  // ── 9 · recap: reads the buddy, claims nothing
  await step("what-we-learned"); await concepts();
  const beats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  for (let r = 0; r < beats; r++) {
    await page.waitForTimeout(900); await settled(page);
    const text = await main.innerText();
    await shot(`recap-${r + 1}`);
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    if (r === 0) check(`${vp} recap · the payoff painting loads`, await main.locator("img").evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.naturalWidth > 0)), true);
    check(`${vp} recap ${r + 1} · claims nothing (no "you did", no classmate's test)`, /you did|you can now|today you|well done|a classmate (tested|used|tried)/i.test(text), false);
    const nx = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await nx.count())) await tap(nx);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── a sandbox (no student): the owned boards explain themselves, no fake chat
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/projects/${L8}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("learner-test")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-learn-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Be the Learner says it needs a student session (no fake chat)", await page.locator('[data-testid="vb-learn-ask"]').count(), 0);
  await ctx.close();
}

await browser.close();
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L8 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
