/** Paid Lesson 1 rebuild (7 Nov 2026, G1-5 N7–N9): Step 7 "One change, new
 *  name" and Step 10 "Make her sign". Every fact the boards state is proven
 *  here on the real prepared model and the app's own line reader; nothing is
 *  scripted. Run: `node --import tsx --test`. No network. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHANGE_LOOK_AGAIN, L1_FIND_CHANGES, L1_FIND_OFFER, L1_FIXTURES, cardNumber, clueContradicts, evidenceId, fixtureDoodle, hasFlatSide, inkBox, markAt, noteLine, pickRecap, runPrepared, signFeedback, snapClue, snapLine,
  type CompareEvidence, type L1Run, type SignEvidence,
} from "./l1Puzzles";
import { RECORD_MAX_CHARS, sanitizeRecords, toRecord, type DoodleRecord } from "./records";
import { recordView } from "./recordView";

const run = (ref: string) => { const r = runPrepared({ ref }, `t:${ref}`, 1); assert.ok(r, ref); return r as L1Run; };
const base = (taskId: string, id: string) => ({ id, at: 5, taskId, lessonVersion: "doodle-l1-name-check-2026-11" });

test("Step 7: the two triangles really get two different names, from cards 4 and 2", () => {
  const pointy = run(L1_FIXTURES.findTriangle), round = run(L1_FIXTURES.findRounded);
  assert.equal(pointy.returned, "triangle"); assert.equal(cardNumber(pointy.matchedCardId), 4);
  assert.equal(round.returned, "circle"); assert.equal(cardNumber(round.matchedCardId), 2);
});

test("Step 7 offers only the two triangles: her drawing is kept for Step 10", () => {
  assert.deepEqual([...L1_FIND_OFFER], [L1_FIXTURES.findTriangle, L1_FIXTURES.findRounded]);
  assert.ok(!(L1_FIND_OFFER as readonly string[]).includes(L1_FIXTURES.herDrawing));
});

test("'What changed?' never offers a true change as a wrong answer", () => {
  assert.deepEqual([...L1_FIND_CHANGES], ["corners", "sides", "color"]);
  // size is NOT offered because it really differs: rounding the corners shrank the drawing
  const span = (ref: string) => inkBox(fixtureDoodle(ref)!)!.span;
  assert.ok(span(L1_FIXTURES.findRounded) / span(L1_FIXTURES.findTriangle) < 0.9, "if the fixtures become the same size, 'size' may be offered again");
  assert.ok(!(L1_FIND_CHANGES as readonly string[]).includes("size"));
  assert.match(CHANGE_LOOK_AGAIN, /both have three/);
});

test("Step 10: the board says what is really under the child's tap on her drawing", () => {
  const her = fixtureDoodle(L1_FIXTURES.herDrawing)!;
  assert.equal(markAt(her, 0.5, 0.26)?.part, "straight", "the middle of the top side is flat");
  assert.equal(markAt(her, 0.45, 0.72)?.part, "straight", "the middle of the bottom side is flat");
  assert.equal(markAt(her, 0.77, 0.69)?.part, "round", "a rounded corner curves");
  assert.equal(markAt(her, 0.2, 0.3)?.part, "round");
  assert.equal(markAt(her, 0.95, 0.95), null, "a tap off the line is not a clue");
});

test("Step 10: her drawing gets Circle from card 2 on the real model", () => {
  const r = run(L1_FIXTURES.herDrawing);
  assert.equal(r.returned, "circle"); assert.equal(cardNumber(r.matchedCardId), 2);
});

test("Step 10 feedback: one true line per choice and part; ask-her is honest, never wrong", () => {
  const flat = { x: 0.5, y: 0.26, part: "straight" as const }, round = { x: 0.77, y: 0.69, part: "round" as const };
  assert.equal(signFeedback("circle", null), null, "no line before a clue");
  assert.deepEqual(signFeedback("circle", round), { ok: true, text: "That part curves round, and it has no pointy corners. Circle can go on her sign." });
  const keep = signFeedback("circle", flat)!;
  assert.equal(keep.ok, false); assert.match(keep.text, /flat side.*Do you still pick Circle\?/);
  assert.equal(signFeedback("triangle", round)!.ok, false);
  assert.match(signFeedback("triangle", round)!.text, /Count the pointy corners/);
  const ask = signFeedback("ask", flat)!;
  assert.equal(ask.ok, true); assert.equal(ask.neutral, true);
  assert.match(ask.text, /only knows Circle and Triangle/);
});

const sign = (over: Partial<SignEvidence> = {}): SignEvidence => ({ ...base("same-name-different-look", evidenceId("same-name-different-look", "sign")), kind: "sign", fixtureId: L1_FIXTURES.herDrawing, run: run(L1_FIXTURES.herDrawing), earlierName: "unsure", choice: "circle", mark: { x: 0.77, y: 0.69, part: "round" }, revisedFrom: "triangle", revisions: 1, ...over });

test("the recap shows her sign first, over every older result", () => {
  const inspect = { ...base("inspect-one-guess", "i"), kind: "inspect", offeredIds: [], predictedName: "circle", run: run(L1_FIXTURES.inspectCircle), judgment: "fits", clue: null };
  const pick = pickRecap([inspect, sign()]);
  assert.equal(pick?.kind, "sign"); assert.equal(pick?.sign, "circle");
  assert.deepEqual(pick?.drawing, { ref: L1_FIXTURES.herDrawing });
  assert.equal(pickRecap([inspect])?.kind, "inspect", "without a sign, the old order holds");
});

test("teacher rows: her sign, the clue part, Step 4's name and the first choice", () => {
  assert.equal(noteLine(sign()), "Her sign: Circle (AI said Circle (matched card 2); child's clue: a round part; in Step 4 they said Not sure; first chose Triangle).");
  const v = recordView(toRecord("same-name-different-look", sign()) as DoodleRecord);
  assert.equal(v.title, "Made her sign");
  assert.deepEqual(v.lines, ["Their sign: Circle", "Their clue: a round part", "In Step 4 they said: Not sure", "First chose: Triangle", "Changed their mind 1×"]);
  assert.equal(v.runs.length, 1); assert.deepEqual(v.runs[0].matched, { pack: "doodle-l1-teacher", cardId: run(L1_FIXTURES.herDrawing).matchedCardId });
  const ask = recordView(toRecord("same-name-different-look", sign({ choice: "ask", mark: null, revisedFrom: null, revisions: 0, earlierName: null })) as DoodleRecord);
  assert.deepEqual(ask.lines, ["Their sign: Ask the artist", "Their clue: none"]);
});

test("teacher rows for Step 7: the prediction, the FIRST reading and what they said changed", () => {
  const c: CompareEvidence = { ...base("compare-two-guesses", evidenceId("compare-two-guesses", "compare")), kind: "compare", offeredIds: [...L1_FIND_OFFER], tries: [{ inputId: L1_FIXTURES.findRounded, run: run(L1_FIXTURES.findRounded) }, { inputId: L1_FIXTURES.findTriangle, run: run(L1_FIXTURES.findTriangle) }], prediction: "same", comparison: "same", changed: "sides", changedTries: ["sides", "corners"] };
  assert.equal(noteLine(c), "Predicted same names; compared two actual AI results: 1) the rounded-corner triangle: AI said Circle (matched card 2); 2) the pointy triangle: AI said Triangle (matched card 4); child said the names were same; what changed: how many sides first, then the corners.");
  const v = recordView(toRecord("compare-two-guesses", c) as DoodleRecord);
  assert.ok(v.lines.includes("Predicted: same"));
  assert.ok(v.lines.includes("They said the names were: same"));
  assert.ok(v.lines.includes("What changed (first answer): how many sides; then the corners"));
  assert.equal(v.runs.length, 2);
});

test("a sign record fits the save cap and survives the record check", () => {
  const r = toRecord("same-name-different-look", sign());
  assert.ok(!("error" in r));
  assert.ok(JSON.stringify(r).length < RECORD_MAX_CHARS);
  // the client check mirrors the server's (api/_utils/doodleRecords.ts:43: any kind string ≤32 chars)
  assert.equal(sanitizeRecords([r]).length, 1, "a 'sign' record is kept: no api change needed");
});

test("Step 4 (N12): her drawing's flat side is a clue of its own, saved and read back truthfully", () => {
  const her = fixtureDoodle(L1_FIXTURES.herDrawing)!;
  assert.equal(hasFlatSide(her), true, "her drawing has long flat sides");
  assert.equal(hasFlatSide(fixtureDoodle(L1_FIXTURES.namer[0])!), false, "the round namer drawing has none, so no Flat side chip");
  const top = snapClue(her, "flat", 0.5, 0.26);
  assert.ok(top.ok && top.onFeature && top.clue.kind === "flat");
  assert.equal(snapLine("flat", top), "Yes, that side is flat. Circles have no flat sides.");
  const corner = snapClue(her, "flat", 0.77, 0.69);
  assert.ok(corner.ok && !corner.onFeature, "a rounded corner is not a flat side");
  assert.equal(snapLine("flat", corner), "That part curves round. A flat side is straight.");
  // the old bug: a round-edge mark on the flat top is NOT on its feature, and is recorded so
  const edgeOnTop = snapClue(her, "edge", 0.5, 0.26);
  assert.ok(edgeOnTop.ok && !edgeOnTop.onFeature);
  assert.equal(clueContradicts("circle", top.ok ? top.clue : null), true, "circles have no flat sides");
  assert.equal(clueContradicts("unsure", top.ok ? top.clue : null), false);
  const namer = { ...base("be-the-namer", "n"), kind: "namer" as const, pictureId: L1_FIXTURES.herDrawing, name: "unsure" as const, clue: top.ok ? top.clue : null, snapped: false, onFeature: true, contradiction: false, revisions: 0, revisedFrom: null };
  assert.equal(noteLine(namer), "Named her drawing Not sure, marked a flat side.");
});
