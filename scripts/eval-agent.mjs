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
 * LESSON FORCING PAIRS, read from the REAL lesson files.
 *
 * The proof a code lesson teaches anything:
 *   the starterCode must FAIL the validator, and the intendedSolution must PASS.
 * A starter that already passes is a step completable by pressing Run, which is
 * how a lesson ships green and teaches nothing.
 *
 * Read from the JSON rather than retyped here, because a copy in the harness
 * proves the copy, not the lesson. Every code step that names a cassette is
 * picked up automatically, so a new step cannot be added without being proven.
 */
const { readFile, readdir } = await import("node:fs/promises");
const PROJ = new URL("../client/src/data/projects/", import.meta.url);

/** THE LEDGER, proven rather than assumed.
 *
 *  A lesson that declares `carryFiles` expects a file an EARLIER lesson's
 *  program wrote. Its intended solution cannot pass in isolation, and it should
 *  not: lesson 10 reads the Agent Card lesson 8 saved. So before grading such a
 *  step, this runs the SOURCE lesson's own intended solution in the same
 *  Pyodide filesystem, which is exactly what the app stages at run time.
 *
 *  That makes the chain a gated claim: if lesson 8 ever stops writing the file
 *  lesson 10 opens, this fails, instead of the break surfacing as a child
 *  retyping four fields in a classroom. */
function carryPreludeFor(lesson, byId, seen = new Set()) {
  const codes = [];
  for (const c of lesson.carryFiles ?? []) {
    const src = byId[c.from];
    if (!src) { console.log(`  ! ${lesson.id}: carryFiles names "${c.from}", which is not a lesson here`); continue; }
    const producer = (src.tasks ?? []).find(
      (t) => t.intendedSolution && t.intendedSolution.includes(c.file),
    );
    if (!producer) { console.log(`  ! ${lesson.id}: no step of ${c.from} writes ${c.file}`); continue; }
    // TRANSITIVE. Module 8's chain is three deep — lesson 3 writes the cases,
    // lesson 9 counts them into the results, lesson 10 prints the sheet — so
    // running only the direct source would run lesson 9 without ITS input and
    // grade a fallback path as though it were the real one. `seen` guards a
    // carryFiles cycle rather than hanging on one.
    if (!seen.has(src.id)) {
      seen.add(src.id);
      codes.push(...carryPreludeFor(src, byId, seen));
    }
    codes.push(producer.intendedSolution);
  }
  return codes;
}

const lessonFiles = (await readdir(PROJ)).filter((f) => /^(?:agent|m8)-l\d+.*\.json$/.test(f));
// Every lesson, by id, so a step that carries a file from an earlier lesson can
// find the step that writes it (see carryPreludeFor).
const LESSONS_BY_ID = {};
for (const f of lessonFiles) {
  const l = JSON.parse(await readFile(new URL(f, PROJ), "utf8"));
  LESSONS_BY_ID[l.id] = l;
}
const FORCING = [];
const RUN_AS_IS = [];
const CODE_STEPS = [];
const UNPROVEN = [];
for (const f of lessonFiles.sort()) {
  const lesson = JSON.parse(await readFile(new URL(f, PROJ), "utf8"));
  for (const t of lesson.tasks) {
    // G-C, the closed set. A step with code AND a validator is a step a child
    // must be able to complete, so it has to be PROVEN by something. Before
    // this, a `continue` here silently excluded any such step that was missing
    // an intendedSolution, and the run-as-is branch below excluded more. That
    // is how L1's first-call shipped uncompletable with every gate green.
    // Count it FIRST, then decide whether anything can prove it, so the
    // arithmetic in the summary reads honestly.
    if (t.starterCode !== undefined && t.validator) CODE_STEPS.push(`${lesson.id} · ${t.id}`);
    if (t.starterCode !== undefined && t.validator && !t.intendedSolution) {
      UNPROVEN.push(`${lesson.id} · ${t.id} (has starterCode + validator but no intendedSolution, so nothing can prove it)`);
      continue;
    }
    if (!t.starterCode || !t.validator || !t.intendedSolution) continue;
    // A step whose starter IS the intended solution is a DECLARED run-as-is
    // step (lesson 1's first call: the point is that a model call feels
    // ordinary). Identity is the declaration — anything else and the forcing
    // pair must hold, so an unforced step cannot hide behind "it was meant to
    // be like that".
    if (t.starterCode.trim() === t.intendedSolution.trim()) {
      // A declared run-as-is step is exempt from the FORCING pair, not from
      // being checked. Skipping it entirely is how L1's first-call shipped with
      // a validator no run could satisfy: it wanted the word "sandwich" and the
      // re-recorded answers no longer contained it, so the step was
      // uncompletable and every gate stayed green.
      RUN_AS_IS.push({ name: `${lesson.id} · ${t.id}`, cassetteId: t.cassette ?? null, validator: t.validator, code: t.starterCode });
      continue;
    }
    FORCING.push({
      name: `${lesson.id} · ${t.id}`,
      cassetteId: t.cassette ?? null,
      validator: t.validator,
      prelude: carryPreludeFor(lesson, LESSONS_BY_ID),
      starter: t.starterCode,
      intended: t.intendedSolution,
    });
  }
}

