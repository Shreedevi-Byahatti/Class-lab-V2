/**
 * The native quiz's scored attempt is the child's FIRST SUBMITTED choice
 * (rubric 22, assessment gate). Three layers, each on real code:
 *   1. the saved answer keeps `first` through a retry and a revisit;
 *   2. the teacher's review takes the first try from the event stream and
 *      reports a missing one instead of guessing;
 *   3. the Grade 1 confirm route: a tap only selects, Check submits, the key
 *      stays hidden until the retry is spent, and the saved first try is the
 *      submitted choice, not the slipped tap.
 * Run: `node --import tsx --test`. No network.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installDom } from "./testDom.mjs";

installDom("https://offline.invalid/projects");
(globalThis as { CustomEvent?: unknown }).CustomEvent = window.CustomEvent;
const SRC = new URL("../", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s, c, n) { return n(s.startsWith("@/") ? ${JSON.stringify(SRC)} + s.slice(2) : s, c); }`)}`);
// ConceptBeats' asset lists use Vite's `import.meta.glob`, and its Blockly
// import registers a stylesheet at load; node has neither, and neither
// matters to a quiz question.
register(`data:text/javascript,${encodeURIComponent(`export async function load(u, c, n) { const o = await n(u, c); if (o.source == null || !u.includes("/client/src/")) return o; const s = typeof o.source === "string" ? o.source : new TextDecoder().decode(o.source); return { ...o, source: s.replace(/import\\.meta\\.glob\\b/g, "((..._a) => ({}))").replace(/Blockly\\.Css\\.register\\(/g, "Blockly.Css?.register?.(") }; }`)}`);

const { withSubmission, saveQuizAnswer, getQuizAnswer } = await import("./quizProgress");
const { answersForStep, quizRowNote, legacyRowNote, FIRST_TRY_LESSONS } = await import("../components/rooms/PeekWorkViews");

test("release scope: only the new paid lesson scores the first try; every other lesson keeps the review copy teachers know", () => {
  assert.deepEqual([...FIRST_TRY_LESSONS], ["doodle-l1-name-check"]);
  // the exact lines every other lesson showed before this release
  assert.equal(legacyRowNote({ correct: true, attempt: 1 }), "Right on the first try");
  assert.equal(legacyRowNote({ correct: true, attempt: 2 }), "Got it on try 2");
  assert.equal(legacyRowNote({ correct: false, attempt: 2 }), "Wrong on try 2");
  assert.equal(legacyRowNote({ correct: false, revealed: true, attempt: 2 }), "Answer was revealed");
});

const ans = (picked: number, correct: boolean, attempts: number, revealed = false) =>
  ({ picked, correct, attempts, revealed, awarded: false, label: `opt${picked}` });

test("first submitted answer survives the retry; tries keep the order", () => {
  const a = withSubmission(null, ans(2, false, 1), 10);
  const b = withSubmission(a, ans(0, true, 2), 20);
  assert.deepEqual(b.first, { picked: 2, correct: false, at: 10, label: "opt2" });
  assert.equal(b.picked, 0, "picked is still the LAST pick, for the gate and the revisit");
  assert.deepEqual(b.tries?.map((t) => [t.picked, t.correct]), [[2, false], [0, true]]);
});

test("an answer saved before `first` existed is never back-filled with a guess", () => {
  const legacy = ans(0, true, 2); // no first, no tries: an old client's row
  const next = withSubmission(legacy, ans(0, true, 2), 30);
  assert.equal(next.first, undefined);
});

test("a first-ever save that is not try 1 does not invent a first try", () => {
  assert.equal(withSubmission(null, ans(1, true, 2), 5).first, undefined);
});

test("tries are capped, and the first try is kept past the cap", () => {
  let s = withSubmission(null, ans(1, false, 1), 0);
  for (let i = 1; i < 20; i++) s = withSubmission(s, ans(i % 3, false, 2), i);
  assert.equal(s.tries?.length, 6);
  assert.equal(s.first?.picked, 1);
});

test("the single write path stores the merge in localStorage", () => {
  const key = "p::t::0";
  saveQuizAnswer(key, ans(2, false, 1));
  saveQuizAnswer(key, ans(1, true, 2));
  const saved = getQuizAnswer(key)!;
  assert.equal(saved.first?.picked, 2);
  assert.equal(saved.picked, 1);
});

const ev = (beatIndex: number, attempt: number, correct: boolean, optionLabel: string) =>
  ({ payload: { projectId: "L", taskId: "q", beatIndex, attempt, correct, optionLabel } });

test("teacher review: first try is the earliest try-1 event; final is the last", () => {
  const got = answersForStep([ev(0, 1, false, "Magic"), ev(0, 2, true, "People"), ev(1, 1, true, "Cards")], "L", "q");
  assert.deepEqual(got.map((a) => [a.beatIndex, a.firstTry, a.correct, a.submissions]), [
    [0, { correct: false, optionLabel: "Magic" }, true, 2],
    [1, { correct: true, optionLabel: "Cards" }, true, 1],
  ]);
});

test("teacher review: a lost try-1 event reads as missing, never as right", () => {
  const got = answersForStep([ev(0, 2, true, "People")], "L", "q");
  assert.equal(got[0].firstTry, null);
  assert.equal(got[0].correct, true);
  assert.equal(quizRowNote(got[0]), "First try not received · got it on try 2");
});

// Review findings (critic pass on ec4a0158), each pinned:
const evq = (beatIndex: number, attempt: number, correct: boolean, optionLabel: string, question: string, revision?: string, revealed = false) =>
  ({ payload: { projectId: "L", taskId: "q", beatIndex, attempt, correct, optionLabel, question, revealed, ...(revision ? { revision } : {}) } });

test("P1-1: a revised step's OLD question never becomes the new question's first try", () => {
  const got = answersForStep([evq(0, 1, false, "OLD wrong", "Old question?"), evq(0, 1, true, "NEW right", "New question?", "rev-2")], "L", "q");
  assert.equal(got.length, 1);
  assert.deepEqual([got[0].question, got[0].optionLabel, got[0].firstTry], ["New question?", "NEW right", { correct: true, optionLabel: "NEW right" }]);
});

test("P2-3: try 2 arriving before its try 1 (independent posts) keeps try 1 as the first and the later try as final", () => {
  const got = answersForStep([evq(0, 2, true, "People", "Q?"), evq(0, 1, false, "Magic", "Q?")], "L", "q");
  assert.deepEqual(got[0].firstTry, { correct: false, optionLabel: "Magic" });
  assert.deepEqual([got[0].optionLabel, got[0].correct, got[0].attempt], ["People", true, 2]);
  assert.equal(quizRowNote(got[0]), "First try: Magic ✗ · got it on try 2");
});

test("P2-4: a retake (Refresh / second device) keeps the first sitting's score and says it was retaken; rows never contradict", () => {
  const refresh = answersForStep([evq(0, 1, false, "Magic", "Q?"), evq(0, 2, true, "People", "Q?"), evq(0, 1, true, "People", "Q?")], "L", "q");
  assert.equal(quizRowNote(refresh[0]), "First try: Magic ✗ · taken again once, last: right on try 1");
  const device2 = answersForStep([evq(0, 1, true, "People", "Q?"), evq(0, 1, false, "Magic", "Q?"), evq(0, 2, false, "Cards", "Q?", undefined, true)], "L", "q");
  assert.equal(device2[0].correct, false);
  assert.equal(quizRowNote(device2[0]), "Right on the first try · taken again once, last: answer shown on try 2");
});

test("P2-4: the same event from the snapshot and the live append counts once", () => {
  const e = evq(0, 1, false, "Magic", "Q?");
  const got = answersForStep([e, e, evq(0, 2, true, "People", "Q?")], "L", "q");
  assert.equal(got[0].submissions, 2);
  assert.equal(got[0].retakes, 0);
});

// 3. The rendered QuestionPanel on the Grade 1 confirm route.
const React = await import("react");
(globalThis as { React?: unknown }).React = React;
const { createElement, act } = React;
const { createRoot } = await import("react-dom/client");
const { QuestionPanel } = await import("../components/concepts/ConceptBeats");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const beat = {
  caption: "Who named the cards?",
  submit: "confirm",
  readAloud: true,
  options: [
    { label: "People", correct: true },
    { label: "The guest", image: "/tiny/doodle/diagrams/l1n-guest.svg" },
    { label: "Concy" },
  ],
};

test("confirm route: tap selects, Check submits; first SUBMITTED choice is recorded; key hidden until retry spent", () => {
  const calls: [number, boolean, number, boolean][] = [];
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  const render = () => act(() => root.render(createElement(QuestionPanel, {
    beat: beat as never, beatIndex: 0, saved: null, projectId: "L",
    onAnswer: (_b: number, i: number, c: boolean, a: number, r: boolean) => { calls.push([i, c, a, r]); },
    onResolved: () => {},
  })));
  render();
  const opt = (label: string) => [...el.querySelectorAll("button")].find((b) => b.textContent?.includes(label) && !b.dataset.readAloud)!;
  const check = () => el.querySelector<HTMLButtonElement>("[data-quiz-check]")!;
  const click = (b: Element) => act(() => { (b as HTMLButtonElement).dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });

  assert.ok(check().disabled, "Check is disabled until something is selected");
  click(opt("Concy"));           // slipped finger
  click(opt("The guest"));       // the child's real choice
  assert.equal(calls.length, 0, "selecting submits nothing");
  assert.equal(opt("The guest").getAttribute("aria-pressed"), "true");
  click(check());
  assert.deepEqual(calls, [[1, false, 1, false]], "the submitted choice is try 1, wrong, not revealed");
  assert.ok(!el.textContent?.includes("✅"), "the key is not shown after the first wrong try");
  click(opt("People"));
  click(check());
  assert.deepEqual(calls[1], [0, true, 2, false]);
  assert.ok(el.querySelector('img[alt="The guest"]'), "a picture option renders its image");
  assert.equal(el.querySelectorAll("[data-read-aloud]").length, 0, "no speaker where the browser has no voice");
  act(() => root.unmount());
});

test("P2-5: confirm route: the option already marked ✗ cannot be re-armed, so Check never resubmits a known-wrong answer", () => {
  const calls: unknown[][] = [];
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(QuestionPanel, { beat: beat as never, beatIndex: 2, saved: null, projectId: "L5",
    onAnswer: (...a: unknown[]) => { calls.push(a); }, onResolved: () => {} })));
  const opt = (label: string) => [...el.querySelectorAll("button")].find((b) => b.textContent?.includes(label) && !b.dataset.readAloud)!;
  const check = () => el.querySelector<HTMLButtonElement>("[data-quiz-check]")!;
  const click = (b: Element) => act(() => { (b as HTMLButtonElement).dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  click(opt("Concy")); click(check());           // try 1, wrong: Concy is now ✗
  click(opt("The guest"));                         // arm another option…
  click(opt("Concy"));                             // …then tap the ✗ one
  assert.equal(opt("The guest").getAttribute("aria-pressed"), "true", "the ✗ tap did not steal the selection");
  click(check());
  assert.equal(calls.length, 2);
  assert.equal(calls[1][1], 1, "try 2 is the option the child armed, not the known-wrong one");
  act(() => root.unmount());
});

test("P1-2: the player's question on the next step starts clean (no carried ✗/✅, no carried reveal)", async () => {
  const { ConceptBeatsPlayer } = await import("../components/concepts/ConceptBeats");
  const A = [{ caption: "Step A question?", options: [{ label: "A-zero", correct: true }, { label: "A-one" }, { label: "A-two" }] }];
  const B = [{ caption: "Step B question?", options: [{ label: "B-zero", correct: true }, { label: "B-one" }, { label: "B-two" }] }];
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  const show = (beats: unknown, taskId: string) => act(() => root.render(createElement(ConceptBeatsPlayer as never, { beats, projectId: "P12", taskId, onFinish: () => {} })));
  const btn = (t: string) => [...el.querySelectorAll("button")].find((b) => b.textContent?.includes(t))!;
  show(A, "stepA");
  act(() => { btn("A-zero").dispatchEvent(new window.MouseEvent("click", { bubbles: true })); }); // right on A
  show(B, "stepB");
  const marks = [...el.querySelectorAll("button")].filter((b) => /B-/.test(b.textContent ?? "")).map((b) => b.textContent ?? "");
  assert.ok(marks.every((m) => m.startsWith("○")), `step B renders unanswered: ${JSON.stringify(marks)}`);
  act(() => { btn("B-two").dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  const saved = getQuizAnswer("P12::stepB::0")!;
  assert.deepEqual([saved.attempts, saved.revealed, saved.first?.picked], [1, false, 2], "B's first tap is B's try 1");
  act(() => root.unmount());
});

test("read-aloud: with a browser voice, the question and each option are spoken, without submitting", () => {
  const spoken: string[] = [];
  (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = class { text: string; rate = 1; constructor(t: string) { this.text = t; } };
  (window as unknown as { speechSynthesis: unknown }).speechSynthesis = { cancel() {}, speak(u: { text: string }) { spoken.push(u.text); }, getVoices: () => [{ name: "test voice" }], addEventListener() {}, removeEventListener() {} };
  const calls: unknown[] = [];
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(QuestionPanel, { beat: { ...beat, caption: "Who **named** the cards?" } as never, beatIndex: 1, saved: null, projectId: "L", onAnswer: (...a: unknown[]) => { calls.push(a); }, onResolved: () => {} })));
  const speakers = [...el.querySelectorAll<HTMLButtonElement>("[data-read-aloud]")];
  assert.equal(speakers.length, 4, "one for the question, one per option");
  for (const b of speakers) act(() => { b.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
  assert.equal(spoken[0], "Who named the cards?", "markdown marks are not read out");
  assert.deepEqual(spoken.slice(1).sort(), ["Concy", "People", "The guest"]);
  assert.equal(calls.length, 0, "listening is not answering");
  act(() => root.unmount());
});

test("P2-9: the speech API without any voice shows no 🔊 (a silent button is worse than none)", () => {
  (window as unknown as { speechSynthesis: unknown }).speechSynthesis = { cancel() {}, speak() {}, getVoices: () => [], addEventListener() {}, removeEventListener() {} };
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(QuestionPanel, { beat: beat as never, beatIndex: 3, saved: null, projectId: "L9", onAnswer: () => {}, onResolved: () => {} })));
  assert.equal(el.querySelectorAll("[data-read-aloud]").length, 0);
  act(() => root.unmount());
});

after(() => { /* jsdom window stays for the process; nothing to close */ });
