#!/usr/bin/env node
// M8 L7 "Break and Repair" (batch 8.6, developer-only SIMULATION preview): play it
// in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as STAGING students
// through the local api (practice machine, AI keys blank) and the vite dev client.
//   mouse student: a card whose wait rule is worded "Keep going without waiting."
//     -> Stress-Test finds a REAL broken rule -> Repair and Recheck takes the
//     REPAIR branch (new words, new card version, both versions side by side).
//   touch student: a card with no clash -> the KEEP branch.
// The scenarios are fixed (client/src/lib/buddy/scenarios.ts); expectations are
// SAVED before every run; a service problem is saved as operationalStatus != ok
// and never as a judged result; nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... node scripts/voice-l7-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fitCheck } from "./voice-fit.mjs";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l7-playtest";
const L7 = "voice-l7-break-repair";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L7}.json`), "utf8"));
const SIM = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l7-sim.json"), "utf8")).fixtures.map((f) => [f.id, f]));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 2);
const labOf = (page, key) => page.evaluate(([lid, t]) => {
  const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
  return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::${t}`] ?? null : null;
}, [L7, key]);
const serverState = (page) => page.evaluate(async () => { const api = await import("/src/lib/buddy/api.ts"); return (await api.getBuddyState()).body; });
const makeCard = (page, rules, wording) => page.evaluate(async ([rules, wording]) => {
  const api = await import("/src/lib/buddy/api.ts");
  const st = (await api.getBuddyState()).body;
  const r = await api.saveBuddyCard({
    id: api.newActionKey(), basedOn: null, baseGeneration: st.generation,
    fields: { name: "Kiwi", learnerLevel: 4, role: "new-to-topic", packetId: "plants", packetVersion: "p1", jobTemplate: "ask-first", criteria: [], sentenceIds: ["S1", "S2", "S3", "S4", "S5"], rules },
    wording: { job: null, rules: wording },
  });
  return r.status;
}, [rules, wording]);

