/**
 * AI02 N01 "Meet the guessing machine": every answer the lesson shows is the real engine's, on the lesson's own
 * drawings (pack ai02-n01, doodle-l1-teacher's six examples, k = 1), and none is a near tie (gap >= 0.05).
 *   - the test drawing (a triangle on its side) → Circle, via l1teach-circle-2 (wrong)
 *   - example 1 (a triangle standing up) does NOT help: still Circle, still via a circle
 *   - example 2 (a triangle on its side) helps: Triangle, via the added example; so does adding 1 then 2
 *   - the rule machine says only what a person tells it: told Triangle → Stop both times; told nothing → no answer
 *   - step 10: check-circle → Circle; silly-2 turned right → Triangle; silly-1 turned left → Circle (the wrong one)
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/ai02n01.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Doodle } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { askAI } from "./m8l3Activities";
import { N01_CHECK_DRAWINGS, OPTION_REFS, TEST_REF, addExampleNote, askBoth, askRef, changedAnswer, doodleOfRef, helps, learnedMachine, learnedWith, newAddExampleState, ruleMachine } from "./ai02n01";

const six = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
function gap(d: Doodle, extra: ReturnType<typeof makeExample>[] = []) {
  const ex = [...six, ...extra];
  const px = rasterize(d);
  const sim = (n: string) => Math.max(...ex.filter((e) => e.classId === n).map((e) => classify([e], [n], px, 1)!.nearestSim ?? 0));
  return Math.abs(sim("circle") - sim("triangle"));
}

test("the pack: six cards, all triangles (a person's name for each drawing)", () => {
  const p = getPack("ai02-n01")!;
  assert.deepEqual(p.cards.map((c) => c.id), ["n01-test", "n01-upright", "n01-side", "n01-new", "n01-silly-2-right", "n01-silly-1-left"]);
  assert.ok(p.cards.every((c) => c.classId === "triangle"));
});

test("the test drawing: the learned machine says Circle (wrong), via l1teach-circle-2, gap >= 0.05", () => {
  const r = askRef(learnedMachine(), TEST_REF);
  assert.equal(r.says, "circle");
  assert.equal(r.nearestId, "l1teach-circle-2");
  assert.ok(gap(doodleOfRef(TEST_REF)) >= 0.05, `gap ${gap(doodleOfRef(TEST_REF)).toFixed(3)}`);
});

const ex = (o: 1 | 2) => makeExample(`added-${o}`, "triangle", rasterize(doodleOfRef(OPTION_REFS[o - 1])), "draw");

test("example 1 (standing up) does not help: still Circle via a circle, not a near tie", () => {
  const r = askRef(learnedWith([1]), TEST_REF);
  assert.equal(r.says, "circle");
  assert.equal(r.nearestId, "l1teach-circle-2");
  assert.ok(gap(doodleOfRef(TEST_REF), [ex(1)]) >= 0.05, `gap ${gap(doodleOfRef(TEST_REF), [ex(1)]).toFixed(3)}`);
  assert.equal(helps(1), false);
});

test("example 2 (on its side, like the test drawing) helps: Triangle via the new example, alone or after example 1", () => {
  for (const added of [[2], [1, 2]] as const) {
    const r = askRef(learnedWith(added), TEST_REF);
    assert.equal(r.says, "triangle", added.join("+"));
    assert.equal(r.nearestId, "n01-side", added.join("+"));
    assert.ok(gap(doodleOfRef(TEST_REF), added.map(ex)) >= 0.05, `${added.join("+")}: gap ${gap(doodleOfRef(TEST_REF), added.map(ex)).toFixed(3)}`);
  }
  assert.equal(helps(2), true);
});

test("adding examples does not change the six it already had (in memory only)", () => {
  learnedWith([1]); learnedWith([1, 2]);
  assert.equal(learnedMachine().examples.length, 6);
});

test("ask both again: the rule machine Stop then Stop; the learned machine changes only for example 2", () => {
  const one = askBoth([1]);
  assert.deepEqual(one.rule, { before: "stop", after: "stop" });
  assert.deepEqual([one.learned.before, one.learned.after], ["circle", "circle"]);
  assert.equal(changedAnswer(one), 3);
  for (const added of [[2], [1, 2]] as const) {
    const r = askBoth(added);
    assert.deepEqual(r.rule, { before: "stop", after: "stop" });
    assert.deepEqual([r.learned.before, r.learned.after], ["circle", "triangle"]);
    assert.equal(changedAnswer(r), 2);
  }
});

test("the rule machine answers only what a person tells it; told nothing, it cannot answer", () => {
  assert.equal(ruleMachine("circle"), "go");
  assert.equal(ruleMachine("triangle"), "stop");
  assert.equal(ruleMachine(null), null);
});

test("step 10: Circle, Triangle, Circle; exactly one wrong answer (silly-1 turned left), each clear", () => {
  const ai = learnedMachine();
  const said = N01_CHECK_DRAWINGS.map((d) => askAI(ai, rasterize(d.doodle))!.says);
  assert.deepEqual(said, ["circle", "triangle", "circle"]);
  assert.deepEqual(N01_CHECK_DRAWINGS.filter((d, i) => said[i] !== d.truth).map((d) => d.id), ["n01-silly-1-left"]);
  for (const d of N01_CHECK_DRAWINGS) assert.ok(gap(d.doodle) >= 0.05, `${d.id}: gap ${gap(d.doodle).toFixed(3)}`);
});

test("the teacher's record of the add-example board says what the child did, round by round", () => {
  const s = { rounds: [
    { added: 1 as const, guess: 2 as const, asked: true, changedTries: [2, 3] as (1 | 2 | 3)[], right: true },
    { added: 2 as const, guess: null, asked: true, changedTries: [2] as (1 | 2 | 3)[], right: true },
  ], done: true };
  assert.deepEqual(addExampleNote(s), [
    "Added example 1 (a triangle standing up, named Triangle)",
    "Guessed (not marked): the learned machine will change",
    "Asked again: rule machine Stop then Stop; learned machine Circle then Circle",
    "Which one changed: neither ✓ (after 1 wrong try)",
    "Added example 2 (a triangle on its side, named Triangle)",
    "Asked again: rule machine Stop then Stop; learned machine Circle then Triangle",
    "Which one changed: the learned machine ✓",
    "Finished",
  ]);
  assert.deepEqual(addExampleNote(newAddExampleState()), ["No example added yet"]);
});
