/**
 * AI02 N01 "Meet the guessing machine": every answer the lesson shows is the real engine's, on the lesson's own
 * drawings (pack ai02-n01, doodle-l1-teacher's six examples, k = 1), and none is a near tie (gap >= 0.05).
 *   - the test drawing (a triangle on its side) → Circle, via l1teach-circle-2 (wrong)
 *   - after adding option 1 or option 2 (named Triangle) → Triangle, via the added example
 *   - the rule machine says Stop both times (its card did not change)
 *   - step 10: check-circle → Circle; silly-2 turned right → Triangle; silly-1 turned left → Circle (the wrong one)
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/ai02n01.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Doodle } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { askAI } from "./m8l3Activities";
import { N01_CHECK_DRAWINGS, OPTION_REFS, TEST_REF, addExampleNote, askBoth, askRef, doodleOfRef, learnedMachine, learnedWith, newAddExampleState, ruleMachine } from "./ai02n01";

const six = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
function gap(d: Doodle, extra: ReturnType<typeof makeExample>[] = []) {
  const ex = [...six, ...extra];
  const px = rasterize(d);
  const sim = (n: string) => Math.max(...ex.filter((e) => e.classId === n).map((e) => classify([e], [n], px, 1)!.nearestSim ?? 0));
  return Math.abs(sim("circle") - sim("triangle"));
}

test("the pack: five cards, all triangles (a person's name for each drawing)", () => {
  const p = getPack("ai02-n01")!;
  assert.deepEqual(p.cards.map((c) => c.id), ["n01-test", "n01-option-1", "n01-option-2", "n01-silly-2-right", "n01-silly-1-left"]);
  assert.ok(p.cards.every((c) => c.classId === "triangle"));
});

test("the test drawing: the learned machine says Circle (wrong), via l1teach-circle-2, gap >= 0.05", () => {
  const r = askRef(learnedMachine(), TEST_REF);
  assert.equal(r.says, "circle");
  assert.equal(r.nearestId, "l1teach-circle-2");
  assert.ok(gap(doodleOfRef(TEST_REF)) >= 0.05, `gap ${gap(doodleOfRef(TEST_REF)).toFixed(3)}`);
});

test("after adding either offered example, the learned machine says Triangle, via the new example", () => {
  for (const option of [1, 2] as const) {
    const r = askRef(learnedWith(option), TEST_REF);
    assert.equal(r.says, "triangle", `option ${option}`);
    assert.equal(r.nearestId, OPTION_REFS[option - 1].split("/")[1], `option ${option}`);
    const added = makeExample("added", "triangle", rasterize(doodleOfRef(OPTION_REFS[option - 1])), "draw");
    assert.ok(gap(doodleOfRef(TEST_REF), [added]) >= 0.05);
  }
});

test("adding an example does not change the six it already had (in memory only)", () => {
  learnedWith(1); learnedWith(2);
  assert.equal(learnedMachine().examples.length, 6);
});

test("ask both again: the rule machine Stop then Stop; the learned machine Circle then Triangle", () => {
  for (const option of [1, 2] as const) {
    const r = askBoth(option);
    assert.deepEqual(r.rule, { before: "stop", after: "stop" });
    assert.equal(r.learned.before, "circle");
    assert.equal(r.learned.after, "triangle");
  }
  assert.equal(ruleMachine("circle"), "go");
  assert.equal(ruleMachine("triangle"), "stop");
});

test("step 10: Circle, Triangle, Circle; exactly one wrong answer (silly-1 turned left), each clear", () => {
  const ai = learnedMachine();
  const said = N01_CHECK_DRAWINGS.map((d) => askAI(ai, rasterize(d.doodle))!.says);
  assert.deepEqual(said, ["circle", "triangle", "circle"]);
  assert.deepEqual(N01_CHECK_DRAWINGS.filter((d, i) => said[i] !== d.truth).map((d) => d.id), ["n01-silly-1-left"]);
  for (const d of N01_CHECK_DRAWINGS) assert.ok(gap(d.doodle) >= 0.05, `${d.id}: gap ${gap(d.doodle).toFixed(3)}`);
});

test("the teacher's record of the add-example board says what the child did", () => {
  const s = { ...newAddExampleState(), pick: 2 as const, guess: 1 as const, asked: true, changedTries: [1, 2] as (1 | 2)[], done: true };
  assert.deepEqual(addExampleNote(s), [
    "Added example 2 (a triangle on its side, named Triangle)",
    "Guessed (not marked): the rule machine will change",
    "Asked again: rule machine Stop then Stop; learned machine Circle then Triangle",
    "Which one changed: the learned machine ✓ (after 1 wrong try)",
    "Finished",
  ]);
  assert.deepEqual(addExampleNote(newAddExampleState()), ["No example added yet"]);
});
