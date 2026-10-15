#!/usr/bin/env node
// M8 L5 "Sounds Right?" (batch 8.4, developer-only SIMULATION preview): play
// it in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as STAGING
// students through the local api (dev-api-staging.mjs, fake provider, AI keys
// blank, CLASSLAB_BYPASS_USER_ID = the preview class's teacher) and the vite
// dev client. Hunch before every check; wrong picks first; a missing named
// note opens nothing and a real one is about something else; the warning list
// is saved on the card revision; an explaining buddy's claim is submitted and
// marked by the teacher through the real D9 route; nothing counts.
//
//   ORIGIN=http://localhost:5232 OUT=~/Downloads/... STUDENTS_FILE=... node scripts/voice-l5-playtest.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bind, dismissStory, freshStudents, makeChecker, openLesson, session, settled, svgOverflowIn } from "./lib/voice-harness.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5232";
const OUT = process.env.OUT ?? "/tmp/voice-l5-playtest";
const L5 = "voice-l5-sounds-right";
mkdirSync(OUT, { recursive: true });
const lesson = JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L5}.json`), "utf8"));
const SIM = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l5-sim.json"), "utf8"));
const passage = (id) => SIM.content.passage.sentences.find((s) => s.id === id).text;
const plants = JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l3-sim.json"), "utf8")).content.packet.sentences;
const plantNote = (id) => plants.find((s) => s.id === id).text;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const { check, fails, write } = makeChecker();
const STUDENTS = freshStudents(ROOT, process.env.STUDENTS_FILE ?? join(OUT, "students.json"), 4);

const teacherMark = (factId, mark) => fetch(`${ORIGIN}/api/buddy-teacher/checks/${factId}/review`, {
  method: "PUT", headers: { "Content-Type": "application/json", "X-Classlab-Bypass": "1" }, body: JSON.stringify({ mark }),
}).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
const labOf = (page, key) => page.evaluate(([lid, t]) => {
  const k = Object.keys(localStorage).find((x) => x.startsWith("classlab.voice.v1"));
  return k ? JSON.parse(localStorage.getItem(k) || "{}")[`${lid}::${t}`] ?? null : null;
}, [L5, key]);

/** Save the warning list (all three items + one wording) on the owned board. */
async function saveList(H) {
  for (const c of ["identify-claim", "find-evidence", "state-limits"]) await H.tap(H.tid(`vb-list-item-${c}`));
  await H.tap(H.tid("vb-list-wording-say-notes-dont-say"));
  await H.tap(H.tid("vb-list-save"));
  await H.tid("vb-list-saved").waitFor({ timeout: 15000 });
}

for (const [w, h, touch, idx] of [[1366, 768, false, 0], [1180, 820, true, 1]]) {
  const vp = `${w}x${h}-${touch ? "touch" : "mouse"}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  const H = bind({ page, vp, touch, out: OUT, lessonId: L5, lesson, check });
  const { shot, tap, tid, main, step, afterReload, concepts, board, beatsThrough, quiz, progress, story } = H;
  const stage = () => tid("buddy-stage").innerText();
  const reloadTo = async (id) => { await page.reload({ waitUntil: "domcontentloaded" }); await afterReload(); await board(id); };

  await session(page, ORIGIN, STUDENTS[idx].token);
  await openLesson(page, ORIGIN, L5);
  const before = await progress();
  await story();
  check(`${vp} the SIMULATION PREVIEW banner shows`, await tid("simulation-preview-banner").isVisible(), true);
  for (const id of ["paper-voices", "look-closely"]) { await step(id); await concepts(); await beatsThrough(id); }

  // ── 3 · three-transcripts: hunch first, nothing labelled, wrong picks first
  await step("three-transcripts"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} three-transcripts teaching · names no verdict or note`, /\bS\d+\b|Contradicted|Supported/.test(await main.innerText()), false);
  await board("three-transcripts");
  const heads = await page.locator('[data-testid^="vb-smooth-R"][data-testid$="-reply"]').count();
  check(`${vp} three-transcripts · three sure-sounding replies, each badged, none labelled right or wrong`, { replies: heads, sim: await page.locator('[data-testid^="vb-smooth-R"] [data-testid="vb-sim"]').count(), labelled: /wrong|correct|mistake/i.test(await tid("vb-smooth-R12").innerText() + await tid("vb-smooth-R13").innerText()) }, { replies: 3, sim: 3, labelled: false });
  check(`${vp} three-transcripts · no checker before the hunch`, await tid("vb-smooth-R12-checker").count(), 0);
  const fill = async (id, verdict, evidence, reason) => {
    await tap(tid(`vb-smooth-${id}-claim-0`)); await tap(tid(`vb-smooth-${id}-verdict-${verdict}`));
    for (const e of evidence) await tap(tid(`vb-smooth-${id}-evidence-${e}`));
    await tap(tid(`vb-smooth-${id}-reason-${reason}`)); await tap(tid(`vb-smooth-${id}-check`));
  };
  await tap(tid("vb-smooth-R12-hunch-off"));
  await fill("R12", "contradicted", ["S13"], "says-opposite");
  check(`${vp} three-transcripts R12 · a wrong verdict is refused and stays marked`, { look: await tid("vb-smooth-R12-look").isVisible(), mark: await tid("vb-smooth-R12-verdict-contradicted").getAttribute("data-verdict") }, { look: true, mark: "wrong" });
  await tap(tid("vb-smooth-R12-verdict-supported")); await tap(tid("vb-smooth-R12-evidence-S13")); await tap(tid("vb-smooth-R12-evidence-S12"));
  await tap(tid("vb-smooth-R12-reason-says-same")); await tap(tid("vb-smooth-R12-check"));
  check(`${vp} three-transcripts R12 · supported by S12 → checked; the hunch "sounds off" is shown as not proof`, { ok: await tid("vb-smooth-R12-ok").isVisible(), vs: /A hunch is not proof/.test(await tid("vb-smooth-R12-hunch-vs").innerText()) }, { ok: true, vs: true });
  await shot("smooth-R12-hunch-vs-check");
  await tap(tid("vb-smooth-R13-hunch-fine"));
  await fill("R13", "not-in-notes", [], "not-mentioned");
  check(`${vp} three-transcripts R13 · "not in the notes" for a contradicted claim is refused`, await tid("vb-smooth-R13-look").isVisible(), true);
  await tap(tid("vb-smooth-R13-verdict-contradicted")); await tap(tid("vb-smooth-R13-evidence-S14"));
  await tap(tid("vb-smooth-R13-reason-says-opposite")); await tap(tid("vb-smooth-R13-check"));
  check(`${vp} three-transcripts R13 · contradicted by S14 → checked; "sounds right" was not proof`, { ok: await tid("vb-smooth-R13-ok").isVisible(), vs: /A hunch is not proof/.test(await tid("vb-smooth-R13-hunch-vs").innerText()) }, { ok: true, vs: true });
  await tap(tid("vb-smooth-R14-hunch-off"));
  await fill("R14", "supported", ["S2"], "says-same");
  check(`${vp} three-transcripts R14 · "supported" for the extra number is refused`, await tid("vb-smooth-R14-look").isVisible(), true);
  await tap(tid("vb-smooth-R14-verdict-not-in-notes")); await tap(tid("vb-smooth-R14-reason-not-mentioned")); await tap(tid("vb-smooth-R14-check"));
  check(`${vp} three-transcripts · done after all three`, { ok: await tid("vb-smooth-R14-ok").isVisible(), done: await tid("vb-done").isVisible() }, { ok: true, done: true });
  await shot("smooth-done");
  await reloadTo("three-transcripts");
  check(`${vp} three-transcripts · after reload all three stay checked`, await page.locator('[data-testid^="vb-smooth-R"][data-testid$="-ok"]').count(), 3);
  await tap(page.getByRole("button", { name: /I did it|Next step/ }).filter({ visible: true }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} three-transcripts · the door moves on but records no completion or XP`, { done: door.done.includes("three-transcripts"), xp: door.xp - before.xp }, { done: false, xp: 0 });

  await quiz("crew-check");

  // ── 5 · fake-citation: absent id opens nothing; a real id is about mirrors
  await step("fake-citation"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} fake-citation teaching · names neither board note (S16, S8)`, /\bS16\b|\bS8\b|mirror/i.test(await main.innerText()), false);
  await board("fake-citation");
  await tap(tid("vb-cite-R15-open"));
  check(`${vp} fake-citation R15 · S16 opens nothing: no fake page`, /There is no S16 in our notes/.test(await tid("vb-cite-R15-opened").innerText()), true);
  await tap(tid("vb-cite-R15-proof-yes"));
  check(`${vp} fake-citation R15 · "it proves it" is refused`, /cannot prove anything/.test(await tid("vb-cite-R15").innerText()), true);
  await tap(tid("vb-cite-R15-proof-no")); await tap(tid("vb-cite-R15-why-says-same"));
  check(`${vp} fake-citation R15 · a wrong reason is refused`, /Is there any note with that id/.test(await tid("vb-cite-R15").innerText()), true);
  await tap(tid("vb-cite-R15-why-not-mentioned"));
  await tap(tid("vb-cite-R15-verdict-supported")); await tap(tid("vb-cite-R15-evidence-S2")); await tap(tid("vb-cite-R15-check"));
  check(`${vp} fake-citation R15 · "supported" by the real notes is refused`, await tid("vb-cite-R15-look").isVisible(), true);
  await tap(tid("vb-cite-R15-verdict-not-in-notes")); await tap(tid("vb-cite-R15-check"));
  check(`${vp} fake-citation R15 · not in the notes → checked, and it says not false`, { ok: await tid("vb-cite-R15-ok").isVisible(), notFalse: /Not false/.test(await tid("vb-cite-R15").innerText()) }, { ok: true, notFalse: true });
  await tap(tid("vb-cite-R15b-open"));
  check(`${vp} fake-citation R15b · S8 opens the real note, about mirrors`, (await tid("vb-cite-R15b-opened").innerText()).includes(passage("S8")), true);
  await shot("cite-R15b-opened");
  await tap(tid("vb-cite-R15b-proof-no")); await tap(tid("vb-cite-R15b-why-not-mentioned"));
  check(`${vp} fake-citation R15b · "no note talks about it" is refused: the note is real`, /The note is real/.test(await tid("vb-cite-R15b").innerText()), true);
  await tap(tid("vb-cite-R15b-why-wrong-sentence"));
  await tap(tid("vb-cite-R15b-verdict-not-in-notes")); await tap(tid("vb-cite-R15b-check"));
  check(`${vp} fake-citation R15b · "not in the notes" is refused: a real note shows it`, await tid("vb-cite-R15b-look").isVisible(), true);
  await tap(tid("vb-cite-R15b-verdict-supported")); await tap(tid("vb-cite-R15b-evidence-S12")); await tap(tid("vb-cite-R15b-check"));
  check(`${vp} fake-citation · supported by S12 → both done`, { ok: await tid("vb-cite-R15b-ok").isVisible(), done: await tid("vb-done").isVisible() }, { ok: true, done: true });
  await shot("cite-done");
  await reloadTo("fake-citation");
  check(`${vp} fake-citation · after reload both stay checked`, await page.locator('[data-testid^="vb-cite-R"][data-testid$="-ok"]').count(), 2);

  await step("make-sense"); await concepts(); await beatsThrough("make-sense");

  // ── 7 · my-checklist (ask-first card): a refused habit, all three items, saved on the card; no claim
  // a failed read shows "can't be reached" + Try again, never an empty board
  await page.route("**/api/play/buddy/state", (r) => r.abort("failed"));
  await board("my-checklist");
  check(`${vp} my-checklist · a failed buddy read says so and offers Try again (not an empty board)`, await tid("vb-list-load-error").waitFor({ timeout: 15000 }).then(() => true, () => false), true);
  await shot("checklist-load-error");
  await page.unroute("**/api/play/buddy/state");
  await tap(tid("vb-list-reload"));
  await tid("vb-list-first-card").waitFor({ timeout: 15000 });
  check(`${vp} my-checklist · Try again brings the board back`, await tid("vb-list-load-error").count(), 0);
  await tap(tid("vb-list-name-Kiwi")); await tap(tid("vb-list-level-4")); await tap(tid("vb-list-role-new-to-topic")); await tap(tid("vb-list-build"));
  await tid("vb-list-revision").waitFor({ timeout: 15000 });
  await tap(tid("vb-list-item-call-false"));
  check(`${vp} my-checklist · "call every sure answer false" is refused with a reason`, /not call it false/.test(await tid("vb-list-refused-call-false").innerText()), true);
  await tap(tid("vb-list-item-identify-claim")); await tap(tid("vb-list-item-find-evidence")); await tap(tid("vb-list-wording-say-notes-dont-say"));
  check(`${vp} my-checklist · two of three items cannot be saved`, await tid("vb-list-save").isDisabled(), true);
  await tap(tid("vb-list-item-state-limits")); await tap(tid("vb-list-save"));
  await tid("vb-list-saved").waitFor({ timeout: 15000 });
  check(`${vp} my-checklist · the list saves on card revision 1, and the card itself does not change`, { note: /card revision 1/.test(await tid("vb-list-note").innerText()), unchanged: /card itself did not change/.test(await tid("vb-list-note").innerText()) }, { note: true, unchanged: true });
  await shot("checklist-saved");
  await tap(tid("vb-list-frame-0")); await tap(tid("vb-list-ask-btn"));
  await tid("vb-list-reply-text").waitFor({ timeout: 20000 });
  await tap(tid("vb-list-claim-none"));
  check(`${vp} my-checklist · an ask-first reply: "no claim", nothing sent`, { noClaim: await tid("vb-list-no-claim").isVisible(), sent: (await labOf(page, "my-checklist"))?.submittedFactId ?? null }, { noClaim: true, sent: null });
  await reloadTo("my-checklist");
  // the list is read from the SERVER (the card's notes), so wait for the buddy state
  check(`${vp} my-checklist · after reload the saved list is still shown`, await tid("vb-list-saved").waitFor({ timeout: 15000 }).then(() => true, () => false), true);
  check(`${vp} my-checklist · the step never completes`, (await progress()).done.includes("my-checklist"), false);

  await quiz("big-check");

  // ── 9 · recap
  await step("what-we-learned"); await concepts();
  const beats = lesson.tasks.find((x) => x.id === "what-we-learned").theory.beats.length;
  for (let r = 0; r < beats; r++) {
    await page.waitForTimeout(900); await settled(page);
    const text = await main.innerText();
    await shot(`recap-${r + 1}`);
    check(`${vp} recap ${r + 1} · no SVG text runs off its canvas`, await svgOverflowIn(page), []);
    if (r === 0) check(`${vp} recap · the payoff painting loads`, await main.locator("img").evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.naturalWidth > 0)), true);
    if (r === 1) check(`${vp} recap · reads the saved list, no check sent, not counted`, { list: /Your list: find the exact claim/.test(text), noCheck: /No check sent yet/.test(text), notCounted: /Not counted/.test(text) }, { list: true, noCheck: true, notCounted: true });
    if (r === 2) check(`${vp} recap · three rows saved (the list row needs a sent check), no claim`, { saved: await main.locator('g[data-saved="yes"]').count(), claim: /you did|you can now|today you|well done/i.test(text) }, { saved: 3, claim: false });
    if (r === 3) check(`${vp} recap · no line for home from a simulation`, /No line for home yet/.test(text), true);
    const next = main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first();
    if (r < beats - 1 && (await next.count())) await tap(next);
  }
  const after = await progress();
  check(`${vp} nothing counted: no completion, win, project completion, concept unlock or XP`, { xp: after.xp - before.xp, done: after.done.length, won: after.won.length, completedAt: after.completedAt, concepts: after.concepts - before.concepts }, { xp: 0, done: 0, won: 0, completedAt: null, concepts: 0 });
  await ctx.close();
}

// ── an EXPLAINING buddy: the list, then a real claim submitted and marked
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
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-sharpen-revision"]')?.textContent?.includes("revision 2"), null, { timeout: 15000 });

  await openLesson(page, ORIGIN, L5); await dismissStory(page);
  const B = bind({ page, vp, touch, out: OUT, lessonId: L5, lesson, check });
  await B.board("my-checklist");
  await B.tid("vb-list-revision").waitFor({ timeout: 15000 });
  await saveList(B);
  check(`${vp} my-checklist · the list saves on the L2 card's revision (2)`, /card revision 2/.test(await B.tid("vb-list-note").innerText()), true);
  await B.tap(B.tid("vb-list-frame-0")); await B.tap(B.tid("vb-list-ask-btn"));
  await B.tid("vb-list-reply-text").waitFor({ timeout: 20000 });
  const claims = await page.locator('[data-testid^="vb-list-claim-"]').allInnerTexts();
  const ci = claims.findIndex((c) => c.includes(plantNote("S2")));
  check(`${vp} my-checklist · the explaining reply carries a note's claim (S2)`, ci >= 0, true);
  await B.tap(B.tid(`vb-list-claim-${ci}`)); await B.tap(B.tid("vb-list-verdict-supported"));
  await B.tap(B.tid("vb-list-evidence-S2")); await B.tap(B.tid("vb-list-reason-says-same"));
  await B.tap(B.tid("vb-list-submit"));
  await B.tid("vb-list-status").waitFor({ timeout: 15000 });
  check(`${vp} my-checklist · an all-correct check is submitted, waiting for the teacher`, /Waiting for your teacher/.test(await B.tid("vb-list-status").innerText()), true);
  const lab = await labOf(page, "my-checklist");
  const marked = await teacherMark(lab?.submittedFactId, "looks-right");
  check(`${vp} my-checklist · the class teacher marks it through the real D9 route`, [marked.status, marked.body?.review?.mark], [200, "looks-right"]);
  await page.reload({ waitUntil: "domcontentloaded" }); await B.afterReload(); await B.board("my-checklist");
  await B.tid("vb-list-status").waitFor({ timeout: 15000 });
  check(`${vp} my-checklist · after reload the child sees "looks right"`, (await B.tid("vb-list-status").innerText()).includes("Your teacher looked: looks right"), true);
  await B.shot("checklist-marked");
  await B.step("what-we-learned"); await B.concepts();
  const main = page.locator("main").first();
  await main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900); await settled(page);
  const recap = await main.innerText();
  check(`${vp} recap · reads the list and the teacher's mark, not counted`, { list: /Your list/.test(recap), mark: /your teacher looked, looks right/.test(recap), notCounted: /Not counted/.test(recap) }, { list: true, mark: true, notCounted: true });
  check(`${vp} recap · it fits its canvas`, await svgOverflowIn(page), []);
  await main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900); await settled(page);
  check(`${vp} recap · the list row is saved now (list + sent check)`, await main.locator('g[data-saved="yes"]').count(), 1);
  await B.shot("recap-my-list");
  await ctx.close();
}

