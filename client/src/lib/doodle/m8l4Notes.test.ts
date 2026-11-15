import test from "node:test";
import assert from "node:assert/strict";
import { boxNote, whyNote, foolNote, sameNote, triesLine, safeNote } from "./m8l4Notes";

test("box: mid-way then finished with a wrong guess", () => {
  const rounds = [{ label: "Small", guessedSame: true, same: true }, { label: "Turned", guessedSame: true, same: false }];
  const mid = boxNote({ rounds, total: 5, tallSaid: null });
  assert.deepEqual(mid, ["Small: guessed Alike in its box, it was alike ✓", "Turned: guessed Alike in its box, it was different ✗"]);
  const all = [...rounds, { label: "Big", guessedSame: true, same: true }, { label: "Moved", guessedSame: true, same: true }, { label: "Tall and thin", guessedSame: false, same: true }];
  assert.match(boxNote({ rounds: all, total: 5, tallSaid: null }).at(-1)!, /Has not asked/);
  const fin = boxNote({ rounds: all, total: 5, tallSaid: "Triangle" });
  assert.equal(fin.length, 6);
  assert.match(fin.at(-1)!, /said Triangle\. Finished/);
  assert.deepEqual(boxNote({ rounds: [], total: 5, tallSaid: null }), ["Has not guessed yet"]);
});

test("why: stuck, then finished after a wrong try", () => {
  const stuck = whyNote({ guess: "Same as Lesson 1", said: "Circle", wrongFits: ["👍 Fits"], fit: null, nearest: null });
  assert.equal(stuck[2], "Does the answer fit the drawing?: not right yet (1 wrong try: '👍 Fits')");
  const fin = whyNote({ guess: "Same as Lesson 1", said: "Circle", wrongFits: ["👍 Fits"], fit: "👎 Does not fit", nearest: "Circle" });
  assert.equal(fin[2], "Does the answer fit the drawing?: 👎 Does not fit (right after 1 wrong try: '👍 Fits')");
  assert.match(fin[3], /^Finished/);
  assert.deepEqual(whyNote({ guess: null, said: null, wrongFits: [], fit: null, nearest: null }), ["Has not guessed yet"]);
});

test("fool-it: mid try, not fooled then fooled with a wrong check", () => {
  const t1 = { shape: "Triangle", thought: "🔺 Triangle", said: "Triangle", fooled: false, practice: false };
  const mid = foolNote({ tries: [t1], maxTries: 3, stage: "Drawing a circle", wrongChecks: ["👍 Fits"], finished: false });
  assert.equal(mid[0], "Try 1: drew a Triangle, thought 🔺 Triangle, the AI said Triangle, not fooled");
  assert.equal(mid[1], "Now: Drawing a circle");
  assert.equal(mid[2], "Said the answer '👍 Fits' before it fit");
  const t2 = { shape: "Circle", thought: "⭕ Circle", said: "Triangle", fooled: true, practice: false };
  const fin = foolNote({ tries: [t1, t2], maxTries: 3, stage: "", wrongChecks: ["👍 Fits"], finished: true });
  assert.equal(fin.at(-1), "Finished: fooled it, drawing saved for Lesson 5");
  assert.ok(fin.every((l) => l.length <= 160) && fin.length <= 6);
  const honest = foolNote({ tries: [t1, t1, { ...t1, practice: true }], maxTries: 3, stage: "", wrongChecks: [], finished: true });
  assert.match(honest.at(-1)!, /not fooled in 3 tries/);
});

test("same: mid-way then finished with a changed answer", () => {
  const items = [{ label: "Lesson 3 test 1", before: "Circle", now: "Circle" as string | null }, { label: "My tricky drawing", before: "Circle", now: null as string | null }];
  const mid = sameNote({ guess: "The same as before", items });
  assert.deepEqual(mid, ["Guessed: The same as before", "Lesson 3 test 1: before Circle, now Circle (same)", "Ran 1 of 2 so far"]);
  const fin = sameNote({ guess: "Something new", items: [items[0], { ...items[1], now: "Triangle" }] });
  assert.equal(fin.at(-1), "Finished: some answers changed");
  assert.match(fin[2], /\(changed\)/);
});

test("triesLine and safeNote", () => {
  assert.equal(triesLine("Q", [], null), "Q: not answered yet");
  assert.equal(triesLine("Q", [], "A"), "Q: A (right on the first try)");
  let got: string[] | null = null;
  safeNote((_t, f) => { got = f; }, "T", () => ["x"]);
  assert.deepEqual(got, ["x"]);
  assert.doesNotThrow(() => safeNote(() => { throw new Error("boom"); }, "T", () => ["x"]));
  assert.doesNotThrow(() => safeNote(undefined, "T", () => { throw new Error("boom"); }));
});
