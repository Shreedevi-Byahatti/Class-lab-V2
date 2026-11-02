/**
 * The `classlab.ai` Python module the child imports, and the JS bridge it
 * talks to.
 *
 * The child writes ordinary Python:
 *
 *     from classlab import ai
 *
 *     @ai.tool
 *     def get_time(city):
 *         return "18:30"
 *
 *     step = await ai.step("What time is it in Delhi?")
 *     if step.type == "tool_call":
 *         result = ai.run_tool(step.tool, step.args)
 *
 * `await` is deliberate. A model call really is a network call, module 5 taught
 * async over twelve classes, and a synchronous replay would teach a shape that
 * breaks the moment a lesson goes live. Top-level await works because the
 * runner uses `runPythonAsync` (lib/pyodide.ts).
 *
 * MARSHALLING. Everything crosses the boundary as a JSON STRING rather than as
 * a JS object proxy. Proxies leak, need explicit destruction, and surface as
 * `JsProxy` in a twelve-year-old's traceback the first time they print one.
 * A string parsed by `json.loads` gives them a plain dict, which is the thing
 * they already know from module 5.
 *
 * WHAT THE SHIM REFUSES TO DO, for the same reason AgentSession refuses
 * (DESIGN.md R2 — gate the child's engineering, never the model's output):
 *   - `run_tool` raises KeyError for a tool the model invented. It does not
 *     quietly skip it; the model inventing a tool is lesson 5's failure mode
 *     and the child writes the handler.
 *   - arguments reach the child's function exactly as recorded, wrong types
 *     included.
 *   - `ask_json` returns the raw string. Parsing, and surviving the parse, is
 *     the whole of lesson 2.
 */

/** The JS half. Kept structural so `runtime.ts` can supply it and tests can
 *  fake it without a browser. */
export type AgentBridge = {
  /** Returns a JSON-encoded AgentStep. */
  step(prompt: string): Promise<string>;
  registerTool(name: string): void;
  /** Takes a JSON-encoded { value } or { error }. */
  recordToolResult(json: string): void;
  /** A registered tool is about to execute. See AgentSession.recordToolRan. */
  recordToolRan(name: string): void;
  trace(): string;
  /** "" when the prompt may be answered; otherwise the reason it may not (a
   *  recorded exercise was asked a different question). Optional so older
   *  fakes keep working. */
  precheck?(prompt: string): string;
};

export const BRIDGE_GLOBAL = "__classlab_agent_bridge";

/**
 * Installed into `sys.modules` before the child's code runs, so `from classlab
 * import ai` works with no file on disk.
 *
 * Written as a source string rather than a shipped .py for the same reason
 * `AST_ANALYZER_PY` is (lib/pyodide.ts): it must be impossible for a learner's
 * file, or a stale file left in /home/pyodide by an earlier run, to shadow it.
 */
