import { useLayoutEffect, useRef, useState } from "react";
import { apiAiExplain } from "@/lib/api";

export type ConsoleEntry =
  | { kind: "stdout"; text: string; ts: number }
  | { kind: "stderr"; text: string; ts: number }
  | { kind: "info"; text: string; ts: number }
  | { kind: "image"; name: string; dataUrl: string; ts: number }
  | { kind: "pdf"; name: string; ts: number; dataUrl?: string }
  | { kind: "traceback"; text: string; code: string; language: string; ts: number };

const KIND_META: Record<ConsoleEntry["kind"], { color: string; label: string; bar: string }> = {
  stdout:    { color: "var(--ctp-text)",     label: "stdout",    bar: "var(--ctp-mauve)" },
  stderr:    { color: "var(--ctp-yellow)",   label: "stderr",    bar: "var(--ctp-yellow)" },
  info:      { color: "var(--ctp-subtext0)", label: "system",    bar: "var(--ctp-overlay0)" },
  image:     { color: "var(--ctp-text)",     label: "output",    bar: "var(--ctp-green)" },
  pdf:       { color: "var(--ctp-text)",     label: "output",    bar: "var(--ctp-green)" },
  traceback: { color: "var(--ctp-red)",      label: "traceback", bar: "var(--ctp-red)" },
};

export function ConsolePanel({ entries, onClear, light = false, emptyHint, fillWidth = false, aiHelpOff }: { entries: ConsoleEntry[]; onClear: () => void; light?: boolean; emptyHint?: string; fillWidth?: boolean; /** When set, tracebacks show this note instead of the networked "Explain this error" button (recorded/offline practice). */ aiHelpOff?: string }) {
  // `light` = L1 design preview: transparent so the parent's light rounded box
  // shows through (instead of the gray --panel-bg).
  //
  // Follow the newest entry. The log is oldest-first, so without this every Run
  // after the panel filled landed BELOW the fold and the child kept looking at
  // their first run's output. Entries only arrive because the child just ran
  // something, so a new entry always brings the bottom into view.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);
  return (
    <div
      className="relative h-full flex flex-col"
      style={{ backgroundColor: light ? "transparent" : "var(--panel-bg)" }}
    >
      {/* Clear gets its OWN row. It used to float over the top of the log,
          which was harmless while the log sat at the top; now the log follows
          the newest entry, text scrolled underneath the button. */}
      {entries.length > 0 && (
        <div className="shrink-0 flex justify-end px-2 pt-1.5">
          <button
            onClick={onClear}
            className="text-[11px] font-medium px-2 py-0.5 rounded transition-colors"
            style={{ color: "var(--ctp-subtext0)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.background = "var(--ctp-surface0)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.background = "var(--ctp-mantle)"; }}
          >
            Clear · {entries.length}
          </button>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto py-2 px-3 space-y-1">
        {entries.length === 0 ? (
          <div className="text-[12px] italic py-2" style={{ color: "var(--ctp-overlay0)" }}>
            {emptyHint ?? "No output yet, click ▶️ Run on the editor to execute Python."}
          </div>
        ) : (
          entries.map((e, i) => <MessageBubble key={i} entry={e} fillWidth={fillWidth} aiHelpOff={aiHelpOff} />)
        )}
      </div>
    </div>
  );
}

function MessageBubble({ entry, fillWidth, aiHelpOff }: { entry: ConsoleEntry; fillWidth?: boolean; aiHelpOff?: string }) {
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
        <Body entry={entry} color={meta.color} fillWidth={fillWidth} aiHelpOff={aiHelpOff} />
      </div>
    </div>
  );
}

function Body({ entry, color, fillWidth, aiHelpOff }: { entry: ConsoleEntry; color: string; fillWidth?: boolean; aiHelpOff?: string }) {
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
          className="rounded"
          style={
            fillWidth
              ? { width: "100%", maxWidth: "100%", height: "auto", maxHeight: 340, objectFit: "contain", border: "1px solid var(--ctp-surface0)" }
              : { maxHeight: "10rem", border: "1px solid var(--ctp-surface0)" }
          }
        />
      </div>
    );
  }
  if (entry.kind === "pdf") {
    // The climactic moment: the book exists. Give the student a DOWNLOAD right
    // here in the console (where they're already looking after Run) instead of
    // a dead-end pointer at the collapsed Output folder.
    return (
      <div className="text-[12px] mt-0.5 flex items-center gap-2 flex-wrap" style={{ color: "var(--ctp-green)" }}>
        <span>📕 {entry.name} is ready!</span>
        {entry.dataUrl && (
          <a
            href={entry.dataUrl}
            download={entry.name}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold no-underline"
            style={{ background: "var(--ctp-green)", color: "var(--ctp-crust)" }}
          >
            ⬇ Download {entry.name}
          </a>
        )}
      </div>
    );
  }
  if (entry.kind === "traceback") {
    return <TracebackBody e={entry} aiHelpOff={aiHelpOff} />;
  }
  return null;
}

function TracebackBody({ e, aiHelpOff }: { e: Extract<ConsoleEntry, { kind: "traceback" }>; aiHelpOff?: string }) {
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
      {aiHelpOff && (
        <div data-testid="ai-help-off" className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>{aiHelpOff}</div>
      )}
      {!aiHelpOff && !explanation && (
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
