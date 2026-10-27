#!/usr/bin/env node
/**
 * qm-l1-visual-walk — drives a FRESH learner through M7 L1 with real UI
 * controls (clicks, typed code, Run) and saves numbered screenshots at the
 * desktop and landscape-tablet sizes the reviews use. Offline only: it needs
 * the local Vite dev server with DUMMY env (no Supabase, no provider keys) and
 * the dev sign-in bypass; replies come from the shipped, labelled real recordings.
 *
 *   cd client && npx vite --port 5194
 *   node scripts/probes/qm-l1-visual-walk.mjs [outDir]
 *
 * It also records every request to /api/ai* and fails if there is one: the
 * recorded-practice lesson must not reach a live model, including from an
 * error-explain helper.
 *
 * Not proof of: production persistence (no API here), classroom pacing, or
 * physical iPad/Safari. Assertions cover both quizzes and successful Finish.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const BASE = process.env.BASE || "http://localhost:5194";
const OUT = process.argv[2] || "qm-l1-visual";
const SIZES = [
  { name: "desktop-1366x768", width: 1366, height: 768 },
  { name: "tablet-landscape-1024x768", width: 1024, height: 768 },
];
const rev = execSync("git rev-parse --short HEAD").toString().trim();
const dirty = execSync("git status --porcelain").toString().trim() !== "";

const CODE_LOOP = 'from classlab import ai\n\nquestion = "Which gas do leaves take in to make food? Answer in one sentence."\nfor i in range(1, 4):\n    answer = await ai.ask(question)\n    print(f"{i}:", answer)\n';
const CODE_FIXED = 'from classlab import ai\n\nquestion = "What is released into the air during photosynthesis? Answer in one sentence."\nanswer = await ai.ask(question)\nprint("Quiz Master:", answer)\n';
const CODE_EDITED = 'from classlab import ai\n\nquestion = "Who first discovered photosynthesis, and when?"\nanswer = await ai.ask(question)\nprint("Quiz Master:", answer)\n';

const log = [];
const note = (s) => { log.push(s); console.log(s); };

async function walk(size) {
  const dir = `${OUT}/${size.name}`;
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await ctx.addInitScript(() => { try { localStorage.setItem("classlab_bypass", "1"); } catch { /* ignore */ } });
  const page = await ctx.newPage();
  const aiCalls = [];
  page.on("request", (r) => { if (/\/api\/ai/.test(r.url())) aiCalls.push(r.url()); });
  let n = 0;
  const shot = async (label) => {
    n += 1;
    const f = `${dir}/${String(n).padStart(2, "0")}-${label}.png`;
    await page.waitForTimeout(500);
    await page.screenshot({ path: f });
    note(`  📸 ${f}`);
  };
  const step = async (title) => {
    // The rail's step tracker list ("Step N: Title" buttons) is the learner's
    // own way to jump between steps.
    await page.getByRole("button", { name: title, exact: true }).click();
    await page.waitForTimeout(500);
  };
  const slides = async () => {
    await page.getByText("LabConcepts", { exact: true }).first().click();
    await page.waitForTimeout(500);
  };
  const openFile = async (file) => {
    await page.getByText(`Open ${file}`, { exact: false }).first().click();
    await page.waitForTimeout(600);
  };
  const typeCode = async (code) => {
    await page.locator(".cm-content").first().click();
    await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(code);
  };
  const run = async () => {
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await page.waitForTimeout(2500);
  };
  const tid = (id) => page.locator(`[data-testid="${id}"]`);
  const nextBeat = async () => {
    await page.getByRole("button", { name: "Next part of this step", exact: true }).click();
  };
  const nextStep = async () => {
    await page.getByRole("button", { name: "Next →", exact: true }).click();
  };
  const quiz = async (answers) => {
    for (let i = 0; i < answers.length; i++) {
      await page.getByRole("button", { name: answers[i], exact: true }).click();
      assert.equal(await page.getByRole("button", { name: `Question ${i + 1} (correct)`, exact: true }).count(), 1);
      if (i < answers.length - 1) await page.getByRole("button", { name: "Next question", exact: true }).click();
    }
    await nextStep();
  };

  await page.goto(`${BASE}/projects/agent-l1-full-command`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  await shot("intro");
  await page.getByRole("button", { name: "Begin the story", exact: true }).click();
  await shot("onboarding-1");
  await page.getByRole("button", { name: "Next part of the story", exact: true }).click();
  await shot("onboarding-2");
  await page.getByRole("button", { name: "Start the game", exact: true }).click();
  await nextBeat();
  await nextStep();

  note(`[${size.name}] step 2: first request`);
  await step("Step 2: Your first request");
  await slides();
  for (let i = 0; i < 3; i++) await nextBeat();
  await page.getByRole("button", { name: "Let's try! →", exact: true }).click();
  await run();
  await shot("step2-run-rail-and-bottom-console");

  note(`[${size.name}] step 3: Run before predicting, then predict and run`);
  await step("Step 3: Ask it again");
  await openFile("ask-again.py");
  await typeCode(CODE_LOOP);
  await run();
  assert.equal(await tid("agent-repeat-result").count(), 0, "early Run must not reveal replies");
  assert.match(await page.locator("body").innerText(), /Make your prediction/);
  await shot("step3-run-before-prediction-blocked");
  await tid("agent-predict-Some different").click();
  await run();
  assert.match(await tid("agent-repeat-result").innerText(), /3.*different wording/s);
  await tid("agent-predict-All three the same").click();
  assert.equal(await tid("agent-predict-Some different").getAttribute("aria-pressed"), "true", "prediction must stay locked");
  await shot("step3-after-prediction-locked-result");

  note(`[${size.name}] step 4: source sheet`);
  await step("Step 4: Two answers on paper");
  await slides();
  await page.locator("button").filter({ hasText: /^\s*Next\b/ }).last().click();
  await shot("step4-source-sheet");
  await nextBeat();
  await nextBeat();
  await nextStep();
  await quiz([
    "It was never sent: the AI function didn't run",
    "Replies can vary for the same prompt",
    "Check both against a real weather source",
  ]);
  await shot("mid-quiz-completed");

  note(`[${size.name}] step 6: check workspace`);
  await step("Step 6: Is it true?");
  await slides();
  for (let i = 0; i < 4; i++) await nextBeat();
  await page.getByRole("button", { name: "Let's try! →", exact: true }).click();
  await run();
  await shot("step6-check-workspace-before-verdict");
  await tid("agent-verdict-contradicted").click();
  await tid("agent-sentence-5").click();
  await tid("agent-check").click();
  assert.match(await tid("agent-feedback").innerText(), /Different words aren't a conflict/);
  assert.equal(await tid("agent-accepted").count(), 0);
  await shot("step6-wrong-verdict-feedback");
  await tid("agent-verdict-supported").click();
  await tid("agent-check").click();
  await shot("step6-accepted");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  await shot("step6-after-reload-landing");
  await openFile("is-it-true.py");
  const s5 = await tid("agent-sentence-5").getAttribute("aria-pressed");
  note(`  after reload: sentence 5 aria-pressed=${s5}`);
  assert.equal(s5, "true");
  assert.match(await tid("agent-accepted").innerText(), /supported by sentence 5/);
  await shot("step6-after-reload-saved-evidence");
  await tid("agent-card-card-2").click();
  await run();
  await tid("agent-verdict-supported").click();
  await tid("agent-sentence-8").click();
  await tid("agent-check").click();
  assert.match(await tid("agent-accepted").innerText(), /supported by sentence 8/);
  await tid("agent-card-card-3").click();
  await run();
  await tid("agent-verdict-not-covered").click();
  await tid("agent-word-Jan").click();
  assert.equal(await tid("agent-check").isDisabled(), true, "read-all confirmation is required");
  const claimBefore = await tid("agent-claim-bar").boundingBox();
  await tid("agent-source-scroll").evaluate((el) => { el.scrollTop = el.scrollHeight; });
  const claimAfter = await tid("agent-claim-bar").boundingBox();
  assert.equal(claimBefore.y, claimAfter.y, "source scroll must not displace claim");
  await tid("agent-readall").check();
  await tid("agent-check").click();
  assert.match(await tid("agent-accepted").innerText(), /not covered/);
  await shot("step6-card3-not-covered");
  // An edited question: refused before any call, and no networked helper.
  await typeCode(CODE_EDITED);
  await run();
  const explainButtons = await page.getByText("Explain this error").count();
  const helpOff = await tid("ai-help-off").count();
  note(`  edited question: "Explain this error" buttons=${explainButtons}, offline note=${helpOff}`);
  assert.match(await tid("agent-no-reply").innerText(), /wasn't sent anywhere/);
  assert.equal(explainButtons, 0);
  assert.equal(helpOff, 1);
  await shot("step6-edited-question-refused-offline-note");

  note(`[${size.name}] step 7: debug before/after`);
  await step("Step 7: The request never left");
  await openFile("request-never-left.py");
  await run();
  await shot("step7-broken-practice-program");
  await tid("agent-investigate-never-ran").click();
  await typeCode(CODE_FIXED);
  await run();
  assert.match(await tid("agent-debug-before").innerText(), /calls: 0/);
  assert.equal(await tid("agent-debug-after").count(), 1);
  await shot("step7-before-and-after");
  await step("Step 8: Check-it quiz");
  await slides();
  await quiz([
    "The program ran; the fact is unchecked",
    "Supported by the excerpt",
    "Not covered; it may still be true",
    "Say no recording exists for your question",
    "A check against a trusted source",
  ]);
  await shot("final-quiz-completed");

  note(`[${size.name}] step 9: complete evidence recap and successful Finish`);
  await slides();
  await nextBeat();
  await nextBeat();
  assert.doesNotMatch(await page.locator("body").innerText(), /Not done yet/);
  await shot("step9-complete-recap");
  await nextBeat();
  await page.getByRole("button", { name: "Finish →", exact: true }).click();
  await page.waitForURL("**/portfolio");
  await shot("all-nine-steps-shipped");

  // Independent new learner: empty recap, blocked Finish, and offline chat.
  const emptyCtx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  const empty = await emptyCtx.newPage();
  empty.on("request", (r) => { if (/\/api\/ai/.test(r.url())) aiCalls.push(r.url()); });
  await empty.goto(`${BASE}/projects/agent-l1-full-command?bypass=on`);
  await empty.getByRole("button", { name: "SKIP STORY →", exact: true }).click();
  await empty.getByRole("button", { name: "Step 9: What we learned", exact: true }).click();
  for (let i = 0; i < 2; i++) await empty.getByRole("button", { name: "Next part of this step", exact: true }).click();
  assert.match(await empty.locator("body").innerText(), /Nothing to tell yet/);
  await empty.getByRole("button", { name: "Next part of this step", exact: true }).click();
  await empty.getByRole("button", { name: "Finish →", exact: true }).click();
  const notice = await empty.locator('[data-testid="qm-finish-notice"]').innerText();
  assert.match(notice, /8 steps still to do/);
  assert.equal(new URL(empty.url()).pathname, "/projects/agent-l1-full-command");
  await empty.getByText("LabChat", { exact: true }).click();
  assert.match(await empty.locator('[data-testid="qm-offline-help"]').innerText(), /Live chat is off/);
  assert.equal(await empty.getByRole("textbox").count(), 0);
  await empty.screenshot({ path: `${dir}/offline-help.png` });
  await emptyCtx.close();

  note(`  /api/ai requests during the walk: ${aiCalls.length}`);
  await browser.close();
  return { size: size.name, aiCalls: aiCalls.length, sentence5AfterReload: s5, explainButtons, helpOff, notice };
}

mkdirSync(OUT, { recursive: true });
note(`qm-l1 visual walk · commit ${rev}${dirty ? " (+ uncommitted changes)" : ""} · ${new Date().toISOString()}`);
const results = [];
for (const size of SIZES) results.push(await walk(size));
writeFileSync(`${OUT}/walk-log.txt`, log.join("\n") + "\n");
writeFileSync(`${OUT}/results.json`, JSON.stringify({ commit: rev, dirty, results }, null, 2));
const bad = results.filter((r) => r.aiCalls > 0 || r.explainButtons > 0 || r.sentence5AfterReload !== "true");
if (bad.length) { console.error("✗ visual walk found problems", bad); process.exit(1); }
console.log("✓ visual walk done");
