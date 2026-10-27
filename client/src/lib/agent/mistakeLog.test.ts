import test from "node:test";
import assert from "node:assert/strict";
import { addMistake, hasMistake, mergeLogs, setMistakeStatus, statusLine, unionLog, MAX_OUTPUT } from "./mistakeLog";
import { mergeAgentLab } from "./quizMasterLab";

const base = { lessonId: "agent-l3-prompt-is-code", taskId: "check-options", replySource: "fixture" as const };

test("one tap adds the real output, verbatim, as still happening", () => {
  const log = addMistake(undefined, { ...base, kind: "not-in-options", output: "  The answer   is Carbon.  ", ts: 5 });
  assert.equal(log.length, 1);
  assert.equal(log[0]!.output, "The answer is Carbon.");
  assert.equal(log[0]!.status, "still");
  assert.equal(log[0]!.replySource, "fixture");
});

test("the same output and kind is not logged twice; a different kind is", () => {
  let log = addMistake(undefined, { ...base, kind: "broken-json", output: "Sure! {", ts: 1 });
  log = addMistake(log, { ...base, kind: "broken-json", output: "Sure! {", ts: 2 });
  assert.equal(log.length, 1);
  log = addMistake(log, { ...base, kind: "wrong-answer", output: "Sure! {", ts: 3 });
  assert.equal(log.length, 2);
});

test("empty output adds nothing; long output is trimmed", () => {
  assert.equal(addMistake([], { ...base, kind: "too-hard", output: "   " }).length, 0);
  const long = addMistake([], { ...base, kind: "too-hard", output: "x".repeat(1000) });
  assert.equal(long[0]!.output.length, MAX_OUTPUT);
});

test("status remembers the lesson that fixed or caught it", () => {
  const log = addMistake([], { ...base, kind: "gives-answer-away", output: "Q: Which gas, carbon dioxide?", ts: 1 });
  const fixed = setMistakeStatus(log, log[0]!.id, "fixed", "agent-l4-give-it-hands");
  assert.equal(fixed[0]!.statusLessonId, "agent-l4-give-it-hands");
  assert.equal(statusLine(fixed[0]!, () => "Lesson 4"), "✅ Fixed in Lesson 4");
  const back = setMistakeStatus(fixed, log[0]!.id, "still", "agent-l4-give-it-hands");
  assert.equal(back[0]!.statusLessonId, undefined);
});

test("a step can require an entry of a kind", () => {
  const log = addMistake([], { ...base, kind: "not-in-options", output: "x" });
  assert.equal(hasMistake(log, "check-options"), true);
  assert.equal(hasMistake(log, "check-options", ["broken-json"]), false);
  assert.equal(hasMistake(log, "other-step"), false);
});

test("logs from several lessons read as one, oldest first", () => {
  const a = addMistake([], { ...base, lessonId: "L3", kind: "broken-json", output: "a", ts: 20 });
  const b = addMistake([], { ...base, lessonId: "L1", kind: "wrong-answer", output: "b", ts: 10 });
  assert.deepEqual(mergeLogs([a, b, undefined]).map((x) => x.output), ["b", "a"]);
});

test("server/local merge unions entries; local status wins", () => {
  const server = addMistake([], { ...base, kind: "broken-json", output: "a", ts: 1 });
  const local = setMistakeStatus(addMistake(server, { ...base, kind: "too-hard", output: "b", ts: 2 }), server[0]!.id, "caught", "L3");
  const m = unionLog(server, local)!;
  assert.equal(m.length, 2);
  assert.equal(m[0]!.status, "caught");
  assert.equal(mergeAgentLab({ mistakes: server }, { mistakes: local })!.mistakes!.length, 2);
});
