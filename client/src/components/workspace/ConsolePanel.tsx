import { useState } from "react";
import { apiAiExplain } from "@/lib/api";

export type ConsoleEntry =
  | { kind: "stdout"; text: string; ts: number }
  | { kind: "stderr"; text: string; ts: number }
  | { kind: "info"; text: string; ts: number }
  | { kind: "image"; name: string; dataUrl: string; ts: number }
  | { kind: "pdf"; name: string; ts: number }
  | { kind: "traceback"; text: string; code: string; language: string; ts: number };

export function ConsolePanel({ entries, onClear }: { entries: ConsoleEntry[]; onClear: () => void }) {
  return (
    <div className="border-t border-edge bg-panel max-h-64 min-h-32 flex flex-col">
      <div className="px-3 py-1.5 text-xs uppercase tracking-wider text-muted font-semibold flex items-center justify-between border-b border-edge">
        <span>Console</span>
        <button className="text-[10px] text-muted hover:text-text" onClick={onClear}>Clear</button>
      </div>
      <div className="flex-1 overflow-auto p-2 space-y-1 font-mono text-xs">
        {entries.length === 0 && <div className="text-muted italic">Output appears here when you Run.</div>}
        {entries.map((e, i) => (
          <Entry key={i} entry={e} />
        ))}
      </div>
    </div>
  );
}

function Entry({ entry }: { entry: ConsoleEntry }) {
  if (entry.kind === "stdout") return <pre className="whitespace-pre-wrap">{entry.text}</pre>;
  if (entry.kind === "stderr") return <pre className="whitespace-pre-wrap text-warn">{entry.text}</pre>;
  if (entry.kind === "info") return <pre className="whitespace-pre-wrap text-muted">{entry.text}</pre>;
  if (entry.kind === "image") {
    return (
      <div className="space-y-1">
        <div className="text-muted">📦 {entry.name}</div>
        <img src={entry.dataUrl} alt={entry.name} className="max-h-40 rounded border border-edge" />
      </div>
    );
  }
  if (entry.kind === "pdf") return <div className="text-success">📕 {entry.name} ready in Output</div>;
  if (entry.kind === "traceback") return <TracebackEntry e={entry} />;
  return null;
}

function TracebackEntry({ e }: { e: Extract<ConsoleEntry, { kind: "traceback" }> }) {
  const [explanation, setExplanation] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function ask() {
    setBusy(true);
    try {
      const r = await apiAiExplain({ language: e.language, code: e.code, traceback: e.text });
      setExplanation([r.explanation, r.suggestedFix && `\n\n💡 Try: ${r.suggestedFix}`].filter(Boolean).join(""));
    } catch (err: any) {
      setExplanation(`AI explain failed: ${err?.message ?? "unknown"}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <pre className="whitespace-pre-wrap text-danger">{e.text}</pre>
      {!explanation && (
        <button className="text-[10px] underline text-accent2" onClick={ask} disabled={busy}>
          {busy ? "…" : "✨ Explain this error"}
        </button>
      )}
      {explanation && (
        <pre className="whitespace-pre-wrap text-accent2 bg-panel2 p-2 rounded">{explanation}</pre>
      )}
    </div>
  );
}
