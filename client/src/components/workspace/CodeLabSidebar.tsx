import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";
import { ConsolePanel, ConsoleEntry } from "./ConsolePanel";
import { FilesSections } from "./FilesPanel";
import type { EditorTab } from "./EditorTabs";
import type { LessonProject, LessonTask, LessonTaskCta } from "./LessonSidebar";

/**
 * CodeLabSidebar - the right rail for grade 7-8 TEXT-CODING lessons
 * (`sidebarMode: "codeLab"`). A vertical ACCORDION of expandable cells in the
 * dark Catppuccin theme (--ctp-* vars, NOT the tinyDesign light chrome).
 *
 * It is a pure RELOCATION of capabilities that used to live elsewhere in the
 * workspace - nothing here is faked or re-implemented:
 *   1. THIS STEP  - the active task's title + instructions + Run + status + Hints
 *   2. STEPS      - the lesson step list + jump-to-step + progress
 *   3. CONSOLE    - the real ConsolePanel (moved out of the bottom drawer)
 *   4. FILES      - the real FilesSections (moved out of the left column)
 *   5. CONCY      - the real ChatPanel (passed in as `concyPanel`), collapsed
 *                   by default (a teacher is present, so it stays secondary)
 *
 * The cell chrome mirrors FilesPanel's collapsible Section (rotating chevron +
 * title + count) and borrows the open-cell accent from AppLabSidebarToolbox
 * (gradient fill + an inset 3px accent left stripe).
 */
