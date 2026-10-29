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
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5194";
// Every step's instruction: the rail must never show one (rule book §9.7).
const LESSON = JSON.parse(readFileSync(new URL("../../client/src/data/projects/agent-l1-full-command.json", import.meta.url), "utf8"));
const INSTRUCTIONS = LESSON.tasks.map((t) => t.instructions).filter(Boolean);
const platformFailures = [];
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
  page.on("pageerror", (e) => { if (!/supabaseUrl is required/i.test(e.message)) platformFailures.push(`[${size.name}] page error: ${e.message}`); });
  let n = 0;
  const shot = async (label) => {
    n += 1;
    await page.waitForTimeout(600);
    const f = `${dir}/${String(n).padStart(2, "0")}-${label}.png`;
    await page.screenshot({ path: f });
    // Platform checks on EVERY screen (rule book §9.5, §9.7).
    const bad = await page.evaluate((instructions) => {
      const out = [];
      for (const img of document.images) if (img.src && img.complete && img.naturalWidth === 0) out.push(`broken image ${img.src}`);
      if (location.pathname.startsWith("/projects/") && document.documentElement.scrollWidth > window.innerWidth + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${window.innerWidth})`);
      const list = document.querySelector('[data-testid="rail-step-list"]');
      const rail = list?.closest("aside");
      if (!rail) { if (!document.querySelector('[data-testid="qm-finish-notice"]') && location.pathname.startsWith("/projects/")) out.push("rail step list missing"); return out; }
      const text = rail.innerText;
      for (const ins of instructions) if (text.includes(ins)) out.push(`rail shows an instruction: "${ins.slice(0, 40)}…"`);
      if (!rail.querySelector('button[aria-label="Next step"]') || !rail.querySelector('button[aria-label="Previous step"]')) out.push("rail bottom bar missing");
      const cur = list.querySelector('[data-current="true"]');
      if (!cur) out.push("no current step in the rail list");
      else {
        const a = cur.getBoundingClientRect(), b = list.getBoundingClientRect();
        if (a.top < b.top - 1 || a.bottom > b.bottom + 1) out.push("current step scrolled out of view in the rail");
      }
      return out;
    }, INSTRUCTIONS);
    for (const b of bad) platformFailures.push(`[${size.name}] ${label}: ${b}`);
  };
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const tid = (id) => page.locator(`[data-testid="${id}"]`);
  // Next lives in the rail's bottom bar (the live Blip pattern), not on the board.
  const railNext = async () => { await tid("rail-next-step").click(); await page.waitForTimeout(800); };
  // Every beat of the current step's slides, one screenshot each.
  const beats = async (label) => {
    for (let i = 1; i < 12; i++) {
      await shot(`${label}-slide${i}`);
      const next = btn("Next part of this step");
      if (!(await next.count()) || !(await next.isEnabled())) break;
      await next.click();
    }
  };
  // The slides' own forward button. The rail (aside) has its own "Next step"
  // arrow, which moves WITHOUT completing a step, like every live rail.
  const primary = async (re) => { await page.locator("button:not(aside button)").filter({ hasText: re }).last().click(); await page.waitForTimeout(800); };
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

  note(`[${size.name}] Finish with steps still open`);
  await tid("rail-step-list").getByText("What we learned", { exact: true }).click();
  await page.waitForTimeout(1200);
  for (let i = 0; i < 6 && (await btn("Next part of this step").count()); i++) await btn("Next part of this step").click();
  await primary(/^Finish/);
  await page.waitForTimeout(1500);
  const strip = page.locator('[role="status"]').filter({ hasText: "Not finished yet" });
  if ((await strip.count()) !== 1) platformFailures.push(`[${size.name}] the "Not finished yet" message is not in the strip`);
  else {
    const box = await strip.boundingBox();
    const band = await page.locator("button:not(aside button)").filter({ hasText: /^Next →/ }).last().boundingBox();
    if (!box || !band || box.y + box.height > band.y + 2) platformFailures.push(`[${size.name}] the "Not finished yet" strip is not above the bottom bar`);
  }
  await shot("finish-too-early-strip");
  if (!page.url().includes("/projects/agent-l1-full-command")) platformFailures.push(`[${size.name}] Finish with open steps left the lesson`);

  note(`[${size.name}] step 1-2`);
  await beats("s1");
  await primary(/^Next →/);
  await beats("s2");
  await primary(/^Next →/);

  note(`[${size.name}] step 3: first prompt`);
  await beats("s3");
  await primary(/^Let's try/);
  await shot("s3-board-start");
  const headline = async (taskId) => {
    const want = LESSON.tasks.find((t) => t.id === taskId).instructions;
    const got = (await tid("qm-board-instruction").innerText()).replace(/^✓ Done\.\s*/, "");
    if (got.trim() !== want) platformFailures.push(`[${size.name}] ${taskId}: board headline "${got}" is not the instruction`);
  };
  await headline("qm1-first-prompt");
  const locked = await page.locator("aside").getByText("Finish this step first").count();
  if (locked !== 1) platformFailures.push(`[${size.name}] step 3 unfinished: rail action is not the locked "Finish this step first"`);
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
  assert.equal(await tid("rail-next-step").count(), 1, "step 3 completes after two different prompts");
  await railNext();

  note(`[${size.name}] step 4: ask again`);
  await beats("s4");
  await primary(/^Let's try/);
  await shot("s4-board-start");
  await headline("qm1-ask-again");
  // A child's first loop: right count, no 1:, 2:, 3: labels.
  await typeCode(`${H}prompt = "${LOOP}"\nfor i in range(3):\n    answer = await ai.ask(prompt)\n    print(i, answer)\n`);
  await run();
  assert.match(await page.locator("body").innerText(), /Make your guess on the board/);
  await shot("s4-run-before-guess");
  await tid("agent-predict-different").click();
  await run();
  assert.match(await tid("qm-fix-first").innerText(), /Your loop ran/, "an unlabelled loop is told what's missing, not that it didn't finish");
  await shot("s4-unlabelled-loop");
  await typeCode(`${H}prompt = "${LOOP}"\nfor i in range(1, 4):\n    answer = await ai.ask(prompt)\n    print(f"{i}:", answer)\n`);
  await run();
  await shot("s4-three-questions");
  await tid("qm-woq-questions").click();
  assert.equal(await tid("qm-woq-debrief").count(), 1, "the unmarked tap gets a debrief");
  await tid("qm-pick-card1-2").click();
  await shot("s4-card1-teacher-moment");
  assert.equal(await tid("qm-teacher-moment").count(), 1);
  // Another Run replays the same questions: card 1 must stay marked.
  await run();
  assert.equal(await tid("qm-teacher-moment").count(), 1, "card 1 stays after a re-run");
  assert.equal(await tid("qm-pick-card1-2").count(), 0, "the chosen card stays marked after a re-run");
  await shot("s4-card1-after-rerun");
  note(`[${size.name}] reload mid-lesson`);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  const doneTicks = await tid("rail-step-list").locator("text=✓").count();
  if (doneTicks < 4) platformFailures.push(`[${size.name}] after reload only ${doneTicks} steps show done (want 4)`);
  await shot("s4-reload-landing");
  // Reopen the step the way a child would: from the rail, through its slides.
  await tid("rail-step-list").getByText("Ask it again", { exact: true }).click();
  await page.waitForTimeout(1200);
  for (let i = 0; i < 6 && (await btn("Next part of this step").count()); i++) await btn("Next part of this step").click();
  await primary(/^Let's try/);
  await page.waitForTimeout(1200);
  if ((await tid("qm-teacher-moment").count()) !== 1) platformFailures.push(`[${size.name}] after reload card 1 / teacher moment is gone`);
  await shot("s4-after-reload");
  await railNext();

  note(`[${size.name}] step 5: quick check`);
  await quiz("s5", ["The replies can be different", "The words your code sends", "Both worked; replies can vary"]);
  await primary(/^Next →/);

  note(`[${size.name}] step 6: is it right`);
  await beats("s6");
  await primary(/^Let's try/);
  await shot("s6-board-start");
  await headline("qm1-is-it-right");
  // No colon after "Quiz Master": the step still counts (the colon isn't the lesson).
  await typeCode(`${H}prompt = "${CHECK}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master", answer)\n`);
  await run();
  await shot("s6-reply-and-chapter");
  await page.getByRole("button", { name: /Teacher key/ }).click();
  assert.match(await tid("teacher-key-board").innerText(), /Wrong\. Sentences 7, 8, 9/, "the answer key shows the board answer");
  await shot("s6-answer-key");
  await page.getByRole("button", { name: /Teacher key/ }).click();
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
  await railNext();

  note(`[${size.name}] step 7: never left`);
  await beats("s7");
  await primary(/^Let's try/);
  await shot("s7-board-start");
  await headline("qm1-never-left");
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-await-before-broken-run-blocked");
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-broken-run");
  assert.equal(await tid("qm-debug-explained").count(), 0, "no answer before the diagnosis");
  assert.equal(await tid("qm-debug-printed").count(), 1, "the board shows what the program printed");
  await tid("agent-investigate-too-slow").click();
  await shot("s7-wrong-diagnosis");
  await tid("agent-investigate-nothing-sent").click();
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-fixed");
  await railNext();

  note(`[${size.name}] step 8: final check`);
  await quiz("s8", [
    "The code ran; the fact is unchecked",
    "Keep the book's fact and log it",
    "Probably a different question",
    "await before ai.ask",
    "A check against the official score",
  ]);
  await primary(/^Next →/);

  note(`[${size.name}] step 9: recap`);
  note(`[${size.name}] rail navigation`);
  const slideTitle = async () => (await page.locator("h1, h2, h3").filter({ hasText: /\S/ }).allInnerTexts()).join(" | ");
  await tid("rail-step-list").getByText("Guess first", { exact: true }).click();
  await page.waitForTimeout(1200);
  if (!/Guess first/.test(await slideTitle())) platformFailures.push(`[${size.name}] rail list click did not open "Guess first"`);
  await shot("nav-list-click-step2");
  await page.locator('aside button[aria-label="Previous step"]').click();
  await page.waitForTimeout(1200);
  if (!/Friday's quiz/.test(await slideTitle())) platformFailures.push(`[${size.name}] ← did not open step 1`);
  await page.locator('aside button[aria-label="Next step"]').click();
  await page.waitForTimeout(1200);
  if (!/Guess first/.test(await slideTitle())) platformFailures.push(`[${size.name}] → did not open step 2`);
  await tid("rail-step-list").getByText("What we learned", { exact: true }).click();
  await page.waitForTimeout(1200);
  await beats("s9");
  assert.doesNotMatch(await page.locator("body").innerText(), /Not done yet/, "a full play has no 'Not done yet' in the recap");
  // The last slide ("Next time") shows the same card 1 as the recap, never "?".
  assert.match(await tid("qm-next-card1").innerText(), /sunlight into energy/, "Next time shows the child's real card 1");
  await primary(/^Finish/);
  await page.waitForTimeout(1500);
  await shot("finished");

  assert.deepEqual(aiCalls, [], "recorded practice must not call /api/ai");
  if (!/portfolio/.test(page.url())) platformFailures.push(`[${size.name}] Finish did not ship the lesson (url ${page.url()})`);
  await browser.close();
  return n;
}

for (const s of SIZES) note(`[${s.name}] ${await walk(s)} screenshots`);
writeFileSync(`${OUT}/walk-log.txt`, log.join("\n") + "\n");
if (platformFailures.length) { note(`PLATFORM FAILURES (${platformFailures.length}):`); platformFailures.forEach((f) => note("  ✗ " + f)); process.exitCode = 1; }
else note("platform checks: every screen, 3 sizes, 0 failures");
note("WALK OK");
