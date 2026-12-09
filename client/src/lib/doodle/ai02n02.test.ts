/**
 * AI02 N02 "Teach your own AI": the lesson's prepared drawings exist and are the shapes the slides say; the
 * squares picture is the engine's real grid; the debug board's record; and AI02's picture AI never folds in
 * Teach the Machine's (or the other way round).
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/ai02n02.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GRID } from "../trainer/engine";
import { CHECK_NAMES, FORGOT_ANSWER, N02_REFS, forgotNote, shapeOf, squaresOf } from "./ai02n02";
import { sharesDoodleWorld } from "../doodleWorld";

test("every drawing the lesson shows is a real pack card of the shape the slides say", () => {
  const all = [N02_REFS.exampleCircle, N02_REFS.stickerCircle, N02_REFS.lookTriangle, N02_REFS.checkA, N02_REFS.checkB, N02_REFS.checkC, N02_REFS.test, ...N02_REFS.six, ...N02_REFS.two];
  for (const r of all) assert.ok(shapeOf(r), `missing ${r}`);
  assert.equal(shapeOf(N02_REFS.exampleCircle), "circle");
  assert.equal(shapeOf(N02_REFS.stickerCircle), "circle");
  assert.equal(shapeOf(N02_REFS.lookTriangle), "triangle");
  for (const [, ref, shape] of CHECK_NAMES) assert.equal(shapeOf(ref), shape, ref);
  assert.deepEqual(N02_REFS.six.map(shapeOf), ["circle", "circle", "circle", "triangle", "triangle", "triangle"]);
  assert.deepEqual(N02_REFS.two.map(shapeOf), ["circle", "triangle"]);
});

test("the new test drawing is a triangle and never one of our examples", () => {
  assert.equal(shapeOf(N02_REFS.test), "triangle");
  assert.ok(![...N02_REFS.six, ...N02_REFS.two].includes(N02_REFS.test as never));
  // the naming check uses drawings shown nowhere else in the lesson
  const elsewhere = new Set<string>([N02_REFS.exampleCircle, N02_REFS.stickerCircle, N02_REFS.lookTriangle, N02_REFS.test, ...N02_REFS.six, ...N02_REFS.two]);
  for (const [, ref] of CHECK_NAMES) assert.ok(!elsewhere.has(ref), ref);
});

test("the squares are the engine's 32 by 32 grid, some filled and most empty", () => {
  const sq = squaresOf(N02_REFS.stickerCircle);
  assert.equal(GRID, 32);
  assert.equal(sq.length, GRID * GRID);
  const filled = sq.filter(Boolean).length;
  assert.ok(filled > 40 && filled < sq.length / 2, `filled ${filled}`);
});

test("the debug board's record: what was picked, and when the missing step was found", () => {
  assert.deepEqual(forgotNote([]), ["Nothing picked yet"]);
  assert.equal(FORGOT_ANSWER, "teach");
  assert.deepEqual(forgotNote(["teach"]), ["Picked: Press Teach ✓", "Found the missing step: Press Teach (first try)"]);
  assert.deepEqual(forgotNote(["again", "teach"])[1], "Found the missing step: Press Teach (after 1 wrong try)");
  assert.deepEqual(forgotNote(["bigger"])[1], "Not found yet");
});

test("AI02's picture AI folds only AI02 lessons; Teach the Machine's only its own", () => {
  assert.equal(sharesDoodleWorld("ai02-n02-teach-your-own-ai", "ai02-n03-test-new-drawings"), true);
  assert.equal(sharesDoodleWorld("ai02-n02-teach-your-own-ai", "doodle-l2-teach-it"), false);
  assert.equal(sharesDoodleWorld("doodle-l3-tester", "doodle-l2-teach-it"), true);
  assert.equal(sharesDoodleWorld("doodle-l3-tester", "ai02-n02-teach-your-own-ai"), false);
  assert.equal(sharesDoodleWorld("tiny-l2-kitchen", "tiny-l3-x"), false);
  assert.equal(sharesDoodleWorld(null, "ai02-n01-guessing-machine"), false);
});
