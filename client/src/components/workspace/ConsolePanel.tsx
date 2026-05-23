import { useState } from "react";
import { apiAiExplain } from "@/lib/api";

export type ConsoleEntry =
  | { kind: "stdout"; text: string; ts: number }
  | { kind: "stderr"; text: string; ts: number }
  | { kind: "info"; text: string; ts: number }
  | { kind: "image"; name: string; dataUrl: string; ts: number }
  | { kind: "pdf"; name: string; ts: number }
  | { kind: "traceback"; text: string; code: string; language: string; ts: number };

const KIND_META: Record<ConsoleEntry["kind"], { color: string; label: string; bar: string }> = {
  stdout:    { color: "var(--ctp-text)",     label: "stdout",    bar: "var(--ctp-mauve)" },
  stderr:    { color: "var(--ctp-yellow)",   label: "stderr",    bar: "var(--ctp-yellow)" },
  info:      { color: "var(--ctp-subtext0)", label: "system",    bar: "var(--ctp-overlay0)" },
  image:     { color: "var(--ctp-text)",     label: "output",    bar: "var(--ctp-green)" },
  pdf:       { color: "var(--ctp-text)",     label: "output",    bar: "var(--ctp-green)" },
  traceback: { color: "var(--ctp-red)",      label: "traceback", bar: "var(--ctp-red)" },
};

export function ConsolePanel({ entries, onClear }: { entries: ConsoleEntry[]; onClear: () => void }) {
  return (
    <div
      className="flex flex-col"
      style={{
        backgroundColor: "var(--ctp-base)",
        borderTop: "1px solid var(--ctp-crust)",
        maxHeight: "16rem",
        minHeight: "8rem",
      }}
    >
      {/* Header */}
      <div
        className="h-9 px-3 flex items-center justify-between shrink-0"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          borderBottom: "1px solid var(--ctp-crust)",
        }}
      >
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-subtext0)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
          <span className="text-[12px] font-semibold" style={{ color: "var(--ctp-text)" }}>Console</span>
          {entries.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
              {entries.length}
            </span>
          )}
        </div>
        <button
          onClick={onClear}
          className="text-[11px] font-medium px-2 py-1 rounded transition-colors"
          style={{ color: "var(--ctp-subtext0)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.backgroundColor = "transparent"; }}
        >
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-2 px-3 space-y-1">
        {entries.length === 0 ? (
          <div className="text-[12px] italic py-2" style={{ color: "var(--ctp-overlay0)" }}>
            No output yet — click ▶ Run on the editor to execute Python.
          </div>
        ) : (
          entries.map((e, i) => <MessageBubble key={i} entry={e} />)
        )}
      </div>
    </div>
  );
}

function MessageBubble({ entry }: { entry: ConsoleEntry }) {
  const meta = KIND_META[entry.kind];
  const time = new Date(entry.ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return (
    <div className="flex items-start gap-2.5 group hover:bg-[var(--ctp-mantle)] rounded px-1.5 py-1 -mx-1.5">
      {/* Left bar (color-coded by kind) */}
      <div
        className="w-1 self-stretch rounded shrink-0 mt-0.5"
        style={{ backgroundColor: meta.bar }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: meta.bar }}>
            {meta.label}
          </span>
          <span className="text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
            {time}
          </span>
        </div>
        <Body entry={entry} color={meta.color} />
      </div>
    </div>
  );
}

function Body({ entry, color }: { entry: ConsoleEntry; color: string }) {
  if (entry.kind === "stdout" || entry.kind === "stderr" || entry.kind === "info") {
    return (
      <pre className="whitespace-pre-wrap font-mono text-[12px] mt-0.5 leading-relaxed" style={{ color }}>
        {entry.text}
      </pre>
    );
  }
  if (entry.kind === "image") {
    return (
      <div className="mt-1">
        <div className="text-[12px] mb-1" style={{ color: "var(--ctp-subtext0)" }}>📦 {entry.name}</div>
        <img
          src={entry.dataUrl}
          alt={entry.name}
          className="max-h-40 rounded"
          style={{ border: "1px solid var(--ctp-surface0)" }}
        />
      </div>
    );
  }
  if (entry.kind === "pdf") {
    return (
      <div className="text-[12px] mt-0.5" style={{ color: "var(--ctp-green)" }}>
        📕 {entry.name} ready in Output
      </div>
    );
  }
  if (entry.kind === "traceback") {
    return <TracebackBody e={entry} />;
  }
  return null;
}

function TracebackBody({ e }: { e: Extract<ConsoleEntry, { kind: "traceback" }> }) {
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
    <div className="space-y-2 mt-0.5">
      <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed" style={{ color: "var(--ctp-red)" }}>
        {e.text}
      </pre>
      {!explanation && (
        <button
          onClick={ask}
          disabled={busy}
          className="text-[11px] font-semibold px-2.5 py-1 rounded transition-colors inline-flex items-center gap-1.5"
          style={{
            backgroundColor: "var(--ctp-surface0)",
            color: "var(--ctp-mauve)",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" />
          </svg>
          {busy ? "Thinking…" : "Explain this error"}
        </button>
      )}
      {explanation && (
        <div
          className="rounded px-3 py-2 text-[12px] leading-relaxed"
          style={{
            backgroundColor: "var(--ctp-surface0)",
            borderLeft: "3px solid var(--ctp-mauve)",
            color: "var(--ctp-subtext1)",
          }}
        >
          <div className="text-[10px] uppercase tracking-wide font-bold mb-1" style={{ color: "var(--ctp-mauve)" }}>
            AI explanation
          </div>
          <pre className="whitespace-pre-wrap font-sans">{explanation}</pre>
        </div>
      )}
    </div>
  );
}
