import { test } from "node:test";
import assert from "node:assert/strict";
import { currentlyComplete, mergeTaskRevisions, registerLessonRevisions } from "./taskRevision";
import { quizKey } from "./quizProgress";

const tasks = [{ id: "paper-sort", revision: "hatch-2026-10" }, { id: "big-check", revision: "hatch-2026-10" }, { id: "old-step" }];

test("an old completion of a revised step is history, not current validity", () => {
  const done = currentlyComplete(["big-check", "old-step"], undefined, tasks);
  assert.equal(done.has("big-check"), false, "the rewritten quiz must be answered again");
  assert.equal(done.has("old-step"), true, "a step without a revision keeps today's behaviour");
});

test("completing at the current revision counts", () => {
  assert.equal(currentlyComplete(["big-check"], { "big-check": "hatch-2026-10" }, tasks).has("big-check"), true);
});

test("a step completed at an OLDER revision does not count", () => {
  assert.equal(currentlyComplete(["big-check"], { "big-check": "hatch-2026-01" }, tasks).has("big-check"), false);
});

test("revision records merge to the newer revision, in either order", () => {
  const a = { "big-check": "hatch-2026-10" }, b = { "big-check": "hatch-2026-01", x: "r1" };
  assert.deepEqual(mergeTaskRevisions(a, b), { "big-check": "hatch-2026-10", x: "r1" });
  assert.deepEqual(mergeTaskRevisions(b, a), { "big-check": "hatch-2026-10", x: "r1" });
  assert.equal(mergeTaskRevisions(undefined, undefined), undefined);
});

test("saved quiz answers of a revised step are kept apart from the old questions' answers", () => {
  registerLessonRevisions("blip-l1-hatch", tasks);
  const old = "blip-l1-hatch::big-check::0";
  assert.notEqual(quizKey("blip-l1-hatch", "big-check", 0), old, "old picks must not lock the rewritten question");
  assert.equal(quizKey("blip-l1-hatch", "old-step", 0), "blip-l1-hatch::old-step::0", "unrevised steps keep their key");
  assert.equal(quizKey("doodle-l1", "big-check", 0), "doodle-l1::big-check::0", "other lessons are untouched");
});
