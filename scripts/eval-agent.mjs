#!/usr/bin/env node
/**
 * eval-agent — the Module 7 proof harness.
 *
 * Runs the child's Python against a CASSETTE, in REAL Pyodide, through the
 * shipped runPython + gradeSolution, using the lesson's own validator strings.
 * Same shape as eval-grader-browser.mjs, and for the same reason: the node
 * suite proves the logic, this proves the PIPELINE.
 *
 * It exists because reasoning about a gate is not pressing the button. Four
 * Grades 3-5 steps once shipped that no input could complete, through
 * typecheck, validate and an eval harness all green.
 *
 * The forcing proof for a code lesson is a PAIR:
 *     the starter code must FAIL the validator, and the intended solution must
 *     PASS it.
 * A starter that already passes is a step the child can complete by pressing
 * Run, which is how a lesson ships green and teaches nothing.
 *
 *   cd client && npx vite --port 5191 --strictPort
 *   node scripts/eval-agent.mjs
 */
let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("needs Playwright: pnpm browsers:install"); process.exit(2); }

const PORT = process.env.PORT || "5191";
const HOST = process.env.HOST || "localhost";
const { requirePreviewServer } = await import("./lib/preflight-preview.mjs");
await requirePreviewServer(PORT, HOST);
const EXEC = process.env.CHROMIUM || "/opt/pw-browsers/chromium";

// Harness-local turns. Marked as fixtures so they can never be mistaken for
// recordings, and so validateCassette would refuse them on a shipping path.
const prov = (prompt) => ({ source: "fixture", model: "gpt-4o-mini", at: "2026-09-22T10:00:00Z", prompt });

/** Scenarios. Each drives the shim the way a lesson step would. */
const SCENARIOS = [
  {
    name: "the shim imports and a text step reaches Python",
    cassette: [{ id: "1", response: { kind: "text", text: "18:30" }, recorded: prov("time?") }],
    code: `
from classlab import ai
print(await ai.ask("What time is it?"))
`,
    expect: (r) => r.ok && r.stdout.includes("18:30"),
  },
  {
    name: "ask_json hands back RAW text, prose and all (lesson 2)",
    cassette: [{
      id: "1",
      response: { kind: "json", raw: 'Sure! Here you go: {"city":"Delhi"}' },
      recorded: prov("json?"),
      teaches: "prose wrapped around valid JSON",
    }],
    code: `
from classlab import ai
raw = await ai.ask_json("city as json")
print("RAW:", raw)
import json
try:
    json.loads(raw)
    print("parsed")
except Exception as e:
    print("PARSE FAILED:", type(e).__name__)
`,
    expect: (r) => r.ok && r.stdout.includes("RAW: Sure!") && r.stdout.includes("PARSE FAILED: JSONDecodeError"),
  },
  {
    name: "the model chooses a registered tool and the child runs it (lesson 4)",
    cassette: [{
      id: "1",
      response: { kind: "tool_call", tool: "get_time", args: { city: "Delhi" } },
      recorded: prov("time in Delhi?"),
      when: { toolRegistered: "get_time" },
    }],
    code: `
from classlab import ai

@ai.tool
def get_time(city):
    return "18:30 in " + city

step = await ai.step("time in Delhi?")
print("TYPE:", step.type, "TOOL:", step.tool)
print("RESULT:", ai.run_tool(step.tool, step.args))
print(ai.trace())
`,
    expect: (r) =>
      r.ok &&
      r.stdout.includes("TYPE: tool_call TOOL: get_time") &&
      r.stdout.includes("RESULT: 18:30 in Delhi") &&
      r.stdout.includes('tool_call get_time({"city":"Delhi"}) -> "18:30 in Delhi"'),
  },
  {
    name: "arguments arrive with the model's WRONG type — the runtime does not fix them (lesson 5)",
    cassette: [{
      id: "1",
      response: { kind: "tool_call", tool: "set_timer", args: { minutes: "quarter past" } },
      recorded: prov("set a timer"),
      when: { toolRegistered: "set_timer" },
      teaches: "a string where a number goes",
    }],
    code: `
from classlab import ai

@ai.tool
def set_timer(minutes):
    return int(minutes) * 60

step = await ai.step("set a timer")
try:
    ai.run_tool(step.tool, step.args)
    print("NO ERROR")
except ValueError as e:
    print("CAUGHT:", type(e).__name__)
`,
    expect: (r) => r.ok && r.stdout.includes("CAUGHT: ValueError"),
  },
  {
    name: "a tool the model invented raises KeyError, it is not silently skipped (lesson 5)",
    cassette: [{
      id: "1",
      response: { kind: "tool_call", tool: "send_email", args: {} },
      recorded: prov("email them"),
      teaches: "the model invented a tool that does not exist",
    }],
    code: `
from classlab import ai

@ai.tool
def get_time(city):
    return "18:30"

step = await ai.step("email them")
try:
    ai.run_tool(step.tool, step.args)
    print("NO ERROR")
except KeyError as e:
    print("CAUGHT unknown tool:", e)
`,
    expect: (r) => r.ok && r.stdout.includes("CAUGHT unknown tool: 'send_email'"),
  },
  {
    name: "a provider error reaches the child as a step they must handle (module 8 lesson 8)",
    cassette: [{
      id: "1",
      response: { kind: "error", status: 503, message: "upstream unavailable" },
      recorded: prov("anything"),
      teaches: "the provider itself failed",
    }],
    code: `
from classlab import ai
step = await ai.step("anything")
print("TYPE:", step.type, "STATUS:", step.status)
`,
    expect: (r) => r.ok && r.stdout.includes("TYPE: error STATUS: 503"),
  },
  {
    name: "running past the end of the recording names the loop, it does not repeat",
    cassette: [{ id: "1", response: { kind: "text", text: "one" }, recorded: prov("x") }],
    code: `
from classlab import ai
await ai.ask("a")
await ai.ask("b")
`,
    expect: (r) => !r.ok && /loop/i.test(r.traceback || ""),
  },
  {
    name: "a learner's own classlab.py cannot shadow the shim",
    cassette: [{ id: "1", response: { kind: "text", text: "real" }, recorded: prov("x") }],
    files: [{ name: "classlab.py", text: "ai = None\n" }],
    code: `
from classlab import ai
print(await ai.ask("a"))
`,
    expect: (r) => r.ok && r.stdout.includes("real"),
  },
];

