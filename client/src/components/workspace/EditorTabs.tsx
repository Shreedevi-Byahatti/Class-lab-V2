import { lazy, Suspense, useRef, useState } from "react";
import { useStore } from "@/store";
import { lazyRetry } from "@/lib/lazyRetry";
import { apiAiCode } from "@/lib/api";
import { CREDIT_COST } from "@/lib/credits";
import { EditorContextMenu, EditorMenuAction } from "./EditorContextMenu";
import { BugReportButton } from "./BugReportButton";

// The CodeMirror pane is its own chunk (see CodeEditorPane.tsx): lessons with no
// code files (every math + Blockly lesson) never download the editor bundle.
// Module scope, NOT inside the component, or the editor would remount per render.
const CodeEditorPane = lazy(() => lazyRetry(() => import("./CodeEditorPane")));

export type EditorTab = {
  id: string;
  filename: string;
  language: "python" | "javascript" | "html" | "css" | "p5js";
};

/** Reserved pseudo-tab ids, peer-level with file tabs in the top strip but
 *  rendered by external panels instead of CodeMirror. */
export const PSEUDO_TAB = {
  chatbot: "__chatbot__",
  whiteboard: "__whiteboard__",
  concepts: "__concepts__",
  applab: "__applab__",
} as const;
export type PseudoTabId = typeof PSEUDO_TAB[keyof typeof PSEUDO_TAB];

function isPseudo(id: string): id is PseudoTabId {
  return id === PSEUDO_TAB.chatbot
    || id === PSEUDO_TAB.whiteboard
    || id === PSEUDO_TAB.concepts
    || id === PSEUDO_TAB.applab;
}

