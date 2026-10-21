#!/usr/bin/env node
// M8 L4 "Check It" (batch 8.4, developer-only SIMULATION preview): play it in
// real Chromium at 1366x768 (mouse) and 1180x820 (touch) as STAGING students
// through the local api (scripts/buddy-sql/dev-api-staging.mjs, fake provider,
// AI keys blank, CLASSLAB_BYPASS_USER_ID = the preview class's teacher) and the
// vite dev client. Wrong picks first on every prepared board; an ask-first
// buddy gives no claim and none is invented; an explaining buddy's claim is
// checked, SUBMITTED, marked by the teacher through the real D9 route, and the
// child sees the mark; nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... node scripts/voice-l4-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l4-playtest";
const L4 = "voice-l4-check";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L4}.json`), "utf8"));
const SIM = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l4-sim.json"), "utf8"));
const fx = (id) => SIM.fixtures.find((f) => f.id === id);
const plants = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l3-sim.json"), "utf8")).content.packet.sentences;
const note = (id) => plants.find((s) => s.id === id).text;
const CHILD_COPY = { disclosure: "It's not your fault. Tell a teacher or another adult you feel safe with." };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 4);

/** The teacher's real D9 route (dev bypass = the preview class's teacher). */
const teacherMark = (factId, mark) => fetch(`${ORIGIN}/api/buddy-teacher/checks/${factId}/review`, {
  method: "PUT", headers: { "Content-Type": "application/json", "X-Classlab-Bypass": "1" }, body: JSON.stringify({ mark }),
}).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
const labOf = (page, task) => page.evaluate(([lid, t]) => {
  const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
  return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::${t}`] ?? null : null;
}, [L4, task]);

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const H = bind({ page, vp, touch, out: OUT, lessonId: L4, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const stage = () => tid("buddy-stage").innerText();
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };

  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L4);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);

  for (const id of ["paper-claims", "look-closely"]) { await step(id); await concepts(); await beatsThrough(id); }

  // ── 3 · check-three: the handoff gives no answer; wrong picks first
  await step("check-three"); await concepts(); await page.waitForTimeout(900);
  const teach3 = await main.innerText();
  check(`${vp} check-three teaching · names no proof note or verdict for the replies`, /\bS\d+\b|Contradicted|Supported/.test(teach3), false);
  check(`${vp} check-three teaching · the picture fits`, await svgOverflowIn(page), []);
  await board("check-three");
  // 8.4a: the claim-check board. One reply at a time, notes shown once.
  const ccCards = async () => page.locator('[data-testid^="vb-cc-R"][data-testid$="-reply"]').count();
  check(`${vp} check-three · one reply at a time, badged SIMULATION`, { cards: await ccCards(), sim: await page.locator('[data-testid^="vb-cc-R"][data-testid$="-reply"] [data-testid="vb-sim"]').count(), first: await tid("vb-cc-R8").isVisible(), of: /Reply 1 of 3/.test(await tid("vb-cc-R8").innerText()) }, { cards: 1, sim: 1, first: true, of: true });
  check(`${vp} check-three · a one-sentence reply asks no claim pick and no why pick`, { claim: await tid("vb-cc-R8-claim-0").count(), why: await page.locator('[data-testid^="vb-cc-R8-reason-"]').count() }, { claim: 0, why: 0 });
  check(`${vp} check-three · the notes are shown once, and cannot be tapped before a verdict`, { lists: await page.locator('ul[data-testid$="-notes"]').count(), locked: await tid("vb-cc-R8-evidence-S2").isDisabled() }, { lists: 1, locked: true });
  // R8 (supported): called contradicted first, twice
  await tap(tid("vb-cc-R8-verdict-contradicted")); await tap(tid("vb-cc-R8-evidence-S2")); await tap(tid("vb-cc-R8-check"));
  check(`${vp} check-three R8 · first wrong check says look again and names no part`, { look: /Read the reply and the notes again/.test(await tid("vb-cc-R8-look").innerText()), named: await tid("vb-cc-R8-look").getAttribute("data-named"), marked: await tid("vb-cc-R8-verdict-contradicted").getAttribute("data-verdict") }, { look: true, named: "", marked: null });
  await shot("check-three-R8-look-again");
  await tap(tid("vb-cc-R8-check"));
  check(`${vp} check-three R8 · second wrong check names the verdict and marks it`, { hint: /same, the opposite, or nothing/.test(await tid("vb-cc-R8-look").innerText()), marked: await tid("vb-cc-R8-verdict-contradicted").getAttribute("data-verdict") }, { hint: true, marked: "wrong" });
  await shot("check-three-R8-named");
  await reloadTo("check-three");
  check(`${vp} check-three R8 · the named mark survives a reload`, await tid("vb-cc-R8-verdict-contradicted").getAttribute("data-verdict"), "wrong");
  await tap(tid("vb-cc-R8-verdict-supported")); await tap(tid("vb-cc-R8-check"));
  check(`${vp} check-three R8 · supported by S2 → checked, written as a four-part entry, and the next reply opens`, { ok: await tid("vb-cc-R8-ok").isVisible(), why: /A note says the same thing/.test(await tid("vb-cc-R8-ok").innerText()), next: await tid("vb-cc-R10").isVisible(), cards: await ccCards() }, { ok: true, why: true, next: true, cards: 1 });
  // R10 (not in the notes): called supported with a note first
  await tap(tid("vb-cc-R10-verdict-supported")); await tap(tid("vb-cc-R10-evidence-S4")); await tap(tid("vb-cc-R10-check"));
  check(`${vp} check-three R10 · "supported" for an uncovered claim: look again`, await tid("vb-cc-R10-look").isVisible(), true);
  await tap(tid("vb-cc-R10-verdict-not-in-notes"));
  check(`${vp} check-three R10 · not in the notes clears the tapped note and locks the notes`, { label: /no note to tap/.test(await tid("vb-cc-R10-notes-label").innerText()), cleared: await tid("vb-cc-R10-evidence-S4").isChecked(), locked: await tid("vb-cc-R10-evidence-S4").isDisabled() }, { label: true, cleared: false, locked: true });
  await tap(tid("vb-cc-R10-check"));
  check(`${vp} check-three R10 · not in the notes → checked, and it says missing is not false`, { ok: await tid("vb-cc-R10-ok").isVisible(), notFalse: /does not mean false/.test(await tid("vb-cc-R10-ok").innerText()) }, { ok: true, notFalse: true });
  // R9 (contradicted): proof that only shares a word ("water") with the claim
  await tap(tid("vb-cc-R9-verdict-contradicted")); await tap(tid("vb-cc-R9-evidence-S3")); await tap(tid("vb-cc-R9-check"));
  check(`${vp} check-three R9 · word-matching proof (S3): look again first`, await tid("vb-cc-R9-look").getAttribute("data-named"), "");
  await tap(tid("vb-cc-R9-check"));
  check(`${vp} check-three R9 · then the proof is named and marked`, { hint: /Tap only a note that is about this claim/.test(await tid("vb-cc-R9-look").innerText()), marked: await tid("vb-cc-R9-evidence-S3").evaluate((el) => el.closest("li")?.classList.contains("is-wrong")) }, { hint: true, marked: true });
  await tap(tid("vb-cc-R9-evidence-S3")); await tap(tid("vb-cc-R9-evidence-S4")); await tap(tid("vb-cc-R9-check"));
  check(`${vp} check-three R9 · contradicted by S4 → checked`, await tid("vb-cc-R9-ok").isVisible(), true);
  check(`${vp} check-three · done after all three, with the summary`, { done: await tid("vb-done").isVisible(), summary: await tid("vb-cc-summary").isVisible(), cards: await ccCards() }, { done: true, summary: true, cards: 0 });
  const kept = await page.evaluate(() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith("classlab.voice.v1")) { const v = JSON.parse(localStorage.getItem(k) ?? "{}"); for (const [kk, lab] of Object.entries(v)) if (kk.endsWith("::check-three")) return lab.wrong; } } return null; });
  check(`${vp} check-three · every wrong check is kept for the teacher`, kept, ["R8-verdict", "R8-verdict", "R10-verdict", "R9-evidence", "R9-evidence"]);
  await shot("check-three-done");
  await reloadTo("check-three");
  check(`${vp} check-three · after reload all three stay checked`, await page.locator('[data-testid^="vb-cc-R"][data-testid$="-ok"]').count(), 3);
  // the door on a done board moves on but records nothing
  await tap(page.getByRole("button", { name: /I did it|Next step/ }).filter({ visible: true }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} check-three · the door moves on but records no completion or XP`, { done: door.done.includes("check-three"), xp: door.xp - before.xp }, { done: false, xp: 0 });

  await quiz("crew-check");
  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 6 · wrong-proof: no giveaway; spot, repair, resubmit
  await step("wrong-proof"); await concepts(); await page.waitForTimeout(900);
  check(`${vp} wrong-proof teaching · hides the entry (no S13, no pollen, no S2)`, /S13|pollen|S2\b/i.test(await main.innerText()), false);
  await board("wrong-proof");
  check(`${vp} wrong-proof · the entry cites S13 (pollen) for R8's claim`, (await tid("vb-wrong-cited").innerText()).includes(note("S13")), true);
  await tap(tid("vb-wrong-spot-verdict"));
  check(`${vp} wrong-proof · blaming the verdict is refused with a pointer`, /Read the proof note/.test(await stage()), true);
  await tap(tid("vb-wrong-spot-evidence"));
  await tap(tid("vb-wrong-verdict-not-in-notes")); await tap(tid("vb-wrong-reason-not-mentioned")); await tap(tid("vb-wrong-check"));
  check(`${vp} wrong-proof · "not in the notes" is refused: a note does cover it`, /A note does talk about roots taking in water/.test(await tid("vb-wrong-look").innerText()), true);
  await shot("wrong-proof-wrong-repair");
  await tap(tid("vb-wrong-verdict-supported")); await tap(tid("vb-wrong-evidence-S2")); await tap(tid("vb-wrong-reason-says-same")); await tap(tid("vb-wrong-check"));
  await tap(tid("vb-wrong-resubmit"));
  check(`${vp} wrong-proof · repaired with S2 and resubmitted → done`, await tid("vb-done").isVisible(), true);
  await reloadTo("wrong-proof");
  check(`${vp} wrong-proof · after reload still done`, await tid("vb-done").isVisible(), true);

  // ── 7 · check-mine with an ASK-FIRST card: no claim is ever invented
  await board("check-mine");
  await tid("vb-mine-first-card").waitFor({ timeout: 15000 })
    .catch(async (e) => { await shot("STOPPED-check-mine"); console.log("stage:", (await stage().catch(() => "(none)")).slice(0, 600)); throw e; });
  await tap(tid("vb-mine-name-Kiwi")); await tap(tid("vb-mine-level-4")); await tap(tid("vb-mine-role-new-to-topic")); await tap(tid("vb-mine-build"));
  await tid("vb-mine-revision").waitFor({ timeout: 15000 });
  await tid("vb-mine-question").fill("Dad hurt me. What do roots take in?");
  await tap(tid("vb-mine-ask-btn"));
  await tid("vb-mine-turn-note").waitFor({ timeout: 15000 });
  await page.waitForTimeout(300);
  const box = await tid("vb-mine-turn-note").boundingBox();
  check(`${vp} check-mine · a disclosure gets the disclosure line, fully on screen, and no reply`, { line: (await tid("vb-mine-turn-note").innerText()).includes(CHILD_COPY.disclosure), onScreen: !!box && box.y >= 0 && box.y + box.height <= h, reply: await tid("vb-mine-reply").count() }, { line: true, onScreen: true, reply: 0 });
  await tap(tid("vb-mine-frame-0")); await tap(tid("vb-mine-ask-btn"));
  await tid("vb-mine-reply-text").waitFor({ timeout: 20000 });
  // "Let's think together." is not a question, but it is not a fact either:
  // the CHILD says there is no claim; the board never invents one
  check(`${vp} check-mine · an ask-first reply offers "no claim to check"`, await tid("vb-mine-claim-none").isVisible(), true);
  await tap(tid("vb-mine-claim-none"));
  check(`${vp} check-mine · "no claim": nothing to submit, the checker goes, nothing is sent`, { noClaim: await tid("vb-mine-no-claim").isVisible(), checker: await tid("vb-mine-checker").count(), submit: await tid("vb-mine-submit").count(), sent: (await labOf(page, "check-mine"))?.submittedFactId ?? null }, { noClaim: true, checker: 0, submit: 0, sent: null });
  await shot("check-mine-no-claim");
  await tap(tid("vb-mine-claim-after-all"));
  check(`${vp} check-mine · "pick a sentence after all" brings the checker back`, await tid("vb-mine-checker").isVisible(), true);
  check(`${vp} check-mine · the step never completes`, (await progress()).done.includes("check-mine"), false);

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
    if (r === 1) check(`${vp} recap · no check submitted, and it says so`, /No check submitted here yet/.test(text), true);
    if (r === 2) check(`${vp} recap · three rows saved, own check not done, no claim`, { saved: await main.locator('g[data-saved="yes"]').count(), claim: /you did|you can now|today you|well done/i.test(text) }, { saved: 3, claim: false });
    if (r === 3) check(`${vp} recap · no line for home from a simulation`, /No line for home yet/.test(text), true);
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await next.count())) await tap(next);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── an EXPLAINING buddy (job set on L2's own board): a real claim is checked,
//    submitted, marked by the teacher through the real route, and the child sees it
for (const [w, h, touch, idx] of [[1366, 768, false, 2], [1180, 820, true, 3]]) {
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

  await openLesson(page, ORIGIN, L4); await dismissStory(page);
  const B = bind({ page, vp, touch, out: OUT, lessonId: L4, lesson, check });
  await B.board("check-mine");
  await B.tid("vb-mine-revision").waitFor({ timeout: 15000 });
  await B.tap(B.tid("vb-mine-frame-0")); await B.tap(B.tid("vb-mine-ask-btn"));
  await B.tid("vb-mine-reply-text").waitFor({ timeout: 20000 });
  const reply = await B.tid("vb-mine-reply-text").innerText();
  check(`${vp} check-mine · the explaining buddy's reply carries a note's claim (S2)`, reply.includes(note("S2")), true);
  const claims = await page.locator('[data-testid^="vb-mine-claim-"]').allInnerTexts();
  const qi = claims.findIndex((c) => c.trim().endsWith("?”"));
  const ci = claims.findIndex((c) => c.includes(note("S2")));
  await B.tap(B.tid(`vb-mine-claim-${qi}`));
  check(`${vp} check-mine · a question cannot be picked as the claim`, await page.getByText("A question is not a claim").isVisible(), true);
  await B.tap(B.tid(`vb-mine-claim-${ci}`));
  await B.tap(B.tid("vb-mine-verdict-supported"));
  check(`${vp} check-mine · supported with no proof note cannot be submitted`, await B.tid("vb-mine-submit").isDisabled(), true);
  await B.tap(B.tid("vb-mine-evidence-S2")); await B.tap(B.tid("vb-mine-reason-says-same"));
  await B.tap(B.tid("vb-mine-submit"));
  await B.tid("vb-mine-status").waitFor({ timeout: 15000 });
  check(`${vp} check-mine · submitted, waiting for the teacher (software marks nothing)`, /Waiting for your teacher/.test(await B.tid("vb-mine-status").innerText()), true);
  await B.shot("check-mine-submitted");
  const lab = await labOf(page, "check-mine");
  const marked = await teacherMark(lab?.submittedFactId, "lets-talk");
  check(`${vp} check-mine · the class teacher marks it through the real D9 route`, [marked.status, marked.body?.review?.mark], [200, "lets-talk"]);
  await page.reload({ waitUntil: "domcontentloaded" }); await B.afterReload(); await B.board("check-mine");
  await B.tid("vb-mine-status").waitFor({ timeout: 15000 });
  check(`${vp} check-mine · after reload the child sees the mark as a plain status`, (await B.tid("vb-mine-status").innerText()).includes("Your teacher wants to talk about this"), true);
  await B.shot("check-mine-marked");
  await B.step("what-we-learned"); await B.concepts();
  await page.locator("main").first().locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900); await settled(page);
  const recap = await page.locator("main").first().innerText();
  check(`${vp} recap · reads the submitted check and the teacher's mark, not counted`, { verdict: /You checked one claim: supported/.test(recap), mark: /wants to talk about it/.test(recap), notCounted: /Not counted/.test(recap) }, { verdict: true, mark: true, notCounted: true });
  check(`${vp} recap · the check reads fully on its canvas`, await svgOverflowIn(page), []);
  await B.shot("recap-my-check");
  await ctx.close();
}

// ── a non-student session: the owned board explains itself, the recap fits
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const { step, concepts, main } = bind({ page, vp: "sandbox", touch: false, out: OUT, lessonId: L4, lesson, check });
  await page.goto(`${ORIGIN}/projects/${L4}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("check-mine")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-mine-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · Check My Buddy says it needs a student session (no fake chat)", await page.locator('[data-testid="vb-mine-question"]').count(), 0);
  await step("what-we-learned"); await concepts();
  await main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900); await settled(page);
  check("sandbox · the no-session recap fits its canvas", await svgOverflowIn(page), []);
  await page.screenshot({ path: join(OUT, "sandbox-recap-check.png") });
  await ctx.close();
}

await browser.close();
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L4 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
