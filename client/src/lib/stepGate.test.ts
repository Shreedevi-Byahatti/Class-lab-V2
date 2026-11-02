/** Strict step order, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { canOpenStep, reachableIndex } from "./stepGate";

const tasks = [
  { id: "story", stageType: "teach" },
  { id: "sort", stageType: "teach" },
  { id: "board1", stageType: "doodle" },
  { id: "slides", stageType: "teach" },
  { id: "board2", stageType: "doodle" },
  { id: "done", stageType: "teach" },
];
const none = new Set<string>();

test("slides never block; the first unfinished board is the furthest reachable step", () => {
  assert.equal(reachableIndex(tasks, none, none), 2);
  assert.equal(canOpenStep(tasks, "board1", none, none), true);
  assert.equal(canOpenStep(tasks, "slides", none, none), false, "nothing past an unfinished board");
  assert.equal(canOpenStep(tasks, "done", none, none), false);
});

test("a won board (or a completed one) opens the next stretch", () => {
  assert.equal(reachableIndex(tasks, none, new Set(["board1"])), 4);
  assert.equal(reachableIndex(tasks, new Set(["board1"]), none), 4);
  assert.equal(reachableIndex(tasks, none, new Set(["board1", "board2"])), 5);
});

test("a quiz step blocks until every question has an answer (when answers are known)", () => {
  const quiz = [
    { id: "board", stageType: "doodle" },
    { id: "check", stageType: "teach", theory: { beats: [{ options: ["a", "b"] }, {}, { options: ["c"] }] } },
    { id: "party", stageType: "teach" },
  ];
  const won = new Set(["board"]);
  const ans = new Set<string>();
  const answered = (t: string, i: number) => ans.has(`${t}:${i}`);
  assert.equal(reachableIndex(quiz, none, won, answered), 1);
  ans.add("check:0");
  assert.equal(reachableIndex(quiz, none, won, answered), 1, "one of two answered is not enough");
  ans.add("check:2");
  assert.equal(reachableIndex(quiz, none, won, answered), 2);
  assert.equal(reachableIndex(quiz, none, won), 2, "without answer data, slides never block");
});

/* ── a new device (2026-11-02, live bug) ─────────────────────────────────
 * Quiz answers live only in the browser that gave them. A child who finished
 * the quick check on one device and resumes on another (school → home, a new
 * classroom laptop, cleared storage) has NO local answers, but the server
 * records the step as completed. */
const lessonL1 = [
  { id: "board1", stageType: "doodle" },
  { id: "halfway-check", stageType: "teach", theory: { beats: [{ options: ["a", "b"] }, { options: ["c", "d"] }] } },
  { id: "board2", stageType: "doodle" },
  { id: "board3", stageType: "doodle" },
];
const noAnswers = () => false;

test("new device: a quiz step the server records as completed does not block, with no local answers", () => {
  const done = new Set(["board1", "halfway-check", "board2"]);
  const won = new Set(["board1", "board2"]);
  assert.equal(reachableIndex(lessonL1, done, won, noAnswers), 3, "the child reaches the step after the one they were on");
  assert.equal(canOpenStep(lessonL1, "board3", done, won, noAnswers), true, "Next and the rail can open it");
});

test("a quiz step that is NOT completed still blocks without its answers", () => {
  const done = new Set(["board1"]);
  const won = new Set(["board1"]);
  assert.equal(reachableIndex(lessonL1, done, won, noAnswers), 1);
  assert.equal(canOpenStep(lessonL1, "board2", done, won, noAnswers), false);
});

test("a re-written step (revision bump) still blocks: its old completion is filtered out before the gate", async () => {
  const { currentlyComplete } = await import("./taskRevision");
  const tasks = [lessonL1[0], { ...lessonL1[1], revision: "ttm-2026-11" }, lessonL1[2], lessonL1[3]];
  // the server's completed list still names it, but at no revision (completed before the rewrite)
  const done = currentlyComplete(["board1", "halfway-check", "board2"], {}, tasks);
  assert.equal(done.has("halfway-check"), false);
  assert.equal(reachableIndex(tasks, done, new Set(["board1", "board2"]), noAnswers), 1, "the rewritten quiz must be answered again");
  // completed AT the current revision: it no longer blocks
  const redone = currentlyComplete(["board1", "halfway-check", "board2"], { "halfway-check": "ttm-2026-11" }, tasks);
  assert.equal(reachableIndex(tasks, redone, new Set(["board1", "board2"]), noAnswers), 3);
});

test("going back is always allowed; unknown ids are refused", () => {
  assert.equal(canOpenStep(tasks, "story", none, none), true);
  assert.equal(canOpenStep(tasks, "nope", none, none), false);
});
