import { useEffect, useMemo, useRef, useState } from "react";

/**
 * PyMachineCard — the payoff of a Python-blocks Run, shown OVER the canvas where
 * the child is already looking. The program's real stdout "prints" onto a paper
 * roll line by line: times-table lines become big `7 × 3 = 21` tiles, each
 * input() becomes "Anya typed 7", a list becomes chips. On a pass the story
 * persona reacts with the step's `success` line; on an error the card says the
 * machine jammed and names the line (the code panel highlights it too).
 *
 * Presentation only: it reads the run result the page already has, it never
 * grades or re-runs anything.
 */

export type PyRun = {
  id: number; // bumps every Run so the card replays
  stdout: string;
  ok: boolean;
  traceback?: string;
  errorLine?: number | null;
  inputs: { ask: string; answer: string }[];
  /** true = step passed · false = ran but not done yet · null = not graded */
  passed: boolean | null;
  reaction?: string; // the step's `success` line, shown when it passes
  note?: string; // why it is not done yet
};

type Row =
  | { kind: "ask"; ask: string; answer: string }
  | { kind: "table"; a: string; b: string; c: string; word: string }
  | { kind: "list"; items: string[] }
  | { kind: "text"; text: string };

const TABLE_RE = /^\s*(-?\d+)\s+(x|times|\*|×)\s+(-?\d+)\s*=\s*(-?\d+)\s*$/i;

function toRows(stdout: string, inputs: PyRun["inputs"]): Row[] {
  const rows: Row[] = [];
  let k = 0;
  for (const raw of stdout.replace(/\n+$/, "").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const inp = inputs[k];
    if (inp && line.trim().startsWith(inp.ask) && line.trim().endsWith(inp.answer)) {
      rows.push({ kind: "ask", ask: inp.ask, answer: inp.answer });
      k++;
      continue;
    }
    const m = TABLE_RE.exec(line);
    if (m) { rows.push({ kind: "table", a: m[1], word: m[2], b: m[3], c: m[4] }); continue; }
    const l = /^\s*\[(.*)\]\s*$/.exec(line);
    if (l) { rows.push({ kind: "list", items: l[1].split(",").map((s) => s.trim()).filter(Boolean) }); continue; }
    rows.push({ kind: "text", text: line });
  }
  // An input the program asked for but whose echo we could not find in stdout
  // (e.g. it crashed right after) still shows, so the child sees their answer.
  for (; k < inputs.length; k++) rows.push({ kind: "ask", ask: inputs[k].ask, answer: inputs[k].answer });
  return rows;
}

/** Plain words for the errors a first program actually hits. The real Python
 *  message stays on screen above this; the hint says what to DO about it. */
