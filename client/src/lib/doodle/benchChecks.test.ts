/** The bench's look-again and summary rules, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { assertedGroup, checkAgreesWithDeclaration, declarationFitsSlot, nameClashes, demoCheckContradicts, demoSummary, rowSentences, testCheckContradicts, undecidedWrongTries } from "./benchChecks";

const circle = { id: "c1", classId: "circle" };
const triangle = { id: "t1", classId: "triangle" };
const oval = { id: "o1", classId: "circle", tag: "ambiguous" };

test("demo: 'did not match' on a RIGHT guess contradicts a clear card", () => {
  assert.equal(demoCheckContradicts("not-what-i-drew", "circle", circle), true);
});
test("demo: 'it matched' on a WRONG guess contradicts a clear card", () => {
  assert.equal(demoCheckContradicts("matches", "triangle", circle), true);
});
test("demo: an honest check never gets a look-again", () => {
  assert.equal(demoCheckContradicts("matches", "circle", circle), false);
  assert.equal(demoCheckContradicts("not-what-i-drew", "circle", triangle), false);
});
test("demo: 'not sure' and tricky cards never contradict", () => {
  assert.equal(demoCheckContradicts("unclear", "triangle", circle), false);
  assert.equal(demoCheckContradicts("matches", "triangle", oval), false);
  assert.equal(demoCheckContradicts("not-what-i-drew", "circle", oval), false);
});

test("demo summary reports the learner, not the child's taps (the 'matched 0' bug)", () => {
  // the L1 tray: circle, triangle, a tricky oval; the learner got the clear two right
  const line = demoSummary([circle, triangle, oval], ["circle", "triangle", "triangle"]);
  assert.equal(line, "You tried 3 new drawings. In these tries it matched 2 of the 2 clear ones. One was tricky, so not sure was a fair answer. People still need to check.");
});
test("demo summary counts a wrong guess as not matched", () => {
  assert.match(demoSummary([circle, triangle], ["triangle", "triangle"]), /matched 1 of the 2 clear ones\. People still need to check\.$/);
});

test("test pad: what the child's check says the drawing is", () => {
  assert.equal(assertedGroup("use", "circle"), "circle");
  assert.equal(assertedGroup("relabel", "circle", "triangle"), "triangle");
  assert.equal(assertedGroup("neither", "circle"), "outside");
});
test("test pad: a cloud accepted as a circle contradicts 'Draw a cloud'", () => {
  assert.equal(testCheckContradicts("use", "circle", undefined, "outside"), true);
  assert.equal(testCheckContradicts("neither", "circle", undefined, "outside"), false);
});
test("test pad: saying the triangle prompt was a circle contradicts it", () => {
  assert.equal(testCheckContradicts("use", "circle", undefined, "triangle"), true);
  assert.equal(testCheckContradicts("relabel", "circle", "triangle", "triangle"), false);
  assert.equal(testCheckContradicts("use", "triangle", undefined, "triangle"), false);
});
test("test pad: no expectation, no look-again", () => {
  assert.equal(testCheckContradicts("use", "circle", undefined, undefined), false);
  assert.equal(testCheckContradicts("neither", "circle", undefined, undefined), false);
});

test("declare: the slot stays closed until the child draws what it asks for", () => {
  assert.equal(declarationFitsSlot("circle", "triangle"), false);
  assert.equal(declarationFitsSlot("triangle", "triangle"), true);
  assert.equal(declarationFitsSlot("outside", "outside"), true);
  assert.equal(declarationFitsSlot("circle", undefined), true);
});
test("declare: the check must agree with what the child said they drew", () => {
  assert.equal(checkAgreesWithDeclaration("use", "circle", "circle"), true);
  assert.equal(checkAgreesWithDeclaration("relabel", "circle", "circle"), false, "a right guess is not 'not what I drew'");
  assert.equal(checkAgreesWithDeclaration("relabel", "triangle", "circle"), true);
  assert.equal(checkAgreesWithDeclaration("use", "triangle", "circle"), false, "a wrong guess is not a match");
  assert.equal(checkAgreesWithDeclaration("neither", "circle", "circle"), false);
  assert.equal(checkAgreesWithDeclaration("neither", "circle", "outside"), true, "a cloud: only Neither fits");
  assert.equal(checkAgreesWithDeclaration("use", "circle", "outside"), false, "a cloud accepted as a circle never passes");
  assert.equal(checkAgreesWithDeclaration("relabel", "circle", "outside"), false);
});
test("declare: a name the drawing clearly contradicts is never saved (L6/L7 played on staging)", () => {
  const order = ["circle", "triangle"];
  assert.equal(nameClashes("circle", "triangle", order), true, "a triangle named Circle");
  assert.equal(nameClashes("outside", "circle", order), true, "a clear circle named Something else");
  assert.equal(nameClashes("triangle", "triangle", order), false);
  assert.equal(nameClashes("outside", null, order), false, "unsure geometry never refuses (a cloud, a star)");
  assert.equal(nameClashes(null, "circle", order), false, "nothing named yet");
  assert.equal(nameClashes("star", "circle", ["star", "heart"]), false, "only the lesson's own groups count");
});
test("tricky: only this step's wrong tries without a decision are pending", () => {
  const ts = [
    { cardId: "a", judgment: "matches", taskId: "s3" },
    { cardId: "b", judgment: "not-what-i-drew", taskId: "s3" },
    { cardId: "c", judgment: "neither", taskId: "s3" },
    { cardId: "d", judgment: "neither", taskId: "s5" },
    { cardId: null, judgment: "neither", taskId: "s3" },
  ];
  assert.deepEqual(undecidedWrongTries(ts, "s3", new Set(["c"])).map((t) => t.cardId), ["b"]);
});

test("what happened: the true sentence uses the child's real count; three different options", () => {
  for (const [r, n, truth] of [[3, 4, "It got 3 right and 1 wrong."], [4, 4, "It got all 4 right."], [0, 4, "It got none right."], [2, 4, "It got 2 right and 2 wrong."]] as const) {
    const s = rowSentences(r, n);
    assert.equal(s.truth, truth);
    assert.equal(s.options.length, 3);
    assert.equal(new Set(s.options).size, 3);
    assert.ok(s.options.includes(truth));
  }
});