export function CodeLabSidebar({
  lesson,
  projectId,
  consoleEntries,
  onClearConsole,
  onRun,
  running,
  onSelectTask,
  onCtaAction,
  onOpenFile,
  codeFiles,
  openTabIds,
  activeTabId,
  concyPanel,
}: {
  lesson: LessonProject;
  projectId: string;
  /** Live console output from the shared run()/gradeSolution loop. */
  consoleEntries: ConsoleEntry[];
  onClearConsole: () => void;
  /** Runs the active editor tab (the SAME run() the floating bar calls). */
  onRun: () => void;
  running: boolean;
  onSelectTask: (taskId: string) => void;
  onCtaAction: (action: LessonTaskCta["action"], task: LessonTask) => void;
  /** Opens + focuses a code file tab in the center editor. */
  onOpenFile: (id: string) => void;
  /** Every code file in the project (open + closed) for the Files cell. */
  codeFiles: EditorTab[];
  openTabIds: string[];
  activeTabId: string;
  /** The real ChatPanel node (Concy), pre-wired with lesson context by the
   *  parent, so the CONCY cell reuses the exact same conversation surface. */
  concyPanel: React.ReactNode;
}) {
  const ps = useStore((s) => s.projects[projectId]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const unmarkTaskComplete = useStore((s) => s.unmarkTaskComplete);
  const stopTimer = useStore((s) => s.stopTimer);
  const unlockConcepts = useStore((s) => s.unlockConcepts);

  const currentTask =
    lesson.tasks.find((t) => t.id === currentTaskId) ?? lesson.tasks[0];

  // Per-cell expand state (the accordion's toggle now lives HERE, replacing
  // the old center pseudo-tabs / bottom-drawer / left-column mounts).
  const [openCells, setOpenCells] = useState<Record<string, boolean>>({
    step: true,
    steps: true,
    console: false,
    files: false,
    concy: false,
  });
  const toggle = (id: string) =>
    setOpenCells((c) => ({ ...c, [id]: !c[id] }));

  // Auto-open CONSOLE the first time output arrives (mirrors the old bottom
  // drawer auto-flipping to Console on Run). Only forces it open on the 0→N
  // transition, so it never fights a student who deliberately collapsed it.
  const hadOutput = useRef(false);
  useEffect(() => {
    if (consoleEntries.length > 0 && !hadOutput.current) {
      hadOutput.current = true;
      setOpenCells((c) => ({ ...c, console: true }));
    }
    if (consoleEntries.length === 0) hadOutput.current = false;
  }, [consoleEntries.length]);

  const doneCount = completed.size;
  const total = lesson.tasks.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return (
    <aside
      className="w-80 shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderLeft: "1px solid var(--ctp-crust)",
      }}
    >
      {/* Header: lesson title + a slim progress bar */}
      <div
        className="px-4 pt-3 pb-3 shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-crust)" }}
      >
        <div className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
          {lesson.title}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div
            className="flex-1 h-1.5 rounded-full overflow-hidden"
            style={{ background: "var(--ctp-surface0)" }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, background: "var(--ctp-green)" }}
            />
          </div>
          <span className="text-[10px] font-mono tabular-nums" style={{ color: "var(--ctp-subtext0)" }}>
            {doneCount}/{total}
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto thin-scroll py-2 px-1 space-y-1.5">
        {/* 1 - THIS STEP */}
        <Cell
          id="step"
          title="This Step"
          emoji="🎯"
          accent="var(--ctp-mauve)"
          open={openCells.step}
          onToggle={() => toggle("step")}
        >
          {currentTask ? (
            <StepBody
              task={currentTask}
              projectId={projectId}
              isDone={completed.has(currentTask.id)}
              activeTabId={activeTabId}
              openTabIds={openTabIds}
              running={running}
              onRun={onRun}
              onOpenFile={onOpenFile}
              onCtaAction={onCtaAction}
            />
          ) : (
            <p className="text-[12px] italic px-1" style={{ color: "var(--ctp-overlay0)" }}>
              No step selected.
            </p>
          )}
        </Cell>

        {/* 2 - STEPS */}
        <Cell
          id="steps"
          title="Steps"
          emoji="🗂️"
          accent="var(--ctp-blue)"
          badge={`${doneCount}/${total}`}
          open={openCells.steps}
          onToggle={() => toggle("steps")}
        >
          <div className="space-y-px">
            {lesson.tasks.map((t, i) => {
              const isDone = completed.has(t.id);
              const isCurrent = t.id === currentTaskId;
              return (
                <StepRow
                  key={t.id}
                  index={i + 1}
                  task={t}
                  isDone={isDone}
                  isCurrent={isCurrent}
                  onClick={() => onSelectTask(t.id)}
                  onMarkDone={
                    isDone
                      ? undefined
                      : () => {
                          stopTimer(projectId, t.id);
                          markTaskComplete(projectId, t.id);
                          unlockConcepts(t.conceptIds ?? [], projectId, t.id);
                        }
                  }
                  onUnmark={isDone ? () => unmarkTaskComplete(projectId, t.id) : undefined}
                />
              );
            })}
          </div>
        </Cell>

        {/* 3 - CONSOLE (moved out of the bottom drawer) */}
        <Cell
          id="console"
          title="Console"
          emoji="💻"
          accent="var(--ctp-green)"
          badge={consoleEntries.length > 0 ? String(consoleEntries.length) : undefined}
          open={openCells.console}
          onToggle={() => toggle("console")}
        >
          <div
            className="rounded-md overflow-hidden"
            style={{ height: 240, border: "1px solid var(--ctp-surface0)" }}
          >
            <ConsolePanel entries={consoleEntries} onClear={onClearConsole} />
          </div>
        </Cell>

        {/* 4 - FILES (moved out of the left column) */}
        <Cell
          id="files"
          title="Files"
          emoji="📁"
          accent="var(--ctp-peach)"
          open={openCells.files}
          onToggle={() => toggle("files")}
        >
          <FilesSections
            projectId={projectId}
            codeFiles={codeFiles}
            openTabIds={openTabIds}
            activeTabId={activeTabId}
            onOpenFile={onOpenFile}
          />
        </Cell>

        {/* 5 - CONCY (secondary; a teacher is present, so kept collapsed) */}
        <Cell
          id="concy"
          title="Ask Concy"
          emoji="💬"
          accent="var(--ctp-lavender)"
          open={openCells.concy}
          onToggle={() => toggle("concy")}
        >
          <div
            className="rounded-md overflow-hidden flex flex-col"
            style={{ height: 380, border: "1px solid var(--ctp-surface0)" }}
          >
            {concyPanel}
          </div>
        </Cell>
      </div>
    </aside>
  );
}

/**
 * One accordion cell. Header mirrors FilesPanel's Section (rotating chevron +
 * title + count) with the open-cell accent from AppLabSidebarToolbox: a gradient
 * fill + an inset 3px accent left stripe. Body renders below when open.
 */
