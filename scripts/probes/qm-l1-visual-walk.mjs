#!/usr/bin/env node
/**
 * qm-l1-visual-walk — plays M7 L1 "Ask It Anything" as a FRESH learner with
 * real UI controls (clicks, typed code, Run) and saves a numbered screenshot of
 * EVERY slide and every board state, at the three review sizes. Offline: the
 * local Vite dev server with the dev sign-in bypass.
 *
 *   cd client && npx vite --port 5194 --strictPort
 *   node scripts/probes/qm-l1-visual-walk.mjs [outDir]
 *
 * The lesson's layout (Suneet, 2026-10-30): each code step's board is the Lab
 * tab (title bar on top, one question per screen) and its code is its own
 * full-height .py tab. "Let's try" opens the Lab and the code tab beside it;
 * the band's buttons open the code; a Run that brings something back returns
 * to the Lab.
 *
 * L1 is LIVE (quizMasterLab live:true): every ai.ask is a real request to
 * /api/ai/lesson. Offline, that request is answered HERE at the HTTP boundary
 * in the route's own shapes (200 { reply }, or the error body), so the real
 * page, Pyodide, the Run gate and the boards all run. Any OTHER /api/ai call
 * fails the walk. One call is made to fail on purpose (D8): the child must
 * read a calm line, never an AIUnavailable traceback.
 *
 * It fails if any assertion about the lesson's path fails. Screenshots are for
 * a person to LOOK at: a green run is not a layout review.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5194";
// Every step's instruction: the rail must never show one (rule book §9.7).
const LESSON = JSON.parse(readFileSync(new URL("../../client/src/data/projects/agent-l1-full-command.json", import.meta.url), "utf8"));
const INSTRUCTIONS = LESSON.tasks.map((t) => t.instructions).filter(Boolean);
const titleOf = (id) => LESSON.tasks.find((t) => t.id === id).title;
const platformFailures = [];
const OUT = process.argv[2] || "qm-l1-visual";
// SIZE=1366x768 runs one size while iterating; a full run (the proof) is all three.
const SIZES = [
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1180x820", width: 1180, height: 820 },
].filter((s) => !process.env.SIZE || s.name === process.env.SIZE);
const H = "from classlab import ai\n\n";
const GAS = "Which gas do leaves take in to make food? Answer in one sentence.";
const LOOP = "Write one quiz question for 7th graders about photosynthesis, with one clear answer. Just the question, under 20 words.";
const CHECK = "How many raw materials do leaves combine to make sugar? Answer with a number, then name them.";
const ROOTS = "What do roots take in from the soil to help a plant make food? Answer in one sentence.";
const P = "# Practice program. This isn't your code.\n";
const AI_DOWN_LINE = "The AI isn't answering right now. Wait a moment, then press Run again.";

// The live lesson AI, answered at the HTTP boundary (POST /api/ai/lesson).
const LOOP_REPLIES = [
  "Which gas do plants take in from the air for photosynthesis?",
  "How do plants turn sunlight into energy they can use?",
  "What part of the leaf holds chlorophyll?",
];
function lessonReply(prompt, n) {
  if (prompt === GAS) return "Leaves take in carbon dioxide from the air to make food.";
  if (prompt === ROOTS) return "Roots take in water and minerals from the soil.";
  if (prompt === LOOP) return LOOP_REPLIES[n % 3];
  // Counts sunlight as a material: our fact check marks it wrong (sentences 7, 8, 9).
  if (prompt === CHECK) return "Leaves combine three raw materials: water, carbon dioxide and sunlight.";
  return "Here is one idea about plants: leaves make food from carbon dioxide and water.";
}

const log = [];
const note = (s) => { log.push(s); console.log(s); };

async function walk(size) {
  const dir = `${OUT}/${size.name}`;
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await ctx.addInitScript(() => { try { localStorage.setItem("classlab_bypass", "1"); } catch { /* ignore */ } });
  const page = await ctx.newPage();
  const otherAi = [];
  let lessonCalls = 0;
  let loopCalls = 0;
  let failNext = false;
  await page.route("**/api/ai/lesson", async (route) => {
    const body = route.request().postDataJSON() ?? {};
    if (failNext) {
      failNext = false;
      // what a crashed or unreachable server sends: no child line, no reason
      return route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" });
    }
    lessonCalls += 1;
    // the loop step's three replies are always 1, 2, 3 in order (a Run = 3 calls)
    const reply = lessonReply(body.prompt, body.prompt === LOOP ? loopCalls++ : 0);
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ reply, costCents: 0 }) });
  });
  page.on("request", (r) => { if (/\/api\/ai/.test(r.url()) && !/\/api\/ai\/lesson/.test(r.url())) otherAi.push(r.url()); });
  page.on("pageerror", (e) => { if (!/supabaseUrl is required/i.test(e.message)) platformFailures.push(`[${size.name}] page error: ${e.message}`); });
  let n = 0;
  const shot = async (label) => {
    n += 1;
    await page.waitForTimeout(600);
    const f = `${dir}/${String(n).padStart(2, "0")}-${label}.png`;
    await page.screenshot({ path: f });
    // Platform checks on EVERY screen (rule book §9.5, §9.7), plus the Lab's
    // own: one screen that fits, and a step track that is not clipped.
    const bad = await page.evaluate((instructions) => {
      const out = [];
      for (const img of document.images) if (img.src && img.complete && img.naturalWidth === 0) out.push(`broken image ${img.src}`);
      if (location.pathname.startsWith("/projects/") && document.documentElement.scrollWidth > window.innerWidth + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${window.innerWidth})`);
      const frame = document.querySelector(".lab-frame");
      if (frame) {
        const screen = frame.querySelector('[data-testid="qm-screen"], [data-testid="qm-check-screen"]');
        if (screen && screen.scrollHeight > screen.clientHeight + 1) out.push(`Lab screen scrolls (${screen.scrollHeight - screen.clientHeight}px)`);
        const steps = frame.querySelector(".lab-steps");
        if (steps && getComputedStyle(steps).display !== "none" && steps.scrollWidth > steps.clientWidth + 1) out.push(`step track clipped (${steps.scrollWidth} > ${steps.clientWidth})`);
        const fb = frame.getBoundingClientRect();
        for (const li of frame.querySelectorAll(".lab-step")) {
          const r = li.getBoundingClientRect();
          if (r.width && (r.left < fb.left - 1 || r.right > fb.right + 1)) { out.push(`step "${li.textContent}" outside the board`); break; }
        }
      }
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
  const onLab = async () => (await page.locator(".lab-frame").count()) > 0;
  const editorOpen = async () => (await page.locator(".cm-content").count()) > 0 && !(await onLab());
  // The Lab: its title bar names the step, and the step's code tab is beside it.
  const expectLab = async (taskId, label) => {
    if (!(await onLab())) { platformFailures.push(`[${size.name}] ${label}: not on the Lab`); return; }
    const title = (await tid("lab-titlebar").locator("h2").innerText()).trim();
    if (title !== titleOf(taskId)) platformFailures.push(`[${size.name}] ${label}: Lab title "${title}" is not the step "${titleOf(taskId)}"`);
    const tabs = await page.locator("text=" + taskId + ".py").count();
    if (tabs < 1) platformFailures.push(`[${size.name}] ${label}: ${taskId}.py is not open beside the Lab`);
  };
  // The band's way to the code (D6: only this step's code tab is open).
  const toCode = async () => {
    await tid("lab-band-next").click();
    await page.waitForTimeout(700);
    if (!(await editorOpen())) platformFailures.push(`[${size.name}] the band's code button did not open the code tab`);
  };
  // file tabs in the strip (each has its own close button); the Files panel is not a tab
  const openCodeTabs = async () => page.locator('button[aria-label="Close tab"]').count();
  const typeCode = async (code) => {
    await page.locator(".cm-content").first().click();
    await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(code);
  };
  const run = async () => { await btn("Run").click(); await page.waitForTimeout(2500); };
  const consoleText = async () => (await page.locator('[data-testid="qm-console"]').count()) ? page.locator('[data-testid="qm-console"]').innerText() : "";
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
  for (let i = 0; i < 8 && (await btn("Next part of the story").count()); i++) {
    await shot(`story-${i + 1}`);
    await btn("Next part of the story").click();
  }
  await btn("Start the game").click();

  note(`[${size.name}] Finish with steps still open`);
  await tid("rail-step-list").getByText("What we learned", { exact: true }).click();
  await page.waitForTimeout(1200);
  for (let i = 0; i < 6 && (await btn("Next part of this step").count()); i++) await btn("Next part of this step").click();
  await primary(/^Finish/);
  await page.waitForTimeout(1500);
  const strip = page.locator('[role="status"]').filter({ hasText: "Not finished yet" });
  if ((await strip.count()) !== 1) platformFailures.push(`[${size.name}] the "Not finished yet" message is not in the strip`);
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
  await expectLab("qm1-first-prompt", "s3 Let's try");
  await shot("s3-lab-start");
  const locked = await page.locator("aside").getByText("Finish this step first").count();
  if (locked !== 1) platformFailures.push(`[${size.name}] step 3 unfinished: rail action is not the locked "Finish this step first"`);
  await tid("agent-card-gas").click();
  await shot("s3-card-a-picked");
  await toCode();
  await run();
  await shot("s3-run-no-send-line");
  if (await onLab()) platformFailures.push(`[${size.name}] a Run that sent nothing left the code tab`);
  await typeCode(`${H}prompt = "${GAS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  // D8: the AI fails once. Calm line, no traceback, still on the code.
  failNext = true;
  await run();
  // only THIS Run's output (the previous Run's real NameError is the child's own code)
  const down = (await consoleText()).split("Running…").pop() ?? "";
  if (!down.includes(AI_DOWN_LINE)) platformFailures.push(`[${size.name}] AI failure: the console does not say "${AI_DOWN_LINE}"`);
  if (/Traceback|AIUnavailable|Internal Server Error/.test(down)) platformFailures.push(`[${size.name}] AI failure: the child sees a raw error`);
  await shot("s3-ai-down-calm");
  await run();
  if (!(await onLab())) platformFailures.push(`[${size.name}] a Run with a reply did not return to the Lab`);
  await shot("s3-card-a-reply");
  await tid("agent-card-roots").click();
  await toCode();
  await run();
  await shot("s3-card-b-done");
  assert.equal(await tid("qm-two-replies").locator("> div").count(), 2, "step 3's last screen shows both replies");
  assert.equal(await tid("rail-next-step").count(), 1, "step 3 completes after two different prompts");

  note(`[${size.name}] D1: the board's › goes to the next step's slides, never an empty Lab`);
  await page.locator('[data-testid="lab-titlebar"] button[aria-label="Next step"]').click();
  await page.waitForTimeout(1200);
  if (await onLab()) platformFailures.push(`[${size.name}] the board's › landed on a Lab`);
  if (!(await btn("Next part of this step").count()) && !(await page.locator("button:not(aside button)").filter({ hasText: /^Let's try/ }).count())) {
    platformFailures.push(`[${size.name}] the board's › did not open step 4's slides`);
  }
  await shot("s4-from-board-next");

  note(`[${size.name}] step 4: ask again`);
  await beats("s4");
  await primary(/^Let's try/);
  await expectLab("qm1-ask-again", "s4 Let's try");
  if ((await openCodeTabs()) !== 1) platformFailures.push(`[${size.name}] D6: ${await openCodeTabs()} code tabs open (want only this step's)`);
  await shot("s4-lab-start");
  // A child's first loop, run before the guess: the Run waits, the Lab shows the guess.
  await page.locator(`text=qm1-ask-again.py`).first().click();
  await page.waitForTimeout(600);
  await typeCode(`${H}prompt = "${LOOP}"\nfor i in range(3):\n    answer = await ai.ask(prompt)\n    print(i, answer)\n`);
  await run();
  if (!(await onLab())) platformFailures.push(`[${size.name}] a Run waiting on the guess did not open the Lab`);
  await shot("s4-run-before-guess");
  await tid("agent-predict-different").click();
  await toCode();
  await run();
  assert.match(await tid("qm-fix-first").innerText(), /Your loop ran/, "an unlabelled loop is told what's missing, not that it didn't finish");
  await shot("s4-unlabelled-loop");
  await toCode();
  await typeCode(`${H}prompt = "${LOOP}"\nfor i in range(1, 4):\n    answer = await ai.ask(prompt)\n    print(f"{i}:", answer)\n`);
  await run();
  await shot("s4-three-questions");
  // a passing loop goes straight to "Pick one question as card 1" (the same three replies, with pick buttons)
  if (await btn("Next →").count()) await btn("Next →").click();
  await tid("qm-pick-card1-2").click();
  await page.waitForTimeout(500);
  assert.equal(await tid("qm-teacher-moment").count(), 1, "D3: the teacher moment is on screen after the pick");
  await shot("s4-card1-teacher-moment");
  await tid("qm-woq-questions").click();
  assert.equal(await tid("qm-woq-debrief").count(), 1, "the unmarked tap gets a debrief");
  await shot("s4-words-or-questions");
  // Another Run (live: new questions). Card 1 stays chosen.
  await page.locator(`text=qm1-ask-again.py`).first().click();
  await page.waitForTimeout(600);
  await run();
  assert.equal(await tid("qm-teacher-moment").count(), 1, "card 1 stays after a re-run");
  await shot("s4-card1-after-rerun");

  note(`[${size.name}] D6/D7: × keeps the code closed on this step; it comes back on the next visit`);
  await page.locator(`text=qm1-ask-again.py`).first().click();
  await page.waitForTimeout(500);
  await page.locator('button[aria-label="Close tab"]').first().click();
  await page.waitForTimeout(800);
  if (!(await onLab())) platformFailures.push(`[${size.name}] × on the code tab did not go back to the Lab`);
  if ((await openCodeTabs()) !== 0) platformFailures.push(`[${size.name}] × did not close the code tab`);
  const filesHasIt = await page.locator("aside").getByText("qm1-ask-again.py", { exact: true }).count();
  if (!filesHasIt) platformFailures.push(`[${size.name}] after ×, the Files panel does not list qm1-ask-again.py`);
  await shot("s4-closed-files-panel");

  note(`[${size.name}] reload mid-lesson`);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  const doneTicks = await tid("rail-step-list").locator("text=✓").count();
  if (doneTicks < 4) platformFailures.push(`[${size.name}] after reload only ${doneTicks} steps show done (want 4)`);
  await shot("s4-reload-landing");
  await tid("rail-step-list").getByText("Ask it again", { exact: true }).click();
  await page.waitForTimeout(1200);
  for (let i = 0; i < 6 && (await btn("Next part of this step").count()); i++) await btn("Next part of this step").click();
  await primary(/^Let's try/);
  await page.waitForTimeout(1200);
  if ((await tid("qm-teacher-moment").count()) !== 1) platformFailures.push(`[${size.name}] after reload card 1 / teacher moment is gone`);
  if ((await openCodeTabs()) !== 1) platformFailures.push(`[${size.name}] D7: coming back to step 4 did not reopen its code tab`);
  await shot("s4-after-reload");
  await railNext();

  note(`[${size.name}] step 5: quick check`);
  await quiz("s5", ["The replies can be different", "The words your code sends", "Both worked; replies can vary"]);
  await primary(/^Next →/);

  note(`[${size.name}] step 6: is it right`);
  await beats("s6");
  await primary(/^Let's try/);
  await expectLab("qm1-is-it-right", "s6 Let's try");
  await shot("s6-lab-start");
  await toCode();
  // No colon after "Quiz Master": the step still counts (the colon isn't the lesson).
  await typeCode(`${H}prompt = "${CHECK}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master", answer)\n`);
  await run();
  if (!(await onLab())) platformFailures.push(`[${size.name}] step 6: the reply did not open the Lab`);
  await shot("s6-read-the-reply");
  // The teacher key on the Lab carries the board answer.
  await page.getByRole("button", { name: /Teacher key/ }).first().click();
  assert.match(await tid("teacher-key-board-answers").innerText(), /Wrong\. Sentences 7, 8, 9/, "the Lab's answer key shows the board answer");
  await shot("s6-answer-key");
  await btn("Got it").click();
  await btn("Is it right? →").click();
  await tid("agent-verdict-supported").click();
  await btn("Show it →").click();
  await tid("agent-sentence-7").click();
  await btn("Check").click();
  await shot("s6-wrong-verdict-hint");
  await page.locator('[data-testid="lab-band-back"]').click();
  await tid("agent-verdict-contradicted").click();
  await btn("Show it →").click();
  for (const s of [7, 8, 9]) { const el = tid(`agent-sentence-${s}`); if (await el.getAttribute("aria-pressed") !== "true") await el.click(); }
  await btn("Check").click();
  await shot("s6-accepted");
  assert.equal(await tid("agent-accepted").count() + await tid("qm-debrief").count() > 0, true, "the check is accepted");
  await page.getByRole("button", { name: /Mistake Log/ }).first().click();
  // The panel is on screen, inside the board, and shows the entry step 6
  // just added (it used to open downward, off the bottom of the window).
  const logBox = await tid("qm-mistake-log").boundingBox();
  const labBox = await page.locator('[data-testid="qm-lab"]').boundingBox();
  if (!logBox || !labBox || logBox.y < labBox.y - 1 || logBox.y + logBox.height > labBox.y + labBox.height + 1 || logBox.y + logBox.height > size.height) {
    platformFailures.push(`[${size.name}] the Mistake Log panel is not inside the board (${JSON.stringify(logBox)} vs ${JSON.stringify(labBox)})`);
  }
  if ((await tid("qm-mistake-entry").count()) < 1 || !(await tid("qm-mistake-entry").first().isVisible())) platformFailures.push(`[${size.name}] the Mistake Log entry is not visible`);
  await shot("s6-mistake-log-open");
  await page.getByRole("button", { name: "Close" }).first().click();
  if (await tid("lab-band-next").filter({ hasText: /Fix your program/ }).count()) {
    await toCode();
    await typeCode(`${H}prompt = "${CHECK}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
    await run();
  }
  await shot("s6-done");
  await railNext();

  note(`[${size.name}] step 7: never left`);
  await beats("s7");
  await primary(/^Let's try/);
  await expectLab("qm1-never-left", "s7 Let's try");
  await shot("s7-lab-start");
  await toCode();
  // D4: await added BEFORE the broken Run. The fix is in the code (take it
  // back out), so the child stays on the code, the console says why, and the
  // Lab says the same when they look there.
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-await-before-broken-run");
  if (await onLab()) platformFailures.push(`[${size.name}] D4: a Run that must change the code first left the code tab`);
  if (!/as it is first/.test((await consoleText()).split("Running…").pop() ?? "")) platformFailures.push(`[${size.name}] D4: the console does not say to run it as it is first`);
  await page.locator('text="Lab"').first().click();
  await page.waitForTimeout(600);
  if (!(await tid("qm-run-note").count())) platformFailures.push(`[${size.name}] D4: the Lab does not say why the last Run didn't count`);
  await shot("s7-lab-run-note");
  await page.locator("text=qm1-never-left.py").first().click();
  await page.waitForTimeout(600);
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-broken-run");
  assert.equal(await tid("qm-debug-printed").count(), 1, "the board shows what the program printed");
  assert.equal(await tid("qm-debug-explained").count(), 0, "no answer before the diagnosis");
  await btn("Why? →").click();
  await tid("agent-investigate-too-slow").click();
  await shot("s7-wrong-diagnosis");
  await tid("agent-investigate-nothing-sent").click();
  await toCode();
  await typeCode(`${P}${H}prompt = "${ROOTS}"\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`);
  await run();
  await shot("s7-fixed");
  assert.equal(await tid("qm-debug-after").count(), 1, "the fix shows before and after");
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

  assert.deepEqual(otherAi, [], "the lesson's only AI call is ai.ask (/api/ai/lesson)");
  if (lessonCalls < 8) platformFailures.push(`[${size.name}] only ${lessonCalls} live lesson calls (the code steps did not reach the AI)`);
  if (!/portfolio/.test(page.url())) platformFailures.push(`[${size.name}] Finish did not ship the lesson (url ${page.url()})`);
  await browser.close();
  return n;
}

for (const s of SIZES) note(`[${s.name}] ${await walk(s)} screenshots`);
writeFileSync(`${OUT}/walk-log.txt`, log.join("\n") + "\n");
if (platformFailures.length) { note(`PLATFORM FAILURES (${platformFailures.length}):`); platformFailures.forEach((f) => note("  ✗ " + f)); process.exitCode = 1; }
else note("platform checks: every screen, 3 sizes, 0 failures");
note("WALK OK");
