#!/usr/bin/env node
/**
 * pyblocks-check — the forcing proof for PYTHON-BLOCKS lessons (steps that carry
 * `blockCanvas` in a python-runtime lesson). Same discipline as
 * shootout-playtest: prove every build step is solvable AND its check is
 * real BEFORE it ships, with no DB / AI / browser.
 *
 * SINGLE SOURCE OF TRUTH: it imports the REAL `blocks-python.ts` the canvas
 * runs (Node strips the TS types natively) and the REAL validator DSL parser, so
 * what a headless Blockly workspace generates here is byte-for-byte what the
 * on-screen "See the Python" panel shows.
 *
 * For every build step it proves:
 *   1. PALETTE     every block type the step's solution uses is offered by the
 *                  step's own `blockCanvas.toolbox` (a child can actually build it)
 *   2. SNAPSHOT    generatePython(solutionBlocks) === the step's `intendedSolution`
 *                  (the JSON is self-describing; a generator change shows up here)
 *   3. RUNS        python3 runs the generated program on scripted stdin without error
 *   4. PASSES      the step's own validator accepts that run (stdout ops evaluated
 *                  here; require_* ops via python3's `ast`, mirroring astInspect)
 *   5. FORCES      the PREVIOUS build step's solution does NOT pass this step's
 *                  validator, so "Run again without adding anything" cannot advance
 *                  (a step may opt out with `"forcingProof": "weak"` in the lesson,
 *                  which this script then REPORTS rather than hides)
 * plus the lesson's core per-step minutes must not exceed its authored total.
 *
 * Run:  node scripts/pyblocks-check.mjs            (all python-blocks lessons)
 */
import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PyBlockly, generatePython, pyToolboxBlockTypes } from "../client/src/lib/blockly/blocks-python.ts";
import { parseValidatorRule, parseCallRequirement } from "../client/src/lib/validatorOps.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECTS = resolve(HERE, "../client/src/data/projects");
const STDIN = "7\n3\n8\n"; // number, start, end — enough for every input() the lessons ask

let failures = 0;
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

function blockTypes(blocks) {
  const out = new Set();
  const walk = (b) => {
    if (!b || typeof b !== "object") return;
    if (typeof b.type === "string") out.add(b.type);
    for (const v of Object.values(b)) {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") walk(v);
    }
  };
  walk(blocks);
  return out;
}

function generate(solutionBlocks) {
  const ws = new PyBlockly.Workspace();
  try {
    PyBlockly.serialization.workspaces.load(solutionBlocks, ws);
    return generatePython(ws);
  } finally {
    ws.dispose();
  }
}

