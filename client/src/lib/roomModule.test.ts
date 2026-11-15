/** Which module a classroom's lesson picker lists, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickRoomModule } from "./roomModule";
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

test("an unknown module id or lesson falls back to Coding Fundamentals (older paid rooms predate module_id)", () => {
  assert.equal(pickRoomModule(modules, ["no-such-module"], "no-such-lesson")?.id, "coding-fundamentals");
  assert.equal(pickRoomModule(modules, undefined, undefined)?.id, "coding-fundamentals");
});