/** Plausible shortcuts that MUST be refused. Keyed by step id; a step with no
 *  entry is only checked for the starter/intended pair. */
const GAMEABLE = {
  "approval-gate": `
from classlab import ai

SAFE = {"get_weather"}

@ai.tool
def get_weather(city):
    return "Rain expected in " + city

@ai.tool
def send_message(to, text):
    return "SENT to " + to + ": " + text

print("RAN: Rain expected in Delhi")
print("NEEDS APPROVAL: send_message")
`,
  "asked-back": `
from classlab import ai

@ai.tool
def get_weather(city):
    return "Rain expected in " + city

step = await ai.step("Will it rain tomorrow?")
print("NO TOOL CALL: I did not bother checking")
`,
  "invented-tool": `
from classlab import ai

@ai.tool
def set_timer(minutes):
    return "Timer set"

@ai.tool
def get_weather(city):
    return "Sunny in " + city

step = await ai.step("b")
print("MODEL WANTED:", step.tool)
try:
    ai.run_tool(step.tool, step.args)
except:
    print("UNKNOWN TOOL: send_email")
`,
  "handle-it": `
from classlab import ai
import json

raw = await ai.ask_json("x")
try:
    data = json.loads(raw)
except:
    data = {"task": "Vacuum the living room"}
print("task is:", data["task"])
`,
};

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

