import { useMemo } from "react";

/**
 * PySheet — Anya's homework sheet: the ALWAYS-VISIBLE output of a Python-blocks
 * step (the Planner "live phone" idea, for Python). It sits beside the blocks,
 * re-runs the child's real program as they build (live, never graded), and
 * draws the step's GOAL as ghost rows (`7 × 3 = __`) that the program's real
 * output fills in, the way a Hawkeye target shows a hit.
 *
 * Anya's answers live ON the sheet: one box per input() the program makes,
 * labelled with the program's own question. They feed input() for both the
 * live preview and ▶ Run & Check, so no browser dialog ever opens.
 *
 * Presentation only: grading is still the step's validator, run by the page.
 */

export type SheetGoal = "name" | "row1" | "table" | "range" | "list";

export type PyRun = {
  id: number; // bumps every run so the sheet re-animates
  stdout: string;
  ok: boolean;
  traceback?: string;
  errorLine?: number | null;
  inputs: { ask: string; answer: string }[];
  /** true = step passed · false = ran but not done yet · null = not graded (live) */
  passed: boolean | null;
  reaction?: string; // the step's `success` line, shown when it passes
  note?: string; // why it is not done yet
  /** Live runs only: does the program also pass this step's own check (the new
   *  block is there)? false = the rows match but the step's idea is missing,
   *  e.g. step 6 opens with step 4's program, which already prints the table. */
  stepReady?: boolean;
  live?: boolean;
};

type TableRow = { a: number; b: number; c: number; word: string };
const TABLE_RE = /^\s*(-?\d+)\s+(x|times|\*|×)\s+(-?\d+)\s*=\s*(-?\d+)\s*$/i;

