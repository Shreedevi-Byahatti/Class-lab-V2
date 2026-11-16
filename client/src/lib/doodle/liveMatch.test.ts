/**
 * The live diagrams show the REAL prepared model's answer. These pins match
 * the engine proofs (scripts/doodle-check.ts L1 block; the G6-8 pack probe
 * 2026-11-04): if the pack or the engine changes, this fails before a slide
 * can show a card the model would not pick.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { liveKeyProblem, liveMatch, preparedCards } from "./liveMatch";

test("Concy's six prepared cards, numbered in pack order", () => {
  assert.deepEqual(preparedCards().map((c) => [c.n, c.card.id]), [
    [1, "l1teach-circle-1"], [2, "l1teach-circle-2"], [3, "l1teach-circle-3"],
    [4, "l1teach-triangle-1"], [5, "l1teach-triangle-2"], [6, "l1teach-triangle-3"],
  ]);
});

test("each tray drawing's ACTUAL matched card and name", () => {
  const got = (ref: string) => { const m = liveMatch(ref)!; return [m.matched.n, m.matched.card.id, m.classId]; };
  assert.deepEqual(got("doodle-l1-tray/l1tray-circle-1"), [1, "l1teach-circle-1", "circle"]);
  assert.deepEqual(got("doodle-l1-tray/l1tray-oval-1"), [2, "l1teach-circle-2", "circle"]);
  assert.deepEqual(got("doodle-l1-tray/l1tray-triangle-1"), [4, "l1teach-triangle-1", "triangle"]);
});

test("the validator's rule for live keys: real refs pass, typos fail, other keys are not its business", () => {
  assert.equal(liveKeyProblem("doodle-l1-cards"), null);
  assert.equal(liveKeyProblem("doodle-l1-cards:names"), null, "Intro 3's names-only cards");
  assert.equal(liveKeyProblem("doodle-l1-cards:numbers"), undefined, "an unknown variant is not a live key, so the validator's image check catches it");
  assert.equal(liveKeyProblem("doodle-l1-recap"), null, "the recap reads the child's records at render time");
  assert.equal(liveKeyProblem("doodle-l1-match:doodle-l1-tray/l1tray-oval-1"), null);
  assert.match(liveKeyProblem("doodle-l1-match:doodle-l1-tray/l1tray-ovel-1")!, /not a <pack>\/<cardId> that exists/);
  assert.match(liveKeyProblem("doodle-l1-match:l1tray-oval-1")!, /not a <pack>\/<cardId>/);
  assert.equal(liveKeyProblem("doodle-play-ai-part-0"), undefined);
});

test("an unknown drawing is null (the slide says so), never a guessed card", () => {
  assert.equal(liveMatch("doodle-l1-tray/no-such-card"), null);
  assert.equal(liveMatch("no-slash"), null);
});