function runPython(code) {
  const r = spawnSync("python3", ["-c", code], { input: STDIN, encoding: "utf8", timeout: 10000 });
  return { ok: r.status === 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

/** Mirror of pyodide.ts astInspect: defs, called names (Name or Attribute; one
 *  entry per call site, so require_call:name*N can count), constructs. */
const AST_PROBE = `
import ast, sys, json
tree = ast.parse(sys.stdin.read())
defs, calls, constructs, info, cargs = set(), [], set(), {}, {}
for n in ast.walk(tree):
    if isinstance(n, ast.FunctionDef):
        defs.add(n.name)
        dc, dn = set(), set()
        for m in ast.walk(n):
            if m is n: continue
            if isinstance(m, ast.For): dc.add("for")
            elif isinstance(m, ast.While): dc.add("while")
            elif isinstance(m, ast.Name) and isinstance(m.ctx, ast.Load): dn.add(m.id)
        info[n.name] = {"params": [a.arg for a in n.args.args], "constructs": sorted(dc), "names": sorted(dn)}
    elif isinstance(n, ast.Call):
        f = n.func
        if isinstance(f, ast.Name):
            calls.append(f.id)
            cargs.setdefault(f.id, []).append([a.id for a in n.args if isinstance(a, ast.Name)])
        elif isinstance(f, ast.Attribute): calls.append(f.attr)
    elif isinstance(n, ast.For): constructs.add("for")
    elif isinstance(n, ast.While): constructs.add("while")
    elif isinstance(n, ast.If): constructs.add("if")
    elif isinstance(n, (ast.ListComp, ast.DictComp, ast.SetComp, ast.GeneratorExp)): constructs.add("comprehension")
print(json.dumps({"defs": sorted(defs), "calls": calls, "constructs": sorted(constructs), "defInfo": info, "callArgs": cargs}))
`;
function astInspect(code) {
  const r = spawnSync("python3", ["-c", AST_PROBE], { input: code, encoding: "utf8" });
  if (r.status !== 0) return { defs: [], calls: [], constructs: [] };
  return JSON.parse(r.stdout);
}

/** Evaluate a validator rule the way gradeSolution does for the ops a blocks
 *  lesson can use. Any other op is a hard failure HERE (the lesson would need
 *  files/pixels this harness does not model). */
function grade(rule, ctx) {
  const ast = astInspect(ctx.code);
  for (const { op, payload } of parseValidatorRule(rule)) {
    switch (op) {
      case "stdout_contains_all": {
        const needles = payload.split(",").map((s) => s.trim()).filter(Boolean);
        const missing = needles.filter((n) => !ctx.stdout.includes(n));
        if (missing.length) return { ok: false, why: `stdout missing ${missing.join(", ")}` };
        break;
      }
      case "stdout_regex":
        if (!new RegExp(payload).test(ctx.stdout)) return { ok: false, why: `stdout !~ /${payload}/` };
        break;
      case "require_def":
        if (!ast.defs.includes(payload)) return { ok: false, why: `no def ${payload}` };
        break;
      case "require_call": {
        const { name, min } = parseCallRequirement(payload);
        const count = ast.calls.filter((c) => c === name).length;
        if (count === 0) return { ok: false, why: `no call ${name}` };
        if (count < min) return { ok: false, why: `${count} call(s) to ${name}, needs ${min}` };
        break;
      }
      case "require_construct":
        if (!ast.constructs.includes(payload)) return { ok: false, why: `no ${payload}` };
        break;
      case "require_in_def": {
        const [fn, want] = payload.split("|").map((s) => s.trim());
        if (!ast.defInfo?.[fn]?.constructs.includes(want)) return { ok: false, why: `no ${want} inside def ${fn}` };
        break;
      }
      case "require_call_args": {
        const [fn, list] = payload.split("|").map((s) => s.trim());
        const need = list.split(",").map((s) => s.trim()).filter(Boolean);
        if (!(ast.callArgs?.[fn] ?? []).some((args) => need.every((n) => args.includes(n)))) return { ok: false, why: `no call ${fn}(${need.join(",")})` };
        break;
      }
      case "require_params": {
        const [fn, list] = payload.split("|").map((s) => s.trim());
        const info = ast.defInfo?.[fn];
        const missing = list.split(",").map((s) => s.trim()).filter((n) => !info?.params.includes(n) || !info?.names.includes(n));
        if (missing.length) return { ok: false, why: `def ${fn} lacks/ignores ${missing.join(",")}` };
        break;
      }
      default:
        return { ok: false, why: `op ${op} is not modelled by pyblocks-check` };
    }
  }
  return { ok: true };
}

const lessons = readdirSync(PROJECTS)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => JSON.parse(readFileSync(join(PROJECTS, f), "utf8")))
  .filter((l) => l.runtime !== "web" && Array.isArray(l.tasks) && l.tasks.some((t) => t.blockCanvas));

if (!lessons.length) {
  console.log("pyblocks-check: no python-blocks lessons found");
  process.exit(0);
}

for (const lesson of lessons) {
  console.log(`\n${lesson.id}`);
  const core = lesson.tasks.filter((t) => t.track !== "bonus").reduce((a, t) => a + (t.estimatedMinutes ?? 0), 0);
  if (lesson.estimatedMinutes !== undefined && core > lesson.estimatedMinutes) fail(`core steps sum to ${core} min but the lesson advertises ${lesson.estimatedMinutes}`);
  else ok(`pacing: core steps sum to ${core} min (advertised ${lesson.estimatedMinutes ?? "n/a"})`);

  let prev = null; // { id, code }
  for (const t of lesson.tasks.filter((t) => t.blockCanvas)) {
    const label = `${t.id}`;
    if (!t.solutionBlocks) { fail(`${label}: no solutionBlocks`); continue; }
    if (!t.validator) { fail(`${label}: no validator`); continue; }

    // 1. palette
    const offered = new Set([...pyToolboxBlockTypes(t.blockCanvas.toolbox), "py_start"]);
    const used = [...blockTypes(t.solutionBlocks)];
    const unreachable = used.filter((b) => !offered.has(b));
    if (unreachable.length) fail(`${label}: solution uses ${unreachable.join(", ")} but palette ${t.blockCanvas.toolbox} does not offer it`);

    // 2. snapshot
    let code;
    try {
      code = generate(t.solutionBlocks);
    } catch (e) {
      fail(`${label}: solutionBlocks failed to load/generate: ${e.message}`);
      continue;
    }
    if (t.intendedSolution !== undefined && code !== t.intendedSolution) {
      fail(`${label}: generated program differs from intendedSolution\n--- generated ---\n${code}--- intendedSolution ---\n${t.intendedSolution}`);
    }

    // 3. runs
    const run = runPython(code);
    if (!run.ok) { fail(`${label}: python3 failed:\n${run.stderr}`); continue; }

    // 4. passes
    const verdict = grade(t.validator, { code, stdout: run.stdout });
    if (!verdict.ok) fail(`${label}: its own solution FAILS its validator (${verdict.why})`);
    else ok(`${label}: solution runs and passes (${used.length - 1} blocks, ${code.split("\n").length - 1} lines)`);

    // 5. forces
    if (prev) {
      const prevRun = runPython(prev.code);
      const carried = grade(t.validator, { code: prev.code, stdout: prevRun.stdout });
      if (carried.ok) {
        if (t.forcingProof === "weak") console.log(`  ⚠ ${label}: previous step's program (${prev.id}) already passes this validator — declared weak in the lesson`);
        else fail(`${label}: previous step's program (${prev.id}) already passes this validator — the step forces nothing`);
      } else ok(`${label}: forcing — ${prev.id}'s program is rejected (${carried.why})`);
    }
    prev = { id: t.id, code };
  }

  // Typed steps seeded from the child's program (seedFromTask): prove the
  // authored intendedSolution runs and passes, and that the untouched seed
  // (starterCode) does NOT, so "open it and press Run" cannot advance.
  for (const t of lesson.tasks.filter((t) => t.seedFromTask && t.validator)) {
    if (!t.intendedSolution || !t.starterCode) { fail(`${t.id}: typed step needs intendedSolution + starterCode`); continue; }
    const missing = t.seedFromTask.filter((id) => !lesson.tasks.some((x) => x.id === id && x.blockCanvas));
    if (missing.length) fail(`${t.id}: seedFromTask names non-block steps: ${missing.join(", ")}`);
    const run = runPython(t.intendedSolution);
    if (!run.ok) { fail(`${t.id}: intendedSolution failed:\n${run.stderr}`); continue; }
    const v = grade(t.validator, { code: t.intendedSolution, stdout: run.stdout });
    if (!v.ok) fail(`${t.id}: intendedSolution FAILS its validator (${v.why})`);
    else ok(`${t.id}: typed solution runs and passes`);
    const seedRun = runPython(t.starterCode);
    const carried = grade(t.validator, { code: t.starterCode, stdout: seedRun.stdout });
    if (carried.ok) fail(`${t.id}: the untouched seed already passes — the step forces nothing`);
    else ok(`${t.id}: forcing — the untouched seed is rejected (${carried.why})`);
  }
}

console.log(failures ? `\npyblocks-check: ${failures} failure(s)` : "\npyblocks-check: ALL PROOFS PASS");
process.exit(failures ? 1 : 0);
