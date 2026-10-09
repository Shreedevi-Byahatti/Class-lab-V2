#!/usr/bin/env node
/**
 * qm-l1-visual-walk — drives a FRESH learner through M7 L1 with real UI
 * controls (clicks, typed code, Run) and saves numbered screenshots at the
 * desktop and landscape-tablet sizes the reviews use. Offline only: it needs
 * the local Vite dev server with DUMMY env (no Supabase, no provider keys) and
 * the dev sign-in bypass; replies come from labelled development fixtures.
 *
 *   cd client && npx vite --port 5194
 *   node scripts/probes/qm-l1-visual-walk.mjs [outDir]
 *
 * It also records every request to /api/ai* and fails if there is one: the
 * recorded-practice lesson must not reach a live model, including from an
 * error-explain helper.
 *
 * Not proof of: production persistence (no API here), real recordings, final
 * art (placeholders), physical iPad/Safari.
 */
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
    await page.getByRole("button", { name: title, exact: true }).click({ force: true });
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

  await page.goto(`${BASE}/projects/agent-l1-full-command`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  await shot("intro");
  const skip = page.getByText(/skip story/i);
  if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(800); }

  note(`[${size.name}] step 2: first request`);
  await step("Step 2: Your first request");
  await openFile("first-request.py");
  await run();
  await shot("step2-run-rail-and-bottom-console");

  note(`[${size.name}] step 3: Run before predicting, then predict and run`);
  await step("Step 3: Ask it again");
  await openFile("ask-again.py");
  await typeCode(CODE_LOOP);
  await run();
  await shot("step3-run-before-prediction-blocked");
  await tid("agent-predict-Some different").click();
  await run();
  await shot("step3-after-prediction-locked-result");

  note(`[${size.name}] step 4: source sheet`);
  await step("Step 4: Two answers on paper");
  await slides();
  await page.locator("button").filter({ hasText: /^\s*Next\b/ }).last().click();
  await shot("step4-source-sheet");

  note(`[${size.name}] step 6: check workspace`);
  await step("Step 6: Is it true?");
  await openFile("is-it-true.py");
  await run();
  await shot("step6-check-workspace-before-verdict");
  await tid("agent-verdict-contradicted").click();
  await tid("agent-sentence-5").click();
  await tid("agent-check").click();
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
  await shot("step6-after-reload-saved-evidence");
  // An edited question: refused before any call, and no networked helper.
  await typeCode(CODE_EDITED);
  await run();
  const explainButtons = await page.getByText("Explain this error").count();
  const helpOff = await tid("ai-help-off").count();
  note(`  edited question: "Explain this error" buttons=${explainButtons}, offline note=${helpOff}`);
  await shot("step6-edited-question-refused-offline-note");

  note(`[${size.name}] step 7: debug before/after`);
  await step("Step 7: The request never left");
  await openFile("request-never-left.py");
  await run();
  await shot("step7-broken-practice-program");
  await tid("agent-investigate-never-ran").click();
  await typeCode(CODE_FIXED);
  await run();
  await shot("step7-before-and-after");

  note(`[${size.name}] step 9: recap (partial record) and Finish with steps open`);
  await step("Step 9: What we learned");
  await slides();
  await page.locator("button").filter({ hasText: /^\s*Next\b/ }).last().click();
  await page.waitForTimeout(400);
  await page.locator("button").filter({ hasText: /^\s*Next\b/ }).last().click();
  await shot("step9-recap-partial-record");
  await page.locator("button").filter({ hasText: /^\s*Next\b/ }).last().click();
  await page.waitForTimeout(400);
  await page.locator("button").filter({ hasText: /^\s*Finish/ }).last().click();
  await page.waitForTimeout(800);
  const notice = await tid("qm-finish-notice").innerText().catch(() => "(none)");
  note(`  finish notice: ${notice.replace(/\n/g, " ")}`);
  note(`  url after Finish: ${new URL(page.url()).pathname}`);
  await shot("step9-finish-blocked-open-steps");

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
