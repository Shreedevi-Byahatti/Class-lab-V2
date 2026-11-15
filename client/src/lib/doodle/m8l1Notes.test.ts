import { test } from "node:test";
import assert from "node:assert/strict";
import { askNote, checkAnswersNote, matchNote, matchTry, newMatchState, newSortState, sortTry, sortNote } from "./m8l1Notes";

const LEFT = (id: string) => (id === "circle" ? "top drawing" : "bottom drawing");
const RIGHT = (id: string) => id.replace("name-", "").replace(/^./, (c) => c.toUpperCase());
const PAIRS = { circle: "name-circle", triangle: "name-triangle" };

test("make examples: mid-way with a wrong try, then finished", () => {
  let s = newMatchState();
  s = matchTry(s, { left: "circle", right: "name-triangle", ok: false });
  assert.deepEqual(matchNote(s, 2, LEFT, RIGHT), ["Matched 0 of 2 so far", "Wrong try 1: put the name Triangle on the top drawing"]);
  s = matchTry(s, { left: "circle", right: "name-circle", ok: true });
  assert.equal(matchNote(s, 2, LEFT, RIGHT)[0], "Matched 1 of 2: top drawing with Circle");
  s = matchTry(s, { left: "triangle", right: "name-triangle", ok: true });
  const lines = matchNote(s, 2, LEFT, RIGHT);
  assert.equal(lines[0], "Matched 2 of 2: top drawing with Circle, bottom drawing with Triangle");
  assert.equal(lines[lines.length - 1], "Finished: every drawing has its right name");
});

const ITEMS = [{ id: "a", label: "“Click the pencil”" }, { id: "b", label: "Circle drawing" }, { id: "c", label: "“Click red”" }, { id: "d", label: "Triangle drawing" }];
const BOX = (id: string) => (id === "steps" ? "Steps to follow" : "Examples to learn from");

test("steps or examples: mid-way (stuck on one) and finished", () => {
  let s = newSortState();
  s = sortTry(s, { round: "a", box: "steps", right: true }, BOX);
  s = sortTry(s, { round: "b", box: "steps", right: false }, BOX);
  assert.deepEqual(sortNote(s, ITEMS), [
    "Sorted 1 of 4",
    "“Click the pencil”: Steps to follow (right on the first try)",
    "Circle drawing: not sorted yet, wrong tries: 'Steps to follow'",
  ]);
  s = sortTry(s, { round: "b", box: "examples", right: true }, BOX);
  s = sortTry(s, { round: "c", box: "steps", right: true }, BOX);
  s = sortTry(s, { round: "d", box: "examples", right: true }, BOX);
  const lines = sortNote(s, ITEMS);
  assert.equal(lines[1], "Circle drawing: Examples to learn from (right after 1 wrong try: 'Steps to follow')");
  assert.equal(lines[lines.length - 1], "Finished: all 4 sorted");
  assert.ok(lines.length <= 6);
});

test("ask: mid-way and finished with a wrong check", () => {
  const mid = askNote([{ label: "Drawing 1", guess: "Circle", said: "Circle", tries: [{ label: "Does not fit", ok: false }], right: false }], 2);
  assert.deepEqual(mid, ["Drawing 1: guessed Circle, the AI said Circle. Checked: 'Does not fit' ✗ (not right yet)"]);
  const done = askNote([
    { label: "Drawing 1", guess: "Circle", said: "Circle", tries: [{ label: "Does not fit", ok: false }, { label: "Not sure", ok: null }, { label: "Fits", ok: true }], right: true },
    { label: "Drawing 2", guess: "Triangle", said: "Triangle", tries: [{ label: "Fits", ok: true }], right: true },
  ], 2);
  assert.equal(done[0], "Drawing 1: guessed Circle, the AI said Circle. Checked: 'Does not fit' ✗, 'Not sure', 'Fits' ✓");
  assert.equal(done[done.length - 1], "Finished: checked all 2 drawings");
  assert.deepEqual(askNote([{ label: "Drawing 1", guess: null, said: "Circle", tries: [], right: false }], 2), ["Drawing 1: put in the picture AI, no guess yet"]);
});

test("find the wrong answer: mid-way (choosing a name) and finished", () => {
  const ok = { label: "Drawing 1", said: "Circle", checks: [{ label: "Fits", ok: true }], checkedRight: true, needsFix: false, nameTries: [], fixed: null };
  const bad = { label: "Drawing 2", said: "Circle", checks: [{ label: "Fits", ok: false }, { label: "Does not fit", ok: true }], checkedRight: true, needsFix: true, nameTries: ["Circle"], fixed: null };
  const mid = checkAnswersNote([ok, bad], 3);
  assert.equal(mid[0], "Drawing 1: the AI said Circle. Checked: 'Fits' ✓ (it fit)");
  assert.equal(mid[1], "Drawing 2: the AI said Circle. Checked: 'Fits' ✗, 'Does not fit' ✓. Choosing its name (wrong names tried: 'Circle')");
  assert.equal(mid.length, 2);
  const fin = checkAnswersNote([ok, { ...bad, nameTries: ["Circle", "Triangle"], fixed: "Triangle" }, { ...ok, label: "Drawing 3", said: "Triangle" }], 3);
  assert.equal(fin[1], "Drawing 2: the AI said Circle. Checked: 'Fits' ✗, 'Does not fit' ✓. Gave it the name Triangle (wrong names tried: 'Circle')");
  assert.equal(fin[fin.length - 1], "Finished: checked all 3 drawings");
});
