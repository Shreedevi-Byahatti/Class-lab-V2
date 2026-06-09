import { useState } from "react";
import { useStore } from "@/store";
import { MazeStage, type MazeConfig, type MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import type { LessonProject } from "./LessonSidebar";

/**
 * Sprout-tier sidebar: shows ONE step at a time + an embedded stage + prev/
 * next arrows. Replaces LessonSidebar in projects that declare
 * `sidebarMode: "stepFocus"`.
 *
 * Design intent:
 *   - K-2 kids can't manage a multi-task list. Focus the screen on the
 *     single thing they need to do right now.
 *   - The stage (today: MazeStage) lives INSIDE this column, so the kid's
 *     eye never has to cross the workspace. Read the step → see the maze
 *     → drag blocks left → press Play → watch the stage right here.
 *   - Prev/next arrows mean the kid can revisit a level without scrolling
 *     a task list. Past levels stay re-runnable.
 *
 * The MazeStage's imperative ref is OWNED BY the parent
 * (ProjectWorkspacePage) so AppLabPanel can read it for run-time. This
 * component just hands the ref to MazeStage when mounting.
 */
export function SproutSidebar({
  lesson,
  mazeStageRef,
  onSelectTask,
  onMarkDone,
  onUnmark,
}: {
  lesson: LessonProject;
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  onSelectTask: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnmark: (taskId: string) => void;
}) {
  const ps = useStore((s) => s.projects[lesson.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);

  const currentIdx = lesson.tasks.findIndex((t) => t.id === currentTaskId);
  const currentTask = currentIdx >= 0 ? lesson.tasks[currentIdx] : lesson.tasks[0];
  const isDone = currentTask ? completed.has(currentTask.id) : false;
  const prevTask = currentIdx > 0 ? lesson.tasks[currentIdx - 1] : null;
  const nextTask = currentIdx >= 0 && currentIdx < lesson.tasks.length - 1
    ? lesson.tasks[currentIdx + 1]
    : null;

  return (
    <aside
      className="w-[420px] shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderLeft: "1px solid var(--ctp-crust)",
      }}
    >
      {/* ── Header: project + progress dots ─────────────────────────── */}
      <div
        className="px-5 py-3.5 flex items-center justify-between shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-crust)" }}
      >
        <h2 className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
          {lesson.title}
        </h2>
        <div className="flex gap-1.5 shrink-0">
          {lesson.tasks.map((t, i) => (
            <span
              key={t.id}
              aria-hidden
              className="w-2 h-2 rounded-full transition-colors"
              style={{
                background: completed.has(t.id)
                  ? "var(--ctp-green)"
                  : i === currentIdx
                  ? "var(--ctp-mauve)"
                  : "var(--ctp-surface0)",
              }}
              title={t.title}
            />
          ))}
        </div>
      </div>

      {/* ── Current step: badge + title + description + tip ─────────── */}
      {currentTask && (
        <div
          className="px-5 py-4 shrink-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(203,166,247,0.10) 0%, rgba(203,166,247,0.04) 100%)",
            borderBottom: "1px solid var(--ctp-crust)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span
              className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md"
              style={{
                background: "rgba(203,166,247,0.18)",
                color: "var(--ctp-mauve)",
                border: "1px solid rgba(203,166,247,0.3)",
              }}
            >
              Step {currentIdx + 1} of {lesson.tasks.length}
            </span>
            {currentTask.instructions && (
              <ReadAloudButton
                text={`${currentTask.title}. ${currentTask.instructions}`}
              />
            )}
          </div>
          <h3
            className="text-[18px] font-extrabold leading-snug mb-1.5"
            style={{ color: "var(--ctp-text)" }}
          >
            {currentTask.title}
          </h3>
          {currentTask.instructions && (
            <p
              className="text-[13px] leading-relaxed"
              style={{ color: "var(--ctp-subtext1)" }}
            >
              {currentTask.instructions}
            </p>
          )}
          {currentTask.hints && currentTask.hints[0] && (
            <div
              className="mt-3 rounded-xl px-3 py-2 flex items-start gap-2"
              style={{
                background: "rgba(137,180,250,0.10)",
                border: "1px solid rgba(137,180,250,0.25)",
              }}
            >
              <span aria-hidden className="text-base leading-none mt-0.5">💡</span>
              <div className="flex-1 min-w-0">
                <div
                  className="text-[10px] uppercase tracking-wide font-extrabold mb-0.5"
                  style={{ color: "var(--ctp-blue)" }}
                >
                  Tip
                </div>
                <p className="text-[12px] leading-snug" style={{ color: "var(--ctp-subtext1)" }}>
                  {currentTask.hints[0]}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Embedded stage ──────────────────────────────────────────── */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center p-4"
        style={{ background: "var(--ctp-base)" }}
      >
        {lesson.stage === "maze" && currentTask?.stageConfig ? (
          <MazeStage
            ref={mazeStageRef}
            config={currentTask.stageConfig as unknown as MazeConfig}
          />
        ) : (
          <div className="text-[12px]" style={{ color: "var(--ctp-overlay1)" }}>
            🎉 Great job!
          </div>
        )}
      </div>

      {/* ── Nav arrows + "I did it!" ────────────────────────────────── */}
      {currentTask && (
        <div
          className="px-3 py-3 flex items-center gap-2 shrink-0"
          style={{
            borderTop: "1px solid var(--ctp-crust)",
            background: "var(--ctp-mantle)",
          }}
        >
          <button
            type="button"
            onClick={() => prevTask && onSelectTask(prevTask.id)}
            disabled={!prevTask}
            className="w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-[16px] press-bounce transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
            aria-label="Previous step"
            title={prevTask ? `Previous: ${prevTask.title}` : "No previous step"}
          >
            ←
          </button>
          {isDone ? (
            <button
              type="button"
              onClick={() => onUnmark(currentTask.id)}
              className="flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-1.5"
              style={{
                background: "rgba(166,227,161,0.18)",
                color: "var(--ctp-green)",
                border: "1px solid rgba(166,227,161,0.4)",
              }}
              title="Click to un-mark this step"
            >
              <span aria-hidden>✓</span>
              <span>Done!</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onMarkDone(currentTask.id)}
              className="flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-1.5"
              style={{
                background: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 8px 18px rgba(166,227,161,0.4)",
              }}
            >
              <span aria-hidden>✅</span>
              <span>I did it! 🎉</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => nextTask && onSelectTask(nextTask.id)}
            disabled={!nextTask}
            className="w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-[16px] press-bounce transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
            aria-label="Next step"
            title={nextTask ? `Next: ${nextTask.title}` : "No next step"}
          >
            →
          </button>
        </div>
      )}
    </aside>
  );
}

/**
 * Inline 🔊 Read aloud — Concy speaks the current step. Duplicated from
 * LessonSidebar (not extracted yet — both files import voice lazily and
 * the duplication is 20 lines).
 */
function ReadAloudButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const { speak, cancel } = await import("@/lib/voice");
        if (speaking) {
          cancel();
          setSpeaking(false);
          return;
        }
        setSpeaking(true);
        try {
          await speak(text);
        } finally {
          setSpeaking(false);
        }
      }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors press-bounce shrink-0"
      style={{
        background: speaking ? "var(--ctp-red)" : "var(--ctp-mauve)",
        color: "var(--ctp-crust)",
      }}
      title={speaking ? "Stop reading" : "Read aloud"}
      aria-label={speaking ? "Stop reading" : "Read this aloud"}
    >
      <span aria-hidden>{speaking ? "⏹" : "🔊"}</span>
      <span>{speaking ? "Stop" : "Read aloud"}</span>
    </button>
  );
}
