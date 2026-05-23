import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";
import { useStore } from "@/store";
import { apiAiCode } from "@/lib/api";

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
  const active = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const value = project?.codeBuffers[active?.id ?? ""] ?? "";

  // AI code assist panel
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  async function aiGenerate() {
    if (!aiPrompt.trim() || !active) return;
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
      <div className="flex items-center border-b border-edge bg-panel">
        <div className="flex overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => onActivate(t.id)}
              className={`px-3 py-2 text-xs font-mono border-r border-edge whitespace-nowrap ${
                t.id === active.id ? "bg-panel2 text-text" : "text-muted hover:text-text"
              }`}
            >
              {t.filename}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <button
          className="btn-ghost text-xs border border-accent2/40 text-accent2 mr-1.5"
          onClick={() => setAiOpen((v) => !v)}
        >
          ✨ Generate with AI
        </button>
        <button
          className="btn-primary text-xs mr-2"
          onClick={onRun}
          disabled={running}
        >
          {running ? "Running…" : "▶ Run"}
        </button>
      </div>

      {/* AI assist panel */}
      {aiOpen && (
        <div className="border-b border-edge bg-panel2 p-3 space-y-2">
          <div className="label">Describe what you want this code to do</div>
          <div className="flex gap-2">
            <input
              autoFocus
              className="input"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={`e.g. crop strip.png into 4 equal panels and save as panel1..panel4.png`}
              onKeyDown={(e) => { if (e.key === "Enter") aiGenerate(); }}
            />
            <button className="btn-primary" onClick={aiGenerate} disabled={aiBusy || !aiPrompt.trim()}>
              {aiBusy ? "…" : "Generate"}
            </button>
            <button className="btn-ghost" onClick={() => setAiOpen(false)}>Cancel</button>
          </div>
          {aiErr && <div className="text-danger text-xs">{aiErr}</div>}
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
