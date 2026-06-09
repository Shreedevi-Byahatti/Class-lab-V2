import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { MazeStage, type MazeConfig, type MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import { ScavengeStage, type ScavengeConfig } from "@/lib/blockly/stages/ScavengeStage";
import { WorkshopStage, type WorkshopConfig } from "@/lib/blockly/stages/WorkshopStage";
import { CockpitStage, type CockpitConfig } from "@/lib/blockly/stages/CockpitStage";
import { getConcept } from "@/lib/concepts";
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
}: {
  lesson: LessonProject;
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  onSelectTask: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnmark: (taskId: string) => void;
  /** Tap on the 🆕 NEW pill — opens the active step's theory inside the
   *  LabConcepts tab (not as a modal). The parent owns tab state. */
  onOpenConcept: (task: LessonTask) => void;
}) {
  const ps = useStore((s) => s.projects[lesson.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);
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
  // Tip card — hidden by default. Kids skim the instruction and play; the
  // tip is for when they get stuck. Toggle lives next to 🔊 Read Aloud
  // as a matched-pair icon button so the layout never jumps.
  const [tipOpen, setTipOpen] = useState(false);
  // Crew strip — open by default (kids like seeing their friends). The
  // header pill stays a toggle for kids who want more stage room. Because
  // the stage frame is now a fixed square, the stage height is constant
  // whether crew is open or not — no layout jump between steps.
  const [crewOpen, setCrewOpen] = useState(true);

  const currentIdx = lesson.tasks.findIndex((t) => t.id === currentTaskId);
  const currentTask = currentIdx >= 0 ? lesson.tasks[currentIdx] : lesson.tasks[0];
  // Auto-close the tip card whenever the kid switches steps. Each step's
  // tip is a separate concept — leaving the previous one open would
  // either show stale content or eat space the new step needs.
  useEffect(() => {
    setTipOpen(false);
  }, [currentTask?.id]);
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
      className="w-[420px] shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderLeft: "1px solid var(--ctp-crust)",
      }}
    >
      {/* ── Header: project title + progress dots + timeline toggle ─────
       *  Height matches the workspace tab strip (h-11 = 44 px) so the
       *  sidebar's top edge lines up with LabChat/LabBoard/LabConcepts/
       *  BlockLab. The whole row is clickable to expand the full
       *  step-timeline drawer below. */}
      <button
        type="button"
        onClick={() => setTimelineOpen((v) => !v)}
        aria-expanded={timelineOpen}
        aria-label={timelineOpen ? "Hide all steps" : "Show all steps"}
        className="h-11 shrink-0 px-5 flex items-center justify-between gap-3 w-full text-left transition-colors"
        style={{
          borderBottom: "1px solid var(--ctp-crust)",
          background: timelineOpen ? "var(--ctp-surface0)" : "transparent",
        }}
        onMouseEnter={(e) => { if (!timelineOpen) e.currentTarget.style.background = "rgba(203,166,247,0.06)"; }}
        onMouseLeave={(e) => { if (!timelineOpen) e.currentTarget.style.background = "transparent"; }}
      >
        <h2 className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
          {lesson.title}
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex gap-1.5">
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
        </div>
      </button>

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

      {/* ── Current step: badge + title + description + tip ──────────
       *  Tightened from py-4 → py-3 and the title→pill margin from mb-1.5
       *  → mb-1 to claw vertical space back for the stage below. Tip is
       *  hidden by default behind a 💡 toggle paired with Read Aloud. */}
      {currentTask && (
        <div
          className="px-5 py-3 shrink-0"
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
              {/* Tip toggle — paired with Read Aloud as matching pills, so
               *  the header row height is constant whether or not a tip
               *  exists. Disabled-styled (but still rendered) when no
               *  hint to keep the layout stable across steps. */}
              {currentTask.hints && currentTask.hints[0] && (
                <button
                  type="button"
                  onClick={() => setTipOpen((v) => !v)}
                  aria-pressed={tipOpen}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold press-bounce transition-colors shrink-0"
                  style={{
                    background: tipOpen ? "var(--snap-yellow)" : "var(--ctp-surface0)",
                    color: tipOpen ? "#11111b" : "var(--ctp-text)",
                    border: `1px solid ${tipOpen ? "var(--snap-yellow)" : "var(--ctp-surface1)"}`,
                  }}
                  title={tipOpen ? "Hide tip" : "Show tip"}
                  aria-label={tipOpen ? "Hide tip" : "Show tip"}
                >
                  <span aria-hidden>💡</span>
                  <span>{tipOpen ? "Hide" : "Tip"}</span>
                </button>
              )}
              {currentTask.instructions && (
                <ReadAloudButton
                  text={`${currentTask.title}. ${currentTask.instructions}`}
                />
              )}
            </div>
          </div>
          <h3
            className="text-[18px] font-extrabold leading-snug mb-1"
            style={{ color: "var(--ctp-text)" }}
          >
            {currentTask.title}
          </h3>
          {/* 🆕 NEW concept badge — fires when this step introduces a brand-
           *  new CS idea (from the concept registry). Click jumps to the
           *  📚 LabConcepts tab and loads this step's theory there, so the
           *  kid encounters the concept as a place (not a popup that
           *  trains them to dismiss learning). Only shown when the task
           *  actually has theory wired up. */}
          {currentTask.introducesConcept && currentTask.theory && (() => {
            const c = getConcept(currentTask.introducesConcept);
            if (!c) return null;
            return (
              <button
                type="button"
                onClick={() => onOpenConcept(currentTask)}
                className="mb-2 inline-flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1 press-bounce transition-shadow"
                style={{
                  background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                  color: "#11111b",
                  boxShadow: "0 4px 12px rgba(255,45,135,0.35)",
                }}
                title={`${c.summary} — tap to learn this in LabConcepts`}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold"
                  style={{ background: "rgba(17,17,27,0.18)" }}
                  aria-hidden
                >
                  {c.icon}
                </span>
                <span className="text-[11px] font-extrabold uppercase tracking-widest">
                  🆕 New: {c.title}
                </span>
                <span className="text-[11px] font-bold">📖</span>
              </button>
            );
          })()}
          {currentTask.instructions && (
            <p
              className="text-[13px] leading-snug overflow-hidden"
              style={{
                color: "var(--ctp-subtext1)",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              }}
              title={currentTask.instructions}
            >
              {currentTask.instructions}
            </p>
          )}
          {/* Tip card — hidden by default, revealed via the 💡 toggle in
           *  the header. Animated in so the transition reads as a drawer,
           *  not a layout pop. */}
          {tipOpen && currentTask.hints && currentTask.hints[0] && (
            <div
              className="mt-2 rounded-xl px-3 py-2 flex items-start gap-2 animate-slide-up"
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

      {/* ── Crew strip (rescue-arc projects only) ─────────────────────
       *  Persistent collectibles — silhouettes that fill in as the kid
       *  rescues each friend. Collapsed by default behind a single-line
       *  pill so the stage gets the vertical real estate. Tap the pill
       *  to expand the full grid inline. */}
      {lesson.crew && lesson.crew.length > 0 && (
        <div
          className="shrink-0"
          style={{
            background: "var(--ctp-mantle)",
            borderBottom: "1px solid var(--ctp-crust)",
          }}
        >
          <button
            type="button"
            onClick={() => setCrewOpen((v) => !v)}
            aria-expanded={crewOpen}
            className="w-full px-4 py-2 flex items-center justify-between gap-2 transition-colors"
            style={{ borderTop: "1px solid var(--ctp-crust)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.06)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            title={crewOpen ? "Hide Robo's Crew" : "Show Robo's Crew"}
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: "var(--ctp-subtext0)" }}
              >
                🌟 Robo's Crew
              </span>
              <span
                className="text-[10px] font-bold tabular-nums"
                style={{ color: rescued.size > 0 ? "var(--ctp-green)" : "var(--ctp-overlay1)" }}
              >
                {rescued.size}/{lesson.crew.length}
              </span>
            </span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                color: "var(--ctp-overlay1)",
                transform: crewOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 180ms ease",
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {crewOpen && (
            <div className="animate-slide-up">
              <CrewPanel crew={lesson.crew} rescued={rescued} />
            </div>
          )}
        </div>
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
          {isDone ? (
            // Bold confident "Done" pill — solid green, dark text. Visually
            // celebrates the accomplishment instead of looking like a
            // disabled state. Click un-marks; hover hint says so.
            <button
              type="button"
              onClick={() => onUnmark(currentTask.id)}
              className="group flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-1.5 transition-shadow"
              style={{
                background: "linear-gradient(135deg, var(--ctp-green), #5dd47e)",
                color: "#11111b",
                boxShadow: "0 8px 18px rgba(166,227,161,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)",
              }}
              title="Tap to un-mark and try this step again"
            >
              <span aria-hidden>✓</span>
              <span className="group-hover:hidden">Done!</span>
              <span className="hidden group-hover:inline">Tap to redo</span>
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
