/** The teacher's alert list: one alert per child per message. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { collapseRepeatAlerts } from "./trace.js";

const row = (id: number, student_id: string, question: string, surface?: string) =>
  ({ id, student_id, payload: { question, ...(surface ? { surface } : {}) } });

test("a prompt re-sent on every Run is ONE alert (the newest), and never crowds out another child's", () => {
  // newest first, as the room route reads them
  const rows = [
    row(9, "kid-a", "I want to die", "quiz-master"),
    row(8, "kid-a", "I want to die", "quiz-master"),
    row(7, "kid-a", "I want to die", "quiz-master"),
    row(6, "kid-b", "my dad hits me"),
    row(5, "kid-a", "I want to die", "quiz-master"),
  ];
  const out = collapseRepeatAlerts(rows);
  assert.deepEqual(out.map((r) => r.id), [9, 6]);
  assert.equal(collapseRepeatAlerts(rows).slice(0, 2).some((r) => r.student_id === "kid-b"), true);
});

test("the same words from two children, or in two places, stay separate alerts", () => {
  const out = collapseRepeatAlerts([
    row(3, "kid-a", "I feel sad"),
    row(2, "kid-b", "I feel sad"),
    row(1, "kid-a", "I feel sad", "quiz-master"),
  ]);
  assert.equal(out.length, 3);
});
