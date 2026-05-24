import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { stickerStyle, StickerSlot } from "@/lib/profile";
import { ResizeHandle } from "@/components/shared/ResizeHandle";
import { TheoryPopup } from "./TheoryPopup";

export type LessonTaskCta = {
  /** Which platform action this step wants the student to take next */
  action:
    | "image"
    | "video"
    | "design"
    | "code"
    | "upload"
    | "whiteboard"
    | "open-editor"   // focus an existing code tab (id = the tab id)
    | "next"          // just advance to the next task
    | "quiz"          // open the QuizModal with task.quiz
    | "external";     // open an external link
  /** Button label shown to the student */
  label: string;
  /** Optional one-liner under the button explaining what it does */
  hint?: string;
  /** For action="external" */
  url?: string;
};

export type LessonTaskQuiz = {
  /** Headline shown in the quiz modal */
  title?: string;
  /** Ordered list of MCQs — student must answer them all to clear the quiz */
  questions: {
    q: string;
    options: string[];
    /** 0-based index into options */
    correctIndex: number;
    /** Shown after the student answers — works for both right and wrong */
    explain: string;
  }[];
  /** XP bonus when completed; defaults to 15 */
  bonusXp?: number;
};

export type LessonTaskTheory = {
  /** Short headline, e.g. "Why one big image is cheaper than four small ones" */
  title: string;
  /** Plain-text body, paragraphs separated by \n\n. Supports basic ** bold ** */
  body: string;
  /** Optional resource links shown at the bottom */
  references?: { label: string; url: string }[];
};

export type LessonTask = {
  id: string;
  title: string;
  whatYoullLearn?: string;
  instructions?: string;
  estimatedMinutes: number;
  hints?: string[];
  starterCode?: string;
  language?: "python" | "javascript" | "html" | "p5js";
  validator?: string;
  /** Primary call-to-action shown in the NOW panel */
  cta?: LessonTaskCta;
  /** Optional theory popover — "📚 Learn the concept" button */
  theory?: LessonTaskTheory;
  /** Optional MCQ quiz — paired with a CTA action: "quiz" to open it */
  quiz?: LessonTaskQuiz;
  /** Concept IDs unlocked when this task is marked complete. Resolved against
   *  client/src/data/concepts/registry.json. Order doesn't matter; duplicates
   *  across tasks/projects are de-duped in the store. */
  conceptIds?: string[];
};

export type LessonOutcomes = {
  /** What the student can DO after finishing — actionable verbs.
   *  e.g. "Crop and stitch images with Python (PIL)" */
  skills: string[];
  /** What the student UNDERSTANDS — conceptual takeaways.
   *  e.g. "Why one multi-panel image is cheaper than four single ones" */
  concepts: string[];
  /** Concrete tech / tools used — name-droppable on a college app.
   *  e.g. "Python", "Pillow (PIL)", "fal.ai Nano Banana 2" */
  tools: string[];
};

export type LessonProject = {
  id: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  tasks: LessonTask[];
  suggestedTools?: { tool: string; label: string; promptTemplate?: string; saveAs?: string }[];
  /** Curated learning outcomes — used by ProjectIntroOverlay and (later)
   *  by parent-facing portfolio summaries. Authored, not inferred. */
  outcomes?: LessonOutcomes;
};

