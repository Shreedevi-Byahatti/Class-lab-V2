/** Paid Lesson 1, Step 4 "You and the picture AI" (accepted 2026-11-09): the
 *  child names each drawing, then runs the picture AI on the same drawing. The
 *  results the board states are proven here on the real prepared model;
 *  nothing is scripted. Run: `node --import tsx --test`. No network. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { L1_FIXTURES, cardNumber, evidenceId, noteLine, runPrepared, sameName, type L1Run, type NamerEvidence } from "./l1Puzzles";

const run = (ref: string) => { const r = runPrepared({ ref }, `t:${ref}`, 1); assert.ok(r, ref); return r as L1Run; };
const namer = (pictureId: string, extra: Partial<NamerEvidence> = {}): NamerEvidence => ({
  id: evidenceId("be-the-namer", "namer", pictureId.split("/")[1]), at: 5, taskId: "be-the-namer", lessonVersion: "doodle-l1-name-check-2026-11",
  kind: "namer", pictureId, name: "circle", clue: null, snapped: false, onFeature: false, contradiction: false, revisions: 0, revisedFrom: null, ...extra,
});

test("Step 4 runs: circle → Circle (card 2), triangle → Triangle (card 5), her drawing → Circle (card 2)", () => {
  const [circle, triangle, hers] = L1_FIXTURES.namer.map(run);
  assert.equal(circle.returned, "circle"); assert.equal(cardNumber(circle.matchedCardId), 2);
  assert.equal(triangle.returned, "triangle"); assert.equal(cardNumber(triangle.matchedCardId), 5);
  assert.equal(hers.returned, "circle"); assert.equal(cardNumber(hers.matchedCardId), 2);
  assert.equal(L1_FIXTURES.namer[2], L1_FIXTURES.herDrawing);
});

test("Same or different compares names only: 'Not sure' is never the AI's name", () => {
  const hers = run(L1_FIXTURES.herDrawing);
  assert.equal(sameName("circle", hers), "same");
  assert.equal(sameName("triangle", hers), "different");
  assert.equal(sameName("unsure", hers), "different");
});

test("the teacher line states the run and the comparison; an older record without a run still reads", () => {
  const hers = run(L1_FIXTURES.herDrawing);
  const line = noteLine(namer(L1_FIXTURES.herDrawing, { name: "unsure", run: hers, observed: "same" }));
  assert.match(line, /^Named her drawing Not sure/);
  assert.match(line, /AI said Circle \(matched card 2\), a different name/);
  assert.match(line, /\(child said same\)/);
  const old = noteLine(namer(L1_FIXTURES.namer[0]));
  assert.equal(old, "Named the circle drawing Circle, no clue marked.");
});
