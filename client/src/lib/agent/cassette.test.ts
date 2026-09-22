import test from "node:test";
import assert from "node:assert/strict";
import {
  validateCassette,
  CassettePlayer,
  CassetteExhausted,
  isParseableJson,
  type Cassette,
} from "./cassette";

const prov = { source: "model" as const, model: "gpt-4o-mini", at: "2026-09-22T10:00:00Z", prompt: "p" };
const fixture = { ...prov, source: "fixture" as const };

function cass(turns: Cassette["turns"]): Cassette {
  return { id: "c1", lessonId: "agent-l2-structure", turns };
}

test("a turn without provenance is rejected — that is a fabricated response", () => {
  const c = cass([{ id: "t1", response: { kind: "text", text: "hi" } } as never]);
  const issues = validateCassette(c);
  assert.equal(issues.length, 1);
  assert.match(issues[0]!.problem, /missing provenance/);
});

test("provenance must carry model, time AND the prompt that provoked it", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "hi" }, recorded: { source: "model", model: "m", at: "2026-09-22T10:00:00Z", prompt: "" } },
  ]);
  assert.match(validateCassette(c)[0]!.problem, /missing provenance/);
});

test("a non-ISO capture time is rejected", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "hi" }, recorded: { ...prov, at: "yesterday" } },
  ]);
  assert.match(validateCassette(c)[0]!.problem, /not ISO-8601/);
});

test("a failing turn must say what it teaches", () => {
  const bad = cass([
    { id: "t1", response: { kind: "json", raw: "Sure! {\"a\":1}" }, recorded: prov },
  ]);
  assert.match(validateCassette(bad)[0]!.problem, /what it teaches/);

  const good = cass([
    {
      id: "t1",
      response: { kind: "json", raw: "Sure! {\"a\":1}" },
      recorded: prov,
      teaches: "valid JSON wrapped in prose — the parser must survive it",
    },
  ]);
  assert.deepEqual(validateCassette(good), []);
});

test("a well-formed json turn needs no teaches line", () => {
  const c = cass([{ id: "t1", response: { kind: "json", raw: '{"a":1}' }, recorded: prov }]);
  assert.deepEqual(validateCassette(c), []);
});

test("duplicate turn ids are rejected", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "a" }, recorded: prov },
    { id: "t1", response: { kind: "text", text: "b" }, recorded: prov },
  ]);
  const probs = validateCassette(c).map((i) => i.problem);
  assert.ok(probs.some((p) => /duplicate turn id/.test(p)), probs.join(" | "));
});

test("an empty cassette is rejected", () => {
  assert.match(validateCassette(cass([]))[0]!.problem, /no turns/);
});

test("replay is ordered and deterministic across players", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "one" }, recorded: prov },
    { id: "t2", response: { kind: "text", text: "two" }, recorded: prov },
  ]);
  const a = new CassettePlayer(c);
  const b = new CassettePlayer(c);
  assert.equal(a.next().id, "t1");
  assert.equal(a.next().id, "t2");
  assert.equal(b.next().id, "t1");
  assert.equal(b.next().id, "t2");
});

test("running past the end is a NAMED error, not a silent repeat", () => {
  const c = cass([{ id: "t1", response: { kind: "text", text: "one" }, recorded: prov }]);
  const p = new CassettePlayer(c);
  p.next();
  assert.throws(() => p.next(), CassetteExhausted);
  // the message has to tell a twelve-year-old what to look at
  assert.throws(() => p.next(), /loop/);
});

test("reset replays the same sequence — one Run, one player", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "one" }, recorded: prov },
    { id: "t2", response: { kind: "text", text: "two" }, recorded: prov },
  ]);
  const p = new CassettePlayer(c);
  p.next();
  p.next();
  p.reset();
  assert.equal(p.next().id, "t1");
  assert.equal(p.remaining, 1);
});

test("a `when` turn is filtered by which tools the child registered", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "no tool" }, recorded: prov },
    {
      id: "t2",
      response: { kind: "tool_call", tool: "get_time", args: { city: "Delhi" } },
      recorded: prov,
      when: { toolRegistered: "get_time" },
    },
  ]);
  assert.equal(new CassettePlayer(c).remaining, 1);
  assert.equal(new CassettePlayer(c, { toolsRegistered: ["get_time"] }).remaining, 2);
});

test("isParseableJson tells valid JSON from JSON wrapped in prose", () => {
  assert.equal(isParseableJson('{"a":1}'), true);
  assert.equal(isParseableJson('Sure! Here you go: {"a":1}'), false);
});

test("a hand-written fixture is REFUSED on the shipping path", () => {
  const c = cass([{ id: "t1", response: { kind: "text", text: "hi" }, recorded: fixture }]);
  const probs = validateCassette(c).map((i) => i.problem);
  assert.ok(probs.some((p) => /hand-written fixture/.test(p)), probs.join(" | "));
});

test("a fixture is allowed only when authoring explicitly asks for it", () => {
  const c = cass([{ id: "t1", response: { kind: "text", text: "hi" }, recorded: fixture }]);
  assert.deepEqual(validateCassette(c, { allowFixtures: true }), []);
});

test("a real recording needs no opt-in", () => {
  const c = cass([{ id: "t1", response: { kind: "text", text: "hi" }, recorded: prov }]);
  assert.deepEqual(validateCassette(c), []);
});

test("an unknown provenance source is rejected", () => {
  const c = cass([
    { id: "t1", response: { kind: "text", text: "hi" }, recorded: { ...prov, source: "vibes" as never } },
  ]);
  const probs = validateCassette(c, { allowFixtures: true }).map((i) => i.problem);
  assert.ok(probs.some((p) => /source must be/.test(p)), probs.join(" | "));
});
