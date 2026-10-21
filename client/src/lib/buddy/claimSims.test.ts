/** Module 8 batch 8.4a: the claim-check board is set up by lesson JSON, so a
 *  config typo must fail validation instead of shipping a broken board. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { claimCase, claimConfigIssues, type ClaimCheckConfig } from "./claimSims";
import { wrongPart } from "./claimKey";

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
