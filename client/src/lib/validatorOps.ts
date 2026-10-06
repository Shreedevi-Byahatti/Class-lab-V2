/**
 * validatorOps, the single source of truth for the text-coding grader's DSL.
 *
 * A task's `validator` string is one or more clauses joined by " && ". Every
 * clause is `op:payload`. This module is intentionally dependency-free (no
 * browser or pyodide imports) so it can be used by BOTH:
 *   - client/src/data/projects/schema.ts (validate:lessons, runs in node/tsx) ,
 *     to REJECT a misspelled op at authoring time, and
 *   - client/src/lib/pyodide.ts (the runtime grader), to EVALUATE the rule.
 *
 * The whole point: an unknown/typo'd op is a HARD failure, not a silent pass.
 * (The old grader returned `true` for any op it didn't recognise, so a typo'd
 * validator shipped a gameable-but-green task.)
 */

/** Ops the grader knows how to evaluate. Anything else is a hard failure. */
export const VALIDATOR_OPS = [
  // --- output assertions ---
  "stdout_contains_all", // payload: comma-separated substrings, all must appear
  "stdout_regex", //        payload: a JS RegExp source, must match stdout
  // --- file assertions ---
  "files_exist", //         payload: comma-separated filenames, all must be produced
  "file_min_bytes", //      payload: "name,N", file `name` produced and >= N bytes
  "png_valid", //           payload: filename, real PNG (8-byte signature) so an
  //                        empty/renamed/garbage file can't pass a name-only check
  "png_differs", //         payload: "a,b", both real PNGs AND their bytes differ —
  //                        catches a wrong crop that duplicates another panel
  "pdf_valid", //           payload: filename, real PDF (starts %PDF, ends %%EOF)
  // --- pixel assertions (decode the PNG; see pngDecode.ts / artifactChecks.ts) ---
  "png_quadrants", //       payload: "page,tl,tr,bl,br" — `page` was written by THIS
  //                        run, is 2x2 of the four (sealed) panels, and each quarter
  //                        holds its own panel pixel-for-pixel. Grades the picture,
  //                        not the code, so loops/computed corners pass and a
  //                        half-empty or swapped page fails naming the quarters.
  "png_diff_bands", //      payload: "after,before,N" — `after` was written by THIS
  //                        run and differs from `before` in >= N separate horizontal
  //                        bands (one per drawn line of text). Overlapping lines
  //                        merge into one band and fail.
  "gif_min_frames", //      payload: "name,N", animated GIF with >= N frames
  // --- AST structural forcing (the text analog of requireBlockType) ---
  "require_def", //         payload: function name that must be `def`-ined
  "require_call", //        payload: function/method name that must be called
  "require_construct", //   payload: for | while | if | comprehension | try
  "require_collection_min", // payload: "NAME,N" — a list/tuple/set/dict LITERAL
  //                        assigned to NAME must spell out at least N entries.
  //                        Static, on purpose: an eval suite's size is the one
  //                        fact stdout cannot be trusted for, because printing
  //                        "10 cases" is one line of typing. [{}] * 10 does not
  //                        count either, so the child writes the cases.
  "require_except", //      payload: an exception type name that must be caught by
  //                        NAME, e.g. "KeyError". A bare `except:` FAILS: it
  //                        catches everything, so it cannot tell the failure the
  //                        step is about from any other, and the agent module has
  //                        two steps (a malformed JSON parse, a tool the model
  //                        invented) whose entire point is knowing which one.
  // --- agent runtime (lessons with a cassette) ---
  "tool_ran", //            payload: a registered tool name that must have
  //                        EXECUTED this Run (AgentSession.ranTools). Agent
  //                        lessons only; refuses loudly anywhere else.
  "tool_not_run", //        payload: a registered tool name that must NOT have
  //                        executed. A guardrail is judged on whether the action
  //                        happened: a printed "NEEDS APPROVAL" after the send
  //                        passes every stdout rule and fails this one.
  "require_in_def", //      payload: "fn|for" — the construct sits INSIDE def fn
  "require_call_args", //   payload: "fn|a,b" — some call of fn passes the variables a, b
  "require_params", //      payload: "fn|a,b" — def fn takes a, b AND its body uses them
  // --- web runtime (runtime:"web" lessons) ---
  // Source-based: they read the student's file buffers, NOT the rendered DOM (a
  // sandbox="allow-scripts" iframe is an opaque origin the parent can't query).
  "html_contains", //       payload: substring that must appear in index.html
  "css_contains", //        payload: substring that must appear in style.css
  "js_contains", //         payload: substring that must appear in script.js
  "js_defines", //          payload: fn name; matches `function foo`/`foo = (…) =>`
  "css_rule", //            payload: "selector|prop:value" — the declaration must
  //                        live INSIDE a rule for that selector (comments
  //                        stripped first). css_contains alone cannot tell
  //                        `.done { line-through }` from `.topbar { line-through }`,
  //                        so a child could pass step 11 with a planner that
  //                        strikes its own title and never crosses a task off.
  "preview_ok", //          no payload: the last Run reported no uncaught JS error
  "html_inside", //         payload: "#container|#a,#b" — each of #a, #b must sit INSIDE
  //                        #container in index.html. html_contains cannot see
  //                        nesting: a planner whose Add button was dropped below
  //                        the list (outside the form) passed every Check while
  //                        pressing Add did nothing (a button outside a form does
  //                        not send it).
  "html_outside", //        payload: "#container|#a,#b" — each of #a, #b must NOT sit
  //                        inside #container. A task list dropped INTO the
  //                        add-a-task form passed every Check, and the form's
  //                        row layout squeezed the text box too thin to type in
  //                        (teacher report: "not able to add a new task").
  // --- web runtime BEHAVIOUR (see webBehaviour.ts) ---
  // Source can lie (a program can contain every needle and still throw on Add),
  // so these read what happened when the grader really used the app in a
  // hidden sandboxed frame just before grading.
  "add_works", //           no payload: typing a task + pressing Add added that row
  "crossoff_works", //      no payload: tapping the new row crossed it off (line-through)
  "remember_works", //      no payload: reopening the app with its saved storage brought the row back
] as const;

