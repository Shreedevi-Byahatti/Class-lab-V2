import { currentlyComplete } from "@/lib/taskRevision";
import { lazy, Suspense, useEffect, useState } from "react";
import { lazyRetry } from "@/lib/lazyRetry";
import { useStore } from "@/store";
import { HATCH_NAME, resolveBlipCards } from "@/lib/blipCarry";
import { BlipFace, PixelThumb, unpackPixels } from "@/lib/blockly/stages/TrainerStage";
import { getPack, PACKS } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";
import { BLIP_LESSON_IDS } from "@/lib/blipCarry";
import type { MazeConfig, MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import type { WorkshopConfig } from "@/lib/blockly/stages/WorkshopStage";
import type { SinkConfig } from "@/lib/blockly/stages/SinkStage";
import type { PizzaConfig, RailFocus, RailTime } from "@/lib/blockly/stages/PizzaStage";
import type { CandyConfig } from "@/lib/blockly/stages/CandyStage";
import type { TowerStageConfig } from "@/lib/blockly/stages/TowerStage";
import type { ArcheryConfig } from "@/lib/blockly/stages/ArcheryStage";
import type { WorldConfig, YardConfig } from "@/data/projects/schema";
import type { ShootoutConfig } from "@/lib/blockly/stages/shootoutSim";
import { resolveStrikerConfig } from "@/lib/blockly/stages/shootoutSim";
import type { RailReaction, RailCast } from "@/lib/blockly/stages/pizzaScene";
import type { LessonProject, LessonTask } from "./LessonSidebar";
import { isStudentSession } from "@/lib/studentSession";
import { questionBeats, reachableIndex, stepFinished } from "@/lib/stepGate";
import { getQuizAnswer, quizKey } from "@/lib/quizProgress";
import { STEP_META, StepListCard, StudioBriefPeek, RailNavArrow, RAIL_NAV_STYLE, RAIL_DONE_PILL_STYLE, RAIL_LOCKED_PILL_STYLE, CheckCircle } from "./railParts";
import { teacherBriefOf } from "./railTeacher";
import { setRailHost, useRailClaimed } from "@/lib/railLive";
import { usesStandardSizes } from "@/lib/standardSizes";

// Stage boards are code-split so this rail downloads only the board(s) a lesson
// actually shows — it used to statically bundle all ~16 into the workspace
// chunk. Each is a named export (hence the default-remap shim); lazyRetry
// survives a mid-download wifi blip. The trainer BITS (BlipFace / PixelThumb /
// unpackPixels, imported statically above) stay eager — they render
// synchronously in the Blip rail; only the heavy TrainerScene board is split
// (in the workspace page).
const MazeStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/MazeStage").then((m) => ({ default: m.MazeStage }))));
const WorkshopStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/WorkshopStage").then((m) => ({ default: m.WorkshopStage }))));
const SinkStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/SinkStage").then((m) => ({ default: m.SinkStage }))));
const PizzaStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/PizzaStage").then((m) => ({ default: m.PizzaStage }))));
const CandyStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/CandyStage").then((m) => ({ default: m.CandyStage }))));
const TowerRail = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/TowerStage").then((m) => ({ default: m.TowerRail }))));
const BridgeStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/BridgeStage").then((m) => ({ default: m.BridgeStage }))));
const CoordStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/CoordStage").then((m) => ({ default: m.CoordStage }))));
const ShootoutStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/ShootoutStage").then((m) => ({ default: m.ShootoutStage }))));
const ArcheryStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/ArcheryStage").then((m) => ({ default: m.ArcheryStage }))));
const WorldStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/WorldStage").then((m) => ({ default: m.WorldStage }))));
const YardStage = lazy(() => lazyRetry(() => import("@/lib/blockly/stages/YardStage").then((m) => ({ default: m.YardStage }))));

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

/** Candy shop: total interactive orders + how many the child has served, so the
 *  living rail warms + fills with stars as the lesson progresses (warmth-as-score). */
function candyOrdersTotal(tasks: LessonTask[]): number {
  return tasks.filter((t) => t.stageType === "candy" && !!t.stageConfig).length;
}
function candyServed(tasks: LessonTask[], wonSet: Set<string>): number {
  return tasks.filter((t) => t.stageType === "candy" && !!t.stageConfig && wonSet.has(t.id)).length;
}

/** Tower crew: total interactive apartment orders + how many the child has built, so
 *  the living site rail's city grows + Maya cheers as the lesson progresses. */
function towerOrdersTotal(tasks: LessonTask[]): number {
  return tasks.filter((t) => t.stageType === "tower" && !!t.stageConfig).length;
}
function towerServed(tasks: LessonTask[], wonSet: Set<string>): number {
  return tasks.filter((t) => t.stageType === "tower" && !!t.stageConfig && wonSet.has(t.id)).length;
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
  doodleValidity,
  lesson,
  mazeStageRef,
  onSelectTask,
  onMarkDone,
  onUnmark,
  onOpenConcept,
  onCtaAction,
  onReplayStory,
  onCharacterTap,
  teacherBrief,
}: {
  /** a VERIFIED teacher on a railTeacherBrief lesson: the step cards carry the teacher's brief */
  teacherBrief?: boolean;
  doodleValidity?: {taskId: string; valid: boolean} | null;
  lesson: LessonProject;
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  /** Routes a stage tap (e.g. the L4 SinkStage toy) up to AppLabPanel's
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
  /** The bot's name. Fixed for every child (lib/blipCarry.ts), so the rail,
   *  the bench and the lesson copy cannot drift apart the way they did when
   *  each child named their own. */
  const blipName = HATCH_NAME;
  const currentTaskId = ps?.currentTaskId;
  // Current validity, not historical credit: a step whose content was revised
  // (task.revision) counts as done only once completed at that revision.
  // completedTaskIds and xpAwardedTaskIds keep the history (lib/taskRevision).
  const completed = currentlyComplete(ps?.completedTaskIds, ps?.taskRevisions, lesson.tasks);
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
  // an activity on screen may borrow the rail for its live output (lib/railLive: the wrong-name board's TV)
  const railClaimed = useRailClaimed();

  const currentIdx = lesson.tasks.findIndex((t) => t.id === currentTaskId);
  const currentTask = currentIdx >= 0 ? lesson.tasks[currentIdx] : lesson.tasks[0];
  const worldRail = currentTask?.stageType === "world" || currentTask?.stageType === "yard";
  // FOCUS layout (opt-in per project, e.g. Candy Shop): the rail is a PURE
  // step-list tracker — no decorative ambient stage, no expand/collapse toggle
  // (the list is the only state). The child's whole attention is the center
  // (slides + canvas). Every other lesson leaves this false → unchanged.
  // A world activity needs its live stage in this rail. Focus mode may
  // collapse a step list, but must never replace an interactive stage. The same holds for an activity's live
  // output in the rail (the wrong-name TV): folded into the icon strip, the child could not see it or tap Ask.
  const focusList = !!lesson.focusMode && (currentTask?.stageType ?? lesson.stage) !== "world" && currentTask?.stageType !== "yard" && !railClaimed;
  // iPad (focus lessons): the rail collapses to a thin ICON strip; tapping it
  // slides the full step list out as an overlay. Desktop keeps the list in-flow,
  // so this stays false there (the strip/overlay are display:none above 1024px).
  const [railExpanded, setRailExpanded] = useState(false);
  // Optional MANUAL collapse (opt-in via lesson.railCollapsible): a chevron in the
  // rail header collapses the full list to the icon strip on ANY device — even a
  // mouse desktop, where the auto pointer:coarse rule never fires. The strip's grip
  // expands it back. Tapping the strip expands when manually collapsed, or peeks
  // the slide-out sheet when the strip is forced by the iPad media rule.
  // railStartsCollapsed: a laptop-size window opens with the list collapsed, so the slides get
  // the full width and their diagrams never scale their text down (staging font audit 2026-11-11)
  const [railCollapsed, setRailCollapsed] = useState(() => !!lesson.railStartsCollapsed && typeof window !== "undefined" && window.innerWidth < 1400);
  const collapsible = focusList && !!lesson.railCollapsible;
  const openStrip = () => { if (railCollapsed) setRailCollapsed(false); else setRailExpanded(true); };
  const isDone = currentTask ? completed.has(currentTask.id) : false;
  // strictOrder (lib/stepGate.ts): for a student, steps past the first
  // unfinished board are drawn locked and do nothing when tapped. The parent's
  // selectTask enforces the same rule; this keeps the rail honest about it.
  const strict = !!lesson.strictOrder && isStudentSession();
  const answered = (tid: string, i: number) => !!getQuizAnswer(quizKey(lesson.id, tid, i));
  const reach = strict ? reachableIndex(lesson.tasks, completed, won, answered) : Infinity;
  // a quick check under strict order: the rail's forward button waits for every answer
  const quizOpen = strict && !!currentTask && questionBeats(currentTask).length > 0 && !stepFinished(currentTask, completed, won, answered);
  const canReach = (i: number) => i <= reach;
  // a tap on a locked step SAYS why for a moment (it used to do nothing): which step to finish first, and a tap
  // on the note goes there
  const [lockNote, setLockNote] = useState<{ title: string; id: string } | null>(null);
  useEffect(() => { if (!lockNote) return; const t = window.setTimeout(() => setLockNote(null), 3500); return () => window.clearTimeout(t); }, [lockNote]);
  const tryOpen = (i: number) => {
    if (canReach(i)) { onSelectTask(lesson.tasks[i].id); return true; }
    const block = lesson.tasks[Math.min(reach, lesson.tasks.length - 1)];
    setLockNote({ title: block.title, id: block.id });
    return false;
  };

  // ── WHOLE-LESSON PROGRESS LIST ──────────────────────────────────────────
  // ONE shared list, used on a theory step (fills the rail) AND inside the dots
  // dropdown (tap to navigate). White cards; per-step icon + category + a
  // 3-state XP pill (earned green · active blue · locked/pending gray). Lessons
  // whose tasks carry no stepType (e.g. Robo) fall back to a numbered badge.
  const tocItems = (onPick?: () => void) => [
    ...lesson.tasks.map((t, i) => (
      <StepListCard
        key={t.id}
        task={t}
        index={i}
        currentIdx={currentIdx}
        done={completed.has(t.id)}
        noXp={(lesson as { preview?: string }).preview === "simulation"}
        onPick={() => { if (i !== currentIdx && !tryOpen(i)) return; onPick?.(); }}
        brief={teacherBrief ? teacherBriefOf(t) : undefined}
        briefOpen={i === currentIdx}
        standard={usesStandardSizes(lesson.id)}
      />
    )),
  ];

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
          {currentTask?.finaleKicker ?? "🚀 Mission Complete"}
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
          {currentTask?.finaleEmoji ?? "🪐"}
        </div>
        <div
          className="text-[20px] font-extrabold leading-tight mb-1"
          style={{ color: "white" }}
        >
          {currentTask?.finaleTitle ?? "Robo is HOME!"}
        </div>
        <div
          className="text-[13px] mb-3 max-w-[280px]"
          style={{ color: "rgba(255,255,255,0.75)" }}
        >
          {currentTask?.finaleBody
            ?? "You built the rocket, dodged the asteroids, and got Robo all the way back to the home planet."}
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
      className={`sprout-rail shrink-0 flex flex-col relative${worldRail ? " sprout-rail--world" : ""}${focusList ? " focus-rail" : ""}${focusList && railExpanded ? " is-open" : ""}${collapsible && railCollapsed ? " is-collapsed" : ""}`}
      style={{
        backgroundColor: "#ffffff",
        borderLeft: "1px solid #e4e2ee",
      }}
    >
      {/* ── iPad ICON STRIP (focus lessons; CSS shows it only ≤1024px). Tapping
       *  the strip — or any icon — slides the full list out as an overlay. ── */}
      {focusList && (
        <div
          className="focus-strip"
          role="button"
          tabIndex={0}
          aria-label="Show all steps"
          onClick={openStrip}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openStrip(); } }}
        >
          <div className="focus-strip__grip" aria-hidden>{railCollapsed ? "‹" : "☰"}</div>
          <div className="focus-strip__icons">
            {lesson.tasks.map((t, i) => {
              const st = (t as { stepType?: string }).stepType;
              const m = STEP_META[st ?? "teach"] ?? STEP_META.teach;
              const done = completed.has(t.id);
              const cur = i === currentIdx;
              const locked = !done && !cur && (lesson as { preview?: string }).preview !== "simulation";
              return (
                <button
                  key={t.id}
                  type="button"
                  title={`Step ${i + 1}: ${t.title}`}
                  aria-current={cur ? "step" : undefined}
                  onClick={(e) => { e.stopPropagation(); openStrip(); }}
                  className={`focus-tile${cur ? " is-cur" : ""}${locked ? " is-lock" : ""}`}
                  style={{ background: locked ? "#c9ccd6" : m.color }}
                >
                  <span aria-hidden>{st ? m.emoji : i + 1}</span>
                  {done && <span className="focus-tile__badge focus-tile__tick" aria-hidden>✓</span>}
                  {locked && <span className="focus-tile__badge focus-tile__lk" aria-hidden>🔒</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Header: project title + progress dots + timeline toggle ─────
       *  The title + chevron region toggles the full step drawer. Each
       *  progress DOT is its own button: hovering shows a hover state +
       *  the step title tooltip, clicking jumps straight to that step.
       *  (Earlier the whole row was one button and the dots were inert
       *  spans, clicking a dot just opened the drawer.) */}
      <div
        // The world rail is 300px wide at tablet sizes: 12 dots at the usual
        // spacing left "Step 5 of 12" cut to "Ste…". Tighter spacing there only.
        className={`h-11 shrink-0 ${worldRail ? "px-3" : "px-4"} flex items-center justify-between ${worldRail ? "gap-2" : "gap-3"} w-full focus-hide-ipad`}
        style={{
          borderBottom: "1px solid #edeaf5",
          background: "#ffffff",
        }}
      >
        <h2 className={`flex-1 min-w-0 text-[13px] font-extrabold truncate ${worldRail ? "" : "pr-2"}`} style={{ color: "#3a3f55" }}>
          Step {currentIdx + 1} <span style={{ color: "#8839ef", fontWeight: 800 }}>of {lesson.tasks.length}</span>
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          {/* Dots, a bare jump-to-step indicator (no container), separate from the CTA. */}
          <div className={`flex items-center ${worldRail ? "gap-1" : "gap-1.5"} pr-1`}>
            {lesson.tasks.map((t, i) => {
              const done = completed.has(t.id);
              const current = i === currentIdx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { if (!current) tryOpen(i); }}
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
                    cursor: current ? "default" : canReach(i) ? "pointer" : "not-allowed",
                  }}
                  onMouseEnter={(e) => { if (!current) e.currentTarget.style.transform = "scale(1.3)"; }}
                  onMouseLeave={(e) => { if (!current) e.currentTarget.style.transform = "scale(1)"; }}
                  title={`Step ${i + 1}: ${t.title}${done ? " ✓" : ""}${current ? ", you are here" : ""}`}
                  aria-label={`Step ${i + 1}: ${t.title}`}
                  aria-current={current ? "step" : undefined}
                />
              );
            })}
          </div>
          {/* Manual collapse → icon strip (opt-in via railCollapsible). The strip's
              grip expands it back. Hidden once collapsed (the header hides with it). */}
          {collapsible && (
            <button type="button" onClick={() => setRailCollapsed(true)} title="Collapse the steps" aria-label="Collapse the steps" className="rounded-lg press-bounce shrink-0" style={{ width: 26, height: 26, display: "grid", placeItems: "center", background: "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef", fontSize: 15, lineHeight: 1, cursor: "pointer" }}>›</button>
          )}
          {/* Separate arrow CTA, opens/closes the whole-lesson list in the body. */}
          <button
            type="button"
            onClick={() => setTimelineOpen((v) => !v)}
            aria-expanded={timelineOpen}
            aria-label={timelineOpen ? "Hide all steps" : "Show all steps"}
            title={timelineOpen ? "Hide all steps" : "Show all steps"}
            className="w-8 h-8 rounded-lg flex items-center justify-center press-bounce transition-colors"
            style={{ background: timelineOpen ? "#ede9fe" : "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef", display: focusList ? "none" : undefined }}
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
      {currentTask && !isTeach && !timelineOpen && !focusList && lesson.stage !== "pizza" && (
        <div
          className="px-4 py-3 shrink-0"
          style={{ background: "#fff", borderBottom: "1px solid #eef1f6" }}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h3 className="min-w-0 text-[14px] font-extrabold leading-tight" style={{ color: "#3a3f55", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "break-word" }}>
              {currentTask.title}
            </h3>
            <span className="shrink-0 flex items-center gap-1.5">
              {/* a teacher on a Studio step: the step list with its brief is not on screen here, so this step's card
                  opens over the rail from a 🎓 beside Learn (teacher only, this step only) */}
              {teacherBrief && teacherBriefOf(currentTask) ? (
                <StudioBriefPeek task={currentTask} index={currentIdx} done={completed.has(currentTask.id)}
                  noXp={(lesson as { preview?: string }).preview === "simulation"} brief={teacherBriefOf(currentTask)!} />
              ) : null}
              <button
                type="button"
                onClick={() => onOpenConcept(currentTask)}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-extrabold press-bounce"
                style={{ background: "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef" }}
              >
                📚 Learn
              </button>
            </span>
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

      {/* ── Stage, full-bleed game viewport (maze / teach prompt).
       *  Step title + instruction sit ABOVE; dock below. ── */}
      <div
        className={`relative flex-1 min-h-0 focus-hide-ipad ${["maze", "sink", "pizza", "candy", "tower", "bridge", "coord", "shootout", "workshop", "archery", "probability", "linear", "doodle", "world", "yard"].includes((currentTask?.stageType ?? lesson.stage) ?? "") || lesson.stage === "pizza" || lesson.stage === "candy" || lesson.stage === "tower" || lesson.stage === "bridge" || lesson.stage === "coord" || lesson.stage === "probability" || lesson.stage === "linear" ? "" : "flex items-center justify-center p-4"}`}
        style={{ background: "#ffffff" }}
      >
        <Suspense fallback={<div className="w-full h-full" style={{ background: "#fff" }} />}>
        {(() => {
          // Per-task stage override > lesson default. Scavenge and Maze
          // share the same imperative ref shape (MazeStageRef), so the
          // parent's mazeStageRef wires either one for AppLabRun handlers.
          const activeStageType = currentTask?.stageType ?? lesson.stage;
          // An activity holding the rail (lib/railLive) shows its live part here, and only while it is on
          // screen: the step list is back the moment it unmounts. The opened step list still wins.
          if (railClaimed && !timelineOpen) return <div ref={setRailHost} data-rail-live="" className="w-full h-full" />;
          // FOCUS layout: the rail is ALWAYS the step list. No ambient stage,
          // no per-step scene — the child's attention is the center (slides +
          // canvas). This short-circuits every stage branch below for the
          // opted-in project only.
          if (focusList) {
            return (
              <div className="w-full h-full overflow-y-auto p-3 space-y-2.5 thin-scroll" style={{ background: "#fff" }}>
                {tocItems()}
              </div>
            );
          }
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
            // Tiny's Candy Shop: keep the calm shop alive in the rail on teach steps.
            if (lesson.stage === "candy") {
              return <CandyStage config={{ ambient: true, customer: (currentTask.stageConfig as CandyConfig | undefined)?.customer, target: (currentTask.stageConfig as CandyConfig | undefined)?.target, served: candyServed(lesson.tasks, won), totalOrders: candyOrdersTotal(lesson.tasks), reaction: won.has(currentTask.id) ? "cheer" : "idle" }} />;
            }
            // Maya's Tower Crew: keep the living construction site alive in the rail on teach steps.
            if (lesson.stage === "tower") {
              return <TowerRail config={{ target: (currentTask.stageConfig as TowerStageConfig | undefined)?.target, served: towerServed(lesson.tasks, won), totalOrders: towerOrdersTotal(lesson.tasks), reaction: won.has(currentTask.id) ? "cheer" : "idle", builderName: (currentTask.stageConfig as TowerStageConfig | undefined)?.builderName }} />;
            }
            // Bridge-Builder: keep the calm gorge alive in the rail on teach steps.
            if (lesson.stage === "bridge") {
              return <BridgeStage config={{ scene: "ambient" }} />;
            }
            // Coordinate city map: keep the calm map alive in the rail on teach steps.
            if (lesson.stage === "coord") {
              return <CoordStage config={{ scene: "ambient" }} />;
            }
            // Other lessons: no game on a teach step, the beats play BIG in the
            // center panel. Fill the rail with the whole-lesson list.
            return (
              <div className="w-full h-full overflow-y-auto p-3 space-y-2.5 thin-scroll" style={{ background: "#fff" }}>
                {tocItems()}
              </div>
            );
          }
          // Teach the Machine: a `doodle` step puts the bench in the CENTRE (the
          // Studio tab), exactly as Lessons 1-6 do, so the rail's job here is
          // the same as on a teach step — be the map of the lesson. Without
          // this branch the Lesson 10 teaching step fell through to the
          // terminal fallback below and showed a child at the Doodle Expo
          // "🚀 MISSION COMPLETE · Robo is HOME!", from a different lesson.
          if (activeStageType === "doodle") {
            return (
              <div className="w-full h-full overflow-y-auto p-3 space-y-2.5 thin-scroll" style={{ background: "#fff" }}>
                {tocItems()}
              </div>
            );
          }
          if (!currentTask?.stageConfig) return renderFinaleCard();
          if (activeStageType === "trainer") {
            // Trainer (AI Studio): the rail is HATCH'S MIND — the one lesson
            // whose progress IS a growing memory shows that memory. Everything
            // here binds to what the child actually built: the shelf holds
            // the cards THEY drew (whole module, via blipCarry), the ladder
            // holds their real best tray scores, the socket charges toward
            // this lesson's badge. The candy-shop rule (scenery bound to
            // lesson-wide progress) applied to a machine made of memories.
            const jobs = lesson.tasks.filter((t) => t.stageType === "trainer" && !!t.stageConfig);
            const jobsDone = jobs.filter((t) => won.has(t.id)).length;
            const cheering = won.has(currentTask.id);
            const allRows = useStore.getState().projects;
            const carrySlots = useStore.getState().blipCarry;
            const mindCards = resolveBlipCards(lesson.id, ps?.aiStudioDrawings, allRows, carrySlots) ?? [];
            const lessonClasses: { id: string; label: string; emoji: string }[] =
              ((jobs[0]?.stageConfig as { classes?: { id: string; label: string; emoji: string }[] } | undefined)?.classes ?? []);
            const classIds = new Set(lessonClasses.map((c) => c.id));
            const elsewhere = mindCards.filter((c) => !classIds.has(c.classId)).length;
            const ladder = jobs.map((t) => {
              const cfg = t.stageConfig as { tray?: string } | undefined;
              const size = cfg?.tray ? (getPack(cfg.tray)?.cards.length ?? null) : null;
              // rows saved before trainerLast existed fall back to their best
              const best = ps?.trainerBest?.[t.id] ?? null;
              return { id: t.id, title: t.title, size, best, last: ps?.trainerLast?.[t.id] ?? best };
            }).filter((r) => r.size !== null);
            const badge = (lesson as { badge?: string }).badge ?? "The Eye";
            /* THE TAKE-HOME CARD -> THE CONFUSION REPORT. Every tray run logs
             * which cards were misread and what they were misread AS
             * (store.trainerMisses, written by the bench). Mid-module the card
             * shows THIS lesson's hardest card; on the last lesson it pools
             * every lesson's ledger on this device into the ship-day report:
             * the cards Hatch still gets wrong, most-missed first. */
            const isShipDay = lesson.id === BLIP_LESSON_IDS[BLIP_LESSON_IDS.length - 1];
            /* Pooled from this device's rows AND the carry (the sibling rows
             * loadBlipCarry fetched), because on a shared classroom iPad most
             * of the module was played somewhere else. Per card the larger
             * count wins, so a lesson seen both ways is never counted twice. */
            const byCard: Record<string, { n: number; gotEmoji: string; expEmoji: string }> = {};
            const pool = (pid: string, misses: Record<string, { n: number; gotEmoji: string; expEmoji: string }> | undefined) => {
              if (!pid.startsWith("blip-") || !misses) return;
              if (!isShipDay && pid !== lesson.id) return;
              for (const [cardId, m] of Object.entries(misses)) {
                if (!byCard[cardId] || m.n > byCard[cardId].n) byCard[cardId] = m;
              }
            };
            for (const [pid, row] of Object.entries(allRows)) pool(pid, row.trainerMisses);
            for (const [pid, slots] of Object.entries(carrySlots)) pool(pid, slots?.trainerMisses);
            const missPool = Object.entries(byCard).map(([cardId, m]) => ({ cardId, ...m }));
            missPool.sort((a, b) => b.n - a.n);
            const missCardPixels = (cardId: string) => {
              for (const pack of Object.values(PACKS)) {
                const card = pack.cards.find((c) => c.id === cardId);
                if (card) return rasterize(card.doodle);
              }
              return null;
            };
            const hardest = missPool.slice(0, isShipDay ? 3 : 1)
              .map((m) => ({ ...m, pixels: missCardPixels(m.cardId) }))
              .filter((m) => m.pixels !== null);
            const bestOfLadder = ladder.filter((r) => r.best !== null);
            /* Mid-module this is a ticket stub at the bottom of the rail; on
             * ship day the report IS the artifact, so it renders first — the
             * bottom of a scrolling rail is where L6's win banner went to die. */
            const takeHome = (hardest.length > 0 || bestOfLadder.length > 0) ? (
              <div className="w-full rounded-2xl px-3 py-2.5 flex flex-col gap-1.5" style={{ background: "#fff", border: `1.5px solid ${isShipDay ? "#f6d5d5" : "#ddd4f0"}` }}>
                <div className="text-[11px] font-black uppercase tracking-[0.1em] text-left" style={{ color: isShipDay ? "#c02626" : "#8839ef" }}>
                  {isShipDay ? `🕵️ Where ${blipName} gets confused` : `🎟️ My ${blipName} card`}
                </div>
                {!isShipDay && bestOfLadder.length > 0 && (
                  <div className="text-[12px] font-bold text-left" style={{ color: "#6f688c" }}>
                    {mindCards.length} card{mindCards.length === 1 ? "" : "s"} drawn by me · best{" "}
                    {Math.max(...bestOfLadder.map((r) => r.best ?? 0))}/{bestOfLadder[0].size}
                  </div>
                )}
                {hardest.length === 0 ? (
                  <div className="text-[12px] font-bold text-left" style={{ color: "#9b93b5" }}>
                    No confusions caught yet. Run the tray to find them.
                  </div>
                ) : hardest.map((m) => (
                  <div key={m.cardId} className="flex items-center gap-2">
                    <PixelThumb pixels={m.pixels!} size={34} ring="#f3a1a1" alt={`a card ${blipName} gets wrong`} />
                    <span className="text-[12px] font-bold text-left" style={{ color: "#6f688c" }}>
                      says {m.gotEmoji}, it is {m.expEmoji} · missed {m.n}×
                    </span>
                  </div>
                ))}
              </div>
            ) : null;
            return (
              <div className="w-full h-full flex flex-col min-h-0 overflow-y-auto thin-scroll">
              <div
                className="w-full max-w-[420px] mx-auto rounded-3xl overflow-hidden relative flex flex-col items-center gap-3 px-4 py-4 text-center shrink-0"
                style={{ background: "linear-gradient(180deg, #f7f4ff 0%, #ece6fa 100%)", border: "1.5px solid #ddd4f0" }}
              >
                {/* the SAME face as the bench — one Hatch, not a drifting fork */}
                <BlipFace verdict={null} classes={[]} trained={jobsDone > 0} thinking={false} happy={cheering} idle />
                <div className="text-[14.5px] font-extrabold" style={{ color: "#38324f" }}>
                  {cheering ? "Nice work, Trainer!" : jobsDone ? `${blipName} is learning` : `${blipName} is brand new`}
                </div>

                {isShipDay && takeHome}

                {/* HATCH'S MEMORY — the cards the child drew, whole module */}
                <div className="w-full rounded-2xl px-3 py-2.5 flex flex-col gap-1.5" style={{ background: "#fff", border: "1.5px solid #ddd4f0" }}>
                  <div className="text-[11px] font-black uppercase tracking-[0.1em] text-left" style={{ color: "#8839ef" }}>
                    🧠 What {blipName} remembers <span style={{ whiteSpace: "nowrap" }}>· drawn by YOU</span>
                  </div>
                  {mindCards.length === 0 ? (
                    <div className="text-[12px] font-bold text-left" style={{ color: "#9b93b5", border: "1.5px dashed #ddd4f0", borderRadius: 10, padding: "8px 10px" }}>
                      Nothing yet. Cards you draw in the Lab live here, for the whole module.
                    </div>
                  ) : (
                    <>
                      {lessonClasses.map((c) => {
                        const mine = mindCards.filter((k) => k.classId === c.id);
                        return (
                          <div key={c.id} className="flex items-center gap-1.5">
                            <span className="text-[15px] w-6 text-left" aria-hidden>{c.emoji}</span>
                            {mine.length === 0 ? (
                              <span className="text-[11px] font-bold" style={{ color: "#b3abcb" }}>none yet</span>
                            ) : (
                              <>
                                {mine.slice(-5).map((k, i) => (
                                  <PixelThumb key={i} pixels={unpackPixels(k.b64)} size={26} ring="#22c55e" alt={`a ${c.label} card you drew`} />
                                ))}
                                <span className="text-[11px] font-black" style={{ color: "#6f688c" }}>×{mine.length}</span>
                              </>
                            )}
                          </div>
                        );
                      })}
                      {elsewhere > 0 && (
                        <div className="text-[10.5px] font-bold text-left" style={{ color: "#9b93b5" }}>
                          +{elsewhere} from earlier lessons
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* THE SCORE LADDER — real best tray scores, this lesson */}
                {ladder.length > 0 && (
                  <div className="w-full rounded-2xl px-3 py-2.5 flex flex-col gap-1" style={{ background: "#fff", border: "1.5px solid #ddd4f0" }}>
                    <div className="text-[11px] font-black uppercase tracking-[0.1em] text-left" style={{ color: "#8839ef" }}>
                      📈 Latest tray scores
                    </div>
                    <div className="flex items-end gap-2 justify-center" style={{ minHeight: 56 }}>
                      {ladder.map((r) => {
                        const run = r.last !== null;
                        const frac = run && r.size ? (r.last ?? 0) / r.size : 0;
                        const bestFrac = r.best !== null && r.size ? r.best / r.size : 0;
                        const dropped = run && r.best !== null && (r.last ?? 0) < r.best;
                        return (
                          <div key={r.id} className="flex flex-col items-center gap-0.5" title={dropped ? `${r.title}: now ${r.last}/${r.size}, best ${r.best}/${r.size}` : r.title}>
                            <div style={{ position: "relative", width: 22, height: 44, borderRadius: 6, background: "#f0ecfa", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
                              <div style={{ width: "100%", height: `${Math.max(run ? 8 : 0, Math.round(frac * 100))}%`, background: frac >= 1 ? "linear-gradient(180deg,#ffd166,#e8b93a)" : "linear-gradient(180deg,#a56bff,#8839ef)", transition: "height 300ms ease" }} />
                              {/* the high-water mark: where this step once stood, so a poisoned run reads as a drop */}
                              {dropped && <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: `calc(${Math.round(bestFrac * 100)}% - 2px)`, height: 2, background: "#e8b93a" }} />}
                            </div>
                            <span className="text-[9.5px] font-black tabular-nums" style={{ color: run ? "#6f688c" : "#c9c2de" }}>
                              {run ? `${r.last}/${r.size}` : "·"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* THE BADGE SOCKET — this lesson's badge, charging */}
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex items-center gap-1.5">
                    {jobs.map((t, i) => (
                      <span key={t.id} title={t.title} style={{ width: 13, height: 13, borderRadius: 999, background: i < jobsDone ? "#8839ef" : "#dcd4ef", boxShadow: i < jobsDone ? "0 0 8px rgba(136,57,239,0.5)" : "none" }} />
                    ))}
                  </div>
                  <div className="text-[11.5px] font-bold uppercase tracking-[0.12em]" style={{ color: "#9b93b5" }}>
                    Badge: {badge} · {jobsDone} of {jobs.length}
                  </div>
                </div>

                {!isShipDay && takeHome}
              </div>
              </div>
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
          if (activeStageType === "candy") {
            // Tiny's Candy Shop: the interactive trays live on the big CENTRE
            // stage (ProjectWorkspacePage); the rail runs the calm shop alongside.
            return <CandyStage key={`story-${currentTask.id}`} config={{ ambient: true, customer: (currentTask.stageConfig as CandyConfig | undefined)?.customer, target: (currentTask.stageConfig as CandyConfig | undefined)?.target, served: candyServed(lesson.tasks, won), totalOrders: candyOrdersTotal(lesson.tasks), reaction: won.has(currentTask.id) ? "cheer" : "idle" }} />;
          }
          if (activeStageType === "tower") {
            // Maya's Tower Crew: the interactive crane lives on the big CENTRE
            // stage (ProjectWorkspacePage); the rail runs the living site alongside.
            return <TowerRail key={`story-${currentTask.id}`} config={{ target: (currentTask.stageConfig as TowerStageConfig | undefined)?.target, served: towerServed(lesson.tasks, won), totalOrders: towerOrdersTotal(lesson.tasks), reaction: won.has(currentTask.id) ? "cheer" : "idle", builderName: (currentTask.stageConfig as TowerStageConfig | undefined)?.builderName }} />;
          }
          if (activeStageType === "bridge") {
            // Bridge-Builder: the interactive plank board lives on the big CENTRE
            // stage (ProjectWorkspacePage); the rail runs the calm gorge alongside.
            return <BridgeStage key={`story-${currentTask.id}`} config={{ scene: "ambient" }} />;
          }
          if (activeStageType === "coord") {
            // Coordinate city map: the interactive grid lives on the big CENTRE
            // stage (ProjectWorkspacePage); the rail runs the calm map alongside.
            return <CoordStage key={`story-${currentTask.id}`} config={{ scene: "ambient" }} />;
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
          if (activeStageType === "world") {
            // Teach the Machine L7-L10 — the doodle pad + human-check gate + the
            // world the child's blocks open. Same arrangement Hawkeye and World
            // Cup use: the STAGE is the right rail and BlockLab owns the whole
            // centre. These lessons used to set `stageInPanel`, which put the
            // stage inside the BlockLab column instead — that left the column
            // 536px wide at 1280, and the `when a checked drawing is` hat block
            // is 388px on its own, so a child could not assemble three blocks.
            return (
              <div className="absolute inset-0">
                <WorldStage
                  key={currentTask.id}
                  ref={mazeStageRef}
                  config={currentTask.stageConfig as unknown as WorldConfig}
                  projectId={lesson.id}
                  taskId={currentTask.id}
                />
              </div>
            );
          }
          if (activeStageType === "yard") {
            // Teach the Machine's code steps: the child's program runs over drawings they already made, here in
            // the rail (the Sorting Yard); BlockLab owns the centre, like the world steps above.
            return (
              <div className="absolute inset-0">
                <YardStage
                  key={currentTask.id}
                  ref={mazeStageRef}
                  config={currentTask.stageConfig as unknown as YardConfig}
                  projectId={lesson.id}
                  taskId={currentTask.id}
                />
              </div>
            );
          }
          // Reaching here means the step HAS an activity the rail does not host.
          // That used to render Robo's finale — a wrong, confident screen for a
          // lesson that has nothing to do with Robo, and silent, because the
          // stage list above is hand-maintained (CLAUDE.md §7). The lesson map
          // is the honest answer, and DEV says so out loud.
          if (import.meta.env.DEV) console.warn(`[SproutSidebar] no rail for stageType "${activeStageType}", showing the step list`);
          return (
            <div className="w-full h-full overflow-y-auto p-3 space-y-2.5 thin-scroll" style={{ background: "#fff" }}>
              {tocItems()}
            </div>
          );
        })()}
        </Suspense>
      </div>

      {/* a locked step was tapped: why, and where to go (strict order) */}
      {lockNote ? (
        <button type="button" role="status" data-testid="rail-lock-note" onClick={() => { onSelectTask(lockNote.id); setLockNote(null); }}
          className="mx-3 mb-2 shrink-0 flex items-center justify-center rounded-xl font-bold" style={{ gap: 8, padding: "8px 12px", fontSize: 13, color: "#92400e", background: "#FFFBEB", border: "1px solid #FDE68A" }}>
          <span aria-hidden>🔒</span><span>Finish “{lockNote.title}” first</span>
        </button>
      ) : null}

      {/* ── Nav arrows + "I did it!" ────────────────────────────────── */}
      {currentTask && (
        <div
          className="sprout-rail__chrome px-4 flex items-center gap-2 shrink-0 focus-hide-ipad"
          // Height = --bottom-nav-h (see RAIL_NAV_STYLE). Was `py-5`, which
          // flexed 85–90px with the step's center content.
          style={RAIL_NAV_STYLE}
        >
          <RailNavArrow dir="prev" target={prevTask} onSelect={onSelectTask} />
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
              className="flex-1 py-2.5 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2"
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
            // "Run your program first" is Blockly language, and the maths stages
            // have no program to run — the child plays the board directly. On
            // pizza, candy, tower, bridge and probability it told them to do
            // something the lesson never asks for.
            const directPlay = ["pizza", "candy", "tower", "bridge", "coord", "probability", "linear", "trainer", "doodle"].includes(currentTask.stageType ?? "");
            // A trainer step has no program and no Run button, so the generic
            // "Run your program first" sent children hunting for a control
            // that does not exist on this board.
            // The lock has to name the thing the child has NOT done. One label
            // per stageType was too blunt: a `doodle` step said "Finish the
            // drawing first" on the Lesson 1 prediction demo and the Lesson 3
            // evidence card, neither of which has a drawing to make, and on the
            // Lesson 4 probe step where the real blocker was "1 of 2 tests run".
            // The doodle and world stages each run several modes; the mode is
            // what the child is actually being asked for.
            const mode = (currentTask.stageConfig as { mode?: string } | undefined)?.mode;
            const doodleLocked: Record<string, string> = {
              demo: "Try all the drawings first",
              learn: "Finish the drawing first",
              test: "Finish the tests first",
              evidence: "Keep one try first",
              compare: "Finish before and after first",
              audit: "Finish checking your tray first",
            };
            const worldLocked: Record<string, string> = {
              check: "Check your code first",
              // Not "a REAL drawing": in Lessons 8-10 the drawing legitimately
              // comes from the visitor's sheet, and calling that unreal told the
              // child the thing they had just correctly done did not count. What
              // the step is waiting for is a CHECKED one.
              live: "Check a drawing first",
            };
            const lockedLabel = (lesson as { preview?: string }).preview === "simulation" && currentTask.stageType === "trainer"
              ? "Simulation never finishes this step"
              : currentTask.stageType === "trainer"
              ? "Finish the training first"
              : currentTask.stageType === "doodle" ? (doodleLocked[mode ?? ""] ?? "Finish the activity first")
              : currentTask.stageType === "world" ? (worldLocked[mode ?? ""] ?? "Run your program first")
              : directPlay ? "Finish the activity first" : "Run your program first";
            // Earned credit remains historical; revised work must still be complete.
            // A My Hatch board (trainer + stageConfig.owned) reports live validity
            // through the same channel; legacy trainer steps never report, so
            // they keep the old earned-credit behaviour.
            const currentDoodleValid = (currentTask.stageType === "doodle" || currentTask.stageType === "trainer") && doodleValidity?.taskId === currentTask.id
              ? doodleValidity.valid : true;
            // A simulation preview (M8 batch 8.1) records no win or completion,
            // so the door follows the board's own validity alone.
            const previewSim = (lesson as { preview?: string }).preview === "simulation";
            // A Studio board (Teach the Machine, stageConfig.mode "activity"): ONE primary call at a time (Suneet
            // 2026-11-15). While this visit's board is unfinished, its own button (the TV's) is the call and this
            // stays locked, even on a step finished before (the ← → arrows still move freely); it turns into the
            // green Next only when THIS attempt is done (wonHere: the stage reports a win for this visit only).
            const studioBoard = currentTask.stageType === "doodle" && mode === "activity";
            const canProceed = studioBoard
              ? (previewSim || wonHere) && !quizOpen && currentDoodleValid
              : (previewSim || isDone || !requiresWin || wonHere) && !quizOpen && currentDoodleValid;
            if (!canProceed && currentTask.stageType === "yard") {
              // the Sorting Yard has ONE voice, BlockLab's hint: no "Finish the activity first" text here, the → just
              // stays dim until the win (every other stage keeps its locked label)
              return (
                <button type="button" disabled aria-disabled aria-label="Next (after your program wins)" data-testid="yard-next-dim"
                  className="flex-1 py-2.5 rounded-full font-extrabold text-[18px] inline-flex items-center justify-center" style={RAIL_LOCKED_PILL_STYLE}>
                  <span aria-hidden>→</span>
                </button>
              );
            }
            if (!canProceed) {
              return (
                <button
                  type="button"
                  disabled
                  aria-disabled
                  title={currentTask.stageType === "trainer"
                    ? "Finish the training on the board first."
                    : currentTask.stageType === "doodle" || currentTask.stageType === "world" ? `${lockedLabel}.`
                    : directPlay ? "Finish the activity on the right first." : "Run your program and reach the goal first."}
                  className="flex-1 py-2.5 rounded-full font-extrabold text-[14px] inline-flex items-center justify-center gap-2"
                  style={RAIL_LOCKED_PILL_STYLE}
                >
                  <span aria-hidden>🔒</span><span>{quizOpen ? "Answer every question first" : lockedLabel}</span>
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
                  className="flex-1 py-2.5 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-all"
                  style={isDone
                    ? RAIL_DONE_PILL_STYLE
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
                className="group flex-1 py-2.5 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-shadow"
                style={RAIL_DONE_PILL_STYLE}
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
                className="flex-1 py-2.5 rounded-full font-extrabold text-[14px] press-bounce inline-flex items-center justify-center gap-2 transition-all"
                style={{ background: "#10b981", color: "#fff", boxShadow: "0 4px 0 #0a8f5f" }}
              >
                <span>I did it! 🎉</span>
              </button>
            );
          })()}
          <RailNavArrow dir="next" target={nextTask && canReach(currentIdx + 1) ? nextTask : null} onSelect={onSelectTask}
            lockedTitle={nextTask && !canReach(currentIdx + 1) ? "Finish this step first" : undefined} />
        </div>
      )}

      {/* ── iPad overlay: the full step list slides out from the right over a
       *  scrim (focus lessons; CSS shows it only ≤1024px, when .is-open). Tap a
       *  step, the ✕, or the scrim to tuck it back to the strip. ── */}
      {focusList && (
        <>
          <div className="focus-scrim" aria-hidden onClick={() => setRailExpanded(false)} />
          <div className="focus-sheet" role="dialog" aria-label="All steps" aria-modal="true">
            <div className="focus-sheet__head">
              <h3>Step {currentIdx + 1} <span>of {lesson.tasks.length}</span></h3>
              <button type="button" className="focus-sheet__close" aria-label="Close steps" onClick={() => setRailExpanded(false)}>✕</button>
            </div>
            <div className="focus-sheet__list">
              {tocItems(() => setRailExpanded(false))}
            </div>
          </div>
        </>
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
