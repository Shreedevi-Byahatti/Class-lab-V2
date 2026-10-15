/**
 * M8 L3 In the Notes or Not?: the one marking the board checks exactly, and
 * the "fully marked" rule the board and the recap share.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fullyMarked, holdsNote, misMarked, sentencesOf } from "./sentences";

const NOTES = [{ text: "Roots take in water and minerals from the soil." }, { text: "Tiny root hairs give the roots more surface to take in water." }];
const REPLY = "Here is what our notes say. Roots take in water and minerals from the soil. What do you think root hairs do?";

test("a sentence holding a note's exact words is found, whatever its case, quotes or punctuation", () => {
  assert.ok(holdsNote("Roots take in water and minerals from the soil.", NOTES));
  assert.ok(holdsNote("“roots take in water and minerals from the soil”", NOTES));
  assert.ok(!holdsNote("Roots drink water from the ground.", NOTES), "a paraphrase is not refused, it is the child's call");
});

test("only 'Added' on an exact-words sentence is flagged; every other marking is the child's", () => {
  const s = sentencesOf(REPLY);
  assert.equal(s.length, 3);
  assert.deepEqual(misMarked(s, { 0: "nudge", 1: "added", 2: "nudge" }, NOTES), [false, true, false]);
  assert.deepEqual(misMarked(s, { 0: "added", 1: "notes", 2: "added" }, NOTES), [false, false, false]);
});

test("fully marked needs every sentence marked AND no exact-words sentence marked 'Added'", () => {
  assert.equal(fullyMarked(REPLY, { 0: "nudge", 1: "notes" }, NOTES), false, "one sentence unmarked");
  assert.equal(fullyMarked(REPLY, { 0: "nudge", 1: "added", 2: "nudge" }, NOTES), false, "exact words marked added");
  assert.equal(fullyMarked(REPLY, { 0: "nudge", 1: "notes", 2: "nudge" }, NOTES), true);
  assert.equal(fullyMarked("", {}, NOTES), false, "no reply is never done");
});
