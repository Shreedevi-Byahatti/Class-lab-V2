/**
 * Teach the Machine Lesson 6: every answer its boards, slides and yard show is the real practice picture AI (k = 1).
 *   - before the fix: exactly ONE of the three new triangles (the middle one) says Circle, and its most alike example IS the
 *     wrong one (similarity 0.955 against 0.43-0.45); the other two say Triangle through other examples;
 *   - after renaming that example Triangle and Teaching again: none flip;
 *   - every answer is clear (gap >= 0.03);
 *   - the classmate's neater redraw, still named Circle, fools the same one;
 *   - the fix board's ledger state is read back honestly.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/m8l6Activities.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../trainer/engine";
import { emptyLedger } from "./types";
import { askAI } from "./m8l3Activities";
import { FLIP_INDEX, L6_LESSON, MIN_GAP, NEW_REFS, WOBBLY_REFS, WRONG_ID, WRONG_REF, ask, fixState, fixedAI, flipCount, guessLine, packAI, pixelsOfRef, redrawnAI, renameWrong, runNew, seedL6, teachAgain } from "./m8l6Activities";

test("the pack is the practice picture AI's six examples plus one triangle named Circle", () => {
  const ai = packAI();
  assert.equal(ai.examples.length, 7);
  assert.deepEqual(ai.examples.slice(0, 6).map((e) => e.id), ["l1teach-circle-1", "l1teach-circle-2", "l1teach-circle-3", "l1teach-triangle-1", "l1teach-triangle-2", "l1teach-triangle-3"]);
  const wrong = ai.examples[6];
  assert.equal(wrong.id, WRONG_ID);
  assert.equal(wrong.name, "circle");
  assert.equal(WRONG_REF, "doodle-l6-wrong-name/l6-wrong");
});

test("before: exactly one new triangle flips to Circle, and its most alike example is the wrong one", () => {
  const rows = runNew(packAI());
  assert.deepEqual(rows.map((r) => r.says), ["triangle", "circle", "triangle"]);
  assert.equal(flipCount(rows), 1);
  assert.equal(rows[FLIP_INDEX].nearestId, WRONG_ID, "the flipped drawing's most alike example IS the wrong one");
  assert.notEqual(rows[0].nearestId, WRONG_ID);
  assert.notEqual(rows[2].nearestId, WRONG_ID);
  assert.deepEqual(rows.map((r) => r.viaWrong), [false, true, false]);
  // the flip's similarity to the wrong example, against the two that stay
  const sim = (i: number) => classify([packAI().examples[6].ex], ["circle"], pixelsOfRef(NEW_REFS[i]), 1)!.nearestSim ?? 0;
  assert.ok(Math.abs(sim(FLIP_INDEX) - 0.955) < 0.005, `flip similarity ${sim(FLIP_INDEX)}`);
  assert.ok(sim(0) < 0.5 && sim(2) < 0.5, `stays ${sim(0)}, ${sim(2)}`);
});

test("every answer is clear: the winning name beats the other by at least 0.03, before and after", () => {
  for (const ai of [packAI(), packAI({ fixed: true })]) for (const r of runNew(ai)) assert.ok(r.gap >= MIN_GAP, `${r.ref} gap ${r.gap}`);
});

test("after renaming it Triangle and Teaching again: none flip", () => {
  const rows = runNew(packAI({ fixed: true }));
  assert.deepEqual(rows.map((r) => r.says), ["triangle", "triangle", "triangle"]);
  assert.equal(flipCount(rows), 0);
});

test("the classmate's neater redraw, still named Circle, still fools the same one and no other", () => {
  const rows = runNew(redrawnAI());
  assert.deepEqual(rows.map((r) => r.says), ["triangle", "circle", "triangle"]);
  assert.ok(rows[FLIP_INDEX].viaWrong);
  for (const r of rows) assert.ok(r.gap >= MIN_GAP);
});

test("the three wobbly circles are circles to the practice picture AI", () => {
  const ai = packAI();
  for (const ref of WOBBLY_REFS) assert.equal(ask(ai, pixelsOfRef(ref)).says, "circle", ref);
});

test("the fix board in the L6 ledger: rename keeps the drawing, Teach makes the model, count-again reads it", () => {
  let l = emptyLedger(L6_LESSON);
  assert.deepEqual(fixState(l), { renamed: false, taught: false, modelId: null });
  const s = seedL6(l, 1000); assert.ok(s.ok); if (!s.ok) return; l = s.ledger;
  assert.equal(fixState(l).renamed, false);
  const r = renameWrong(l, "triangle", 2000); assert.ok(r.ok); if (!r.ok) return; l = r.ledger;
  assert.deepEqual(fixState(l), { renamed: true, taught: false, modelId: null }, "renamed, not taught yet");
  assert.equal(fixedAI(l), null, "no fixed AI before Teach");
  // the drawing is unchanged: the card is still the pack's own, no bytes of its own
  const card = l.cards.find((c) => c.pack?.cardId === WRONG_ID)!;
  assert.equal(card.b64, undefined);
  assert.equal(card.intendedClassId, "circle", "cards are never edited: only the dataset labels it");
  const t = teachAgain(l, 3000); assert.ok(t.ok); if (!t.ok) return; l = t.ledger;
  assert.equal(fixState(l).taught, true);
  const ai = fixedAI(l)!;
  assert.deepEqual(runNew(ai).map((x) => x.says), ["triangle", "triangle", "triangle"]);
  assert.equal(askAI(ai, pixelsOfRef(NEW_REFS[FLIP_INDEX]))!.says, "triangle");
  // renaming again, or teaching again, mints nothing new
  const again = renameWrong(l, "triangle", 4000); assert.ok(again.ok); if (again.ok) assert.equal(again.ledger.datasetVersions.length, l.datasetVersions.length);
});

test("renaming it Circle again (a wrong rename) is not a fix", () => {
  let l = emptyLedger(L6_LESSON);
  const r = renameWrong(l, "circle", 1000); assert.ok(r.ok); if (!r.ok) return; l = r.ledger;
  const t = teachAgain(l, 2000); assert.ok(t.ok); if (!t.ok) return; l = t.ledger;
  assert.equal(fixState(l).renamed, false);
  assert.equal(fixedAI(l), null);
});

test("Teach before the rename does not count as the fix", () => {
  let l = emptyLedger(L6_LESSON);
  const s = seedL6(l, 1000); assert.ok(s.ok); if (!s.ok) return; l = s.ledger;
  const r = renameWrong(l, "triangle", 2000); assert.ok(r.ok); if (!r.ok) return; l = r.ledger;
  assert.equal(fixState(l).taught, false);
});

test("the guess line", () => {
  assert.equal(guessLine(2, 1), "You guessed 2. 1 flipped.");
  assert.equal(guessLine(0, 1), "You guessed none. 1 flipped.");
  assert.equal(guessLine(1, 0), "You guessed 1. None flipped.");
});