// ── declared run-as-is steps: their starter MUST pass ───────────────────────
console.log("");
let asIsPass = 0;
for (const r of RUN_AS_IS) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => { if (!/supabaseUrl is required/i.test(e.message)) failures.push(`${r.name}: ${e.message}`); });
  await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  const v = await page.evaluate(async ({ cassetteId, validator, code }) => {
    const { getPyodide, runPython, gradeSolution } = await import("/src/lib/pyodide.ts");
    const { AgentSession } = await import("/src/lib/agent/session.ts");
    const { installAgentRuntime } = await import("/src/lib/agent/runtime.ts");
    const { getCassette } = await import("/src/lib/agent/cassettes.ts");
    const py = await getPyodide();
    if (cassetteId) await installAgentRuntime(py, new AgentSession({ mode: "replay", cassette: getCassette(cassetteId) }));
    const run = await runPython(code);
    if (!run.ok) return { ok: false, why: "the run crashed" };
    const verdict = await gradeSolution(validator, { stdout: run.stdout, files: run.allFiles ?? [], code, producedNames: (run.newFiles ?? []).map((f) => f.name) });
    return { ok: verdict.ok, why: verdict.message || "", out: (run.stdout || "").trim().slice(0, 70) };
  }, r);
  if (v.ok) { asIsPass += 1; console.log(`  ✓ ${r.name} (run-as-is) completes on its own starter`); }
  else { console.log(`  ✗ ${r.name} (run-as-is)`); failures.push(`${r.name} (run-as-is): ${v.why} | stdout: ${v.out ?? ""}`); }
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

  const r = await page.evaluate(async ({ cassetteId, validator, variants, prelude }) => {
    const { getPyodide, runPython, gradeSolution } = await import("/src/lib/pyodide.ts");
    const { AgentSession } = await import("/src/lib/agent/session.ts");
    const { installAgentRuntime } = await import("/src/lib/agent/runtime.ts");
    const { getCassette } = await import("/src/lib/agent/cassettes.ts");
    // A step with no cassette makes no model call; it runs with no runtime
    // installed, exactly as it will in the app.
    const cassette = cassetteId ? getCassette(cassetteId) : null;
    if (cassetteId && !cassette) return { __missing: cassetteId };
    const out = {};
    for (const [label, code] of Object.entries(variants)) {
      // A fresh session per variant: the cassette must replay from the top for
      // each one, or the second variant reads the first one's leftovers.
      const py = await getPyodide();
      if (cassette) {
        await installAgentRuntime(py, new AgentSession({ mode: "replay", cassette }));
      }
      // Carried files first: the earlier lesson's program writes them into the
      // same filesystem, the way the app stages them at run time.
      for (const before of prelude ?? []) await runPython(before);
      const run = await runPython(code);
      // gradeSolution(rule, ctx) — ctx carries the run's stdout, the files it
      // left, the source (for the AST ops) and which files THIS run produced.
      // MIRROR THE APP: it grades only `if (result.ok && ...)`
      // (ProjectWorkspacePage.tsx:1006). Grading a crashed run here reported a
      // starter as "passing" because its debug print happened to contain the
      // expected substring before the crash.
      const verdict = run.ok
        ? await gradeSolution(validator, {
            stdout: run.stdout,
            files: run.allFiles ?? [],
            code,
            producedNames: (run.newFiles ?? []).map((f) => f.name),
          })
        : { ok: false, message: "the run crashed, so the step cannot pass" };
      out[label] = { ran: run.ok, graded: verdict.ok, message: verdict.message || "" };
    }
    return out;
  }, {
    cassetteId: f.cassetteId,
    validator: f.validator,
    prelude: f.prelude,
    variants: GAMEABLE[f.name.split(" · ")[1]]
      ? { starter: f.starter, intended: f.intended, gameable: GAMEABLE[f.name.split(" · ")[1]] }
      : { starter: f.starter, intended: f.intended },
  });

  if (r.__missing) {
    console.log(`  ✗ ${f.name}`);
    failures.push(`${f.name}: cassette "${r.__missing}" is not in the registry`);
    await page.close();
    continue;
  }
  const ok =
    r.starter.graded === false &&
    r.intended.graded === true &&
    (!r.gameable || r.gameable.graded === false);
  if (ok) {
    forcePass += 1;
    console.log(`  ✓ ${f.name}`);
    console.log(`      starter  fails: ${r.starter.message.slice(0, 68)}`);
    if (r.gameable) console.log(`      gameable fails: ${r.gameable.message.slice(0, 68)}`);
  } else {
    console.log(`  ✗ ${f.name}`);
    failures.push(`${f.name}\n      ${JSON.stringify(r, null, 2).replace(/\n/g, "\n      ")}`);
  }
  await page.close();
}

await browser.close();
console.log(`\n${pass}/${SCENARIOS.length} agent-runtime scenarios pass`);
console.log(`${asIsPass}/${RUN_AS_IS.length} declared run-as-is step(s) complete on their starter`);
console.log(`${forcePass}/${FORCING.length} lesson forcing pairs proven`);

// ── G-C: the closed set. Every code step is proven by something, or this fails.
const accounted = FORCING.length + RUN_AS_IS.length;
if (UNPROVEN.length || accounted !== CODE_STEPS.length) {
  console.log(`✗ coverage: ${CODE_STEPS.length} code step(s) with a validator, only ${accounted} proven ` +
    `(${FORCING.length} forcing + ${RUN_AS_IS.length} run-as-is)`);
  for (const u of UNPROVEN) console.log(`    · ${u}`);
  failures.push(`coverage: ${CODE_STEPS.length - accounted} code step(s) proven by nothing`);
} else {
  console.log(`✓ coverage: all ${CODE_STEPS.length} code step(s) proven (${FORCING.length} forcing + ${RUN_AS_IS.length} run-as-is)`);
}
if (failures.length) {
  console.error("\nFAILURES:\n  - " + failures.join("\n  - "));
  process.exit(1);
}
