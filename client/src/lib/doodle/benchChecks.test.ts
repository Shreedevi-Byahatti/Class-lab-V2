/** The bench's look-again and summary rules, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { assertedGroup, demoCheckContradicts, demoSummary, testCheckContradicts } from "./benchChecks";

const circle = { id: "c1", classId: "circle" };
const triangle = { id: "t1", classId: "triangle" };
const oval = { id: "o1", classId: "circle", tag: "ambiguous" };

test("demo: 'did not match' on a RIGHT guess contradicts a clear card", () => {
  assert.equal(demoCheckContradicts("not-what-i-drew", "circle", circle), true);
});
test("demo: 'it matched' on a WRONG guess contradicts a clear card", () => {
  assert.equal(demoCheckContradicts("matches", "triangle", circle), true);
});
test("demo: an honest check never gets a look-again", () => {
  assert.equal(demoCheckContradicts("matches", "circle", circle), false);
  assert.equal(demoCheckContradicts("not-what-i-drew", "circle", triangle), false);
});
test("demo: 'not sure' and tricky cards never contradict", () => {
  assert.equal(demoCheckContradicts("unclear", "triangle", circle), false);
  assert.equal(demoCheckContradicts("matches", "triangle", oval), false);
  assert.equal(demoCheckContradicts("not-what-i-drew", "circle", oval), false);
});

test("demo summary reports the learner, not the child's taps (the 'matched 0' bug)", () => {
  // the L1 tray: circle, triangle, a tricky oval; the learner got the clear two right
  const line = demoSummary([circle, triangle, oval], ["circle", "triangle", "triangle"]);
  assert.equal(line, "You tried 3 new drawings. In these tries it matched 2 of the 2 clear ones. One was tricky, so not sure was a fair answer. People still need to check.");
});
test("demo summary counts a wrong guess as not matched", () => {
  assert.match(demoSummary([circle, triangle], ["triangle", "triangle"]), /matched 1 of the 2 clear ones\. People still need to check\.$/);
});

test("test pad: what the child's check says the drawing is", () => {
  assert.equal(assertedGroup("use", "circle"), "circle");
  assert.equal(assertedGroup("relabel", "circle", "triangle"), "triangle");
  assert.equal(assertedGroup("neither", "circle"), "outside");
});
test("test pad: a cloud accepted as a circle contradicts 'Draw a cloud'", () => {
  assert.equal(testCheckContradicts("use", "circle", undefined, "outside"), true);
  assert.equal(testCheckContradicts("neither", "circle", undefined, "outside"), false);
});
test("test pad: saying the triangle prompt was a circle contradicts it", () => {
  assert.equal(testCheckContradicts("use", "circle", undefined, "triangle"), true);
  assert.equal(testCheckContradicts("relabel", "circle", "triangle", "triangle"), false);
  assert.equal(testCheckContradicts("use", "triangle", undefined, "triangle"), false);
});
test("test pad: no expectation, no look-again", () => {
  assert.equal(testCheckContradicts("use", "circle", undefined, undefined), false);
  assert.equal(testCheckContradicts("neither", "circle", undefined, undefined), false);
});
