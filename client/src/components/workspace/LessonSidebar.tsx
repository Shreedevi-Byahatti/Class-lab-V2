import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { stickerStyle, StickerSlot } from "@/lib/profile";
import { TheoryPopup } from "./TheoryPopup";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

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
    | "watch-video"   // open a project-level video in the LabConcepts tab
    | "external";     // open an external link
  /** Button label shown to the student */
  label: string;
  /** Optional one-liner under the button explaining what it does */
  hint?: string;
  /** For action="external" */
  url?: string;
  /** For action="watch-video" — public URL of the MP4 (e.g. /project-videos/x.mp4) */
  videoUrl?: string;
  /** For action="watch-video" — optional poster image */
  videoPoster?: string;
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
  /** Optional video that can be played from inside this theory view — when
   *  present, a "▶ Watch …" button appears above the body. */
  videoUrl?: string;
  videoLabel?: string;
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
  onTheoryOpen,
}: {
  project: LessonProject;
  open: boolean;
  onToggle: () => void;
  onSelectTask: (taskId: string) => void;
  /** Fired when the student clicks the task's primary CTA. Parent decides
   *  what to do (open a tool modal, focus an editor tab, mark complete, etc.). */
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  /** Fired when the secondary "📚 Learn the concept" button is clicked.
   *  If provided, the parent (workspace) handles surfacing the theory —
   *  e.g. routing to the LabConcepts tab. If not, the sidebar falls back
   *  to opening TheoryPopup as a modal in-place. */
  onTheoryOpen?: (task: LessonTask) => void;
}) {
  const ps = useStore((s) => s.projects[project.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
  const markTaskComplete = useStore((s) => s.markTaskComplete);
  const unmarkTaskComplete = useStore((s) => s.unmarkTaskComplete);
  const stopTimer = useStore((s) => s.stopTimer);
  const unlockConcepts = useStore((s) => s.unlockConcepts);

  // Task the student clicked the green "done" check on — drives the styled
  // confirm dialog (reset-with-XP-loss). Quizzes can't be undone here; they
  // offer a re-take instead.
  const [confirmFor, setConfirmFor] = useState<LessonTask | null>(null);

  // Tick every second for live timers
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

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

  return (
    <>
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
          {project.tasks.map((t, i) => {
            const isDone = completed.has(t.id);
            const isCurrent = t.id === currentTaskId;
            const timing = ps?.taskTimings[t.id];
            // The earliest not-yet-done step before this one — drives a gentle
            // "you skipped ahead" banner so students don't run code that needs
            // assets they haven't made.
            const priorIncomplete = project.tasks.slice(0, i).find((x) => !completed.has(x.id));
            return (
              <div key={t.id}>
                <TaskRow
                  task={t}
                  isDone={isDone}
                  isCurrent={isCurrent}
                  timing={timing}
                  onClick={() => onSelectTask(t.id)}
                  onMarkDone={isDone ? undefined : () => {
                    stopTimer(project.id, t.id);
                    markTaskComplete(project.id, t.id);
                    unlockConcepts(t.conceptIds ?? [], project.id, t.id);
                  }}
                  onUnmark={isDone && !t.quiz ? () => setConfirmFor(t) : undefined}
                />
                {/* Accordion: detail panel expands inline under the active task */}
                {isCurrent && (
                  <TaskDetail
                    task={t}
                    projectId={project.id}
                    onCtaAction={onCtaAction}
                    onTheoryOpen={onTheoryOpen}
                    prereqTask={priorIncomplete}
                    onSelectPrereq={onSelectTask}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>

    {confirmFor && (
      <ConfirmDialog
        emoji="↩️"
        title="Mark this step as not done?"
        message="This removes the XP you earned for it and resets the step to not-started. You can do it again to re-earn the XP."
        confirmLabel="Reset step"
        cancelLabel="Keep it done"
        tone="danger"
        onConfirm={() => { unmarkTaskComplete(project.id, confirmFor.id); setConfirmFor(null); }}
        onCancel={() => setConfirmFor(null)}
      />
    )}
    </>
  );
}

/**
 * Inline accordion body for the active task. Mirrors the visual treatment
 * of the old "NOW" pinned panel (crust background, generous spacing) but
 * sits underneath the row instead of in a separate pane.
 */
function TaskDetail({
  task,
  projectId,
  onCtaAction,
  onTheoryOpen,
  prereqTask,
  onSelectPrereq,
}: {
  task: LessonTask;
  projectId: string;
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  onTheoryOpen?: (task: LessonTask) => void;
  /** Earliest unfinished step before this one — if set, the student skipped ahead. */
  prereqTask?: LessonTask;
  onSelectPrereq?: (taskId: string) => void;
}) {
  return (
    <div
      className="px-3 py-3 mx-1 mt-2 mb-2 space-y-2 rounded-md animate-fade-in"
      style={{ backgroundColor: "var(--ctp-crust)" }}
    >
      {prereqTask && (
        <div
          className="flex items-start gap-2 text-[11px] rounded-md px-2.5 py-2"
          style={{ backgroundColor: "rgba(249,226,175,0.12)", border: "1px solid var(--ctp-yellow)", color: "var(--ctp-subtext1)" }}
        >
          <span className="shrink-0">⚠️</span>
          <span>
            You skipped ahead! This step may need things you make earlier.{" "}
            <button
              className="underline font-semibold"
              style={{ color: "var(--ctp-yellow)" }}
              onClick={() => onSelectPrereq?.(prereqTask.id)}
            >
              Go to "{prereqTask.title}"
            </button>
          </span>
        </div>
      )}
      {task.whatYoullLearn && (
        <div className="flex items-start gap-1.5 text-[11px]" style={{ color: "var(--ctp-overlay2)" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
          <span>{task.whatYoullLearn}</span>
        </div>
      )}
      {task.instructions && (
        <p className="text-[12px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
          {task.instructions}
        </p>
      )}
      {(task.cta || task.theory) && (
        <TaskActions task={task} onCtaAction={onCtaAction} projectId={projectId} onTheoryOpen={onTheoryOpen} />
      )}
      {task.hints && task.hints.length > 0 && (
        <Hints hints={task.hints} />
      )}
    </div>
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
  onTheoryOpen,
}: {
  task: LessonTask;
  onCtaAction?: (action: LessonTaskCta["action"], task: LessonTask) => void;
  projectId: string;
  onTheoryOpen?: (task: LessonTask) => void;
}) {
  const [theoryOpen, setTheoryOpen] = useState(false);
  const isDone = useStore((s) => !!s.projects[projectId]?.completedTaskIds.includes(task.id));
  // A completed quiz can be re-taken (fresh shuffled questions) — relabel the CTA.
  const isQuizRetake = !!task.quiz && isDone;
  const ctaLabel = isQuizRetake ? "Re-take quiz" : task.cta?.label;
  const ctaEmoji = isQuizRetake ? "🔁" : "✨";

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
      {/* Theory first — students should read the idea before acting on it. */}
      {task.theory && (
        <button
          onClick={() => {
            if (onTheoryOpen) onTheoryOpen(task);
            else setTheoryOpen(true);
          }}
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
      {task.cta && (
        <button
          onClick={fireCta}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-full text-[13px] font-extrabold press-bounce transition-transform"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
          }}
        >
          <span>{ctaEmoji}</span>
          <span>{ctaLabel}</span>
          <span>→</span>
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
  onMarkDone,
  onUnmark,
}: {
  task: LessonTask;
  isDone: boolean;
  isCurrent: boolean;
  timing?: { startedAt: number; completedAt: number | null; elapsedMs: number };
  onClick: () => void;
  /** Click handler on the status dot to manually mark complete. Only wired
   *  when not already done. */
  onMarkDone?: () => void;
  /** Click handler on the green check to mark NOT done again. Only wired
   *  when currently done. */
  onUnmark?: () => void;
}) {
  const category = categoryOf(task);
  const bg = isCurrent ? "var(--ctp-surface1)" : "transparent";
  const fg = isCurrent ? "var(--ctp-text)" : isDone ? "var(--ctp-subtext0)" : "var(--ctp-subtext0)";
  return (
    // Use a div (with role=button) instead of a real <button>: the dot inside
    // is itself a button, and nesting buttons is invalid HTML — browsers
    // dispatch hover events inconsistently which caused a zoom flicker loop.
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
      className="w-full text-left px-2 py-1.5 rounded flex items-center gap-2 transition-colors group cursor-pointer"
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
        <div
          className={`text-[13px] leading-snug ${isCurrent ? "font-semibold" : "font-medium truncate"} ${isDone ? "line-through" : ""}`}
          title={task.title}
        >
          {task.title}
        </div>
        <div className="text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
          <TaskTimer estimatedMin={task.estimatedMinutes} timing={timing} isCurrent={isCurrent} isDone={isDone} />
        </div>
      </div>
      <StatusDot isDone={isDone} isCurrent={isCurrent} onMarkDone={onMarkDone} onUnmark={onUnmark} />
    </div>
  );
}

function StatusDot({ isDone, isCurrent, onMarkDone, onUnmark }: { isDone: boolean; isCurrent: boolean; onMarkDone?: () => void; onUnmark?: () => void }) {
  if (isDone) return <DoneDot onUnmark={onUnmark} />;
  // Pending or current → render an interactive dot that grows + reveals a
  // tick on hover. Click marks the task complete (with a quick pulse).
  return <MarkDoneDot isCurrent={isCurrent} onClick={onMarkDone} />;
}

function DoneDot({ onUnmark }: { onUnmark?: () => void }) {
  const [hover, setHover] = useState(false);
  const canUnmark = !!onUnmark;
  // Only show the red "undo" affordance when unmarking is actually allowed
  // (not on quizzes, which can't be undone — they offer a re-take instead).
  const showUndo = canUnmark && hover;
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onUnmark?.(); }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="shrink-0 rounded-full flex items-center justify-center transition-transform"
      title={canUnmark ? "Click to mark not done" : "Done"}
      aria-label={canUnmark ? "Mark step not done" : "Done"}
      style={{
        width: 18,
        height: 18,
        background: showUndo ? "var(--ctp-red)" : "var(--ctp-green)",
        transform: showUndo ? "scale(1.15)" : "scale(1)",
        cursor: canUnmark ? "pointer" : "default",
        transition: "transform 120ms ease, background-color 120ms ease",
      }}
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-crust)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        {showUndo
          ? <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>
          : <polyline points="20 6 9 17 4 12" />}
      </svg>
    </button>
  );
}

function MarkDoneDot({ isCurrent, onClick }: { isCurrent: boolean; onClick?: () => void }) {
  const [hover, setHover] = useState(false);
  const [animating, setAnimating] = useState(false);
  // Fixed 18px hit-area; the inner disc is what changes size visually. Keeps
  // the cursor inside the same bounding box no matter the hover state, so
  // mouseenter/mouseleave doesn't loop. (Earlier impl resized the box itself
  // which caused a flicker when the cursor sat near the edge.)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (!onClick) return;
        setAnimating(true);
        setTimeout(() => onClick(), 250);
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="shrink-0 rounded-full flex items-center justify-center"
      title="Click to mark this step done"
      aria-label="Mark step done"
      style={{ width: 18, height: 18, background: "transparent", border: "none", padding: 0 }}
    >
      <span
        className="rounded-full flex items-center justify-center"
        style={{
          width: 12,
          height: 12,
          background: animating
            ? "var(--ctp-green)"
            : hover
            ? "rgba(166,227,161,0.18)"
            : "transparent",
          border: `2px solid ${
            animating ? "var(--ctp-green)"
            : hover ? "var(--ctp-green)"
            : isCurrent ? "var(--ctp-mauve)" : "var(--ctp-surface2)"
          }`,
          boxShadow: isCurrent && !hover && !animating
            ? "0 0 0 2px rgba(203,166,247,0.25)"
            : "none",
          transform: hover || animating ? "scale(1.5)" : "scale(1)",
          transition: "transform 140ms ease, background-color 140ms ease, border-color 140ms ease",
        }}
      >
        {(hover || animating) && (
          <svg
            width="9" height="9" viewBox="0 0 24 24" fill="none"
            stroke={animating ? "var(--ctp-crust)" : "var(--ctp-green)"}
            strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
    </button>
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
  const budgetMs = estimatedMin * 60_000;
  // Cumulative time spent on this step = saved elapsedMs + the live segment
  // while it's the running (current) task. Capped so it can never run away.
  const live = isCurrent && timing?.startedAt && !timing.completedAt
    ? Math.min(Date.now() - timing.startedAt, MAX_TIMER_SEGMENT_MS)
    : 0;
  const spent = (timing?.elapsedMs ?? 0) + live;

  if (isDone) {
    return <span style={{ color: "var(--ctp-green)" }}>✓ {formatMs(spent)}</span>;
  }
  if (isCurrent) {
    if (spent >= budgetMs) {
      return (
        <span style={{ color: "var(--ctp-yellow)" }} title="Past the suggested time — no rush, keep going!">
          ⏱ {formatMs(spent)} · past est
        </span>
      );
    }
    const color = spent / budgetMs >= 0.5 ? "var(--ctp-yellow)" : "var(--ctp-subtext0)";
    return <span style={{ color }} title={`Suggested time: about ${estimatedMin} min`}>⏱ {formatMs(spent)} / est {estimatedMin}:00</span>;
  }
  if (spent > 0) {
    // Visited but not current → show accumulated time so it's clearly saved.
    return <span style={{ color: "var(--ctp-overlay1)" }} title="Time spent on this step so far">{formatMs(spent)} spent</span>;
  }
  return <span title={`Suggested time: about ${estimatedMin} min`}>est {estimatedMin}:00</span>;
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

const MAX_TIMER_SEGMENT_MS = 60 * 60_000; // matches store cap — guards runaway live time

function computeTotalElapsed(timings: Record<string, { startedAt: number; completedAt: number | null; elapsedMs: number }>): number {
  let total = 0;
  const now = Date.now();
  for (const t of Object.values(timings)) {
    // elapsedMs is the accumulated, saved total; add the live segment only
    // while a task is currently running (capped so it can't run away).
    total += t.elapsedMs ?? 0;
    if (!t.completedAt && t.startedAt) total += Math.min(now - t.startedAt, MAX_TIMER_SEGMENT_MS);
  }
  return total;
}

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, "0");
  return `${m}:${ss}`;
}
