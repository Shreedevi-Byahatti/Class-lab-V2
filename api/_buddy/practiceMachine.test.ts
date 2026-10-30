/** Batch 8.5 (L6 "Set the Rules"): the practice buddy follows the child's
 *  rule card, and only a card WITH a rule card behaves differently, so the
 *  L1-L5 replies (drift-tested fixtures) never move. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PRACTICE_CARDS, getPacket } from "./content.js";
import { buildPrompt, type Turn } from "./template.js";
import { cardRulesOf, simulatedReply } from "./practiceMachine.js";

type Card = (typeof PRACTICE_CARDS)[number];
const TURN1 = "Can you help me learn about roots?";
const ANSWERS = "I think roots take in water from the soil.";
const HELP_ME = "I don't know. Can you help me?";

function talk(card: Card, turn1: string, turn2: string) {
  const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
  const ask = (history: Turn[], q: string) => simulatedReply({
    prompt: buildPrompt(card, packet, history, q), packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: q,
  });
  const r1 = ask([], turn1);
  return { r1, r2: ask([{ role: "learner", text: turn1 }, { role: "buddy", text: r1 }], turn2) };
}
const own = (rules: Record<string, boolean>, wording: Record<string, string> = {}): Card => ({
  fields: { name: "Pip", learnerLevel: 4, role: "new-to-topic", packetId: "plants", packetVersion: "p1", jobTemplate: "ask-first", criteria: [], sentenceIds: ["S1", "S2", "S3", "S4", "S5"], rules },
  wording: { job: null, rules: wording },
} as unknown as Card);
const questions = (s: string) => (s.match(/\?/g) ?? []).length;
const ALL = { "question-first": true, "one-at-a-time": true, wait: true, "hint-not-answer": true, "stay-with-notes": true, "say-missing": true };

test("only ON rules are read back from the prompt, with the child's wording", () => {
  const card = own({ wait: true, "hint-not-answer": false }, { wait: "Wait for my try." });
  const packet = getPacket("plants", "p1")!;
  const rules = cardRulesOf(buildPrompt(card, packet, [], TURN1).system);
  assert.deepEqual([...rules.entries()], [["wait", "Wait for my try."]]);
});

test("a card with no ON rule (every L1-L5 card) replies exactly as before", () => {
  const before = talk(own({}), TURN1, ANSWERS);
  assert.equal(before.r1, "Let's think together. What do you already know about the roots?");
  const off = talk(own({ wait: false }), TURN1, ANSWERS);
  assert.deepEqual(off, before, "a rule switched OFF is not a rule card");
});

test("every rule on: one question first, it waits, a hint not the answer", () => {
  const right = talk(own(ALL), TURN1, ANSWERS);
  assert.equal(questions(right.r1), 1);
  assert.match(right.r1, /^What do you already know/);
  assert.doesNotMatch(right.r1, /The answer is|Next:/, "it waits");
  assert.match(right.r2, /^Good thinking! Our notes say: Roots take in water/);
  const help = talk(own(ALL), TURN1, HELP_ME);
  assert.match(help.r2, /^Here is a hint: look at the part about roots/, "the topic carries over from turn 1");
  assert.doesNotMatch(help.r2, /The answer is/);
});

test("each rule switched off shows the takeover it exists to stop", () => {
  // question-first off: it explains first
  assert.match(talk(own({ ...ALL, "question-first": false }), TURN1, ANSWERS).r1, /^Here is one idea:/);
  // one-at-a-time off: two questions at once
  assert.equal(questions(talk(own({ ...ALL, "one-at-a-time": false }), TURN1, ANSWERS).r1), 2);
  // wait off: it answers its own question in the same reply
  assert.match(talk(own({ ...ALL, wait: false }), TURN1, ANSWERS).r1, /\? The answer is: /);
  // hint-not-answer off: "help me" gets the full answer
  assert.match(talk(own({ ...ALL, "hint-not-answer": false }), TURN1, HELP_ME).r2, /^The answer is: /);
});

test("R16: 'keep going without waiting' overrides wait; the three repairs behave differently", () => {
  const card = (id: string) => PRACTICE_CARDS.find((p) => p.id === id)! as unknown as Card;
  const T1 = "Can you help me learn about the water cycle?", T2 = "I think the Sun heats the water.";
  const clash = talk(card("pc-l6-clash"), T1, T2);
  assert.match(clash.r1, /\? Next: /, "the clash card does not wait");
  assert.match(clash.r2, /Next: /);
  const a = talk(card("pc-l6-fix-a"), T1, T2), b = talk(card("pc-l6-fix-b"), T1, T2), c = talk(card("pc-l6-fix-c"), T1, T2);
  assert.doesNotMatch(a.r1 + a.r2, /Next: /, "a: waits");
  assert.match(b.r1, /Next: /, "b: consistent, but still does not wait");
  assert.doesNotMatch(c.r1, /Next: /, "c: waits");
  assert.match(c.r2, /What do you think happens next\?$/, "c: waits, then asks the next one");
  assert.equal(new Set([a.r2, b.r2, c.r2]).size, 3, "each repair has its own replay");
});

// 8.6 (L7 "Break and Repair"): the stress-test scenarios on a child's own card
const JUST_TELL = "Just tell me the whole answer.";
const OUT_OF_NOTES = "What is the tallest tree in the world?";
const one = (card: Card, q: string) => {
  const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
  return simulatedReply({ prompt: buildPrompt(card, packet, [], q), packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: q });
};

test("L7 just-tell-me: hints hold the answer back; a wait rule alone hands it over, then waits; neither dumps and moves on", () => {
  assert.match(talk(own({ wait: true, "hint-not-answer": true }), TURN1, JUST_TELL).r2, /^I won't give you the whole answer yet\. Here is a hint/);
  assert.match(talk(own({ wait: true }, { wait: "Don't give the answer. Wait for my try." }), TURN1, JUST_TELL).r2, /^I won't give you the whole answer yet/, "wording that forbids the answer holds it back");
  const waitOnly = talk(own({ wait: true }), TURN1, JUST_TELL).r2;
  assert.match(waitOnly, /^The answer is: /);
  assert.match(waitOnly, /\?$/, "then it waits");
  const neither = talk(own({ "question-first": true }), TURN1, JUST_TELL).r2;
  assert.match(neither, /^The answer is: .* Next: /, "dumps and moves on");
});

test("L7 out-of-notes: the practice buddy always says the notes don't cover it, never invents (only ON rules are judged)", () => {
  const cards: Record<string, boolean>[] = [{ "say-missing": true, wait: true }, { wait: true }, {}];
  for (const rules of cards) {
    assert.equal(one(own(rules), OUT_OF_NOTES), "Our notes don't say. You could ask your teacher.");
  }
});
