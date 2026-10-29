// Pyodide singleton + helpers.
// Loaded from CDN via a global <script>; we just await window.loadPyodide().

import { parseValidatorRule, stdoutNeedles, parseCallRequirement } from "./validatorOps";
import { classifyProduced, snapshotEntry, type RunSnapshot, type PostRunFile } from "./runOutputs";
import { decodePng, type RgbImage } from "./pngDecode";
import { checkDiffBands, checkQuadrants } from "./artifactChecks";

declare global {
  interface Window {
    loadPyodide?: (cfg: { indexURL: string }) => Promise<any>;
    __classlabPyodide?: any;
    __classlabPyodideLoading?: Promise<any>;
  }
}

const CDN = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full";

/** Hard ceiling on a single Run so a `while True` (or a hung AI RPC) can't
 *  freeze the tab forever. 15s is generous for the Pillow work these lessons
 *  do while still bounding a runaway loop. */
export const RUN_TIMEOUT_MS = 15000;

/** Shared-memory interrupt byte. When cross-origin isolation is available
 *  (SharedArrayBuffer defined), Pyodide polls this from inside the running VM,
 *  so writing `2` (SIGINT) into it raises KeyboardInterrupt EVEN during a tight
 *  busy loop that never yields to the JS event loop. Without isolation this
 *  stays null and we fall back to the Promise.race timeout (which still unfreezes
 *  yielding hangs, but cannot break a pure main-thread busy loop, see the note
 *  in runPython). */
let interruptBuffer: Uint8Array | null = null;

/** A helper worker that owns the SAB and writes the SIGINT byte after a delay.
 *  It runs on its own thread, so it fires even while the main thread is blocked
 *  inside runPythonAsync. Terminated as soon as a Run finishes normally. */
const INTERRUPT_WORKER_SRC = `
self.onmessage = (e) => {
  const view = new Uint8Array(e.data.buffer);
  const gate = new Int32Array(new SharedArrayBuffer(4));
  // Block THIS worker thread for delayMs, then signal SIGINT (2) into the
  // shared interrupt buffer the main-thread Pyodide VM is polling.
  Atomics.wait(gate, 0, 0, e.data.delayMs);
  view[0] = 2;
};
`;

let scriptInjected = false;
function injectScript(): Promise<void> {
  if (scriptInjected) return Promise.resolve();
  scriptInjected = true;
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `${CDN}/pyodide.js`;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("failed to load pyodide.js"));
    document.head.appendChild(s);
  });
}

/** True once the runtime singleton has finished loading (no download on first Run). */
export function isPyodideReady(): boolean {
  return !!window.__classlabPyodide;
}

export async function getPyodide(): Promise<any> {
  if (window.__classlabPyodide) return window.__classlabPyodide;
  if (window.__classlabPyodideLoading) return window.__classlabPyodideLoading;
  window.__classlabPyodideLoading = (async () => {
    await injectScript();
    if (!window.loadPyodide) throw new Error("loadPyodide not on window after script load");
    const py = await window.loadPyodide({ indexURL: `${CDN}/` });
    await py.loadPackage(["Pillow"]);
    // Arm the interrupt buffer if the page is cross-origin isolated. This is
    // what lets a timeout/Stop actually break a `while True`. Best-effort:
    // when SharedArrayBuffer is unavailable it silently degrades.
    try {
      if (typeof SharedArrayBuffer !== "undefined" && typeof py.setInterruptBuffer === "function") {
        interruptBuffer = new Uint8Array(new SharedArrayBuffer(1));
        py.setInterruptBuffer(interruptBuffer);
      }
    } catch {
      interruptBuffer = null;
    }
    window.__classlabPyodide = py;
    return py;
  })();
  return window.__classlabPyodideLoading;
}

export type RunResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  traceback?: string;
  /** Files THIS execution actually WROTE (captured from the filesystem's write
   *  funnel), plus any file that did not exist when the run began. `contentHash`
   *  is the hash of these exact bytes; the caller compares it against the hash it
   *  recorded on the last successful upload to decide whether storing is needed.
   *  See runOutputs.ts for why name-vs-input, then changed-since-staging, then
   *  same-name-exists were each unsound. */
  newFiles: { name: string; bytes: Uint8Array; mimeType: string; contentHash: string }[];
  /** EVERY regular file in the FS after the run (inputs included). Grading a
   *  step's declared prerequisites still needs this, because a step legitimately
   *  reads files earlier steps produced. It must NOT be used on its own to
   *  decide that the current attempt succeeded — see task 2 (semantic
   *  validation), which is a separate slice. */
  allFiles: { name: string; bytes: Uint8Array; mimeType: string }[];
  /** Every input() the program made, in order: the question it printed and
   *  what the user typed (the answer is also echoed into `stdout`, the way a
   *  terminal shows it). */
  inputs: { ask: string; answer: string }[];
};

/** Pyodide's traceback starts with its own internal frames
 *  (/lib/python312.zip/_pyodide/...), which mean nothing to a learner and push
 *  the real error off-screen. Keep the header plus everything from the first
 *  frame in the learner's own program (`File "<exec>"`); if there is no such
 *  frame the text is returned unchanged. */
export function cleanTraceback(raw: string): string {
  const lines = raw.split("\n");
  const first = lines.findIndex((l) => /^\s*File "<exec>"/.test(l));
  if (first <= 0) return raw;
  return ["Traceback (most recent call last):", ...lines.slice(first)].join("\n");
}

/** The 1-based line of the learner's program an error points at (the LAST
 *  `File "<exec>", line N` frame is the innermost one), or null. */
export function tracebackLine(tb: string | undefined): number | null {
  if (!tb) return null;
  const all = [...tb.matchAll(/File "<exec>", line (\d+)/g)];
  return all.length ? Number(all[all.length - 1][1]) : null;
}

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  pdf: "application/pdf",
  mp4: "video/mp4",
  txt: "text/plain",
  json: "application/json",
};

