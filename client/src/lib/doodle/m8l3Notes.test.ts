/** The teacher lines for Lesson 3's boards, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addSortTry, type SortState, compareLines, fairSortLines, findsItselfLines, freshMineTest, friendLines, habitLines, plainLabel, testMineLines } from "./m8l3Notes";

const short = (lines: string[]) => lines.every((l) => l.length <= 160 && !l.includes("—")) && lines.length <= 6;

test("plainLabel drops the picture", () => {
  assert.equal(plainLabel("⭕ Circle"), "Circle");
  assert.equal(plainLabel("👎 Does not fit"), "Does not fit");
  assert.equal(plainLabel("✏️ Something else"), "Something else");
});

test("compare: mid-way and finished", () => {
  const mid = compareLines({ total: 2, finished: false, rounds: [{ shown: "a circle", said: "Circle", nearest: "the 2nd example (Circle)" }] });
  assert.deepEqual(mid, ["Asked the picture AI about 1 of 2 new drawings", "Drawing 1 (a circle): it said Circle, the most alike example was the 2nd example (Circle)", "Drawing 2: not asked yet"]);
  const running = compareLines({ total: 2, finished: false, rounds: [{ shown: "a circle", said: null, nearest: null }] });
  assert.equal(running[1], "Drawing 1 (a circle): asked, still comparing");
  const fin = compareLines({ total: 2, finished: true, rounds: [{ shown: "a circle", said: "Circle", nearest: null }, { shown: "a triangle", said: "Triangle", nearest: null }] });
  assert.equal(fin[fin.length - 1], "Finished: it said the name of the most alike example each time");
  assert.ok(short(fin));
});

test("finds itself: not started, mid-way with a wrong count, finished", () => {
  const base = { owner: "their own" as const, examples: 6, picked: null, said: null, sameDrawing: false, counting: false, countPicks: [], finished: false };
  assert.deepEqual(findsItselfLines(base), ["Testing their own picture AI (6 examples)", "Has not tapped an example to test yet"]);
  const mid = findsItselfLines({ ...base, picked: { position: 3, name: "Circle" }, said: "Circle", sameDrawing: true, counting: true, countPicks: ["Now 7"] });
  assert.equal(mid[2], "It said Circle, and found the very same drawing");
  assert.equal(mid[3], "After testing, how many examples does it have? (it still has 6): not right yet (tried 'Now 7')");
  const fin = findsItselfLines({ ...base, picked: { position: 1, name: "Triangle" }, said: "Triangle", sameDrawing: true, counting: true, countPicks: ["Now 7", "Still 6"], finished: true });
  assert.ok(fin[1].includes("1st example"));
  assert.ok(fin[3].includes("right after 1 wrong try: 'Now 7'"));
  assert.equal(fin[4], "Finished: testing did not add an example");
  assert.ok(short(fin));
});

test("fair sort: mid-way with an open wrong try, then finished", () => {
  const rounds = [
    { letter: "A", picks: ["New to try", "Taught with"], solved: true },
    { letter: "B", picks: ["Taught with"], solved: false },
    { letter: "C", picks: [], solved: false },
    { letter: "D", picks: [], solved: false },
  ];
  const mid = fairSortLines({ rounds, finished: false });
  assert.deepEqual(mid, ["Sorted 1 of 4 drawings", "Drawing A, taught with or new to try: Taught with (right after 1 wrong try: 'New to try')", "Drawing B, taught with or new to try: not right yet (tried 'Taught with')"]);
  const fin = fairSortLines({ rounds: rounds.map((r) => ({ ...r, picks: r.picks.length ? r.picks : ["New to try"], solved: true })), finished: true });
  assert.equal(fin[0], "Sorted 4 of 4 drawings");
  assert.equal(fin[fin.length - 1], "Finished: only a new drawing makes a fair test");
  assert.ok(short(fin));
});

test("fair sort reducer: onTry events, a wrong try then right", () => {
  const labels = { taught: "Taught with", new: "New to try" };
  let s: SortState = { picks: {}, solved: [] };
  s = addSortTry(s, labels, { round: "sort-a", box: "new", right: false });
  s = addSortTry(s, labels, { round: "sort-a", box: "taught", right: true });
  s = addSortTry(s, labels, { round: "sort-b", box: "taught", right: false });
  assert.deepEqual(s, { picks: { "sort-a": ["New to try", "Taught with"], "sort-b": ["Taught with"] }, solved: ["sort-a"] });
  const lines = fairSortLines({ rounds: ["sort-a", "sort-b"].map((id, k) => ({ letter: "AB"[k], picks: s.picks[id] ?? [], solved: s.solved.includes(id) })), finished: false });
  assert.equal(lines[1], "Drawing A, taught with or new to try: Taught with (right after 1 wrong try: 'New to try')");
  assert.equal(lines[2], "Drawing B, taught with or new to try: not right yet (tried 'Taught with')");
});

test("habit: mid-way, then finished with a wrong check and a differing thought", () => {
  const mid = habitLines({ total: 2, finished: false, rounds: [{ thought: "Circle", said: "Circle", checkWrong: ["Not sure"], checked: null }] });
  assert.deepEqual(mid, ["Test 1: thought Circle, it said Circle, check not right yet (tried 'Not sure')"]);
  const fin = habitLines({ total: 2, finished: true, rounds: [
    { thought: "Circle", said: "Circle", checkWrong: ["Not sure"], checked: "Fits" },
    { thought: "Circle", said: "Triangle", checkWrong: [], checked: "Fits" },
  ] });
  assert.equal(fin[0], "Test 1: thought Circle, it said Circle, checked Fits after 1 wrong try: 'Not sure'");
  assert.equal(fin[1], "Test 2: thought Circle, it said Triangle, thought differed, kept it, checked Fits on the first try");
  assert.equal(fin[2], "Finished both tests of the habit");
  assert.ok(short(fin));
});

test("friend: mid-way, then finished with a wrong try and a wrong count", () => {
  const mid = friendLines({ tests: [{ said: "Circle", picks: ["A new drawing", "One of its examples"], solved: true }, { said: "Triangle", picks: ["One of its examples"], solved: false }], countPicks: [], countStarted: false, counted: false });
  assert.deepEqual(mid, ["Test 1, it said Circle, is it one of its examples: One of its examples (right after 1 wrong try: 'A new drawing')", "Test 2, it said Triangle, is it one of its examples: not right yet (tried 'One of its examples')"]);
  const fin = friendLines({
    tests: [{ said: "Circle", picks: ["One of its examples"], solved: true }, { said: "Triangle", picks: ["A new drawing"], solved: true }, { said: "Triangle", picks: ["One of its examples"], solved: true }],
    countPicks: ["3", "1"], countStarted: true, counted: true,
  });
  assert.equal(fin[3], "How many fair tests did the friend do? (only 1): 1 (right after 1 wrong try: '3')");
  assert.equal(fin[4], "Finished: only 1 of the 3 tests was fair");
  assert.ok(short(fin));
});

test("test mine: drawing, mid-way with wrong tries, finished", () => {
  const owner = "their own" as const;
  const drawing = testMineLines({ owner, tests: [], current: freshMineTest(), total: 2 });
  assert.deepEqual(drawing, ["Testing their own picture AI with new drawings", "Test 1: drawing it"]);
  const mid = testMineLines({ owner, tests: [], current: { ...freshMineTest(), thought: "Circle", said: "Triangle", checkWrong: ["Fits"] }, total: 2 });
  assert.equal(mid[1], "Test 1: thought Circle, it said Triangle, check not right yet (tried 'Fits')");
  const done1 = { ...freshMineTest(), thought: "Circle", said: "Triangle", checkWrong: ["Fits"], check: "Does not fit", really: "Triangle", reallyWrong: ["Something else"] };
  const done2 = { ...freshMineTest(), thought: "Not sure", said: "Circle", check: "Fits" };
  const fin = testMineLines({ owner, tests: [done1, done2], current: null, total: 2 });
  assert.equal(fin[1], "Test 1: thought Circle, it said Triangle, checked Does not fit after 1 wrong try: 'Fits', really Triangle (1 wrong try: 'Something else')");
  assert.equal(fin[2], "Test 2: thought Not sure, it said Circle, checked Fits");
  assert.equal(fin[3], "Finished: 2 fair tests done");
  assert.ok(short(fin));
  const practice = testMineLines({ owner: "the practice", tests: [], current: null, total: 2 });
  assert.ok(practice[0].includes("no picture AI of their own"));
});
