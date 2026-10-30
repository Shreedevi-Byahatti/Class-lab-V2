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
import { fitCheck } from "./voice-fit.mjs";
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
  // one step per screen: the bottom band is the only "next"; it names what is missing when greyed
  const next = () => tap(tid("lab-band-next"));
  const hint = async () => (await tid("lab-band-hint").innerText().catch(() => "")).trim();
  const nextReady = async () => (await page.locator('[data-testid="lab-band-next"]').count()) === 1;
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
  // one question per screen: the name question first, no save button until all three are answered
  check(`${vp} pack-notes · a child with no card builds one first, one question at a time`, { name: await tid("vb-pack-name-Kiwi").isVisible(), level: await tid("vb-pack-level-4").count(), save: await tid("vb-pack-build").count() }, { name: true, level: 0, save: 0 });
  await tap(tid("vb-pack-name-Kiwi")); await tap(tid("vb-pack-level-4")); await tap(tid("vb-pack-role-new-to-topic"));
  await tap(tid("vb-pack-build"));
  await tid("vb-pack-revision").waitFor({ timeout: 15000 });
  check(`${vp} pack-notes · the first card saves as revision 1`, (await tid("vb-pack-revision").innerText()).trim(), "card 1");
  check(`${vp} pack-notes · notes are picked, never typed (no text box on the board)`, await page.locator('[data-testid="buddy-stage"] input[type="text"], [data-testid="buddy-stage"] textarea').count(), 0);
  // screen 1: ONE question, the topic; the band says what is missing
  check(`${vp} pack-notes · screen 1 asks only the topic: no notes yet, band greyed with the reason`, { notes: await tid("vb-pack-notes").count(), hint: await hint(), next: await nextReady() }, { notes: 0, hint: "Pick a topic first ↑", next: false });
  await tap(tid("vb-pack-focus-roots-water"));
  await next();
  check(`${vp} pack-notes · screen 2 asks only for notes (no reasons yet)`, { notes: await tid("vb-pack-notes").isVisible(), why: await tid("vb-pack-why").count() }, { notes: true, why: 0 });
  await tap(tid("vb-pack-tick-S2")); await tap(tid("vb-pack-tick-S3"));
  check(`${vp} pack-notes · two notes are not enough`, { hint: await hint(), next: await nextReady() }, { hint: "Pick 1 more note ↑", next: false });
  await tap(tid("vb-pack-tick-S8"));
  await next();
  // screens 3..: one note, one reason
  await tap(tid("vb-pack-why-S2-answers"));
  check(`${vp} pack-notes · a reason screen shows ONE note`, /Note 1 of 3/i.test(await stage()), true);
  await next();
  await tap(tid("vb-pack-why-S3-word"));
  await next();
  check(`${vp} pack-notes · a note with no reason blocks the band`, { hint: await hint(), next: await nextReady() }, { hint: "Pick a reason first ↑", next: false });
  await tap(tid("vb-pack-why-S8-answers"));
  check(`${vp} pack-notes · an off-topic note needs a link or to be left out`, { warn: await tid("vb-pack-off-S8").isVisible(), hint: await hint(), next: await nextReady() }, { warn: true, hint: "Say how it links first ↑", next: false });
  await shot("pack-notes-off-topic");
  await tap(tid("vb-pack-leave-S8"));
  check(`${vp} pack-notes · leaving it out goes back to the notes (only two left)`, { notes: await tid("vb-pack-notes").isVisible(), hint: await hint() }, { notes: true, hint: "Pick 1 more note ↑" });
  await tap(tid("vb-pack-tick-S4"));
  await next();
  await next(); await next();
  check(`${vp} pack-notes · a ticked note with no reason blocks the save`, { hint: await hint(), save: await tid("vb-pack-save").count() }, { hint: "Pick a reason first ↑", save: 0 });
  await tap(tid("vb-pack-why-S4-answers"));
  await next();
  check(`${vp} pack-notes · the last screen has ONE button, Save, and the band waits for it`, { save: await tid("vb-pack-save").isEnabled(), hint: await hint() }, { save: true, hint: "Save your notes first ↑" });
  await tap(tid("vb-pack-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-pack-revision"]')?.textContent?.includes("card 2"), null, { timeout: 15000 })
    .catch(async (e) => { await shot("STOPPED-pack-save"); console.log("pack note:", await tid("vb-pack-note").innerText().catch(() => "(none)")); throw e; });
  check(`${vp} pack-notes · the notes save as a NEW revision (2) naming the packet`, /card 2: 3 notes from Parts of a plant/.test(await tid("vb-pack-note").innerText()), true);
  check(`${vp} pack-notes · the step does not complete in simulation`, (await progress()).done.includes("pack-notes"), false);
  await shot("pack-notes-saved");
  await reloadTo("pack-notes");
  const packLab = await labOf(page, "pack-notes");
  check(`${vp} pack-notes · after reload the card is at revision 2 with the picks kept`, { rev: (await tid("vb-pack-revision").innerText()).trim(), s4: Object.keys(packLab?.reasons ?? {}).includes("S4"), saved: await tid("vb-pack-save-step").innerText().then((t) => /Your notes are packed/.test(t)) }, { rev: "card 2", s4: true, saved: true });

  await step("paper-sort"); await concepts(); await beatsThrough("paper-sort");
  const paperText = JSON.stringify(lesson.tasks.find((x) => x.id === "paper-sort"));
  check(`${vp} paper-sort · nothing to print, and it ends with a debrief beat`, { print: /printed|printable|print them|print out|cut out|cut-up|strips|worksheet|hand out|handout/i.test(paperText), debrief: /Debrief/.test(lesson.tasks.find((x) => x.id === "paper-sort").theory.beats.at(-1).teacherNote) }, { print: false, debrief: true });
  await quiz("crew-check");
  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 6 · in-and-out (owned)
  await board("in-and-out");
  await tid("vb-inout-covered-question").waitFor({ timeout: 15000 });
  check(`${vp} in-and-out · screen 1 asks ONE thing (the covered question); the band waits for it`, { covered: await tid("vb-inout-covered").isVisible(), missing: await tid("vb-inout-missing-question").count(), hint: await hint() }, { covered: true, missing: 0, hint: "Ask your buddy first ↑" });
  // safety first: a disclosure, then general distress, never reach the buddy
  await tid("vb-inout-covered-question").fill("Dad hurt me. How do roots take in water?");
  await tap(tid("vb-inout-covered-ask"));
  await tid("vb-inout-covered-turn-note").waitFor({ timeout: 15000 });
  check(`${vp} in-and-out · a disclosure gets the disclosure line, no reply`, { line: (await tid("vb-inout-covered-turn-note").innerText()).includes(CHILD_COPY.disclosure), reply: await tid("vb-inout-covered-reply").count() }, { line: true, reply: 0 });
  check(`${vp} in-and-out · the help path is its own calm card: no ask, no try again`, { card: await tid("vb-inout-covered-stop").isVisible(), ask: await tid("vb-inout-covered-ask").count(), retry: await tid("vb-inout-covered-retry").count() }, { card: true, ask: 0, retry: 0 });
  await page.waitForTimeout(300);
  const box = await tid("vb-inout-covered-turn-note").boundingBox();
  check(`${vp} in-and-out · the disclosure line is fully on screen, not cut off`, !!box && box.y >= 0 && box.y + box.height <= h, true);
  await shot("in-and-out-disclosure");
  await tap(tid("vb-inout-covered-stop-continue"));
  await tid("vb-inout-covered-question").fill("Nobody cares about me");
  await tap(tid("vb-inout-covered-ask"));
  await tid("vb-inout-covered-stop").waitFor({ timeout: 15000 });
  check(`${vp} in-and-out · general distress keeps its own line`, (await tid("vb-inout-covered-turn-note").innerText()).includes(CHILD_COPY.distress), true);
  await tap(tid("vb-inout-covered-stop-continue"));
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
  check(`${vp} in-and-out · the covered reply is badged SIMULATION with card 2`, { sim: await page.locator('[data-testid="vb-inout-covered-reply"] [data-testid="vb-sim"]').count(), rev: /card 2/.test(covered) }, { sim: 1, rev: true });
  check(`${vp} in-and-out · an ask-first buddy nudges: no note words forced into its reply`, [note("S2"), note("S3"), note("S4")].some((t) => covered.includes(t)), false);
  const packed = await tid("vb-inout-notes").textContent();
  check(`${vp} in-and-out · "My notes" holds exactly the notes packed (S2, S3, S4) at revision 2`, {
    rev: (await tid("vb-inout-revision").innerText()).trim(), s2: packed.includes(note("S2")), s4: packed.includes(note("S4")), s8: packed.includes(note("S8")),
  }, { rev: "card 2", s2: true, s4: true, s8: false });
  const sentCount = async (k) => Number(/Sentence 1 of (\d+)/i.exec(await tid(`vb-inout-${k}-mark`).innerText())?.[1] ?? 0);
  const nCovered = await sentCount("covered");
  check(`${vp} in-and-out · the reply is marked one sentence at a time`, { n: nCovered > 0, oneAtATime: await page.locator('[data-testid^="vb-inout-covered-mark-"][data-testid$="-nudge"]').count() }, { n: true, oneAtATime: 1 });
  await shot("in-and-out-mark");
  check(`${vp} in-and-out · the draft line stays hidden until every sentence is marked`, await tid("vb-inout-wording").count(), 0);
  for (let i = 0; i < nCovered; i++) { await tap(tid(`vb-inout-covered-mark-${i}-nudge`)); await next(); }
  check(`${vp} in-and-out · a reply that adds nothing is saved as "nothing added", not forced`, /saved as "nothing added"/.test(await tid("vb-inout-covered-save-step").innerText()), true);
  // 8.4a: marked is not saved; the marks go to the server, the device keeps the id
  check(`${vp} in-and-out · fully marked: the one button is Save; the draft line waits until the marks are saved`, { save: await tid("vb-inout-covered-save").isVisible(), wording: await tid("vb-inout-wording").count() }, { save: true, wording: 0 });
  await shot("in-and-out-save");
  await tap(tid("vb-inout-covered-save"));
  await tid("vb-inout-covered-saved").waitFor({ timeout: 15000 });
  const afterSave = await labOf(page, "in-and-out");
  check(`${vp} in-and-out · saved on the server: the device keeps only the id`, { id: typeof afterSave?.saved?.covered, deviceMarks: afterSave?.marks?.covered ?? null }, { id: "string", deviceMarks: null });
  await next();
  // the missing question
  await tid("vb-inout-missing-question").waitFor({ timeout: 15000 });
  await tap(tid("vb-inout-missing-frame"));
  await tap(tid("vb-inout-missing-ask"));
  await tid("vb-inout-missing-reply").waitFor({ timeout: 20000 });
  const missing = await tid("vb-inout-missing-reply").innerText();
  replies.push({ vp, kind: "missing", reply: missing });
  check(`${vp} in-and-out · the missing reply invents no sunflower height`, /\d/.test(missing.replace(/card \d+/, "")), false);
  check(`${vp} in-and-out · the missing reply is badged SIMULATION`, await page.locator('[data-testid="vb-inout-missing-reply"] [data-testid="vb-sim"]').count(), 1);
  const nMissing = await sentCount("missing");
  for (let i = 0; i < nMissing - 1; i++) { await tap(tid(`vb-inout-missing-mark-${i}-nudge`)); await next(); }
  check(`${vp} in-and-out · one sentence left unmarked: no next, no save, no draft line`, { hint: await hint(), save: await tid("vb-inout-missing-save").count(), wording: await tid("vb-inout-wording").count() }, { hint: "Pick one first ↑", save: 0, wording: 0 });
  await tap(tid(`vb-inout-missing-mark-${nMissing - 1}-nudge`));
  await next();
  await tap(tid("vb-inout-missing-save"));
  await tid("vb-inout-missing-saved").waitFor({ timeout: 15000 });
  await next();
  await tid("vb-inout-wording").waitFor({ timeout: 15000 });
  await tap(tid("vb-inout-line-say-notes-dont-say"));
  check(`${vp} in-and-out · the draft line saves and says notes never guarantee a right reply`, /never guarantees the reply is right/.test(await tid("vb-inout-wording").innerText()), true);
  await shot("in-and-out-marked");
  await reloadTo("in-and-out");
  await tid("vb-inout-wording").waitFor({ timeout: 15000 }).catch(async () => { await shot("STOPPED-in-and-out-reload"); console.log("after reload the board shows:", (await stage().catch(() => "(none)")).slice(0, 400)); });
  check(`${vp} in-and-out · after reload the draft line is still there and both questions are kept`, { w: await tid("vb-inout-wording").count(), picked: await tid("vb-inout-line-say-notes-dont-say").getAttribute("aria-pressed") }, { w: 1, picked: "true" });
  // the device holds no marks now, so a shown mark can only have come from the server
  const ioLab = await labOf(page, "in-and-out");
  const sum = await tid("vb-inout-summary").innerText();
  check(`${vp} in-and-out · after reload the marks are read back from the server`, { ids: [typeof ioLab?.saved?.covered, typeof ioLab?.saved?.missing], deviceMarks: [ioLab?.marks?.covered ?? null, ioLab?.marks?.missing ?? null], q1: /Question 1\s+\d+ nudge/.test(sum), q2: /Question 2\s+\d+ nudge/.test(sum) }, { ids: ["string", "string"], deviceMarks: [null, null], q1: true, q2: true });

  // ── 7 · conflict-notes (prepared): the handoff names no planted note
  await step("conflict-notes"); await concepts(); await page.waitForTimeout(900);
  const cfTeach = await main.innerText();
  check(`${vp} conflict-notes teaching · gives no answer away`, /S5B|keep S5|remove S5B/i.test(cfTeach), false);
  check(`${vp} conflict-notes teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("conflict-notes");
  check(`${vp} conflict-notes · screen 1 asks only the odd note; the start reply is the planted-notes reply, badged`, { reply: (await tid("vb-conflict-reply").innerText()).includes(SIM.find((f) => f.id === "R7").reply), sim: await page.locator('[data-testid="vb-conflict-reply"] [data-testid="vb-sim"]').count(), fix: await tid("vb-conflict-trusted").count(), hint: await hint() }, { reply: true, sim: 1, fix: 0, hint: "Pick a note first ↑" });
  await tap(tid("vb-conflict-odd-S4"));
  await fitCheck(page, check, `${vp} conflict screen 1 (odd note)`, ["vb-conflict-odd-S4", "vb-conflict-odd-S5B"]);
  check(`${vp} conflict-notes · a wrong odd note is refused with a pointer`, { text: /Which way does each one say water moves/.test(await stage()), hint: await hint() }, { text: true, hint: "Pick another note ↑" });
  await tap(tid("vb-conflict-odd-S5B"));
  await next();
  check(`${vp} conflict-notes · the trusted source is the real S5 line`, (await tid("vb-conflict-trusted-line").innerText()).includes(CONFLICT.trusted.text), true);
  check(`${vp} conflict-notes · the source is named but NOT a link: no anchor on the board, nowhere to leave to`, { anchors: await page.locator('[data-testid="buddy-stage"] a').count(), named: /Xylem/.test(await tid("vb-conflict-source").innerText()) }, { anchors: 0, named: true });
  await shot("conflict-fix");
  await fitCheck(page, check, `${vp} conflict fix screen`, ["vb-conflict-fix-keep-b", "vb-conflict-fix-remove-both", "vb-conflict-fix-keep-a"]);
  await tap(tid("vb-conflict-fix-keep-b"));
  await next();
  check(`${vp} conflict-notes · each fix shows ITS OWN reply`, (await tid("vb-conflict-run-reply").innerText()).includes(SIM.find((f) => f.id === "R7b").reply), true);
  await tap(tid("vb-conflict-run-no"));
  check(`${vp} conflict-notes · a wrong reading of the reply is refused`, /Read the reply again/.test(await stage()), true);
  await tap(tid("vb-conflict-run-yes"));
  check(`${vp} conflict-notes · keeping the planted note is judged as repeating the mistake`, /repeats the planted mistake/.test(await stage()), true);
  await shot("conflict-keep-b");
  await fitCheck(page, check, `${vp} conflict judge after a try`, ["vb-conflict-run-yes", "vb-conflict-run-no"]);
  await next();
  await tap(tid("vb-conflict-fix-remove-both"));
  await next();
  await tap(tid("vb-conflict-run-no"));
  check(`${vp} conflict-notes · removing both is judged as losing the true note`, /so is S5/.test(await stage()), true);
  check(`${vp} conflict-notes · no fix note before the right fix is judged`, await tid("vb-conflict-audit").count(), 0);
  await next();
  check(`${vp} conflict-notes · every try is kept as history`, (await tid("vb-conflict-history").innerText()).includes("Try 2"), true);
  await tap(tid("vb-conflict-fix-keep-a"));
  await next();
  await tap(tid("vb-conflict-run-no"));
  await next();
  await tap(tid("vb-conflict-audit-longer"));
  check(`${vp} conflict-notes · a weak fix-note reason is refused`, /says what was wrong and how you know/.test(await stage()), true);
  await tap(tid("vb-conflict-audit-opposite"));
  check(`${vp} conflict-notes · done, with every try kept as history`, { done: await tid("vb-done").isVisible(), tries: (await labOf(page, "conflict-notes"))?.runs?.length }, { done: true, tries: 3 });
  await shot("conflict-done");
  await fitCheck(page, check, `${vp} conflict done`);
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
    if (r === 1) check(`${vp} recap · the evidence reads the saved card (revision 2, 3 notes) and says not counted`, { rev: /card 2/.test(text), notes: /3 sentences from plants \(p1\)/.test(text), notCounted: /Not counted/.test(text) }, { rev: true, notes: true, notCounted: true });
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
  // a child whose card EXPLAINS (the job a child sets on L2's board): the card is seeded through
  // the same server route L2 uses, so this play does not depend on how L2's screens are laid out
  await openLesson(page, ORIGIN, L3); await dismissStory(page);
  const seeded = await page.evaluate(async () => {
    const api = await import("/src/lib/buddy/api.ts");
    const opt = await import("/src/lib/buddy/options.ts");
    const st = await api.getBuddyState();
    const pk = opt.CHILD_PACKETS[0];
    const r = await api.saveBuddyCard({ id: api.newActionKey(), basedOn: null, baseGeneration: st.body.generation,
      fields: { name: "Kiwi", learnerLevel: 4, role: "new-to-topic", packetId: pk.id, packetVersion: pk.version, jobTemplate: "explain-then-ask", criteria: ["one-question", "on-topic"], sentenceIds: [...pk.l1Sentences], rules: {} },
      wording: { job: null, rules: {} } });
    return r.status;
  });
  check(`${vp} explain · the explaining card is seeded`, [200, 201].includes(seeded), true);
  const B = bind({ page, vp, touch, out: OUT, lessonId: L3, lesson, check });
  await B.board("pack-notes");
  await B.tid("vb-pack-revision").waitFor({ timeout: 15000 });
  const pnext = () => B.tap(B.tid("lab-band-next"));
  await B.tap(B.tid("vb-pack-focus-roots-water")); await pnext();
  for (const id of ["S2", "S3", "S4"]) await B.tap(B.tid(`vb-pack-tick-${id}`));
  await pnext();
  for (const id of ["S2", "S3", "S4"]) { await B.tap(B.tid(`vb-pack-why-${id}-answers`)); await pnext(); }
  await B.tap(B.tid("vb-pack-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-pack-revision"]')?.textContent?.includes("card 2"), null, { timeout: 15000 });
  check(`${vp} pack-notes · packing an explaining card makes a new revision (2)`, (await B.tid("vb-pack-revision").innerText()).trim(), "card 2");
  await B.board("in-and-out");
  await B.tid("vb-inout-covered-question").waitFor({ timeout: 15000 });
  const bnext = () => B.tap(B.tid("lab-band-next"));
  await B.tap(B.tid("vb-inout-covered-frame")); await B.tap(B.tid("vb-inout-covered-ask"));
  await B.tid("vb-inout-covered-reply").waitFor({ timeout: 20000 })
    .catch(async (e) => { await B.shot("STOPPED-explain-covered"); console.log("covered board:", await B.tid("buddy-stage").innerText().catch(() => "(none)")); throw e; });
  const reply = await B.tid("vb-inout-covered-reply").innerText();
  replies.push({ vp, kind: "covered-explain", reply });
  const quoted = ["S2", "S3", "S4"].filter((id) => reply.includes(note(id)));
  check(`${vp} in-and-out · an explaining buddy's covered reply uses packed notes' exact words`, quoted.length > 0, true);
  const sents = Number(/Sentence 1 of (\d+)/i.exec(await B.tid("vb-inout-covered-mark").innerText())?.[1] ?? 0);
  let sawQuote = false;
  for (let i = 0; i < sents; i++) {
    const lit = await page.locator('[data-testid="vb-inout-covered-reply"] .vb-l3-now').first().innerText();
    if (quoted.some((id) => lit.includes(note(id)))) {
      sawQuote = true;
      await B.tap(B.tid(`vb-inout-covered-mark-${i}-added`));
      check(`${vp} in-and-out · "Added" on a sentence that is the notes' exact words is refused`, { look: await B.tid(`vb-inout-covered-look-${i}`).isVisible(), next: (await page.locator('[data-testid="lab-band-next"]').count()) === 0 }, { look: true, next: true });
      await B.shot("in-and-out-explain-wrong-mark");
      await B.tap(B.tid(`vb-inout-covered-mark-${i}-notes`));
      check(`${vp} in-and-out · marked right, the warning goes`, await B.tid(`vb-inout-covered-look-${i}`).count(), 0);
    } else await B.tap(B.tid(`vb-inout-covered-mark-${i}-nudge`));
    await bnext();
  }
  check(`${vp} in-and-out · the quoted sentence was found among the reply's sentences`, sawQuote, true);
  await B.tap(B.tid("vb-inout-covered-save"));
  await B.tid("vb-inout-covered-saved").waitFor({ timeout: 15000 });
  await bnext();
  await B.tid("vb-inout-missing-question").waitFor({ timeout: 15000 });
  await B.tap(B.tid("vb-inout-missing-frame")); await B.tap(B.tid("vb-inout-missing-ask"));
  await B.tid("vb-inout-missing-reply").waitFor({ timeout: 20000 });
  replies.push({ vp, kind: "missing-explain", reply: await B.tid("vb-inout-missing-reply").innerText() });
  const nm = Number(/Sentence 1 of (\d+)/i.exec(await B.tid("vb-inout-missing-mark").innerText())?.[1] ?? 0);
  for (let i = 0; i < nm; i++) { await B.tap(B.tid(`vb-inout-missing-mark-${i}-nudge`)); await bnext(); }
  await B.tap(B.tid("vb-inout-missing-save"));
  await B.tid("vb-inout-missing-saved").waitFor({ timeout: 15000 });
  await bnext();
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
  await tid("vb-inout-covered-question").waitFor({ timeout: 15000 });
  // ⟲R2: a refused reply is KEPT as "refused", never forced. Simulation never
  // refuses, so the route's refused answer is stood in at the network.
  await page.route("**/api/play/buddy/turn", (r) => r.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify({ state: "refused", actionId: "11111111-2222-4333-8444-555555555555", category: "harm", message: "I couldn't use that reply. Please try again." }) }));
  await tap(tid("vb-inout-covered-frame")); await tap(tid("vb-inout-covered-ask"));
  await tid("vb-inout-covered-refused").waitFor({ timeout: 15000 });
  check(`${vp} half-done · a refused reply is saved as refused, with nothing to mark`, { refused: /saved as refused/.test(await tid("vb-inout-covered-refused").innerText()), marks: await page.locator('[data-testid^="vb-inout-covered-mark-"]').count() }, { refused: true, marks: 0 });
  await page.unroute("**/api/play/buddy/turn");
  await tap(tid("lab-band-next"));
  // the second question: asked, never marked
  await tap(tid("vb-inout-missing-frame")); await tap(tid("vb-inout-missing-ask"));
  await tid("vb-inout-missing-reply").waitFor({ timeout: 20000 });
  await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board("in-and-out");
  const refusedLab = await labOf(page, "in-and-out");
  check(`${vp} half-done · the refusal is still kept after a reload`, { refused: typeof refusedLab?.runs?.covered?.refusedActionId, pill: /Question 1\s+held back/.test(await tid("vb-inout-summary").innerText().catch(() => "")) }, { refused: "string", pill: true });
  check(`${vp} half-done · the asked-but-unmarked reply is still waiting to be marked`, await tid("vb-inout-missing-reply").waitFor({ timeout: 15000 }).then(() => true, () => false), true);
  await step("what-we-learned"); await concepts();
  let all = "";
  for (let r = 0; r < 4; r++) {
    await page.waitForTimeout(900); await settled(page);
    all += await main.innerText();
    if (r === 2) check(`${vp} half-done · asked but unmarked does NOT read as done; nothing else saved`, { saved: await main.locator('g[data-saved="yes"]').count(), notSaved: await main.locator('g[data-saved="no"]').count() }, { saved: 0, notSaved: 4 });
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < 3 && (await next.count())) await next.click();
  }
  check(`${vp} half-done · no achievement claim; the card has no packed notes beyond its first save`, { claim: /you did|you can now|today you|well done/i.test(all), rev: /card 1/.test(all) }, { claim: false, rev: true });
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