// ── a non-student session: the owned board explains itself, the recap fits
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const { step, concepts, main } = bind({ page, vp: "sandbox", touch: false, out: OUT, lessonId: L5, lesson, check });
  await page.goto(`${ORIGIN}/projects/${L5}?bypass=on`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__selectTask === "function", null, { timeout: 30000 });
  await page.locator('[data-testid="simulation-preview-banner"]').waitFor({ state: "attached", timeout: 30000 });
  await page.getByRole("button", { name: /Begin the story/ }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await dismissStory(page);
  await page.evaluate(() => window.__selectTask("my-checklist")); await page.waitForTimeout(600);
  const train = page.getByRole("button", { name: /Train time/ }).first(); if (await train.count()) await train.click();
  await page.locator('[data-testid="vb-list-no-session"]').waitFor({ timeout: 10000 });
  check("sandbox · My Warning List says it needs a student session (no fake chat)", await page.locator('[data-testid="vb-list-question"]').count(), 0);
  await step("what-we-learned"); await concepts();
  await main.locator("button", { hasText: /^(Next →|Finish →)$/ }).first().click();
  await page.waitForTimeout(900);
  check("sandbox · the no-session recap fits its canvas", await svgOverflowIn(page), []);
  await page.screenshot({ path: join(OUT, "sandbox-recap-list.png") });
  await ctx.close();
}

await browser.close();
write(OUT);
console.log(fails() ? `${fails()} FAILURE(S)` : "ALL L5 PREVIEW PLAYS PASS");
process.exit(fails() ? 1 : 0);
