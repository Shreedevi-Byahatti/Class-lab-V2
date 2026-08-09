// Unit tests for the admin-gate decision (P1.2). Pure logic, Node's built-in
// runner (node --import tsx --test), same as whatsnew.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { classroomCreateGate } from "./rooms.logic.js";

test("demo creation is never gated (the normal teacher flow)", () => {
  assert.deepEqual(classroomCreateGate("demo", false, true), { warn: false, block: false });
  assert.deepEqual(classroomCreateGate("demo", false, false), { warn: false, block: false });
});

test("an admin may create a classroom", () => {
  assert.deepEqual(classroomCreateGate("classroom", true, true), { warn: false, block: false });
  assert.deepEqual(classroomCreateGate("classroom", true, false), { warn: false, block: false });
});

test("non-admin classroom, flag OFF → warn only (seeded state today)", () => {
  assert.deepEqual(classroomCreateGate("classroom", false, false), { warn: true, block: false });
});

test("non-admin classroom, flag ON → warn AND block (403)", () => {
  assert.deepEqual(classroomCreateGate("classroom", false, true), { warn: true, block: true });
});