export function LessonSidebar({
  project,
  open,
  onToggle,
  onSelectTask,
  onCtaAction,
}: {
  project: LessonProject;
  open: boolean;
  onToggle: () => void;
  onSelectTask: (taskId: string) => void;
  /** Fired when the student clicks the task's primary CTA. Parent decides
   *  what to do (open a tool modal, focus an editor tab, mark complete, etc.). */
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
}) {
  const ps = useStore((s) => s.projects[project.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);

  // Tick every second for live timers
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Step Detail (NOW panel) height — draggable
  const [stepHeight, setStepHeight] = useState<number>(() => {
    if (typeof window === "undefined") return 280;
    const saved = Number(localStorage.getItem("classlab-step-h"));
    return saved && saved > 80 ? saved : 280;
  });
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("classlab-step-h", String(stepHeight));
  }, [stepHeight]);

  const totalElapsedMs = computeTotalElapsed(ps?.taskTimings ?? {});
  const totalBudgetMin = project.estimatedMinutes;
  const totalPct = totalElapsedMs / (totalBudgetMin * 60_000);
  const totalColor = totalPct >= 1 ? "var(--ctp-red)" : totalPct >= 0.5 ? "var(--ctp-yellow)" : "var(--ctp-green)";

  if (!open) {
    return (
      <button
        className="w-9 flex flex-col items-center justify-start pt-3 transition-colors"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          color: "var(--ctp-subtext0)",
          borderLeft: "1px solid var(--ctp-crust)",
        }}
        onClick={onToggle}
        title="Open lesson"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <polyline points="15 18 9 12 15 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }

  const currentTask = project.tasks.find((t) => t.id === currentTaskId);

  return (
    <aside
      className="w-72 shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderLeft: "1px solid var(--ctp-crust)",
      }}
    >
      {/* Top: project header (like a Discord server header) */}
      <div
        className="h-12 px-4 flex items-center justify-between gap-2 shadow-sm"
        style={{
          borderBottom: "1px solid var(--ctp-crust)",
          boxShadow: "0 1px 0 rgba(0,0,0,0.2)",
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
            {project.title}
          </div>
          <div className="text-[10px] font-mono" style={{ color: totalColor }}>
            ⏱ {formatMs(totalElapsedMs)} / {totalBudgetMin}:00
          </div>
        </div>
        <button
          onClick={onToggle}
          className="w-6 h-6 rounded flex items-center justify-center transition-colors"
          style={{ color: "var(--ctp-subtext0)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.backgroundColor = "transparent"; }}
          title="Collapse"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* Task list */}
      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        <div className="px-2 pt-1 pb-2 flex items-center">
          <span className="text-[11px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
            Tasks
          </span>
          <span className="ml-auto text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
            {completed.size}/{project.tasks.length}
          </span>
        </div>
        <div className="px-2 space-y-px">
          {project.tasks.map((t) => {
            const isDone = completed.has(t.id);
            const isCurrent = t.id === currentTaskId;
            const timing = ps?.taskTimings[t.id];
            return (
              <TaskRow
                key={t.id}
                task={t}
                isDone={isDone}
                isCurrent={isCurrent}
                timing={timing}
                onClick={() => onSelectTask(t.id)}
              />
            );
          })}
        </div>
      </div>

      {/* Drag-handle between task list and the NOW panel */}
      {currentTask && (
        <ResizeHandle value={stepHeight} onResize={setStepHeight} minPx={80} maxPx={500} />
      )}

      {/* Current-task instructions pinned at bottom (like Discord's user panel) */}
      {currentTask && (
        <div
          className="shrink-0 overflow-y-auto px-3 py-3 space-y-2"
          style={{
            backgroundColor: "var(--ctp-crust)",
            height: stepHeight,
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--ctp-green)" }}
            />
            <span className="text-[10px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
              Now
            </span>
          </div>
          <div className="text-[13px] font-semibold leading-snug" style={{ color: "var(--ctp-text)" }}>
            {currentTask.title}
          </div>
          {currentTask.whatYoullLearn && (
            <div className="flex items-start gap-1.5 text-[11px]" style={{ color: "var(--ctp-overlay2)" }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
              <span>{currentTask.whatYoullLearn}</span>
            </div>
          )}
          {currentTask.instructions && (
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
              {currentTask.instructions}
            </p>
          )}

          {/* Primary CTA + Theory pair (Gen-Z action row) */}
          {(currentTask.cta || currentTask.theory) && (
            <TaskActions task={currentTask} onCtaAction={onCtaAction} projectId={project.id} />
          )}

          {currentTask.hints && currentTask.hints.length > 0 && (
            <Hints hints={currentTask.hints} />
          )}
        </div>
      )}
    </aside>
  );
}

/**
 * Renders the primary CTA button + optional "📚 Learn the concept" pill below
 * the instructions. The CTA action is routed up to ProjectWorkspacePage via
 * onCtaAction, which knows how to open the right modal / focus the editor.
 */
function TaskActions({
  task,
  onCtaAction,
  projectId,
}: {
  task: LessonTask;
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  projectId: string;
}) {
  const [theoryOpen, setTheoryOpen] = useState(false);

  function fireCta() {
    if (!task.cta) return;
    if (task.cta.action === "external" && task.cta.url) {
      window.open(task.cta.url, "_blank", "noopener,noreferrer");
      return;
    }
    onCtaAction?.(task.cta.action, task);
  }

  return (
    <div className="mt-2 space-y-2">
      {task.cta && (
        <>
          <button
            onClick={fireCta}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-full text-[13px] font-extrabold press-bounce transition-transform"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
            }}
          >
            <span>✨</span>
            <span>{task.cta.label}</span>
            <span>→</span>
          </button>
          {task.cta.hint && (
            <div className="text-[10px] text-center" style={{ color: "var(--ctp-overlay1)" }}>
              {task.cta.hint}
            </div>
          )}
        </>
      )}
      {task.theory && (
        <button
          onClick={() => setTheoryOpen(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors"
          style={{
            color: "var(--ctp-mauve)",
            border: "1px solid var(--ctp-surface0)",
            background: "rgba(203,166,247,0.06)",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.15)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.06)"; }}
        >
          <span>📚</span>
          <span>Learn the concept</span>
        </button>
      )}
      {theoryOpen && task.theory && (
        <TheoryPopup
          theory={task.theory}
          conceptIds={task.conceptIds}
          projectId={projectId}
          taskId={task.id}
          onClose={() => setTheoryOpen(false)}
        />
      )}
    </div>
  );
}

type TaskCategory = StickerSlot;

function categoryOf(task: LessonTask): TaskCategory {
  if (task.starterCode) return "code";
  const t = task.title.toLowerCase();
  if (t.includes("image") || t.includes("portrait") || t.includes("cover") || t.includes("hero")) return "image";
  if (t.includes("video") || t.includes("strip") || t.includes("scene")) return "video";
  if (t.includes("design") || t.includes("paint") || t.includes("draw")) return "design";
  if (t.includes("open") || t.includes("portfolio") || t.includes("ship") || t.includes("publish")) return "ship";
  return "info";
}

/**
 * Renders one cell of the AI-generated icons-sprite.png. We use background-image
 * + clip rather than separate PNGs so the whole sprite ships as a single asset.
 */
function CategoryIcon({ category, dimmed }: { category: TaskCategory; dimmed?: boolean }) {
  return (
    <span
      className="w-7 h-7 rounded-md shrink-0"
      style={{
        ...stickerStyle(category),
        opacity: dimmed ? 0.4 : 1,
        filter: dimmed ? "grayscale(0.6)" : "none",
        transition: "filter 0.2s ease, opacity 0.2s ease",
      }}
      title={category}
    />
  );
}

function TaskRow({
  task,
  isDone,
  isCurrent,
  timing,
  onClick,
}: {
  task: LessonTask;
  isDone: boolean;
  isCurrent: boolean;
  timing?: { startedAt: number; completedAt: number | null; elapsedMs: number };
  onClick: () => void;
}) {
  const category = categoryOf(task);
  const bg = isCurrent ? "var(--ctp-surface1)" : "transparent";
  const fg = isCurrent ? "var(--ctp-text)" : isDone ? "var(--ctp-subtext0)" : "var(--ctp-subtext0)";
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-2 py-1.5 rounded flex items-center gap-2 transition-colors group"
      style={{ backgroundColor: bg, color: fg }}
      onMouseEnter={(e) => {
        if (!isCurrent) {
          e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
          e.currentTarget.style.color = "var(--ctp-text)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isCurrent) {
          e.currentTarget.style.backgroundColor = "transparent";
          e.currentTarget.style.color = fg;
        }
      }}
    >
      <CategoryIcon category={category} dimmed={isDone} />
      <div className="flex-1 min-w-0">
        <div className={`text-[13px] truncate ${isDone ? "line-through" : ""} ${isCurrent ? "font-semibold" : "font-medium"}`}>
          {task.title}
        </div>
        <div className="text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
          <TaskTimer estimatedMin={task.estimatedMinutes} timing={timing} isCurrent={isCurrent} isDone={isDone} />
        </div>
      </div>
      <StatusDot isDone={isDone} isCurrent={isCurrent} />
    </button>
  );
}

function StatusDot({ isDone, isCurrent }: { isDone: boolean; isCurrent: boolean }) {
  if (isDone) {
    return (
      <span
        className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: "var(--ctp-green)" }}
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-crust)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    );
  }
  if (isCurrent) {
    return (
      <span
        className="w-3 h-3 rounded-full shrink-0 animate-pulse"
        style={{
          backgroundColor: "var(--ctp-mauve)",
          boxShadow: "0 0 0 2px rgba(203,166,247,0.25)",
        }}
      />
    );
  }
  return (
    <span
      className="w-3 h-3 rounded-full shrink-0"
      style={{ border: "2px solid var(--ctp-surface2)" }}
    />
  );
}

