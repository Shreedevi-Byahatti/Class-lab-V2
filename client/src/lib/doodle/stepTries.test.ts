/** A finished step keeps showing its tries after a later lesson teaches a new AI. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stepTries } from "./stepTries";
import type { Trial } from "./types";

const t = (id: string, modelId: string, at: number, taskId = "four-fair-tries", lessonId = "doodle-l3-tester") =>
  ({ id, modelId, at, taskId, lessonId, cardId: null, inputHash: "x", returned: "circle", judgment: "matches", corrected: null, role: "new-test" }) as unknown as Trial;

test("a page reads the newest AI's tries, even after the AI changed", () => {
  const m = new Map([["old", [t("a", "old", 1), t("b", "old", 2)]], ["new", [] as Trial[]]]);
  assert.deepEqual(stepTries(m, "new", "doodle-l3-tester", ["four-fair-tries"]).map((x) => x.id), ["a", "b"]);
});

test("a board shows a complete set from an older AI, and counts new tries on the current one", () => {
  const done = new Map([["old", [t("a", "old", 1), t("b", "old", 2), t("c", "old", 3), t("d", "old", 4)]], ["new", [t("e", "new", 9)]]]);
  assert.equal(stepTries(done, "new", "doodle-l3-tester", ["four-fair-tries"], 4).length, 4);
  const partial = new Map([["old", [t("a", "old", 1)]], ["new", [t("e", "new", 9)]]]);
  assert.deepEqual(stepTries(partial, "new", "doodle-l3-tester", ["four-fair-tries"], 4).map((x) => x.id), ["e"]);
});

test("other lessons and other steps are never mixed in", () => {
  const m = new Map([["m", [t("a", "m", 1), t("b", "m", 2, "other"), t("c", "m", 3, "four-fair-tries", "doodle-l2-teach-it")]]]);
  assert.deepEqual(stepTries(m, "m", "doodle-l3-tester", ["four-fair-tries"]).map((x) => x.id), ["a"]);
});
