/** A step's teacher record built from board parts, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeBoardPart, MAX_LINES, PART_MARK } from "./boardPart";

test("a first board writes its titled part", () => {
  assert.deepEqual(mergeBoardPart(undefined, "Ask the picture AI", ["Drawing 1: AI said Circle"]), [`${PART_MARK}Ask the picture AI`, "Drawing 1: AI said Circle"]);
});

test("re-noting a board replaces only its own part, in place", () => {
  let r = mergeBoardPart(undefined, "Ready for Teach?", ["Fixed 0 of 1 wrong name"]);
  r = mergeBoardPart(r, "Teach my picture AI", ["Pressed Teach"]);
  r = mergeBoardPart(r, "Ready for Teach?", ["Fixed 1 of 1 wrong name"]);
  assert.deepEqual(r, [`${PART_MARK}Ready for Teach?`, "Fixed 1 of 1 wrong name", `${PART_MARK}Teach my picture AI`, "Pressed Teach"]);
});

test("over the clamp, older parts go first and the part just noted survives whole", () => {
  const many = Array.from({ length: 8 }, (_, i) => `fact ${i}`);
  let r = mergeBoardPart(undefined, "A", many);
  r = mergeBoardPart(r, "B", many);
  assert.ok(r.length <= MAX_LINES);
  assert.equal(r[0], `${PART_MARK}B`);
  assert.deepEqual(r.slice(1), many);
});

test("a record from before parts keeps its lines and gains the new part", () => {
  assert.deepEqual(mergeBoardPart(["Named 4 of 4 pictures"], "Teach", ["Pressed Teach"]), ["Named 4 of 4 pictures", `${PART_MARK}Teach`, "Pressed Teach"]);
});

test("empty facts are dropped", () => {
  assert.deepEqual(mergeBoardPart(undefined, "X", ["a", "", "b"]), [`${PART_MARK}X`, "a", "b"]);
});
