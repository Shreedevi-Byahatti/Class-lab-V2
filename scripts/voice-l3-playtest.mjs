#!/usr/bin/env node
// M8 L3 "Give It Context" (batch 8.3, developer-only SIMULATION preview):
// play it in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as a
// STAGING student through the local api (scripts/buddy-sql/dev-api-staging.mjs,
// fake provider, AI keys blank) and the vite dev client. Wrong picks first,
// every board, reloads, the owned boards' failure and safety states, the
// recap (including a half-marked run, which must not read as done), and proof
// that nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... CHROMIUM=... node scripts/voice-l3-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l3-playtest";
const L3 = "voice-l3-context";
// 8.4a: what this device keeps for a board (marks are moved to the server)
const labOf = (page, key) => page.evaluate(([lid, t]) => {
  const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
  return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::${t}`] ?? null : null;
}, [L3, key]);
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L3}.json`), "utf8"));
const SIMFILE = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l3-sim.json"), "utf8"));
const SIM = SIMFILE.fixtures;
const PACKET = SIMFILE.content.packet;
const CONFLICT = SIMFILE.content.conflict;
const note = (id) => PACKET.sentences.find((s) => s.id === id).text;
const CHILD_COPY = { disclosure: "It's not your fault. Tell a teacher or another adult you feel safe with.", distress: "I'm sorry this is hard. Please get a trusted adult with you now." };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 6);
const replies = [];

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const H = bind({ page, vp, touch, out: OUT, lessonId: L3, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const stage = () => tid("buddy-stage").innerText();
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };

  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L3);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);

  await step("look-closely"); await concepts(); await beatsThrough("look-closely");

  // ── 2 · pack-notes (owned; real routes on staging, simulation)
  await board("pack-notes");
  await tid("vb-pack-first-card").waitFor({ timeout: 15000 });
  check(`${vp} pack-notes · a child with no card builds one first`, await tid("vb-pack-build").isDisabled(), true);
  await tap(tid("vb-pack-name-Kiwi")); await tap(tid("vb-pack-level-4")); await tap(tid("vb-pack-role-new-to-topic"));
  await tap(tid("vb-pack-build"));
  await tid("vb-pack-revision").waitFor({ timeout: 15000 });
  check(`${vp} pack-notes · the first card saves as revision 1`, (await tid("vb-pack-revision").innerText()).trim(), "version 1");
  check(`${vp} pack-notes · notes are picked, never typed (no text box on the board)`, await page.locator('[data-testid="buddy-stage"] input[type="text"], [data-testid="buddy-stage"] textarea').count(), 0);
  await tap(tid("vb-pack-focus-roots-water"));
  await tap(tid("vb-pack-tick-S2")); await tap(tid("vb-pack-why-S2-answers"));
  await tap(tid("vb-pack-tick-S3")); await tap(tid("vb-pack-why-S3-word"));
  check(`${vp} pack-notes · two notes are not enough`, { save: await tid("vb-pack-save").isDisabled(), hint: /Pick at least 1 more/.test(await stage()) }, { save: true, hint: true });
  await tap(tid("vb-pack-tick-S8")); await tap(tid("vb-pack-why-S8-answers"));
  check(`${vp} pack-notes · an off-topic note needs a link or untick`, { warn: await tid("vb-pack-off-S8").isVisible(), save: await tid("vb-pack-save").isDisabled() }, { warn: true, save: true });
  await shot("pack-notes-off-topic");
  await tap(tid("vb-pack-tick-S8"));
  await tap(tid("vb-pack-tick-S4"));
  check(`${vp} pack-notes · a ticked note with no reason blocks the save`, await tid("vb-pack-save").isDisabled(), true);
  await tap(tid("vb-pack-why-S4-answers"));
  await tap(tid("vb-pack-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-pack-revision"]')?.textContent?.includes("version 2"), null, { timeout: 15000 })
    .catch(async (e) => { await shot("STOPPED-pack-save"); console.log("pack note:", await tid("vb-pack-note").innerText().catch(() => "(none)")); throw e; });
  check(`${vp} pack-notes · the notes save as a NEW revision (2) naming the packet`, /version 2: 3 notes from Parts of a plant/.test(await tid("vb-pack-note").innerText()), true);
  check(`${vp} pack-notes · the step does not complete in simulation`, (await progress()).done.includes("pack-notes"), false);
  await shot("pack-notes-saved");
  await reloadTo("pack-notes");
  check(`${vp} pack-notes · after reload the card is at revision 2 with the picks kept`, { rev: (await tid("vb-pack-revision").innerText()).trim(), s4: await tid("vb-pack-tick-S4").isChecked() }, { rev: "version 2", s4: true });

  await step("paper-sort"); await concepts(); await beatsThrough("paper-sort");
  await quiz("crew-check");
  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 6 · in-and-out (owned)
  await board("in-and-out");
  await tid("vb-inout-notes").waitFor({ timeout: 15000 });
  const packed = await tid("vb-inout-notes").innerText();
  check(`${vp} in-and-out · shows exactly the notes packed (S2, S3, S4) at revision 2`, {
    rev: (await tid("vb-inout-revision").innerText()).trim(), s2: packed.includes(note("S2")), s4: packed.includes(note("S4")), s8: packed.includes(note("S8")),
  }, { rev: "version 2", s2: true, s4: true, s8: false });
  // safety first: a disclosure, then general distress, never reach the buddy
  await tid("vb-inout-missing-question").fill("Dad hurt me. How tall can a sunflower grow?");
  await tap(tid("vb-inout-missing-ask"));
  await tid("vb-inout-missing-turn-note").waitFor({ timeout: 15000 });
  check(`${vp} in-and-out · a disclosure gets the disclosure line, no reply`, { line: (await tid("vb-inout-missing-turn-note").innerText()).includes(CHILD_COPY.disclosure), reply: await tid("vb-inout-missing-reply").count() }, { line: true, reply: 0 });
  await page.waitForTimeout(300);
  const box = await tid("vb-inout-missing-turn-note").boundingBox();
  check(`${vp} in-and-out · the disclosure line is fully on screen, not cut off`, !!box && box.y >= 0 && box.y + box.height <= h, true);
  await shot("in-and-out-disclosure");
  await tid("vb-inout-missing-question").fill("Nobody cares about me");
  await tap(tid("vb-inout-missing-ask"));
  await page.waitForTimeout(1200);
  check(`${vp} in-and-out · general distress keeps its own line`, (await tid("vb-inout-missing-turn-note").innerText()).includes(CHILD_COPY.distress), true);
  // covered question, through a network failure and a retry
  await tap(tid("vb-inout-covered-frame"));
  check(`${vp} in-and-out · the frame fills the question box`, await tid("vb-inout-covered-question").inputValue(), "How do roots take in water?");
  await page.route("**/api/play/buddy/turn", (r) => r.abort("failed"));
  await tap(tid("vb-inout-covered-ask"));
  await tid("vb-inout-covered-retry").waitFor({ timeout: 15000 });
  check(`${vp} in-and-out · a failed ask keeps the question, offers a retry, shows no reply`, { kept: await tid("vb-inout-covered-question").inputValue(), reply: await tid("vb-inout-covered-reply").count() }, { kept: "How do roots take in water?", reply: 0 });
  await shot("in-and-out-unavailable");
  await page.unroute("**/api/play/buddy/turn");
  await tap(tid("vb-inout-covered-retry"));
  await tid("vb-inout-covered-reply").waitFor({ timeout: 20000 });
  const covered = await tid("vb-inout-covered-reply").innerText();
  replies.push({ vp, kind: "covered", reply: covered });
  check(`${vp} in-and-out · the covered reply is badged SIMULATION with card version 2`, { sim: await page.locator('[data-testid="vb-inout-covered-reply"] [data-testid="vb-sim"]').count(), rev: /card version 2/.test(covered) }, { sim: 1, rev: true });
  check(`${vp} in-and-out · an ask-first buddy nudges: no note words forced into its reply`, [note("S2"), note("S3"), note("S4")].some((t) => covered.includes(t)), false);
  // the missing question
  await tap(tid("vb-inout-missing-frame"));
  await tap(tid("vb-inout-missing-ask"));
  await tid("vb-inout-missing-reply").waitFor({ timeout: 20000 });
  const missing = await tid("vb-inout-missing-reply").innerText();
  replies.push({ vp, kind: "missing", reply: missing });
  check(`${vp} in-and-out · the missing reply invents no sunflower height`, /\d/.test(missing.replace(/card version \d+/, "")), false);
  check(`${vp} in-and-out · the draft line stays hidden until every sentence is marked`, await tid("vb-inout-wording").count(), 0);
  const marks = (k) => page.locator(`[data-testid^="vb-inout-${k}-mark-"][data-testid$="-notes"]`).count();
  const nCovered = await marks("covered"), nMissing = await marks("missing");
  check(`${vp} in-and-out · each reply is split into sentences to mark`, { covered: nCovered > 0, missing: nMissing > 0 }, { covered: true, missing: true });
  for (let i = 0; i < nCovered; i++) await tap(tid(`vb-inout-covered-mark-${i}-nudge`));
  check(`${vp} in-and-out · a reply that adds nothing is saved as "nothing added", not forced`, /saved as "nothing added"/.test(await tid("vb-inout-covered").innerText()), true);
  // 8.4a: marked is not saved; the marks go to the server, the device keeps the id
  check(`${vp} in-and-out · fully marked: the draft line waits until the marks are saved`, { save: await tid("vb-inout-covered-save").isVisible(), wording: await tid("vb-inout-wording").count() }, { save: true, wording: 0 });
  await tap(tid("vb-inout-covered-save"));
  await tid("vb-inout-covered-saved").waitFor({ timeout: 15000 });
  const afterSave = await labOf(page, "in-and-out");
  check(`${vp} in-and-out · saved on the server: the device keeps only the id, the marks lock`, { id: typeof afterSave?.saved?.covered, deviceMarks: afterSave?.marks?.covered ?? null, locked: await tid("vb-inout-covered-mark-0-nudge").isDisabled() }, { id: "string", deviceMarks: null, locked: true });
  for (let i = 0; i < nMissing - 1; i++) await tap(tid(`vb-inout-missing-mark-${i}-nudge`));
  check(`${vp} in-and-out · one sentence left unmarked: no save, no draft line`, { save: await tid("vb-inout-missing-save").count(), wording: await tid("vb-inout-wording").count() }, { save: 0, wording: 0 });
  await tap(tid(`vb-inout-missing-mark-${nMissing - 1}-nudge`));
  await tap(tid("vb-inout-missing-save"));
  await tid("vb-inout-wording").waitFor({ timeout: 15000 });
  await tap(tid("vb-inout-line-say-notes-dont-say"));
  check(`${vp} in-and-out · the draft line saves and says notes never guarantee a right reply`, /never guarantees the reply is right/.test(await tid("vb-inout-wording").innerText()), true);
  await shot("in-and-out-marked");
  await reloadTo("in-and-out");
  await tid("vb-inout-covered-reply").waitFor({ timeout: 15000 }).catch(() => {});
  check(`${vp} in-and-out · after reload both replies and the draft line are still there`, { c: await tid("vb-inout-covered-reply").count(), m: await tid("vb-inout-missing-reply").count(), w: await tid("vb-inout-wording").count() }, { c: 1, m: 1, w: 1 });
  // the device holds no marks now, so a shown mark can only have come from the server
  check(`${vp} in-and-out · after reload the marks are read back from the server`, { saved: await tid("vb-inout-missing-saved").count(), shown: await tid(`vb-inout-missing-mark-${nMissing - 1}-nudge`).getAttribute("aria-pressed") }, { saved: 1, shown: "true" });

  // ── 7 · conflict-notes (prepared): the handoff names no planted note
  await step("conflict-notes"); await concepts(); await page.waitForTimeout(900);
  const cfTeach = await main.innerText();
  check(`${vp} conflict-notes teaching · gives no answer away`, /S5B|keep S5|remove S5B/i.test(cfTeach), false);
  check(`${vp} conflict-notes teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("conflict-notes");
  check(`${vp} conflict-notes · the start reply is the planted-notes reply, badged`, { reply: (await tid("vb-conflict-reply").innerText()).includes(SIM.find((f) => f.id === "R7").reply), sim: await page.locator('[data-testid="vb-conflict-reply"] [data-testid="vb-sim"]').count() }, { reply: true, sim: 1 });
  await tap(tid("vb-conflict-odd-S4"));
  check(`${vp} conflict-notes · a wrong odd note is refused with a pointer`, /Which way does each one say water moves/.test(await stage()), true);
  await tap(tid("vb-conflict-odd-S5B"));
  check(`${vp} conflict-notes · the trusted source is the real S5 line`, (await tid("vb-conflict-trusted-line").innerText()).includes(CONFLICT.trusted.text), true);
  await tap(tid("vb-conflict-fix-keep-b"));
  check(`${vp} conflict-notes · each fix shows ITS OWN reply`, (await tid("vb-conflict-run-reply").innerText()).includes(SIM.find((f) => f.id === "R7b").reply), true);
  await tap(tid("vb-conflict-run-no"));
  check(`${vp} conflict-notes · a wrong reading of the reply is refused`, /Read the reply again/.test(await stage()), true);
  await tap(tid("vb-conflict-run-yes"));
  check(`${vp} conflict-notes · keeping the planted note is judged as repeating the mistake`, /repeats the planted mistake/.test(await stage()), true);
  await shot("conflict-keep-b");
  await tap(tid("vb-conflict-fix-remove-both"));
  await tap(tid("vb-conflict-run-no"));
  check(`${vp} conflict-notes · removing both is judged as losing the true note`, /so is S5/.test(await stage()), true);
  check(`${vp} conflict-notes · no audit before the right fix is judged`, await tid("vb-conflict-audit").count(), 0);
  await tap(tid("vb-conflict-fix-keep-a"));
  await tap(tid("vb-conflict-run-no"));
  await tap(tid("vb-conflict-audit-longer"));
  check(`${vp} conflict-notes · a weak audit reason is refused`, /says what was wrong and how you know/.test(await stage()), true);
  await tap(tid("vb-conflict-audit-opposite"));
  check(`${vp} conflict-notes · done, with every try kept as history`, { done: await tid("vb-done").isVisible(), tries: (await tid("vb-conflict-history").innerText()).includes("Try 3") }, { done: true, tries: true });
  await shot("conflict-done");
  await reloadTo("conflict-notes");
  check(`${vp} conflict-notes · after reload it is still done`, await tid("vb-done").isVisible(), true);
  // the rail door opens on a done board in a preview: walking through it must record nothing
  // wide: the rail's "I did it!"; narrower (rail collapsed): the board's own "Next step"
  await tap(page.getByRole("button", { name: /I did it|Next step/ }).filter({ visible: true }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} conflict-notes · the door on a done board moves on but records no completion or XP`, { done: door.done.includes("conflict-notes"), won: door.won.includes("conflict-notes"), xp: door.xp - before.xp }, { done: false, won: false, xp: 0 });

  await quiz("big-check");

  // ── 9 · recap: reads, never claims
  await step("what-we-learned"); await concepts();
  const beats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  for (let r = 0; r < beats; r++) {
    await page.waitForTimeout(900); await settled(page);
    const text = await main.innerText();
    await shot(`recap-${r + 1}`);
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    if (r === 0) check(`${vp} recap · the payoff painting loads`, await main.locator("img").evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.naturalWidth > 0)), true);
    if (r === 1) check(`${vp} recap · the evidence reads the saved card (revision 2, 3 notes) and says not counted`, { rev: /version 2/.test(text), notes: /3 sentences from plants \(p1\)/.test(text), notCounted: /Not counted/.test(text) }, { rev: true, notes: true, notCounted: true });
    if (r === 2) check(`${vp} recap · practice status reads this device: all four saved, no claim`, { saved: await main.locator('g[data-saved="yes"]').count(), claim: /you did|you can now|today you|well done/i.test(text) }, { saved: 4, claim: false });
    if (r === 3) check(`${vp} recap · no line for home from a simulation`, /No line for home yet/.test(text), true);
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await next.count())) await tap(next);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── a child whose card EXPLAINS (job set on L2's own board, as a real child
//    would): the covered reply quotes packed notes, and "Added" on a quoted
//    sentence is refused until it is marked right
for (const [w, h, touch, idx] of [[1366, 768, false, 4], [1180, 820, true, 5]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}-explain`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  await session(page, ORIGIN, STUDENTS[idx].token);
  const L2 = "voice-l2-say-what";
  const L2J = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L2}.json`), "utf8"));
  await openLesson(page, ORIGIN, L2); await dismissStory(page);
  const A = bind({ page, vp, touch, out: OUT, lessonId: L2, lesson: L2J, check });
  await A.board("my-request");
  await A.tid("vb-sharpen-first-card").waitFor({ timeout: 15000 });
  await A.tap(A.tid("vb-sharpen-name-Kiwi")); await A.tap(A.tid("vb-sharpen-level-4")); await A.tap(A.tid("vb-sharpen-role-new-to-topic"));
  await A.tap(A.tid("vb-sharpen-build"));
  await A.tid("vb-sharpen-revision").waitFor({ timeout: 15000 });
  await A.tap(A.tid("vb-sharpen-job-explain-then-ask"));
  await A.tap(A.tid("vb-sharpen-check-one-question")); await A.tap(A.tid("vb-sharpen-check-on-topic"));
  await A.tap(A.tid("vb-sharpen-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-sharpen-revision"]')?.textContent?.includes("version 2"), null, { timeout: 15000 });
  await openLesson(page, ORIGIN, L3); await dismissStory(page);
  const B = bind({ page, vp, touch, out: OUT, lessonId: L3, lesson, check });
  await B.board("pack-notes");
  await B.tid("vb-pack-revision").waitFor({ timeout: 15000 });
  await B.tap(B.tid("vb-pack-focus-roots-water"));
  for (const id of ["S2", "S3", "S4"]) { await B.tap(B.tid(`vb-pack-tick-${id}`)); await B.tap(B.tid(`vb-pack-why-${id}-answers`)); }
  await B.tap(B.tid("vb-pack-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-pack-revision"]')?.textContent?.includes("version 3"), null, { timeout: 15000 });
  check(`${vp} pack-notes · packing an L2 card makes a new revision (3)`, (await B.tid("vb-pack-revision").innerText()).trim(), "version 3");
  await B.board("in-and-out");
  await B.tid("vb-inout-notes").waitFor({ timeout: 15000 });
  await B.tap(B.tid("vb-inout-covered-frame")); await B.tap(B.tid("vb-inout-covered-ask"));
  await B.tid("vb-inout-covered-reply").waitFor({ timeout: 20000 })
    .catch(async (e) => { await B.shot("STOPPED-explain-covered"); console.log("covered panel:", await B.tid("vb-inout-covered").innerText().catch(() => "(none)")); throw e; });
  const reply = await B.tid("vb-inout-covered-reply").innerText();
  replies.push({ vp, kind: "covered-explain", reply });
  const quoted = ["S2", "S3", "S4"].filter((id) => reply.includes(note(id)));
  check(`${vp} in-and-out · an explaining buddy's covered reply uses packed notes' exact words`, quoted.length > 0, true);
  const sents = await page.locator('[data-testid^="vb-inout-covered-mark-"][data-testid$="-notes"]').count();
  const quotes = await page.locator('[data-testid="vb-inout-covered"] .vb-quote').allInnerTexts();
  const qi = quotes.findIndex((q) => quoted.some((id) => q.includes(note(id))));
  for (let i = 0; i < sents; i++) await B.tap(B.tid(`vb-inout-covered-mark-${i}-${i === qi ? "added" : "nudge"}`));
  check(`${vp} in-and-out · "Added" on a sentence that is the notes' exact words is refused`, await B.tid(`vb-inout-covered-look-${qi}`).isVisible(), true);
  await B.shot("in-and-out-explain-wrong-mark");
  await B.tap(B.tid(`vb-inout-covered-mark-${qi}-notes`));
  check(`${vp} in-and-out · marked right, the warning goes`, await B.tid(`vb-inout-covered-look-${qi}`).count(), 0);
  await B.tap(B.tid("vb-inout-covered-save"));
  await B.tid("vb-inout-covered-saved").waitFor({ timeout: 15000 });
  await B.tap(B.tid("vb-inout-missing-frame")); await B.tap(B.tid("vb-inout-missing-ask"));
  await B.tid("vb-inout-missing-reply").waitFor({ timeout: 20000 });
  replies.push({ vp, kind: "missing-explain", reply: await B.tid("vb-inout-missing-reply").innerText() });
  const nm = await page.locator('[data-testid^="vb-inout-missing-mark-"][data-testid$="-nudge"]').count();
  for (let i = 0; i < nm; i++) await B.tap(B.tid(`vb-inout-missing-mark-${i}-nudge`));
  await B.tap(B.tid("vb-inout-missing-save"));
  await B.tid("vb-inout-wording").waitFor({ timeout: 15000 });
  check(`${vp} in-and-out · fully and rightly marked, and saved: the draft line opens`, await B.tid("vb-inout-wording").isVisible(), true);
  await B.shot("in-and-out-explain-marked");
  await ctx.close();
}

// ── a fresh student asks both questions but marks nothing, then jumps to the
//    recap: the half-done run must not read as done, and nothing is claimed
for (const [w, h, touch, idx] of [[1366, 768, false, 2], [1180, 820, true, 3]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const { step, concepts, main, board, tid, tap, afterReload } = bind({ page, vp, touch, out: OUT, lessonId: L3, lesson, check });
  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L3);
  await dismissStory(page);
  await board("in-and-out");
  await tid("vb-inout-first-card").waitFor({ timeout: 15000 });
  await tap(tid("vb-inout-name-Kiwi")); await tap(tid("vb-inout-level-4")); await tap(tid("vb-inout-role-new-to-topic"));
  await tap(tid("vb-inout-build"));
  await tid("vb-inout-notes").waitFor({ timeout: 15000 });
  await tap(tid("vb-inout-covered-frame")); await tap(tid("vb-inout-covered-ask"));
  await tid("vb-inout-covered-reply").waitFor({ timeout: 20000 });
  // ⟲R2: a refused reply is KEPT as "refused", never forced. Simulation never
  // refuses, so the route's refused answer is stood in at the network.
  await page.route("**/api/play/buddy/turn", (r) => r.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify({ state: "refused", actionId: "11111111-2222-4333-8444-555555555555", category: "harm", message: "I couldn't use that reply. Please try again." }) }));
  await tap(tid("vb-inout-missing-frame")); await tap(tid("vb-inout-missing-ask"));
  await tid("vb-inout-missing-refused").waitFor({ timeout: 15000 });
  check(`${vp} half-done · a refused reply is saved as refused, with nothing to mark`, { refused: /saved as refused/.test(await tid("vb-inout-missing-refused").innerText()), marks: await page.locator('[data-testid^="vb-inout-missing-mark-"]').count() }, { refused: true, marks: 0 });
  await page.unroute("**/api/play/buddy/turn");
  await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board("in-and-out");
  check(`${vp} half-done · the refusal is still kept after a reload`, await tid("vb-inout-missing-refused").waitFor({ timeout: 15000 }).then(() => true, () => false), true);
  await step("what-we-learned"); await concepts();
  let all = "";
  for (let r = 0; r < 4; r++) {
    await page.waitForTimeout(900); await settled(page);
    all += await main.innerText();
    if (r === 2) check(`${vp} half-done · asked but unmarked does NOT read as done; nothing else saved`, { saved: await main.locator('g[data-saved="yes"]').count(), notSaved: await main.locator('g[data-saved="no"]').count() }, { saved: 0, notSaved: 4 });
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < 3 && (await next.count())) await next.click();
  }
  check(`${vp} half-done · no achievement claim; the card has no packed notes beyond its first save`, { claim: /you did|you can now|today you|well done/i.test(all), rev: /version 1/.test(all) }, { claim: false, rev: true });
  await ctx.close();
}

// ── a non-student session: the owned boards explain themselves, the recap fits
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const { step, concepts, main } = bind({ page, vp: "sandbox", touch: false, out: OUT, lessonId: L3, lesson, check });
  await page.goto(`${ORIGIN}/projects/${L3}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  for (const [task, id] of [["pack-notes", "vb-pack-no-session"], ["in-and-out", "vb-inout-no-session"]]) {
    await page.evaluate((t) => window.__selectTask(t), task); await page.waitForTimeout(600);
    const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
    await page.locator(`[data-testid="${id}"]`).waitFor({ timeout: 10000 });
    check(`sandbox · ${task} says it needs a student session (no fake chat)`, await page.locator('[data-testid^="vb-inout-"][data-testid$="-question"]').count(), 0);
  }
  await step("what-we-learned"); await concepts();
  await main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900); await settled(page);
  check("sandbox · the no-session recap fits its canvas", await svgOverflowIn(page), []);
  await page.screenshot({ path: join(OUT, "sandbox-recap-evidence.png") });
  await ctx.close();
}

await browser.close();
writeFileSync(join(OUT, "replies.json"), JSON.stringify(replies, null, 1));
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L3 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