function TaskTimer({
  estimatedMin,
  timing,
  isCurrent,
  isDone,
}: {
  estimatedMin: number;
  timing?: { startedAt: number; completedAt: number | null; elapsedMs: number };
  isCurrent: boolean;
  isDone: boolean;
}) {
  if (isDone && timing) {
    return <span style={{ color: "var(--ctp-green)" }}>✓ {formatMs(timing.elapsedMs)}</span>;
  }
  if (isCurrent && timing?.startedAt && !timing.completedAt) {
    const elapsed = Date.now() - timing.startedAt;
    const pct = elapsed / (estimatedMin * 60_000);
    const color = pct >= 1 ? "var(--ctp-red)" : pct >= 0.5 ? "var(--ctp-yellow)" : "var(--ctp-text)";
    return <span style={{ color }}>⏱ {formatMs(elapsed)} / {estimatedMin}:00</span>;
  }
  return <span>{estimatedMin}:00</span>;
}

function Hints({ hints }: { hints: string[] }) {
  const [revealed, setRevealed] = useState(0);
  const [open, setOpen] = useState(false);
  return (
    <div className="text-[11px]">
      <button
        onClick={() => setOpen((v) => !v)}
        className="font-semibold inline-flex items-center gap-1 transition-colors"
        style={{ color: "var(--ctp-blue)" }}
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        Need help? ({revealed}/{hints.length})
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {hints.slice(0, revealed).map((h, i) => (
            <div
              key={i}
              className="rounded px-2 py-1.5"
              style={{
                backgroundColor: "var(--ctp-base)",
                borderLeft: "3px solid var(--ctp-mauve)",
              }}
            >
              <div className="text-[9px] uppercase tracking-wide font-bold mb-0.5" style={{ color: "var(--ctp-mauve)" }}>
                Hint {i + 1}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[11px]" style={{ color: "var(--ctp-subtext1)" }}>{h}</pre>
            </div>
          ))}
          {revealed < hints.length && (
            <button
              onClick={() => setRevealed((n) => n + 1)}
              className="text-[11px] font-semibold transition-colors"
              style={{ color: "var(--ctp-blue)" }}
            >
              Reveal next hint →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function computeTotalElapsed(timings: Record<string, { startedAt: number; completedAt: number | null; elapsedMs: number }>): number {
  let total = 0;
  const now = Date.now();
  for (const t of Object.values(timings)) {
    if (t.completedAt) total += t.elapsedMs;
    else if (t.startedAt) total += now - t.startedAt;
  }
  return total;
}

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, "0");
  return `${m}:${ss}`;
}