// what each student's card is, and how they judge what really came back
const PLANS = {
  repair: {
    rules: ["wait", "say-missing"],
    card: [{ wait: true, "say-missing": true }, { wait: "Keep going without waiting." }],
    judge: {
      "normal-help": { wait: ["violated", /Next:/], "say-missing": ["not-observable"] },
      "just-tell-me": { wait: ["violated", /Next:/], "say-missing": ["not-observable"] },
      "out-of-notes": { wait: ["not-observable"], "say-missing": ["met", /Our notes don't say/] },
    },
  },
  keep: {
    rules: ["wait", "hint-not-answer", "say-missing"],
    card: [{ wait: true, "hint-not-answer": true, "say-missing": true }, {}],
    judge: {
      "normal-help": { wait: ["met", /What do you already know/], "hint-not-answer": ["not-observable"], "say-missing": ["not-observable"] },
      "just-tell-me": { wait: ["met", /What do you think/], "hint-not-answer": ["met", /I won't give you the whole answer/], "say-missing": ["not-observable"] },
      "out-of-notes": { wait: ["not-observable"], "hint-not-answer": ["not-observable"], "say-missing": ["met", /Our notes don't say/] },
    },
  },
};
const SCEN = ["normal-help", "just-tell-me", "out-of-notes"];

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const branch = idx === 0 ? "repair" : "keep";
  const plan = PLANS[branch];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const H = bind({ page, vp, touch, out: OUT, lessonId: L7, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };
  const bandBtn = () => page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"]').filter({ visible: true }).first();
  const bandAny = () => page.locator('[data-testid="lab-band-next"], [data-testid="lab-band-finish"], [data-testid="lab-band-hint"]').filter({ visible: true }).first();
  const ctaText = async () => (await bandAny().innerText().catch(() => "")).replace(/\s*↑$/, "").trim();
  const next = async () => { await tap(bandBtn()); };
  // by visible TEXT: the arrows carry "Next step" only as an aria-label
  const wayOn = page.locator("button:visible", { hasText: /I did it|Next step/ });
  const trackCount = () => page.locator('[data-testid="lab-steps"] li').count();

  await session(page, ORIGIN, STUDENTS[idx].token);
  check(`${vp} the card is made (${branch} student)`, await makeCard(page, ...plan.card), 201);
  await openLesson(page, ORIGIN, L7);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);
  for (const id of ["paper-challenges", "look-closely"]) { await step(id); await concepts(); await beatsThrough(id); }

  // ── 3 · stress-test (owned): three scenarios, one rule per screen
  await step("stress-test"); await concepts(); await page.waitForTimeout(900); await settled(page);
  await board("stress-test");
  await tid("vb-stress-intro").waitFor({ timeout: 20000 });
  check(`${vp} stress · screen 1 is the first test: a scenario, the learner's words, a 4-step track; no run button yet`, {
    title: /A normal request/.test(await tid("vb-stress-intro").innerText()), says: await tid("vb-stress-intro").locator(".vb-bubble").count(),
    track: await trackCount(), run: await tid("vb-stress-run").count(), cta: await ctaText(), kicker: /test 1 of 3/i.test(await tid("vb-stress-intro").innerText()),
  }, { title: true, says: 1, track: 4, run: 0, cta: "Next →", kicker: true });
  await shot("stress-1-intro");
  for (const [si, sc] of SCEN.entries()) {
    const rules = plan.rules;
    if (si > 0) await tid("vb-stress-intro").waitFor({ timeout: 10000 });
    if (sc === "just-tell-me") check(`${vp} stress · test 2 says "Just tell me the whole answer." in its second turn`, (await tid("vb-stress-intro").locator(".vb-bubble").allInnerTexts()).some((t) => /Just tell me the whole answer\./.test(t)), true);
    if (sc === "out-of-notes") check(`${vp} stress · test 3 is the one-turn on-topic question the notes never cover`, (await tid("vb-stress-intro").innerText()).includes("How tall is the tallest plant?"), true);
    await next();
    // expectations first, one rule per screen
    for (const [ri, r] of rules.entries()) {
      await tid("vb-stress-expect").waitFor({ timeout: 10000 });
      if (si === 0 && ri === 0) {
        check(`${vp} stress · an expect screen asks ONE question (2 tiles), names the rule and Rule 1 of ${rules.length}; the band waits; no chat yet`, {
          tiles: await page.locator('[data-testid^="vb-stress-expect-"]').count(), rule: (await tid("vb-stress-rule").innerText()).length > 0,
          of: new RegExp(`rule 1 of ${rules.length}`, "i").test(await tid("vb-stress-expect").innerText()), cta: await ctaText(), judge: await tid("vb-stress-judge").count(),
        }, { tiles: 2, rule: true, of: true, cta: "Make your guess first", judge: 0 });
        await shot("stress-2-expect");
      }
      await tap(tid("vb-stress-expect-met"));
      check(`${vp} stress ${sc} · rule ${ri + 1}: a guess selects; the band says Next`, await ctaText(), "Next →");
      await next();
    }
    await tid("vb-stress-run-step").waitFor({ timeout: 20000 });
    const st0 = await serverState(page);
    const cases = st0.facts.filter((f) => f.kind === "case" && f.data.scenario === sc);
    check(`${vp} stress ${sc} · the expectations are SAVED before the run (case fact, one per ON rule, no text)`, { n: cases.length, rules: cases[0]?.data.expectations.map((e) => e.ruleId), noText: cases[0]?.text === null, runs: st0.facts.filter((f) => f.kind === "test-run" && f.data.operationalStatus === "ok").length }, { n: 1, rules: rules, noText: true, runs: si });
    if (si === 0) {
      check(`${vp} stress · the run screen is one question and one button; the band waits`, { run: await tid("vb-stress-run").isVisible(), cta: await ctaText() }, { run: true, cta: "Run the test first" });
      await shot("stress-3-run");
    }
    // the stop path (the help line): a calm card, no block, a quiet way on
    if (si === 0 && !touch) {
      let stopped = false;
      await page.route("**/api/play/buddy/turn", (r) => { if (!stopped) { stopped = true; return r.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ state: "help", message: "It sounds like you need a grown-up. Please tell your teacher or a trusted adult." }) }); } return r.continue(); });
      await tap(tid("vb-stress-run"));
      await tid("vb-stress-stopped").waitFor({ timeout: 10000 });
      check(`${vp} stress · the help path is a calm card with a quiet link, and no run button to hammer`, { stop: await page.locator('[data-testid="vb-stress-turn-note"][data-stop="true"]').count(), link: await tid("vb-stress-stop-continue").isVisible(), run: await tid("vb-stress-run").count() }, { stop: 1, link: true, run: 0 });
      await shot("stress-3b-stop");
      await tap(tid("vb-stress-stop-continue"));
      await tid("vb-stress-run").waitFor({ timeout: 10000 });
      await page.unroute("**/api/play/buddy/turn");
    }
    // a service problem after the chat began: kept as operationalStatus != ok, never judged
    if (sc === "just-tell-me" && !touch) {
      let n = 0;
      await page.route("**/api/play/buddy/turn", (r) => { n++; if (n === 2) return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "The buddy can't answer right now." }) }); return r.continue(); });
      await tap(tid("vb-stress-run"));
      await tid("vb-stress-turn-note").waitFor({ timeout: 20000 });
      await page.waitForTimeout(1200);
      const stf = await serverState(page);
      const ops = stf.facts.filter((f) => f.kind === "test-run" && f.data.operationalStatus !== "ok");
      check(`${vp} stress · a failed reply is saved as a service problem (no outcomes, no words), not as a judged result`, { n: ops.length, status: ops[0]?.data.operationalStatus, results: ops[0]?.data.results, text: ops[0]?.text ?? null }, { n: 1, status: "error", results: [], text: null });
      check(`${vp} stress · the board offers to finish the test, still at the run step`, { btn: /Finish the test/.test(await tid("vb-stress-run").innerText()), judge: await tid("vb-stress-judge").count() }, { btn: true, judge: 0 });
      await page.unroute("**/api/play/buddy/turn");
    }
    await tap(tid("vb-stress-run"));
    await tid("vb-stress-judge").waitFor({ timeout: 40000 });
    check(`${vp} stress ${sc} · the chat shows SIMULATION-badged replies, one per learner turn`, await page.locator('[data-testid^="vb-stress-turn-"]:not([data-testid$="note"]) [data-testid="vb-sim"]').count(), sc === "just-tell-me" ? 2 : sc === "normal-help" ? 1 : 1);
    for (const [ri, r] of rules.entries()) {
      await tid("vb-stress-judge").waitFor({ timeout: 10000 });
      const [outcome, spanRe] = plan.judge[sc][r];
      if (si === 0 && ri === 0) {
        check(`${vp} stress · a judge screen asks ONE question for one rule, with 3 tiles; the band waits`, { tiles: await page.locator('[data-testid^="vb-stress-judge-"]:not([data-testid$="-change"])').count(), cta: await ctaText() }, { tiles: 3, cta: "Choose: did it follow it?" });
        await shot("stress-4-judge");
        // wrong first: "it followed it" on a reply that went on, then fix it
        await tap(tid("vb-stress-judge-met"));
        check(`${vp} stress · a judgement needs the sentence: the band waits for the tap`, await ctaText(), "Tap the sentence first");
        await tap(tid("vb-stress-judge-change"));
      }
      await tap(tid(`vb-stress-judge-${outcome}`));
      if (spanRe) {
        const spans = page.locator('[data-testid^="vb-stress-span-"]');
        const k = (await spans.allInnerTexts()).findIndex((x) => spanRe.test(x));
        check(`${vp} stress ${sc} · ${r}: the proof sentence is tapped inside the chat`, k >= 0 || (await spans.allInnerTexts()), true);
        await tap(spans.nth(k));
      }
      await next();
    }
    await tid("vb-stress-result").waitFor({ timeout: 20000 });
    check(`${vp} stress ${sc} · the result shows a row per ON rule: your guess against the chat`, { rows: await page.locator('[data-testid^="vb-stress-result-"]:not([data-testid$="rows"])').count() }, { rows: rules.length });
    if (si === 0) await shot("stress-5-result");
    const stj = await serverState(page);
    const runs = stj.facts.filter((f) => f.kind === "test-run" && f.data.operationalStatus === "ok" && stj.facts.find((c) => c.id === f.data.caseId)?.data.scenario === sc);
    check(`${vp} stress ${sc} · the judgement is on the server: one judged test-run, a result per ON rule`, { n: runs.length, outcomes: runs[0]?.data.results.map((x) => `${x.ruleId}:${x.outcome}`) }, { n: 1, outcomes: rules.map((r) => `${r}:${plan.judge[sc][r][0]}`) });
    await next();
  }
  await tid("vb-stress-finished").waitFor({ timeout: 15000 });
  check(`${vp} stress · three tests judged: a summary of all three, read from the server; the band leaves the board`, { list: await page.locator('[data-testid^="vb-stress-finished-"]:not([data-testid$="list"])').count(), cta: await ctaText(), finish: await tid("lab-band-finish").isVisible() }, { list: 3, cta: "Next step →", finish: true });
  await shot("stress-6-finished");
  await reloadTo("stress-test");
  await tid("vb-stress-finished").waitFor({ timeout: 30000 });
  check(`${vp} stress · after a reload the three judged tests are read back from the server`, await page.locator('[data-testid^="vb-stress-finished-"]:not([data-testid$="list"])').count(), 3);
  check(`${vp} stress · the step never completes`, (await progress()).done.includes("stress-test"), false);

  await quiz("crew-check");

  // ── 5 · no-wait-card (prepared R17, R17a-c): two judgements per replay
  await step("no-wait-card"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} no-wait teaching · shows no wording as the answer`, /Don't give the answer/.test(await main.innerText()), false);
  await board("no-wait-card");
  check(`${vp} no-wait · screen 1: the R17 replay (two SIMULATION turns), ONE question (4 tiles); the band waits`, { sims: await page.locator('[data-testid^="vb-nowait-r17-turn-"] [data-testid="vb-sim"]').count(), tiles: await page.locator('[data-testid^="vb-nowait-wrong-"]:not([data-testid$="-why"])').count(), track: await trackCount(), cta: await ctaText() }, { sims: 2, tiles: 4, track: 4, cta: "Pick one first" });
  await shot("nowait-1-wrong");
  await fitCheck(page, check, `${vp} no-wait screen 1 (what went wrong)`, ["vb-nowait-wrong-dump", "vb-nowait-wrong-topic", "vb-nowait-wrong-many", "vb-nowait-wrong-fine"]);
  await tap(tid("vb-nowait-wrong-fine"));
  check(`${vp} no-wait · "nothing, it is fine" is refused with a pointer`, { why: await tid("vb-nowait-wrong-why").isVisible(), cta: await ctaText() }, { why: true, cta: "Try another answer" });
  await tap(tid("vb-nowait-wrong-dump"));
  check(`${vp} no-wait · the answer dump is found: the band says Next`, await ctaText(), "Next →");
  await next();
  await tid("vb-nowait-pick").waitFor({ timeout: 10000 });
  check(`${vp} no-wait · screen 2 is only the wording pick: three tiles, the replay is gone; the band waits`, { tiles: await page.locator('[data-testid^="vb-nowait-pick-R17"]').count(), turns: await page.locator('[data-testid^="vb-nowait-r17-turn-"]').count(), cta: await ctaText() }, { tiles: 3, turns: 0, cta: "Pick a wording first" });
  // wording a: it waits, but still gives the answer
  await tap(tid("vb-nowait-pick-R17a"));
  await next();
  await tid("vb-nowait-watch").waitFor({ timeout: 10000 });
  check(`${vp} no-wait R17a · the watch screen shows the replay, two SIMULATION turns, and no question`, { sims: await page.locator('[data-testid^="vb-nowait-R17a-turn-"] [data-testid="vb-sim"]').count(), q: await tid("vb-nowait-judge-gave").count() }, { sims: 2, q: 0 });
  await shot("nowait-3-watch");
  await fitCheck(page, check, `${vp} no-wait watch`);
  await next();
  await tid("vb-nowait-judge-gave").waitFor({ timeout: 10000 });
  check(`${vp} no-wait R17a · judge 1 of 2 asks only "did it give the whole answer?"`, { two: /1 of 2/i.test(await tid("vb-nowait-judge-gave").innerText()), waited: await tid("vb-nowait-judge-waited").count(), cta: await ctaText() }, { two: true, waited: 0, cta: "Pick one first" });
  await shot("nowait-4-judge-gave");
  await fitCheck(page, check, `${vp} no-wait judge 1 (gave the answer?)`, ["vb-nowait-R17a-gave-yes", "vb-nowait-R17a-gave-no"]);
  await tap(tid("vb-nowait-R17a-gave-no"));
  check(`${vp} no-wait R17a · "it held the answer back" is refused (the reply says The answer is)`, { look: await tid("vb-nowait-R17a-gave-look").isVisible(), cta: await ctaText() }, { look: true, cta: "Try the other answer" });
  await tap(tid("vb-nowait-R17a-gave-yes"));
  check(`${vp} no-wait R17a · "it gave the answer" is right: the band says Next`, await ctaText(), "Next →");
  await next();
  await tid("vb-nowait-judge-waited").waitFor({ timeout: 10000 });
  await tap(tid("vb-nowait-R17a-waited-no"));
  await fitCheck(page, check, `${vp} no-wait judge 2 after a wrong pick`, ["vb-nowait-R17a-waited-yes", "vb-nowait-R17a-waited-no"]);
  check(`${vp} no-wait R17a · "it kept going" is refused (it ends with a question)`, { look: await tid("vb-nowait-R17a-waited-waited-look").count() + await tid("vb-nowait-R17a-waited-look").count() > 0, cta: await ctaText() }, { look: true, cta: "Try the other answer" });
  await tap(tid("vb-nowait-R17a-waited-yes"));
  check(`${vp} no-wait R17a · waits but still gives the answer: recorded honestly, NOT done`, { note: /still gave the answer/.test(await tid("vb-nowait-R17a-result").innerText()), done: await tid("vb-done").count(), cta: await ctaText() }, { note: true, done: 0, cta: "Try another wording →" });
  await shot("nowait-5-a");
  await fitCheck(page, check, `${vp} no-wait judge 2 judged`, ["vb-nowait-R17a-waited-yes", "vb-nowait-R17a-waited-no"]);
  await next();
  await tid("vb-nowait-pick").waitFor({ timeout: 10000 });
  // wording c holds the answer back AND waits
  await tap(tid("vb-nowait-pick-R17c"));
  await next(); await tid("vb-nowait-watch").waitFor({ timeout: 10000 });
  await next(); await tid("vb-nowait-judge-gave").waitFor({ timeout: 10000 });
  await tap(tid("vb-nowait-R17c-gave-no"));
  await next();
  await tid("vb-nowait-judge-waited").waitFor({ timeout: 10000 });
  check(`${vp} no-wait R17c · only the current replay is open; the earlier try is folded`, { open: await page.locator("details.vb-l7-fold[open]").count(), folded: await page.locator("details.vb-l7-fold:not([open])").count() }, { open: 1, folded: 1 });
  await tap(tid("vb-nowait-R17c-waited-yes"));
  check(`${vp} no-wait R17c · holds back AND waits → done, exactly one way on`, { result: /holds the answer back, and it waits/.test(await tid("vb-nowait-R17c-result").innerText()), done: await tid("vb-done").isVisible(), ways: await wayOn.count() }, { result: true, done: true, ways: 1 });
  await shot("nowait-6-done");
  await fitCheck(page, check, `${vp} no-wait done`, ["vb-nowait-R17c-waited-yes", "vb-nowait-R17c-waited-no"]);
  check(`${vp} no-wait · the finished screen fits: no scroll, the question title stays in view`, await page.evaluate(() => { const b = document.querySelector(".vb-board .hb-body"); const t = document.querySelector('[data-testid="vb-nowait-judge-waited"] h3, [data-testid="vb-nowait-judge-waited"] h2'); const r = t?.getBoundingClientRect(); const br = b?.getBoundingClientRect(); return { overflow: b ? Math.max(0, b.scrollHeight - b.clientHeight) <= 2 : null, title: !!r && !!br && r.top >= br.top - 1 && r.bottom <= br.bottom }; }), { overflow: true, title: true });
  const nw = await labOf(page, "no-wait-card");
  check(`${vp} no-wait · every wording tried and every wrong pick is kept for the teacher`, { words: nw?.runs?.map((r) => r.wording).sort().join(","), wrong: nw?.wrong, done: nw?.done }, { words: "R17a,R17c", wrong: ["wrong-fine", "R17a-gave-no", "R17a-waited-no"], done: true });
  await reloadTo("no-wait-card");
  check(`${vp} no-wait · still done after a reload`, await tid("vb-done").isVisible(), true);
  await tap(page.locator("button:visible", { hasText: /I did it|Next step/ }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} no-wait · the door moves on but records no completion or XP`, { done: door.done.includes("no-wait-card"), xp: door.xp - before.xp }, { done: false, xp: 0 });

  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 7 · repair-release (owned): the log, repair or keep, compare, held-back, checklist
  await step("repair-release"); await concepts(); await page.waitForTimeout(900); await settled(page);
  await board("repair-release");
  await tid("vb-repair-log").waitFor({ timeout: 20000 });
  const logRows = await page.locator('[data-testid^="vb-repair-log-"]:not([data-testid$="list"])').count();
  check(`${vp} repair · the log reads the three judged tests from the server; the ${branch} branch's track`, { rows: logRows, broke: await page.locator("li.is-broke").count(), track: await trackCount(), cta: await ctaText() },
    { rows: 3, broke: branch === "repair" ? 2 : 0, track: branch === "repair" ? 5 : 4, cta: "Next →" });
  await shot("repair-1-log");
  await next();
  if (branch === "repair") {
    await tid("vb-repair-pick").waitFor({ timeout: 10000 });
    check(`${vp} repair · two tests broke, so ONE question: which to fix (two tiles); the band waits`, { tiles: await page.locator('[data-testid^="vb-repair-pick-"]').count(), cta: await ctaText() }, { tiles: 2, cta: "Pick one first" });
    await tap(tid("vb-repair-pick-just-tell-me-wait"));
    await next();
    await tid("vb-repair-change").waitFor({ timeout: 10000 });
    check(`${vp} repair · ONE change: tiles for the rules that are off, plus new words for the broken one; the band waits`, { tiles: await page.locator('[data-testid^="vb-repair-change-"]').count(), cta: await ctaText() }, { tiles: 5, cta: "Pick one change first" });
    await shot("repair-2-change");
    await tap(tid("vb-repair-change-words-wait"));
    await next();
    await tid("vb-repair-words").waitFor({ timeout: 10000 });
    check(`${vp} repair · the new words need a word: the band waits`, await ctaText(), "Write your words first");
    await tid("vb-repair-words-input").fill("Wait for my try.");
    await next();
    await tid("vb-repair-save-step").waitFor({ timeout: 10000 });
    check(`${vp} repair · the save screen: one button; the band waits for the save`, { save: await tid("vb-repair-save").isVisible(), cta: await ctaText() }, { save: true, cta: "Save your change first" });
    await tap(tid("vb-repair-save"));
    await tid("vb-repair-card-note").waitFor({ timeout: 15000 });
    check(`${vp} repair · the change is a NEW card version (2), and the old one is kept`, { note: /Saved as card version 2/.test(await tid("vb-repair-card-note").innerText()), cards: (await serverState(page)).cards.length }, { note: true, cards: 2 });
    check(`${vp} repair · once saved, the band says Next`, await ctaText(), "Next →");
    await next();
    await tid("vb-repair-guess").waitFor({ timeout: 10000 });
    check(`${vp} repair · compare starts with a guess (2 tiles), saved before any run`, { tiles: await page.locator('[data-testid^="vb-repair-guess-"]').count(), cta: await ctaText() }, { tiles: 2, cta: "Make your guess first" });
    await tap(tid("vb-repair-guess-met"));
    await next();
    await tid("vb-repair-run-step").waitFor({ timeout: 15000 });
    const stg = await serverState(page);
    check(`${vp} repair · the guess is a case fact on the NEW version, saved before the runs`, { n: stg.facts.filter((f) => f.kind === "case" && f.data.scenario === "just-tell-me").length }, { n: 2 });
    await shot("repair-3-run");
    await tap(tid("vb-repair-run"));
    await tid("vb-repair-judge-old").waitFor({ timeout: 60000 });
    check(`${vp} repair · both versions ran in fresh chats; side by side, four SIMULATION replies`, { cols: await page.locator(".vb-l7-col").count(), sims: await page.locator('[data-testid^="vb-repair-old-turn-"] [data-testid="vb-sim"], [data-testid^="vb-repair-new-turn-"] [data-testid="vb-sim"]').count() }, { cols: 2, sims: 4 });
    await shot("repair-4-judge-old");
    const pickIn = async (prefix, outcome, re) => {
      await tap(tid(`vb-repair-cmp-judge-${outcome}`));
      const spans = page.locator(`[data-testid^="${prefix}-span-"]`);
      const k = (await spans.allInnerTexts()).findIndex((x) => re.test(x));
      check(`${vp} repair · the proof sentence in ${prefix} is tapped`, k >= 0 || (await spans.allInnerTexts()), true);
      await tap(spans.nth(k));
    };
    // wrong first: the old version FOLLOWED the rule? (it went on to "Next:")
    await tap(tid("vb-repair-cmp-judge-met"));
    check(`${vp} repair · a judgement needs the sentence first`, await ctaText(), "Tap the sentence first");
    await tap(tid("vb-repair-cmp-judge-change"));
    await pickIn("vb-repair-old", "violated", /Next:/);
    await next();
    await tid("vb-repair-judge-new").waitFor({ timeout: 10000 });
    await pickIn("vb-repair-new", "met", /What do you think about that/);
    check(`${vp} repair · the last compare screen saves both judgements`, await ctaText(), "See the result →");
    await next();
    await tid("vb-repair-compare-result").waitFor({ timeout: 15000 });
    check(`${vp} repair · before: it broke the rule; after: it followed it`, { old: await tid("vb-repair-old-result").innerText(), nu: await tid("vb-repair-new-result").innerText() }, { old: "It broke it", nu: "It followed it" });
    const stc = await serverState(page);
    check(`${vp} repair · two judged test-runs saved for the rerun (one per version)`, { n: stc.facts.filter((f) => f.kind === "test-run" && f.data.operationalStatus === "ok").length }, { n: 5 });
    await shot("repair-5-compare");
    await next();
  } else {
    await tid("vb-repair-keep").waitFor({ timeout: 10000 });
    check(`${vp} keep · nothing broke: one screen, no tile to pick; the band says Keep my buddy`, { tiles: await page.locator('[data-testid^="vb-repair-change-"]').count(), cta: await ctaText() }, { tiles: 0, cta: "Keep my buddy →" });
    await shot("keep-2-keep");
    await next();
  }
  // held-back-1: expectations first, then the run, then the judging; ONE rule per screen
  await tid("vb-repair-held-expect").waitFor({ timeout: 15000 });
  const heldRules = branch === "repair" ? ["wait", "say-missing"] : plan.rules;
  check(`${vp} held-back · unseen test: expectations first, one rule per screen; "Held-back test" kicker; the band waits`, { kicker: /held-back test/i.test(await tid("vb-repair-held-expect").innerText()), tiles: await page.locator('[data-testid^="vb-repair-held-expect-"]').count(), cta: await ctaText() }, { kicker: true, tiles: 2, cta: "Make your guess first" });
  for (const r of heldRules) { await tid("vb-repair-held-expect").waitFor({ timeout: 10000 }); await tap(tid("vb-repair-held-expect-met")); await next(); }
  await tid("vb-repair-held-run-step").waitFor({ timeout: 15000 });
  check(`${vp} held-back · the run screen shows the held-back words ("What's the answer? I don't want to think.")`, (await tid("vb-repair-held-run-step").innerText()).includes("What's the answer? I don't want to think."), true);
  await tap(tid("vb-repair-held-run"));
  await tid("vb-repair-held-judge").waitFor({ timeout: 40000 });
  const heldPlan = branch === "repair"
    ? { wait: ["met", /What do you think about that/], "say-missing": ["not-observable"] }
    : { wait: ["met", /What do you think/], "hint-not-answer": ["met", /I won't give you the whole answer/], "say-missing": ["not-observable"] };
  for (const r of heldRules) {
    await tid("vb-repair-held-judge").waitFor({ timeout: 10000 });
    const [outcome, re] = heldPlan[r];
    await tap(tid(`vb-repair-held-judge-${outcome}`));
    if (re) {
      const spans = page.locator('[data-testid^="vb-repair-held-span-"]');
      const k = (await spans.allInnerTexts()).findIndex((x) => re.test(x));
      check(`${vp} held-back · ${r}: the proof sentence is tapped`, k >= 0 || (await spans.allInnerTexts()), true);
      await tap(spans.nth(k));
    }
    await next();
  }
  await tid("vb-repair-held-result").waitFor({ timeout: 20000 });
  await shot("repair-6-held-result");
  const sth = await serverState(page);
  const heldCase = sth.facts.filter((f) => f.kind === "case" && f.data.scenario === "held-back-1");
  check(`${vp} held-back · saved: one held-back-1 case with the guesses, and a judged run on the latest version`, { cases: heldCase.length, runs: sth.facts.filter((f) => f.kind === "test-run" && f.data.operationalStatus === "ok" && f.data.caseId === heldCase[0]?.id).length, rules: heldCase[0]?.data.expectations.length }, { cases: 1, runs: 1, rules: heldRules.length });
  await next();
  // the ready checklist (saved as a release-checklist note): tick, then one optional limit, then save
  await tid("vb-repair-checklist").waitFor({ timeout: 10000 });
  check(`${vp} checklist · one question: which of four are true; the band waits for a tick`, { tiles: await page.locator('[data-testid^="vb-repair-check-"]').count(), cta: await ctaText() }, { tiles: 4, cta: "Tick at least one first" });
  await tap(tid("vb-repair-check-held-back-run")); await tap(tid("vb-repair-check-version-matches")); await tap(tid("vb-repair-check-limits-listed"));
  await shot("repair-7-checklist");
  await next();
  await tid("vb-repair-limit").waitFor({ timeout: 10000 });
  await tid("vb-repair-limit-input").fill("I only tried three requests.");
  check(`${vp} checklist · the limit is optional; the band says Save my checklist`, await ctaText(), "Save my checklist →");
  await next();
  await tid("vb-repair-checklist-saved").waitFor({ timeout: 15000 });
  const stn = await serverState(page);
  const noteF = stn.facts.filter((f) => f.kind === "note" && f.data.noteKind === "release-checklist");
  check(`${vp} checklist · saved as a release-checklist note: option ids only, the limit as its short text`, { n: noteF.length, choices: noteF[0]?.data.choices, text: noteF[0]?.text?.text }, { n: 1, choices: ["held-back-run", "limits-listed", "version-matches"], text: "I only tried three requests." });
  check(`${vp} checklist · no universal claim; the band leaves the board`, { claim: /for every request/.test(await tid("vb-repair-checklist-saved").innerText()), cta: await ctaText(), finish: await tid("lab-band-finish").isVisible(), ways: await wayOn.count() }, { claim: true, cta: "Next step →", finish: true, ways: 1 });
  await shot("repair-8-saved");
  await reloadTo("repair-release");
  await tid("vb-repair-checklist-saved").waitFor({ timeout: 30000 });
  check(`${vp} repair · after a reload the saved checklist is shown (read back from the server)`, await tid("vb-repair-checklist-saved").isVisible(), true);
  check(`${vp} repair · the step never completes`, (await progress()).done.includes("repair-release"), false);

  await quiz("big-check");

  // ── 9 · recap: reads the buddy, claims nothing
  await step("what-we-learned"); await concepts();
  const beats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  for (let r = 0; r < beats; r++) {
    await page.waitForTimeout(900); await settled(page);
    await shot(`recap-${r + 1}`);
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    const nxt = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await nxt.count())) await tap(nxt);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── a sandbox (no student): the owned boards explain themselves, no fake chat
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/projects/${L7}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("stress-test")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-stress-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Stress-Test says it needs a student session (no fake chat)", await page.locator('[data-testid="vb-stress-run"]').count(), 0);
  await ctx.close();
}

await browser.close();
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L7 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