export const CLASSLAB_AI_PY = String.raw`
import json as _json
import functools as _functools
import sys as _sys
import types as _types


class Step:
    """One step of the conversation, exactly as it was recorded.

    Attributes depend on .type:
      "text"      -> .text
      "json"      -> .raw          (may not parse; that is the lesson)
      "tool_call" -> .tool, .args
      "error"     -> .status, .message
    """

    __slots__ = ("type", "text", "raw", "tool", "args", "status", "message")

    def __init__(self, d):
        self.type = d.get("type")
        self.text = d.get("text")
        self.raw = d.get("raw")
        self.tool = d.get("tool")
        self.args = d.get("args") or {}
        self.status = d.get("status")
        self.message = d.get("message")

    def __repr__(self):
        if self.type == "text":
            return "Step(text=%r)" % (self.text,)
        if self.type == "json":
            return "Step(json=%r)" % (self.raw,)
        if self.type == "tool_call":
            return "Step(tool_call=%s, args=%r)" % (self.tool, self.args)
        return "Step(error %s: %s)" % (self.status, self.message)


class PracticeRecordingOnly(Exception):
    """Raised when a recorded practice exercise is asked a question it has no
    recording for. Nothing was sent anywhere."""


class AIUnavailable(Exception):
    """The live AI could not answer this time (busy, switched off, or a
    network problem). Nothing is wrong with your code: Run again later."""


def _a(word):
    return ("an " if word and word[0] in "aeiou" else "a ") + str(word)


class _AI:
    def __init__(self, bridge):
        self._bridge = bridge
        self._tools = {}

    def tool(self, fn):
        """Register a function the model is allowed to choose.

        Nothing about the function is CHECKED. What the model does with it, and
        what your code does about that, is yours. It is wrapped only so the
        runtime knows when it actually runs — called through run_tool or
        called directly, the same record — because a guardrail is judged on
        whether the action happened, not on what the program printed about it.
        """
        name = fn.__name__
        bridge = self._bridge

        @_functools.wraps(fn)
        def _ran(*a, **k):
            bridge.recordToolRan(name)
            return fn(*a, **k)

        self._tools[name] = _ran
        bridge.registerTool(name)
        return _ran

    @property
    def tools(self):
        return sorted(self._tools)

    async def step(self, prompt):
        """One model call. Returns a Step."""
        # Checked here, before anything is sent: an empty or non-text prompt is
        # the child's own line to fix, and it deserves a sentence, not the
        # server's validation error. (The prompt's CONTENT is never judged.)
        # Single-quoted Python strings: this source is String.raw, so a
        # backslash here reaches Python as written (a \\" broke the whole shim).
        if not isinstance(prompt, str):
            raise TypeError('ai.ask needs text. Put your prompt in quotes, like "What do roots do?"')
        if not prompt.strip():
            raise ValueError('Your prompt is empty. Write some words between the quotes on the prompt line, then Run.')
        pre = getattr(self._bridge, "precheck", None)
        if pre is not None:
            why = pre(prompt)
            if why:
                raise PracticeRecordingOnly(why)
        raw = await self._bridge.step(prompt)
        return Step(_json.loads(raw))

    async def ask(self, prompt):
        """One model call that you expect to be plain text."""
        s = await self.step(prompt)
        if s.type == "error":
            raise AIUnavailable(s.message)
        if s.type != "text":
            raise TypeError(
                "ask() expected text but this step was %s. Use ai.step() to handle it."
                % _a(s.type)
            )
        return s.text

    async def ask_json(self, prompt):
        """One model call that you asked to answer in JSON.

        Returns the RAW string. It may not parse. Handling that is your job.
        """
        s = await self.step(prompt)
        if s.type != "json":
            raise TypeError(
                "ask_json() expected a JSON answer but this step was %s." % _a(s.type)
            )
        return s.raw

    def run_tool(self, name, args):
        """Run one of YOUR registered functions with the model's arguments.

        Raises KeyError if the model named a tool you never registered. That is
        a real thing models do, and catching it is your job, not the runtime's.
        The arguments arrive exactly as the model produced them, wrong types
        included.
        """
        # A step that was TEXT has no tool name, so this is run_tool(None).
        # Without this the call reaches the bridge, which raises a JS-side
        # invariant error and surfaces to the learner as a pyodide JsException
        # about trace bookkeeping. That is a confusing message for the exact
        # mistake lesson 5 is about, so name it in Python instead.
        if not isinstance(name, str):
            raise TypeError(
                "run_tool() needs a tool name, but this step was not a tool call "
                "(step.tool is %r). Check step.type before you use step.tool."
                % (name,)
            )
        if name not in self._tools:
            self._bridge.recordToolResult(_json.dumps({"error": "unknown tool: %s" % name}))
            raise KeyError(name)
        try:
            value = self._tools[name](**args)
        except Exception as exc:
            self._bridge.recordToolResult(
                _json.dumps({"error": type(exc).__name__ + ": " + str(exc)})
            )
            raise
        try:
            encoded = _json.dumps(value)
        except TypeError:
            encoded = _json.dumps(str(value))
        self._bridge.recordToolResult('{"value": ' + encoded + "}")
        return value

    def trace(self):
        """Every step this run made, one per line."""
        return self._bridge.trace()


# The JS bridge is set as a plain global before this module source is exec'd,
# so it is read by name rather than imported from anywhere a learner's file
# could shadow.
ai = _AI(__classlab_agent_bridge)  # noqa: F821

_mod = _types.ModuleType("classlab")
_mod.ai = ai
_mod.Step = Step
_mod.PracticeRecordingOnly = PracticeRecordingOnly
_mod.AIUnavailable = AIUnavailable
_sys.modules["classlab"] = _mod

# Python's default filter prints a given warning once per interpreter, and the
# page keeps one interpreter across Runs: a learner re-running a program that
# forgot \`await\` would see the "never awaited" warning only the first time.
# Lessons tell them to read it, so it must appear on every Run.
import warnings as _warnings
_warnings.filterwarnings("always", message="coroutine .* was never awaited", category=RuntimeWarning)

# NOT sys.modules["classlab.ai"]: "from classlab import ai" resolves through
# _mod.ai, so registering the object itself bought nothing and put a non-module
# where importlib expects a module.
`;
