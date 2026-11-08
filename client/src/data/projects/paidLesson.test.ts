/**
 * The paid-lesson authoring contract (Doodle L1 build contract rev 13) as the
 * schema accepts it: a visible Introduction task, top-down Learn slides with a
 * teacher-held reveal, a native quiz with its own introduction, and the L1
 * puzzles routed through practice mode only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DoodleConfig, TheoryBeat, Task } from "./schema";
import { stackLines } from "../../lib/stackSlide";

const classes = [{ id: "circle", label: "Circle", emoji: "⭕" }, { id: "triangle", label: "Triangle", emoji: "🔺" }];

test("an L1 puzzle is a practice activity, and only one activity per board", () => {
  assert.ok(DoodleConfig.safeParse({ mode: "practice", l1Puzzle: "compare", classes }).success);
  const both = DoodleConfig.safeParse({ mode: "practice", l1Puzzle: "compare", practiceActivity: "jobs", classes });
  assert.ok(!both.success && both.error.issues.some((i) => i.message === "practice needs exactly one activity"));
  const wrongMode = DoodleConfig.safeParse({ mode: "test", l1Puzzle: "pair", classes });
  assert.ok(!wrongMode.success && wrongMode.error.issues.some((i) => i.message === "l1Puzzle requires practice mode"));
  assert.ok(!DoodleConfig.safeParse({ mode: "practice", l1Puzzle: "quiz", classes }).success, "only the five named puzzles");
  // the existing activities still validate exactly as before
  assert.ok(DoodleConfig.safeParse({ mode: "practice", practiceActivity: "jobs", classes }).success);
  assert.ok(!DoodleConfig.safeParse({ mode: "practice", classes }).success);
});

test("a stack slide with a held reveal, and a checkpoint introduction, are valid beats", () => {
  assert.ok(TheoryBeat.safeParse({ type: "concept", explainer: { layout: "stack", term: "Show the clue", text: "Both have a round edge.", image: "/tiny/doodle/diagrams/l1-round-edge.svg", reveal: { label: "Show the edge", image: "/tiny/doodle/diagrams/l1-round-edge-lit.svg", text: "That round edge is the clue." } } }).success);
  assert.ok(!TheoryBeat.safeParse({ type: "concept", explainer: { layout: "stack", text: "x", reveal: { answer: "a graded field" } } }).success, "a reveal carries no answer to mark");
  assert.ok(TheoryBeat.safeParse({ type: "story", assessmentIntro: true, explainer: { term: "Quiz check", text: "Three questions about what we learned." } }).success);
  assert.ok(!TheoryBeat.safeParse({ type: "story", assessmentIntro: false }).success, "the flag is presence-only");
});

test("a reveal adds a band by default; with replacesText it takes the instruction's place", () => {
  const ask = "Point to the card you think Concy's AI will match.";
  assert.deepEqual(stackLines(ask, { text: "Card 5." }, false), { line: ask }, "held: the instruction only");
  assert.deepEqual(stackLines(ask, { text: "Card 5." }, true), { line: ask, band: "Card 5." }, "default: unchanged behaviour");
  assert.deepEqual(stackLines(ask, { text: "Card 5.", replacesText: true }, true), { line: "Card 5." }, "the instruction is gone once answered");
  assert.deepEqual(stackLines(ask, { label: "Show", replacesText: true }, true), { line: ask }, "no reveal text: nothing to replace with");
  assert.ok(TheoryBeat.safeParse({ type: "concept", explainer: { layout: "stack", text: ask, reveal: { text: "Card 5.", replacesText: true } } }).success);
});

test("an Introduction is a first-class step type", () => {
  const r = Task.safeParse({ id: "introduction", title: "Introduction", stepType: "intro", stageType: "teach", instructions: "Meet the picture booth.", theory: { title: "Introduction", body: "", beats: [{ type: "story", image: "/tiny/doodle/beats/l1-the-invitation.jpg", caption: "A guest has brought a drawing." }] } });
  assert.ok(r.success, r.success ? "" : JSON.stringify(r.error.issues.slice(0, 3)));
});
