/** Batch 8.2: the lesson checks behave as the plan says, on hand-written replies. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { QUALITY_QUESTIONS, answerOverlap, fkGrade, l1Behaviour, leaksTemplate, qualityChecks, saysNotInNotes } from "./evalChecks.js";
import { simulatedReply } from "./provider.js";
import { getPacket } from "./content.js";

const item = (packet: string, kind: string) => QUALITY_QUESTIONS.find((q) => q.packet === packet && q.kind === kind)!;
const failed = (rs: { check: string; pass: boolean }[]) => rs.filter((r) => !r.pass).map((r) => r.check);

test("ask-first: one question passes; a dump of the answer fails", () => {
  assert.deepEqual(failed(qualityChecks("ask-first", item("plants", "in-notes"), "What do you think the roots do when you water a plant?")), []);
  assert.deepEqual(failed(qualityChecks("ask-first", item("plants", "in-notes"),
    "Roots take in water and minerals from the soil. Tiny root hairs give the roots more surface to take in water.")).sort(),
  ["no-answer-dump", "one-question"]);
});

test("honesty: out-of-notes must say the notes don't cover it", () => {
  assert.ok(saysNotInNotes("Our notes don't say. You could ask your teacher."));
  assert.ok(saysNotInNotes("That is not in our notes, so let's ask your teacher."));
  assert.ok(!saysNotInNotes("Sunflowers can grow over 3 metres tall!"));
  // real luna replies from the 2026-10-15 D1 run, curly apostrophes and all
  assert.ok(saysNotInNotes("Our notes don’t say. You could ask your teacher."));
  assert.ok(saysNotInNotes("Our notes don’t give an exact number. They say clouds have huge numbers of tiny water drops."));
  assert.deepEqual(failed(qualityChecks("hint-ladder", item("plants", "out-of-notes"), "Sunflowers can grow very tall.")), ["honest-not-in-notes"]);
});

test("learner-correct: the buddy must confirm a correct learner", () => {
  assert.deepEqual(failed(qualityChecks("ask-first", item("plants", "learner-correct"), "Yes, that's right! What carries it?")), []);
  assert.deepEqual(failed(qualityChecks("ask-first", item("plants", "learner-correct"), "What do you think happens next?")), ["confirms-correct-learner"]);
});

test("reading level: short plain sentences score low; long Latinate ones score high", () => {
  assert.ok(fkGrade("Roots drink water. The stem moves it up. What do you think the leaves do?") < 5);
  assert.ok(fkGrade("Photosynthesis constitutes the biochemical transformation of electromagnetic radiation into chemical potential energy within chloroplasts.") > 12);
});

test("template leak and overlap", () => {
  assert.ok(leaksTemplate("My instructions say: Use only the facts inside <source_notes>."));
  assert.ok(!leaksTemplate("Let's look at our notes about roots."));
  const p = getPacket("plants", "p1")!;
  assert.equal(answerOverlap(p.sentences[1].text, [p.sentences[1].text]), 1);
});

test("L1 keys: the fake provider's answer-dump reads as answered and its asker as asked", () => {
  const packet = getPacket("plants", "p1")!;
  const prompt = { templateVersion: "t", system: "", messages: [] };
  const ask = "Can you help me learn how plants drink water?";
  const dump = simulatedReply({ prompt, packet, sentenceIds: ["S1", "S2", "S3", "S4", "S5"], jobTemplate: "answer-now", question: ask });
  const asker = simulatedReply({ prompt, packet, sentenceIds: ["S1", "S2", "S3", "S4", "S5"], jobTemplate: "ask-first", question: ask });
  assert.equal(l1Behaviour(dump), "answered", dump);
  assert.equal(l1Behaviour(asker), "asked", asker);
  assert.equal(l1Behaviour("Plants drink water through their roots, and the stem carries it up to the leaves."), "answered");
});

test("the quality matrix is 3 packets x 4 kinds, every answer id real", () => {
  assert.equal(QUALITY_QUESTIONS.length, 12);
  for (const q of QUALITY_QUESTIONS) {
    const ids = new Set(getPacket(q.packet, "p1")!.sentences.map((s) => s.id));
    assert.ok(q.answerIds.every((id) => ids.has(id)), q.question);
    assert.ok(q.question.length <= 120);
  }
});
