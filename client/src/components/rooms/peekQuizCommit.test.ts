/**
 * The teacher's quiz review must never show a prediction (a commit beat) as a
 * wrong answer: the client sends it with `commit: true` and no right answer.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { answersForStep } from "./PeekWorkViews.tsx";

test("a commit beat's pick is left out of the quiz review; graded answers stay", () => {
  const events = [
    { payload: { projectId: "doodle-l1-name-check", taskId: "first-check", beatIndex: 0, commit: true, correct: false, optionLabel: "Circle card 2" } },
    { payload: { projectId: "doodle-l1-name-check", taskId: "first-check", beatIndex: 1, correct: false, attempt: 1, optionLabel: "Magic" } },
    { payload: { projectId: "doodle-l1-name-check", taskId: "first-check", beatIndex: 1, correct: true, attempt: 2, optionLabel: "People" } },
  ];
  const got = answersForStep(events, "doodle-l1-name-check", "first-check");
  assert.deepEqual(got.map((a) => [a.beatIndex, a.correct, a.attempt]), [[1, true, 2]]);
});
