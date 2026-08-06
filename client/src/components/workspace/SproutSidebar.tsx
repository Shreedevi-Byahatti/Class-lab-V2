import { useEffect, useRef, useState } from "react";
import * as React from "react";
import { useStore } from "@/store";
import { isMathStage } from "@/lib/mathStages";
import { MazeStage, type MazeConfig, type MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import { ScavengeStage, type ScavengeConfig } from "@/lib/blockly/stages/ScavengeStage";
import { WorkshopStage, type WorkshopConfig } from "@/lib/blockly/stages/WorkshopStage";
import { CockpitStage, type CockpitConfig } from "@/lib/blockly/stages/CockpitStage";
import { SkyStage, type SkyConfig } from "@/lib/blockly/stages/SkyStage";
import { ToyRoomStage, type ToyRoomConfig } from "@/lib/blockly/stages/ToyRoomStage";
import { TurtleStage, type TurtleConfig } from "@/lib/blockly/stages/TurtleStage";
import { SinkStage, type SinkConfig } from "@/lib/blockly/stages/SinkStage";
import { PixelMazeStage } from "@/lib/blockly/stages/PixelMazeStage";
import { PizzaStage, type PizzaConfig, type RailFocus, type RailTime } from "@/lib/blockly/stages/PizzaStage";
import { ShootoutStage } from "@/lib/blockly/stages/ShootoutStage";
import { ArcheryStage, type ArcheryConfig } from "@/lib/blockly/stages/ArcheryStage";
import type { ShootoutConfig } from "@/lib/blockly/stages/shootoutSim";
import { resolveStrikerConfig } from "@/lib/blockly/stages/shootoutSim";
import type { RailReaction, RailCast } from "@/lib/blockly/stages/pizzaScene";
import type { LessonProject, LessonTask } from "./LessonSidebar";

/** Where the ambient pizzeria rail zooms/spotlights for THIS step, so the world
 *  reacts step-to-step instead of sitting still. An explicit `railFocus` on the
 *  step (task or its stageConfig) wins; otherwise it's derived from the activity
 *  scene, then from the step id (SliceBot steps → the street, etc.). */
/** Is this an ORDER step (an interactive pizza puzzle)? Drives the rail VIEW. */
function isOrderStep(task: LessonTask | undefined): boolean {
  const scene = (task?.stageConfig as { scene?: string } | undefined)?.scene;
  return task?.stageType === "pizza" && !!scene && scene !== "ambient";
}
/** The rail is ALWAYS the same building cutaway. On an order/puzzle step we don't
 *  swap to a separate interior, we ZOOM this same building in (see railFocusFor)
 *  so the first floor (Nonna working) + the ground-floor counter (the waiting
 *  customer) fill the frame. One world, just closer. */
function railFocusFor(task: LessonTask | undefined): RailFocus {
  // A step that stages a story customer — an order puzzle OR the birthday "party"
  // teach step — zooms to the INTERIOR cutaway, so the customer reads as INSIDE at
  // the counter instead of standing on the pavement in the wide exterior shot.
  return isOrderStep(task) || railCastFor(task) === "party" ? "order" : "wide";
}

/** Time of day for the rail, the lesson runs morning → night across the steps,
 *  so the pizzeria feels like one full day (Grand Opening at dawn, Town Saved at
 *  night). Derived from the step's position in the lesson. */
function railTimeFor(_idx: number, _total: number): RailTime {
  // Day only, the day→night progression was removed by request.
  return "day";
}

/** Which cast is staged this step, customers waiting for an order, a busy rush,
 *  a party, or SliceBot lurking for the showdown. Derived from the activity /
 *  step id so the scene matches the story. */
function railCastFor(task: LessonTask | undefined): RailCast {
  const scene = (task?.stageConfig as { scene?: string } | undefined)?.scene;
  const id = task?.id ?? "";
  if (scene === "compare" || id.includes("slicebot") || id.includes("bigger") || id.includes("trick")) return "showdown";
  if (id.includes("lunch-rush") || id.includes("rush")) return "rush";
  if (scene === "serving" || id.includes("birthday") || id.includes("big-order")) return "party";
  if (scene === "slicing" || scene === "topping" || scene === "capstone") return "order";
  return "quiet";
}

/** Which STORY customer waits at the counter this step, mapped from the step id
 *  so the sprite MATCHES the story-slide identity the child just met (the Rossi
 *  twins, the Chen family, the picky brother …). Undefined → the generic
 *  customer (showdown steps keep SliceBot; birthday/capstone fall back). */
function railCustomerFor(task: LessonTask | undefined): string | undefined {
  const id = task?.id ?? "";
  if (id.includes("twins")) return "cust-twins";
  if (id.includes("family")) return "cust-family";
  if (id.includes("pepperoni") || id.includes("picky")) return "cust-picky";
  if (id.includes("lunch-rush") || id.includes("rush")) return "cust-rush";
  if (id.includes("big-order") || id.includes("birthday")) return "cust-birthday";
  return undefined;
}

/** The current order's fraction for the rail's café chalkboard, the one element
 *  that re-anchors the child to the math. Null on compare/capstone/teach steps
 *  (no single clean fraction). */
function railChalkFor(task: LessonTask | undefined): { num: number; den: number } | null {
  const cfg = task?.stageConfig as { scene?: string; slices?: number; topNumerator?: number; topDenominator?: number; serveGuests?: number } | undefined;
  if (!cfg) return null;
  switch (cfg.scene) {
    case "slicing": return { num: 1, den: cfg.slices ?? 2 };
    case "topping": return { num: cfg.topNumerator ?? 1, den: cfg.topDenominator ?? 2 };
    case "serving": return { num: 1, den: cfg.serveGuests ?? 3 };
    default: return null;
  }
}

/** How many fair orders have been served, the count of WON interactive steps.
 *  Derived from persisted `wonTaskIds` so the window stays full across reloads. */
function railSeatsFor(tasks: LessonTask[], wonSet: Set<string>): number {
  return tasks.filter((t) => {
    const sc = (t.stageConfig as { scene?: string } | undefined)?.scene;
    return t.stageType === "pizza" && !!sc && sc !== "ambient" && wonSet.has(t.id);
  }).length;
}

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
  onCharacterTap,
}: {
  lesson: LessonProject;
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  /** Routes a stage tap (e.g. the L4 ToyRoomStage toy) up to AppLabPanel's
   *  run.tap so the kid's `when toy tapped` handler fires. */
  onCharacterTap?: (spriteId: string) => void;
  onSelectTask: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnmark: (taskId: string) => void;
  /** Tap on the 🆕 NEW pill, opens the active step's theory inside the
   *  LabConcepts tab (not as a modal). The parent owns tab state. */
  onOpenConcept: (task: LessonTask) => void;
  /** Routed when the bottom CTA replaces "I did it!" (e.g. the final-step
   *  "Visit my Portfolio"). Same shape as LessonSidebar's handler so the
   *  parent can reuse handleTaskCta. */
  onCtaAction?: (action: string, task: LessonTask) => void;
  /** Re-opens the story onboarding overlay (Robo projects). Renders a 📖
   *  icon next to Learn/read-aloud so kids (and devs checking new art)
   *  can re-watch the intro anytime, the auto-splash only plays once. */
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
  // Expandable timeline drawer, click the title row's chevron (or any of
  // the progress dots) to reveal the full step list with status icons +
  // jump-to-step navigation. Collapsed by default so the active step gets
  // all the focus.
  const [timelineOpen, setTimelineOpen] = useState(false);

  const currentIdx = lesson.tasks.findIndex((t) => t.id === currentTaskId);
  const currentTask = currentIdx >= 0 ? lesson.tasks[currentIdx] : lesson.tasks[0];
  const isDone = currentTask ? completed.has(currentTask.id) : false;

  // ── WHOLE-LESSON PROGRESS LIST ──────────────────────────────────────────
  const STEP_META: Record<string, { emoji: string; label: string; color: string }> = {
    story: { emoji: "📖", label: "Story", color: "#a855f7" },
    unplugged: { emoji: "✋", label: "Unplugged", color: "#f59e0b" },
    guided: { emoji: "💡", label: "Learn it", color: "#eab308" },
    practice: { emoji: "🧩", label: "Puzzle", color: "#22c55e" },
    debug: { emoji: "🔧", label: "Debug", color: "#ef4444" },
    checkpoint: { emoji: "❓", label: "Quiz", color: "#ec4899" },
    create: { emoji: "✨", label: "Make your own", color: "#8b5cf6" },
    reflect: { emoji: "💭", label: "Summary", color: "#0ea5e9" },
    celebrate: { emoji: "🎉", label: "Celebrate", color: "#3b82f6" },
    teach: { emoji: "💡", label: "Learn", color: "#eab308" },
  };
  // ONE shared list, used on a theory step (fills the rail) AND inside the dots
  // dropdown (tap to navigate). White cards; per-step icon + category + a
  // 3-state XP pill (earned green · active blue · locked/pending gray). Lessons
  // whose tasks carry no stepType (e.g. Robo) fall back to a numbered badge.
  const tocItems = (onPick?: () => void) =>
    lesson.tasks.map((t, i) => {
      const st = (t as { stepType?: string }).stepType;
      const m = STEP_META[st ?? "teach"] ?? STEP_META.teach;
      const done = completed.has(t.id);
      const cur = i === currentIdx;
      const locked = !done && i > currentIdx;
      const qCount = st === "checkpoint"
        ? ((t as { theory?: { beats?: { type?: string; options?: unknown[] }[] } }).theory?.beats ?? []).filter((b) => b.type === "question" || Array.isArray(b.options)).length
        : 0;
      const xp = 25 + 5 * qCount; // XP_AWARDS.taskComplete (+quizCorrect per question)
      return (
        <button
          key={t.id}
          type="button"
          onClick={() => { if (!cur) onSelectTask(t.id); onPick?.(); }}
          className="w-full text-left rounded-2xl flex items-center gap-3 p-2.5 transition-all press-bounce"
          style={{
            background: "#fff",
            border: `1.5px solid ${cur ? "#c9a8f5" : "#eef0f4"}`,
            boxShadow: cur ? "0 4px 14px rgba(136,57,239,0.14)" : "0 1px 2px rgba(0,0,0,0.03)",
          }}
        >
          <span
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[20px] font-black shrink-0"
            style={{
              background: done ? "#dcfce7" : locked ? "#f4f4f7" : `${m.color}1a`,
              border: `1px solid ${done ? "#bbf7d0" : locked ? "#e8e8ee" : m.color + "55"}`,
              color: done ? "#16a34a" : locked ? "#b3b6c0" : m.color,
              filter: locked ? "grayscale(1)" : "none",
            }}
          >
            {done ? "✓" : st ? m.emoji : i + 1}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block truncate text-[13.5px] font-extrabold" style={{ color: cur ? "#6b21a8" : done ? "#3a3f55" : "#7a808f" }}>{t.title}</span>
            {st && <span className="block text-[11px] font-semibold" style={{ color: locked ? "#b3b6c0" : m.color }}>{m.label}</span>}
          </span>
          <span
            className="shrink-0 text-[10px] font-black rounded-full px-2 py-0.5 border tabular-nums"
            style={{
              background: done ? "#f0fdf4" : cur ? "#eff6ff" : "#f4f4f7",
              color: done ? "#16a34a" : cur ? "#3b82f6" : "#a2a6b2",
              borderColor: done ? "#bbf7d0" : cur ? "#bfdbfe" : "#eaeaef",
            }}
          >
            {done ? `✓ ${xp} XP` : cur ? `+${xp} XP` : `🔒 ${xp} XP`}
          </span>
        </button>
      );
    });

  // The "I did it!" gate must reflect THIS attempt, not a past win: wonTaskIds
  // is persisted + append-only, so re-entering a previously-won step would
  // otherwise show "I did it!" while the maze sits unrun at the start. Reset on
  // every step change, and only re-enable once the LIVE stage reports a win.
  const [wonHere, setWonHere] = useState(false);
  useEffect(() => { setWonHere(false); }, [currentTask?.id]);
  useEffect(() => {
    const live = !!currentTask && won.has(currentTask.id) && mazeStageRef.current?.getResult?.() === "win";
    if (lesson.stage === "pizza") {
      // PIZZA: reflect the LIVE result every render, true on a fresh win, back to
      // false when the board resets (tap-to-redo) so the rail customer returns to WAITING.
      setWonHere((prev) => (prev === live ? prev : live));
    } else if (live) {
      // Live L1-L5/robo: prod's STICKY-true, once won this step, "I did it!" stays
      // enabled (prod never flipped it back to false). 0 production disturbance.
      setWonHere(true);
    }
  });

  const isTeach = (currentTask?.stageType ?? lesson.stage) === "teach";
  const prevTask = currentIdx > 0 ? lesson.tasks[currentIdx - 1] : null;
  const nextTask = currentIdx >= 0 && currentIdx < lesson.tasks.length - 1
    ? lesson.tasks[currentIdx + 1]
    : null;

  // Finale card, shown for the wrap task (no stageConfig) and as a
  // fallback when no known stage type matches. Reused below in the embedded
  // stage switch. Rendered as a "home planet" reveal, animated starfield,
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
      className="sprout-rail shrink-0 flex flex-col relative"
      style={{
        backgroundColor: "#ffffff",
        borderLeft: "1px solid #e4e2ee",
      }}
    >
      {/* ── Header: project title + progress dots + timeline toggle ─────
       *  The title + chevron region toggles the full step drawer. Each
       *  progress DOT is its own button: hovering shows a hover state +
       *  the step title tooltip, clicking jumps straight to that step.
       *  (Earlier the whole row was one button and the dots were inert
       *  spans, clicking a dot just opened the drawer.) */}
      <div
        className="h-11 shrink-0 px-4 flex items-center justify-between gap-3 w-full"
        style={{
          borderBottom: "1px solid #edeaf5",
          background: "#ffffff",
        }}
      >
        <h2 className="flex-1 min-w-0 text-[13px] font-extrabold truncate pr-2" style={{ color: "#3a3f55" }}>
          Step {currentIdx + 1} <span style={{ color: "#8839ef", fontWeight: 800 }}>of {lesson.tasks.length}</span>
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          {/* Dots, a bare jump-to-step indicator (no container), separate from the CTA. */}
          <div className="flex items-center gap-1.5 pr-1">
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
                    // ONE uniform size. Colour marks state (green = done, grey =
                    // not reached, blue = the current step you're working on), and
                    // a THIN blue ring marks "you are here" — the ring is what keeps
                    // the live step visible even after it's DONE (green fill + blue
                    // ring), so a row of greens no longer hides your position.
                    width: 8,
                    height: 8,
                    background: done ? "#40a02b" : current ? "#0ea5e9" : "#d4d9e4",
                    boxShadow: current ? "0 0 0 1.5px #ffffff, 0 0 0 3px #0ea5e9" : "none",
                    position: "relative",
                    zIndex: current ? 1 : 0,
                    cursor: current ? "default" : "pointer",
                  }}
                  onMouseEnter={(e) => { if (!current) e.currentTarget.style.transform = "scale(1.3)"; }}
                  onMouseLeave={(e) => { if (!current) e.currentTarget.style.transform = "scale(1)"; }}
                  title={`Step ${i + 1}: ${t.title}${done ? " ✓" : ""}${current ? " — you are here" : ""}`}
                  aria-label={`Step ${i + 1}: ${t.title}`}
                  aria-current={current ? "step" : undefined}
                />
              );
            })}
          </div>
          {/* Separate arrow CTA, opens/closes the whole-lesson list in the body. */}
          <button
            type="button"
            onClick={() => setTimelineOpen((v) => !v)}
            aria-expanded={timelineOpen}
            aria-label={timelineOpen ? "Hide all steps" : "Show all steps"}
            title={timelineOpen ? "Hide all steps" : "Show all steps"}
            className="w-8 h-8 rounded-lg flex items-center justify-center press-bounce transition-colors"
            style={{ background: timelineOpen ? "#ede9fe" : "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef" }}
          >
            <svg
              width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: timelineOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 180ms ease" }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>

      {/* The arrow-CTA opens the whole-lesson list in the BODY (below), not as a
       *  floating overlay, see the `timelineOpen` branch in the stage area. */}

      {/* ── Title + Learn + instruction, sits ABOVE the stage ─────────
       *  Hidden for the math (pizza) project ONLY: there the interactive board
       *  in the centre already shows the title + order ticket + its own Learn
       *  tab, so this rail header just duplicated it. Every other project keeps
       *  it (the rail IS their activity surface). */}
      {currentTask && !isTeach && !timelineOpen && lesson.stage !== "pizza" && (
        <div
          className="px-4 py-3 shrink-0"
          style={{ background: "#fff", borderBottom: "1px solid #eef1f6" }}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h3 className="min-w-0 text-[14px] font-extrabold leading-tight" style={{ color: "#3a3f55", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "break-word" }}>
              {currentTask.title}
            </h3>
            <button
              type="button"
              onClick={() => onOpenConcept(currentTask)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-extrabold press-bounce"
              style={{ background: "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef" }}
            >
              📚 Learn
            </button>
          </div>
          {currentTask.instructions && (
            <div className="text-[13.5px] leading-relaxed" style={{ color: "#3a3f55" }}>{renderInstr(currentTask.instructions)}</div>
          )}
        </div>
      )}

      {/* ── Crew rail, rescued-friends roster, in the CHROME above the stage
       *  (not an overlay), so it never collides with the in-stage Parts pill. ── */}
      {lesson.crew && lesson.crew.length > 0 && !timelineOpen
        && (currentTask?.stageType ?? lesson.stage) !== "teach" && (
        <CrewRail crew={lesson.crew} rescued={rescued} />
      )}

      {/* ── Stage, full-bleed game viewport (sky / maze / teach prompt).
       *  Step title + instruction sit ABOVE; dock below. ── */}
      <div
        className={`relative flex-1 min-h-0 ${["sky", "maze", "toyroom", "turtle", "sink", "pizza", "shootout", "workshop", "archery"].includes((currentTask?.stageType ?? lesson.stage) ?? "") || lesson.stage === "pizza" ? "" : "flex items-center justify-center p-4"}`}
        style={{ background: "#ffffff" }}
      >
        {(() => {
          // Per-task stage override > lesson default. Scavenge and Maze
          // share the same imperative ref shape (MazeStageRef), so the
          // parent's mazeStageRef wires either one for AppLabRun handlers.
          const activeStageType = currentTask?.stageType ?? lesson.stage;
          // Arrow-CTA open → the whole rail body shows the full step list (the
          // SAME list as a theory step), so it's one layout, not a dropdown.
          if (timelineOpen) {
            return (
              <div className="w-full h-full overflow-y-auto p-3 space-y-2.5 thin-scroll" style={{ background: "#fff" }}>
                {tocItems(() => setTimelineOpen(false))}
              </div>
            );
          }
          // "teach" steps (story / concept / unplugged / checkpoint / celebrate)
          // play their beats BIG in the center (LabConcepts, driven by the
          // parent). The rail just points there + "I did it!", no duplicate.
          if (activeStageType === "teach") {
            // Fraction Pizzeria: keep the living pizzeria RUNNING in the rail even
            // on a story/teach step (ambient scene) so the world is never static ,
            // the stage IS the game surface here, not BlockLab. The teach beats
            // still play BIG in the center; this just keeps the world alive.
            if (lesson.stage === "pizza") {
              // rail = story scene only; the centre board owns mazeStageRef.
              // The rail gently zooms toward this step's focus + day→night + cast.
              return <PizzaStage config={{ scene: "ambient", railFocus: railFocusFor(currentTask), railTime: railTimeFor(currentIdx, lesson.tasks.length), railReaction: "idle", railCast: railCastFor(currentTask), railChalk: railChalkFor(currentTask), railSeats: railSeatsFor(lesson.tasks, won), railCustomer: railCustomerFor(currentTask) }} />;
            }
            if (lesson.stage === "cookie") {
              // Same idea for THE COOKIE JAR: Munch keeps waiting in the kitchen
              // while the story beats play big in the centre.
              return <CookieKitchenRail {...cookieTally(lesson.tasks, won)} />;
            }
            // Other lessons: no game on a teach step, the beats play BIG in the
            // center panel. Fill the rail with the whole-lesson list.
            return (
              <div className="w-full h-full overflow-y-auto p-3 space-y-2.5 thin-scroll" style={{ background: "#fff" }}>
                {tocItems()}
              </div>
            );
          }
          if (!currentTask?.stageConfig) return renderFinaleCard();
          if (activeStageType === "cookie") {
            // THE COOKIE JAR (KG-G1). Like pizza, the interactive board lives on
            // the CENTRE stage where the win-bearing ref is wired, so the rail
            // runs the living kitchen alongside it: Munch waiting, and a shelf
            // that fills up as the child finishes orders. Without this branch the
            // rail fell through to the generic finished-project card, which is
            // why an unrelated "Robo is HOME!" was appearing in a maths lesson.
            return <CookieKitchenRail {...cookieTally(lesson.tasks, won)} />;
          }
          if (activeStageType === "sky") {
            return (
              <SkyStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as SkyConfig}
                solved={isDone}
              />
            );
          }
          if (activeStageType === "toyroom") {
            return (
              <ToyRoomStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as ToyRoomConfig}
                onToyTap={onCharacterTap}
              />
            );
          }
          if (activeStageType === "turtle") {
            return (
              <TurtleStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as TurtleConfig}
              />
            );
          }
          if (activeStageType === "sink") {
            return (
              <SinkStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as SinkConfig}
                onToyTap={onCharacterTap}
              />
            );
          }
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
          if (activeStageType === "pizza") {
            // Fraction Pizzeria (G4-5): the INTERACTIVE board (cut / top / serve)
            // now lives on the big CENTRE stage (ProjectWorkspacePage) where the
            // win-bearing mazeStageRef is wired. The rail runs the living STORY
            // scene alongside it, so no ref here (the centre board owns it).
            return (
              <PizzaStage
                key={`story-${currentTask.id}`}
                config={{
                  scene: "ambient",
                  railFocus: railFocusFor(currentTask),
                  railTime: railTimeFor(currentIdx, lesson.tasks.length),
                  // LIVE win (this attempt), NOT the persisted flag, so re-entering
                  // a solved order shows the customer WAITING again (they only cheer
                  // + leave when the child solves it here + now; redo resets them).
                  railReaction: wonHere ? "cheer" : "watch",
                  railCast: railCastFor(currentTask),
                  railChalk: railChalkFor(currentTask),
                  railSeats: railSeatsFor(lesson.tasks, won),
                  railCustomer: railCustomerFor(currentTask),
                }}
              />
            );
          }
          if (activeStageType === "maze") {
            // SPIKE: the test copy renders the pixel-world maze so it can be
            // compared against live Robo's emoji maze. Same MazeConfig + ref
            // contract, different renderer.
            if (lesson.id === "robo-big-day-out-copy") {
              return (
                <PixelMazeStage
                  ref={mazeStageRef}
                  config={currentTask.stageConfig as unknown as MazeConfig}
                  solved={isDone}
                />
              );
            }
            return (
              <MazeStage
                ref={mazeStageRef}
                config={currentTask.stageConfig as unknown as MazeConfig}
                solved={isDone}
              />
            );
          }
          if (activeStageType === "shootout") {
            // Penalty Shootout (G3-5) — the kid codes the aim/power VARIABLES;
            // ShootoutStage owns the keeper + scoreboard + the win. REQUIRED:
            // world-cup-penalties.json runs in stepFocus/SproutSidebar, so
            // without this the shootout step falls back to the Robo finale card.
            return (
              <ShootoutStage
                key={currentTask.id}
                ref={mazeStageRef}
                // Personalization (shared with AppLabPanel via resolveStrikerConfig):
                // the child's picked striker fills the plain default and a girl-picker
                // gets the GIRL champion kit at the final, so the reward matches her.
                config={resolveStrikerConfig(currentTask.stageConfig as unknown as ShootoutConfig, ps?.characterSheet)}
              />
            );
          }
          if (activeStageType === "archery") {
            // Archery ("Hawkeye: The Origin", G5-6) — the ring target + drifting
            // reticle + score; the kid codes motion/variables/events/if-else/
            // broadcast. archery-game.json runs in stepFocus/SproutSidebar.
            return (
              // absolute inset-0 so the stage (and its cover backdrop) fills the
              // rail's full height regardless of the flex-column h-full resolution
              // — otherwise the white container shows as bands above/below.
              <div className="absolute inset-0">
                <ArcheryStage
                  key={currentTask.id}
                  ref={mazeStageRef}
                  config={currentTask.stageConfig as unknown as ArcheryConfig}
                />
              </div>
            );
          }
          return renderFinaleCard();
        })()}
      </div>

      {/* ── Nav arrows + "I did it!" ────────────────────────────────── */}
      {currentTask && (
        <div
          className="sprout-rail__chrome px-4 py-5 flex items-center gap-2 shrink-0"
          style={{
            borderTop: "1px solid #edeaf5",
            background: "#fff",
          }}
        >
          <button
            type="button"
            onClick={() => prevTask && onSelectTask(prevTask.id)}
            disabled={!prevTask}
            className="w-11 h-11 rounded-[13px] flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: "#f4f1fb",
              color: "#8b7bbf",
            }}
            aria-label="Previous step"
            title={prevTask ? `Previous: ${prevTask.title}` : "No previous step"}
          >
            ←
          </button>
          {isTeach ? (
            // Teach steps: the ONE call-to-action is the slides' "Continue" in
            // the center. The rail shows only a hint, no competing button.
            <div className="flex-1 py-3 text-center text-[13px] font-bold" style={{ color: "var(--ctp-subtext0)" }}>
              👈 {(currentTask?.stageConfig as { kind?: string } | undefined)?.kind === "checkpoint" ? "Answer" : "Read"}, then <span style={{ color: "var(--ctp-mauve)" }}>Continue</span>
            </div>
          ) : currentTask.cta && onCtaAction ? (
            // Final step (e.g. wrap → "Visit my Portfolio"). The task's CTA
            // takes precedence over the generic "I did it!" mark-done flow
            // so the kid lands on a real next action (Portfolio, etc.)
            // instead of just toggling the done flag. Routed through the
            // parent's onCtaAction handler.
            <button
              type="button"
              onClick={() => onCtaAction(currentTask.cta!.action, currentTask)}
              className="flex-1 py-3.5 rounded-2xl font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2"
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
          ) : (() => {
            // After a step is finished, the ONE call-to-action carries the child
            // FORWARD to the next order — never a dead-end "Done!" pill to get
            // stranded on. "I did it! →" marks the step complete (XP + unlock,
            // once) AND advances; revisiting a finished step shows "Next order →".
            // Only the not-yet-won state is a locked gate. (The little ← → arrows
            // still allow free browsing.)
            const requiresWin = !!currentTask.stageType && currentTask.stageType !== "teach";
            const canProceed = isDone || !requiresWin || wonHere;
            if (!canProceed) {
              return (
                <button
                  type="button"
                  disabled
                  aria-disabled
                  title={isMathStage(lesson.stage) ? "Finish the activity above first." : "Run your program and reach the goal first."}
                  className="flex-1 py-3.5 rounded-[13px] font-extrabold text-[14px] inline-flex items-center justify-center gap-2"
                  style={{ background: "#e3e8f0", color: "#a4adc0", cursor: "not-allowed" }}
                >
                  <span aria-hidden>🔒</span><span>{isMathStage(lesson.stage) ? "Finish the activity first" : "Run your program first"}</span>
                </button>
              );
            }
            if (nextTask) {
              const proceed = () => {
                if (!isDone) onMarkDone(currentTask.id); // complete + XP + unlock, once
                onSelectTask(nextTask.id); // …then straight on to the next order
              };
              return (
                <button
                  type="button"
                  onClick={proceed}
                  className="flex-1 py-3.5 rounded-[13px] font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-all"
                  style={isDone
                    ? { background: "linear-gradient(135deg, var(--ctp-green), #5dd47e)", color: "#11111b", boxShadow: "0 8px 18px rgba(166,227,161,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)" }
                    : { background: "#10b981", color: "#fff", boxShadow: "0 4px 0 #0a8f5f" }}
                  title={isDone ? `Next: ${nextTask.title}` : "Great work! On to the next order."}
                >
                  {isDone && <CheckCircle />}
                  <span>{isDone ? `${lesson.stage === "pizza" ? "Next order" : "Next step"}  →` : "I did it!  →"}</span>
                </button>
              );
            }
            // Last step, no next order: a celebratory Done pill; tap to redo.
            return isDone ? (
              <button
                type="button"
                onClick={() => onUnmark(currentTask.id)}
                className="group flex-1 py-3 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-shadow"
                style={{ background: "linear-gradient(135deg, var(--ctp-green), #5dd47e)", color: "#11111b", boxShadow: "0 8px 18px rgba(166,227,161,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)" }}
                title="Tap to un-mark and try this step again"
              >
                <CheckCircle />
                <span className="group-hover:hidden">All done! 🎉</span>
                <span className="hidden group-hover:inline">Tap to redo</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onMarkDone(currentTask.id)}
                className="flex-1 py-3.5 rounded-[13px] font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-all"
                style={{ background: "#10b981", color: "#fff", boxShadow: "0 4px 0 #0a8f5f" }}
              >
                <span>I did it! 🎉</span>
              </button>
            );
          })()}
          <button
            type="button"
            onClick={() => nextTask && onSelectTask(nextTask.id)}
            disabled={!nextTask}
            className="w-11 h-11 rounded-[13px] flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: "#f4f1fb",
              color: "#8b7bbf",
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
/**
 * Crew RAIL, the rescued-friends collection indicator. Lives in the rail
 * CHROME (above the stage), NOT as a stage overlay, so it never collides with
 * the in-stage Parts tracker. Shows freed/total + each friend's emoji: lit when
 * rescued, dimmed + grayscale when not. (Collectible "parts" stay as the stage
 * overlay; the crew is a persistent roster, so it belongs in the rail.)
 */
