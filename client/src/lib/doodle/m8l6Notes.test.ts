/** Teacher-panel lines for the Lesson 6 boards (m8l6Notes.ts). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fixNote, findItNote, predictNote, whatWentWrongNote, whichWrongNote } from "./m8l6Notes";

const clean = (lines: string[]) => {
  assert.ok(lines.length > 0 && lines.length <= 12, "1 to 12 lines");
  for (const l of lines) {
    assert.ok(l.length <= 160, `line too long: ${l}`);
    assert.ok(!/[—–]/.test(l), `dash in: ${l}`);
  }
  return lines;
};

test("which-wrong: nothing tapped, then a wrong tap on the wobbly one, then right", () => {
  assert.ok(clean(whichWrongNote({ picks: [], right: false })).some((x) => x.includes("Has not tapped")));
  const mid = clean(whichWrongNote({ picks: ["A"], right: false }));
  assert.ok(mid.some((x) => x.includes("not right yet, tried 'A'")));
  const done = clean(whichWrongNote({ picks: ["A", "B"], right: true }));
  assert.ok(done.some((x) => x.includes("right after 1 wrong try: 'A'")));
  assert.ok(done[done.length - 1].startsWith("Finished"));
});

test("find-it: first try right, and a wrong try", () => {
  const first = clean(findItNote({ picks: ["Example 3"], right: true }));
  assert.ok(first.some((x) => x.includes("(right on the first try)")));
  const wrong = clean(findItNote({ picks: ["Example 1", "Example 3"], right: true }));
  assert.ok(wrong.some((x) => x.includes("right after 1 wrong try: 'Example 1'")));
  assert.ok(clean(findItNote({ picks: [], right: false })).some((x) => x.includes("Has not tapped")));
});

test("predict: choosing, then locked and run (guessed 2, 1 flipped)", () => {
  const rows = [
    { label: "Triangle 1", guessedFlip: true, says: "Triangle", viaWrong: false },
    { label: "Triangle 2", guessedFlip: true, says: "Circle", viaWrong: true },
    { label: "Triangle 3", guessedFlip: false, says: "Triangle", viaWrong: false },
  ];
  assert.ok(clean(predictNote({ locked: false, rows: rows.map((r) => ({ ...r, says: null, viaWrong: null })), guessed: 2, flipped: null, none: false }))[0].includes("Triangle 1, Triangle 2 so far"));
  assert.ok(clean(predictNote({ locked: false, rows: rows.map((r) => ({ ...r, guessedFlip: false, says: null, viaWrong: null })), guessed: 0, flipped: null, none: true }))[0].includes("none will flip"));
  const l = clean(predictNote({ locked: true, rows, guessed: 2, flipped: 1, none: false }));
  assert.ok(l[0].includes("Triangle 1, Triangle 2 will say Circle"));
  assert.ok(l.some((x) => x.includes("Triangle 2 (really a triangle): says Circle, its most alike example was the wrong one; guessed flip ✓")));
  assert.ok(l.some((x) => x.includes("Triangle 1 (really a triangle): says Triangle; guessed flip ✗")));
  assert.equal(l[l.length - 1], "Finished: guessed 2, 1 flipped");
});

test("fix: tried the old name, pressed Teach first, then fixed and taught", () => {
  const mid = clean(fixNote({ nameTries: ["⭕ Circle"], renamed: false, teachFirst: 1, taught: false, rows: [] }));
  assert.ok(mid.some((x) => x.includes("not right yet, tried '⭕ Circle'")));
  assert.ok(mid.some((x) => x.includes("Pressed Teach again 1 time before fixing the name")));
  const done = clean(fixNote({ nameTries: ["⭕ Circle", "🔺 Triangle"], renamed: true, teachFirst: 0, taught: true, rows: [{ label: "Triangle 1", says: "Triangle" }, { label: "Triangle 2", says: "Triangle" }, { label: "Triangle 3", says: "Triangle" }] }));
  assert.ok(done.some((x) => x.includes("right after 1 wrong try: '⭕ Circle'")));
  assert.ok(done.some((x) => x.startsWith("Ran the same three again")));
  assert.ok(done[done.length - 1].startsWith("Finished"));
  assert.ok(clean(fixNote({ nameTries: [], renamed: false, teachFirst: 0, taught: false, rows: [] }))[0].includes("Has not renamed"));
  assert.ok(clean(fixNote({ nameTries: ["🔺 Triangle"], renamed: true, teachFirst: 0, taught: false, rows: [] })).some((x) => x.includes("has not pressed Teach again yet")));
});

test("what-went-wrong: a wrong pick, then the name", () => {
  const l = clean(whatWentWrongNote({ picks: ["The drawing", "The name"], right: true }));
  assert.ok(l.some((x) => x.includes("What is still wrong?: The name (right after 1 wrong try: 'The drawing')")));
  assert.ok(l[l.length - 1].startsWith("Finished"));
  assert.ok(clean(whatWentWrongNote({ picks: [], right: false })).some((x) => x.includes("Has not tapped an answer")));
});