/**
 * LESSON FORCING PAIRS. The proof a code lesson actually teaches:
 *   the starterCode must FAIL the validator, and the intendedSolution must PASS.
 * A starter that already passes is a step completable by pressing Run, which is
 * how a lesson ships green and teaches nothing. Both halves run through the real
 * grader with the lesson's own validator string.
 */
const L2_CASSETTE = [
  {
    id: "l2-prose",
    response: { kind: "json", raw: 'Sure! Here is the JSON you asked for: {"task":"water plants","day":"Tuesday"}' },
    recorded: prov("Reply with JSON: task and day."),
    teaches: "valid JSON wrapped in prose — json.loads on the raw reply crashes",
  },
];

const FORCING = [
  {
    name: "M7 L2 · a naive parse crashes; the intended solution survives it",
    cassette: L2_CASSETTE,
    validator: "stdout_contains_all:water plants && require_except:JSONDecodeError",
    starter: `
from classlab import ai
import json

raw = await ai.ask_json("Reply with JSON: task and day.")
data = json.loads(raw)          # YOUR TURN: this crashes. Why?
print(data["task"])
`,
    intended: `
from classlab import ai
import json

raw = await ai.ask_json("Reply with JSON: task and day.")
try:
    data = json.loads(raw)
except json.JSONDecodeError:
    start = raw.find("{")
    end = raw.rfind("}")
    data = json.loads(raw[start:end + 1])
print(data["task"])
`,
    /** A bare `except:` must NOT pass: it hides which failure happened. */
    gameable: `
from classlab import ai
import json

raw = await ai.ask_json("Reply with JSON: task and day.")
try:
    data = json.loads(raw)
except:
    data = {"task": "water plants"}
print(data["task"])
`,
  },
];

const browser = await chromium.launch({ executablePath: EXEC }).catch(() => chromium.launch());
let pass = 0;
const failures = [];