export function EditorTabs({
  projectId,
  tabs,
  activeTabId,
  onActivate,
  onCloseTab,
  onRun,
  running,
  restoring = false,
  chatbotPanel,
  whiteboardPanel,
  conceptsPanel,
  appLabPanel,
  appLabTab,
  hideAi = false,
  editorFontSize,
  editorWrap,
  teacherSolution,
  teacherNote,
  teacherBoardAnswers,
  teacherKeyAllowed = false,
}: {
  projectId: string;
  tabs: EditorTab[];
  activeTabId: string;
  onActivate: (id: string) => void;
  /** Called when the X on a file tab is clicked. Pseudo tabs are non-closable. */
  onCloseTab?: (id: string) => void;
  onRun: () => void;
  running: boolean;
  /** Server state still loading. Running now would stage inputs that have not
   *  been restored yet, so the program dies on a missing file. */
  restoring?: boolean;
  /** Rendered when the chatbot pseudo-tab is active. */
  chatbotPanel?: React.ReactNode;
  /** Rendered when the whiteboard pseudo-tab is active. */
  whiteboardPanel?: React.ReactNode;
  /** Rendered when the LabConcepts pseudo-tab is active. */
  conceptsPanel?: React.ReactNode;
  /** Rendered when the App Lab pseudo-tab is active. Blockly-based projects
   *  (Grade 1-3+) opt in by passing this; non-applab projects leave it
   *  undefined and the tab isn't shown. */
  appLabPanel?: React.ReactNode;
  /** Relabel the App-Lab pseudo-tab (e.g. a math stage that hosts a game board
   *  in the centre, not Blockly). Defaults to "BlockLab". */
  appLabTab?: { label: string; text: string; tint: string };
  /** Hide the ✨ AI (generate-with-AI) helper — block/no-typing lessons don't
   *  generate code, so the AI button is noise there. */
  hideAi?: boolean;
  /** Code-editor font size in px. Omit = 13 (default, every existing lesson). A
   *  lesson can opt into a larger, kid-friendlier size (e.g. hero-comic-studio
   *  passes 15); doing so also switches on an always-visible editor scrollbar. */
  editorFontSize?: number;
  /** Soft-wrap long code lines (Quiz Master: long prompt strings). */
  editorWrap?: boolean;
  /** The active step's intended solution (teacher key). Rendered as a 🗝️ button
   *  in the IDE toolbar (before ✨ AI) ONLY when `teacherKeyAllowed` — students
   *  never see it, so a student has 2 toolbar buttons (AI + Run), a teacher 3. */
  teacherSolution?: string;
  /** The active step's task-level facilitation note ("why / watch for"),
   *  rendered under the solution inside the 🗝️ popover. A note-only step
   *  still shows the key. Facilitators only — same gate as teacherSolution. */
  teacherNote?: string;
  /** Answers to the step's board (Quiz Master), derived from the lab data:
   *  part of the solution, shown under the code. Same gate. */
  teacherBoardAnswers?: string[];
  teacherKeyAllowed?: boolean;
}) {
  const setCode = useStore((s) => s.setCode);
  const project = useStore((s) => s.projects[projectId]);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);
  const isOnPseudo = isPseudo(activeTabId);
  const activeFile = tabs.find((t) => t.id === activeTabId);
  const value = activeFile ? project?.codeBuffers[activeFile.id] ?? "" : "";
  // Build the unified tab list, Chatbot + Whiteboard always present, then files.
  const allTabs: { id: string; label: string; kind: "pseudo" | "file" }[] = [
    ...(chatbotPanel    ? [{ id: PSEUDO_TAB.chatbot,    label: "💬 LabChat",     kind: "pseudo" as const }] : []),
    ...(whiteboardPanel ? [{ id: PSEUDO_TAB.whiteboard, label: "🎨 LabBoard",    kind: "pseudo" as const }] : []),
    ...(conceptsPanel   ? [{ id: PSEUDO_TAB.concepts,   label: "📚 LabConcepts", kind: "pseudo" as const }] : []),
    ...(appLabPanel     ? [{ id: PSEUDO_TAB.applab,     label: appLabTab?.label ?? "🧩 BlockLab", kind: "pseudo" as const }] : []),
    ...tabs.map((t) => ({ id: t.id, label: t.filename, kind: "file" as const })),
  ];

  // Line-icons for the 4 pseudo-tabs, GLOBAL (the tab strip is already white
  // app-wide, so swapping emoji for line-icons is theme-safe everywhere). File
  // tabs keep their filename label.
  const PSEUDO_META: Record<string, { text: string; icon: React.ReactNode; tint: string }> = {
    [PSEUDO_TAB.chatbot]:    { text: "LabChat",     tint: "#8b93a7", icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
    [PSEUDO_TAB.whiteboard]: { text: "LabBoard",    tint: "#f59e0b", icon: <><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" /></> },
    [PSEUDO_TAB.concepts]:   { text: "LabConcepts", tint: "#8839ef", icon: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></> },
    [PSEUDO_TAB.applab]:     { text: appLabTab?.text ?? "BlockLab", tint: appLabTab?.tint ?? "#10b981", icon: <path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z" /> },
  };

  // AI code assist panel
  const [aiOpen, setAiOpen] = useState(false);
  const [showKey, setShowKey] = useState(false); // teacher-key popover (facilitators only)
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  // Right-click context menu over the editor, appears when the student
  // selects text and right-clicks. Powered by the global window selection so
  // it works against CodeMirror's native rendered DOM without reaching into
  // the EditorView API.
  const editorWrapperRef = useRef<HTMLDivElement | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; text: string } | null>(null);
  const requestChatPrefill = useStore((s) => s.requestChatPrefill);

  function handleEditorContextMenu(e: React.MouseEvent) {
    const sel = window.getSelection()?.toString() ?? "";
    if (!sel.trim()) return; // let the native menu show
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY, text: sel });
  }

  function onPickContextAction(id: EditorMenuAction) {
    const text = ctxMenu?.text ?? "";
    if (!text) return;
    if (id === "copy") {
      void navigator.clipboard.writeText(text);
      return;
    }
    const fileLabel = activeFile ? ` (from \`${activeFile.filename}\`)` : "";
    const lang = activeFile?.language ?? "python";
    const prompts: Record<Exclude<EditorMenuAction, "copy">, string> = {
      explain:  `Help me understand this code${fileLabel}:\n\`\`\`${lang}\n${text}\n\`\`\``,
      debug:    `Help me debug this code${fileLabel}. What might be wrong or could break?\n\`\`\`${lang}\n${text}\n\`\`\``,
      simplify: `Show me a simpler version of this code${fileLabel}, same result, easier to read.\n\`\`\`${lang}\n${text}\n\`\`\``,
      comment:  `Walk me through this code${fileLabel} line by line in plain English.\n\`\`\`${lang}\n${text}\n\`\`\``,
    };
    requestChatPrefill(projectId, prompts[id], true);
    onActivate(PSEUDO_TAB.chatbot);
  }

  async function aiGenerate() {
    if (!aiPrompt.trim() || !activeFile) return;
    if (!spendCredits("ai-code")) {
      setAiErr(`Not enough credits, AI code costs ${CREDIT_COST["ai-code"]}.`);
      return;
    }
    setAiBusy(true); setAiErr(null);
    try {
      const r = await apiAiCode({
        language: activeFile.language,
        description: aiPrompt.trim(),
        existingCode: value || undefined,
      });
      setCode(projectId, activeFile.id, r.code);
      setAiOpen(false);
      setAiPrompt("");
    } catch (e: any) {
      refundCredits("ai-code", "AI code failed");
      setAiErr(e?.message ?? "AI code assist failed");
    } finally {
      setAiBusy(false);
    }
  }

  // If the unified tab list is empty AND no pseudo panel is provided, nothing
  // to render (an edge case, workspace page should always pass chatbotPanel).
  if (allTabs.length === 0) {
    return (
      <div className="flex-1 grid place-items-center text-muted text-sm">
        No file open. Click a task or 💻 Code → New File.
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Tab strip, flat, Gmail-style: icon + label, a colored underline marks
       *  the active tab; no boxes. One brand accent for the active state. */}
      <div
        className="flex items-stretch shrink-0 h-11 overflow-x-auto thin-scroll px-1"
        style={{ backgroundColor: "#ffffff", borderBottom: "1px solid #ece9f4" }}
      >
        {allTabs.map((t) => {
          const isActive = t.id === activeTabId;
          const ACCENT = "#8839ef";
          return (
            <div
              key={t.id}
              onClick={() => onActivate(t.id)}
              className={`group relative flex items-center shrink-0 cursor-pointer transition-colors ${isActive ? "" : "hover:bg-[#f7f5fc]"}`}
              style={{
                padding: t.kind === "file" ? "0 8px 0 16px" : "0 18px",
                background: isActive ? "#f4f1fb" : "transparent",
              }}
            >
              {t.kind === "pseudo" && PSEUDO_META[t.id] ? (
                <span className="flex items-center gap-1.5">
                  <svg
                    width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke={isActive ? ACCENT : PSEUDO_META[t.id].tint}
                    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                  >
                    {PSEUDO_META[t.id].icon}
                  </svg>
                  <span
                    className={`text-[13px] whitespace-nowrap ${isActive ? "font-extrabold" : "font-bold"}`}
                    style={{ color: isActive ? ACCENT : "#5f6470" }}
                  >
                    {PSEUDO_META[t.id].text}
                  </span>
                </span>
              ) : (
                <span
                  className={`text-[13px] whitespace-nowrap ${t.kind === "file" ? "font-mono font-semibold" : isActive ? "font-extrabold" : "font-bold"}`}
                  style={{ color: isActive ? ACCENT : "#5f6470" }}
                >
                  {t.label}
                </span>
              )}
              {t.kind === "file" && onCloseTab && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onCloseTab(t.id); }}
                  className={`ml-2 w-4 h-4 rounded flex items-center justify-center transition-opacity ${isActive ? "opacity-70 hover:opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                  style={{ color: "#8b93a7" }}
                  title="Close"
                  aria-label="Close tab"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
              {/* No active underline: it sat on the bottom edge of the tab
               *  strip, directly over the LabConcepts beat-strip tracking line
               *  below — a visual collision. The tinted background fill + the
               *  accent-colored, extra-bold label already mark the active tab. */}
            </div>
          );
        })}
        {/* Report-a-problem, pushed to the right end of the rail. */}
        <BugReportButton
          projectId={projectId}
          taskId={project?.currentTaskId}
          activeTab={activeTabId}
          codeTabs={tabs.map((t) => ({ id: t.id, filename: t.filename }))}
          stepLabel={
            allTabs.find((t) => t.id === activeTabId)?.label
              ? `${allTabs.find((t) => t.id === activeTabId)?.label}${project?.currentTaskId ? ` · ${project.currentTaskId}` : ""}`
              : project?.currentTaskId
          }
        />
      </div>

      {/* AI assist panel, matches LabChat pill pattern */}
      {!hideAi && !isOnPseudo && aiOpen && (
        <div
          className="px-3 py-3 space-y-2 shrink-0"
          style={{
            backgroundColor: "var(--ctp-base)",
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
            className="chat-pill relative"
            style={{
              background: "var(--ctp-mantle)",
              border: "1px solid var(--ctp-surface0)",
              borderRadius: 4,
              boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
              transition: "border-color 150ms ease, box-shadow 150ms ease",
            }}
          >
            <input
              autoFocus
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") aiGenerate(); }}
              placeholder="e.g. crop strip.png into 4 equal panels and save as panel1..panel4.png"
              className="chat-input block w-full text-[13px]"
              style={{
                color: "var(--ctp-text)",
                padding: "10px 168px 10px 16px",
                lineHeight: "20px",
              }}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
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
          </div>
          {aiErr && <div className="text-[11px]" style={{ color: "var(--ctp-red)" }}>{aiErr}</div>}
        </div>
      )}

      {/* Content area swaps based on active tab */}
      {activeTabId === PSEUDO_TAB.chatbot && chatbotPanel}
      {activeTabId === PSEUDO_TAB.whiteboard && whiteboardPanel}
      {/* LabConcepts stays MOUNTED (hidden when inactive) so the current beat
          survives a switch to a code file and back — it only resets when the
          STEP changes (ConceptBeatsPlayer's [beats] effect). */}
      {conceptsPanel && (
        <div className={activeTabId === PSEUDO_TAB.concepts ? "flex-1 min-h-0 flex flex-col" : "hidden"}>
          {conceptsPanel}
        </div>
      )}
      {activeTabId === PSEUDO_TAB.applab && appLabPanel}
      {!isOnPseudo && activeFile && (
        <div className="flex-1 min-h-0 relative overflow-hidden">
          <div
            ref={editorWrapperRef}
            className={`absolute inset-0 overflow-auto thin-scroll${editorFontSize ? " cm-rail-scroll" : ""}`}
            onContextMenu={handleEditorContextMenu}
          >
            <Suspense fallback={<div className="p-3 text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>Loading editor…</div>}>
              <CodeEditorPane
                value={value}
                language={activeFile.language}
                fontSize={editorFontSize}
                wrap={editorWrap}
                onChange={(v) => setCode(projectId, activeFile.id, v)}
              />
            </Suspense>
          </div>
          {ctxMenu && (
            <EditorContextMenu
              x={ctxMenu.x}
              y={ctxMenu.y}
              onPick={onPickContextAction}
              onClose={() => setCtxMenu(null)}
            />
          )}

          {/* Floating action bar, Run + Generate-with-AI live inside the
           *  code area (like a typical IDE), not jammed into the tab strip. */}
          <div
            className="absolute top-2 right-3 z-10 flex items-center gap-1.5"
            style={{ pointerEvents: "none" }}
          >
            {/* TEACHER KEY (🗝️) — FIRST in the bar, facilitators only. Gated by
             *  teacherKeyAllowed (verified teacher/admin, resolved in
             *  ProjectWorkspacePage) AND the step having an intendedSolution.
             *  A /play student never sees it → student has 2 buttons (AI + Run),
             *  a teacher has 3 (Key + AI + Run). */}
            {teacherKeyAllowed && (teacherSolution || teacherNote) && (
              <div style={{ position: "relative", pointerEvents: "auto" }}>
                <button
                  onClick={() => setShowKey((v) => !v)}
                  type="button"
                  aria-label="Teacher key — the intended solution"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-colors"
                  style={{
                    color: showKey ? "var(--ctp-crust)" : "var(--ctp-peach)",
                    backgroundColor: showKey ? "var(--ctp-peach)" : "var(--ctp-mantle)",
                    border: "1px solid var(--ctp-surface0)",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
                  }}
                  onMouseEnter={(e) => { if (!showKey) e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
                  onMouseLeave={(e) => { if (!showKey) e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 1 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
                    <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
                  </svg>
                  Key
                </button>
                {showKey && (
                  <div
                    className="absolute right-0 top-full mt-2 rounded-lg p-3 text-left"
                    style={{ width: 360, maxWidth: "70vw", background: "var(--ctp-base)", border: "1px solid var(--ctp-surface1)", boxShadow: "0 16px 36px rgba(0,0,0,0.5)", zIndex: 30 }}
                  >
                    <div className="text-[11px] font-extrabold mb-1.5" style={{ color: "var(--ctp-peach)" }}>{teacherSolution ? "Teacher key — the solution" : "Teacher key"}</div>
                    {teacherSolution && (
                      <pre className="whitespace-pre-wrap font-mono" style={{ fontSize: 11, lineHeight: 1.5, color: "var(--ctp-text)", margin: 0, maxHeight: 320, overflow: "auto" }}>{teacherSolution}</pre>
                    )}
                    {teacherBoardAnswers && teacherBoardAnswers.length > 0 && (
                      <div data-testid="teacher-key-board" className="mt-2 pt-2" style={{ borderTop: "1px solid var(--ctp-surface0)" }}>
                        <div className="text-[10px] font-extrabold uppercase tracking-wide mb-1" style={{ color: "var(--ctp-subtext0)" }}>Board answer</div>
                        {teacherBoardAnswers.map((a) => <p key={a} style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--ctp-text)", margin: 0 }}>{a}</p>)}
                      </div>
                    )}
                    {/* Task-level facilitation note, under the solution (the whole
                        key on a solution-less step). Muted, popover-consistent. */}
                    {teacherNote && (
                      <div className={teacherSolution ? "mt-2 pt-2" : ""} style={teacherSolution ? { borderTop: "1px solid var(--ctp-surface0)" } : undefined}>
                        <div className="text-[10px] font-extrabold uppercase tracking-wide mb-1" style={{ color: "var(--ctp-subtext0)" }}>Why / watch for</div>
                        <p className="whitespace-pre-wrap" style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--ctp-subtext1)", margin: 0, maxHeight: 200, overflow: "auto" }}>{teacherNote}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {!hideAi && (
            <button
              onClick={() => setAiOpen((v) => !v)}
              type="button"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-colors"
              style={{
                color: aiOpen ? "var(--ctp-crust)" : "var(--ctp-mauve)",
                backgroundColor: aiOpen ? "var(--ctp-mauve)" : "var(--ctp-mantle)",
                border: "1px solid var(--ctp-surface0)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
                pointerEvents: "auto",
              }}
              onMouseEnter={(e) => { if (!aiOpen) e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
              onMouseLeave={(e) => { if (!aiOpen) e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" />
              </svg>
              ✨ AI
            </button>
            )}
            <button
              onClick={onRun}
              disabled={running || restoring}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-[11px] font-extrabold transition-colors"
              style={{
                color: "var(--ctp-crust)",
                backgroundColor: running || restoring ? "var(--ctp-overlay0)" : "var(--ctp-green)",
                opacity: running || restoring ? 0.6 : 1,
                boxShadow: "0 4px 12px rgba(166,227,161,0.4)",
                pointerEvents: "auto",
              }}
              onMouseEnter={(e) => { if (!running && !restoring) e.currentTarget.style.backgroundColor = "#94d68f"; }}
              onMouseLeave={(e) => { if (!running && !restoring) e.currentTarget.style.backgroundColor = "var(--ctp-green)"; }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              {running ? "Running…" : restoring ? "Restoring…" : "Run"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
