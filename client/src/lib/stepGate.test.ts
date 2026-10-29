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

test("going back is always allowed; unknown ids are refused", () => {
  assert.equal(canOpenStep(tasks, "story", none, none), true);
  assert.equal(canOpenStep(tasks, "nope", none, none), false);
});
