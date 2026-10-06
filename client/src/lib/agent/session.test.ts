import test from "node:test";
import assert from "node:assert/strict";
import {
  AgentSession,
  AgentRunawayError,
  AgentConfigError,
  type AgentStep,
} from "./session";
import type { Cassette, CassetteResponse } from "./cassette";

const prov = { source: "model" as const, model: "gpt-4o-mini", at: "2026-09-22T10:00:00Z", prompt: "p" };
const cass = (turns: Cassette["turns"]): Cassette => ({ id: "c", lessonId: "l", turns });
const replay = (c: Cassette, max?: number) =>
  new AgentSession({ mode: "replay", cassette: c, maxCalls: max });

test("replay yields recorded steps in order", async () => {
  const s = replay(
    cass([
      { id: "1", response: { kind: "text", text: "hello" }, recorded: prov },
      { id: "2", response: { kind: "json", raw: '{"a":1}' }, recorded: prov },
    ]),
  );
  assert.deepEqual(await s.step("anything"), { type: "text", text: "hello" });
  assert.deepEqual(await s.step("anything"), { type: "json", raw: '{"a":1}' });
});

test("the prompt does NOT steer replay — the gate must not depend on the child's wording", async () => {
  const c = cass([{ id: "1", response: { kind: "text", text: "fixed" }, recorded: prov }]);
  const a = await replay(c).step("a careful prompt");
  const b = await replay(c).step("lol");
  assert.deepEqual(a, b);
});

test("askJson hands back RAW text — malformed JSON is not repaired", async () => {
  const s = replay(
    cass([
      {
        id: "1",
        response: { kind: "json", raw: 'Sure! {"city":"Delhi"}' },
        recorded: prov,
        teaches: "prose wrapped around valid JSON",
      },
    ]),
  );
  const step = await s.step("give me json");
  assert.equal(step.type, "json");
  assert.equal((step as Extract<AgentStep, { type: "json" }>).raw, 'Sure! {"city":"Delhi"}');
});

test("tool args are handed through verbatim, wrong types included — that IS lesson 5", async () => {
  const s = replay(
    cass([
      {
        id: "1",
        response: { kind: "tool_call", tool: "set_timer", args: { minutes: "quarter past" } },
        recorded: prov,
        teaches: "a string where a number goes",
      },
    ]),
  );
  const step = await s.step("set a timer");
  assert.deepEqual(step, {
    type: "tool_call",
    tool: "set_timer",
    args: { minutes: "quarter past" },
  });
});

test("a call to a tool that was never registered is NOT blocked — the child handles it", async () => {
  const s = replay(
    cass([
      {
        id: "1",
        response: { kind: "tool_call", tool: "send_email", args: {} },
        recorded: prov,
        teaches: "the model invented a tool that does not exist",
      },
    ]),
  );
  s.registerTool("get_time");
  const step = await s.step("do it");
  assert.equal((step as Extract<AgentStep, { type: "tool_call" }>).tool, "send_email");
});

test("tools registered before the first call reach the cassette's `when` filter", async () => {
  const c = cass([
    { id: "1", response: { kind: "text", text: "no tools" }, recorded: prov },
    {
      id: "2",
      response: { kind: "tool_call", tool: "get_time", args: { city: "Delhi" } },
      recorded: prov,
      when: { toolRegistered: "get_time" },
    },
  ]);
  const s = replay(c);
  s.registerTool("get_time");
  await s.step("one");
  assert.equal((await s.step("two")).type, "tool_call");
});

test("registering a tool after the first call is a hard error, not a silent miss", async () => {
  const s = replay(cass([{ id: "1", response: { kind: "text", text: "x" }, recorded: prov }]));
  await s.step("go");
  assert.throws(() => s.registerTool("late"), AgentConfigError);
});

test("a runaway loop is stopped and named", async () => {
  const turns = Array.from({ length: 10 }, (_, i) => ({
    id: String(i),
    response: { kind: "text" as const, text: "t" },
    recorded: prov,
  }));
  const s = replay(cass(turns), 3);
  await s.step("1");
  await s.step("2");
  await s.step("3");
  await assert.rejects(() => s.step("4"), AgentRunawayError);
});

test("the trace records every step, and tool results attach to the right one", async () => {
  const s = replay(
    cass([
      { id: "1", response: { kind: "text", text: "thinking" }, recorded: prov },
      {
        id: "2",
        response: { kind: "tool_call", tool: "get_time", args: { city: "Delhi" } },
        recorded: prov,
      },
    ]),
  );
  await s.step("a");
  await s.step("b");
  s.recordToolResult({ value: "18:30" });
  assert.equal(s.trace.length, 2);
  assert.equal(s.trace[1]!.toolResult?.value, "18:30");
  assert.match(s.formatTrace(), /\[2\] tool_call get_time\(\{"city":"Delhi"\}\) -> "18:30"/);
});

test("a tool that raised is traced differently from a model that chose badly", async () => {
  const s = replay(
    cass([
      { id: "1", response: { kind: "tool_call", tool: "div", args: { by: 0 } }, recorded: prov },
    ]),
  );
  await s.step("a");
  s.recordToolResult({ error: "ZeroDivisionError" });
  assert.match(s.formatTrace(), /raised ZeroDivisionError/);
});

test("attaching a tool result to a non-tool step is a hard error", async () => {
  const s = replay(cass([{ id: "1", response: { kind: "text", text: "x" }, recorded: prov }]));
  await s.step("a");
  assert.throws(() => s.recordToolResult({ value: 1 }), /not a tool call/);
});

test("an untouched tool_call is traced as (not run), so a skipped dispatch is visible", async () => {
  const s = replay(
    cass([{ id: "1", response: { kind: "tool_call", tool: "t", args: {} }, recorded: prov }]),
  );
  await s.step("a");
  assert.match(s.formatTrace(), /\(not run\)/);
});

test("live mode uses the injected caller and shares the replay code path", async () => {
  const calls: string[] = [];
  const live = async (prompt: string): Promise<CassetteResponse> => {
    calls.push(prompt);
    return { kind: "text", text: `echo:${prompt}` };
  };
  const s = new AgentSession({ mode: "live", live });
  assert.deepEqual(await s.step("hi"), { type: "text", text: "echo:hi" });
  assert.deepEqual(calls, ["hi"]);
  assert.equal(s.trace.length, 1);
});

test("misconfiguration fails loudly", () => {
  assert.throws(() => new AgentSession({ mode: "replay" }), AgentConfigError);
  assert.throws(() => new AgentSession({ mode: "live" }), AgentConfigError);
});

test("ranTools records every tool that executed, in order, and hands back a copy", () => {
  // A guardrail lesson is judged on this: a printed "NEEDS APPROVAL" after the
  // send and a real refusal look identical on stdout, and not here.
  const s = replay(cass([{ id: "1", response: { kind: "text", text: "x" }, recorded: prov }]));
  assert.deepEqual(s.ranTools, [], "nothing has run before the program does");
  s.recordToolRan("get_weather");
  s.recordToolRan("send_message");
  s.recordToolRan("get_weather");
  assert.deepEqual(s.ranTools, ["get_weather", "send_message", "get_weather"]);
  const copy = s.ranTools;
  copy.push("forged");
  assert.deepEqual(s.ranTools, ["get_weather", "send_message", "get_weather"], "the record cannot be edited through the getter");
});
