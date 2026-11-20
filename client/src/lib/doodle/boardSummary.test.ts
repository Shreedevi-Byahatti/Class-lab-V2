/** Teacher-panel lines for the Teach the Machine boards (boardSummary.ts). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answerLine, checkSummary, checkTogetherSummary, claimSummary, guideSummary, nameDecisionSummary, predictSummary, reviewSummary,
  puzzleSummary, questionSummary, referenceSummary, shelfSummary, sneakySummary, sortSummary, tourSummary, worldPlanSummary,
} from "./boardSummary";

const clean = (lines: string[]) => {
  assert.ok(lines.length > 0 && lines.length <= 12, "1 to 12 lines");
  for (const l of lines) {
    assert.ok(l.length <= 160, `line too long: ${l}`);
    assert.ok(!/[—–]/.test(l), `dash in: ${l}`);
  }
  return lines;
};

test("answerLine: first try, wrong then right, unanswered", () => {
  assert.equal(answerLine("Who built the AI?", ["People"]), "Who built the AI?: People (right on the first try)");
  assert.equal(answerLine("Who built the AI?", ["It appeared by magic", "People"]),
    "Who built the AI?: People (right after 1 wrong try: 'It appeared by magic')");
  assert.match(answerLine("Q", ["a", "b", "c"]), /right after 2 wrong tries: 'a', 'b'/);
  assert.equal(answerLine("Q", []), "Q: not answered");
});

test("sort: names, wrong taps, why", () => {
  const lines = clean(sortSummary({
    named: [{ picture: 1, name: "Circle" }, { picture: 2, name: "Triangle" }, { picture: 3, name: "Circle" }, { picture: 4, name: "Triangle" }],
    wrongNames: 2, explanation: ["To decorate the picture", "To tell the AI the group"],
  }));
  assert.equal(lines[0], "Named 4 of 4 pictures: Picture 1 Circle, Picture 2 Triangle, Picture 3 Circle, Picture 4 Triangle");
  assert.equal(lines[1], "Tapped the wrong name 2 times before it fit");
  assert.match(lines[2], /To tell the AI the group \(right after 1 wrong try: 'To decorate the picture'\)/);
  assert.equal(sortSummary({ named: [], wrongNames: 0, explanation: [] })[1], "Every name fit on the first tap");
});

test("list: tricky tour for own list and Concy's sample", () => {
  const own = clean(tourSummary({ owner: "their own", total: 2, isSample: false,
    opened: [{ said: "Circle", status: "Tricky" }, { said: null, status: "Not one of its shapes" }] }));
  assert.equal(own[0], "Opened 2 of 2 tricky drawings on their own Tricky List");
  assert.equal(own[2], "Drawing 2: AI said nothing, shown as Not one of its shapes");
  const sample = tourSummary({ owner: "Concy's", total: 1, isSample: true, opened: [{ said: "Circle", status: "Tricky" }] });
  assert.equal(sample[0], "Opened 1 of 1 tricky drawing on Concy's Tricky List");
  assert.match(sample[1], /their own list was empty/i);
});

test("practice identity/jobs: one line per puzzle with wrong tries", () => {
  const lines = clean(puzzleSummary({ items: [
    { question: "Who built the AI for the booth?", picks: ["People"] },
    { question: "What did Concy use to teach her picture AI?", picks: ["A person inside the screen", "Pictures with names"] },
  ] }));
  assert.equal(lines.length, 2);
  assert.match(lines[0], /People \(right on the first try\)/);
  assert.match(lines[1], /right after 1 wrong try: 'A person inside the screen'/);
});

test("practice predict: prediction, result, comparison", () => {
  const lines = clean(predictSummary({ prediction: null, answer: "Triangle", comparePicks: ["Same name", "I chose Not sure"] }));
  assert.equal(lines[0], "Predicted: Not sure");
  assert.equal(lines[1], "The AI said: Triangle");
  assert.match(lines[2], /I chose Not sure \(right after 1 wrong try: 'Same name'\)/);
  assert.equal(predictSummary({ prediction: "Circle", answer: "Circle", comparePicks: [] }).length, 2);
});

test("practice trace and debug parts", () => {
  const shelf = clean(shelfSummary({ groupsOpened: ["Triangle", "Circle"], aiSaid: "Circle", similarName: "Circle" }));
  assert.equal(shelf[0], "Looked closely at the groups: Triangle, Circle");
  const check = clean(checkTogetherSummary({ aiSaid: "Circle", picks: ["Accept it", "Say it does not match"] }));
  assert.match(check[1], /Say it does not match \(right after 1 wrong try: 'Accept it'\)/);
  const name = clean(nameDecisionSummary({ kind: "debug", shown: "Triangle", picks: ["Triangle", "Circle"] }));
  assert.match(name[0], /wrong name Triangle: Circle \(right after 1 wrong try: 'Triangle'\)/);
  assert.match(nameDecisionSummary({ kind: "missing", shown: "Circle", picks: ["Triangle"] })[0], /^Name missing from the teaching example: Triangle/);
});

test("practice referenceActivity: steps, select, order, hypothesis", () => {
  const steps = clean(referenceSummary({ title: "Does it fit?", steps: [
    { prompt: "Does the name fit?", picks: ["Yes"] },
    { prompt: "What should we do?", picks: ["Ignore it", "Fix the name"] },
  ] }));
  assert.ok(!steps.some((l) => l.startsWith("Activity:")), "no 'Activity:' line; the step name already says it");
  assert.match(steps[1], /Fix the name \(right after 1 wrong try: 'Ignore it'\)/);

  // the same question of several pictures is numbered (doodle-l7 s1)
  const same = clean(referenceSummary({ title: "Names", steps: [
    { prompt: "Which name fits the picture?", picks: ["Circle"] },
    { prompt: "Which name fits the picture?", picks: ["Circle", "Triangle"] },
  ] }));
  assert.match(same[0], /^Picture 1, Which name fits the picture\?: Circle/);
  assert.match(same[1], /^Picture 2, Which name fits the picture\?: Triangle/);

  const select = clean(referenceSummary({ title: "Pick the triangles", selectedLabels: ["Triangle A", "Triangle B", "Triangle C"], checkTaps: 2 }));
  assert.equal(select[0], "Kept: Triangle A, Triangle B, Triangle C (checked 2 times)");

  const order = clean(referenceSummary({ title: "Put the steps in order", order: { final: ["Draw", "Name", "Teach"], wrongTaps: 3 } }));
  assert.equal(order[0], "Final order: 1. Draw, 2. Name, 3. Teach");
  assert.equal(order[1], "Wrong taps while ordering: 3");

  const hyp = clean(referenceSummary({ title: "Plan a test", inspected: "Result 2: AI said Circle, child said did not match",
    hypothesis: "A sideways triangle", reason: "It looks different from some examples" }));
  assert.equal(hyp[0], "Inspected: Result 2: AI said Circle, child said did not match");
  assert.equal(hyp[1], "Chose to test: A sideways triangle");
  assert.equal(hyp[2], "Because: It looks different from some examples");
});

test("world-plan lines", () => {
  const lines = clean(worldPlanSummary({ sides: [
    { shape: "Circle", world: "Ocean", action: "Splash" }, { shape: "Triangle", world: "Space", action: "Blast off" },
  ] }));
  assert.deepEqual(lines, ["Circle: in Ocean, Splash", "Triangle: in Space, Blast off"]);
});

test("sneaky: what moved and before/after accuracy", () => {
  const lines = clean(sneakySummary({ movedFrom: "Circle", movedTo: "Triangle",
    before: ["Circle", "Circle", "Circle"], after: ["Triangle", "Circle", "Triangle"], truth: ["Triangle", "Circle", "Triangle"] }));
  assert.equal(lines[0], "Found the sneaky card: it was named Circle, moved to Triangle");
  assert.match(lines[1], /right on 1 of 3 test pictures \(said Circle, Circle, Circle\)/);
  assert.match(lines[2], /right on 3 of 3 \(said Triangle, Circle, Triangle\)/);
});

test("check: moved, taken out, kept", () => {
  const lines = clean(checkSummary({ practice: false, cards: [
    { was: "Circle", answer: "Circle" }, { was: "Circle", answer: "Triangle" }, { was: "Triangle", answer: "out" }, { was: "Triangle", answer: "Triangle" },
  ] }));
  assert.equal(lines[0], "Checked 4 cards: moved 1, took out 1, kept 2");
  assert.deepEqual(lines.slice(1), ["Card 2: moved from Circle to Triangle", "Card 3 (was Triangle): taken out, not a clear shape"]);
  const practice = checkSummary({ practice: true, cards: [{ was: "Circle", answer: "Circle" }] });
  assert.match(practice[0], /\(Concy's practice trays\): moved 0, took out 0, kept 1/);
  assert.equal(practice.length, 1);
});

test("guide, question, claim", () => {
  const guide = clean(guideSummary({ use: 3, useRight: 2, ask: 1 }));
  assert.deepEqual(guide, ["Put up the booth guide", "Use it for: 3 pictures (the AI was right on 2)", "Ask the maker about: 1 picture"]);
  assert.deepEqual(clean(questionSummary({ card: "Tiny circle", title: "Small circles" })), ["Picked: Tiny circle", "Will test: Small circles"]);
  const claim = clean(claimSummary({ wrongPicks: ["The AI is always right"], right: "The AI was right 3 of 4 times" }));
  assert.match(claim[0], /^Which sentence do your tries allow\?: The AI was right 3 of 4 times \(right after 1 wrong try: 'The AI is always right'\)$/);
});

test("review (F-02): moves, take-outs and the first decision reach the teacher", () => {
  const lines = clean(reviewSummary({ cards: [
    { n: 1, was: "Circle", final: "Circle", picks: ["Circle"] },
    { n: 4, was: "Circle", final: "Triangle", picks: ["Circle", "Triangle"] },
    { n: 6, was: "Triangle", final: "out", picks: ["out"] },
    { n: 7, was: "Triangle", final: "Triangle", picks: ["out", "Triangle"] },
  ] }));
  assert.equal(lines[0], "Named 4 cards: moved 1, took out 1, kept 2");
  assert.ok(lines.includes("Card 4: moved from Circle to Triangle, first said 'Circle' then looked again"));
  assert.ok(lines.includes("Card 6 (was Triangle): taken out, not a clear shape"));
  assert.ok(lines.includes("Card 7: kept in Triangle, first said 'not a clear shape' then looked again"));
  assert.equal(lines.length, 4, "a card kept on the first try adds no line");
});
