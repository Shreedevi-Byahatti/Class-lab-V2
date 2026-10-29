/** Module 8 batch 8.4a: the claim-check board is set up by lesson JSON, so a
 *  config typo must fail validation instead of shipping a broken board. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { claimCase, claimConfigIssues, type ClaimCheckConfig } from "./claimSims";
import { ALL_BACKED, wrongFind, wrongPart } from "./claimKey";

const base: ClaimCheckConfig = { sim: "voice-l4", cases: ["R8", "R10", "R9"], title: "t", who: "w", summary: "s" };

test("the shipped L4 and L5 configs have no issues", () => {
  assert.deepEqual(claimConfigIssues(base), []);
  assert.deepEqual(claimConfigIssues({ ...base, sim: "voice-l5", cases: ["R13", "R12", "R14"], hunch: true }), []);
});

test("an unknown case id, a case from the other set, or a repeat is refused", () => {
  assert.match(claimConfigIssues({ ...base, cases: ["R8", "R99"] }).join("|"), /R99 is not a keyed case in voice-l4/);
  assert.match(claimConfigIssues({ ...base, cases: ["R12"] }).join("|"), /R12 is not a keyed case in voice-l4/);
  assert.match(claimConfigIssues({ ...base, cases: ["R8", "R8"] }).join("|"), /listed twice/);
});

test("a case whose reason the verdict does not imply needs askWhy", () => {
  // R15b's key: supported, but the reason is "wrong-sentence"
  const cfg: ClaimCheckConfig = { ...base, sim: "voice-l5", cases: ["R15b"] };
  assert.match(claimConfigIssues(cfg).join("|"), /must ask why/);
  assert.deepEqual(claimConfigIssues({ ...cfg, askWhy: true }), []);
});

test("the implied reason is what the board judges: a right verdict + proof passes, word-matching proof does not", () => {
  const r9 = claimCase("voice-l4", "R9")!;
  assert.equal(wrongPart({ claim: 0, verdict: "contradicted", evidence: ["S4"], reason: "says-opposite" }, r9.key), null);
  // S3 shares the word "water" with the claim but is about root hairs: not proof
  assert.equal(wrongPart({ claim: 0, verdict: "contradicted", evidence: ["S3"], reason: "says-opposite" }, r9.key), "evidence");
  assert.equal(wrongPart({ claim: 0, verdict: "not-in-notes", evidence: [], reason: "not-mentioned" }, r9.key), "verdict");
});

test("find mode (L5): each reply has another, backed claim; the set has an all-backed reply and an unbacked one", () => {
  const cfg: ClaimCheckConfig = { ...base, sim: "voice-l5", cases: ["R12", "R13", "R14"], mode: "find", shuffle: true, hunch: true };
  assert.deepEqual(claimConfigIssues(cfg), []);
  assert.match(claimConfigIssues({ ...cfg, cases: ["R13", "R14"] }).join("|"), /needs one reply whose claims are all backed/);
  assert.match(claimConfigIssues({ ...cfg, cases: ["R12"] }).join("|"), /needs a reply with a claim that is not backed/);
  // a one-claim reply has nothing to find
  assert.match(claimConfigIssues({ ...cfg, cases: ["R12", "R13", "R15"] }).join("|"), /R15 makes one claim/);
});

test("find mode judging: name the unbacked claim with its verdict, or say all backed with a note for EACH claim", () => {
  const r12 = claimCase("voice-l5", "R12")!, r13 = claimCase("voice-l5", "R13")!, r14 = claimCase("voice-l5", "R14")!;
  // R12: all backed (S11 and S12). One note for one claim is not enough.
  assert.equal(wrongFind({ claim: ALL_BACKED, verdict: "supported", evidence: ["S11", "S12"] }, r12.key), null);
  assert.equal(wrongFind({ claim: ALL_BACKED, verdict: "supported", evidence: ["S12"] }, r12.key), "evidence");
  assert.equal(wrongFind({ claim: ALL_BACKED, verdict: "supported", evidence: ["S11", "S12", "S2"] }, r12.key), "evidence");
  assert.equal(wrongFind({ claim: r12.key.backed![0].index, verdict: "not-in-notes", evidence: [] }, r12.key), "claim");
  // R13: the midday claim is contradicted; the shadow-forms claim is backed
  assert.equal(wrongFind({ claim: r13.key.claimIndex, verdict: "contradicted", evidence: ["S14"] }, r13.key), null);
  assert.equal(wrongFind({ claim: r13.key.backed![0].index, verdict: "contradicted", evidence: ["S12"] }, r13.key), "claim");
  assert.equal(wrongFind({ claim: ALL_BACKED, verdict: "supported", evidence: ["S12", "S14"] }, r13.key), "claim");
  assert.equal(wrongFind({ claim: r13.key.claimIndex, verdict: "not-in-notes", evidence: [] }, r13.key), "verdict");
  // R14: the 8 minutes is not in the notes
  assert.equal(wrongFind({ claim: r14.key.claimIndex, verdict: "not-in-notes", evidence: [] }, r14.key), null);
  assert.match(r14.sentences[r14.key.claimIndex], /8 minutes/);
});
