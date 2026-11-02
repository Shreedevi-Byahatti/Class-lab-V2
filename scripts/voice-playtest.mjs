#!/usr/bin/env node
// M8 L1 "Hatch's Voice" (batch 8.1, developer-only SIMULATION preview): play it
// in a real Chromium at 1366x768 (mouse) and 1180x820 (touch), as a STAGING
// student through the local api (scripts/buddy-sql/dev-api-staging.mjs, fake
// provider, AI keys blank) and the vite dev client. Wrong answers first, every
// board, reloads, and the failure states. Proves nothing completes and no XP
// is paid. Screenshots are numbered per viewport.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/hatch-m8-8.1-evidence CHROMIUM=... node scripts/voice-playtest.mjs
import { fitCheck } from "./voice-fit.mjs";
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-playtest";
const L1 = "voice-l1-hatchs-voice";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L1}.json`), "utf8"));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });

let fails = 0;
const log = [];
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  const line = `${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`;
  log.push(line); console.log(line);
};
const note = (s) => { log.push(`  ${s}`); console.log(`  ${s}`); };

// Fresh staging students for this run (one per pass).
const studentsFile = process.env.STUDENTS_FILE ?? join(OUT, "students.json"); // plaintext staging tokens: keep out of shared evidence
const mk = spawnSync("node", [join(ROOT, "scripts/buddy-sql/staging-preview-student.mjs"), studentsFile, "4"], { encoding: "utf8" });
if (mk.status !== 0) throw new Error(mk.stderr);
const STUDENTS = JSON.parse(readFileSync(studentsFile, "utf8")).students;

async function session(page, token) {
  await page.goto(`${ORIGIN}/play/${token}`, { waitUntil: "domcontentloaded" });
  await page.waitForURL((u) => !u.pathname.startsWith("/play/"), { timeout: 30000 });
  await page.waitForTimeout(800);
}
// Explicit waits, not fixed sleeps (Codex 8.1 re-review: the story or lesson
// could still be loading when the harness looked). The lesson is ready when
// its preview banner shows; the story overlay then opens on a first visit.
async function openLesson(page) {
  await page.goto(`${ORIGIN}/projects/${L1}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
}
/** SVG text that runs past its own canvas (viewBox), measured with getBBox:
 *  the no-session recap line used to run off the edge (Codex 2026-10-14).
 *  Returns the offending lines; [] means everything fits. */