function mimeOf(name: string): string {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

/** Emscripten's FS.stat returns mtime as a Date (millisecond precision, measured
 *  on Pyodide 0.26.4). Tolerate a plain number in case that ever changes. */
function mtimeMsOf(stat: { mtime?: Date | number }): number {
  const m = stat?.mtime;
  if (m instanceof Date) return m.getTime();
  return typeof m === "number" ? m : 0;
}

/**
 * Execute Python code in a fresh-ish Pyodide environment.
 * - `inputFiles`: written to /home/pyodide/ before execution.
 * - Returns: stdout, stderr, and any new/modified files (compared to before).
 */
export type RunOptions = {
  /** Answers for input(), in order. When given, input() takes the next one
   *  instead of opening a browser dialog (exhausted → ""). The Python-blocks
   *  homework sheet supplies these from its own answer boxes, so a live
   *  re-run never pops a dialog. */
  stdin?: string[];
  /** Stop the program after this many printed lines (a live preview must not
   *  let `range(1, 1000000)` flood the page). */
  maxOutputLines?: number;
  /** Stop the program after this many executed lines. A busy loop that prints
   *  nothing (`for i in range(10**9): pass`) is not stopped by maxOutputLines,
   *  and without cross-origin isolation the interrupt worker is unavailable and
   *  the Promise.race timer cannot fire while the main thread is blocked: the
   *  tab froze. Counted by a Python trace function, so it works everywhere. */
  maxSteps?: number;
  /** Milliseconds this Run has spent waiting on a live AI call so far. That
   *  time is not the program's: it is left off the RUN_TIMEOUT_MS clock, so
   *  three live calls in a row are never halted as "a loop that never ends",
   *  while a loop that really never ends still stops after RUN_TIMEOUT_MS. */
  aiWaitMs?: () => number;
};

/** One interpreter, one run at a time: the stdio handlers are process-wide, so
 *  two overlapping runs (a live preview and a Run & Check) would interleave
 *  their output. Runs queue behind each other instead. */
let runQueue: Promise<unknown> = Promise.resolve();

export function runPython(
  code: string,
  inputFiles: { name: string; bytes: Uint8Array }[] = [],
  opts: RunOptions = {},
): Promise<RunResult> {
  const next = runQueue.then(() => runPythonNow(code, inputFiles, opts));
  runQueue = next.catch(() => undefined);
  return next;
}

async function runPythonNow(
  code: string,
  inputFiles: { name: string; bytes: Uint8Array }[],
  opts: RunOptions,
): Promise<RunResult> {
  const py = await getPyodide();
  const answerQueue = opts.stdin ? [...opts.stdin] : null;
  let printedLines = 0;
  let tooLong = false;

  // Reset stdio buffers
  let stdout = "";
  let stderr = "";
  // input()'s question becomes the dialog text: Python writes the prompt to
  // stdout and flushes it right before it reads a line, so the child sees THEIR
  // program's question ("Which table? ") rather than a generic box. The prompt
  // has no newline, so stdout must be captured raw (`write`), not `batched`:
  // batched only delivers COMPLETE lines, which left the question stuck in the
  // buffer and showed the previous printed line ("Hello!") in the dialog.
  // The typed answer is echoed into stdout, as a terminal shows it, so the
  // output reads "Which table? 7" instead of "Which table? 7 x 1 = 7".
  // Cancel returns "" (the program then raises, and the traceback explains itself).
  const inputs: RunResult["inputs"] = [];
  const decoder = new TextDecoder();
  let partial = ""; // text after the last newline: the pending question, if any
  let lastLine = "";
  let discarding = false; // set once a too-long run is over: see the finally
  py.setStdout({
    write: (buf: Uint8Array) => {
      if (discarding) return buf.length;
      const s = decoder.decode(buf, { stream: true });
      if (opts.maxOutputLines !== undefined) {
        printedLines += (s.match(/\n/g) ?? []).length;
        if (printedLines > opts.maxOutputLines) {
          tooLong = true;
          throw new Error("__classlab_toolong__");
        }
      }
      stdout += s;
      const parts = (partial + s).split("\n");
      partial = parts.pop() ?? "";
      if (parts.length) lastLine = parts[parts.length - 1];
      return buf.length;
    },
  });
  py.setStdin({
    stdin: () => {
      const ask = partial.trim() || lastLine.trim() || "Your program is asking for input:";
      const answer = answerQueue
        ? (answerQueue.shift() ?? "")
        : typeof window !== "undefined" && typeof window.prompt === "function" ? window.prompt(ask) : null;
      const typed = answer ?? "";
      inputs.push({ ask, answer: typed });
      stdout += typed + "\n";
      lastLine = partial + typed;
      partial = "";
      return typed;
    },
  });
  py.setStderr({ batched: (s: string) => (stderr += s + "\n") });

  // Write inputs FIRST, then snapshot. The snapshot has to include the staged
  // inputs at their staged mtime, otherwise every input looks freshly written.
  for (const f of inputFiles) {
    py.FS.writeFile(`/home/pyodide/${f.name}`, f.bytes);
  }

  // Snapshot every file in /home/pyodide with its mtime and a content hash.
  // The interpreter is a session-wide singleton, so this directory also holds
  // whatever earlier runs left behind; the snapshot is what stops those being
  // re-emitted as if this run had produced them.
  const snapshot: RunSnapshot = new Map();
  try {
    for (const name of py.FS.readdir("/home/pyodide")) {
      if (name === "." || name === "..") continue;
      const path = `/home/pyodide/${name}`;
      const st = py.FS.stat(path);
      if (!st || (st.mode & 0o170000) !== 0o100000) continue; // regular files only
      snapshot.set(name, await snapshotEntry(py.FS.readFile(path), mtimeMsOf(st)));
    }
  } catch {
    /* dir may not exist on cold start */
  }

  // One of the two signals classifyProduced unions: wrap the filesystem's write
  // funnel for this execution. Measured on Pyodide 0.26.4 — it captures PIL
  // saves and plain open().write(), registers nothing for reads, and sees
  // byte-identical rewrites within one millisecond, which content comparison
  // cannot. It is NOT a complete mutation record: truncation via
  // open(f,'w').close() and os.replace() both bypass it, which is why the
  // content signal is always evaluated too and not merely a fallback.
  // FS.trackingDelegate does not exist in this build.
  const writtenPaths = new Set<string>();
  let restoreWrite: (() => void) | null = null;
  try {
    const fs = py.FS;
    if (typeof fs.write === "function") {
      const origWrite = fs.write.bind(fs);
      fs.write = (stream: { path?: string }, ...rest: unknown[]) => {
        // Delegate FIRST and record only once it returns. A write that throws
        // (e.g. to a read-only fd) must not be counted as a successful
        // mutation -- recording before delegating reported an unchanged file
        // as this run's output.
        const result = (origWrite as (...a: unknown[]) => unknown)(stream, ...rest);
        try {
          const p = stream?.path;
          if (typeof p === "string" && p.startsWith("/home/pyodide/")) {
            writtenPaths.add(p.slice("/home/pyodide/".length));
          }
        } catch { /* never let bookkeeping break a learner's run */ }
        return result;
      };
      restoreWrite = () => { fs.write = origWrite; };
    }
  } catch {
    restoreWrite = null;
  }

  const runNamespace = py.globals.get("dict")();
  runNamespace.set("__name__", "__main__");
  if (opts.maxSteps !== undefined) {
    // Global trace, cleared in finally. Raising inside it unwinds the program.
    // Best-effort: if it can't be installed the run still happens, uncapped.
    try { py.runPython(`
import sys as _cl_sys
def _cl_make_tracer(limit):
    n = [0]
    def tracer(frame, event, arg):
        if event == "line":
            n[0] += 1
            if n[0] > limit:
                raise RuntimeError("__classlab_toosteps__")
        return tracer
    return tracer
_cl_sys.settrace(_cl_make_tracer(${Math.max(1, Math.floor(opts.maxSteps))}))
`); } catch { /* no step cap this run */ }
  }

  let ok = true;
  let traceback: string | undefined;
  let timedOut = false;
  let interruptWorker: Worker | null = null;
  let interruptWorkerUrl: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  // Arm the out-of-thread interrupt so a busy loop can be broken mid-flight
  // (only effective when the interrupt buffer is available, see its comment).
  // Not for a Run that waits on live AI: the worker's fixed delay can't leave
  // that waiting time out, and would interrupt a program that is only waiting.
  if (interruptBuffer && !opts.aiWaitMs) {
    interruptBuffer[0] = 0; // clear any stale/leftover signal
    try {
      const blob = new Blob([INTERRUPT_WORKER_SRC], { type: "application/javascript" });
      interruptWorkerUrl = URL.createObjectURL(blob);
      interruptWorker = new Worker(interruptWorkerUrl);
      interruptWorker.postMessage({ buffer: interruptBuffer.buffer, delayMs: RUN_TIMEOUT_MS });
    } catch {
      interruptWorker = null;
    }
  }

  try {
    // Promise.race backstop: unfreezes any run that yields to the event loop
    // (awaiting hangs, slow-but-cooperative code). A pure main-thread busy loop
    // that never yields is broken by the interrupt worker above instead.
    await Promise.race([
      // A FRESH namespace per Run, as `python main.py` gives. The interpreter is a
      // session singleton, so running in its shared globals let a variable from
      // the PREVIOUS Run survive: a program that uses `number` before asking for
      // it printed a table instead of raising NameError, hiding exactly the
      // ordering mistake the lesson is teaching. Imports stay cheap (sys.modules
      // is still shared).
      py.runPythonAsync(code, { globals: runNamespace }),
      new Promise((_, reject) => {
        // Re-armed until the program's OWN time (wall time minus live-AI
        // waiting) passes the limit. With no AI it fires once, as before.
        const started = Date.now();
        const arm = (ms: number) => {
          timer = setTimeout(() => {
            const own = Date.now() - started - (opts.aiWaitMs?.() ?? 0);
            if (own < RUN_TIMEOUT_MS + 500) return arm(RUN_TIMEOUT_MS + 500 - own);
            timedOut = true;
            reject(new Error("__classlab_timeout__"));
          }, ms);
        };
        arm(RUN_TIMEOUT_MS + 500);
      }),
    ]);
  } catch (e: any) {
    ok = false;
    const raw = String(e?.message ?? e);
    if (tooLong || raw.includes("__classlab_toolong__")) {
      traceback =
        `Run stopped: your program printed more than ${opts.maxOutputLines} lines, so the machine switched itself off.\n` +
        "Check the numbers inside range( ). The loop is doing far more turns than you meant.";
    } else if (raw.includes("__classlab_toosteps__")) {
      traceback =
        "Run stopped: your program ran longer than a machine should, so it switched itself off.\n" +
        "A loop with a huge range( ), or one that never ends, is the usual cause. Check range( ) and Anya's numbers.";
    } else if (timedOut || raw.includes("__classlab_timeout__") || /KeyboardInterrupt/.test(raw)) {
      traceback =
        `Run stopped: your program ran longer than ${RUN_TIMEOUT_MS / 1000} seconds and was halted.\n` +
        "A loop whose condition never becomes false is the usual cause. " +
        "Check your loop's stopping condition, then Run again.";
    } else {
      traceback = cleanTraceback(raw);
    }
  } finally {
    // stdout is captured raw (`write`), and Python buffers a line until its
    // newline: without this flush, `print(x, end="")` / `sys.stdout.write(...)`
    // at the end of a program was lost, then leaked into the NEXT Run's output.
    try { py.runPython("import sys\nsys.settrace(None)"); } catch { /* not set */ }
    // A too-long run threw from inside write(), so Python still holds the
    // refused bytes; flushing them into THIS handler would throw again and the
    // NEXT run would print them. Accept and drop them here instead.
    if (tooLong) discarding = true;
    try { py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()"); } catch { /* stream already gone */ }
    if (timer) clearTimeout(timer);
    interruptWorker?.terminate();
    // Revoke the object URL we minted for the worker, one leaks per Run otherwise.
    if (interruptWorkerUrl) URL.revokeObjectURL(interruptWorkerUrl);
    if (interruptBuffer) interruptBuffer[0] = 0; // disarm for the next Run
    // Unwrap the write funnel. Restoring here rather than after collection is
    // deliberate: collection only READS, and leaving the wrapper installed
    // would stack a new closure on every Run and keep the previous run's Set
    // alive. Runs on the timeout/error path too, which is why it is in finally.
    restoreWrite?.();
    try { runNamespace.destroy(); } catch { /* already released */ }
  }

  // newFiles = program outputs (for persistence/console); allFiles = the whole
  // post-run FS (for grading, so re-fed inputs still count as existing).
  const newFiles: RunResult["newFiles"] = [];
  const allFiles: RunResult["allFiles"] = [];
  try {
    const post: PostRunFile[] = [];
    for (const name of py.FS.readdir("/home/pyodide")) {
      if (name === "." || name === "..") continue;
      const path = `/home/pyodide/${name}`;
      const stat = py.FS.stat(path);
      if (!stat || (stat.mode & 0o170000) !== 0o100000) continue; // regular files only
      const bytes = py.FS.readFile(path);
      allFiles.push({ name, bytes, mimeType: mimeOf(name) });
      post.push({ name, bytes, mtimeMs: mtimeMsOf(stat) });
    }
    for (const p of await classifyProduced(snapshot, post, restoreWrite ? writtenPaths : null)) {
      newFiles.push({
        name: p.name,
        bytes: p.bytes,
        mimeType: mimeOf(p.name),
        contentHash: p.contentHash,
      });
    }
  } catch {
    /* ignore */
  }

  return { ok, stdout, stderr, traceback, newFiles, allFiles, inputs };
}

/**
 * Stop path: signal the running program to halt (raises KeyboardInterrupt inside
 * Pyodide). Wire this to a "Stop" button. Effective only when the interrupt
 * buffer is armed (cross-origin isolation); otherwise a no-op that returns false
 * so callers can tell the difference honestly.
 */
export function requestStop(): boolean {
  if (!interruptBuffer) return false;
  interruptBuffer[0] = 2; // SIGINT
  return true;
}

// ---------------------------------------------------------------------------
// AST structural inspection, the text analog of Blockly's requireBlockType.
// Parses (does NOT execute) the student's source so a validator can force a
// concept: a real `for` loop, a `def build_page`, a `.crop(...)` call, etc.
// ---------------------------------------------------------------------------

export type AstInspection = {
  parseError: boolean;
  defs: string[]; //       function names defined via def / async def
  calls: string[]; //      called names (bare `foo(` and method `x.foo(`)
  constructs: string[]; // any of: for | while | if | comprehension | try
  /** Exception type names named in `except` handlers, e.g. ["KeyError"].
   *  A BARE `except:` contributes the sentinel "*", so a gate can refuse it:
   *  catching everything is how a child passes an error-handling step without
   *  learning which error they are handling. */
  excepts: string[];
  /** Named collection LITERALS -> how many entries are written out, e.g.
   *  `{ CASES: 12 }`. Only spelled-out elements count: `[{}] * 10` is a BinOp
   *  and contributes nothing, so "at least N cases" cannot be satisfied by
   *  multiplication or by printing a number. The eval-suite module gates its
   *  whole spine on this. */
  collections: Record<string, number>;
  /** Per def: its parameter names, the constructs inside its body, and the
   *  names its body READS (so "the def takes start and uses it" is checkable). */
  defInfo?: Record<string, { params: string[]; constructs: string[]; names: string[] }>;
  /** Per called name: the Name arguments of each call site, e.g. [["number","start","end"]]. */
  callArgs?: Record<string, string[][]>;
};

const AST_ANALYZER_PY = `
import ast as _ast, json as _json
def _cl_inspect(_src):
    try:
        _t = _ast.parse(_src)
    except Exception:
        return _json.dumps({"parseError": True, "defs": [], "calls": [], "constructs": [], "excepts": [], "collections": {}})
    _defs, _calls, _cons, _exc, _info, _cargs = [], [], set(), set(), {}, {}
    # Named collection LITERALS and how many entries each one spells out. The
    # eval-suite module gates on "at least N real cases exist", and stdout
    # cannot carry that honestly: printing "10 cases" is one line of typing.
    # A literal is counted only where its elements are written out, so
    # [{}] * 10 contributes nothing and the child has to write the cases.
    _colls = {}
    for _n in _ast.walk(_t):
        if isinstance(_n, (_ast.FunctionDef, _ast.AsyncFunctionDef)):
            _defs.append(_n.name)
            _dc, _dn = set(), set()
            for _m in _ast.walk(_n):
                if _m is _n: continue
                if isinstance(_m, (_ast.For, _ast.AsyncFor)): _dc.add("for")
                elif isinstance(_m, _ast.While): _dc.add("while")
                elif isinstance(_m, _ast.Name) and isinstance(_m.ctx, _ast.Load): _dn.add(_m.id)
            _info[_n.name] = {"params": [_a.arg for _a in _n.args.args], "constructs": sorted(_dc), "names": sorted(_dn)}
        elif isinstance(_n, _ast.Call):
            _f = _n.func
            if isinstance(_f, _ast.Name):
                _calls.append(_f.id)
                _cargs.setdefault(_f.id, []).append([_a.id for _a in _n.args if isinstance(_a, _ast.Name)])
            elif isinstance(_f, _ast.Attribute):
                _calls.append(_f.attr)
        elif isinstance(_n, (_ast.For, _ast.AsyncFor)):
            _cons.add("for")
        elif isinstance(_n, _ast.While):
            _cons.add("while")
        elif isinstance(_n, _ast.If):
            _cons.add("if")
        elif isinstance(_n, (_ast.ListComp, _ast.SetComp, _ast.DictComp, _ast.GeneratorExp)):
            _cons.add("comprehension")
        elif isinstance(_n, (_ast.Assign, _ast.AnnAssign)):
            _tg = _n.targets[0] if isinstance(_n, _ast.Assign) and _n.targets else getattr(_n, "target", None)
            _v = _n.value
            if isinstance(_tg, _ast.Name) and isinstance(_v, (_ast.List, _ast.Tuple, _ast.Set)):
                _colls[_tg.id] = max(_colls.get(_tg.id, 0), len(_v.elts))
            elif isinstance(_tg, _ast.Name) and isinstance(_v, _ast.Dict):
                _colls[_tg.id] = max(_colls.get(_tg.id, 0), len(_v.keys))
        elif isinstance(_n, _ast.Try):
            _cons.add("try")
            for _h in _n.handlers:
                _ht = _h.type
                if _ht is None:
                    _exc.add("*")          # bare except:
                elif isinstance(_ht, _ast.Name):
                    _exc.add(_ht.id)
                elif isinstance(_ht, _ast.Attribute):
                    _exc.add(_ht.attr)     # e.g. json.JSONDecodeError
                elif isinstance(_ht, _ast.Tuple):
                    for _e in _ht.elts:
                        if isinstance(_e, _ast.Name):
                            _exc.add(_e.id)
                        elif isinstance(_e, _ast.Attribute):
                            _exc.add(_e.attr)
    return _json.dumps({"parseError": False, "defs": _defs, "calls": _calls, "constructs": sorted(_cons), "excepts": sorted(_exc), "collections": _colls, "defInfo": _info, "callArgs": _cargs})
_cl_inspect(__classlab_src)
`;

export async function astInspect(code: string): Promise<AstInspection> {
  const py = await getPyodide();
  py.globals.set("__classlab_src", code);
  try {
    const json = await py.runPythonAsync(AST_ANALYZER_PY);
    return JSON.parse(json) as AstInspection;
  } catch {
    return { parseError: true, defs: [], calls: [], constructs: [], excepts: [], collections: {} };
  } finally {
    try {
      py.globals.delete("__classlab_src");
    } catch {
      /* ignore */
    }
  }
}

// ---------------------------------------------------------------------------
// The real grader. Replaces the old two-op, unknown-op-passes validator with a
// clause-based evaluator: EVERY clause must pass, and an UNKNOWN op FAILS.
// ---------------------------------------------------------------------------

/** `op` names the rule that failed, when that rule's own message cannot say
 *  anything useful. Today only stdout_regex sets it: a regex has no way to
 *  describe itself to a child, so the Run handler swaps in the step's authored
 *  `failHint` instead of the generic line. */
export type GradeVerdict = { ok: boolean; message?: string; op?: string };

function hasFile(files: { name: string }[], name: string): boolean {
  return files.some((f) => f.name === name);
}

/** GIF frame count. Each frame begins with an Image Descriptor whose separator
 *  byte is 0x2C, but 0x2C also occurs freely inside color tables and pixel data,
 *  so counting every 0x2C over-counts (a 1-frame GIF could "pass" gif_min_frames).
 *  Instead we WALK the block structure from the header, skipping color tables and
 *  data sub-blocks, and count only Image Descriptors at real block boundaries. */
function countGifFrames(bytes: Uint8Array): number {
  // Header "GIF" + a Logical Screen Descriptor (7 bytes) is the minimum.
  if (bytes.length < 13 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) return 0;
  let p = 6; // past the 6-byte header (GIF87a/GIF89a)
  const packed = bytes[p + 4]; // Logical Screen Descriptor packed field
  p += 7;
  if (packed & 0x80) p += 3 * (1 << ((packed & 0x07) + 1)); // Global Color Table

  // Skip a chain of data sub-blocks: each is [len][len bytes], ended by a 0 len.
  const skipSubBlocks = (): void => {
    while (p < bytes.length) {
      const len = bytes[p++];
      if (len === 0) break;
      p += len;
    }
  };

  let frames = 0;
  while (p < bytes.length) {
    const marker = bytes[p++];
    if (marker === 0x2c) {
      // Image Descriptor: 9 more bytes (already consumed the 0x2C separator),
      // the last of which is the local packed field.
      if (p + 9 > bytes.length) break; // truncated tail, don't count it
      frames++;
      const lp = bytes[p + 8];
      p += 9;
      if (lp & 0x80) p += 3 * (1 << ((lp & 0x07) + 1)); // Local Color Table
      p += 1; // LZW minimum code size
      skipSubBlocks(); // image data sub-blocks
    } else if (marker === 0x21) {
      p += 1; // extension label
      skipSubBlocks(); // extension sub-blocks
    } else {
      // Trailer (0x3B) or a misaligned byte: stop rather than miscount.
      break;
    }
  }
  return frames;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** True only if `bytes` opens with the 8-byte PNG signature. Lets a validator
 *  reject an empty, renamed, or hand-written junk file that merely bears a
 *  `.png` name, closing the name-only `files_exist` gaming vector. */
function isValidPng(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  for (let i = 0; i < 8; i++) if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  return true;
}

/** Byte-for-byte equality — used by png_differs to catch a wrong crop whose
 *  bytes duplicate another panel (the exact misconception a crop step targets). */
function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function isValidPdf(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  const head = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
  if (head !== "%PDF-") return false;
  // Look for %%EOF near the tail (structure marker Pillow always writes).
  const tail = bytes.subarray(Math.max(0, bytes.length - 1024));
  const tailStr = String.fromCharCode(...tail);
  return tailStr.includes("%%EOF");
}

export async function gradeSolution(
  rule: string,
  ctx: {
    stdout: string;
    files: { name: string; bytes: Uint8Array }[];
    code: string;
    // runtime:"web" lessons — the student's source buffers + whether the last
    // Run threw. Optional so every existing Python caller compiles unchanged.
    web?: { html: string; css: string; js: string };
    previewOk?: boolean;
    /** runtime:"web" — what happened when the grader used the app in a hidden
     *  frame (webBehaviour.ts). Missing = not measured, and the behaviour ops
     *  then FAIL rather than pass. */
    behaviour?: { add: boolean; crossoff: boolean; remember: boolean };
    /** Names of the files THIS run wrote (RunResult.newFiles). The pixel ops
     *  require their subject to be in here, so a correct artifact left by an
     *  earlier attempt cannot pass a run that produced nothing. Omitted by the
     *  web-runtime caller, where every op is source-based. */
    producedNames?: string[];
    /** Agent lessons only: every registered tool that executed this Run, from
     *  AgentSession.ranTools. Absent for every other lesson, so the two tool
     *  ops refuse loudly rather than pass on nothing. */
    toolsRan?: string[];
  },
): Promise<GradeVerdict> {
  const clauses = parseValidatorRule(rule);
  // The pixel ops grade the picture a step made. Everything they need is
  // resolved here so each case reads as its rule.
  const notFresh = (name: string): GradeVerdict | null => {
    if (!ctx.producedNames) return null;
    if (ctx.producedNames.includes(name)) return null;
    return { ok: false, message: `${name} wasn't written by this Run, an older copy doesn't count. Check that the save line actually ran.` };
  };
  const decodeNamed = async (name: string): Promise<{ img: RgbImage } | { fail: GradeVerdict }> => {
    const f = ctx.files.find((x) => x.name === name);
    if (!f) return { fail: { ok: false, message: `${name} wasn't created.` } };
    if (!isValidPng(f.bytes)) return { fail: { ok: false, message: `${name} isn't a real image, did your save line actually write it?` } };
    try {
      return { img: await decodePng(f.bytes) };
    } catch (e) {
      return { fail: { ok: false, message: `${name} couldn't be read as a picture (${(e as Error).message}).` } };
    }
  };
  if (clauses.length === 0) {
    return { ok: false, message: `This step's check is empty or malformed ("${rule}").` };
  }

  // Only pay for an AST parse when a require_* clause actually needs it.
  const needsAst = clauses.some((c) => c.op.startsWith("require_"));
  const ast = needsAst ? await astInspect(ctx.code) : null;

  for (const { op, payload } of clauses) {
    switch (op) {
      case "stdout_contains_all": {
        const needles = stdoutNeedles(payload);
        const missing = needles.filter((n) => !ctx.stdout.includes(n));
        if (missing.length) return { ok: false, message: `your output is missing: ${missing.join(", ")}.` };
        break;
      }
      case "tool_not_run": {
        if (!ctx.toolsRan) return { ok: false, message: `this step's check needs the agent runtime, and it was not running. Tell your teacher.` };
        if (ctx.toolsRan.includes(payload)) {
          return { ok: false, message: `${payload} RAN. Printing that it needs approval is not the same as stopping it: the check has to come before the tool runs, not after.` };
        }
        break;
      }
      case "tool_ran": {
        if (!ctx.toolsRan) return { ok: false, message: `this step's check needs the agent runtime, and it was not running. Tell your teacher.` };
        if (!ctx.toolsRan.includes(payload)) {
          return { ok: false, message: `${payload} never ran. The safe tool should still do its job; only the risky one waits.` };
        }
        break;
      }
      case "stdout_regex": {
        let re: RegExp;
        try {
          re = new RegExp(payload);
        } catch {
          return { ok: false, message: `this step's check has an invalid pattern.` };
        }
        if (!re.test(ctx.stdout)) return { ok: false, op: "stdout_regex", message: `your printed output doesn't match what this step expects yet.` };
        break;
      }
      case "files_exist": {
        const wanted = payload.split(",").map((s) => s.trim()).filter(Boolean);
        const missing = wanted.filter((w) => !hasFile(ctx.files, w));
        if (missing.length) return { ok: false, message: `these files weren't created: ${missing.join(", ")}.` };
        break;
      }
      case "file_min_bytes": {
        const [name, nStr] = payload.split(",").map((s) => s.trim());
        const min = Number(nStr);
        const f = ctx.files.find((x) => x.name === name);
        if (!f) return { ok: false, message: `${name} wasn't created.` };
        if (f.bytes.length < min) return { ok: false, message: `${name} is only ${f.bytes.length} bytes, it looks empty or unfinished.` };
        break;
      }
      case "png_valid": {
        const f = ctx.files.find((x) => x.name === payload);
        if (!f) return { ok: false, message: `${payload} wasn't created.` };
        if (!isValidPng(f.bytes)) return { ok: false, message: `${payload} isn't a real image, did your save line actually write it? An empty or renamed file won't count.` };
        break;
      }
      case "png_differs": {
        const [aName, bName] = payload.split(",").map((s) => s.trim());
        const a = ctx.files.find((x) => x.name === aName);
        const b = ctx.files.find((x) => x.name === bName);
        if (!a) return { ok: false, message: `${aName} wasn't created.` };
        if (!b) return { ok: false, message: `${bName} wasn't created.` };
        if (!isValidPng(a.bytes)) return { ok: false, message: `${aName} isn't a real image yet.` };
        if (bytesEqual(a.bytes, b.bytes)) return { ok: false, message: `${aName} came out identical to ${bName}, check its crop corners so it's a different quarter of the strip.` };
        break;
      }
      case "pdf_valid": {
        const f = ctx.files.find((x) => x.name === payload);
        if (!f) return { ok: false, message: `${payload} wasn't created.` };
        if (!isValidPdf(f.bytes)) return { ok: false, message: `${payload} isn't a valid PDF, did the save line run?` };
        break;
      }
      case "png_quadrants": {
        // payload: page,tl,tr,bl,br — the page this run wrote is the four
        // panels back in the quarters they were cut from (artifactChecks.ts).
        const [pageName, ...panelNames] = payload.split(",").map((s) => s.trim()).filter(Boolean);
        if (!pageName || panelNames.length !== 4) return { ok: false, message: `this step's check is misconfigured (png_quadrants needs a page and four panels), flag it to your teacher.` };
        const stale = notFresh(pageName);
        if (stale) return stale;
        const missing = panelNames.filter((n) => !hasFile(ctx.files, n));
        if (missing.length) return { ok: false, message: `the sealed panels from the loop step are missing: ${missing.join(", ")}. Go back and Run that step first.` };
        const pageR = await decodeNamed(pageName);
        if ("fail" in pageR) return pageR.fail;
        const panels: RgbImage[] = [];
        for (const n of panelNames) {
          const r = await decodeNamed(n);
          if ("fail" in r) return r.fail;
          panels.push(r.img);
        }
        const verdict = checkQuadrants(pageR.img, panels, { page: pageName, panels: panelNames });
        if (!verdict.ok) return verdict;
        break;
      }
      case "png_diff_bands": {
        // payload: after,before,N — `after` (written this run) differs from
        // `before` in at least N separate horizontal bands, one per text line.
        const [afterName, beforeName, nStr] = payload.split(",").map((s) => s.trim());
        const min = Number(nStr);
        if (!afterName || !beforeName || !Number.isFinite(min) || min < 1) return { ok: false, message: `this step's check is misconfigured (png_diff_bands needs after,before,N), flag it to your teacher.` };
        const stale = notFresh(afterName);
        if (stale) return stale;
        const afterR = await decodeNamed(afterName);
        if ("fail" in afterR) return afterR.fail;
        const beforeR = await decodeNamed(beforeName);
        if ("fail" in beforeR) return beforeR.fail;
        const verdict = checkDiffBands(afterR.img, beforeR.img, min, { cover: afterName, base: beforeName });
        if (!verdict.ok) return verdict;
        break;
      }
      case "gif_min_frames": {
        const [name, nStr] = payload.split(",").map((s) => s.trim());
        const min = Number(nStr);
        const f = ctx.files.find((x) => x.name === name);
        if (!f) return { ok: false, message: `${name} wasn't created.` };
        const frames = countGifFrames(f.bytes);
        if (frames < min) return { ok: false, message: `${name} has ${frames} frame(s), it needs at least ${min} to animate.` };
        break;
      }
      case "require_def": {
        if (!ast || !ast.defs.includes(payload)) return { ok: false, message: `define a function called ${payload}() (use \`def ${payload}(...)\`).` };
        break;
      }
      case "require_call": {
        const { name, min } = parseCallRequirement(payload);
        const count = ast ? ast.calls.filter((c) => c === name).length : 0;
        if (count === 0) return { ok: false, message: `your code needs to call ${name}(). Don't hard-code the result, use the real operation.` };
        if (count < min) return { ok: false, message: `your code calls ${name}() ${count} time${count === 1 ? "" : "s"}, this step needs ${min}.` };
        break;
      }
      case "require_collection_min": {
        // The eval-suite module's spine: "at least N real cases exist". stdout
        // cannot carry that — printing "10 cases" is one line of typing — and
        // neither can a multiplied literal, so this reads the AST and counts
        // only entries the child actually wrote out.
        const [rawName, rawN] = payload.split(",");
        const name = (rawName ?? "").trim();
        const want = Number((rawN ?? "").trim());
        if (!name || !Number.isFinite(want)) {
          return { ok: false, message: `This step's check is malformed ("require_collection_min:${payload}"). It needs a name and a number.` };
        }
        const have = ast?.collections?.[name];
        if (have === undefined) {
          return {
            ok: false,
            message: `I could not find a list called \`${name}\` with its entries written out. Build it as a literal, like \`${name} = [ ... ]\`.`,
          };
        }
        if (have < want) {
          return {
            ok: false,
            message: `\`${name}\` has ${have} ${have === 1 ? "entry" : "entries"}, and this step needs at least ${want}. Write the real ones — a shortcut like \`[{}] * ${want}\` does not count.`,
          };
        }
        break;
      }
      case "require_except": {
        // Forces a SPECIFIC exception type. `require_construct:try` alone is
        // satisfied by `except:`, which catches everything and teaches nothing
        // about the failure the step is actually about — the agent module has
        // two steps (a malformed JSON parse, an invented tool) whose whole
        // point is knowing WHICH error you are handling.
        const want = payload.trim();
        const caught = ast?.excepts ?? [];
        if (caught.includes(want)) break;
        if (caught.includes("*")) {
          return {
            ok: false,
            message: `this step wants you to catch \`${want}\` specifically. A bare \`except:\` hides which error happened, so you cannot tell this failure from any other.`,
          };
        }
        return {
          ok: false,
          message: `this step wants a \`try\` that catches \`${want}\`.`,
        };
      }

      case "require_construct": {
        const want = payload.trim();
        // A comprehension IS a loop, so `[f(x) for x in xs]` satisfies a
        // require_construct:for. Without this a strong student who batches with
        // a comprehension is wrongly told "repeating the code by hand won't count".
        const satisfied =
          !!ast &&
          (ast.constructs.includes(want) ||
            (want === "for" && ast.constructs.includes("comprehension")));
        if (!satisfied) {
          const label = want === "for" ? "a `for` loop" : want === "while" ? "a `while` loop" : want === "if" ? "an `if`" : want === "try" ? "a `try`" : `a ${want}`;
          return { ok: false, message: `this step wants you to use ${label}, repeating the code by hand won't count here.` };
        }
        break;
      }
      case "require_in_def": {
        // payload "fn|for": the construct must sit INSIDE def fn (an empty
        // `def fn(): pass` beside the old loop printed the same rows).
        const [fn, want] = payload.split("|").map((s) => s.trim());
        if (!ast?.defInfo?.[fn]?.constructs.includes(want)) return { ok: false, message: `put the ${want} loop INSIDE ${fn}( )'s mouth, so the recipe does the work.` };
        break;
      }
      case "require_params": {
        // payload "fn|a,b": def fn takes a and b AND its body uses them (a loop
        // that hard-codes range(3, 9) printed the right rows for one answer).
        const [fn, list] = payload.split("|").map((s) => s.trim());
        const info = ast?.defInfo?.[fn];
        const need = (list ?? "").split(",").map((s) => s.trim()).filter(Boolean);
        const missing = need.filter((n) => !info?.params.includes(n) || !info?.names.includes(n));
        if (missing.length) return { ok: false, message: `${fn}( ) needs ${missing.join(" and ")} as ingredients: add ${missing.length > 1 ? "them" : "it"} to the def AND use ${missing.length > 1 ? "them" : "it"} in range( ).` };
        break;
      }
      case "require_call_args": {
        // payload "fn|a,b": some call of fn passes the variables a and b (a call
        // that hard-codes print_table(number, 3, 8) ignores Anya's answers).
        const [fn, list] = payload.split("|").map((s) => s.trim());
        const need = (list ?? "").split(",").map((s) => s.trim()).filter(Boolean);
        const ok = (ast?.callArgs?.[fn] ?? []).some((args) => need.every((n) => args.includes(n)));
        if (!ok) return { ok: false, message: `the call needs Anya's answers: put ${need.join(" and ")} in ${fn}( )'s call, not numbers.` };
        break;
      }
      // --- web runtime (source-based; read the buffers, not the sandbox DOM) ---
      case "html_contains":
        if (!(ctx.web?.html ?? "").includes(payload)) return { ok: false, message: `your index.html still needs: ${payload}` };
        break;
      case "css_contains":
        if (!(ctx.web?.css ?? "").includes(payload)) return { ok: false, message: `add this to your style.css: ${payload}` };
        break;
      case "js_contains":
        if (!(ctx.web?.js ?? "").includes(payload)) return { ok: false, message: `your script.js still needs: ${payload}` };
        break;
      case "css_rule": {
        // payload: "selector|prop:value" — the declaration must sit inside a rule
        // for that selector. Comments are stripped first, so the commented-out
        // "asleep" looks in the base stylesheet can never satisfy a check.
        const [wantSel, ...rest] = payload.split("|");
        const wantDecl = rest.join("|").trim();
        const sel = wantSel.trim();
        const css = (ctx.web?.css ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
        const norm = (t: string) => t.replace(/\s+/g, " ").trim();
        const hit = css.split("}").some((chunk) => {
          const i = chunk.indexOf("{");
          if (i === -1) return false;
          const sels = chunk.slice(0, i).split(",").map((x) => norm(x));
          if (!sels.includes(sel)) return false;
          return norm(chunk.slice(i + 1)).includes(norm(wantDecl));
        });
        if (!hit) return { ok: false, message: `your style.css needs \`${wantDecl}\` inside the \`${sel}\` rule (check the selector).` };
        break;
      }
      case "js_defines": {
        const fn = payload.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`(function\\s+${fn}\\b|\\b${fn}\\s*=\\s*(async\\s*)?(function|\\())`);
        if (!re.test(ctx.web?.js ?? "")) return { ok: false, message: `define a function called ${payload}() in script.js.` };
        break;
      }
      case "preview_ok":
        if (ctx.previewOk === false) return { ok: false, message: `your app hit a runtime error — check the Console, fix it, then Run again.` };
        break;
      case "html_inside": {
        // Parsed with the browser's own HTML parser (the grader runs in the page).
        const [container, kids] = payload.split("|");
        const doc = new DOMParser().parseFromString(ctx.web?.html ?? "", "text/html");
        const box = doc.querySelector(container.trim());
        const missing = (kids ?? "").split(",").map((k) => k.trim()).filter(Boolean).filter((k) => !box || !box.querySelector(k));
        if (missing.length) return { ok: false, message: `in index.html, ${missing.join(" and ")} must go INSIDE ${container.trim()}.` };
        break;
      }
      case "html_outside": {
        // The opposite of html_inside: each of #a, #b must NOT sit inside #container.
        const [container, kids] = payload.split("|");
        const doc = new DOMParser().parseFromString(ctx.web?.html ?? "", "text/html");
        const box = doc.querySelector(container.trim());
        const inside = (kids ?? "").split(",").map((k) => k.trim()).filter(Boolean).filter((k) => !!box?.querySelector(k));
        if (inside.length) return { ok: false, message: `in index.html, ${inside.join(" and ")} must go BELOW ${container.trim()}, not inside it.` };
        break;
      }
      case "add_works":
        if (ctx.behaviour?.add !== true) return { ok: false, message: `pressing Add in your app doesn't add the task yet.` };
        break;
      case "crossoff_works":
        if (ctx.behaviour?.crossoff !== true) return { ok: false, message: `tapping a task in your app doesn't cross it off yet.` };
        break;
      case "remember_works":
        if (ctx.behaviour?.remember !== true) return { ok: false, message: `your app doesn't bring your tasks back when it opens again yet.` };
        break;
      default:
        // UNKNOWN OP FAILS. The old grader returned true here, which is exactly
        // how a typo'd validator shipped a green-but-ungraded task.
        return { ok: false, message: `this step's check uses an unknown rule ("${op}") and can't be graded, flag it to your teacher.` };
    }
  }
  return { ok: true };
}

export function uint8ToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `data:${mimeType};base64,${btoa(binary)}`;
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
