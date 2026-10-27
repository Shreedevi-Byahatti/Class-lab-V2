#!/usr/bin/env node
/**
 * qm-preview-walk — drives the Quiz Master quiz preview and Mistake Log through
 * every state of their contract (update-plan.md Phase 3) with real UI controls:
 * typed programs that write quiz.json, Run, taps. Screenshots at the desktop
 * and landscape-tablet sizes the L1 reviews use.
 *
 *   1 card (question only) → 4 buttons (played) → 📖 / 🔒 badges → 6 cards
 *   → an unplayable card logged with one tap → the 📓 chip count and the log
 *   → a broken file, refused with its reason.
 *
 * Offline only, like qm-l1-visual-walk: the local Vite dev server with DUMMY
 * env and the dev sign-in bypass. Fails if anything calls /api/ai.
 *
 *   cd client && VITE_SUPABASE_URL=http://127.0.0.1:9 VITE_SUPABASE_ANON_KEY=dummy npx vite --port 5194
 *   node scripts/probes/qm-preview-walk.mjs [outDir]
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5194";
const OUT = process.argv[2] || "qm-preview-walk";
const SIZES = [
  { name: "desktop-1366x768", width: 1366, height: 768 },
  { name: "tablet-landscape-1024x768", width: 1024, height: 768 },
];

const writer = (data) => `import json\n\nquiz = ${JSON.stringify(data)}\nwith open("quiz.json", "w") as f:\n    json.dump(quiz, f)\nprint("saved quiz.json")\n`;
const FOUR = { options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Steam"], answer: "Carbon dioxide" };
const STATES = {
  one: { question: "Which gas do leaves take in to make food?" },
  options: { question: "Which gas do leaves take in to make food?", ...FOUR },
  badges: { question: "Which gas do leaves take in to make food?", ...FOUR, from_book: true, sealed: true },
  quiz: Array.from({ length: 6 }, (_, i) => ({ question: `Question ${i + 1}: which gas do leaves take in?`, ...FOUR, from_book: i % 2 === 0 })),
  bad: { question: "Which gas is released?", options: ["Water", "Salt", "Sugar", "Soil"], answer: "Oxygen" },
};

async function walk(size) {
  const dir = `${OUT}/${size.name}`;
  mkdirSync(dir, { recursive: true });
  // PW_CHROMIUM: a pre-installed browser when the repo's Playwright pins another build.
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await ctx.addInitScript(() => { try { localStorage.setItem("classlab_bypass", "1"); } catch { /* ignore */ } });
  const page = await ctx.newPage();
  const aiCalls = [];
  page.on("request", (r) => { if (/\/api\/ai/.test(r.url())) aiCalls.push(r.url()); });
  let n = 0;
  const shot = async (label) => {
    n += 1;
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${dir}/${String(n).padStart(2, "0")}-${label}.png` });
    console.log(`  📸 ${dir}/${String(n).padStart(2, "0")}-${label}.png`);
  };
  const tid = (id) => page.locator(`[data-testid="${id}"]`);
  const typeCode = async (code) => {
    await page.locator(".cm-content").first().click();
    await page.keyboard.press("Control+A");
    await page.keyboard.insertText(code);
  };
  const run = async () => {
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await page.waitForTimeout(2500);
  };

  await page.goto(`${BASE}/projects/agent-l1-full-command`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  await page.getByRole("button", { name: "Begin the story", exact: true }).click();
  await page.getByRole("button", { name: "Next part of the story", exact: true }).click();
  await page.getByRole("button", { name: "Start the game", exact: true }).click();
  await page.waitForTimeout(500);

  assert.match(await tid("qm-mistake-chip").innerText(), /📓 0/);
  await tid("qm-mistake-chip").click();
  assert.match(await tid("qm-mistake-log").innerText(), /Nothing yet/);
  await shot("chip-and-empty-log");
  await tid("qm-mistake-chip").click();

  await page.getByRole("button", { name: "Step 2: Your first request", exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByText("Open first-request.py", { exact: false }).first().click();
  await page.waitForTimeout(600);

  await typeCode(writer(STATES.one));
  await run();
  if (process.env.DEBUG_WALK) { await shot("debug-after-first-run"); console.log((await page.locator("body").innerText()).slice(0, 3000)); }
  assert.equal(await tid("qm-preview").getAttribute("data-stage"), "one");
  assert.equal(await page.locator('[data-testid^="qm-option-"]').count(), 0);
  assert.match(await tid("qm-preview-source").innerText(), /Written by your program/);
  await shot("stage1-one-card");

  await typeCode(writer(STATES.options));
  await run();
  assert.equal(await tid("qm-preview").getAttribute("data-stage"), "options");
  assert.equal(await page.locator('[data-testid^="qm-option-"]').count(), 4);
  await tid("qm-option-A").click();
  assert.match(await tid("qm-preview-result").innerText(), /answer is Carbon dioxide/);
  await shot("stage2-four-buttons-played-wrong");

  await typeCode(writer(STATES.badges));
  await run();
  assert.equal(await tid("qm-badge-book").count(), 1);
  assert.equal(await tid("qm-badge-seal").count(), 1);
  assert.equal(await tid("qm-preview-result").count(), 0, "a new Run is a new quiz: old picks must not carry");
  await tid("qm-option-B").click();
  assert.match(await tid("qm-preview-result").innerText(), /Right/);
  await shot("stage3-badges-played-right");

  await typeCode(writer(STATES.quiz));
  await run();
  assert.equal(await tid("qm-preview").getAttribute("data-stage"), "quiz");
  assert.match(await tid("qm-preview-progress").innerText(), /Question 1 of 6/);
  await tid("qm-option-B").click();
  await tid("qm-preview-next").click();
  await tid("qm-option-A").click();
  assert.match(await tid("qm-preview-progress").innerText(), /Question 2 of 6 · 1 of 2 right/);
  await shot("stage4-six-card-quiz");

  // An unplayable card from a program with no AI reply: shown with its reason,
  // and NOT loggable (the log holds real AI output only).
  await typeCode(writer(STATES.bad));
  await run();
  assert.match(await tid("qm-preview-problem").innerText(), /not one of the options/);
  assert.equal(await tid("qm-mistake-add").count(), 0, "no AI reply behind this card, so nothing to log");
  await shot("unplayable-card-no-ai");

  // A real recorded reply: logged with one tap + a kind.
  await typeCode('from classlab import ai\n\nquestion = "Which gas do leaves take in to make food? Answer in one sentence."\nanswer = await ai.ask(question)\nprint("Quiz Master:", answer)\n');
  await run();
  await tid("qm-last-replies-open").click();
  await shot("last-replies-open");
  await tid("qm-mistake-add").first().click();
  await tid("qm-mistake-kind-too-hard").click();
  assert.equal(await tid("qm-mistake-added").count(), 1);
  assert.match(await tid("qm-mistake-chip").innerText(), /📓 1/);
  await tid("qm-mistake-chip").click();
  assert.equal(await tid("qm-mistake-entry").count(), 1);
  assert.match(await tid("qm-mistake-status").innerText(), /🤔 Still happens/);
  await tid("qm-mistake-set-fixed").click();
  assert.match(await tid("qm-mistake-status").innerText(), /✅ Fixed in Lesson 1/);
  await shot("mistake-log-entry-fixed");
  await tid("qm-mistake-chip").click();

  await typeCode('with open("quiz.json", "w") as f:\n    f.write("Sure! Here is your quiz: {")\nprint("saved")\n');
  await run();
  assert.match(await tid("qm-preview-file-problem").innerText(), /not valid JSON/);
  await shot("broken-file-refused");

  // Reload: the log and the preview are saved evidence, not screen state.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  assert.match(await tid("qm-mistake-chip").innerText(), /📓 1/);

  assert.deepEqual(aiCalls, [], "the walk must not reach a live model");
  await browser.close();
}

for (const s of SIZES) {
  console.log(`[${s.name}]`);
  await walk(s);
}
console.log("✓ quiz preview + Mistake Log walk passed at both sizes");
