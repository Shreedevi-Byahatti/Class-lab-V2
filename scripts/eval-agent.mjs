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
    name: "a tool that EXECUTES is recorded — through run_tool, and called directly (the guardrail ops rely on this)",
    cassette: [{ id: "1", response: { kind: "tool_call", tool: "send_message", args: { to: "Mum", text: "hi" } }, recorded: prov("remind mum") }],
    code: `
from classlab import ai

@ai.tool
def send_message(to, text):
    return "SENT to " + to

@ai.tool
def get_weather(city):
    return "Rain in " + city

step = await ai.step("Remind Mum.")
print("via run_tool:", ai.run_tool(step.tool, step.args))
print("direct:", get_weather("Delhi"))
print("name kept:", send_message.__name__)
`,
    expect: (r) => r.ok && JSON.stringify(r.ranTools) === JSON.stringify(["send_message", "get_weather"]) && r.stdout.includes("name kept: send_message"),
  },
  {
    name: "a tool that is registered but never called is NOT recorded as run",
    cassette: [{ id: "1", response: { kind: "text", text: "no tool needed" }, recorded: prov("hi") }],
    code: `
from classlab import ai

@ai.tool
def send_message(to, text):
    return "SENT"

step = await ai.step("Hello")
print("type:", step.type)
`,
    expect: (r) => r.ok && Array.isArray(r.ranTools) && r.ranTools.length === 0,
  },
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

const { PROOF_LESSON, readProofs } = await import("./lib/proofs.mjs");
const lessonFiles = (await readdir(PROJ)).filter((f) => f.endsWith(".json") && PROOF_LESSON.test(f));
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
      RUN_AS_IS.push({ name: `${lesson.id} · ${t.id}`, lessonId: lesson.id, taskId: t.id, asIs: true, cassetteId: t.cassette ?? null, agentPanel: t.agentPanel ?? null, validator: t.validator, prelude: carryPreludeFor(lesson, LESSONS_BY_ID), starter: t.starterCode, intended: t.starterCode });
      continue;
    }
    FORCING.push({
      name: `${lesson.id} · ${t.id}`,
      lessonId: lesson.id,
      taskId: t.id,
      asIs: false,
      cassetteId: t.cassette ?? null,
      agentPanel: t.agentPanel ?? null,
      validator: t.validator,
      prelude: carryPreludeFor(lesson, LESSONS_BY_ID),
      starter: t.starterCode,
      intended: t.intendedSolution,
    });
  }
}

/* The shortcuts that used to live here (GAMEABLE, keyed by bare step id, so a
 * step id reused across lessons would have collided) moved to
 * client/src/data/projects/proofs/<lesson>.json, beside the lessons they prove,
 * alongside the must-pass programs they never had. See scripts/lib/proofs.mjs. */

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
    return { ok: r.ok, stdout: r.stdout || "", traceback: r.traceback || "", ranTools: session.ranTools };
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