function errorHint(last: string): string | null {
  if (/invalid literal for int\(\)/.test(last)) return "int( ) needs a whole number. Type digits like 7 in the box, not a word, and don't leave it empty.";
  const name = /NameError: name '(\w+)' is not defined/.exec(last);
  if (name) return `Python met ${name[1]} before it was made. Is the line that makes ${name[1]} ABOVE the line that uses it? Check the spelling too.`;
  if (/can't multiply sequence|can only concatenate str/.test(last)) return "That is text, not a number. Wrap input( ) in int( ) so the machine can do maths with it.";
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
      <circle cx="15.5" cy="23" r="1.6" fill="#1e1b2e" />
      <circle cx="24.5" cy="23" r="1.6" fill="#1e1b2e" />
      <circle cx="12.5" cy="26.5" r="2" fill="#f472b6" opacity="0.45" />
      <circle cx="27.5" cy="26.5" r="2" fill="#f472b6" opacity="0.45" />
      <path d="M16.5 27.5q3.5 3 7 0" stroke="#1e1b2e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function PyMachineCard({ run, title, persona, programLines, leftInset = 0, onContinue, onClose }: {
  run: PyRun;
  title: string;
  persona?: string;
  programLines: number;
  /** px the host's toolbox covers on the left; the card starts after it. */
  leftInset?: number;
  onContinue?: { label: string; go: () => void };
  onClose: () => void;
}) {
  const rows = useMemo(() => toRows(run.stdout, run.inputs), [run.stdout, run.inputs]);
  const [shown, setShown] = useState(0);
  const paperRef = useRef<HTMLDivElement | null>(null);

  // Print one line at a time (the "machine" feel), quick enough that ten
  // lines land in well under a second.
  useEffect(() => {
    setShown(0);
    if (!rows.length) return;
    const step = rows.length > 16 ? 35 : 70;
    const id = window.setInterval(() => {
      setShown((s) => {
        if (s + 1 >= rows.length) window.clearInterval(id);
        return Math.min(rows.length, s + 1);
      });
    }, step);
    return () => window.clearInterval(id);
  }, [run.id, rows.length]);

  useEffect(() => {
    const el = paperRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [shown]);

  const done = shown >= rows.length;
  const tableCount = rows.filter((r) => r.kind === "table").length;
  const printed = rows.filter((r) => r.kind !== "ask").length;
  const errLast = run.traceback ? run.traceback.trim().split("\n").pop() : undefined;
  const who = persona ?? "You";

  const status = !run.ok
    ? { text: "Jammed", bg: "#fee2e2", fg: "#b91c1c" }
    : run.passed === true
      ? { text: "✓ Step done", bg: "#dcfce7", fg: "#15803d" }
      : run.passed === false
        ? { text: "Not done yet", bg: "#fef3c7", fg: "#b45309" }
        : { text: "Ran", bg: "#e0e7ff", fg: "#4338ca" };

  return (
    <div className="pym-card absolute right-3 bottom-3 z-30 flex flex-col rounded-[18px] overflow-hidden" style={{ left: leftInset + 12, maxHeight: "66%", background: "#1e2233", boxShadow: "0 18px 40px rgba(15,23,42,0.35), 0 0 0 2px #2d3350" }} role="status" aria-live="polite">
      {/* Machine head: lamps, name, status */}
      <div className="flex items-center gap-2.5 px-3.5 py-2 shrink-0">
        <span className="flex gap-1.5" aria-hidden>
          <span className="pym-lamp" style={{ background: !run.ok ? "#ef4444" : "#7f1d1d" }} />
          <span className="pym-lamp" style={{ background: !done ? "#f59e0b" : "#78350f" }} />
          <span className="pym-lamp" style={{ background: run.ok && done ? "#22c55e" : "#14532d" }} />
        </span>
        <span className="font-mono text-[12px] font-extrabold tracking-[0.14em] uppercase truncate" style={{ color: "#e2e8f0" }}>🧮 {title}</span>
        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: status.bg, color: status.fg }}>{status.text}</span>
        <button onClick={onClose} aria-label="Hide the machine" className="ml-auto text-[12px] font-bold px-2 py-0.5 rounded-md" style={{ color: "#94a3b8", background: "#2d3350" }}>Hide ✕</button>
      </div>

      {/* The paper roll */}
      <div ref={paperRef} className={"pym-paper flex-1 mx-3 overflow-y-auto px-4 py-3 min-h-[112px] " + (run.ok || !done ? "rounded-t-[10px]" : "rounded-[10px] mb-3")} style={{ background: "#fffdf5" }}>
        {rows.length === 0 && run.ok && (
          <div className="text-[13px] italic" style={{ color: "#94a3b8" }}>The machine ran, but it did not print anything. Add a print block.</div>
        )}
        <div className="flex flex-col gap-1.5">
          {rows.slice(0, shown).map((r, i) => (
            <div key={`${run.id}-${i}`} className="pym-row">
              {r.kind === "ask" ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[14px] font-bold" style={{ color: "#334155" }}>{r.ask}</span>
                  <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full" style={{ background: "#ede9fe", border: "1.5px solid #c4b5fd" }}>
                    <PersonaFace size={22} />
                    <span className="text-[12px] font-bold" style={{ color: "#6d28d9" }}>{who} typed</span>
                    <span className="font-mono text-[15px] font-extrabold" style={{ color: "#4c1d95" }}>{r.answer || "(nothing)"}</span>
                  </span>
                </div>
              ) : r.kind === "table" ? (
                <div className="font-mono text-[18px] font-extrabold leading-tight" style={{ color: "#1e293b" }}>
                  <span>{r.a}</span>
                  <span className="mx-2" style={{ color: "#8b5cf6" }}>{r.word.toLowerCase() === "times" ? "times" : "×"}</span>
                  <span>{r.b}</span>
                  <span className="mx-2" style={{ color: "#94a3b8" }}>=</span>
                  <span className="px-1.5 rounded-md" style={{ background: "#fce7f3", color: "#be185d" }}>{r.c}</span>
                </div>
              ) : r.kind === "list" ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[12px] font-bold mr-1" style={{ color: "#0369a1" }}>📋 list</span>
                  {r.items.map((it, j) => (
                    <span key={j} className="font-mono text-[14px] font-extrabold px-2 py-0.5 rounded-md" style={{ background: "#e0f2fe", color: "#075985", border: "1.5px solid #7dd3fc" }}>{it}</span>
                  ))}
                </div>
              ) : (
                <div className="font-mono text-[15px] font-semibold break-words" style={{ color: "#334155" }}>{r.text}</div>
              )}
            </div>
          ))}
          {done && !run.ok && errLast && (
            <div className="pym-row mt-1 rounded-lg px-3 py-2" style={{ background: "#fef2f2", border: "1.5px solid #fca5a5" }}>
              <div className="text-[13px] font-extrabold" style={{ color: "#b91c1c" }}>✗ The machine jammed{run.errorLine ? ` on line ${run.errorLine}` : ""}</div>
              <div className="font-mono text-[12px] mt-0.5 break-words" style={{ color: "#7f1d1d" }}>{errLast}</div>
              {errorHint(errLast) && <div className="text-[13px] font-bold mt-1.5" style={{ color: "#7f1d1d" }}>💡 {errorHint(errLast)}</div>}
              <div className="text-[12px] mt-1" style={{ color: "#991b1b" }}>{run.errorLine ? "That line is red in the code panel. Fix its block, then Run again." : "Read the red message in Output, fix the block, then Run again."}</div>
            </div>
          )}
        </div>
      </div>

      {/* Footer, stacked so nothing shares a row with the reaction bubble:
          what just happened · the persona's reaction · the way on. */}
      {(run.ok || !done) && (
      <div className="shrink-0 mx-3 mb-3 rounded-b-[10px] px-3 py-2 flex flex-col gap-2" style={{ background: "#f1f5f9", borderTop: "2px dashed #cbd5e1" }}>
        {!done && <span className="text-[12px] font-bold" style={{ color: "#64748b" }}>Printing…</span>}
        {done && run.ok && (tableCount >= 3 || printed > 0) && (
          <div className="flex items-center gap-2 flex-wrap">
            {tableCount >= 3 ? (
              <span className="text-[12px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "#ede9fe", color: "#5b21b6" }}>
                {tableCount} lines of the table · from {programLines} lines of code
              </span>
            ) : (
              <span className="text-[12px] font-bold" style={{ color: "#475569" }}>{printed} line{printed === 1 ? "" : "s"} printed</span>
            )}
            {run.passed === false && run.note && <span className="text-[12px] font-bold" style={{ color: "#b45309" }}>{run.note}</span>}
          </div>
        )}
        {done && run.passed === true && run.reaction && (
          <div className="pym-row flex items-start gap-2">
            <PersonaFace size={30} />
            <div className="flex-1 min-w-0 rounded-xl px-3 py-1.5 text-[13px] font-bold leading-snug" style={{ background: "#ffffff", color: "#1e293b", border: "1.5px solid #c4b5fd" }}>
              {persona ? <span style={{ color: "#7c3aed" }}>{persona}: </span> : null}{run.reaction}
            </div>
          </div>
        )}
        {done && onContinue && (
          <button onClick={onContinue.go} className="self-end text-[13px] font-extrabold px-3.5 py-1.5 rounded-full press-bounce max-w-full truncate" style={{ background: "linear-gradient(135deg, #8b5cf6, #ec4899)", color: "#fff", boxShadow: "0 4px 12px rgba(139,92,246,0.35)" }}>
            {onContinue.label}
          </button>
        )}
      </div>
      )}
    </div>
  );
}
