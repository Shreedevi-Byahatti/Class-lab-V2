import test from "node:test";
import assert from "node:assert/strict";
import { makeBridge, installAgentRuntime, type PyLike } from "./runtime";
import { BRIDGE_GLOBAL, CLASSLAB_AI_PY } from "./pythonShim";
import { spawnSync } from "node:child_process";

// The shim is Python inside a JS String.raw. A slip there (2026-10-29: `\\"`
// reached Python as two backslashes) compiles in TypeScript, passes every fake
// below, and breaks EVERY run of every agent lesson. So the real source is
// compiled by real Python. Skipped only where no python3 exists (CI has it).
test("the classlab shim is valid Python", (t) => {
  const py = spawnSync("python3", ["-c", "import ast,sys; ast.parse(sys.stdin.read())"], { input: CLASSLAB_AI_PY, encoding: "utf8" });
  if (py.error) return t.skip("no python3 here");
  assert.equal(py.status, 0, py.stderr);
});
import { AgentSession } from "./session";
import type { Cassette } from "./cassette";

const prov = { source: "model" as const, model: "m", at: "2026-09-22T10:00:00Z", prompt: "p" };
const cass = (turns: Cassette["turns"]): Cassette => ({ id: "c", lessonId: "l", turns });

test("the bridge hands Python a JSON string, never a proxy", async () => {
  const s = new AgentSession({
    mode: "replay",
    cassette: cass([{ id: "1", response: { kind: "text", text: "hi" }, recorded: prov }]),
  });
  const out = await makeBridge(s).step("go");
  assert.equal(typeof out, "string");
  assert.deepEqual(JSON.parse(out), { type: "text", text: "hi" });
});

test("tool args survive the JSON round trip with their recorded (wrong) types", async () => {
  const s = new AgentSession({
    mode: "replay",
    cassette: cass([
      {
        id: "1",
        response: { kind: "tool_call", tool: "set_timer", args: { minutes: "quarter past" } },
        recorded: prov,
        teaches: "a string where a number goes",
      },
    ]),
  });
  const parsed = JSON.parse(await makeBridge(s).step("go"));
  assert.equal(parsed.args.minutes, "quarter past");
});

test("recordToolResult accepts the shim's two shapes", async () => {
  const s = new AgentSession({
    mode: "replay",
    cassette: cass([
      { id: "1", response: { kind: "tool_call", tool: "t", args: {} }, recorded: prov },
      { id: "2", response: { kind: "tool_call", tool: "t", args: {} }, recorded: prov },
    ]),
  });
  const b = makeBridge(s);
  await b.step("a");
  b.recordToolResult('{"value": 42}');
  await b.step("b");
  b.recordToolResult('{"error": "KeyError: nope"}');
  assert.match(b.trace(), /-> 42/);
  assert.match(b.trace(), /raised KeyError: nope/);
});

test("install sets the bridge global BEFORE running the shim source", async () => {
  const order: string[] = [];
  const py: PyLike = {
    globals: { set: (n) => order.push(`set:${n}`) },
    runPythonAsync: async (code) => {
      order.push(code === CLASSLAB_AI_PY ? "run:shim" : "run:other");
    },
  };
  const s = new AgentSession({
    mode: "replay",
    cassette: cass([{ id: "1", response: { kind: "text", text: "x" }, recorded: prov }]),
  });
  await installAgentRuntime(py, s);
  assert.deepEqual(order, [`set:${BRIDGE_GLOBAL}`, "run:shim"]);
});

test("the shim reads the bridge by global name, so a learner file cannot shadow it", () => {
  assert.match(CLASSLAB_AI_PY, new RegExp(`_AI\\(${BRIDGE_GLOBAL}\\)`));
  assert.match(CLASSLAB_AI_PY, /_sys\.modules\["classlab"\] = _mod/);
});

test("the shim refuses to repair the model — the three R2 guarantees are in the source", () => {
  // ask_json hands back .raw, never a parsed object
  assert.match(CLASSLAB_AI_PY, /return s\.raw/);
  // run_tool raises for an invented tool rather than skipping it
  assert.match(CLASSLAB_AI_PY, /raise KeyError\(name\)/);
  // arguments are splatted through untouched
  assert.match(CLASSLAB_AI_PY, /self\._tools\[name\]\(\*\*args\)/);
});

test("the bridge's recordToolRan writes the session's ranTools", () => {
  const s = new AgentSession({
    mode: "replay",
    cassette: cass([{ id: "1", response: { kind: "text", text: "hi" }, recorded: prov }]),
  });
  const b = makeBridge(s);
  b.recordToolRan("send_message");
  assert.deepEqual(s.ranTools, ["send_message"]);
});
