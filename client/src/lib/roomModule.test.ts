/** Which module a classroom's lesson picker lists, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickRoomModule, pickableModules } from "./roomModule";
import codingFundamentals from "../data/modules/coding-fundamentals.json" with { type: "json" };
import teachTheMachine from "../data/modules/teach-the-machine.json" with { type: "json" };
import howAiWorks from "../data/modules/how-ai-works.json" with { type: "json" };

const modules = { [codingFundamentals.id]: codingFundamentals, [teachTheMachine.id]: teachTheMachine, [howAiWorks.id]: howAiWorks };
const ttmLesson1 = teachTheMachine.lessons[0].projectId;

test("an assigned module wins: a Teach the Machine room lists Teach the Machine, not Coding Fundamentals", () => {
  assert.equal(pickRoomModule(modules, ["teach-the-machine"], "tiny-l1-signal")?.id, "teach-the-machine");
  assert.equal(pickRoomModule(modules, ["how-ai-works"], undefined)?.id, "how-ai-works");
});

test("no assigned module: the module whose lessons hold the room's lesson (the room list sends no module)", () => {
  assert.equal(pickRoomModule(modules, undefined, ttmLesson1)?.id, "teach-the-machine");
  assert.equal(pickRoomModule(modules, [], "blip-l3-train-test")?.id, "how-ai-works");
});

test("older paid rooms (no module_id) still find Coding Fundamentals through their Tiny lesson", () => {
  assert.equal(pickRoomModule(modules, undefined, "tiny-l3-loops")?.id, "coding-fundamentals");
});

test("a lesson in no module (removed from the build) gets no module, never a guessed Coding Fundamentals", () => {
  // Suneet's staging QA room sat on doodle-l1-name-check, an 11-09 draft no longer in the build; its card read
  // "Coding Fundamentals" (2026-11-15)
  assert.equal(pickRoomModule(modules, undefined, "doodle-l1-name-check"), undefined);
  assert.equal(pickRoomModule(modules, ["no-such-module"], "no-such-lesson"), undefined);
  assert.equal(pickRoomModule(modules, undefined, undefined), undefined);
  // the room detail still sends module_id, so the picker keeps the right module
  assert.equal(pickRoomModule(modules, ["teach-the-machine"], "doodle-l1-name-check")?.id, "teach-the-machine");
});

test("the picker's module level: only live modules in the room's grade group with a lesson a student can open", () => {
  const live = (id: string) => id !== "coding-fundamentals"; // unpublished 2026-11-15
  const open = (pid: string) => !pid.startsWith("tiny-"); // Tiny lessons are draft
  // Grades 1-2: Coding Fundamentals is off, so Teach the Machine is the one row
  assert.deepEqual(pickableModules(modules, "1-2", live, open).map((m) => m.id), ["teach-the-machine"]);
  // republished, both show again
  assert.deepEqual(pickableModules(modules, "1-2", () => true, () => true).map((m) => m.id).sort(), ["coding-fundamentals", "teach-the-machine"]);
  // a live module whose lessons are all closed is not offered
  assert.deepEqual(pickableModules(modules, "1-2", () => true, open).map((m) => m.id), ["teach-the-machine"]);
  // another grade group never leaks in
  assert.deepEqual(pickableModules(modules, "3-5", live, open).map((m) => m.id), ["how-ai-works"]);
  // no band known (lesson in no module, no module_id): every live module, never an empty picker
  assert.deepEqual(pickableModules(modules, undefined, live, open).map((m) => m.id).sort(), ["how-ai-works", "teach-the-machine"]);
});