export type ValidatorOp = (typeof VALIDATOR_OPS)[number];

export const VALIDATOR_OP_SET: ReadonlySet<string> = new Set(VALIDATOR_OPS);

export type ValidatorClause = { op: string; payload: string };

/** Split a validator rule into its AND-clauses. `op` is everything before the
 *  first ":"; `payload` is the remainder (so a payload may itself contain ":",
 *  e.g. `require_construct:for`). */
export function parseValidatorRule(rule: string): ValidatorClause[] {
  return rule
    .split("&&")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((clause) => {
      const idx = clause.indexOf(":");
      const op = (idx === -1 ? clause : clause.slice(0, idx)).trim();
      const payload = (idx === -1 ? "" : clause.slice(idx + 1)).trim();
      return { op, payload };
    });
}

/** The literals a `stdout_contains_all` payload demands, split EXACTLY as the
 *  grader splits them. Exported so the proof harness builds its probes from the
 *  grader's own reading of a rule: a probe that split differently could fail for
 *  the wrong reason and report a gate as robust when it is not. */
export function stdoutNeedles(payload: string): string[] {
  return payload.split(",").map((s) => s.trim()).filter(Boolean);
}

/** `require_call` payload: `name` (called at least once) or `name*N` (called
 *  at least N times, counting every call site in the source). The count form
 *  forces "ask three questions" (`input*3`) where a one-input program would
 *  otherwise already pass. */
export function parseCallRequirement(payload: string): { name: string; min: number } {
  const m = /^(.+?)\*(\d+)$/.exec(payload.trim());
  return m ? { name: m[1].trim(), min: Math.max(1, Number(m[2])) } : { name: payload.trim(), min: 1 };
}

/** Authoring-time check used by the Zod schema: every clause must name a known
 *  op (else it's a typo that would ship a task nothing can grade). */
export function validatorRuleIsWellFormed(rule: string): { ok: boolean; badOp?: string } {
  const clauses = parseValidatorRule(rule);
  if (clauses.length === 0) return { ok: false };
  for (const c of clauses) {
    if (!VALIDATOR_OP_SET.has(c.op)) return { ok: false, badOp: c.op };
  }
  return { ok: true };
}
