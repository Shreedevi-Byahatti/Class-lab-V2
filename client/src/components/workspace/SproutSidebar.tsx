import { useState } from "react";
import { useStore } from "@/store";
import { MazeStage, type MazeConfig, type MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import { ScavengeStage, type ScavengeConfig } from "@/lib/blockly/stages/ScavengeStage";
import { WorkshopStage, type WorkshopConfig } from "@/lib/blockly/stages/WorkshopStage";
import { CockpitStage, type CockpitConfig } from "@/lib/blockly/stages/CockpitStage";
import type { LessonProject, LessonTask } from "./LessonSidebar";
import { CrewPanel } from "./CrewPanel";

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
  onOpenConcept,
  onCtaAction,
  onReplayStory,
}: {
  lesson: LessonProject;
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  onSelectTask: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnmark: (taskId: string) => void;
  /** Tap on the 🆕 NEW pill — opens the active step's theory inside the
   *  LabConcepts tab (not as a modal). The parent owns tab state. */
  onOpenConcept: (task: LessonTask) => void;
  /** Routed when the bottom CTA replaces "I did it!" (e.g. the final-step
   *  "Visit my Portfolio"). Same shape as LessonSidebar's handler so the
   *  parent can reuse handleTaskCta. */
  onCtaAction?: (action: string, task: LessonTask) => void;
  /** Re-opens the story onboarding overlay (Robo projects). Renders a 📖
   *  icon next to Learn/read-aloud so kids (and devs checking new art)
   *  can re-watch the intro anytime — the auto-splash only plays once. */
  onReplayStory?: () => void;
}) {
  const ps = useStore((s) => s.projects[lesson.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
  // Tasks the stage has actually emitted a 'win' for. The 'I did it!'
  // button is gated on this so kids can't fake completion by spamming
  // the CTA without running their program.
  const won = new Set(ps?.wonTaskIds ?? []);
  // Rescue-arc state: which crew members has the kid collected so far.
  // Persisted in appLabProjects[projectId].rescuedFriends, survives reloads.
  const rescued = new Set(
    ps?.appLabProjects?.[lesson.id]?.rescuedFriends ?? [],
  );
  // Expandable timeline drawer — click the title row's chevron (or any of
  // the progress dots) to reveal the full step list with status icons +
  // jump-to-step navigation. Collapsed by default so the active step gets
  // all the focus.
  const [timelineOpen, setTimelineOpen] = useState(false);

  const currentIdx = lesson.tasks.findIndex((t) => t.id === currentTaskId);
  const currentTask = currentIdx >= 0 ? lesson.tasks[currentIdx] : lesson.tasks[0];
  const isDone = currentTask ? completed.has(currentTask.id) : false;
  const prevTask = currentIdx > 0 ? lesson.tasks[currentIdx - 1] : null;
  const nextTask = currentIdx >= 0 && currentIdx < lesson.tasks.length - 1
    ? lesson.tasks[currentIdx + 1]
    : null;

  // Finale card — shown for the wrap task (no stageConfig) and as a
  // fallback when no known stage type matches. Reused below in the embedded
  // stage switch. Rendered as a "home planet" reveal — animated starfield,
  // a glowing planet sticker, and the kid's count of rescued friends. This
  // is the screenshot parents send to grandma.
  const renderFinaleCard = () => (
    <div
      className="w-full h-full max-w-[420px] mx-auto rounded-3xl overflow-hidden relative animate-fab-pop"
      style={{
        background:
          "radial-gradient(ellipse at 50% 30%, rgba(251,191,36,0.25) 0%, transparent 55%), " +
          "linear-gradient(180deg, #020617 0%, #1e1b4b 45%, #4c1d95 100%)",
        border: "1px solid rgba(251,191,36,0.35)",
        boxShadow:
          "0 18px 40px rgba(0,0,0,0.55), 0 0 60px rgba(251,191,36,0.22)",
      }}
    >
      {/* Tiny twinkling starfield */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 22%, white 99%, transparent), " +
            "radial-gradient(1.5px 1.5px at 28% 65%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 62% 30%, white 99%, transparent), " +
            "radial-gradient(2px 2px at 80% 60%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 92% 18%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 48% 88%, white 99%, transparent), " +
            "radial-gradient(1.5px 1.5px at 18% 80%, white 99%, transparent), " +
            "radial-gradient(1px 1px at 72% 75%, white 99%, transparent)",
          opacity: 0.85,
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center h-full px-6 py-7 text-center">
        <div
          className="text-[10px] font-extrabold uppercase tracking-[0.2em] mb-1"
          style={{ color: "#fbbf24" }}
        >
          🚀 Mission Complete
        </div>
        <div
          className="text-[78px] leading-none mb-2 select-none"
          aria-hidden
          style={{
            filter:
              "drop-shadow(0 0 32px rgba(251,191,36,0.65)) drop-shadow(0 8px 14px rgba(0,0,0,0.55))",
            animation: "finale-planet-pulse 2.6s ease-in-out infinite",
          }}
        >
          🪐
        </div>
        <div
          className="text-[20px] font-extrabold leading-tight mb-1"
          style={{ color: "white" }}
        >
          Robo is HOME!
        </div>
        <div
          className="text-[13px] mb-3 max-w-[280px]"
          style={{ color: "rgba(255,255,255,0.75)" }}
        >
          You built the rocket, dodged the asteroids, and got Robo all the way back to the home planet.
        </div>
        {rescued.size > 0 && (
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold"
            style={{
              background: "rgba(251,191,36,0.18)",
              color: "#fbbf24",
              border: "1px solid rgba(251,191,36,0.45)",
            }}
          >
            <span aria-hidden>✨</span>
            <span>
              {rescued.size} friend{rescued.size === 1 ? "" : "s"} rescued
            </span>
          </div>
        )}
      </div>

      <style>{`
        @keyframes finale-planet-pulse {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.08); }
        }
      `}</style>
    </div>
  );

  return (
    <aside
      className="sprout-rail shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderLeft: "1px solid var(--ctp-crust)",
      }}
    >
      {/* ── Header: project title + progress dots + timeline toggle ─────
       *  The title + chevron region toggles the full step drawer. Each
       *  progress DOT is its own button: hovering shows a hover state +
       *  the step title tooltip, clicking jumps straight to that step.
       *  (Earlier the whole row was one button and the dots were inert
       *  spans — clicking a dot just opened the drawer.) */}
      <div
        className="h-11 shrink-0 px-5 flex items-center justify-between gap-3 w-full"
        style={{
          borderBottom: "1px solid var(--ctp-crust)",
          background: timelineOpen ? "var(--ctp-surface0)" : "transparent",
        }}
      >
        <button
          type="button"
          onClick={() => setTimelineOpen((v) => !v)}
          aria-expanded={timelineOpen}
          aria-label={timelineOpen ? "Hide all steps" : "Show all steps"}
          className="flex-1 min-w-0 text-left h-full flex items-center transition-colors"
        >
          <h2 className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
            {lesson.title}
          </h2>
        </button>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex gap-1.5">
            {lesson.tasks.map((t, i) => {
              const done = completed.has(t.id);
              const current = i === currentIdx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { if (!current) onSelectTask(t.id); }}
                  className="rounded-full transition-all press-bounce"
                  style={{
                    width: current ? 9 : 8,
                    height: current ? 9 : 8,
                    background: done
                      ? "var(--ctp-green)"
                      : current
                      ? "var(--ctp-mauve)"
                      : "var(--ctp-surface1)",
                    boxShadow: current ? "0 0 0 2px rgba(203,166,247,0.35)" : "none",
                    cursor: current ? "default" : "pointer",
                  }}
                  onMouseEnter={(e) => {
                    if (!current) {
                      e.currentTarget.style.transform = "scale(1.5)";
                      e.currentTarget.style.background = done
                        ? "var(--ctp-green)"
                        : "var(--ctp-mauve)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.background = done
                      ? "var(--ctp-green)"
                      : current
                      ? "var(--ctp-mauve)"
                      : "var(--ctp-surface1)";
                  }}
                  title={`Step ${i + 1}: ${t.title}${done ? " ✓" : ""}`}
                  aria-label={`Go to step ${i + 1}: ${t.title}`}
                />
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setTimelineOpen((v) => !v)}
            aria-label={timelineOpen ? "Hide all steps" : "Show all steps"}
            className="flex items-center press-bounce"
            title={timelineOpen ? "Hide all steps" : "Show all steps"}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                color: "var(--ctp-subtext0)",
                transform: timelineOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 180ms ease",
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Timeline drawer (collapsed by default) ─────────────────────
       *  When expanded: full list of steps with their state (✓ done /
       *  → current / ○ upcoming) and click-to-jump. Auto-collapses on
       *  any selection so the kid is back to focus mode. */}
      {timelineOpen && (
        <div
          className="shrink-0 max-h-[40vh] overflow-y-auto py-1.5 animate-slide-up"
          style={{ borderBottom: "1px solid var(--ctp-crust)", background: "var(--ctp-base)" }}
        >
          {lesson.tasks.map((t, i) => {
            const done = completed.has(t.id);
            const current = i === currentIdx;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (!current) onSelectTask(t.id);
                  setTimelineOpen(false);
                }}
                className="w-full text-left px-5 py-2 flex items-center gap-3 transition-colors"
                style={{
                  background: current ? "rgba(203,166,247,0.10)" : "transparent",
                }}
                onMouseEnter={(e) => { if (!current) e.currentTarget.style.background = "var(--ctp-surface0)"; }}
                onMouseLeave={(e) => { if (!current) e.currentTarget.style.background = "transparent"; }}
              >
                <span
                  aria-hidden
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                  style={{
                    background: done
                      ? "var(--ctp-green)"
                      : current
                      ? "var(--ctp-mauve)"
                      : "var(--ctp-surface0)",
                    color: done || current ? "var(--ctp-crust)" : "var(--ctp-overlay1)",
                  }}
                >
                  {done ? "✓" : current ? "→" : i + 1}
                </span>
                <span
                  className={`flex-1 min-w-0 text-[12px] truncate ${current ? "font-bold" : "font-medium"}`}
                  style={{
                    color: current
                      ? "var(--ctp-text)"
                      : done
                      ? "var(--ctp-subtext0)"
                      : "var(--ctp-overlay1)",
                  }}
                  title={t.title}
                >
                  {t.title}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── Current step: badge + actions + title + instruction + hints ──
       *  Clean top section: step badge on the left, [📚 Learn] + [🔊] icon
       *  actions on the right. No big NEW banner, no tip toggle. Hints use
       *  the original progressive "Need help? (n/N)" disclosure. */}
      {currentTask && (
        <div
          className="sprout-rail__chrome px-5 py-3 shrink-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(203,166,247,0.10) 0%, rgba(203,166,247,0.04) 100%)",
            borderBottom: "1px solid var(--ctp-crust)",
          }}
        >
          <div className="flex items-center justify-between mb-2 gap-2">
            <span
              className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md transition-colors shrink-0"
              style={
                isDone
                  ? {
                      background: "rgba(166,227,161,0.20)",
                      color: "var(--ctp-green)",
                      border: "1px solid rgba(166,227,161,0.45)",
                    }
                  : {
                      background: "rgba(203,166,247,0.18)",
                      color: "var(--ctp-mauve)",
                      border: "1px solid rgba(203,166,247,0.3)",
                    }
              }
            >
              {isDone ? `✓ Step ${currentIdx + 1} done` : `Step ${currentIdx + 1} of ${lesson.tasks.length}`}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {/* 📚 Learn — opens this step's concept in the LabConcepts tab.
               *  Replaces the old 🆕 NEW banner; lives top-right next to the
               *  read-aloud icon (matched pair). */}
              {currentTask.theory && (
                <button
                  type="button"
                  onClick={() => onOpenConcept(currentTask)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-bold press-bounce transition-colors shrink-0"
                  style={{
                    background: "rgba(203,166,247,0.18)",
                    color: "var(--ctp-mauve)",
                    border: "1px solid rgba(203,166,247,0.35)",
                  }}
                  title="Learn the concept behind this step"
                >
                  <span aria-hidden>📚</span>
                  <span>Learn</span>
                </button>
              )}
              {/* [voice-ui] 🔊 Read aloud — hidden while voice is globally
                  disabled. To restore: un-comment + restore voice.ts. */}
              {/*
              {currentTask.instructions && (
                <ReadAloudButton
                  text={`${currentTask.title}. ${currentTask.instructions}`}
                />
              )}
              */}
            </div>
          </div>
          <h3
            className="text-[18px] font-extrabold leading-snug mb-1"
            style={{ color: "var(--ctp-text)" }}
          >
            {currentTask.title}
          </h3>
          {currentTask.instructions && (
            <p
              className="text-[13px] leading-snug overflow-hidden break-words"
              style={{
                color: "var(--ctp-subtext1)",
                display: "-webkit-box",
                // 3-line clamp (was 2): a step's instruction must never get
                // cut to invisibility on the student side. Steps 7-9 had
                // longer copy that the old 2-line clamp truncated; the copy
                // is now tighter AND the clamp has headroom. break-words
                // stops a long emoji/word run from forcing a horizontal crop.
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
              }}
              title={currentTask.instructions}
            >
              {currentTask.instructions}
            </p>
          )}
          {/* Progressive hints — same gated "Need help? (n/N) → reveal next"
           *  affordance as the original LessonSidebar. Kids think first;
           *  hints reveal one at a time on demand. */}
          {currentTask.hints && currentTask.hints.length > 0 && (
            <div className="mt-2.5">
              <Hints hints={currentTask.hints} />
            </div>
          )}
        </div>
      )}

      {/* ── Crew strip (rescue-arc projects only) ─────────────────────
       *  Always open — kids like seeing their friends, and the stage
       *  below is a fixed square so there's no layout pressure to
       *  collapse it. */}
      {lesson.crew && lesson.crew.length > 0 && (
        <CrewPanel crew={lesson.crew} rescued={rescued} className="sprout-rail__chrome" />
      )}

      {/* ── Embedded stage ──────────────────────────────────────────── */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center p-4"
        style={{ background: "var(--ctp-base)" }}
      >
        {(() => {
          // Per-task stage override > lesson default. Scavenge and Maze
          // share the same imperative ref shape (MazeStageRef), so the
          // parent's mazeStageRef wires either one for AppLabRun handlers.
          const activeStageType = currentTask?.stageType ?? lesson.stage;
          if (!currentTask?.stageConfig) return renderFinaleCard();
          if (activeStageType === "scavenge") {
            return (
              <ScavengeStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as ScavengeConfig}
                solved={isDone}
              />
            );
          }
          if (activeStageType === "workshop") {
            return (
              <WorkshopStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as WorkshopConfig}
                projectId={lesson.id}
                solved={isDone}
              />
            );
          }
          if (activeStageType === "cockpit") {
            return (
              <CockpitStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as CockpitConfig}
                solved={isDone}
              />
            );
          }
          if (activeStageType === "maze") {
            return (
              <MazeStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as MazeConfig}
                solved={isDone}
              />
            );
          }
          return renderFinaleCard();
        })()}
      </div>

      {/* ── Nav arrows + "I did it!" ────────────────────────────────── */}
      {currentTask && (
        <div
          className="sprout-rail__chrome px-3 py-3 flex items-center gap-2 shrink-0"
          style={{
            borderTop: "1px solid var(--ctp-crust)",
            background: "var(--ctp-mantle)",
          }}
        >
          <button
            type="button"
            onClick={() => prevTask && onSelectTask(prevTask.id)}
            disabled={!prevTask}
            className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: "var(--ctp-surface0)",
              color: "var(--ctp-text)",
              border: "1px solid var(--ctp-surface1)",
            }}
            aria-label="Previous step"
            title={prevTask ? `Previous: ${prevTask.title}` : "No previous step"}
          >
            ←
          </button>
          {currentTask.cta && onCtaAction ? (
            // Final step (e.g. wrap → "Visit my Portfolio"). The task's CTA
            // takes precedence over the generic "I did it!" mark-done flow
            // so the kid lands on a real next action (Portfolio, etc.)
            // instead of just toggling the done flag. Routed through the
            // parent's onCtaAction handler.
            <button
              type="button"
              onClick={() => onCtaAction(currentTask.cta!.action, currentTask)}
              className="flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2"
              style={{
                background:
                  "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow:
                  "0 8px 22px rgba(255,45,135,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)",
              }}
            >
              <span aria-hidden>✨</span>
              <span>{currentTask.cta.label} →</span>
            </button>
          ) : isDone ? (
            // Bold confident "Done" pill — solid green, dark text. Visually
            // celebrates the accomplishment instead of looking like a
            // disabled state. Click un-marks; hover hint says so. The check
            // is a clean white-circle SVG, not the clashy ✅ box emoji.
            <button
              type="button"
              onClick={() => onUnmark(currentTask.id)}
              className="group flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-shadow"
              style={{
                background: "linear-gradient(135deg, var(--ctp-green), #5dd47e)",
                color: "#11111b",
                boxShadow: "0 8px 18px rgba(166,227,161,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)",
              }}
              title="Tap to un-mark and try this step again"
            >
              <CheckCircle />
              <span className="group-hover:hidden">Done!</span>
              <span className="hidden group-hover:inline">Tap to redo</span>
            </button>
          ) : (() => {
            // 'I did it!' gating — only enabled when the task has actually
            // been won (stage emitted 'win') or has no stage to win (theory
            // / wrap / pick-pet style tasks). Stops kids + adults from
            // toggling completion + collecting XP without doing the work.
            const requiresWin = !!currentTask.stageType;
            const winReached = won.has(currentTask.id);
            const enabled = !requiresWin || winReached;
            return (
              <button
                type="button"
                onClick={() => enabled && onMarkDone(currentTask.id)}
                disabled={!enabled}
                title={enabled
                  ? undefined
                  : "Run your program and reach the goal first."}
                aria-disabled={!enabled}
                className="flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-all"
                style={enabled
                  ? {
                      background: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))",
                      color: "#11111b",
                      boxShadow: "0 8px 18px rgba(166,227,161,0.4)",
                    }
                  : {
                      background: "var(--ctp-surface0)",
                      color: "var(--ctp-subtext0)",
                      boxShadow: "none",
                      cursor: "not-allowed",
                    }}
              >
                {enabled ? <CheckCircle /> : <span aria-hidden>🔒</span>}
                <span>{enabled ? "I did it!" : "Run your program first"}</span>
              </button>
            );
          })()}
          <button
            type="button"
            onClick={() => nextTask && onSelectTask(nextTask.id)}
            disabled={!nextTask}
            className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: "var(--ctp-surface0)",
              color: "var(--ctp-text)",
              border: "1px solid var(--ctp-surface1)",
            }}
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
 * Clean white-circle check mark for the "I did it! / Done!" CTA. The ✅
 * box emoji clashed on the green button; this is a crisp dark check inside
 * a white disc that reads well on the green gradient.
 */
