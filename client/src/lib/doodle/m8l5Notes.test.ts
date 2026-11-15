/** Teacher-panel lines for the Lesson 5 boards (m8l5Notes.ts). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { afterNote, beforeNote, fixedNote, teachNote, whichNote } from "./m8l5Notes";

const clean = (lines: string[]) => {
  assert.ok(lines.length > 0 && lines.length <= 12, "1 to 12 lines");
  for (const l of lines) {
    assert.ok(l.length <= 160, `line too long: ${l}`);
    assert.ok(!/[—–]/.test(l), `dash in: ${l}`);
  }
  return lines;
};

test("which: mid-way (tapped A, then B, name not answered)", () => {
  const l = clean(whichNote({ aTaps: 1, pickedB: true, nameTries: [], nameRight: false }));
  assert.ok(l.some((x) => x.includes("right after 1 wrong try: 'A'")));
  assert.ok(l.some((x) => x.includes("Not answered yet")));
  assert.ok(!l.some((x) => x.startsWith("Finished")));
});
test("which: finished with a wrong name try", () => {
  const l = clean(whichNote({ aTaps: 0, pickedB: true, nameTries: ["No, any name is fine", "Yes: Triangle"], nameRight: true }));
  assert.ok(l.some((x) => x.includes("Does B need its right name too?: Yes: Triangle (right after 1 wrong try: 'No, any name is fine')")));
  assert.ok(l.some((x) => x.startsWith("Finished")));
});
test("which: nothing picked yet", () => {
  assert.ok(clean(whichNote({ aTaps: 0, pickedB: false, nameTries: [], nameRight: false })).some((x) => x.includes("Has not picked")));
});

test("before: mid-way (one marked wrong first, one asked)", () => {
  const l = clean(beforeNote({ picked: ["My tricky drawing", "Drawing 2", "Drawing 3"], testTries: 1, finished: false, rows: [
    { label: "My tricky drawing", truth: "Triangle", said: "Circle", marks: ["Right", "Wrong"], done: true },
    { label: "Drawing 2", truth: "Circle", said: "Circle", marks: [], done: false },
  ] }));
  assert.ok(l.some((x) => x.includes("Pressed Test 1 time")));
  assert.ok(l.some((x) => x.includes("Marked: Wrong (right after 1 wrong try: 'Right')")));
  assert.ok(l.some((x) => x.includes("not marked yet")));
});
test("before: finished", () => {
  const l = clean(beforeNote({ picked: ["A", "B", "C"], testTries: 0, finished: true, rows: [{ label: "A", truth: "Circle", said: "Circle", marks: ["Right"], done: true }] }));
  assert.ok(l[l.length - 1].startsWith("Finished"));
});

test("teach: mid-way (name wrong once, not right yet)", () => {
  const l = clean(teachNote({ shape: "Triangle", drawn: true, drawRejects: 0, nameTries: ["Circle"], nameRight: false, fitTries: [], fitRight: false, taught: false, examples: 0 }));
  assert.ok(l.some((x) => x.includes("not right yet, tried 'Circle'")));
});
test("teach: finished with a wrong fit try", () => {
  const l = clean(teachNote({ shape: "Triangle", drawn: true, drawRejects: 2, nameTries: ["Circle", "Triangle"], nameRight: true, fitTries: ["👎 Does not fit", "👍 Fits"], fitRight: true, taught: true, examples: 5 }));
  assert.ok(l[0].includes("Done tapped 2 times"));
  assert.ok(l.some((x) => x.includes("Does the name fit?: 👍 Fits (right after 1 wrong try")));
  assert.ok(l[l.length - 1].includes("5 examples"));
});
test("teach: still drawing", () => {
  assert.ok(clean(teachNote({ shape: "Triangle", drawn: false, drawRejects: 1, nameTries: [], nameRight: false, fitTries: [], fitRight: false, taught: false, examples: 0 }))[0].includes("not accepted yet"));
});

test("after: mid-way (asked, guessed, not marked)", () => {
  const l = clean(afterNote({ usedClassExample: false, finished: false, rows: [
    { label: "Drawing 2", truth: "Triangle", before: "Circle", guess: "changed", after: "Triangle", marks: [], done: false },
  ] }));
  assert.ok(l[1].includes("guessed changed ✓") && l[1].includes("after Teach Triangle (changed, right)") && l[1].includes("not marked yet"));
});
test("after: finished with a wrong mark and a wrong guess", () => {
  const l = clean(afterNote({ usedClassExample: true, finished: true, rows: [
    { label: "Drawing 2", truth: "Triangle", before: "Circle", guess: "same", after: "Circle", marks: ["Right", "Wrong"], done: true },
  ] }));
  assert.ok(l[0].includes("class example"));
  assert.ok(l[1].includes("guessed same ✓") && l[1].includes("(same, wrong)") && l[1].includes("marked 'Right' then 'Wrong'"));
  assert.ok(l[l.length - 1].startsWith("Finished"));
});

test("fixed: mid-way (one sorted after a wrong try)", () => {
  const rows = [
    { label: "Drawing 1", truth: "Triangle", before: "Circle", after: "Triangle", tries: ["Stayed wrong", "Got better"], done: true },
    { label: "Drawing 2", truth: "Circle", before: "Circle", after: "Circle", tries: [], done: false },
  ];
  const l = clean(fixedNote({ started: true, rows, claimTries: [], closed: false }));
  assert.ok(l.some((x) => x.includes("Got better (right after 1 wrong try: 'Stayed wrong')")));
  assert.ok(!l.some((x) => x.includes("Drawing 2")));
});
test("fixed: finished with a wrong claim answer", () => {
  const rows = [{ label: "Drawing 1", truth: "Triangle", before: "Circle", after: "Circle", tries: ["Stayed wrong"], done: true }];
  const l = clean(fixedNote({ started: true, rows, claimTries: ["Yes, all ✓", "No, one is ✗"], closed: true }));
  assert.ok(l.some((x) => x.includes("Is it right on every drawing now?: No, one is ✗ (right after 1 wrong try: 'Yes, all ✓')")));
  assert.ok(l[l.length - 1].startsWith("Finished"));
});
