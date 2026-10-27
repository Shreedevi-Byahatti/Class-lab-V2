#!/usr/bin/env node
/**
 * qm-l1-visual-walk — plays M7 L1 "Ask It Anything" as a FRESH learner with
 * real UI controls (clicks, typed code, Run) and saves a numbered screenshot of
 * EVERY slide and every board state, at the three review sizes. Offline only:
 * the local Vite dev server with DUMMY env (no Supabase, no provider keys) and
 * the dev sign-in bypass; replies come from the shipped real recordings.
 *
 *   cd client && npx vite --port 5194 --strictPort
 *   node scripts/probes/qm-l1-visual-walk.mjs [outDir]
 *
 * It fails if the page calls /api/ai (recorded practice must not reach a live
 * model) or if any assertion about the lesson's path fails. Screenshots are for
 * a person to LOOK at: a green run is not a layout review.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5194";
const OUT = process.argv[2] || "qm-l1-visual";
const SIZES = [
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1180x820", width: 1180, height: 820 },
];
const H = "from classlab import ai\n\n";
const GAS = "Which gas do leaves take in to make food? Answer in one sentence.";
const LOOP = "Write one quiz question for 7th graders about photosynthesis, with one clear answer. Just the question, under 20 words.";
const CHECK = "How many raw materials do leaves combine to make sugar? Answer with a number, then name them.";
const ROOTS = "What do roots take in from the soil to help a plant make food? Answer in one sentence.";
const P = "# Practice program. This isn't your code.\n";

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
    await page.waitForTimeout(600);
    const f = `${dir}/${String(n).padStart(2, "0")}-${label}.png`;
    await page.screenshot({ path: f });
  };
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const tid = (id) => page.locator(`[data-testid="${id}"]`);
  // Every beat of the current step's slides, one screenshot each.
  const beats = async (label) => {
    for (let i = 1; i < 12; i++) {
      await shot(`${label}-slide${i}`);
      const next = btn("Next part of this step");
      if (!(await next.count()) || !(await next.isEnabled())) break;
      await next.click();
    }
  };
  const primary = async (re) => { await page.getByRole("button", { name: re }).last().click(); await page.waitForTimeout(800); };
  const typeCode = async (code) => {
    await page.locator(".cm-content").first().click();
    await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(code);
  };
  const run = async () => { await btn("Run").click(); await page.waitForTimeout(2500); };
  const quiz = async (label, answers) => {
    for (let i = 0; i < answers.length; i++) {
      await shot(`${label}-q${i + 1}`);
      await page.getByText(answers[i], { exact: true }).click();
      await shot(`${label}-q${i + 1}-answered`);
      if (i < answers.length - 1) await btn("Next question").click();
    }
  };

  await page.goto(`${BASE}/projects/agent-l1-full-command`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  await shot("intro");
  await btn("Begin the story").click();
  await shot("story-1");
  await btn("Next part of the story").click();
  await shot("story-2");
  await btn("Start the game").click();

  note(`[${size.name}] step 1-2`);
  await beats("s1");
  await primary(/^Next/);
  await beats("s2");
  await primary(/^Next/);

  note(`[${size.name}] step 3: first prompt`);
  await beats("s3");
  await primary(/^Let's try/);
  await shot("s3-board-start");
  await tid("agent-card-gas").click();
  await shot("s3-card-a-picked");
  await run();
  await shot("s3-run-no-send-line");
  await typeCode(`${H}prompt = "${GAS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s3-card-a-reply");
  await tid("agent-card-roots").click();
  await run();
  await shot("s3-card-b-done");
  assert.equal(await tid("agent-next").count(), 1, "step 3 completes after two different prompts");
  await tid("agent-next").click();

  note(`[${size.name}] step 4: ask again`);
  await beats("s4");
  await primary(/^Let's try/);
  await shot("s4-board-start");
  await typeCode(`${H}prompt = "${LOOP}"\nfor i in range(1, 4):\n    answer = await ai.ask(prompt)\n    print(f"{i}:", answer)\n`);
  await run();
  assert.match(await page.locator("body").innerText(), /Make your guess on the board/);
  await shot("s4-run-before-guess");
  await tid("agent-predict-different").click();
  await run();
  await shot("s4-three-questions");
  await tid("qm-woq-questions").click();
  assert.equal(await tid("qm-woq-debrief").count(), 1, "the unmarked tap gets a debrief");
  await tid("qm-pick-card1-2").click();
  await shot("s4-card1-teacher-moment");
  assert.equal(await tid("qm-teacher-moment").count(), 1);
  await tid("agent-next").click();

  note(`[${size.name}] step 5: quick check`);
  await quiz("s5", ["The replies can be different", "The words your code sends", "Both worked; replies can vary"]);
  await primary(/^Next/);

  note(`[${size.name}] step 6: is it right`);
  await beats("s6");
  await primary(/^Let's try/);
  await shot("s6-board-start");
  await typeCode(`${H}prompt = "${CHECK}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s6-reply-and-chapter");
  await tid("agent-verdict-supported").click();
  await tid("agent-sentence-7").click();
  await tid("agent-check").click();
  await shot("s6-wrong-verdict-hint");
  await tid("agent-verdict-contradicted").click();
  await tid("agent-check").click();
  await shot("s6-accepted");
  assert.equal(await tid("qm-debrief").count(), 1);
  assert.equal(await tid("qm-run-to-finish").count(), 0, "a passing Run + accepted check finishes the step");
  await page.getByRole("button", { name: /Mistake Log/ }).first().click();
  await shot("s6-mistake-log-open");
  await page.getByRole("button", { name: "Close" }).first().click();
  await tid("agent-next").click();

  note(`[${size.name}] step 7: never left`);
  await beats("s7");
  await primary(/^Let's try/);
  await shot("s7-board-start");
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-await-before-broken-run-blocked");
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-broken-run");
  assert.equal(await tid("qm-debug-explained").count(), 0, "no answer before the diagnosis");
  await tid("agent-investigate-too-slow").click();
  await shot("s7-wrong-diagnosis");
  await tid("agent-investigate-nothing-sent").click();
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-fixed");
  await tid("agent-next").click();

  note(`[${size.name}] step 8: final check`);
  await quiz("s8", [
    "The code ran; the fact is unchecked",
    "Keep the book's fact and log it",
    "Probably a different question",
    "await before ai.ask",
    "A check against the official score",
  ]);
  await primary(/^Next/);

  note(`[${size.name}] step 9: recap`);
  await beats("s9");
  assert.doesNotMatch(await page.locator("body").innerText(), /Not done yet/, "a full play has no 'Not done yet' in the recap");
  await primary(/^Finish/);
  await page.waitForTimeout(1500);
  await shot("finished");

  assert.deepEqual(aiCalls, [], "recorded practice must not call /api/ai");
  await browser.close();
  return n;
}

for (const s of SIZES) note(`[${s.name}] ${await walk(s)} screenshots`);
writeFileSync(`${OUT}/walk-log.txt`, log.join("\n") + "\n");
note("WALK OK");