function parse(stdout: string, inputs: PyRun["inputs"]) {
  const rows: TableRow[] = [];
  const texts: string[] = [];
  let list: string[] | null = null;
  let lists = 0; // how many times a list was printed (print(table) inside the loop prints it every turn)
  const asks = inputs.map((i) => i.ask);
  for (const raw of stdout.replace(/\n+$/, "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    // An input() line is "question answer" (the answer is echoed): the sheet
    // shows those in the answer boxes, not as printed output.
    if (asks.some((q) => q && line.startsWith(q))) continue;
    const m = TABLE_RE.exec(line);
    if (m) { rows.push({ a: +m[1], word: m[2], b: +m[3], c: +m[4] }); continue; }
    const l = /^\[(.*)\]$/.exec(line);
    if (l) { list = l[1].split(",").map((s) => s.trim()).filter(Boolean); lists++; continue; }
    texts.push(line);
  }
  return { rows, texts, list, lists };
}

const int = (s: string | undefined, d: number) => {
  const n = parseInt(String(s ?? "").trim(), 10);
  return Number.isFinite(n) ? n : d;
};

/** The rows this step's goal asks for, from Anya's CURRENT answers (change her
 *  table to 8 and the ghost rows become the 8s). Answers are matched to the
 *  program's questions by their TEXT when the run recorded them, so a child who
 *  asks "End at?" before "Start at?" is graded on what Anya actually answered
 *  to each, not on the box's position. Rows follow range(start, end + 1)
 *  exactly: start 0 is row 0, start > end is no rows (Python agrees). */
const MAX_GOAL_ROWS = 150; // the graded run stops at 400 printed lines, live at 200
function goalRows(goal: SheetGoal, answers: string[], inputs: PyRun["inputs"] = []): { n: number; bs: number[]; backwards?: boolean; tooMany?: boolean } {
  const asked = (re: RegExp) => inputs.find((i) => re.test(i.ask))?.answer;
  const n = int(asked(/table/i) ?? answers[0], 7);
  if (goal === "name") return { n, bs: [] };
  if (goal === "row1") return { n, bs: [1] };
  if (goal === "range" || goal === "list") {
    const s = int(asked(/start/i) ?? answers[1], 3), e = int(asked(/end/i) ?? answers[2], 8);
    if (s > e) return { n, bs: [], backwards: true };
    if (e - s + 1 > MAX_GOAL_ROWS) return { n, bs: [], tooMany: true };
    return { n, bs: Array.from({ length: e - s + 1 }, (_, i) => s + i) };
  }
  return { n, bs: Array.from({ length: 10 }, (_, i) => i + 1) };
}

/** Anya's sheet, judged. ONE function for both the sheet's own "Looks right!"
 *  and Run & Check, so the grade can never disagree with what the child SEES
 *  (design decision 3: a step passes when the grader passes AND the sheet shows
 *  it). The validators alone can't do this: they don't know Anya's answers, so
 *  `range(start, end)` (row 8 missing) or a leftover row print passed them. */
export function sheetCheck(stdout: string, inputs: PyRun["inputs"], goal: SheetGoal, answers: string[], code?: string) {
  const parsed = parse(stdout, inputs);
  const { n, bs, backwards, tooMany } = goalRows(goal, answers, inputs);
  const wanted = new Set(bs);
  const cell = (b: number) => parsed.rows.find((r) => r.a === n && r.b === b);
  const filled = bs.filter((b) => cell(b)?.c === n * b).length;
  // A row the goal doesn't want, OR a second copy of one it does (a leftover
  // row-1 print outside the loop): both are "not on Anya's sheet".
  const seen = new Set<number>();
  const extras = parsed.rows.filter((r) => {
    if (r.a !== n || !wanted.has(r.b) || seen.has(r.b)) return true;
    seen.add(r.b);
    return false;
  });
  const expectList = bs.map((b) => String(n * b));
  const listOk = goal !== "list" || (!!parsed.list && parsed.lists === 1 && parsed.list.join(",") === expectList.join(","));
  const nameLine = parsed.texts[0];
  const DEFAULT_NAME = "Hello!"; // the print block's starter text, not a name
  // Start > End: range() is empty, so an empty sheet is "right" but teaches
  // nothing. Never complete; say what to change (Anya's numbers, not the code).
  const complete = goal === "name" ? !!nameLine && nameLine !== DEFAULT_NAME : !backwards && !tooMany && filled === bs.length && extras.length === 0 && listOk;
  let why: string | undefined;
  if (!complete) {
    const missing = bs.filter((b) => !cell(b));
    const wrong = bs.find((b) => cell(b) && cell(b)!.c !== n * b);
    const dup = extras.find((r) => r.a === n && wanted.has(r.b));
    // A recipe whose only call sits INSIDE its own def is never run: nothing prints.
    const defs = code ? [...code.matchAll(/^def\s+(\w+)\s*\(/gm)].map((m) => m[1]) : [];
    const callOnlyInside = defs.find((d) => new RegExp(`^\\s+${d}\\(`, "m").test(code!) && !new RegExp(`^${d}\\(`, "m").test(code!));
    if (backwards) why = "Start is bigger than End, so range( ) has no rows. Swap Anya's two numbers.";
    else if (tooMany) why = `that is more rows than Anya's sheet holds. Keep End within ${MAX_GOAL_ROWS} rows of Start.`;
    else if (goal === "name") why = nameLine === DEFAULT_NAME ? "Hello! is not a name. Type the Machine's own name in the quotes." : "the name plate is still blank. Print the Machine's name.";
    else if (parsed.rows.length === 0 && !callOnlyInside) why = "no rows on Anya's sheet yet. Something has to print them.";
    else if (callOnlyInside && parsed.rows.length === 0) why = `${callOnlyInside}( ) is never used: its call is INSIDE the def. Drag the call out, under the def.`;
    else if (goal === "list" && parsed.lists > 1) why = "print(table) runs on every turn of the loop. Move it UNDER the loop, so the tray prints once.";
    else if (wrong !== undefined) why = `${n} × ${wrong} should be ${n * wrong}.`;
    else if (dup) why = `${dup.a} × ${dup.b} is printed twice. Bin the extra print.`;
    else if (extras.length) why = `${extras[0].a} × ${extras[0].b} is not on Anya's sheet.`;
    else if (missing.length) why = `row ${n} × ${missing[missing.length - 1]} is missing from Anya's sheet.`;
    else if (goal === "list" && !parsed.list) why = "the answers tray is empty. Add print(table) inside the def, under the loop.";
    else why = `the answers tray should show [${expectList.join(", ")}].`;
  }
  return { parsed, n, bs, wanted, cell, filled, extras, expectList, listOk, nameLine, complete, why };
}

/** Plain words for the errors a first program actually hits. */
export function errorHint(last: string, code = ""): string | null {
  const defs = [...code.matchAll(/^def\s+(\w+)\s*\(/gm)].map((m) => m[1]);
  // A recipe that calls ITSELF (its call left inside its own def, plus one
  // outside) never stops printing: the range( ) is not the problem.
  const selfCall = defs.find((d) => new RegExp(`^\\s+${d}\\(`, "m").test(code));
  if (/printed more than|ran longer than/.test(last) && selfCall) return `The recipe calls itself: ${selfCall}( ) is used INSIDE its own def, so it never stops. Drag that inner call out.`;
  if (/printed more than/.test(last)) return "Check the numbers inside range( ) and Anya's End number: the loop is doing far more turns than you meant.";
  if (/ran longer than/.test(last)) return "The loop never finishes. Check the numbers inside range( ) and Anya's answers.";
  if (/invalid literal for int\(\)/.test(last)) return "int( ) needs a whole number. Put digits like 7 in Anya's box, not a word, and don't leave it empty.";
  const name = /NameError: name '(\w+)' is not defined/.exec(last);
  // The def exists but runs too late: it is loose (loose stacks run after the
  // program) or snapped under its call.
  if (name && defs.includes(name[1])) return `${name[1]}( ) is used before its def runs. Snap the def into the program, ABOVE the line that calls it.`;
  // Made inside the recipe, used outside it: the name lives only in the def.
  if (name && new RegExp(`^\\s+${name[1]}\\s*=`, "m").test(code) && !new RegExp(`^${name[1]}\\s*=`, "m").test(code)) return `${name[1]} lives inside the recipe. Put that line INSIDE the def too, under the loop.`;
  if (name) return `Python met ${name[1]} before it was made. Is the line that makes ${name[1]} ABOVE the line that uses it?`;
  if (/can't multiply sequence|can only concatenate str/.test(last)) return "That is text, not a number. Wrap input( ) in int( ) so the machine can do maths with it.";
  const args = /(\w+)\(\) (missing \d+ required positional arguments?|takes \d+ positional arguments? but \d+ (were|was) given)/.exec(last);
  if (args) return `The recipe and the call don't match. Put the same ingredients in ${args[1]}( )'s call as in its def.`;
  if (/IndentationError/.test(last)) return "A line is in the wrong place. Lines inside a for or def must sit INSIDE its mouth.";
  if (/SyntaxError/.test(last)) return "Python could not read this line. Check that quotes and brackets come in pairs.";
  return null;
}

/** The story persona: a flat coded face (no bitmap, crisp at any size). */
export function PersonaFace({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <circle cx="20" cy="20" r="20" fill="#ede9fe" />
      <circle cx="9" cy="12" r="6" fill="#2b1a10" />
      <circle cx="31" cy="12" r="6" fill="#2b1a10" />
      <circle cx="20" cy="22" r="12" fill="#a0673f" />
      <path d="M8.5 20c0-8 5-12.5 11.5-12.5S31.5 12 31.5 20c-3-4.5-7-6-11.5-6s-8.5 1.5-11.5 6z" fill="#2b1a10" />
      <circle cx="9" cy="10" r="2.2" fill="#facc15" />
      <circle cx="31" cy="10" r="2.2" fill="#facc15" />
      <circle cx="15.5" cy="23" r="1.6" fill="#1e1b2e" />
      <circle cx="24.5" cy="23" r="1.6" fill="#1e1b2e" />
      <circle cx="12.5" cy="26.5" r="2" fill="#f472b6" opacity="0.45" />
      <circle cx="27.5" cy="26.5" r="2" fill="#f472b6" opacity="0.45" />
      <path d="M16.5 27.5q3.5 3 7 0" stroke="#1e1b2e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function PySheet({ run, busy, goal, title, persona, prompts, answers, onAnswer, onContinue }: {
  run: PyRun | null;
  busy: boolean; // a run is in flight (or Pyodide is still warming up)
  goal: SheetGoal;
  title: string;
  persona?: string;
  /** The program's input() questions, in order (from the generated code). */
  prompts: string[];
  answers: string[];
  onAnswer: (i: number, v: string) => void;
  onContinue?: { label: string; go: () => void };
}) {
  const who = persona ?? "You";
  const sc = useMemo(() => sheetCheck(run?.stdout ?? "", run?.inputs ?? [], goal, answers), [run, goal, answers]);
  const { parsed, n, bs, wanted, cell, filled, extras, expectList, listOk, nameLine } = sc;
  const complete = !!run?.ok && sc.complete;

  const status = busy
    ? { text: "Running…", bg: "#e0e7ff", fg: "#4338ca" }
    : !run
      ? { text: "Waiting for blocks", bg: "#f1f5f9", fg: "#64748b" }
      : !run.ok
        ? { text: "Jammed", bg: "#fee2e2", fg: "#b91c1c" }
        : run.passed === true
          ? { text: "✓ Step done", bg: "#dcfce7", fg: "#15803d" }
          : run.passed === false
            ? { text: "Not done yet", bg: "#fef3c7", fg: "#b45309" }
            : complete && run.stepReady === false
              ? { text: "Add the new block", bg: "#fef3c7", fg: "#b45309" }
            : complete
              ? { text: "Looks right!", bg: "#dcfce7", fg: "#15803d" }
              : { text: "Live", bg: "#e0f2fe", fg: "#0369a1" };

  return (
    <div className="h-full min-h-0 flex flex-col" style={{ background: "#1e2233" }}>
      {/* The machine strip */}
      <div className="flex items-center gap-2 px-3 py-2 shrink-0">
        <span className="flex gap-1.5" aria-hidden>
          <span className="pym-lamp" style={{ background: run && !run.ok ? "#ef4444" : "#7f1d1d" }} />
          <span className="pym-lamp" style={{ background: busy ? "#f59e0b" : "#78350f" }} />
          <span className="pym-lamp" style={{ background: complete ? "#22c55e" : "#14532d" }} />
        </span>
        <span className="font-mono text-[11px] font-extrabold tracking-[0.06em] uppercase truncate min-w-0" style={{ color: "#e2e8f0" }} title={title}>{title}</span>
        {status.text !== "Live" && <span className="ml-auto text-[11px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: status.bg, color: status.fg }}>{status.text}</span>}
      </div>

      {/* The homework sheet */}
      <div className="pys-paper flex-1 min-h-0 mx-2.5 mb-2.5 rounded-xl overflow-y-auto relative" style={{ background: "#fffdf5" }}>
        <div className="absolute top-0 bottom-0 left-6 w-[1.5px]" style={{ background: "#fca5a5" }} aria-hidden />
        <div className="relative pl-9 pr-3 py-3 flex flex-col gap-2">
          {/* Name plate: the machine's first printed line */}
          <div className="flex items-center gap-2 min-h-[28px]">
            {nameLine ? (
              <span key={`${run?.id}-name`} className="pym-row text-[17px] font-extrabold" style={{ color: "#1e293b", fontFamily: "'Comic Sans MS','Chalkboard SE',cursive" }}>{nameLine}</span>
            ) : (
              <span className="text-[13px] italic" style={{ color: "#94a3b8" }}>{goal === "name" ? "Your machine's name prints here" : "The machine's name…"}</span>
            )}
          </div>

          {/* Anya's answers: one box per input() */}
          {prompts.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {prompts.map((q, i) => (
                <label key={i} className="flex items-center gap-2 justify-between">
                  <span className="font-mono text-[13px] font-bold min-w-0 truncate" style={{ color: "#334155" }}>{q || "input( )"}</span>
                  <span className="shrink-0 inline-flex items-center gap-1.5 pl-1 pr-1.5 py-0.5 rounded-full" style={{ background: "#ede9fe", border: "1.5px solid #c4b5fd" }} title={`${who} types her answer`}>
                    <PersonaFace size={20} />
                    <span className="text-[11px] font-bold" style={{ color: "#6d28d9" }}>{who}</span>
                    <input
                      value={answers[i] ?? ""}
                      onChange={(e) => onAnswer(i, e.target.value)}
                      inputMode="numeric"
                      aria-label={`${who}'s answer to: ${q}`}
                      className="w-12 text-center font-mono text-[14px] font-extrabold rounded-md outline-none"
                      style={{ background: "#fff", color: "#4c1d95", border: "1.5px solid #c4b5fd" }}
                    />
                  </span>
                </label>
              ))}
            </div>
          )}

          {/* A jam comes FIRST: below ten ghost rows it was off the bottom of the sheet */}
          {run && !run.ok && (
            <div className="pym-row rounded-lg px-3 py-2" style={{ background: "#fef2f2", border: "1.5px solid #fca5a5" }}>
              <div className="text-[13px] font-extrabold" style={{ color: "#b91c1c" }}>✗ The machine jammed{run.errorLine ? ` on line ${run.errorLine}` : ""}</div>
              {/* The error and its plain-words hint are Console output (one place). */}
              <div className="text-[12px] font-bold mt-0.5" style={{ color: "#7f1d1d" }}>{run.live ? "Press ▶ Run & Check and the Console says why." : "The Console says why."}</div>
            </div>
          )}
          {/* Goal rows: ghost until the program's output fills them */}
          {bs.length > 0 && (
            <div className="flex flex-col gap-[3px] mt-1">
              {bs.map((b) => {
                const r = cell(b);
                const ok = r && r.c === n * b;
                return (
                  <div key={`${run?.id}-${n}-${b}`} className={"flex items-center gap-2 font-mono text-[15px] font-extrabold leading-[23px] border-b " + (r ? "pym-row" : "")} style={{ borderColor: "#dbeafe" }}>
                    <span style={{ color: r ? "#1e293b" : "#cbd5e1" }}>{n}</span>
                    <span style={{ color: r ? "#8b5cf6" : "#e2e8f0" }}>{r && r.word.toLowerCase() === "times" ? "times" : "×"}</span>
                    <span style={{ color: r ? "#1e293b" : "#cbd5e1" }}>{b}</span>
                    <span style={{ color: r ? "#94a3b8" : "#e2e8f0" }}>=</span>
                    {r ? (
                      <span className="px-1.5 rounded-md" style={{ background: ok ? "#fce7f3" : "#fee2e2", color: ok ? "#be185d" : "#b91c1c" }}>{r.c}</span>
                    ) : (
                      <span className="inline-block w-9 border-b-2 border-dashed" style={{ borderColor: "#cbd5e1" }} />
                    )}
                    {ok && <span className="ml-auto text-[13px]" style={{ color: "#16a34a" }} aria-label="correct">✓</span>}
                    {r && !ok && <span className="ml-auto text-[11px] font-bold" style={{ color: "#b91c1c" }}>should be {n * b}</span>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Rows the goal did not ask for (a range off by one, a different table) */}
          {goal !== "name" && extras.length > 0 && (
            <div className="flex flex-col gap-[3px]">
              {extras.slice(0, 12).map((r, i) => (
                <div key={`${run?.id}-x${i}`} className="pym-row flex items-center gap-2 font-mono text-[14px] font-bold" style={{ color: "#b45309" }}>
                  <span className="line-through decoration-2" style={{ textDecorationColor: "#f59e0b" }}>{r.a} × {r.b} = {r.c}</span>
                  <span className="text-[11px] font-bold not-italic">{r.a === n && wanted.has(r.b) ? "printed twice" : "not on Anya's sheet"}</span>
                </div>
              ))}
            </div>
          )}

          {/* Other printed lines */}
          {parsed.texts.slice(1).map((t, i) => (
            <div key={`${run?.id}-t${i}`} className="pym-row font-mono text-[14px] font-semibold break-words" style={{ color: "#334155" }}>{t}</div>
          ))}

          {/* The answers tray (lists) */}
          {goal === "list" && (
            <div className="mt-1 rounded-lg px-2.5 py-2" style={{ background: "#f0f9ff", border: "1.5px dashed #7dd3fc" }}>
              <div className="text-[11px] font-extrabold uppercase tracking-wider mb-1" style={{ color: "#0369a1" }}>📋 table, the answers kept</div>
              {parsed.list ? (
                <div className="flex flex-wrap gap-1.5">
                  {parsed.list.map((it, i) => (
                    <span key={`${run?.id}-l${i}`} className="pym-row font-mono text-[14px] font-extrabold px-2 py-0.5 rounded-md" style={{ animationDelay: `${i * 60}ms`, background: "#e0f2fe", color: "#075985", border: "1.5px solid #7dd3fc" }}>{it}</span>
                  ))}
                </div>
              ) : (
                <div className="text-[12px] italic" style={{ color: "#64748b" }}>Empty: print( table ) shows what the machine kept.</div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* Footer: progress, the reaction, the way on */}
      <div className="shrink-0 px-2.5 pb-2.5 flex flex-col gap-1.5">
        {bs.length > 0 && run?.ok && (
          <div className="text-[12px] font-extrabold" style={{ color: complete ? "#86efac" : "#cbd5e1" }}>
            {filled} of {bs.length} row{bs.length === 1 ? "" : "s"} on Anya's sheet{complete && run.passed === null && run.stepReady !== false ? " · press ▶ Run & Check" : ""}
          </div>
        )}
        {/* "Not done yet" reasons are Console output: the chip above + the Console tab's badge. */}
        {run?.passed === true && run.reaction && (
          <div className="pym-row flex items-start gap-2">
            <PersonaFace size={30} />
            <div className="flex-1 min-w-0 rounded-xl px-3 py-1.5 text-[13px] font-bold leading-snug" style={{ background: "#ffffff", color: "#1e293b" }}>
              {persona ? <span style={{ color: "#7c3aed" }}>{persona}: </span> : null}{run.reaction}
            </div>
          </div>
        )}
        {onContinue && (
          <button onClick={onContinue.go} className="self-end text-[13px] font-extrabold px-3.5 py-1.5 rounded-full press-bounce max-w-full truncate" style={{ background: "linear-gradient(135deg, #8b5cf6, #ec4899)", color: "#fff", boxShadow: "0 4px 12px rgba(139,92,246,0.35)" }}>
            {onContinue.label}
          </button>
        )}
      </div>
    </div>
  );
}
