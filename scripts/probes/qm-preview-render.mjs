#!/usr/bin/env node
/**
 * qm-preview-render — RENDER-ONLY check of the quiz preview and Mistake Log.
 *
 * It writes SAVED STATE (agentLab.quiz / agentLab.mistakes) straight into the
 * persisted store and reloads, then screenshots and taps what renders. It does
 * NOT run Python, so it proves nothing about the Run → quiz.json capture path;
 * qm-preview-walk.mjs is the real journey and must be run where Pyodide loads.
 * The seeded mistake is labelled a development fixture, like the dev cassettes.
 *
 *   cd client && VITE_SUPABASE_URL=http://127.0.0.1:9 VITE_SUPABASE_ANON_KEY=dummy npx vite --port 5194
 *   node scripts/probes/qm-preview-render.mjs [outDir]
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5194";
const OUT = process.argv[2] || "qm-preview-render";
const ID = "agent-l1-full-command";
const SIZES = [
  { name: "desktop-1366x768", width: 1366, height: 768 },
  { name: "tablet-landscape-1024x768", width: 1024, height: 768 },
];
const FOUR = ["Oxygen", "Carbon dioxide", "Nitrogen", "Steam"];
const card = (question, extra = {}) => ({ question, fromBook: false, sealed: false, problem: "", ...extra });
const STATES = {
  one: [card("Which gas do leaves take in to make food?", { answer: "Carbon dioxide" })],
  options: [card("Which gas do leaves take in to make food?", { options: FOUR, answer: "Carbon dioxide" })],
  badges: [card("Which gas do leaves take in to make food?", { options: FOUR, answer: "Carbon dioxide", fromBook: true, sealed: true })],
  quiz: Array.from({ length: 6 }, (_, i) => card(`Question ${i + 1}: which gas do leaves take in?`, { options: FOUR, answer: "Carbon dioxide", fromBook: i % 2 === 0 })),
  bad: [card("Which gas is released?", { options: ["Water", "Salt", "Sugar", "Soil"], answer: "Oxygen", problem: "its answer is not one of the options" })],
};
const MISTAKE = { id: "m-seed-0", ts: 1, lessonId: ID, taskId: "first-request", output: "Leaves take in oxygen to make food.", kind: "wrong-answer", status: "still", replySource: "fixture" };

async function walk(size) {
  const dir = `${OUT}/${size.name}`;
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await ctx.addInitScript(() => { try { localStorage.setItem("classlab_bypass", "1"); } catch { /* ignore */ } });
  const page = await ctx.newPage();
  const aiCalls = [];
  page.on("request", (r) => { if (/\/api\/ai/.test(r.url())) aiCalls.push(r.url()); });
  const tid = (id) => page.locator(`[data-testid="${id}"]`);
  let n = 0;
  const shot = async (label) => {
    n += 1;
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${dir}/${String(n).padStart(2, "0")}-${label}.png` });
    console.log(`  📸 ${dir}/${String(n).padStart(2, "0")}-${label}.png`);
  };
  const seed = async (cards, mistakes) => {
    await page.evaluate(({ ID, cards, mistakes }) => {
      const raw = JSON.parse(localStorage.getItem("class-lab-v1") ?? "{}");
      const p = raw.state.projects[ID];
      p.agentLab = { ...(p.agentLab ?? {}), quiz: { ts: Date.now(), taskId: "first-request", cards, problem: "", replySource: "fixture" }, mistakes };
      p.currentTaskId = "first-request";
      localStorage.setItem("class-lab-v1", JSON.stringify(raw));
    }, { ID, cards, mistakes });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    if (await page.getByRole("button", { name: "Begin the story", exact: true }).count()) {
      await page.getByRole("button", { name: "Begin the story", exact: true }).click();
      await page.getByRole("button", { name: "Next part of the story", exact: true }).click();
      await page.getByRole("button", { name: "Start the game", exact: true }).click();
    }
    await page.getByRole("button", { name: "Step 2: Your first request", exact: true }).click();
    await page.waitForTimeout(600);
  };

  await page.goto(`${BASE}/projects/${ID}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  await page.getByRole("button", { name: "Begin the story", exact: true }).click();
  await page.getByRole("button", { name: "Next part of the story", exact: true }).click();
  await page.getByRole("button", { name: "Start the game", exact: true }).click();
  await page.waitForTimeout(800);

  await seed(STATES.one, []);
  assert.equal(await tid("qm-preview").getAttribute("data-stage"), "one");
  assert.match(await tid("qm-preview-source").innerText(), /not a real recording/);
  await shot("stage1-one-card");

  await seed(STATES.options, []);
  assert.equal(await page.locator('[data-testid^="qm-option-"]').count(), 4);
  await tid("qm-option-A").click();
  assert.match(await tid("qm-preview-result").innerText(), /answer is Carbon dioxide/);
  await shot("stage2-four-buttons-played");

  await seed(STATES.badges, []);
  assert.equal(await tid("qm-badge-book").count(), 1);
  assert.equal(await tid("qm-badge-seal").count(), 1);
  await shot("stage3-badges");

  await seed(STATES.quiz, []);
  assert.match(await tid("qm-preview-progress").innerText(), /Question 1 of 6/);
  await tid("qm-option-B").click();
  await tid("qm-preview-next").click();
  assert.match(await tid("qm-preview-progress").innerText(), /Question 2 of 6 · 1 of 1 right/);
  await shot("stage4-quiz");

  await seed(STATES.bad, []);
  assert.match(await tid("qm-preview-problem").innerText(), /not one of the options/);
  await tid("qm-mistake-add").click();
  await tid("qm-mistake-kind-not-in-options").click();
  assert.match(await tid("qm-mistake-chip").innerText(), /📓 1/);
  await shot("unplayable-card-logged");

  await seed(STATES.bad, [MISTAKE]);
  await tid("qm-mistake-chip").click();
  assert.equal(await tid("qm-mistake-entry").count(), 1);
  await tid("qm-mistake-set-caught").click();
  assert.match(await tid("qm-mistake-status").innerText(), /🛡️ Caught in Lesson 1/);
  await shot("mistake-log-open");

  assert.deepEqual(aiCalls, [], "must not reach a live model");
  await browser.close();
}

for (const s of SIZES) {
  console.log(`[${s.name}]`);
  await walk(s);
}
console.log("✓ RENDER-ONLY: preview states and Mistake Log render at both sizes (Run capture not exercised)");