function Cell({
  id,
  title,
  emoji,
  accent,
  badge,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  emoji: string;
  accent: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <button
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`codelab-cell-${id}`}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all"
        style={{
          background: open
            ? `linear-gradient(135deg, ${accent}22, ${accent}0a)`
            : "transparent",
          boxShadow: open
            ? `inset 3px 0 0 ${accent}, inset 0 0 0 1px ${accent}22`
            : `inset 3px 0 0 ${accent}55`,
          color: open ? "var(--ctp-text)" : "var(--ctp-subtext1)",
        }}
      >
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span style={{ fontSize: 15, lineHeight: 1 }} aria-hidden>{emoji}</span>
        <span className="text-[12px] uppercase tracking-wide font-bold flex-1">{title}</span>
        {badge !== undefined && (
          <span className="text-[10px] font-mono tabular-nums" style={{ color: "var(--ctp-overlay1)" }}>
            {badge}
          </span>
        )}
      </button>
      {open && (
        <div id={`codelab-cell-${id}`} className="px-2 pt-2 pb-1">
          {children}
        </div>
      )}
    </div>
  );
}

/** The THIS STEP body: title, instructions, the action row (Open + Run for a
 *  code step, else the task CTA), a status line, and progressive Hints. */
function StepBody({
  task,
  projectId,
  isDone,
  activeTabId,
  openTabIds,
  running,
  onRun,
  onOpenFile,
  onCtaAction,
}: {
  task: LessonTask;
  projectId: string;
  isDone: boolean;
  activeTabId: string;
  openTabIds: string[];
  running: boolean;
  onRun: () => void;
  onOpenFile: (id: string) => void;
  onCtaAction: (action: LessonTaskCta["action"], task: LessonTask) => void;
}) {
  const isCodeStep = task.starterCode !== undefined;
  const fileName = `${task.id}.${(task.language ?? "python") === "python" ? "py" : "js"}`;
  const isFileActive = activeTabId === task.id;
  const isFileOpen = openTabIds.includes(task.id);

  function fireCta() {
    if (!task.cta) return;
    if (task.cta.action === "external" && task.cta.url) {
      window.open(task.cta.url, "_blank", "noopener,noreferrer");
      return;
    }
    onCtaAction(task.cta.action, task);
  }

  return (
    <div className="px-1 space-y-2.5">
      <div className="text-[14px] font-extrabold leading-snug" style={{ color: "var(--ctp-text)" }}>
        {task.title}
      </div>
      {task.whatYoullLearn && (
        <div className="flex items-start gap-1.5 text-[11px]" style={{ color: "var(--ctp-overlay2)" }}>
          <span aria-hidden>📘</span>
          <span>{task.whatYoullLearn}</span>
        </div>
      )}
      {task.instructions && (
        <p className="text-[12.5px] leading-relaxed font-medium" style={{ color: "var(--ctp-subtext1)" }}>
          {renderInstr(task.instructions)}
        </p>
      )}

      {/* Action row */}
      <div className="space-y-2 pt-0.5">
        {isCodeStep && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onOpenFile(task.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-bold transition-colors"
              style={{
                color: isFileActive ? "var(--ctp-crust)" : "var(--ctp-mauve)",
                background: isFileActive ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
              }}
              title={isFileOpen ? "Focus this file" : "Open this file in the editor"}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
              </svg>
              <span className="font-mono truncate">{fileName}</span>
            </button>
            <button
              onClick={onRun}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-extrabold transition-colors disabled:opacity-60"
              style={{ color: "var(--ctp-crust)", background: "var(--ctp-green)" }}
              title="Run the code in the editor"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
              {running ? "Running…" : "Run"}
            </button>
          </div>
        )}
        {!isCodeStep && task.cta && (
          <button
            onClick={fireCta}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-[13px] font-extrabold transition-colors"
            style={{ color: "var(--ctp-crust)", background: "var(--ctp-mauve)" }}
          >
            <span aria-hidden>✨</span>
            <span>{task.cta.label}</span>
            <span aria-hidden>→</span>
          </button>
        )}
        {task.cta?.hint && (
          <p className="text-[11px] text-center px-1" style={{ color: "var(--ctp-subtext0)" }}>
            {task.cta.hint}
          </p>
        )}
      </div>

      {/* Status */}
      <StatusLine isDone={isDone} isCodeStep={isCodeStep} hasValidator={!!task.validator} />

      {task.hints && task.hints.length > 0 && <Hints hints={task.hints} />}
    </div>
  );
}