function CheckCircle() {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full shrink-0"
      style={{ width: 20, height: 20, background: "rgba(17,17,27,0.9)" }}
      aria-hidden
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </span>
  );
}

/**
 * Inline 🔊 Read aloud — icon-only circular button. Concy speaks the
 * current step. Sits top-right next to the 📚 Learn button.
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
      className="w-8 h-8 rounded-full flex items-center justify-center text-[14px] transition-colors press-bounce shrink-0"
      style={{
        background: speaking ? "var(--ctp-red)" : "var(--ctp-mauve)",
        color: "var(--ctp-crust)",
      }}
      title={speaking ? "Stop reading" : "Read aloud"}
      aria-label={speaking ? "Stop reading" : "Read this aloud"}
    >
      <span aria-hidden>{speaking ? "⏹" : "🔊"}</span>
    </button>
  );
}

/**
 * Progressive hints — the same gated "Need help? (n/N) → reveal next"
 * disclosure as the original LessonSidebar. Kids think first; hints reveal
 * one at a time on demand, so they don't eat space until asked for.
 */
function Hints({ hints }: { hints: string[] }) {
  const [revealed, setRevealed] = useState(0);
  const [open, setOpen] = useState(false);
  if (hints.length === 0) return null;
  return (
    <div className="text-[12px]">
      <button
        onClick={() => {
          setOpen((v) => !v);
          if (revealed === 0) setRevealed(1);
        }}
        className="font-bold inline-flex items-center gap-1.5 transition-colors press-bounce"
        style={{ color: "var(--ctp-blue)" }}
      >
        <svg
          width="11"
          height="11"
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
        <span aria-hidden>💡</span>
        Need help? ({revealed}/{hints.length})
      </button>
      {open && (
        <div
          className="mt-2 space-y-2 animate-slide-up overflow-y-auto pr-1"
          style={{ maxHeight: "22vh" }}
        >
          {hints.slice(0, revealed).map((h, i) => (
            <div
              key={i}
              className="rounded-lg px-3 py-2"
              style={{
                background: "rgba(137,180,250,0.10)",
                borderLeft: "3px solid var(--ctp-blue)",
              }}
            >
              <div className="text-[9px] uppercase tracking-wide font-extrabold mb-0.5" style={{ color: "var(--ctp-blue)" }}>
                Hint {i + 1}
              </div>
              <p className="text-[12px] leading-snug" style={{ color: "var(--ctp-subtext1)" }}>{h}</p>
            </div>
          ))}
          {revealed < hints.length && (
            <button
              onClick={() => setRevealed((n) => n + 1)}
              className="text-[12px] font-bold press-bounce transition-colors"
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
