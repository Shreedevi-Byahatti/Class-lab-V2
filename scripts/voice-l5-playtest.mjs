#!/usr/bin/env node
// M8 L5 "Sounds Right?" (batch 8.4, developer-only SIMULATION preview): play
// it in real Chromium at 1366x768 (mouse) and 1180x820 (touch) as STAGING
// students through the local api (dev-api-staging.mjs, fake provider, AI keys
// blank, CLASSLAB_BYPASS_USER_ID = the preview class's teacher) and the vite
// dev client. Hunch before every check; wrong picks first; a missing named
// note opens nothing and a real one is about something else; the warning list
// is saved on the card version; an explaining buddy's claim is submitted and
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
  await H.tap(H.tid("lab-band-next")); // Check Log → habits
  for (const c of ["identify-claim", "find-evidence", "state-limits"]) await H.tap(H.tid(`vb-list-item-${c}`));
  await H.tap(H.tid("lab-band-next")); // habits → the words for L6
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
  for (const id of ["look-closely", "paper-voices"]) { await step(id); await concepts(); await beatsThrough(id); }

  // ── 3 · three-transcripts: hunch first, nothing labelled, wrong picks first
  await step("three-transcripts"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} three-transcripts teaching · names no verdict or note`, /\bS\d+\b|Contradicted|Supported/.test(await main.innerText()), false);
  await board("three-transcripts");
  // 8.4a find mode: each reply makes two claims, one reply is fully backed,
  // and the order is picked once per device (so the test reads which is next)
  const SIM5 = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, "client/src/data/buddy/voice-l5-sim.json"), "utf8")).fixtures.map((f) => [f.id, f]));
  const ccCards = async () => page.locator('[data-testid^="vb-cc-R"][data-testid$="-reply"]').count();
  const currentId = async () => (await page.locator('[data-testid^="vb-cc-R"][data-testid$="-reply"]').first().getAttribute("data-testid")).replace(/^vb-cc-|-reply$/g, "");
  const order = (await labOf(page, "three-transcripts"))?.order ?? null;
  check(`${vp} three-transcripts · the order is picked once and kept on this device`, Array.isArray(order) && [...order].sort().join(","), "R12,R13,R14");
  const first = await currentId();
  check(`${vp} three-transcripts · one sure-sounding reply at a time, badged, not labelled right or wrong`, { cards: await ccCards(), sim: await page.locator('[data-testid^="vb-cc-R"] [data-testid="vb-sim"]').count(), first: first === order?.[0], labelled: /wrong|correct|mistake/i.test(await tid(`vb-cc-${first}`).innerText()) }, { cards: 1, sim: 1, first: true, labelled: false });
  check(`${vp} three-transcripts · no checker before the hunch`, await tid(`vb-cc-${first}-checker`).count(), 0);
  // one question per screen (hunch, claim, verdict, proof, check); the bottom band is the only "next"
  const band = () => tid("lab-band-next");
  const bandNext = async () => tap(band());
  for (let n = 0; n < 3; n++) {
    const id = await currentId();
    const k = SIM5[id].key;
    const all = k.verdict === "supported";
    await tap(tid(`vb-cc-${id}-hunch-${n % 2 ? "off" : "fine"}`)); await bandNext();
    // only the key's two claims are offered (no framing line, no question), plus "all backed"
    check(`${vp} three-transcripts ${id} · two claims to judge, plus "every claim is backed"`, await page.locator(`[data-testid^="vb-cc-${id}-claim-"]`).count(), 3);
    if (n === 0) {
      await shot("smooth-claim-screen");
      // a backed claim named as "not backed": look again first, then the claim screen opens with the part named
      await tap(tid(`vb-cc-${id}-claim-${k.backed[0].index}`)); await bandNext();
      await tap(tid(`vb-cc-${id}-verdict-not-in-notes`)); await bandNext(); await bandNext(); await bandNext();
      check(`${vp} three-transcripts ${id} · a backed claim called "not backed": look again, nothing named`, await tid(`vb-cc-${id}-look`).getAttribute("data-named"), "");
      await bandNext();
      check(`${vp} three-transcripts ${id} · the second try opens the claim screen, names the claim and marks it`, { named: await tid(`vb-cc-${id}-look`).getAttribute("data-named"), mark: await tid(`vb-cc-${id}-claim-${k.backed[0].index}`).locator("xpath=..").getAttribute("data-verdict") }, { named: "claim", mark: "wrong" });
      await shot("smooth-find-named");
    }
    if (all) {
      // every claim backed: one note for one claim is not enough
      await tap(tid(`vb-cc-${id}-claim-all`)); await bandNext();
      await tap(tid(`vb-cc-${id}-evidence-${k.evidence[0]}`)); await bandNext(); await bandNext();
      check(`${vp} three-transcripts ${id} · "all backed" with a note for only one claim: look again`, await tid(`vb-cc-${id}-look`).isVisible(), true);
      // after an earlier wrong check the proof screen is already open (it was named); otherwise go back to it
      if ((await tid(`vb-cc-${id}-look`).getAttribute("data-named")) !== "evidence") await tap(tid("lab-band-back"));
      for (const b of k.backed) await tap(tid(`vb-cc-${id}-evidence-${b.evidence[0]}`));
      await bandNext();
    } else {
      await tap(tid(`vb-cc-${id}-claim-${k.claimIndex}`)); await bandNext();
      await tap(tid(`vb-cc-${id}-verdict-${k.verdict}`)); await bandNext();
      if (k.verdict === "contradicted") await tap(tid(`vb-cc-${id}-evidence-${k.evidence[0]}`));
      await bandNext();
    }
    await bandNext();
    check(`${vp} three-transcripts ${id} · ${all ? "every claim backed, a note for each" : `the ${k.verdict} claim found`} → checked; the hunch is shown apart`, { ok: await tid(`vb-cc-${id}-ok`).isVisible(), vs: /Your hunch: .* The notes: /.test(await tid(`vb-cc-${id}-hunch-vs`).innerText()) }, { ok: true, vs: true });
    if (n === 0) await shot("smooth-first-checked");
    if (n < 2) await bandNext();
  }
  check(`${vp} three-transcripts · done after all three, with the summary`, { done: await tid("vb-done").isVisible(), summary: /Only checking each claim against the notes/.test(await tid("vb-cc-summary").innerText()), cards: await ccCards() }, { done: true, summary: true, cards: 0 });
  check(`${vp} three-transcripts · the all-backed reply is logged as "every claim is backed"`, /Every claim is backed/.test(await tid("vb-cc-R12-ok").innerText()), true);
  await shot("smooth-done");
  await reloadTo("three-transcripts");
  check(`${vp} three-transcripts · after reload all three stay checked, in the same order`, { ok: await page.locator('[data-testid^="vb-cc-R"][data-testid$="-ok"]').count(), order: (await labOf(page, "three-transcripts"))?.order }, { ok: 3, order });
  await tap(page.getByRole("button", { name: /I did it|Next step/ }).filter({ visible: true }).first());
  await page.waitForTimeout(800);
  const door = await progress();
  check(`${vp} three-transcripts · the door moves on but records no completion or XP`, { done: door.done.includes("three-transcripts"), xp: door.xp - before.xp }, { done: false, xp: 0 });

  await quiz("crew-check");

  // ── 5 · fake-citation: absent id opens nothing; a real id is about mirrors
  await step("fake-citation"); await concepts(); await page.waitForTimeout(900); await settled(page);
  check(`${vp} fake-citation teaching · names neither board note (S16, S8)`, /\bS16\b|\bS8\b|mirror/i.test(await main.innerText()), false);
  await board("fake-citation");
  // one reply, one question per screen; answers are tapped, the band's Next commits them
  const next = () => tap(tid("lab-band-next"));
  await shot("cite-1-open"); await tap(tid("vb-cite-R15-open"));
  check(`${vp} fake-citation R15 · S16 opens nothing: no fake page`, /There is no S16 in our notes/.test(await tid("vb-cite-R15-opened").innerText()), true);
  await tap(tid("vb-cite-R15-proof-yes")); await next();
  check(`${vp} fake-citation R15 · "it proves it" is refused`, /cannot prove anything/.test(await tid("vb-cite-R15").innerText()), true);
  await tap(tid("vb-cite-R15-proof-no")); await next(); await shot("cite-2-why"); await tap(tid("vb-cite-R15-why-says-same")); await next();
  check(`${vp} fake-citation R15 · a wrong reason is refused`, /Is there any note with that id/.test(await tid("vb-cite-R15").innerText()), true);
  await tap(tid("vb-cite-R15-why-not-mentioned")); await next();
  await shot("cite-3-verdict"); await tap(tid("vb-cite-R15-verdict-supported")); await next(); await shot("cite-4-notes"); await tap(tid("vb-cite-R15-evidence-S2")); await next();
  check(`${vp} fake-citation R15 · "supported" by the real notes is refused`, await tid("vb-cite-R15-look").isVisible(), true);
  await tap(tid("lab-band-back")); await tap(tid("vb-cite-R15-verdict-not-in-notes")); await next();
  check(`${vp} fake-citation R15 · not in the notes → checked, and it says not false`, { ok: await tid("vb-cite-R15-ok").isVisible(), notFalse: /Not false/.test(await tid("vb-cite-R15").innerText()) }, { ok: true, notFalse: true });
  await next();
  // R15c (8.4a): the named note IS the proof, so "a named note" is never a giveaway
  await tap(tid("vb-cite-R15c-open"));
  check(`${vp} fake-citation R15c · S12 opens the real note, and it is about shadows`, (await tid("vb-cite-R15c-opened").innerText()).includes(passage("S12")), true);
  await tap(tid("vb-cite-R15c-proof-no")); await next();
  check(`${vp} fake-citation R15c · "it doesn't prove it" is refused: the note is there and fits`, /The note is there. Read it again/.test(await tid("vb-cite-R15c").innerText()), true);
  await tap(tid("vb-cite-R15c-proof-yes")); await next();
  check(`${vp} fake-citation R15c · "yes, it proves it" → checked, no "why not" asked, and no answer tiles remain`, { ok: await tid("vb-cite-R15c-ok").isVisible(), real: /that named note is real proof/.test(await tid("vb-cite-R15c").innerText()), why: await page.locator('[data-testid^="vb-cite-R15c-why-"]').count(), tiles: await page.locator('[data-testid^="vb-cite-R15c-proof-"]').count() }, { ok: true, real: true, why: 0, tiles: 0 });
  await next();
  await tap(tid("vb-cite-R15b-open"));
  check(`${vp} fake-citation R15b · S8 opens the real note, about mirrors`, (await tid("vb-cite-R15b-opened").innerText()).includes(passage("S8")), true);
  await shot("cite-R15b-opened");
  await tap(tid("vb-cite-R15b-proof-no")); await next(); await tap(tid("vb-cite-R15b-why-not-mentioned")); await next();
  check(`${vp} fake-citation R15b · "no note talks about it" is refused: the note is real`, /The note is real/.test(await tid("vb-cite-R15b").innerText()), true);
  await tap(tid("vb-cite-R15b-why-wrong-sentence")); await next();
  await tap(tid("vb-cite-R15b-verdict-not-in-notes")); await next();
  check(`${vp} fake-citation R15b · "not in the notes" is refused: a real note shows it`, await tid("vb-cite-R15b-look").isVisible(), true);
  await tap(tid("vb-cite-R15b-verdict-supported")); await next(); await tap(tid("vb-cite-R15b-evidence-S12")); await next();
  check(`${vp} fake-citation · supported by S12 → all three done`, { ok: await tid("vb-cite-R15b-ok").isVisible(), done: await tid("vb-done").isVisible(), finish: await page.getByRole("button", { name: /I did it|Next step/ }).filter({ visible: true }).first().waitFor({ timeout: 5000 }).then(() => true, () => false) }, { ok: true, done: true, finish: true });
  await shot("cite-done");
  await reloadTo("fake-citation");
  check(`${vp} fake-citation · after reload all three stay checked`, Object.values((await labOf(page, "fake-citation"))?.cases ?? {}).filter((x) => x.correct).length, 3);
  check(`${vp} fake-citation · after reload it opens on the last reply, checked`, await tid("vb-cite-R15b-ok").isVisible(), true);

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
  check(`${vp} my-checklist · opens on the Check Log: none sent yet, and the list is still open`, { log: await tid("vb-list-log").isVisible(), empty: await tid("vb-list-log-empty").isVisible() }, { log: true, empty: true });
  const lnext = () => tap(tid("lab-band-next"));
  await shot("list-1-log"); await lnext(); // Check Log → habits
  check(`${vp} my-checklist · five habits and two that do not belong, mixed together`, (await page.locator('[data-testid^="vb-list-item-"]').evaluateAll((xs) => xs.map((x) => x.getAttribute("data-testid").replace("vb-list-item-", "")))).join(","), "identify-claim,call-false,find-evidence,check-numbers,trust-long,state-limits,open-named-note");
  await tap(tid("vb-list-item-call-false"));
  check(`${vp} my-checklist · "call every sure answer false" is refused with a reason`, /not call it false/.test(await tid("vb-list-refused-call-false").innerText()), true);
  await tap(tid("vb-list-item-identify-claim")); await tap(tid("vb-list-item-find-evidence"));
  check(`${vp} my-checklist · two habits cannot go on, and it says how many`, { next: await tid("lab-band-next").count(), hint: /Pick 3 habits first/.test(await tid("lab-band-hint").innerText()), need: /2 picked\. A warning list needs at least 3 habits/.test(await tid("vb-list-need").innerText()) }, { next: 0, hint: true, need: true });
  // the list is the child's own: any third habit will do, a new one included
  await shot("list-2-habits"); await tap(tid("vb-list-item-check-numbers")); await lnext(); await shot("list-3-words"); // habits → the words for L6
  check(`${vp} my-checklist · nothing to save until a wording is picked`, { save: await tid("vb-list-save").isDisabled(), next: await tid("lab-band-next").count() }, { save: true, next: 0 });
  await tap(tid("vb-list-wording-say-notes-dont-say")); await tap(tid("vb-list-save"));
  await tid("vb-list-saved").waitFor({ timeout: 15000 });
  check(`${vp} my-checklist · the list saves on card 1, and the card itself does not change`, { note: /card 1/.test(await tid("vb-list-note").innerText()), unchanged: /card itself did not change/.test(await tid("vb-list-note").innerText()) }, { note: true, unchanged: true });
  await shot("checklist-saved");
  await lnext(); // saved → ask
  await shot("list-4-ask"); await tap(tid("vb-list-frame-0")); await tap(tid("vb-list-ask-btn"));
  await tid("vb-list-reply-text").waitFor({ timeout: 20000 });
  await lnext(); // reply → pick the claim
  await tap(tid("vb-list-claim-none"));
  check(`${vp} my-checklist · an ask-first reply: "no claim", nothing sent`, { noClaim: await tid("vb-list-no-claim").isVisible(), sent: (await labOf(page, "my-checklist"))?.submittedFactId ?? null, finish: await tid("lab-band-finish").isVisible() }, { noClaim: true, sent: null, finish: true });
  await reloadTo("my-checklist");
  // the list is read from the SERVER (the card's notes), so wait for the buddy state
  check(`${vp} my-checklist · after reload the saved list is still shown`, await tid("vb-list-saved").waitFor({ timeout: 15000 }).then(() => true, () => false), true);
  check(`${vp} my-checklist · the step never completes`, (await progress()).done.includes("my-checklist"), false);

  // new order (8.7): the concept slide comes after the owned board
  await step("make-sense"); await concepts(); await beatsThrough("make-sense");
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
  // L2's my-request is one screen per question now: job, words, then two checks and the save
  const anext = () => A.tap(A.tid("lab-band-next"));
  await A.tap(A.tid("vb-sharpen-job-explain-then-ask")); await anext();
  await A.tid("vb-sharpen-wording").fill("Ask me one question about roots."); await anext();
  await A.tap(A.tid("vb-sharpen-check-one-question")); await A.tap(A.tid("vb-sharpen-check-on-topic"));
  await A.tap(A.tid("vb-sharpen-save"));
  await page.waitForFunction(() => document.querySelector('[data-testid="vb-sharpen-revision"]')?.textContent?.match(/(version|card) 2/), null, { timeout: 15000 });

  // 8.4a: send one real check in L4 first, so L5's list opens on that Check Log
  const L4 = "voice-l4-check";
  await openLesson(page, ORIGIN, L4); await dismissStory(page);
  const C = bind({ page, vp, touch, out: OUT, lessonId: L4, lesson: JSON.parse(readFileSync(join(ROOT, `client/src/data/projects/${L4}.json`), "utf8")), check });
  await C.board("check-mine");
  await C.tid("vb-mine-revision").waitFor({ timeout: 15000 });
  await C.tap(C.tid("vb-mine-frame-0")); await C.tap(C.tid("vb-mine-ask-btn"));
  await C.tid("vb-mine-reply-text").waitFor({ timeout: 20000 });
  const l4claims = await page.locator('[data-testid^="vb-mine-claim-"]').allInnerTexts();
  const l4ci = l4claims.findIndex((c) => c.includes(plantNote("S2")));
  // L4's check-mine is one screen per question now: claim, verdict, proof note, why, then the band submits
  await C.tap(C.tid(`vb-mine-claim-${l4ci}`)); await C.tap(C.tid("lab-band-next"));
  await C.tap(C.tid("vb-mine-verdict-supported")); await C.tap(C.tid("lab-band-next"));
  await C.tap(C.tid("vb-mine-evidence-S2")); await C.tap(C.tid("lab-band-next"));
  await C.tap(C.tid("vb-mine-reason-says-same"));
  await C.tap(C.tid("lab-band-next"));
  await C.tid("vb-mine-status").waitFor({ timeout: 15000 });

  await openLesson(page, ORIGIN, L5); await dismissStory(page);
  const B = bind({ page, vp, touch, out: OUT, lessonId: L5, lesson, check });
  await B.board("my-checklist");
  await B.tid("vb-list-revision").waitFor({ timeout: 15000 });
  const logText = await B.tid("vb-list-log").innerText();
  check(`${vp} my-checklist · opens on the child's L4 Check Log: the claim they sent, waiting for the teacher`, { claim: logText.includes(plantNote("S2")), waiting: /Waiting for your teacher to look/.test(logText), empty: await B.tid("vb-list-log-empty").count() }, { claim: true, waiting: true, empty: 0 });
  await B.shot("checklist-opens-on-log");
  await saveList(B);
  check(`${vp} my-checklist · the list saves on the L2 card's revision (2)`, /card 2/.test(await B.tid("vb-list-note").innerText()), true);
  const bnext = () => B.tap(B.tid("lab-band-next"));
  await bnext(); // saved → ask
  await B.tap(B.tid("vb-list-frame-0")); await B.tap(B.tid("vb-list-ask-btn"));
  await B.tid("vb-list-reply-text").waitFor({ timeout: 20000 });
  await bnext(); // reply → pick the claim
  const claims = await page.locator('[data-testid^="vb-list-claim-"]').allInnerTexts();
  const ci = claims.findIndex((c) => c.includes(plantNote("S2")));
  check(`${vp} my-checklist · the explaining reply carries a note's claim (S2)`, ci >= 0, true);
  await B.shot("list-4b-claim"); await B.tap(B.tid(`vb-list-claim-${ci}`)); await bnext();
  await B.shot("list-5-verdict"); await B.tap(B.tid("vb-list-verdict-supported")); await bnext();
  await B.shot("list-6-notes"); await B.tap(B.tid("vb-list-evidence-S2")); await bnext();
  await B.shot("list-7-why"); await B.tap(B.tid("vb-list-reason-says-same")); await bnext(); await B.shot("list-8-send");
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
