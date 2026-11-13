import { test } from "node:test";
import assert from "node:assert/strict";
import { studentCanOpenModule, studentPlayable, type StudentInfo } from "./studentSession";

const base: StudentInfo = { id: "s1", name: "Ava", classId: "c1", projectId: "doodle-l1-meet-ai" };
const ttm = ["doodle-l1-meet-ai", "doodle-l2-make-examples", "doodle-l3-how-it-answers"];

test("a paid student opens the module holding a lesson their class unlocked", () => {
  const info = { ...base, type: "paid" as const, projectId: "", unlocked: ["doodle-l2-make-examples"] };
  assert.equal(studentCanOpenModule(info, ttm), true);
});

test("the room's own lesson counts as theirs", () => {
  assert.equal(studentCanOpenModule({ ...base, type: "paid", unlocked: [] }, ttm), true);
});

test("a paid student cannot open another module", () => {
  const info = { ...base, type: "paid" as const, unlocked: ["doodle-l1-meet-ai"] };
  assert.equal(studentCanOpenModule(info, ["tiny-l1-signal", "tiny-l2-kitchen"]), false);
});

test("demo students and no session stay teacher-only", () => {
  assert.equal(studentCanOpenModule({ ...base, type: "demo", unlocked: ttm }, ttm), false);
  assert.equal(studentCanOpenModule({ ...base, unlocked: ttm }, ttm), false);
  assert.equal(studentCanOpenModule(null, ttm), false);
});

test("playable = unlocked plus the room's lesson, no empty ids", () => {
  const p = studentPlayable({ ...base, type: "paid", projectId: "", unlocked: ["a"] });
  assert.deepEqual([...p], ["a"]);
});