function CrewRail({ crew, rescued }: { crew: Array<{ id: string; name: string; emoji?: string }>; rescued: Set<string> }) {
  const freed = crew.filter((c) => rescued.has(c.id)).length;
  return (
    <div
      className="px-4 py-2 shrink-0 flex items-center gap-2"
      style={{ background: "#fff", borderBottom: "1px solid #eef1f6" }}
    >
      <span className="text-[10px] font-extrabold uppercase tracking-wide" style={{ color: "#8839ef" }}>
        🚀 Crew
      </span>
      <span className="text-[11px] font-extrabold tabular-nums" style={{ color: "#3a3f55" }}>
        {freed}/{crew.length}
      </span>
      <div className="flex items-center gap-1.5 ml-auto">
        {crew.map((c) => {
          const got = rescued.has(c.id);
          return (
            <span
              key={c.id}
              className="grid place-items-center text-[16px] transition-all duration-300"
              style={{
                width: 24,
                height: 24,
                opacity: got ? 1 : 0.4,
                filter: got ? "none" : "grayscale(1)",
                transform: got ? "scale(1)" : "scale(0.85)",
              }}
              title={got ? `${c.name}, rescued!` : `${c.name}, not yet rescued`}
              aria-label={got ? `${c.name} rescued` : `${c.name} not yet rescued`}
            >
              {c.emoji ?? "❔"}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** **bold** in a step instruction → highlighted blue keyword (rest stays bold). */
function renderInstr(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <span key={i} style={{ color: "var(--ctp-blue)" }}>{p.slice(2, -2)}</span>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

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
 * Inline 🔊 Read aloud, icon-only circular button. Concy speaks the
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
 * Progressive hints, the same gated "Need help? (n/N) → reveal next"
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


/** How many cookies a finished COOKIE JAR board actually delivers to Munch.
 *  Read from the board's own config so the rail can never drift from what the
 *  child did — the first version used `solved * 10`, which claimed ten cookies
 *  for the step where the child counts out exactly five. */
function cookiesDelivered(cfg: unknown): number {
  const c = (cfg ?? {}) as { mode?: string; jar?: number; target?: number;
    plates?: number[]; started?: number[] };
  const jar = typeof c.jar === "number" && c.jar > 0 ? c.jar : 10;
  if (c.mode === "take") return Math.max(0, Math.floor(c.target ?? 0));
  if (c.mode === "fill") return Math.floor((c.plates?.length ?? 0) / 2) * jar;
  if (c.mode === "finish") return (c.started?.length ?? 0) * jar;
  return 0;
}

/** Cookie totals for the rail: what Munch has eaten, and what he could eat. */
function cookieTally(
  tasks: Array<{ id: string; stageType?: string; stageConfig?: unknown }>,
  won: Set<string>,
) {
  const boards = tasks.filter((t) => t.stageType === "cookie");
  let eaten = 0, all = 0;
  for (const t of boards) {
    const n = cookiesDelivered(t.stageConfig);
    all += n;
    if (won.has(t.id)) eaten += n;
  }
  return { cookies: eaten, cookiesTotal: all,
    orders: boards.filter((t) => won.has(t.id)).length, ordersTotal: boards.length };
}

/** THE RIGHT RAIL IS THE REACTION.
 *
 *  Board = action, rail = reaction. The child does the maths on the centre
 *  board and taps FEED MUNCH; the payoff plays over here. It is not a progress
 *  bar that quietly ticks — nothing about a counter tells a five-year-old they
 *  just did something good.
 *
 *  So the rail has two states:
 *    WAITING  — Munch sits by his jar wanting more. The jar shows what he has
 *               eaten so far, so the goal is visible the whole time.
 *    FEEDING  — the moment `cookies` goes up. Munch switches to the real video
 *               of him EATING, the new cookies drop into the jar, crumbs fly,
 *               and the count ticks. This is the celebration.
 *
 *  The count is the TRUE number of cookies delivered, computed from each
 *  board's own config. It used to be `solved * 10`, which told a child who had
 *  just carefully counted FIVE cookies onto a plate that Munch had eaten TEN.
 *  The one step whose whole job is one-to-one correspondence was contradicted
 *  by the panel next to it.
 */
const FEED_MS = 2600;

export function CookieKitchenRail({ cookies, cookiesTotal, orders, ordersTotal }: {
  cookies: number; cookiesTotal: number; orders: number; ordersTotal: number;
}) {
  const reduce = typeof window !== "undefined"
    && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  /** LIVE acks while the child is LEARNING, not just after a board is won.
   *  `railPulse` is the store channel PizzaStage already uses (12 call sites)
   *  so Nonna reacts mid-puzzle; nothing in the Cookie Jar spoke on it and the
   *  rail sat frozen through the entire teaching phase — a monster theme in
   *  which the monster does nothing. The teaching try-its now ping it on every
   *  tap, so Munch leans in, tilts his head at a wrong plate, and bounces when
   *  the child gets it. Deliberately NOT the eating video and NOT a change to
   *  the count: the video means "you fed me" and the number means real cookies
   *  from a finished board. A teaching win is encouragement, not a meal. */
  const pulse = useStore((st) => st.railPulse);
  const [ack, setAck] = React.useState<"nod" | "hmm" | "cheer" | null>(null);
  const ackSeq = React.useRef(pulse.seq);
  const ackTimer = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (pulse.seq === ackSeq.current || !pulse.kind) return;
    ackSeq.current = pulse.seq;
    const k = pulse.kind === "mistake" ? "hmm" : pulse.kind === "orderDone" ? "cheer" : "nod";
    setAck(k);
    if (ackTimer.current) window.clearTimeout(ackTimer.current);
    ackTimer.current = window.setTimeout(() => { ackTimer.current = null; setAck(null); },
      k === "cheer" ? 1100 : 520);
  }, [pulse]);
  React.useEffect(() => () => { if (ackTimer.current) window.clearTimeout(ackTimer.current); }, []);

  const [feeding, setFeeding] = React.useState(false);
  const [shown, setShown] = React.useState(cookies);
  const prev = React.useRef(cookies);
  const timer = React.useRef<number | null>(null);
  const vid = React.useRef<HTMLVideoElement | null>(null);

  React.useEffect(() => {
    if (cookies <= prev.current) { prev.current = cookies; setShown(cookies); return; }
    prev.current = cookies;
    setFeeding(true);
    if (timer.current) window.clearTimeout(timer.current);
    // the count lands mid-chew, so the number and the eating read as one event
    const bump = window.setTimeout(() => setShown(cookies), reduce ? 0 : 420);
    timer.current = window.setTimeout(() => { timer.current = null; setFeeding(false); },
      reduce ? 700 : FEED_MS);
    return () => { window.clearTimeout(bump); };
  }, [cookies, reduce]);

  React.useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  React.useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (feeding) { v.currentTime = 0; void v.play().catch(() => {}); } else { v.pause(); }
  }, [feeding]);

  const done = orders >= ordersTotal && ordersTotal > 0;
  const frac = cookiesTotal > 0 ? Math.min(1, shown / cookiesTotal) : 0;
  // Any progress at all must show cookies — a child who finished a board and saw
  // an empty jar would read it as "that did not count".
  const layers = shown > 0 ? Math.max(1, Math.ceil(frac * 4)) : 0;

  return (
    <div className="relative w-full h-full overflow-hidden"
      style={{ background: "#e2c79f", containerType: "inline-size" }}>
      <img src="/cookie/kitchen.webp" alt="" aria-hidden draggable={false}
        className="absolute inset-0 w-full h-full"
        style={{ objectFit: "cover", filter: "blur(3px) saturate(.9)", transform: "scale(1.06)" }} />
      <div className="absolute inset-0" style={{ transition: "background .4s ease",
        background: feeding
          ? "radial-gradient(ellipse at 50% 62%, rgba(255,226,150,.42) 0%, rgba(96,58,24,.30) 60%, rgba(48,27,8,.66) 100%)"
          : "radial-gradient(ellipse at 50% 42%, rgba(255,240,214,.26) 0%, rgba(72,42,14,.44) 62%, rgba(48,27,8,.74) 100%)" }} />

      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ padding: "3% 5%" }}>

        <div style={{ fontSize: "clamp(11px,3.6cqw,15px)", fontWeight: 800, letterSpacing: ".04em",
          textTransform: "uppercase", color: "rgba(255,240,214,.82)", marginBottom: "2%",
          textShadow: "0 2px 6px rgba(40,22,6,.8)" }}>
          {done ? "Munch is full" : feeding ? "Yum!" : "Munch has eaten"}
        </div>

        {/* THE JAR — what he has eaten so far */}
        <div style={{ position: "relative", width: "100%", maxWidth: 214, aspectRatio: "597 / 800",
          transition: "filter .4s ease",
          filter: feeding || done
            ? "drop-shadow(0 10px 22px rgba(30,16,4,.55)) drop-shadow(0 0 13px rgba(255,198,96,.45))"
            : "drop-shadow(0 10px 22px rgba(30,16,4,.55))" }}>
          <img src="/cookie/jar-empty.png" alt="" aria-hidden draggable={false}
            className="absolute inset-0 w-full h-full" style={{ objectFit: "contain" }} />

          <div style={{ position: "absolute", left: "14%", width: "72%", bottom: "12%", height: "60%",
            display: "flex", flexDirection: "column-reverse", justifyContent: "flex-start",
            alignItems: "center", overflow: "hidden", paddingBottom: "3%" }}>
            {Array.from({ length: layers }).map((_, i) => (
              <div key={i} className={reduce ? "" : "cjr-layer"}
                style={{ display: "flex", justifyContent: "center", width: "100%",
                  marginTop: "-15%", marginLeft: i % 2 ? "9%" : "-9%",
                  animationDelay: `${i * 60}ms` }}>
                {Array.from({ length: 3 }).map((__, c) => (
                  <img key={c} src="/cookie/cookie.png" alt="" aria-hidden draggable={false}
                    style={{ width: "33%", marginLeft: c ? "-4%" : 0,
                      transform: `rotate(${((i * 3 + c) % 5) * 23 - 46}deg)`,
                      filter: "drop-shadow(0 2px 3px rgba(80,46,12,.45))" }} />
                ))}
              </div>
            ))}
            {layers === 0 && (
              <div style={{ height: "100%", display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: "8%" }}>
                <img src="/cookie/cookie.png" alt="" aria-hidden draggable={false}
                  className={reduce ? "" : "cjr-ghost"} style={{ width: "40%", opacity: .3 }} />
                <span style={{ fontSize: "clamp(11px,3.4cqw,14px)", fontWeight: 800, color: "#a2825c" }}>
                  empty
                </span>
              </div>
            )}
          </div>
          <span aria-hidden style={{ position: "absolute", left: "14%", width: "72%", bottom: "12%", height: "60%",
            pointerEvents: "none",
            background: "linear-gradient(103deg,rgba(255,255,255,.20) 0%,rgba(255,255,255,0) 30%,rgba(255,255,255,0) 78%,rgba(214,238,252,.16) 100%)" }} />
        </div>

        {/* the true count */}
        <div className={feeding && !reduce ? "cjr-tick" : ""}
          style={{ marginTop: "3%", padding: "3px 14px", borderRadius: 999, whiteSpace: "nowrap",
            background: done ? "rgba(46,124,66,.95)" : feeding ? "rgba(196,124,28,.95)" : "rgba(58,34,12,.78)",
            border: `2px solid ${done ? "rgba(168,240,186,.85)" : "rgba(238,214,178,.45)"}`,
            boxShadow: "0 4px 12px rgba(28,15,4,.5)", transition: "background .3s ease" }}>
          <span style={{ fontSize: "clamp(17px,6cqw,26px)", fontWeight: 900, color: "#fff", lineHeight: 1.15 }}>
            {shown}
          </span>
          <span style={{ fontSize: "clamp(10px,3.2cqw,13px)", fontWeight: 800,
            color: "rgba(255,255,255,.82)", marginLeft: 5 }}>
            cookies
          </span>
        </div>

        {/* MUNCH — the still one waits, the video one EATS */}
        <div style={{ position: "relative", width: "46%", maxWidth: 132, marginTop: "2%" }}>
          <img src="/cookie/munch.png" alt="Munch the cookie monster" draggable={false}
            className={reduce ? "" : ack === "cheer" ? "cjr-cheer" : ack === "hmm" ? "cjr-tilt"
              : ack === "nod" ? "cjr-nod" : "cjr-sway"}
            style={{ width: "100%", objectFit: "contain", opacity: feeding ? 0 : 1,
              transition: "opacity .18s ease",
              filter: "drop-shadow(0 10px 18px rgba(40,22,6,.7))" }} />
          {/* Munch really eating. The clip was shot on a pale kitchen ground, so
              a plain circular mask left a washed-out disc that read as a bug.
              Scaled in past the background, and sat on a warm glow so the disc
              reads as a deliberate spotlight on him while he chews. */}
          <span aria-hidden style={{ position: "absolute", inset: "-16%", borderRadius: "50%",
            opacity: feeding ? 1 : 0, transition: "opacity .25s ease", pointerEvents: "none",
            background: "radial-gradient(circle at 50% 50%, rgba(255,214,138,.85) 0%, rgba(255,190,96,.42) 52%, rgba(255,180,80,0) 74%)" }} />
          <span style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden",
            opacity: feeding ? 1 : 0, transition: "opacity .18s ease", pointerEvents: "none",
            maskImage: "radial-gradient(circle at 50% 52%, #000 52%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(circle at 50% 52%, #000 52%, transparent 70%)" }}>
            <video ref={vid} src="/cookie/munch-alive.mp4" poster="/cookie/munch-alive.jpg"
              muted playsInline loop preload="auto" aria-hidden tabIndex={-1}
              style={{ width: "100%", height: "100%", objectFit: "cover",
                transform: "scale(1.42) translateY(3%)", display: "block" }} />
          </span>
          {/* crumbs fly while he chews */}
          {feeding && !reduce && [0, 1, 2, 3, 4].map((i) => (
            <span key={i} aria-hidden className="cjr-crumb"
              style={{ position: "absolute", left: "50%", top: "42%", width: 7, height: 7,
                borderRadius: "50%", background: "#a06c30",
                ["--cx" as string]: `${(i - 2) * 26}px`, ["--cy" as string]: `${-18 - (i % 3) * 12}px`,
                animationDelay: `${i * 130}ms` } as React.CSSProperties} />
          ))}
        </div>

        <div style={{ marginTop: "2%", fontSize: "clamp(11px,3.4cqw,14px)", fontWeight: 800,
          color: "rgba(255,240,214,.9)", textShadow: "0 2px 6px rgba(40,22,6,.85)", minHeight: "1.2em" }}>
          {done ? "Thank you!"
            : feeding ? "Munch munch munch"
            : ack === "cheer" ? "Munch likes that!"
            : ack === "hmm" ? "Hmm…"
            : "More, please!"}
        </div>
      </div>

      <style>{`
        @keyframes cjr-layer { 0%{transform:translateY(-34px) scale(.6);opacity:0} 68%{transform:translateY(4px) scale(1.06)} 100%{transform:translateY(0) scale(1);opacity:1} }
        @keyframes cjr-sway  { 0%,100%{transform:rotate(-2.5deg)} 50%{transform:rotate(2.5deg)} }
        @keyframes cjr-ghost { 0%,100%{opacity:.22} 50%{opacity:.42} }
        @keyframes cjr-nod   { 0%,100%{transform:translateY(0) rotate(0)} 45%{transform:translateY(4px) rotate(2deg)} }
        @keyframes cjr-tilt  { 0%,100%{transform:rotate(0)} 40%{transform:rotate(-11deg)} 75%{transform:rotate(5deg)} }
        @keyframes cjr-cheer { 0%,100%{transform:translateY(0) rotate(0)} 30%{transform:translateY(-16px) rotate(-7deg)} 65%{transform:translateY(-5px) rotate(5deg)} }
        @keyframes cjr-tick  { 0%{transform:scale(1)} 35%{transform:scale(1.28)} 100%{transform:scale(1)} }
        @keyframes cjr-crumb { 0%{transform:translate(0,0) scale(.5);opacity:0} 25%{opacity:1} 100%{transform:translate(var(--cx),var(--cy)) scale(1);opacity:0} }
        .cjr-layer { animation: cjr-layer .55s cubic-bezier(.34,1.56,.64,1) both }
        .cjr-sway  { animation: cjr-sway 3.4s ease-in-out infinite }
        .cjr-ghost { animation: cjr-ghost 2.4s ease-in-out infinite }
        .cjr-tick  { animation: cjr-tick .5s cubic-bezier(.34,1.56,.64,1) }
        .cjr-nod   { animation: cjr-nod .5s ease-in-out }
        .cjr-tilt  { animation: cjr-tilt .5s ease-in-out }
        .cjr-cheer { animation: cjr-cheer .55s ease-in-out 2 }
        .cjr-crumb { animation: cjr-crumb .9s ease-out infinite }
        @media (prefers-reduced-motion: reduce){
          .cjr-layer,.cjr-sway,.cjr-ghost,.cjr-tick,.cjr-crumb,.cjr-nod,.cjr-tilt,.cjr-cheer{ animation:none !important }
        }
      `}</style>
    </div>
  );
}
