import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";
import { useStore } from "@/store";
import { apiAiCode } from "@/lib/api";
import { CREDIT_COST } from "@/lib/credits";

export type EditorTab = {
  id: string;
  filename: string;
  language: "python" | "javascript" | "html" | "p5js";
};

function langExt(lang: EditorTab["language"]) {
  if (lang === "python") return [python()];
  if (lang === "javascript" || lang === "p5js") return [javascript()];
  if (lang === "html") return [html()];
  return [];
}

export function EditorTabs({
  projectId,
  tabs,
  activeTabId,
  onActivate,
  onRun,
  running,
}: {
  projectId: string;
  tabs: EditorTab[];
  activeTabId: string;
  onActivate: (id: string) => void;
  onRun: () => void;
  running: boolean;
}) {
  const setCode = useStore((s) => s.setCode);
  const project = useStore((s) => s.projects[projectId]);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);
  const active = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const value = project?.codeBuffers[active?.id ?? ""] ?? "";

  // AI code assist panel
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  async function aiGenerate() {
    if (!aiPrompt.trim() || !active) return;
    if (!spendCredits("ai-code")) {
      setAiErr(`Not enough credits — AI code costs ${CREDIT_COST["ai-code"]}.`);
      return;
    }
    setAiBusy(true); setAiErr(null);
    try {
      const r = await apiAiCode({
        language: active.language,
        description: aiPrompt.trim(),
        existingCode: value || undefined,
      });
      setCode(projectId, active.id, r.code);
      setAiOpen(false);
      setAiPrompt("");
    } catch (e: any) {
      refundCredits("ai-code", "AI code failed");
      setAiErr(e?.message ?? "AI code assist failed");
    } finally {
      setAiBusy(false);
    }
  }

  if (!active) {
    return (
      <div className="flex-1 grid place-items-center text-muted text-sm">
        No file open. Click ▶ a task or 💻 Code → New File.
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Tab strip */}
      <div
        className="flex items-center"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          borderBottom: "1px solid var(--ctp-surface0)",
        }}
      >
        <div className="flex overflow-x-auto">
          {tabs.map((t) => {
            const isActive = t.id === active.id;
            return (
              <button
                key={t.id}
                onClick={() => onActivate(t.id)}
                className="px-3 py-2 text-xs font-mono whitespace-nowrap transition-colors -mb-px border-b-2"
                style={{
                  color: isActive ? "var(--ctp-text)" : "var(--ctp-subtext0)",
                  backgroundColor: isActive ? "var(--ctp-base)" : "transparent",
                  borderBottomColor: isActive ? "var(--ctp-mauve)" : "transparent",
                }}
              >
                {t.filename}
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <button
          onClick={() => setAiOpen((v) => !v)}
          className="mr-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[12px] font-semibold transition-colors"
          style={{
            color: aiOpen ? "var(--ctp-crust)" : "var(--ctp-mauve)",
            backgroundColor: aiOpen ? "var(--ctp-mauve)" : "transparent",
          }}
          onMouseEnter={(e) => { if (!aiOpen) e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
          onMouseLeave={(e) => { if (!aiOpen) e.currentTarget.style.backgroundColor = "transparent"; }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" />
          </svg>
          Generate with AI
        </button>
        <button
          onClick={onRun}
          disabled={running}
          className="mr-2 inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold transition-colors"
          style={{
            color: "var(--ctp-crust)",
            backgroundColor: running ? "var(--ctp-overlay0)" : "var(--ctp-green)",
            opacity: running ? 0.6 : 1,
          }}
          onMouseEnter={(e) => { if (!running) e.currentTarget.style.backgroundColor = "#94d68f"; }}
          onMouseLeave={(e) => { if (!running) e.currentTarget.style.backgroundColor = "var(--ctp-green)"; }}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          {running ? "Running…" : "Run"}
        </button>
      </div>

      {/* AI assist panel — Discord composer style */}
      {aiOpen && (
        <div
          className="px-3 py-3 space-y-2 shrink-0"
          style={{
            backgroundColor: "var(--ctp-mantle)",
            borderBottom: "1px solid var(--ctp-crust)",
          }}
        >
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-mauve)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" />
            </svg>
            <span className="text-[11px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
              Describe what this code should do
            </span>
          </div>
          <div
            className="flex items-center gap-2 px-3 py-2 rounded"
            style={{ backgroundColor: "var(--ctp-base)" }}
          >
            <input
              autoFocus
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. crop strip.png into 4 equal panels and save as panel1..panel4.png"
              onKeyDown={(e) => { if (e.key === "Enter") aiGenerate(); }}
              className="flex-1 bg-transparent outline-none text-[13px]"
              style={{ color: "var(--ctp-text)" }}
            />
            <button
              onClick={() => setAiOpen(false)}
              className="px-2 py-1 rounded text-[11px] font-medium transition-colors"
              style={{ color: "var(--ctp-subtext0)" }}
            >
              Cancel
            </button>
            <button
              onClick={aiGenerate}
              disabled={aiBusy || !aiPrompt.trim()}
              className="px-3 py-1 rounded text-[12px] font-semibold transition-colors disabled:opacity-50"
              style={{ backgroundColor: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
            >
              {aiBusy ? "…" : "Generate"}
            </button>
          </div>
          {aiErr && <div className="text-[11px]" style={{ color: "var(--ctp-red)" }}>{aiErr}</div>}
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-auto">
        <CodeMirror
          value={value}
          onChange={(v) => setCode(projectId, active.id, v)}
          extensions={langExt(active.language)}
          theme={oneDark}
          basicSetup={{ lineNumbers: true, foldGutter: true, autocompletion: true }}
          height="100%"
          style={{ height: "100%", fontSize: 13 }}
        />
      </div>
    </div>
  );
}