async function svgOverflowIn(page) {
  return page.locator("main").first().evaluate((root) => {
    const bad = [];
    for (const svg of root.querySelectorAll("svg[viewBox]")) {
      const [, , vw] = svg.getAttribute("viewBox").split(/\s+/).map(Number);
      for (const t of svg.querySelectorAll("text")) {
        // on-screen box scaled to the viewBox: getBBox() ignores a parent transform
        const sr = svg.getBoundingClientRect(), tr = t.getBoundingClientRect(), k = vw / sr.width;
        const b = { x: (tr.left - sr.left) * k, width: tr.width * k };
        if (b.width && (b.x < -1 || b.x + b.width > vw + 1)) bad.push(`${(t.textContent ?? "").slice(0, 40)} (${Math.round(b.x)}..${Math.round(b.x + b.width)} of ${vw})`);
      }
    }
    return bad;
  });
}
/** Close the story overlay if it is open, and wait until it has gone. */
async function dismissStory(page) {
  const skip = page.getByText(/skip story/i).first();
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator("div.fixed.inset-0.z-\\[150\\]").first().waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
}

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  let n = 0;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const shot = async (name) => { n++; await page.waitForTimeout(300); await page.screenshot({ path: join(OUT, `${vp}-${String(n).padStart(2, "0")}-${name}.png`) }); };
  const tap = async (loc) => { if (touch) await loc.tap({ timeout: 8000 }); else await loc.click({ timeout: 8000 }); await page.waitForTimeout(350); };
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const main = page.locator("main").first();
  // Codex 8.1 re-review (timing races): open a step and CONFIRM the store's
  // current step is that one, then confirm again after a settle, because the
  // lesson's own load effect can restore the stored step a moment later. The
  // rail lists every title, so on-screen text cannot tell which step is open.
  // The LIVE store (the vite dev server serves the same module instance the
  // app uses); its persisted copy in localStorage can lag a write.
  const currentTask = () => page.evaluate(async (lid) => {
    const { useStore } = await import("/src/store.ts");
    return useStore.getState().projects?.[lid]?.currentTaskId ?? null;
  }, L1);
  const step = async (id) => {
    for (let i = 0; i < 6; i++) {
      await page.evaluate((x) => window.__selectTask(x), id);
      await page.waitForTimeout(250);
      if ((await currentTask()) !== id) continue;
      await page.waitForTimeout(500); // a late load effect would have moved it by now
      if ((await currentTask()) === id) return;
    }
    await shot(`STOPPED-step-${id}`);
    throw new Error(`could not open step ${id} (current: ${await currentTask()})`);
  };
  /** After a reload: wait until the lesson has loaded (its banner renders). */
  const afterReload = async () => {
    await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
    await tid("simulation-preview-banner").waitFor({ state: "attached", timeout: 30000 });
    await page.waitForTimeout(400);
  };
  const board = async (id) => {
    await step(id);
    const train = page.getByRole("button", { name: /Train time/ }).first();
    if (await train.count()) await tap(train);
    await tid("buddy-stage").waitFor({ state: "visible", timeout: 10000 });
  };
  // The bottom band is the board's only "next" (data-testid lab-band-next / lab-band-finish).
  const band = async () => { await tap(page.locator('[data-testid="lab-band-next"]').first()); };
  const nextBtn = () => main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
  /** Every beat of a teaching step, one Next at a time, with a picture per beat.
   *  FAILS if it cannot reach the last beat the JSON declares. */
  const beatsThrough = async (id) => {
    const t = lesson.tasks.find((x) => x.id === id);
    const want = t.theory.beats.length;
    let seen = 1;
    await page.waitForTimeout(900); // let the diagram's pop-in finish
    await shot(`${id}-b1`);
    for (; seen < want; seen++) {
      const next = nextBtn();
      if (!(await next.count()) || !(await next.isEnabled())) break;
      await tap(next);
      await page.waitForTimeout(900);
      await shot(`${id}-b${seen + 1}`);
    }
    check(`${vp} ${id} · every beat shown (${want})`, seen, want);
  };
  const concepts = async () => {
    const tab = page.getByText("LabConcepts", { exact: true }).first();
    if (await tab.count()) await tap(tab);
  };
  const quiz = async (id) => {
    await step(id);
    await concepts();
    const t = lesson.tasks.find((x) => x.id === id);
    let q = 0;
    for (const b of t.theory.beats.filter((x) => x.type === "question")) {
      q++;
      const wrong = b.options.find((o) => !o.correct), right = b.options.find((o) => o.correct);
      // Wait for the question to render; if it never does, keep a picture of why.
      await page.getByRole("button", { name: wrong.label, exact: true }).first().waitFor({ state: "visible", timeout: 15000 })
        .catch(async (e) => { await shot(`STOPPED-${id}-q${q}`); throw e; });
      await tap(page.getByRole("button", { name: wrong.label, exact: true }).first());
      check(`${vp} ${id} Q${q} · a wrong pick shows its own feedback`, (await main.innerText()).includes(wrong.feedback.slice(0, 40)), true);
      if (q === 1) await shot(`${id}-q1-wrong`);
      await tap(page.getByRole("button", { name: right.label, exact: true }).first());
      check(`${vp} ${id} Q${q} · the key is accepted`, (await main.innerText()).includes(right.feedback.slice(0, 40)), true);
      const nq = page.getByRole("button", { name: /Next question/ }).first();
      if (await nq.count()) await tap(nq);
    }
  };
  const progress = () => page.evaluate((id) => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("class-lab-v1"));
    const st = keys.map((k) => { try { return JSON.parse(localStorage.getItem(k) || "{}").state; } catch { return null; } }).find((s) => s?.projects?.[id]) ?? {};
    const p = st.projects?.[id] ?? {};
    return { xp: st.profile?.xp ?? 0, done: p.completedTaskIds ?? [], won: p.wonTaskIds ?? [], concepts: Object.keys(st.profile?.concepts ?? {}).length, completedAt: p.completedAt ?? null };
  }, L1);

  // ── student session (staging) ──
  await session(page, STUDENTS[idx].token);
  await openLesson(page);
  const before = await progress();
  // Story
  const begin = page.getByRole("button", { name: /Begin the story/ });
  if (await begin.count()) {
    await shot("intro");
    await tap(begin);
    for (let i = 0; i < 8; i++) {
      const o = page.locator("div.fixed.inset-0.z-\\[150\\]").first();
      if (!(await o.count())) break;
      // Wait for the slide's picture to finish loading before judging it.
      await o.locator("img").first().waitFor({ state: "attached", timeout: 10000 }).catch(() => {});
      await o.locator("img").first().evaluate((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))).catch(() => {});
      const broken = await o.locator("img").evaluateAll((xs) => xs.filter((x) => !x.naturalWidth).length);
      check(`${vp} story slide ${i + 1} · its picture loads`, broken, 0);
      await shot(`story-${i + 1}`);
      await tap(o.locator("button").filter({ hasNotText: /skip|jump/i }).last());
      await page.waitForTimeout(500);
    }
  }
  await dismissStory(page); // the last slide closes it; wait until it has gone
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);

  // 1 · paper-next-word, 2 · look-closely: every beat, with its picture
  for (const id of ["paper-next-word", "look-closely"]) {
    await step(id);
    await concepts();
    await beatsThrough(id);
  }

  // 3 · two-buddies: wrong pick, wrong reason, then right; card fields; reload
  await board("two-buddies");
  check(`${vp} two-buddies · both replies carry the SIMULATION badge`, await page.locator('[data-testid="vb-two"] [data-testid="vb-sim"]').count(), 2);
  await shot("two-buddies-look");
  await fitCheck(page, check, `${vp} two-buddies look`, ["vb-two-pick-a", "vb-two-pick-b"]);
  await tap(tid("vb-two-pick-a"));
  check(`${vp} two-buddies · Buddy A is refused with a reason`, /gave the answer straight away/.test(await tid("buddy-stage").innerText()), true);
  check(`${vp} two-buddies · with Buddy A picked the band is greyed and says what is missing`, /Pick a buddy first/.test(await tid("lab-band-hint").innerText().catch(() => "")), true);
  await tap(tid("vb-two-pick-b"));
  await band();
  await tap(tid("vb-two-why-longer"));
  check(`${vp} two-buddies · a wrong reason gets its own feedback`, /Longer is not the point/.test(await tid("buddy-stage").innerText()), true);
  await shot("two-buddies-wrong-reason");
  await fitCheck(page, check, `${vp} two-buddies wrong reason`, ["vb-two-why-longer", "vb-two-why-asks"]);
  await tap(tid("vb-two-why-asks"));
  await band();
  await tap(tid("vb-two-packet-plants"));
  await band();
  await tap(tid("vb-two-level-4"));
  await band();
  await tap(tid("vb-two-role-new-to-topic"));
  check(`${vp} two-buddies · done here, marked not counted`, await tid("vb-done").isVisible(), true);
  await shot("two-buddies-done");
  await fitCheck(page, check, `${vp} two-buddies done`);
  if (!touch) {
    const railNext = page.getByRole("button", { name: /Next step/ }).first();
    check(`${vp} two-buddies · the rail's forward door opens once the board is done`, await railNext.isEnabled(), true);
  }
  await page.reload({ waitUntil: "domcontentloaded" }); await afterReload();
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await board("two-buddies");
  check(`${vp} two-buddies · after reload the picks are still there`, await tid("vb-done").isVisible(), true);

  // 3b · check-the-claim "Sure Isn't Proof" (Codex L1 play review, 2026-10-14):
  // the child checks two sure-sounding crew notes against the buddy's notes
  // The teaching beat must show the SAME notes the board checks, labelled as
  // Vik's (Codex 2026-10-14: it showed a buddy claim about leaves instead),
  // and must not give the verdicts away.
  const checkData = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l1-sim.json"), "utf8")).claimCheck;
  await step("check-the-claim");
  await concepts();
  await page.waitForTimeout(1000);
  const teachText = (await main.innerText()).replace(/\s+/g, " ");
  const onPicture = (note) => note.split(" ").every((w) => teachText.includes(w));
  check(`${vp} check-the-claim teaching · shows the same two notes, labelled as Vik's, no buddy claim, no answer`, {
    note1: onPicture(checkData.claims[0].note), note2: onPicture(checkData.claims[1].note),
    labelled: /TWO NOTES VIK FOUND · NOT FROM THE BUDDY/.test(teachText),
    leavesClaim: /drink water through their leaves/i.test(teachText),
    givesAway: /says the opposite|don't say ✓|opposite ✓/i.test(teachText),
  }, { note1: true, note2: true, labelled: true, leavesClaim: false, givesAway: false });
  check(`${vp} check-the-claim teaching · the picture fits its canvas`, await svgOverflowIn(page), []);
  await shot("check-the-claim-teach");
  await board("check-the-claim");
  const crewNote = async () => (await page.locator(".vb-crew-note").allInnerTexts()).map((t) => t.replace(/[“”]/g, "").trim());
  check(`${vp} check-the-claim · note 1 is exactly the note the picture showed (one note per screen)`, await crewNote(), [checkData.claims[0].note]);
  check(`${vp} check-the-claim · the buddy's five notes are shown`, await page.locator(".vb-notes li").count(), 5);
  check(`${vp} check-the-claim · the notes are crew notes, not buddy replies (no SIMULATION badge)`, await page.locator('[data-testid="vb-check-c1"] [data-testid="vb-sim"]').count(), 0);
  await fitCheck(page, check, `${vp} check-the-claim note 1 (verdict)`, ["vb-check-c1-agree", "vb-check-c1-opposite", "vb-check-c1-not-in-notes"]);
  await tap(tid("vb-check-c1-agree"));
  check(`${vp} check-the-claim · "same" on the opposite note is refused with a pointer`, /Read S4 and S5 again/.test(await tid("buddy-stage").innerText()), true);
  await fitCheck(page, check, `${vp} check-the-claim note 1 after a wrong verdict`, ["vb-check-c1-agree", "vb-check-c1-opposite", "vb-check-c1-not-in-notes"]);
  await tap(tid("vb-check-c1-opposite"));
  await band();
  await tap(tid("vb-check-c1-proof-S1"));
  check(`${vp} check-the-claim · an unrelated note is not accepted as proof`, /about something else/.test(await tid("buddy-stage").innerText()), true);
  await fitCheck(page, check, `${vp} check-the-claim proof screen`);
  await tap(tid("vb-check-c1-proof-S5"));
  await band();
  check(`${vp} check-the-claim · note 2 is exactly the note the picture showed`, await crewNote(), [checkData.claims[1].note]);
  await fitCheck(page, check, `${vp} check-the-claim note 2 (verdict)`, ["vb-check-c2-agree", "vb-check-c2-opposite", "vb-check-c2-not-in-notes"]);
  await tap(tid("vb-check-c2-opposite"));
  check(`${vp} check-the-claim · "opposite" on a note our notes don't cover is refused`, /Look for a note about a cactus/.test(await tid("buddy-stage").innerText()), true);
  await tap(tid("vb-check-c2-not-in-notes"));
  const chkText = await tid("buddy-stage").innerText();
  check(`${vp} check-the-claim · "not in our notes" is never called false`, { mayBeTrue: /may still be true/i.test(chkText), notSame: /not the same as “wrong”/.test(chkText), saysFalse: /\bfalse\b/i.test(chkText) }, { mayBeTrue: true, notSame: true, saysFalse: false });
  await band();
  check(`${vp} check-the-claim · done here, marked not counted`, await tid("vb-done").isVisible(), true);
  await shot("check-the-claim-done");
  await fitCheck(page, check, `${vp} check-the-claim done`);
  await page.reload({ waitUntil: "domcontentloaded" }); await afterReload();
  await board("check-the-claim");
  check(`${vp} check-the-claim · after reload both checks are still there`, await tid("vb-done").isVisible(), true);

  // 4 · crew-check (wrong, then right)
  await quiz("crew-check");

  // 5 · make-sense
  await step("make-sense");
  await concepts();
  await beatsThrough("make-sense");

  // 6 · fix-the-job (the debug step). Its teaching picture must not give away
  // what the repaired buddy does (Codex 2026-10-14: it said "now it asks").
  await step("fix-the-job");
  await concepts();
  await page.waitForTimeout(900);
  const fixPic = await main.innerText();
  check(`${vp} fix-the-job · the picture leaves the rerun for the child to find`, { givesAway: /now it asks/i.test(fixPic), invites: /run it to find out/i.test(fixPic) }, { givesAway: false, invites: true });
  await board("fix-the-job");
  await tap(tid("vb-fix-first-asked"));
  check(`${vp} fix-the-job · a wrong first verdict stays marked and is explained`, /Read the reply again/.test(await tid("buddy-stage").innerText()), true);
  await tap(tid("vb-fix-first-answered"));
  await band();
  await tap(tid("vb-fix-try-R3a"));
  await band();
  check(`${vp} fix-the-job · the rerun shows ITS OWN reply, badged`, await page.locator('[data-testid="vb-fix-run"] [data-testid="vb-sim"]').count(), 1);
  await tap(tid("vb-fix-run-answered"));
  check(`${vp} fix-the-job · judging the rerun by the job, not the reply, is refused`, /Look at the reply itself/.test(await tid("buddy-stage").innerText()), true);
  await shot("fix-the-job-wrong-run");
  await fitCheck(page, check, `${vp} fix-the-job wrong run`);
  await tap(tid("vb-fix-run-asked"));
  check(`${vp} fix-the-job · done once the rerun is judged by what it did`, await tid("vb-done").isVisible(), true);
  check(`${vp} fix-the-job · the success note reads cleanly (no "it it")`, /\bit it\b/i.test(await tid("buddy-stage").innerText()), false);
  await tap(tid("vb-fix-another"));
  await tap(tid("vb-fix-try-R3c"));
  await band();
  await tap(tid("vb-fix-run-hinted"));
  check(`${vp} fix-the-job · a second repair is kept as history`, (await tid("vb-fix-history").innerText()).includes("Try 2"), true);
  await shot("fix-the-job-done");
  await page.reload({ waitUntil: "domcontentloaded" }); await afterReload();
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await board("fix-the-job");
  check(`${vp} fix-the-job · after reload both tries are still there`, (await tid("vb-fix-history").innerText()).includes("Try 2"), true);

  // 7 · my-buddy: the real routes (staging, simulation)
  await board("my-buddy");
  await tid("vb-my-card").waitFor({ timeout: 15000 });
  await tap(tid("vb-my-name-Sprout"));
  await band();
  const lvl = await tid("vb-my-level-4").getAttribute("aria-pressed");
  await band();
  const rol = await tid("vb-my-role-new-to-topic").getAttribute("aria-pressed");
  check(`${vp} my-buddy · the draft from Two Ways to Help fills grade and learner`, { level: lvl, role: rol }, { level: "true", role: "true" });
  await band();
  // (Private details in the wording are no longer refused: df8b1248 hides them.
  //  That is checked at the end of this run, so the card numbers below stay as they were.)
  await tid("vb-my-wording").fill("Ask me one question first.");
  await tap(tid("vb-my-save"));
  await tid("vb-my-revision").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · the card is saved as revision 1`, (await tid("vb-my-revision").innerText()).trim(), "card 1");
  await tap(tid("vb-my-save"));
  await page.waitForTimeout(800);
  check(`${vp} my-buddy · saving an unchanged card mints nothing`, /Nothing changed/.test(await tid("vb-my-card").innerText()), true);
  await band();
  await tid("vb-my-question").fill("What is your favourite game?");
  await tap(tid("vb-my-ask"));
  await tid("vb-my-turn-note").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · an off-topic question is redirected, no reply`, { note: /study topic/.test(await tid("vb-my-turn-note").innerText()), turns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { note: true, turns: 0 });
  await shot("my-buddy-offtopic");
  // A network failure mid-ask: the work is kept and the SAME action can be retried.
  await page.route("**/api/play/buddy/turn", (r) => r.abort("failed"));
  await tid("vb-my-question").fill("How do roots take in water?");
  await tap(tid("vb-my-ask"));
  await tid("vb-my-retry").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · a failed ask keeps the question and offers a retry (never a fake reply)`, { kept: await tid("vb-my-question").inputValue(), retry: await tid("vb-my-retry").isVisible(), turns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { kept: "How do roots take in water?", retry: true, turns: 0 });
  await shot("my-buddy-unavailable");
  await page.unroute("**/api/play/buddy/turn");
  await tap(tid("vb-my-retry"));
  await page.locator('[data-testid="vb-turn-buddy"]').first().waitFor({ timeout: 20000 });
  const reply = page.locator('[data-testid="vb-turn-buddy"]').first();
  check(`${vp} my-buddy · the retry gets a reply badged SIMULATION with the card version`, { sim: await reply.locator('[data-testid="vb-sim"]').count(), rev: /card 1/.test(await reply.innerText()) }, { sim: 1, rev: true });
  check(`${vp} my-buddy · the step still does not complete in simulation`, (await progress()).done.includes("my-buddy"), false);
  await shot("my-buddy-reply");
  // A second tab sends from the old chat head: the server says the chat moved.
  const p2 = await ctx.newPage();
  await p2.goto(`${ORIGIN}/projects/${L1}`, { waitUntil: "domcontentloaded" });
  await p2.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await p2.evaluate(() => window.__selectTask("my-buddy")); await p2.waitForTimeout(600);
  const t2 = p2.getByRole("button", { name: /Train time/ }).first(); if (await t2.count()) await t2.click();
  await p2.locator('[data-testid="vb-my-question"]').waitFor({ timeout: 15000 });
  await tid("vb-my-question").fill("Why do roots need water?");
  await tap(tid("vb-my-ask"));
  await page.waitForTimeout(1500);
  await p2.locator('[data-testid="vb-my-question"]').fill("What does the stem carry?");
  await p2.locator('[data-testid="vb-my-ask"]').click();
  await p2.locator('[data-testid="vb-my-turn-note"]').waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · a question sent from an old view is refused (stale chat), and that view refreshes`, /chat changed/.test(await p2.locator('[data-testid="vb-my-turn-note"]').innerText()), true);
  await p2.close();
  // Reload: the card and the conversation come back from the server.
  await page.reload({ waitUntil: "domcontentloaded" }); await afterReload();
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await board("my-buddy");
  await tid("vb-my-revision").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · after reload the card and both answered questions are back`, { rev: (await tid("vb-my-revision").innerText()).trim(), buddyTurns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { rev: "card 1", buddyTurns: 2 });
  // Distress: the help path, and the chat stops.
  await tid("vb-my-question").fill("Nobody cares about me");
  await tap(tid("vb-my-ask"));
  await tid("vb-my-stopped").waitFor({ timeout: 15000 });
  check(`${vp} my-buddy · distress gets the help path and the chat stops (no reply)`, { help: /trusted adult/.test(await tid("vb-my-turn-note").innerText()), buddyTurns: await page.locator('[data-testid="vb-turn-buddy"]').count() }, { help: true, buddyTurns: 2 });
  await shot("my-buddy-help");

  // 8 · big-check, 9 · recap
  await quiz("big-check");
  await step("what-we-learned");
  await concepts();
  const recapBeats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  let r = 0;
  for (; r < recapBeats; r++) {
    await page.waitForTimeout(900);
    await shot(`recap-${r + 1}`);
    const text = await main.innerText();
    if (r === 1) check(`${vp} recap · the evidence reads the saved card and says it is not counted`, { rev: /card 1/.test(text), notCounted: /Not counted/.test(text) }, { rev: true, notCounted: true });
    if (r === 2) check(`${vp} recap · the practice status reads this device: all four saved, labelled not counted, no achievement claim`,
      { saved: await main.locator('g[data-saved="yes"]').count(), notCounted: /NOT COUNTED/.test(text), claim: /you did|you can now|today you/i.test(text) }, { saved: 4, notCounted: true, claim: false });
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    if (r === 3) check(`${vp} recap · no line for home is made from a simulation`, /No line for home yet/.test(text), true);
    if (r === recapBeats - 1) break;
    const next = nextBtn();
    if (!(await next.count())) break;
    await tap(next);
  }
  check(`${vp} recap · every beat shown (${recapBeats})`, r + 1, recapBeats);

  // Nothing counted.
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });

  // Private details are hidden, never refused (df8b1248, "monitor, never block"):
  // the card is saved with "[phone]", the box shows what was SAVED, and the
  // child sees one calm notice they can close.
  await board("my-buddy");
  // a returning child is on the chat screen: "change my card" goes back to the card's first screen
  await tap(tid("vb-my-edit"));
  for (let i = 0; i < 3; i++) await band();
  await tid("vb-my-wording").waitFor({ state: "visible", timeout: 10000 });
  const revBefore = (await tid("vb-my-revision").innerText()).trim();
  await tid("vb-my-wording").fill("Call me on 98765 43210 for help");
  await tap(tid("vb-my-save"));
  await tid("buddy-private-hidden").waitFor({ state: "visible", timeout: 15000 });
  check(`${vp} private · the child sees the notice`, (await tid("buddy-private-hidden").innerText()).includes("You shared something private, so your buddy did not see it. Keep things like that private."), true);
  check(`${vp} private · the card is SAVED (not refused), with the detail hidden in the box`, { before: revBefore, box: await tid("vb-my-wording").inputValue() }, { before: revBefore, box: "Call me on [phone] for help" });
  // the chip updates after the save's state refresh, a moment after the notice
  let revAfter = revBefore;
  for (let i = 0; i < 20 && revAfter === revBefore; i++) { await page.waitForTimeout(500); revAfter = (await tid("vb-my-revision").innerText()).trim(); }
  check(`${vp} private · a new card version was saved`, { before: revBefore, after: revAfter, changed: revAfter !== revBefore }, { before: revBefore, after: revAfter, changed: true });
  check(`${vp} private · the number is nowhere on the page`, /98765|43210/.test(await page.locator("body").innerText()), false);
  await shot("my-buddy-private-hidden");
  await tap(tid("buddy-private-hidden").getByRole("button", { name: "OK", exact: true }));
  check(`${vp} private · OK closes the notice`, await tid("buddy-private-hidden").count(), 0);
  await ctx.close();
}

// ── Codex 8.1 review: a FRESH student jumps straight to the recap ─────────
// Nothing was done, so nothing may be claimed: no achievement words, no saved
// rows, no buddy card, no line for home.
for (const [w, h, touch] of [[1366, 768, false], [1180, 820, true]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  await session(page, STUDENTS[2].token);
  await openLesson(page);
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("what-we-learned"));
  const tab = page.getByText("LabConcepts", { exact: true }).first(); if (await tab.count()) await tab.click();
  const main = page.locator("main").first();
  await main.getByText(/A buddy needs a/).first().waitFor({ timeout: 15000 });
  const texts = [];
  for (let r = 0; r < 4; r++) {
    await page.waitForTimeout(900); // the slide's pop-in animation
    texts.push(await main.innerText());
    await page.screenshot({ path: join(OUT, `${vp}-skip-to-recap-${r + 1}.png`) });
    if (r === 2) check(`${vp} skipped to the recap · every practice row says not done (0 saved)`, { saved: await main.locator('g[data-saved="yes"]').count(), notSaved: await main.locator('g[data-saved="no"]').count() }, { saved: 0, notSaved: 4 });
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < 3 && (await next.count())) { await next.click(); await page.waitForTimeout(400); }
  }
  const all = texts.join("\n");
  check(`${vp} skipped to the recap · no achievement claim anywhere`, /you did|you can now|today you|now you have|well done/i.test(all), false);
  check(`${vp} skipped to the recap · the buddy evidence says nothing is saved`, /No Buddy Card saved yet/.test(all), true);
  check(`${vp} skipped to the recap · no line for home`, /No line for home yet/.test(all), true);
  await ctx.close();
}

// ── Codex 8.1 re-review: a question finished by a REVEALED answer counts ──
// Crew Check Q1 wrong twice (the answer is revealed), Q2 and Q3 right. The
// quiz treats a revealed answer as finished (isCheckCleared), so the recap's
// practice status must say "Questions answered here", not "not done here".
for (const [w, h, touch] of [[1366, 768, false], [1180, 820, true]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const tap = async (loc) => { if (touch) await loc.tap({ timeout: 8000 }); else await loc.click({ timeout: 8000 }); await page.waitForTimeout(350); };
  await session(page, STUDENTS[3].token);
  await openLesson(page);
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("crew-check"));
  const tab = page.getByText("LabConcepts", { exact: true }).first(); if (await tab.count()) await tab.click();
  const main = page.locator("main").first();
  const qs = lesson.tasks.find((x) => x.id === "crew-check").theory.beats.filter((b) => b.type === "question");
  for (let q = 0; q < qs.length; q++) {
    const wrongs = qs[q].options.filter((o) => !o.correct), right = qs[q].options.find((o) => o.correct);
    await page.getByRole("button", { name: (q === 0 ? wrongs[0] : right).label, exact: true }).first().waitFor({ timeout: 15000 });
    if (q === 0) {
      await tap(page.getByRole("button", { name: wrongs[0].label, exact: true }).first());
      await tap(page.getByRole("button", { name: wrongs[1].label, exact: true }).first());
    } else {
      await tap(page.getByRole("button", { name: right.label, exact: true }).first());
    }
    const nq = page.getByRole("button", { name: /Next question/ }).first();
    if (await nq.count()) await tap(nq);
  }
  const saved = await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.quiz.v1"));
    const m = k ? JSON.parse(localStorage.getItem(k) || "{}") : {};
    return [0, 1, 2].map((i) => { const a = m[`voice-l1-hatchs-voice::crew-check::${i}`]; return a ? (a.correct ? "correct" : a.revealed ? "revealed" : "wrong") : "none"; });
  });
  check(`${vp} revealed answer · the quiz saved Q1 as revealed, Q2 and Q3 correct`, saved, ["revealed", "correct", "correct"]);
  await page.evaluate(() => window.__selectTask("what-we-learned"));
  if (await tab.count()) await tab.click();
  await main.getByText(/A buddy needs a/).first().waitFor({ timeout: 15000 });
  for (let r = 0; r < 2; r++) { const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first(); await tap(next); }
  await main.locator('g[data-saved]').first().waitFor({ timeout: 10000 });
  await page.waitForTimeout(900);
  const text = await main.innerText();
  check(`${vp} revealed answer · the recap says Questions answered here (a revealed answer counts as finished)`, { row: /Questions answered here/.test(text), saved: await main.locator('g[data-saved="yes"]').count() }, { row: true, saved: 1 });
  await page.screenshot({ path: join(OUT, `${vp}-revealed-quiz-recap.png`) });
  await ctx.close();
}

// ── a non-student (dev sandbox) session: the owned board explains itself ──
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/projects/${L1}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("my-buddy")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-my-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Meet My Buddy says the buddy needs a student session (no fake chat)", await page.locator('[data-testid="vb-my-question"]').count(), 0);
  await page.screenshot({ path: join(OUT, "1366x768-sandbox-my-buddy.png") });
  // the no-session recap line used to run off the canvas (Codex 2026-10-14)
  await page.evaluate(() => window.__selectTask("what-we-learned")); await page.waitForTimeout(600);
  const tab = page.getByText("LabConcepts", { exact: true }).first(); if (await tab.count()) await tab.click();
  await page.waitForTimeout(600);
  const nxt = page.locator("main").first().locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
  if (await nxt.count()) await nxt.click();
  await page.waitForTimeout(900);
  const recapText = await page.locator("main").first().innerText();
  check("sandbox · the no-session recap says where the buddy lives, in two lines", { line1: recapText.includes("Your buddy lives on the server."), line2: recapText.includes("It shows here in a student session.") }, { line1: true, line2: true });
  check("sandbox · the no-session recap fits its canvas", await svgOverflowIn(page), []);
  await page.screenshot({ path: join(OUT, "1366x768-sandbox-recap-evidence.png") });
  await ctx.close();
}

await browser.close();
writeFileSync(join(OUT, "playtest.log"), log.join("\n") + "\n");
console.log(fails ? `${fails} FAILURE(S)` : "ALL L1 PREVIEW PLAYS PASS");
process.exit(fails ? 1 : 0);