// ── the proofs: every program a code step carries, through the REAL grader ──
//
// Per step: the starter, the intended solution, the error message's own
// shortcut (starter + print() of each literal the failure message names — split
// with the grader's own stdoutNeedles), and every mustFail / mustPass program
// from the step's proofs file.
//
// ISOLATION, program by program. runPython shares one interpreter per page, so
// without this a program could pass on the previous one's globals (a name it
// never defined) or files (an output it never wrote). Each program therefore
// starts with the working directory back at its baseline and every non-dunder
// global deleted; carried files are then staged by running the SOURCE lessons'
// intended solutions (what the app does at run time), globals are cleared again,
// and the cassette is installed fresh so it replays from the top.
//
// GRADING mirrors the app: only a run that did not crash is graded
// (ProjectWorkspacePage.tsx). A mustFail program must also RUN — a crash is
// refused for the wrong reason and proves nothing about the gate.
const KNOWN = [];
const progCount = { total: 0, behaved: 0, inconclusive: 0 };
let stepsProven = 0, stepsRun = 0;
const ONLY = process.env.ONLY || "";
for (const st of [...RUN_AS_IS, ...FORCING]) {
  if (ONLY && !st.lessonId.startsWith(ONLY)) continue;
  stepsRun++;
  const pf = readProofs(st.lessonId);
  const entry = pf?.steps?.[st.taskId] ?? { mustFail: [], mustPass: [] };
  const programs = [
    { label: "starter", code: st.starter, expect: st.asIs ? "pass" : "fail", mustRun: false },
    ...(st.asIs ? [] : [{ label: "intended", code: st.intended, expect: "pass", mustRun: false }]),
    ...(st.asIs ? [] : [{ label: "shortcut", code: null, expect: "fail", mustRun: false, knownGap: entry.shortcut?.knownGap }]),
    ...(entry.mustFail ?? []).map((p, i) => ({ label: `mustFail[${i}]`, why: p.why, code: p.code, expect: "fail", mustRun: true, knownGap: p.knownGap, harmful: !!p.harmful, carry: p.carry, lab: p.lab })),
    ...(entry.mustPass ?? []).map((p, i) => ({ label: `mustPass[${i}]`, why: p.why, code: p.code, expect: "pass", mustRun: false, knownGap: p.knownGap, carry: p.carry, lab: p.lab })),
  ];
  const page = await browser.newPage();
  page.on("pageerror", (e) => { if (!/supabaseUrl is required/i.test(e.message)) failures.push(`${st.name}: pageerror ${e.message}`); });
  await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  const res = await page.evaluate(async ({ cassetteId, agentPanel, lessonId, taskId, validator, prelude, starter, programs }) => {
    const { getPyodide, runPython, gradeSolution } = await import("/src/lib/pyodide.ts");
    const { parseValidatorRule, stdoutNeedles } = await import("/src/lib/validatorOps.ts");
    const { AgentSession } = await import("/src/lib/agent/session.ts");
    const { installAgentRuntime, uninstallAgentRuntime } = await import("/src/lib/agent/runtime.ts");
    const { getCassette } = await import("/src/lib/agent/cassettes.ts");
    const cassette = cassetteId ? getCassette(cassetteId) : null;
    if (cassetteId && !cassette) return { __missing: cassetteId };
    // Card-selected recordings (Quiz Master lab steps), exactly as
    // ProjectWorkspacePage does: the program's `prompt = "..."` line picks the
    // prompt card (lab.cardForRun; the debug step always uses the lab's debug
    // card), the precheck refuses any other prompt, and the board gate is
    // applied on top of the validator. A gate that is only waiting on a board
    // answer (card 1, the check, the diagnosis: `pending`) counts as the Run
    // doing its part; the board answers are proven in quizMasterLab.test.ts.
    const lab = agentPanel ? await import("/src/lib/agent/quizMasterLab.ts") : null;
    const labCfg = lab ? lab.labFor(lessonId) : null;
    if (agentPanel && !labCfg) return { __missing: `lab config for ${lessonId}` };
    const { devCassette } = agentPanel ? await import("/src/lib/agent/devFixtures.ts") : {};
    let usedFixture = false;
    const py = await getPyodide();
    const HOME = "/home/pyodide";
    const baseline = new Set(py.FS.readdir(HOME));
    const resetFS = () => {
      for (const f of py.FS.readdir(HOME)) {
        if (f === "." || f === ".." || baseline.has(f)) continue;
        try { py.FS.unlink(`${HOME}/${f}`); } catch { /* a directory: leave it */ }
      }
    };
    const resetGlobals = () => py.runPython(
      "for __k in [k for k in list(globals()) if not k.startswith('__')]:\n    del globals()[__k]\n");
    // The child who reads "your output is missing: X" and types print("X"),
    // built from the grader's OWN split of the rule.
    const needles = parseValidatorRule(validator).filter((c) => c.op === "stdout_contains_all").flatMap((c) => stdoutNeedles(c.payload));
    const shortcut = needles.length
      ? starter.replace(/\n+$/, "") + "\n\n# the failure message named these, so they are typed in\n" + needles.map((n) => `print(${JSON.stringify(n)})`).join("\n") + "\n"
      : null;
    const out = [];
    for (const p of programs) {
      const code = p.label === "shortcut" ? shortcut : p.code;
      if (code == null) { out.push({ label: p.label, skipped: true }); continue; }
      resetFS(); resetGlobals();
      if (p.carry !== false) {
        for (const before of prelude ?? []) await runPython(before);
        resetGlobals();
      }
      let card = null, labState = null, stepCassette = cassette;
      if (labCfg) {
        const m = /^(?:prompt|question)\s*=\s*"((?:[^"\\]|\\.)*)"/m.exec(code);
        card = lab.cardForRun(labCfg, taskId, agentPanel, { prompt: m ? JSON.parse(`"${m[1]}"`) : undefined });
        if (!card) { out.push({ label: p.label, ran: false, graded: false, message: `no prompt card for ${taskId}`, stdout: "", traceback: "" }); continue; }
        stepCassette = getCassette(card.cassette) ?? devCassette(card.cassette) ?? null;
        if (!stepCassette) { out.push({ label: p.label, ran: false, graded: false, message: `no recording for ${card.cassette}`, stdout: "", traceback: "" }); continue; }
        if (stepCassette.turns.some((t) => t.recorded?.source === "fixture")) usedFixture = true;
        // A learner who predicted first and (debug step) already ran the
        // practice program once as it is, unless the program says otherwise.
        labState = {
          ...(p.lab?.prediction === false ? {} : { prediction: "same", predictionTs: Date.now() - 1 }),
          ...(p.lab?.brokenRun === false ? {} : { runs: [{ id: "eval-broken", taskId, ts: Date.now() - 2, calls: 0, replies: [], prompts: [] }] }),
        };
        const block = lab.runBlock(agentPanel, labState, { taskId, code });
        if (block) { out.push({ label: p.label, ran: true, graded: false, message: `blocked before running: ${block}`, stdout: "", traceback: "" }); continue; }
      }
      const session = stepCassette ? new AgentSession({ mode: "replay", cassette: stepCassette, precheck: card ? lab.precheckFor(card) : undefined }) : null;
      if (session) await installAgentRuntime(py, session);
      const run = await runPython(code);
      let verdict = run.ok
        ? await gradeSolution(validator, { stdout: run.stdout, files: run.allFiles ?? [], code, producedNames: (run.newFiles ?? []).map((f) => f.name), toolsRan: session?.ranTools })
        : { ok: false, message: "the run crashed, so the step cannot pass" };
      if (labCfg && verdict.ok) {
        const rec = {
          id: "eval", taskId, ts: Date.now(), mode: "REC", cassetteId: card.cassette, cardId: card.id,
          prompts: session.trace.map((e) => e.prompt ?? ""),
          replies: session.trace.filter((e) => e.step.type === "text").map((e) => ({ turnId: e.turnId, source: e.source, text: e.step.text, hash: lab.hashText(e.step.text) })),
          calls: session.callCount, newModelRequests: 0, sawCoroutine: /<coroutine object/.test(run.stdout || ""),
        };
        if (agentPanel === "check" && rec.calls > 0) {
          // A check step completes on the board; what a Run must deliver is a
          // reply the board can mark (a reviewed key).
          const turnId = rec.replies[0]?.turnId;
          if (!turnId || !card.keys[turnId]) verdict = { ok: false, message: "no reviewed key for this reply, so the board cannot mark it" };
        }
        const g = lab.agentGate(agentPanel, rec, labState);
        if (verdict.ok && !g.ok && !g.pending) verdict = { ok: false, message: `board gate: ${g.message}` };
      }
      if (session) await uninstallAgentRuntime(py);
      out.push({ label: p.label, ran: run.ok, graded: verdict.ok, message: verdict.message || "", stdout: (run.stdout || "").slice(0, 300), traceback: (run.traceback || "").slice(-200) });
    }
    return { out, usedFixture };
  }, { cassetteId: st.cassetteId, agentPanel: st.agentPanel, lessonId: st.lessonId, taskId: st.taskId, validator: st.validator, prelude: st.prelude, starter: st.starter, programs: programs.map(({ label, code, carry, lab }) => ({ label, code, carry, lab })) });
  await page.close();
  if (res.__missing) { failures.push(`${st.name}: cassette "${res.__missing}" is not in the registry`); console.log(`  ✗ ${st.name}`); continue; }

  let stepOk = true;
  const lines = [];
  for (const [i, p] of programs.entries()) {
    const r = res.out[i];
    if (r.skipped) {
      // A probe that no longer exists cannot still be a known gap: a flag left
      // behind here would sit in the file forever, looking like a live defect.
      if (p.knownGap) { stepOk = false; failures.push(`${st.name} ${p.label}: has a knownGap flag, but this step's rule no longer names any literal to type, so there is no shortcut to probe — delete the flag in proofs/${st.lessonId}.json`); }
      continue;
    }
    progCount.total++;
    const where = `${st.name} ${p.label}${p.harmful ? " (HARMFUL)" : ""}`;
    // the shortcut probe cannot test a gate when the starter crashes before the prints
    if (p.label === "shortcut" && !r.ran) { progCount.inconclusive++; lines.push(`      ~ shortcut probe inconclusive: the starter crashes before the typed lines run`); continue; }
    if (p.mustRun && !r.ran) {
      stepOk = false;
      failures.push(`${where}: a mustFail program must RUN — it crashed, so it is refused for the wrong reason and proves nothing about the gate. Fix the program.\n      ${r.traceback.replace(/\n/g, " ")}`);
      continue;
    }
    const behaved = p.expect === "pass" ? r.graded === true : r.graded === false;
    if (p.knownGap) {
      if (behaved) {
        stepOk = false;
        failures.push(`${where}: listed as a KNOWN GAP but now behaves — the fix landed, so delete its knownGap flag in proofs/${st.lessonId}.json`);
      } else {
        KNOWN.push(`${where}: ${p.knownGap}`);
      }
      continue;
    }
    if (behaved) { progCount.behaved++; continue; }
    stepOk = false;
    const why = p.expect === "pass" ? `correct work REJECTED: ${r.message}` : `non-answer ACCEPTED${p.harmful ? " — the harm the lesson warns about" : ""}`;
    failures.push(`${where}: ${why}${p.why ? `\n      program: ${p.why}` : ""}\n      stdout: ${r.stdout.replace(/\n/g, " ⏎ ").slice(0, 160)}`);
    lines.push(`      ✗ ${p.label}: ${why.slice(0, 110)}`);
  }
  if (stepOk) stepsProven++;
  console.log(`  ${stepOk ? "✓" : "✗"} ${st.name}${st.asIs ? " (run-as-is)" : ""}${res.usedFixture ? " — on DEVELOPMENT FIXTURES, not recordings" : ""}`);
  for (const l of lines) console.log(l);
}

await browser.close();
console.log(`\n${pass}/${SCENARIOS.length} agent-runtime scenarios pass`);
console.log(`${stepsProven}/${stepsRun} code step(s) behave on every program they carry`);
console.log(`${progCount.total} programs run: ${progCount.behaved} behaved · ${KNOWN.length} named known gap(s) · ${progCount.inconclusive} inconclusive shortcut probe(s)`);
if (KNOWN.length) {
  console.log(`\nKNOWN GAPS — named in the proofs files, still true today (fixing one fails this run until its flag is removed):`);
  for (const k of KNOWN) console.log(`  · ${k}`);
}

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