for (const s of SCENARIOS) {
  // One page per scenario: the interpreter's filesystem and module table are
  // session-wide, so a scenario's leftovers would leak into the next.
  const page = await browser.newPage();
  // The app's own bootstrap throws here because there is no Supabase env, and
  // that is DELIBERATE: local .env points at PRODUCTION Supabase (CLAUDE.md
  // section 4), so this harness runs without it and therefore cannot touch real
  // classroom data. The scenarios import the modules under test directly and do
  // not need the app to boot. Any OTHER page error is a real failure.
  page.on("pageerror", (e) => {
    if (/supabaseUrl is required/i.test(e.message)) return;
    failures.push(`${s.name}: pageerror ${e.message}`);
  });
  await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });

  const result = await page.evaluate(async ({ cassette, code, files }) => {
    const { getPyodide, runPython } = await import("/src/lib/pyodide.ts");
    const { AgentSession } = await import("/src/lib/agent/session.ts");
    const { installAgentRuntime } = await import("/src/lib/agent/runtime.ts");

    const session = new AgentSession({
      mode: "replay",
      cassette: { id: "c", lessonId: "eval", turns: cassette },
    });
    const py = await getPyodide();
    for (const f of files || []) py.FS.writeFile(`/home/pyodide/${f.name}`, f.text);
    await installAgentRuntime(py, session);

    const r = await runPython(code);
    return { ok: r.ok, stdout: r.stdout || "", traceback: r.traceback || "" };
  }, { cassette: s.cassette, code: s.code, files: s.files });

  if (s.expect(result)) {
    pass += 1;
    console.log(`  ✓ ${s.name}`);
  } else {
    failures.push(
      `${s.name}\n      ok=${result.ok}\n      stdout=${JSON.stringify(result.stdout)}\n      traceback=${JSON.stringify(result.traceback.slice(0, 300))}`,
    );
    console.log(`  ✗ ${s.name}`);
  }
  await page.close();
}

// ── forcing pairs ───────────────────────────────────────────────────────────
console.log("");
let forcePass = 0;
for (const f of FORCING) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => {
    if (/supabaseUrl is required/i.test(e.message)) return;
    failures.push(`${f.name}: pageerror ${e.message}`);
  });
  await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });

  const r = await page.evaluate(async ({ cassette, validator, variants }) => {
    const { getPyodide, runPython, gradeSolution } = await import("/src/lib/pyodide.ts");
    const { AgentSession } = await import("/src/lib/agent/session.ts");
    const { installAgentRuntime } = await import("/src/lib/agent/runtime.ts");
    const out = {};
    for (const [label, code] of Object.entries(variants)) {
      // A fresh session per variant: the cassette must replay from the top for
      // each one, or the second variant reads the first one's leftovers.
      const session = new AgentSession({ mode: "replay", cassette: { id: "c", lessonId: "m7-l2", turns: cassette } });
      const py = await getPyodide();
      await installAgentRuntime(py, session);
      const run = await runPython(code);
      // gradeSolution(rule, ctx) — ctx carries the run's stdout, the files it
      // left, the source (for the AST ops) and which files THIS run produced.
      const verdict = await gradeSolution(validator, {
        stdout: run.stdout,
        files: run.allFiles ?? [],
        code,
        producedNames: (run.newFiles ?? []).map((f) => f.name),
      });
      out[label] = { ran: run.ok, graded: verdict.ok, message: verdict.message || "" };
    }
    return out;
  }, { cassette: f.cassette, validator: f.validator, variants: { starter: f.starter, intended: f.intended, gameable: f.gameable } });

  const ok =
    r.starter.graded === false &&
    r.intended.graded === true &&
    r.gameable.graded === false;
  if (ok) {
    forcePass += 1;
    console.log(`  ✓ ${f.name}`);
    console.log(`      starter  fails: ${r.starter.message.slice(0, 70)}`);
    console.log(`      gameable fails: ${r.gameable.message.slice(0, 70)}`);
  } else {
    console.log(`  ✗ ${f.name}`);
    failures.push(`${f.name}\n      ${JSON.stringify(r, null, 2).replace(/\n/g, "\n      ")}`);
  }
  await page.close();
}

await browser.close();
console.log(`\n${pass}/${SCENARIOS.length} agent-runtime scenarios pass`);
console.log(`${forcePass}/${FORCING.length} lesson forcing pairs proven`);
if (failures.length) {
  console.error("\nFAILURES:\n  - " + failures.join("\n  - "));
  process.exit(1);
}
