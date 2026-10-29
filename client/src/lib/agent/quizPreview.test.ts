import test from "node:test";
import assert from "node:assert/strict";
import { answerResult, isPlayable, parseQuizFile, previewStage, quizRecord, score, shownCards, sourceLabel, MAX_SHOWN } from "./quizPreview";
import { mergeAgentLab } from "./quizMasterLab";

const card = (q: string, extra: Record<string, unknown> = {}) => ({ question: q, ...extra });
const four = { options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Steam"], answer: "Carbon dioxide" };

test("stage 1: one question-only card", () => {
  const r = parseQuizFile(JSON.stringify(card("Which gas do leaves take in?")));
  assert.equal(r.problem, "");
  assert.equal(previewStage(r.cards), "one");
  assert.equal(isPlayable(r.cards[0]!), false);
});

test("stage 2: one card with 4 buttons is playable", () => {
  const r = parseQuizFile(JSON.stringify(card("Which gas?", four)));
  assert.equal(previewStage(r.cards), "options");
  assert.equal(answerResult(r.cards[0]!, "Carbon dioxide"), "right");
  assert.equal(answerResult(r.cards[0]!, "Oxygen"), "wrong");
});

test("stage 3: badges come only from the file", () => {
  const r = parseQuizFile(JSON.stringify(card("Which gas?", { ...four, from_book: true, sealed: true })));
  assert.equal(r.cards[0]!.fromBook, true);
  assert.equal(r.cards[0]!.sealed, true);
  const plain = parseQuizFile(JSON.stringify(card("Which gas?", { ...four, from_book: "yes" })));
  assert.equal(plain.cards[0]!.fromBook, false, "only true counts, never a truthy string");
});

test("stage 4: 5-10 cards make a quiz; more are counted, not drawn", () => {
  const many = Array.from({ length: 12 }, (_, i) => card(`Q${i + 1}`, four));
  const r = parseQuizFile(JSON.stringify(many));
  assert.equal(previewStage(r.cards), "quiz");
  const { shown, hidden } = shownCards(r.cards);
  assert.equal(shown.length, MAX_SHOWN);
  assert.equal(hidden, 2);
  assert.deepEqual(score(r.cards, { 0: "Carbon dioxide", 1: "Oxygen" }), { right: 1, answered: 2, playable: 12 });
});

test("a card the game can't play is shown with its reason, never fixed up", () => {
  const notIn = parseQuizFile(JSON.stringify(card("Which gas?", { options: ["A", "B", "C", "D"], answer: "E" })));
  assert.equal(notIn.cards[0]!.problem, "its answer is not one of the options");
  assert.equal(answerResult(notIn.cards[0]!, "A"), "unplayable");
  const three = parseQuizFile(JSON.stringify(card("Which gas?", { options: ["A", "B", "C"], answer: "A" })));
  assert.match(three.cards[0]!.problem, /3 options/);
});

test("a file that isn't a quiz says why and draws nothing", () => {
  assert.match(parseQuizFile("Sure! Here is your quiz: {").problem, /not valid JSON/);
  assert.match(parseQuizFile("[]").problem, /no cards/);
  assert.match(parseQuizFile(JSON.stringify([{ q: "x" }])).problem, /no "question"/);
  assert.equal(parseQuizFile("[]").cards.length, 0);
});

test("provenance labels are honest", () => {
  assert.match(sourceLabel("fixture"), /not a real recording/);
  assert.match(sourceLabel("recorded"), /recorded/);
  assert.equal(quizRecord("{}", "t", "none").problem.length > 0, true);
});

test("merge keeps the newer quiz preview", () => {
  const older = quizRecord(JSON.stringify(card("old")), "t", "none", 1);
  const newer = quizRecord(JSON.stringify(card("new")), "t", "none", 2);
  assert.equal(mergeAgentLab({ quiz: newer }, { quiz: older })!.quiz!.cards[0]!.question, "new");
  assert.equal(mergeAgentLab({ quiz: older }, { quiz: newer })!.quiz!.cards[0]!.question, "new");
  assert.equal(mergeAgentLab({ quiz: older }, {})!.quiz!.cards[0]!.question, "old");
});