function StatusLine({
  isDone,
  isCodeStep,
  hasValidator,
}: {
  isDone: boolean;
  isCodeStep: boolean;
  hasValidator: boolean;
}) {
  if (isDone) {
    return (
      <div
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-bold"
        style={{ background: "rgba(166,227,161,0.12)", color: "var(--ctp-green)" }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Step complete
      </div>
    );
  }
  const msg = isCodeStep
    ? hasValidator
      ? "Run your code - it's checked automatically when it meets the goal."
      : "Run your code to complete this step."
    : "Finish the task above, then mark it done in Steps.";
  return (
    <p className="text-[11px] leading-snug px-0.5" style={{ color: "var(--ctp-subtext0)" }}>
      {msg}
    </p>
  );
}

/** One compact row in the STEPS list. Click selects; the trailing dot marks
 *  done / not-done (same store actions as LessonSidebar, just lighter chrome). */
function StepRow({
  index,
  task,
  isDone,
  isCurrent,
  onClick,
  onMarkDone,
  onUnmark,
}: {
  index: number;
  task: LessonTask;
  isDone: boolean;
  isCurrent: boolean;
  onClick: () => void;
  onMarkDone?: () => void;
  onUnmark?: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
      className="w-full text-left px-2 py-1.5 rounded flex items-center gap-2 transition-colors cursor-pointer"
      style={{
        backgroundColor: isCurrent ? "var(--ctp-surface1)" : "transparent",
        color: isCurrent ? "var(--ctp-text)" : "var(--ctp-subtext0)",
      }}
      onMouseEnter={(e) => { if (!isCurrent) e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { if (!isCurrent) e.currentTarget.style.backgroundColor = "transparent"; }}
    >
      <span
        className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums"
        style={{
          background: isDone ? "var(--ctp-green)" : isCurrent ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
          color: isDone || isCurrent ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
        }}
        aria-hidden
      >
        {isDone ? "✓" : index}
      </span>
      <span
        className={`flex-1 min-w-0 text-[12.5px] leading-snug truncate ${isCurrent ? "font-bold" : "font-medium"} ${isDone ? "line-through" : ""}`}
        title={task.title}
      >
        {task.title}
      </span>
      {(onMarkDone || onUnmark) && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); (onUnmark ?? onMarkDone)?.(); }}
          className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-colors"
          style={{
            border: `2px solid ${isDone ? "var(--ctp-green)" : "var(--ctp-surface2)"}`,
            background: isDone ? "var(--ctp-green)" : "transparent",
          }}
          title={isDone ? "Mark step not done" : "Mark step done"}
          aria-label={isDone ? "Mark step not done" : "Mark step done"}
        >
          {isDone && (
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-crust)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}

/** Progressive hints - the same gated "Need help? (n/N) → reveal next"
 *  disclosure as SproutSidebar/LessonSidebar, dark theme. Kids think first;
 *  hints reveal one at a time on demand. */
function Hints({ hints }: { hints: string[] }) {
  const [revealed, setRevealed] = useState(0);
  const [open, setOpen] = useState(false);
  if (hints.length === 0) return null;
  return (
    <div className="text-[12px] pt-0.5">
      <button
        onClick={() => {
          setOpen((v) => !v);
          if (revealed === 0) setRevealed(1);
        }}
        className="font-bold inline-flex items-center gap-1.5 transition-colors"
        style={{ color: "var(--ctp-blue)" }}
      >
        <svg
          width="11" height="11" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span aria-hidden>💡</span>
        Need help? ({revealed}/{hints.length})
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {hints.slice(0, revealed).map((h, i) => (
            <div
              key={i}
              className="rounded-lg px-3 py-2"
              style={{ background: "rgba(137,180,250,0.10)", borderLeft: "3px solid var(--ctp-blue)" }}
            >
              <div className="text-[9px] uppercase tracking-wide font-extrabold mb-0.5" style={{ color: "var(--ctp-blue)" }}>
                Hint {i + 1}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-snug" style={{ color: "var(--ctp-subtext1)" }}>{h}</pre>
            </div>
          ))}
          {revealed < hints.length && (
            <button
              onClick={() => setRevealed((n) => n + 1)}
              className="text-[12px] font-bold transition-colors"
              style={{ color: "var(--ctp-blue)" }}
            >
              Show me another hint →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** **bold** in an instruction → highlighted blue keyword. Same pattern as
 *  SproutSidebar.renderInstr. */
function renderInstr(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <span key={i} className="font-bold" style={{ color: "var(--ctp-blue)" }}>{p.slice(2, -2)}</span>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}
