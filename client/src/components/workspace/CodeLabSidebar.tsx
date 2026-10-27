import { useEffect, useRef, useState } from "react";
import { RailNavArrow, RAIL_NAV_STYLE, RAIL_DONE_PILL_STYLE, RAIL_LOCKED_PILL_STYLE, CheckCircle, StepListCard } from "./railParts";
import { useStore } from "@/store";
import { ConsoleEntry } from "./ConsolePanel";
import type { EditorTab } from "./EditorTabs";
import type { LessonProject, LessonTask, LessonTaskCta } from "./LessonSidebar";
import { StepTracker } from "./StepTracker";
import { isCheckCleared, onQuizAnswer } from "@/lib/quizProgress";

/**
 * CodeLabSidebar - the right rail for grade 7-8 TEXT-CODING lessons
 * (`sidebarMode: "codeLab"`). A vertical ACCORDION of expandable cells in the
 * dark Catppuccin theme (--ctp-* vars, NOT the tinyDesign light chrome).
 *
 * It hosts exactly two things — nothing here is faked or re-implemented:
 *   1. THIS STEP  - title + instruction + "Open <file>" (goes to the editor)
 *   2. STEPS      - the lesson step list + jump-to-step + progress
 *
 * Running + the ✨ AI helper are NOT in this rail: they live in the editor's
 * own floating IDE toolbar (EditorTabs), where the code actually runs.
 *
 * Files, Console AND Concy deliberately do NOT live in this rail: the left
 * Files column (ProjectWorkspacePage's FilesPanel), the bottom Console drawer,
 * and the center "LabChat" tab already own them. A rail copy double-showed
 * each; the rail stays focused on the active STEP + the step list.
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
  onSelectTask,
  onCtaAction,
  onOpenFile,
  codeFiles,
  openTabIds,
  activeTabId,
  previewSlot,
  activityRail,
  railHeader,
  railIdle = false,
}: {
  lesson: LessonProject;
  projectId: string;
  /** Live console output from the shared run()/gradeSolution loop. */
  consoleEntries: ConsoleEntry[];
  onClearConsole: () => void;
  onSelectTask: (taskId: string) => void;
  onCtaAction: (action: LessonTaskCta["action"], task: LessonTask) => void;
  /** Opens + focuses a code file tab in the center editor. */
  onOpenFile: (id: string) => void;
  /** Every code file in the project (open + closed) for the Files cell. */
  codeFiles: EditorTab[];
  openTabIds: string[];
  activeTabId: string;
  /** runtime:"web" — the live phone-frame preview, pinned above the step cells.
   *  Python codeLab passes undefined and the rail is unchanged. */
  previewSlot?: React.ReactNode;
  /** Agent lab lessons: the pinned band is the step's ACTIVITY (no console;
   *  that sits under the editor). "panel" = this step has one, "empty" = it
   *  doesn't, so the instructions take the whole rail. */
  activityRail?: "panel" | "empty";
  /** Always-visible chip row under the step tracker (Quiz Master: the 📓
   *  Mistake Log chip). Undefined = nothing rendered, rail unchanged. */
  railHeader?: React.ReactNode;
  /** Machine lessons off the canvas: no live preview, the step list fills the rail. */
  railIdle?: boolean;
}) {
  const ps = useStore((s) => s.projects[projectId]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const unmarkTaskComplete = useStore((s) => s.unmarkTaskComplete);
  const markProjectComplete = useStore((s) => s.markProjectComplete);
  const stopTimer = useStore((s) => s.stopTimer);
  const unlockConcepts = useStore((s) => s.unlockConcepts);

  const currentTask =
    lesson.tasks.find((t) => t.id === currentTaskId) ?? lesson.tasks[0];

  // Per-cell expand state (the accordion's toggle now lives HERE, replacing
  // the old center pseudo-tabs / bottom-drawer / left-column mounts).
  const [openCells, setOpenCells] = useState<Record<string, boolean>>({
    step: true,
    steps: true,
    teacher: false,
  });
  const toggle = (id: string) =>
    setOpenCells((c) => ({ ...c, [id]: !c[id] }));

  const doneCount = completed.size;
  const total = lesson.tasks.length;
  // A gated quick check (lesson.quickCheck "gate") locks the rail Continue
  // until it is cleared; re-read whenever an answer is saved.
  const [, setQuizTick] = useState(0);
  useEffect(() => onQuizAnswer(() => setQuizTick((n) => n + 1)), []);
  // The rail step list keeps the current step in view as the child moves on.
  const stepListRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stepListRef.current?.querySelector('[data-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [currentTask?.id]);
  const checkLocked = (t: LessonTask | undefined) =>
    lesson.quickCheck === "gate" && !!t?.theory?.check && !isCheckCleared(projectId, t.id);
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  // ── runtime:"web" rail (previewSlot present) ──────────────────────────────
  // A focused 3-band layout the user asked for: a compact STEPPER on top
  // (replaces the title + progress bar), the CURRENT step in the scrollable
  // middle, and the phone preview PINNED at the bottom (always visible). The
  // Python codeLab accordion below is untouched (previewSlot is undefined there).
  if (previewSlot) {
    // Styled to MATCH the Robo / Tiny rail (SproutSidebar): a white surface with
    // hardcoded light colours (not the theme-flipping --ctp-* tokens), so it
    // never renders on a grey ground.
    return (
      <aside
        className={(lesson.pyMachine || activityRail ? "" : "w-80 ") + "shrink-0 flex flex-col"}
        // Machine lessons use the STANDARD rail width (.sprout-rail, Robo /
        // Hawkeye / maths): w-80 (320px) squeezed the live sheet. Planner keeps w-80.
        style={{ background: "#ffffff", borderLeft: "1px solid #edeaf5", position: "relative", ...(lesson.pyMachine ? { width: "clamp(380px, 27vw, 500px)" } : activityRail ? { width: "clamp(320px, 27vw, 460px)" } : {}) }}
      >
        {/* 1 — STEP TRACKER (fixed, top) — the shared "Step N of M · dots ·
            expand" tracker used across lessons (Robo / Tiny rail). Its expanded
            step list fills the whole rail (absolute overlay, see StepTracker). */}
        <div className="shrink-0">
          <StepTracker tasks={lesson.tasks} currentTaskId={currentTask?.id} completed={completed} onSelectTask={onSelectTask} pinnedOpen={railIdle && activityRail !== "empty"} />
        </div>
        {railHeader && <div className="shrink-0 px-4 pt-2 flex justify-end" style={{ position: "relative", zIndex: 30 }}>{railHeader}</div>}

        {/* 2 — THIS STEP (scrolls if long; always-visible scrollbar).
            min-h floor: on short viewports the pinned band below used to swallow
            the whole rail and the INSTRUCTIONS collapsed to 0px — the kid's one
            essential line must never disappear (G5/H3). */}
        {/* A machine lesson (Times-Table Machine): the step text is short, so it
            takes only its own height and the live sheet fills the rest of the
            rail (no empty gap under the instructions). */}
        {/* Activity rail: the instructions take their own height, so the step's
            "Open <file>" button is never clipped by the band below. */}
        {/* "empty" (Quiz Master, like the live Blip / Doodle rails): the rail is
            ALWAYS the step list. The instruction is the board's headline, never
            here, and the two never show together. */}
        {activityRail !== "empty" && <div className={(lesson.pyMachine || activityRail ? "shrink-0 max-h-[45%]" : "flex-1") + " min-h-[140px] rail-scroll px-4 pt-3 pb-3"} style={{ overflowY: "auto" }}>
          {currentTask ? (
            <WebStepBody
              key={currentTask.id}
              task={currentTask}
              checkLocked={checkLocked(currentTask)}
              isDone={completed.has(currentTask.id)}
              activeTabId={activeTabId}
              onOpenFile={onOpenFile}
              onCtaAction={onCtaAction}
            />
          ) : (
            <p className="text-[12px] italic" style={{ color: "#9aa0ae" }}>No step selected.</p>
          )}
        </div>}

        {/* 3 — PINNED BAND (bottom) — previewSlot renders the phone chrome
            (runtime:"web") OR the run output console (outputInRail / comic-code).
            NOT shrink-0 anymore: on short viewports it may shrink (internal
            scroll) so band 2's instructions keep their 140px floor; on tall
            monitors nothing changes (content fits, no shrink, no scrollbar). */}
        {/* "empty" (Quiz Master: the board is under the editor): nothing live
            belongs in the rail, so the rest of it is the whole-lesson step list,
            like the other lesson rails, never blank space. */}
        {activityRail === "empty" && (
          <div ref={stepListRef} data-testid="rail-step-list" className="flex-1 min-h-0 rail-scroll px-3 pt-2 pb-3 space-y-1.5" style={{ background: "#ffffff", overflowY: "auto" }}>
            {lesson.tasks.map((t, i) => {
              const curIdx = Math.max(0, lesson.tasks.findIndex((x) => x.id === currentTask?.id));
              return (
                <div key={t.id} data-current={i === curIdx ? "true" : undefined}>
                  <StepListCard task={t} index={i} currentIdx={curIdx} done={completed.has(t.id)}
                    onPick={() => { if (i !== curIdx) onSelectTask(t.id); }} />
                </div>
              );
            })}
          </div>
        )}
        {activityRail !== "empty" && <div className={(lesson.pyMachine || activityRail ? "flex-1 flex flex-col " : "") + "min-h-0 pt-2 pb-2 px-2"} style={{ borderTop: "1px solid #eef1f6", background: "#faf9fd", overflowY: lesson.pyMachine || activityRail ? "hidden" : "auto", visibility: railIdle ? "hidden" : undefined }}>
          <div className="flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#22c55e", boxShadow: "0 0 6px rgba(34,197,94,0.7)" }} aria-hidden />
            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em]" style={{ color: "#6b7280" }}>{activityRail ? "Activity" : lesson.outputInRail && !lesson.pyMachine ? "Output" : "Live preview"}</span>
          </div>
          {previewSlot}
        </div>}

        {/* 4 — machine lessons: the STANDARD rail bottom nav (same bar as the
            Robo / Hawkeye / maths rail in SproutSidebar: ← · one action · →,
            height = --bottom-nav-h). Replaces the sheet's own Next button. */}
        {(lesson.pyMachine || activityRail === "empty") && currentTask && (() => {
          const idx = lesson.tasks.findIndex((t) => t.id === currentTask.id);
          const prevTask = idx > 0 ? lesson.tasks[idx - 1] : undefined;
          const nextTask = idx >= 0 ? lesson.tasks[idx + 1] : undefined;
          const isDone = completed.has(currentTask.id);
          // Quiz Master: a code step is the "build" (its board holds the work).
          const qmWork = activityRail === "empty" && !!(currentTask as { language?: string }).language;
          const isBuild = !!currentTask.blockCanvas || qmWork;
          return (
            <div className="px-4 flex items-center gap-2 shrink-0" style={RAIL_NAV_STYLE}>
              <RailNavArrow dir="prev" target={prevTask} onSelect={onSelectTask} />
              {!isBuild ? (
                // The standard rail hint, word for word (SproutSidebar teach steps).
                <div className="flex-1 py-3 text-center text-[13px] font-bold" style={{ color: "var(--ctp-subtext0)" }}>
                  👈 {(currentTask as { stepType?: string }).stepType === "checkpoint" ? "Answer" : "Read"}, then <span style={{ color: "var(--ctp-mauve)" }}>Continue</span>
                </div>
              ) : isDone && nextTask ? (
                <button type="button" data-testid="rail-next-step" onClick={() => onSelectTask(nextTask.id)} className="flex-1 py-2.5 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-all" style={RAIL_DONE_PILL_STYLE} title={`Next: ${nextTask.title}`}>
                  <CheckCircle />
                  <span>Next step  →</span>
                </button>
              ) : (
                <button type="button" disabled aria-disabled title={qmWork ? "Finish this step on the board first." : "Build it, then press ▶ Run & Check."} className="flex-1 py-2.5 rounded-full font-extrabold text-[14px] inline-flex items-center justify-center gap-2" style={RAIL_LOCKED_PILL_STYLE}>
                  <span aria-hidden>🔒</span><span>{qmWork ? "Finish this step first" : <>Run &amp; Check first</>}</span>
                </button>
              )}
              <RailNavArrow dir="next" target={nextTask} onSelect={onSelectTask} />
            </div>
          );
        })()}
      </aside>
    );
  }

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
        {/* NOTE: runtime:"web" takes the early-return layout above (stepper +
            This Step + pinned phone). This accordion is the Python codeLab path. */}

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
                          // Checking the LAST remaining step ships the project
                          // (Portfolio + XP). Otherwise a kid could green every
                          // step via the checkboxes yet never actually ship —
                          // only the wrap CTA called markProjectComplete before.
                          if (completed.size + 1 >= total) markProjectComplete(projectId);
                        }
                  }
                  onUnmark={isDone ? () => unmarkTaskComplete(projectId, t.id) : undefined}
                />
              );
            })}
          </div>
        </Cell>

        {/* Files, Console AND Concy are intentionally NOT in this rail: the left
            Files column, the bottom Console drawer, and the center "LabChat" tab
            already own them. A rail copy double-showed each. The rail now stays
            focused on the active STEP + the step list. */}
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
  onOpenFile,
  onCtaAction,
}: {
  task: LessonTask;
  projectId: string;
  isDone: boolean;
  activeTabId: string;
  openTabIds: string[];
  onOpenFile: (id: string) => void;
  onCtaAction: (action: LessonTaskCta["action"], task: LessonTask) => void;
}) {
  // A "code step" is either a Python task (owns its own starterCode file, id =
  // tab id) OR a runtime:"web" build step (files are project-level; the step
  // names the file to focus via cta.action "open-file" + cta.openFile).
  const isPyCodeStep = task.starterCode !== undefined;
  const webOpenFile = task.cta?.action === "open-file" ? task.cta.openFile : undefined;
  const isCodeStep = isPyCodeStep || !!webOpenFile;
  // The tab id to open + its label. Web file tabs use the file name AS the id.
  const openTargetId = isPyCodeStep ? task.id : (webOpenFile ?? "");
  const fileName = isPyCodeStep
    ? `${task.id}.${(task.language ?? "python") === "python" ? "py" : "js"}`
    : (webOpenFile ?? "");
  const isFileActive = activeTabId === openTargetId;
  const isFileOpen = openTabIds.includes(openTargetId);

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
      {task.instructions && (
        /* ONE essential instruction per step (Suneet: no extra points in the
         * rail — teaching/reassurance live on the board, not here). */
        <p className="text-[12.5px] leading-relaxed font-medium" style={{ color: "var(--ctp-subtext1)" }}>
          {renderInstr(task.instructions)}
        </p>
      )}

      {/* Action row. For a code step the rail's ONLY job is to take the student
          to the file in the editor (like every other lesson). Running + the ✨
          AI helper live in the editor's own IDE toolbar (EditorTabs), NOT here. */}
      <div className="space-y-2 pt-0.5">
        {isCodeStep && (
          <button
            onClick={() => onOpenFile(openTargetId)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-[13px] font-extrabold transition-colors"
            style={{ color: "var(--ctp-crust)", background: "var(--ctp-mauve)" }}
            title={isFileOpen ? "Focus this file in the editor" : "Open this file in the editor"}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
            </svg>
            <span className="font-mono truncate">{isFileActive ? fileName : `Open ${fileName}`}</span>
            {!isFileActive && <span aria-hidden>→</span>}
          </button>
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
      <StatusLine isDone={isDone} isCodeStep={isCodeStep} hasValidator={!!task.validator} ctaAction={task.cta?.action} ctaLabel={task.cta?.label} />

    </div>
  );
}

function StatusLine({
  isDone,
  isCodeStep,
  hasValidator,
  ctaAction,
  ctaLabel,
}: {
  isDone: boolean;
  isCodeStep: boolean;
  hasValidator: boolean;
  ctaAction?: string;
  ctaLabel?: string;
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
    : ctaAction === "visit-portfolio" || ctaAction === "download-app"
      ? `Tap "${ctaLabel ?? "the button"}" to finish. Your app saves to your Portfolio. 🎉`
      : "Tap the button under the story to continue.";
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


function renderInstr(text: string, boldColor = "var(--ctp-blue)"): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <span key={i} className="font-bold" style={{ color: boldColor }}>{p.slice(2, -2)}</span>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

/** runtime:"web" — the CURRENT step body for the middle band, styled to MATCH the
 *  Robo / Tiny rail (SproutSidebar): title + one-line instruction, the Open-file
 *  / CTA button, progressive hints (last hint = the literal answer), and a light
 *  status line. All hardcoded light colours so it reads on the white rail. Reset
 *  per step via a `key` in the parent, so the hint reveal starts fresh each step. */
function WebStepBody({
  task,
  checkLocked = false,
  isDone,
  activeTabId,
  onOpenFile,
  onCtaAction,
}: {
  task: LessonTask;
  /** A gated quick check on this page is not cleared yet: Continue locks. */
  checkLocked?: boolean;
  isDone: boolean;
  activeTabId: string;
  onOpenFile: (id: string) => void;
  onCtaAction: (action: LessonTaskCta["action"], task: LessonTask) => void;
}) {
  const [hintLevel, setHintLevel] = useState(0);
  const webOpenFile = task.cta?.action === "open-file" ? task.cta.openFile : undefined;
  // Python code step (comic-code): owns a starterCode file (tab id = task id,
  // opened via cta.action "open-editor"). Shown as a file-open button, like a web
  // build step, not a ✨ CTA — so the code-lesson rail matches the planner rail.
  const isPyCodeStep = task.starterCode !== undefined;
  const openTargetId = isPyCodeStep ? task.id : webOpenFile;
  const openLabel = isPyCodeStep
    ? `${task.id}.${(task.language ?? "python") === "python" ? "py" : "js"}`
    : webOpenFile;
  const isFileActive = activeTabId === openTargetId;
  // The rail CTA only shows when it OPENS something / has a real action behind it
  // (make a hero, ship, etc.). A pure "next" story step advances via the center,
  // so the rail shows no button for it.
  const isCtaStep = !openTargetId && !!task.cta && task.cta.action !== "next";
  // Block-canvas steps surface hints as a 💡 Hint button IN the canvas toolbar
  // (WebBlockLab), so the rail must NOT also show a hint ladder — one place only.
  const isBlockStep = !!task.blockCanvas;
  const hints = isBlockStep ? [] : (task.hints ?? []);

  function fireCta() {
    if (!task.cta) return;
    if (task.cta.action === "external" && task.cta.url) {
      window.open(task.cta.url, "_blank", "noopener,noreferrer");
      return;
    }
    onCtaAction(task.cta.action, task);
  }

  // Status line: only a one-liner for the ship step. Completion is already
  // obvious from the tracker dots, so no "step complete" line here; and the
  // instruction already says what to do, so no "run your code" line either.
  const status = !isDone && (task.cta?.action === "visit-portfolio" || task.cta?.action === "download-app")
    ? { text: `Tap "${task.cta?.label ?? "the button"}" to finish. Your app saves to your Portfolio. 🎉`, bg: "#f4f6fb", fg: "#6b7180", border: "#e6e9f2" }
    : null;

  return (
    <div className="space-y-3">
      <h3 className="text-[14px] font-extrabold leading-tight" style={{ color: "#3a3f55" }}>
        {task.title}
      </h3>
      {task.instructions && (
        <div className="text-[13px] leading-relaxed" style={{ color: "#3a3f55" }}>
          {renderInstr(task.instructions, "#2563eb")}
        </div>
      )}

      {openTargetId && (
        <button
          onClick={() => onOpenFile(openTargetId)}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[13px] font-extrabold press-bounce"
          style={{ color: "#fff", background: "#8839ef", boxShadow: "0 6px 16px rgba(136,57,239,0.28)" }}
          title={isFileActive ? "Focus this file in the editor" : "Open this file in the editor"}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
          </svg>
          <span className="font-mono truncate">{isFileActive ? openLabel : `Open ${openLabel}`}</span>
          {!isFileActive && <span aria-hidden>→</span>}
        </button>
      )}
      {isCtaStep && (
        <button
          onClick={fireCta}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[13px] font-extrabold press-bounce"
          style={{ color: "#fff", background: "#8839ef", boxShadow: "0 6px 16px rgba(136,57,239,0.28)" }}
        >
          <span aria-hidden>✨</span>
          <span>{task.cta!.label}</span>
          <span aria-hidden>→</span>
        </button>
      )}
      {/* A "next" teach/read step used to show NO rail button (advance was a tiny
          center pager arrow + a below-the-fold button) — kids couldn't find how
          to continue. Give it a real primary Continue button in the rail, like
          the pick/ship steps have. */}
      {!webOpenFile && !isBlockStep && task.cta?.action === "next" && !isDone && (
        <button
          onClick={checkLocked ? undefined : fireCta}
          disabled={checkLocked}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[13px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ color: "#fff", background: "#8839ef", boxShadow: "0 6px 16px rgba(136,57,239,0.28)" }}
        >
          {checkLocked
            ? <span>🔒 Answer the quick check first</span>
            : <><span>{task.cta.label ?? "Continue"}</span><span aria-hidden>→</span></>}
        </button>
      )}
      {(webOpenFile || isCtaStep) && task.cta?.hint && !isDone && (
        <p className="text-[11px] text-center" style={{ color: "#8a8f9e" }}>{task.cta.hint}</p>
      )}

      {/* Progressive hints — reveal one at a time; the last is the literal code. */}
      {hints.length > 0 && !isDone && (
        <div className="space-y-1.5">
          {hints.slice(0, hintLevel).map((h, i) => {
            const looksCode = /[\n<{};]/.test(h);
            return (
              <div
                key={i}
                className={`text-[11.5px] leading-relaxed rounded-lg px-3 py-2 whitespace-pre-wrap ${looksCode ? "font-mono" : ""}`}
                style={{ background: looksCode ? "#1e1e2e" : "#f6f4fc", color: looksCode ? "#e6e9f2" : "#4a4f63", border: `1px solid ${looksCode ? "#1e1e2e" : "#e7e2f6"}` }}
              >
                {h}
              </div>
            );
          })}
          {hintLevel < hints.length && (
            <button
              onClick={() => setHintLevel((n) => n + 1)}
              className="w-full text-left rounded-lg px-3 py-2 text-[12px] font-bold inline-flex items-center gap-2 press-bounce"
              style={{ background: "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef" }}
            >
              <span aria-hidden>💡</span>
              {hintLevel === 0 ? `Need a hint? (${hints.length} available)` : `Show hint ${hintLevel + 1} of ${hints.length}`}
            </button>
          )}
        </div>
      )}

      {status && (
        <div
          className="text-[11.5px] leading-snug rounded-lg px-2.5 py-2 font-semibold"
          style={{ background: status.bg, color: status.fg, border: `1px solid ${status.border}` }}
        >
          {status.text}
        </div>
      )}
    </div>
  );
}
