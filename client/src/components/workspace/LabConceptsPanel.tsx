import { useState, useEffect, useLayoutEffect, useRef, useContext } from "react";
import { QuizLookContext } from "@/components/concepts/quizLook";
import { useStore } from "@/store";
import type { LessonTaskTheory, LessonTaskQuiz } from "./LessonSidebar";
import { categoryMeta, completedTaskIdSet, conceptProgress, getConcept } from "@/lib/concepts";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";
import {
  ConceptGraphic,
  SequencingGraphic,
  ExhaustingStackGraphic,
  LoopsGraphic,
  DecisionsGraphic,
} from "@/components/concepts/ConceptGraphic";
import { ConceptBeatsPlayer, QuestionPanel, type BeatsProgress, type BeatSegmentState } from "@/components/concepts/ConceptBeats";
import { ActivityTitleContext, type ActivityHeading } from "@/components/concepts/ActivityFrame";
import { TeacherKeyCard, TeacherKeyQuizAnswer, IconKey } from "@/components/workspace/TeacherKeyCard";
// Learning-page (scrollable elder-kid doc) pieces: the fence-capable doc
// renderer, the inline animated scene registry, the shared caption context,
// and the reused MCQ end-check persistence/telemetry.
import { Markdown as DocMarkdown } from "@/lib/markdown";
import { PLANNER_SCENES } from "@/components/concepts/scenes/plannerScenes";
import { COMIC_SCENES } from "@/components/concepts/scenes/comicScenes";
import { BeatCaptionContext } from "@/components/concepts/scenes/tinyScenes";
import { ALL_DIAGRAMS } from "@/components/concepts/diagramRegistry";
import { FIGURE_VIEWBOXES, type FigureBox } from "@/components/concepts/figureViewBoxes";
import { quizKey, getQuizAnswer, saveQuizAnswer } from "@/lib/quizProgress";
import { taskRevisionOf } from "@/lib/taskRevision";
import { apiPlayEvent } from "@/lib/api";
import { isStudentSession } from "@/lib/studentSession";
import { XP_AWARDS } from "@/lib/profile";

/** Scenes available to a learning-page `theory.scene`. Merged directly from the
 *  exported per-project registries (the merged `SCENES` in ConceptBeats is not
 *  exported). Add a registry here when a new project authors learning pages. */
const LEARNING_SCENES: Record<string, React.ComponentType> = { ...PLANNER_SCENES, ...COMIC_SCENES };

// Scenes are authored to a fixed pixel size (they fill h-full/w-full of a
// design-sized parent). Rendering them at native size in a smaller box CLIPS
// them (the bug that made scenes look "broken across widths"). SceneFit gives
// the scene a fixed DESIGN box and SCALES that box to the available width via a
// ResizeObserver — so the whole diagram shrinks to fit and never clips, at any
// panel width. Mirrors the beats path's useFitBox/contentScale approach.
// Landscape design box: scenes are redrawn wide (a hero figure band, not a
// portrait thumbnail). At a ~720px figure the scale is ~1.06 → scenes render at
// authored size or slightly UP, never shrunk into illegibility.
const SCENE_DESIGN_W = 680;
const SCENE_DESIGN_H = 320;
function SceneFit({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 4) setW(Math.round(r.width));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = w ? w / SCENE_DESIGN_W : 1;
  return (
    <div
      ref={ref}
      style={{ width: "100%", aspectRatio: `${SCENE_DESIGN_W} / ${SCENE_DESIGN_H}`, position: "relative", overflow: "hidden" }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: SCENE_DESIGN_W,
          height: SCENE_DESIGN_H,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * FigureFit — SceneFit's rule, applied to a figure that knows its OWN size.
 *
 * SceneFit scales a FIXED 680x320 design box, which is right for comic and
 * planner scenes: they are authored to fill it (`w-full h-full`). A coded
 * diagram is not. Its `Frame` renders at an authored pixel width (~500-543px)
 * with `max-width:100%`, so inside a 680-wide box it sat at natural size in the
 * top-left corner: measured live at 76% of the band's width and ~72% of its
 * height, with 168px of dead space pinned to the right, on all 31 figures.
 *
 * So measure the child instead of assuming it. The figure scales to the band's
 * full width and the band takes the figure's real height — no dead space, and
 * the diagrams' small captions come up with it, which is the point at this
 * reading age.
 */
function FigureFit({ box, children }: { box?: FigureBox; children: React.ReactNode }) {
  const outer = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState<{ scale: number; h: number }>({ scale: 1, h: 0 });

  // Apply the GENERATED tight viewBox. A constant from the build, set in a
  // layout effect (before paint), so there is nothing to race: no font timing,
  // no animation frame, no reflow under the child's eyes, and the same figure
  // in every engine. The previous version measured the drawing in the child's
  // browser and re-cropped twice; it read on-screen boxes that MOVE with the
  // diagrams' entrance animations, so the crop depended on which frame it
  // caught — and it was only ever checked in Chromium.
  useLayoutEffect(() => {
    const svg = inner.current?.querySelector("svg");
    if (!box || !(svg instanceof SVGSVGElement)) return;
    svg.setAttribute("viewBox", box.viewBox);
    // The diagrams' own Frame sets aspect-ratio on the wrapper; leaving it stale
    // letterboxes the newly-tight viewBox back into the old, looser shape.
    const frame = svg.parentElement;
    if (frame instanceof HTMLElement) frame.style.aspectRatio = box.aspect;
  }, [box]);

  // Scale the figure up to the band's width. Reads only the element's own
  // untransformed size, which the constant above fully determines — so this is
  // a layout fit, not a measurement of the drawing.
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const avail = o.getBoundingClientRect().width;
      const nw = i.offsetWidth, nh = i.offsetHeight;
      if (avail > 4 && nw > 4) setFit({ scale: avail / nw, h: nh * (avail / nw) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [children, box]);

  return (
    <div ref={outer} style={{ width: "100%", height: fit.h || undefined, position: "relative", overflow: "hidden" }}>
      <div ref={inner} style={{ position: "absolute", top: 0, left: 0, transform: `scale(${fit.scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}

/** Graphic ids that use the wide/below-the-text layout (vs. the compact
 *  right-floated one). Diagrams that need the full row to read. */
const WIDE_GRAPHICS = ["sequencing", "exhausting-stack", "loops", "decisions"];

/**
 * In-tab replacement for TheoryPopup / QuizModal. Renders inside the top
 * panel area when the LabConcepts tab is active. Same content as the legacy
 * modals but without the full-screen overlay, student keeps their code +
 * files visible underneath via the tab strip.
 */
export type LabConceptsContent =
  | { kind: "theory"; theory: LessonTaskTheory; conceptIds?: string[]; introducesConcept?: string; projectId: string; taskId: string; buildStep?: boolean; goal?: string; onBuild?: () => void; buildWhere?: "studio" | "lab" }
  | { kind: "quiz";   quiz: LessonTaskQuiz; conceptIds?: string[]; projectId: string; taskId: string; onCompleted?: () => void }
  | { kind: "video";  title: string; videoUrl: string; projectId: string; taskId: string; poster?: string }
  | { kind: "activity"; activityType: "puzzle" | "draw" | "create"; title: string; instructions?: string; projectId: string; taskId: string }
  | null;

export type TeacherKeyContent = { quiz?: TeacherKeyQuizAnswer[]; teaches?: string };

/** The 🗝️ button + its popover, for the teaching/check screen. */
function TeacherKeyButton({ teacherKey }: { teacherKey?: TeacherKeyContent }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Teacher key"
        title="Teacher key"
        className="tk-key w-9 h-9 rounded-full inline-flex items-center justify-center"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <IconKey size={17} weight={1.9} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-[24rem] max-w-[80vw] rounded-2xl p-3 text-left z-30"
          style={{ background: "var(--ctp-base)", border: "1px solid color-mix(in srgb, var(--ctp-mauve) 40%, transparent)", boxShadow: "0 16px 36px rgba(0,0,0,0.18)" }}
        >
          <div className="text-[13px] font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>Teacher key</div>
          <TeacherKeyCard quiz={teacherKey?.quiz} teaches={teacherKey?.teaches} />
          <div className="flex items-center justify-end mt-1">
            <button onClick={() => setOpen(false)} className="text-[12px] font-extrabold" style={{ color: "var(--ctp-overlay1)" }}>Got it</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function LabConceptsPanel({
  content,
  teacherKey,
  teacherKeyAllowed = false,
  immersive = false,
  onPrev,
  onNext,
  position,
  onPlayVideo,
  onClose,
  onLetsTry,
  finishLabel,
  showFinish = false,
  showNarration = false,
  mentor,
  requireAllAnswers,
  slideDensity,
  earnedConceptIds,
  checkGate = false,
  notice,
}: {
  content: LabConceptsContent;
  /** A message for the slide player's verdict strip (see ConceptBeatsPlayer). */
  notice?: { id: number; text: string } | null;
  /** The project's quickCheck is "gate": a learning page's forward controls
   *  lock until its check is cleared. See schema.ts quickCheck. */
  checkGate?: boolean;
  /** Facilitator-only key for THIS step: the quiz answers (derived from the
   *  step's own question beats) + the one-line idea. Never shown to a child. */
  teacherKey?: TeacherKeyContent;
  teacherKeyAllowed?: boolean;
  /** Immersive layout: full-bleed board with the title + step-nav overlaid. */
  immersive?: boolean;
  /** When provided, replaces the Close button with [<] / [>] arrows that
   *  jump between consecutive theory/quiz tasks in the lesson. */
  onPrev?: () => void;
  onNext?: () => void;
  /** "3 of 8" caption above the arrows. */
  position?: { index: number; total: number };
  /** When a theory has an attached videoUrl, the "▶ Watch …" button
   *  inside calls this to swap the panel over to video playback. */
  onPlayVideo?: (url: string, title: string) => void;
  /** Clears the LabConcepts content back to the empty state. Currently
   *  only wired into the video player's close button. */
  onClose?: () => void;
  /** Beats slides: finish button on the final beat → advance the step. */
  onLetsTry?: () => void;
  /** Label for that finish button, "Let's try! →" vs "Next →" vs "Finish →". */
  finishLabel?: string;
  /** codeLab only: render a primary forward button in the PROSE theory branch
   *  (which otherwise has no forward affordance — the blocker on read steps). */
  showFinish?: boolean;
  /** codeLab only: beats display their `say` narration as on-screen story text. */
  showNarration?: boolean;
  /** The lesson's mentor (project `mentor`): shows each slide's `say` in the band. */
  mentor?: { name: string; image: string };
  /** strictOrder lessons: the last slide's finish waits until every question is answered. */
  requireAllAnswers?: boolean;
  slideDensity?: "filled";
  /** Concept ids earned in EARLIER completed steps of this lesson — the 22px
   *  medallion trail stacking left of the current concept (beats mode). */
  earnedConceptIds?: string[];
}) {
  if (!content) {
    return <EmptyState />;
  }
  if (content.kind === "theory") {
    return <TheoryBody {...content} teacherKey={teacherKey} teacherKeyAllowed={teacherKeyAllowed} onPrev={onPrev} onNext={onNext} position={position} onPlayVideo={onPlayVideo} onLetsTry={onLetsTry} finishLabel={finishLabel} showFinish={showFinish} showNarration={showNarration} mentor={mentor} requireAllAnswers={requireAllAnswers} slideDensity={slideDensity} immersive={immersive} earnedConceptIds={earnedConceptIds} checkGate={checkGate} notice={notice} />;
  }
  if (content.kind === "quiz") {
    return <QuizBody {...content} onPrev={onPrev} onNext={onNext} position={position} />;
  }
  if (content.kind === "video") {
    return <VideoBody {...content} onPrev={onPrev} onNext={onNext} position={position} onClose={onClose} />;
  }
  if (content.kind === "activity") {
    return <ActivityIntro {...content} onPrev={onPrev} onNext={onNext} position={position} onLetsTry={onLetsTry} finishLabel={finishLabel} />;
  }
  return null;
}

/* ─────────────────────────────────────────────────────────────────────────
 * ACTIVITY INTRO, the branded "template" slide for a step that's a pure
 * activity (no teaching beats). One identifiable look per activity type, with
 * a single "Let's try!" CTA that drops the kid into BlockLab. Same fixed-width
 * container + header as the beats slides, so nothing shifts between slides.
 * ───────────────────────────────────────────────────────────────────────── */

const ACTIVITY_TEMPLATES: Record<"puzzle" | "draw" | "create", {
  icon: string; label: string; tint: string; grad: string; ring: string; bg: string;
}> = {
  puzzle: { icon: "🧩", label: "Puzzle Time!", tint: "#2563eb", grad: "linear-gradient(135deg,#4EA1FF,#8b5cf6)", ring: "rgba(78,161,255,0.30)", bg: "linear-gradient(160deg,#eef4ff,#f3f0ff)" },
  draw:   { icon: "🎨", label: "Draw Time!",   tint: "#8839ef", grad: "linear-gradient(135deg,#8b5cf6,#ec4899)", ring: "rgba(136,57,239,0.30)", bg: "linear-gradient(160deg,#f5f0ff,#fdf0fb)" },
  create: { icon: "✨", label: "Make Your Own!", tint: "#d97706", grad: "linear-gradient(135deg,#f59e0b,#ec4899)", ring: "rgba(245,158,11,0.30)", bg: "linear-gradient(160deg,#fff7ed,#fff0f5)" },
};

function ActivityIntro({
  activityType,
  title,
  instructions,
  onPrev,
  onNext,
  position,
  onLetsTry,
  finishLabel,
}: {
  activityType: "puzzle" | "draw" | "create";
  title: string;
  instructions?: string;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
  onLetsTry?: () => void;
  finishLabel?: string;
}) {
  const T = ACTIVITY_TEMPLATES[activityType];
  return (
    // FULL-BLEED activity intro (design system, "Activity intro"): strip ·
    // top bar · the activity's own soft-gradient stage, edge to edge · band
    // with the ghost Back and the activity-gradient CTA in the right slot.
    <div className="flex-1 min-h-0 flex flex-col" style={{ background: "var(--ctp-base)" }}>
      {/* Beat strip, activity case: one full-width segment in the activity's
       *  own tint (an activity step has a single beat). */}
      <div className="shrink-0 flex" style={{ height: 5, padding: "0 3px", background: "var(--lc-bed)" }} aria-hidden>
        <span className="flex-1 rounded-full" style={{ background: T.tint, boxShadow: `0 0 10px color-mix(in srgb, ${T.tint} 55%, transparent)` }} />
      </div>
      {/* 48px top bar — same shape as the beats slides. */}
      <div
        className="h-12 shrink-0 flex items-center gap-3 px-5"
        style={{ background: "var(--lc-bars)", borderBottom: "1px solid var(--lc-hairline)" }}
      >
        <span
          className="rounded-full grid place-items-center text-[14px] shrink-0"
          style={{ width: 30, height: 30, background: T.bg, border: `1px solid ${T.ring}` }}
          aria-hidden
        >
          {T.icon}
        </span>
        <h2 className="hero-text text-[20px] leading-tight truncate min-w-0">{title}</h2>
        <span className="flex-1" />
        <NavStrip position={position} onPrev={onPrev} onNext={onNext} tone="player" />
      </div>

      {/* The stage — the activity's branded ground, edge to edge. */}
      <div className="relative overflow-hidden w-full flex-1 min-h-0 grid place-items-center" style={{ background: T.bg, minHeight: 260 }}>
        <div className="text-center px-6">
          <div style={{ fontSize: 72, animation: "ai-bob 1.8s ease-in-out infinite", filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.12))" }} aria-hidden>{T.icon}</div>
          <div
            className="mt-2 font-black tracking-tight"
            style={{ fontSize: 30, background: T.grad, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
          >
            {T.label}
          </div>
          {instructions && (
            <p className="mt-2 text-[15px] font-semibold max-w-[440px] mx-auto" style={{ color: "#475569" }}>{instructions}</p>
          )}
        </div>
        <style>{`@keyframes ai-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}`}</style>
      </div>

      {/* The band — ghost Back held at 30% (single beat, so the band keeps
       *  its shape) and the activity CTA in the right slot. */}
      <div
        className="h-14 shrink-0 relative w-full flex items-center gap-3 px-5"
        style={{ background: "var(--lc-bars)", borderTop: "1px solid var(--lc-hairline)" }}
      >
        <span className="shrink-0 font-semibold text-[13px]" style={{ color: "var(--lc-subtext)", opacity: 0.3 }} aria-hidden>
          ‹ Back
        </span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={onLetsTry}
          className="shrink-0 px-6 py-2.5 rounded-full font-extrabold text-[15px] press-bounce snap-pulse inline-flex items-center gap-2 whitespace-nowrap"
          style={{ background: T.grad, color: "white", boxShadow: `0 8px 22px ${T.ring}` }}
        >
          <span aria-hidden>{activityType === "create" ? "🖌️" : activityType === "draw" ? "✏️" : "▶️"}</span>
          <span>{finishLabel ?? "Let's try! →"}</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Video player that fills the LabConcepts tab area, with an expand button
 * [⛶] that promotes to a 100% full-screen overlay. Uses the native
 * <video> element so playback controls + scrubbing come free.
 */
function VideoBody({
  title,
  videoUrl,
  poster,
  onPrev,
  onNext,
  position,
  onClose,
}: {
  title: string;
  videoUrl: string;
  projectId: string;
  taskId: string;
  poster?: string;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
  onClose?: () => void;
}) {
  const [overlay, setOverlay] = useState(false);

  const player = (
    <video
      src={videoUrl}
      poster={poster}
      controls
      playsInline
      className="w-full h-full object-contain"
      style={{ background: "var(--ctp-crust)" }}
    />
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col" style={{ background: "var(--ctp-base)" }}>
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 shrink-0" style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] uppercase tracking-[0.18em] font-extrabold" style={{ color: "var(--snap-pink)" }}>
            🎬 Video
          </span>
          <span className="text-[12px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setOverlay(true)}
            title="Expand to fullscreen"
            aria-label="Expand to fullscreen"
            className="w-7 h-7 rounded flex items-center justify-center transition-colors"
            style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.borderColor = "var(--ctp-mauve)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>
          <NavStrip position={position} onPrev={onPrev} onNext={onNext} />
          {onClose && (
            <button
              onClick={onClose}
              title="Close video"
              aria-label="Close video"
              className="w-7 h-7 rounded flex items-center justify-center transition-colors"
              style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.borderColor = "var(--ctp-red)"; e.currentTarget.style.color = "var(--ctp-red)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; e.currentTarget.style.borderColor = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* In-tab player */}
      <div className="flex-1 min-h-0 p-3">{player}</div>

      {/* Full-screen overlay */}
      {overlay && (
        <div
          className="fixed inset-0 z-[200] flex flex-col animate-fade-in"
          style={{ background: "rgba(10,10,20,0.97)" }}
        >
          <div className="h-12 px-4 flex items-center justify-between shrink-0">
            <span className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
              🎬 {title}
            </span>
            <button
              onClick={() => setOverlay(false)}
              className="px-3 py-1.5 rounded text-[12px] font-semibold transition-colors flex items-center gap-1.5"
              style={{ color: "var(--ctp-text)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; }}
              title="Exit fullscreen (Esc)"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Escape") setOverlay(false); }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Close
            </button>
          </div>
          <div className="flex-1 min-h-0 px-6 pb-6">
            <video
              src={videoUrl}
              poster={poster}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
              style={{ background: "#000" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function NavStrip({
  position,
  onPrev,
  onNext,
  score,
  tone,
  nextLocked = false,
}: {
  position?: { index: number; total: number };
  onPrev?: () => void;
  onNext?: () => void;
  /** A forward step exists but a gated quick check holds it: draw the arrow,
   *  disabled, rather than hiding the whole strip. */
  nextLocked?: boolean;
  /** When set, the running quiz score ("1 correct") REPLACES the passive
   *  "N of M" position caption; the arrows keep using position for their
   *  enabled state. */
  score?: string;
  /** "player": the beats/activity chrome's fixed-light Aurora palette.
   *  Default keeps the theme-var look for prose/video/build pages. */
  tone?: "player";
}) {
  if (!onPrev && !onNext && !nextLocked) return null;
  const canPrev = !!onPrev && (position ? position.index > 0 : true);
  const canNext = !!onNext && (position ? position.index < position.total - 1 : true);
  const player = tone === "player";
  return (
    <div className="flex items-center gap-2 shrink-0">
      {score ? (
        <span className="text-[11px] font-bold tabular-nums" style={{ color: player ? "var(--lc-seen)" : "var(--ctp-green)" }}>
          {score}
        </span>
      ) : position ? (
        <span className="text-[11px] tabular-nums" style={{ color: player ? "var(--lc-overlay)" : "var(--ctp-overlay1)" }}>
          {position.index + 1} of {position.total}
        </span>
      ) : null}
      <NavArrow direction="prev" onClick={onPrev} disabled={!canPrev} tone={tone} />
      <NavArrow direction="next" onClick={onNext} disabled={!canNext} tone={tone} />
    </div>
  );
}

function NavArrow({
  direction,
  onClick,
  disabled,
  tone,
}: {
  direction: "prev" | "next";
  onClick?: () => void;
  disabled: boolean;
  tone?: "player";
}) {
  const player = tone === "player";
  const bg = player ? "var(--lc-bars)" : "var(--ctp-mantle)";
  const line = player ? "var(--lc-hairline)" : "var(--ctp-surface0)";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-7 h-7 flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      style={{
        borderRadius: player ? 8 : 4,
        color: player ? "var(--lc-ink)" : "var(--ctp-text)",
        background: bg,
        border: `1px solid ${line}`,
      }}
      onMouseEnter={(e) => {
        if (e.currentTarget.disabled) return;
        e.currentTarget.style.background = player ? "color-mix(in srgb, #8839ef 10%, var(--lc-bars))" : "var(--ctp-surface0)";
        e.currentTarget.style.borderColor = player ? "color-mix(in srgb, #8839ef 35%, var(--lc-hairline))" : "var(--ctp-mauve)";
        if (player) e.currentTarget.style.color = "#8839ef";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = bg;
        e.currentTarget.style.borderColor = line;
        if (player) e.currentTarget.style.color = "var(--lc-ink)";
      }}
      title={direction === "prev" ? "Previous concept" : "Next concept"}
      aria-label={direction === "prev" ? "Previous" : "Next"}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        {direction === "prev"
          ? <polyline points="15 18 9 12 15 6" />
          : <polyline points="9 18 15 12 9 6" />}
      </svg>
    </button>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-6 py-10" style={{ background: "var(--ctp-base)" }}>
      <div className="text-5xl mb-3">📚</div>
      <div className="text-[18px] font-extrabold mb-1 hero-text">LabConcepts</div>
      <div className="text-[13px] max-w-md" style={{ color: "var(--ctp-subtext0)" }}>
        Tap the pink <b>🆕 NEW</b> pill next to any step (or the <b>🎓 Learn the concept</b>{" "}
        button on older-grade projects) and the concept's theory + related cards open here.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  Theory body, same layout as the old TheoryPopup, sans modal chrome
 * ───────────────────────────────────────────────────────────────── */
function TheoryBody({
  theory,
  conceptIds,
  introducesConcept,
  projectId,
  taskId,
  teacherKey,
  teacherKeyAllowed = false,
  onPrev,
  onNext: onNextRaw,
  position,
  onPlayVideo,
  onLetsTry,
  finishLabel,
  showFinish = false,
  showNarration = false,
  mentor,
  requireAllAnswers,
  slideDensity,
  immersive,
  buildStep = false,
  goal,
  onBuild,
  buildWhere,
  earnedConceptIds,
  checkGate = false,
  notice,
}: {
  theory: LessonTaskTheory;
  checkGate?: boolean;
  notice?: { id: number; text: string } | null;
  teacherKey?: TeacherKeyContent;
  teacherKeyAllowed?: boolean;
  conceptIds?: string[];
  /** Immersive layout: full-bleed board with overlaid title/caption/nav. */
  immersive?: boolean;
  /** This step is a BLOCK-canvas build step: the reader shows a compact
   *  "build step" card (goal + go-to-canvas), not the prose theory fallback. */
  buildStep?: boolean;
  /** One-line goal for the build-step card (from the task's whatYoullLearn). */
  goal?: string;
  /** Build-step card CTA → switch to the block canvas. */
  onBuild?: () => void;
  /** "studio": the step is a Studio puzzle (Teach the Machine), not a block build: same card, its own words */
  buildWhere?: "studio" | "lab";
  /** Concept id this slide INTRODUCES (vs. merely references). Drives the
   *  NEW pip on the beats-mode medallion. */
  introducesConcept?: string;
  projectId: string;
  taskId: string;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
  /** Lets the parent swap the LabConcepts content over to a video player
   *  when the theory has an attached videoUrl. */
  onPlayVideo?: (url: string, title: string) => void;
  /** Beats mode: final-beat finish button → parent advances the step. */
  onLetsTry?: () => void;
  finishLabel?: string;
  /** codeLab prose steps: show a primary forward button under the prose (the
   *  prose branch otherwise has NO forward affordance — the read-step blocker). */
  showFinish?: boolean;
  /** codeLab: beats show their narration as on-screen story text. */
  showNarration?: boolean;
  /** The lesson's mentor (project `mentor`): shows each slide's `say` in the band. */
  mentor?: { name: string; image: string };
  /** strictOrder lessons: the last slide's finish waits until every question is answered. */
  requireAllAnswers?: boolean;
  slideDensity?: "filled";
  /** Earned-concept medallion trail (see LabConceptsPanel). */
  earnedConceptIds?: string[];
}) {
  const projects = useStore((s) => s.projects);
  const completedTaskIds = completedTaskIdSet(projects);
  const [openConceptId, setOpenConceptId] = useState<string | null>(null);
  // Beat position + per-beat states, reported by the player — drives the 4px
  // beat strip at the panel's top edge and the "N correct" score in the
  // header. Staleness across step swaps is the PLAYER's job (it re-reports on
  // its beats-reset); a parent-side wipe here would race the child's report
  // (child effects run first) and deadlock against its dedupe key.
  const [beatsProgress, setBeatsProgress] = useState<BeatsProgress | null>(null);
  // the task of an ActivityFrame on screen, shown as the step title while it is up
  const [activityHeading, setActivityHeading] = useState<ActivityHeading | null>(null);
  // Current beat index, reported by the player — gates the 🗝️ teacher key so
  // it appears only on question beats (a story slide has no answers to reveal).
  const [beatIdx, setBeatIdx] = useState(0);

  // The reader is REUSED across steps (not remounted per step), so its scroll
  // position sticks — advancing left you mid-page with the step title off-screen.
  // Reset the scroll container to the top whenever the step (taskId) changes.
  const scrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [taskId]);

  // ── Learning-page end-check gate ─────────────────────────────────────
  // A learning-page step (theory.scene/theory.check, no beats) locks its
  // forward / "Build it" button until the end-of-page check is answered.
  // `passed` is SEEDED from durable state so a returning student who already
  // cleared it isn't re-locked; a taskId change re-seeds it (this component is
  // reused across steps, not remounted per step).
  const awardXp = useStore((s) => s.awardXp);
  const [passed, setPassed] = useState<boolean>(() => {
    if (!theory.check) return false;
    const saved = getQuizAnswer(quizKey(projectId, taskId, 0));
    return !!saved && (saved.correct || saved.revealed);
  });
  useEffect(() => {
    if (!theory.check) { setPassed(false); return; }
    const saved = getQuizAnswer(quizKey(projectId, taskId, 0));
    setPassed(!!saved && (saved.correct || saved.revealed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, projectId]);
  // GATED (project quickCheck: "gate"): until the check is cleared, the page's
  // own forward button and the › arrow are locked — the arrow completes a
  // reading page as it pages, so leaving it open would bypass the lock.
  const checkLocked = checkGate && !!theory.check && !passed;
  // The arrow is still DRAWN (so "1 of 4" and the layout stay put), only
  // disabled; see NavStrip nextLocked.
  const onNext = checkLocked ? undefined : onNextRaw;
  const nextLocked = checkLocked && !!onNextRaw;

  // Persist + telemetry + idempotent XP for the end-check, mirroring the beats
  // player's handleAnswer (ConceptBeats.tsx) but for the single synthetic beat
  // at index 0. Every pick (right or wrong) is recorded for the teacher review.
  const handleCheckAnswer = (
    _beatIndex: number,
    optionIndex: number,
    correct: boolean,
    attempt: number,
    revealed: boolean,
  ) => {
    const opts = theory.check?.options ?? [];
    const opt = opts[optionIndex];
    const correctIndex = opts.findIndex((o) => o?.correct);
    if (isStudentSession()) {
      void apiPlayEvent("quiz_answer", {
        projectId,
        taskId,
        beatIndex: 0,
        question: theory.check?.question ?? "",
        optionIndex,
        optionLabel: opt?.label ?? "",
        correct,
        correctIndex,
        correctLabel: correctIndex >= 0 ? (opts[correctIndex]?.label ?? "") : "",
        attempt,
        revealed,
        revision: (projectId && taskId ? taskRevisionOf(projectId, taskId) : undefined) ?? null,
      }).catch(() => {});
    }
    const key = quizKey(projectId, taskId, 0);
    const prev = getQuizAnswer(key);
    const alreadyAwarded = !!prev?.awarded;
    const payNow = correct && !alreadyAwarded;
    if (payNow) awardXp(XP_AWARDS.quizCorrect, "Quick check ⭐");
    saveQuizAnswer(key, {
      picked: optionIndex,
      correct,
      attempts: attempt,
      revealed,
      awarded: alreadyAwarded || payNow,
    });
  };

  // The animated scene component for a learning page (undefined on prose steps).
  const LearningScene = theory.scene ? LEARNING_SCENES[theory.scene] : undefined;

  // NOTE: unlocking does NOT happen here anymore. Viewing theory can be
  // passive (the panel auto-syncs to the current step), and unlocking on
  // every passive view inflated the "concepts unlocked" count to full
  // before the student had actually progressed. Unlocks now fire only on
  // DELIBERATE actions, clicking "Learn the concept" / the 🆕 pill, or
  // completing the step, wired in ProjectWorkspacePage + the sidebars.

  // ── K-2 picture-story mode ───────────────────────────────────────────
  // Full-height, NO-SCROLL layout with a SINGLE header band:
  //
  //   [medallion] Title                          1 of 12  ‹ ›
  //
  // The medallion is the slide's primary concept, tinted circle + icon,
  // tappable to peek the ConceptDetail drawer. It wears a NEW pip only
  // when this slide INTRODUCES the concept; on recap slides it renders
  // plain, and on slides with no concepts it disappears entirely. This
  // replaces the old eyebrow + "Unlocked" chip rows (3 rows → 1), giving
  // the reclaimed height to the canvas, which flex-grows to a frozen,
  // beat-independent size. Caption + dots + Next pin to the bottom band.

  // ── BUILD-STEP card ──────────────────────────────────────────────────
  // A block-canvas step, when viewed in the reader (arrow-browsed, or the
  // LabConcepts tab opened), gets a compact, HONEST "build step" card — a goal
  // + a go-to-canvas button — NOT the old bare title-fallback (a lone button in
  // a void, "QUICK THEORY" lying on a practice step, instructions duplicated
  // from the rail). Normal forward flow still lands straight on the canvas.
  if (buildStep) {
    // SAME open page layout as a reading step (top stripe · eyebrow + title +
    // nav · concept cards · a short goal line · a forward button) — NOT a
    // bordered card. A build step is just the next page of the one lesson: you
    // read the goal and tap Build it to drop onto the canvas, exactly like a
    // teach page flows into the next. No separate boxed surface.
    // The build-step page IS the brief: what to build (goal) + how (the step's
    // instructions, rendered as clear doc bullets) + Build it. Top-aligned and
    // content-filled — the student reads this, then drops onto the canvas.
    return (
      <div className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
        <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />
        <div className="max-w-[760px] mx-auto px-6 py-8">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--ctp-mauve)" }}>
                <span aria-hidden>{buildWhere ? "🎨" : "🧩"}</span><span>{buildWhere === "lab" ? "Lab puzzle" : buildWhere === "studio" ? "Studio puzzle" : "Build step"}</span>
              </div>
              <h2 className="hero-text text-2xl leading-tight">{theory.title}</h2>
            </div>
            <NavStrip position={position} onPrev={onPrev} onNext={onNext} nextLocked={nextLocked} />
          </div>

          {conceptIds && conceptIds.length > 0 && (
            <RelatedConcepts ids={conceptIds} onPick={setOpenConceptId} />
          )}

          {goal && (
            <p className="text-[16px] font-bold leading-relaxed mt-2 mb-1" style={{ color: "var(--ctp-text)" }}>
              {goal}
            </p>
          )}

          {/* The how-to brief (the step's instructions, as doc bullets). A Studio step never repeats its goal
           *  line; a block build step keeps showing it exactly as it always has. */}
          {theory.body && (!buildWhere || theory.body !== goal) && (
            <div style={{ color: "var(--ctp-subtext1)" }}>
              <DocMarkdown body={theory.body} variant="doc" />
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={onBuild ?? onLetsTry}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-[15px] font-extrabold press-bounce"
              style={{ background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))", color: "#11111b", boxShadow: "0 8px 22px rgba(203,166,247,0.4)" }}
            >
              {buildWhere === "lab" ? "🎨 Go to Lab →" : buildWhere === "studio" ? "🎨 Go to Studio →" : "🧩 Build it →"}
            </button>
          </div>
        </div>
        {openConceptId && (() => {
          const c = getConcept(openConceptId);
          if (!c) return null;
          return <ConceptDetail concept={c} progress={conceptProgress(completedTaskIds, c.id)} meta={categoryMeta(c.category)} onClose={() => setOpenConceptId(null)} alwaysOpen />;
        })()}
      </div>
    );
  }

  if (theory.beats && theory.beats.length > 0) {
    const primaryConceptId =
      introducesConcept ?? (conceptIds && conceptIds.length > 0 ? conceptIds[0] : undefined);
    const primaryConcept = primaryConceptId ? getConcept(primaryConceptId) : undefined;
    // Concept unlock: the medallion's RING in the top bar (ConceptMedallion,
    // with its isNew state) is the single unlock indicator now. We no longer
    // flash the green "«Concept» unlocked" strip above the band — it duplicated
    // what the ring already shows. `null` here means the player's feedback strip
    // is used ONLY for quiz verdicts, never a concept-unlock announcement.
    const unlockMoment = null;
    return (
      // FULL-BLEED five-zone layout (design system, Anatomy): every zone
      // spans the panel edge-to-edge — no floating board card, no capped
      // column, no dead margins. strip · top bar · stage · (feedback) · band.
      // A checkpoint that opens with an `assessmentIntro` beat is the paid
      // lesson's native quiz: the whole task switches to the purple assessment
      // tokens (index.css [data-assessment]). Opt-in, so no other step changes.
      <div className="flex-1 min-h-0 flex flex-col" data-assessment={theory.beats.some((b) => b.assessmentIntro) ? "" : undefined} style={{ background: "var(--ctp-base)" }}>
        {/* Beat strip — 4px, one tappable segment per beat, in the slot the
         *  decorative gradient stripe used to hold. States come from the
         *  player (seen/current/gated/ahead/activity). */}
        <BeatStripBar progress={beatsProgress} />
        {/* 48px top bar — cluster · gradient title · position/score · arrows. */}
        <div
          className="h-12 shrink-0 flex items-center gap-3 px-5"
          style={{ background: "var(--lc-bars)", borderBottom: "1px solid var(--lc-hairline)" }}
        >
          {/* Concept cluster — ONLY the concept THIS step teaches: a single
           *  tappable medallion (tap to peek its card). Matches production; the
           *  Aurora "earned-concept trail" (multiple stacked chips) was dropped
           *  so the header never shows more than the one concept being taught. */}
          <span className="flex items-center shrink-0">
            {primaryConcept && (
              <ConceptMedallion
                concept={primaryConcept}
                isNew={!!introducesConcept}
                onPick={() => setOpenConceptId(primaryConcept.id)}
              />
            )}
          </span>
          {/* an ActivityFrame on screen puts its task here (the board's one title),
           *  with its own "1 of 2" beside it; the step's "N of M" stays on the right */}
          <h2 className="hero-text text-[20px] leading-tight truncate min-w-0" data-step-title="">{activityHeading?.title ?? theory.title}</h2>
          {activityHeading && activityHeading.of > 1 ? (
            <span data-activity-part="" className="shrink-0 rounded-full font-extrabold" style={{ padding: "3px 10px", fontSize: 14, color: "#334155", background: "#f1f5f9", border: "1.5px solid #cbd5e1" }}>
              {activityHeading.step} of {activityHeading.of}
            </span>
          ) : null}
          <span className="flex-1" />
          <NavStrip
            position={position}
            onPrev={onPrev}
            onNext={onNext}
            tone="player"
            // The running score replaces the step position inside a check
            // step (two or more question beats). Solo questions keep "N of M".
            score={
              beatsProgress && beatsProgress.questionCount >= 2
                ? `${beatsProgress.solvedQuestions} correct`
                : undefined
            }
          />
        </div>
        {/* Stage + band — the player fills the rest of the panel, edge to
         *  edge. The 🗝️ teacher key floats in the stage's top-right corner:
         *  a check step's answers belong where its questions are. */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <ActivityTitleContext.Provider value={setActivityHeading}>
            <ConceptBeatsPlayer immersive={immersive} showNarration={showNarration} mentor={mentor} requireAllAnswers={requireAllAnswers} density={slideDensity} beats={theory.beats} projectId={projectId} taskId={taskId} fill className="flex-1 min-h-0" onFinish={onLetsTry} finishLabel={finishLabel} onProgress={setBeatsProgress} onBeatChange={setBeatIdx} unlockMoment={unlockMoment} notice={notice} />
          </ActivityTitleContext.Provider>
          {/* The 🗝️ teacher key shows only on question beats — a story slide
           *  has no answers to reveal. */}
          {teacherKeyAllowed && !!teacherKey?.quiz?.length && !!theory.beats[beatIdx]?.options?.length && (
            <div className="absolute z-30" style={{ top: 14, right: 14 }}>
              <TeacherKeyButton teacherKey={teacherKey} />
            </div>
          )}
        </div>
        {openConceptId && (() => {
          const c = getConcept(openConceptId);
          if (!c) return null;
          return (
            <ConceptDetail
              concept={c}
              progress={conceptProgress(completedTaskIds, c.id)}
              meta={categoryMeta(c.category)}
              onClose={() => setOpenConceptId(null)}
              // Inside the active project workspace, read-ahead is fine,
              // suppress the global Concepts page's lock screen.
              alwaysOpen
            />
          );
        })()}
      </div>
    );
  }

  return (
    // TOP-ALIGNED, same px-6 py-8 as the build-step branch — so the padding
    // above the title is IDENTICAL on every step (a short page keeps a little
    // trailing space rather than centering, which used to push the title down
    // inconsistently step to step). Title + ‹ › nav placement unchanged.
    <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      {/* Top stripe to keep the celebratory feel */}
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />

      <div className="max-w-[760px] mx-auto px-6 py-8">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--ctp-mauve)" }}>
              <span>📚</span><span>Quick theory</span>
            </div>
            <h2 className="hero-text text-2xl leading-tight">{theory.title}</h2>
          </div>
          <NavStrip position={position} onPrev={onPrev} onNext={onNext} nextLocked={nextLocked} />
        </div>

        {theory.videoUrl && onPlayVideo && (
          <button
            type="button"
            onClick={() => onPlayVideo(theory.videoUrl!, theory.title)}
            className="mb-4 inline-flex items-center gap-2 px-3 py-2 rounded-full text-[13px] font-extrabold press-bounce"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
            {theory.videoLabel ?? "Watch video"}
          </button>
        )}

        {conceptIds && conceptIds.length > 0 && (
          <RelatedConcepts ids={conceptIds} onPick={setOpenConceptId} />
        )}

        {/* Concept Stage, two layout families:
         *   • COMPACT, RIGHT-FLOATED (text wraps): events, ai-as-tool,
         *     shipping-mindset, short trigger→result stages.
         *   • WIDE, BELOW THE TEXT: sequencing, exhausting-stack, loops,
         *     decisions, diagrams that need the full row.
         *  Compact must render BEFORE the body so float-right pulls the
         *  prose around it; wide renders AFTER. */}
        {theory.graphic && WIDE_GRAPHICS.indexOf(theory.graphic) === -1 && (
          <ConceptGraphic
            id={theory.graphic}
            className="float-right ml-5 mb-3 w-[260px] max-w-[42%]"
          />
        )}

        {/* Learning pages use the fence-capable doc renderer (code blocks,
         *  headings, bullets) in "doc" variant. The animated SCENE is a
         *  FULL-WIDTH figure band rendered IN THE READING FLOW where the body's
         *  `[[scene]]` marker sits (next to the idea it teaches) — not a shrunken
         *  float-right thumbnail. SceneFit scales the landscape scene to the band
         *  width (≈1:1), so it reads at full size. A step is a learning page if
         *  it has a scene/check OR its body uses markdown blocks OR it names a
         *  figure; classic codeLab prose (plain paragraphs) keeps the local
         *  renderer byte-identical. The figure clause is not optional: only the
         *  doc renderer resolves `[[figure:KEY]]`, so a plain-prose page that
         *  named one printed the token to the child as literal text, and every
         *  static gate passed. */}
        {theory.scene || theory.check || /(^|\n)\s*(#{1,3}\s|```|[-*•]\s)|\[\[figure:/.test(theory.body || "") ? (
          <div style={{ color: "var(--ctp-subtext1)" }}>
            <DocMarkdown
              body={theory.body}
              variant="doc"
              // `[[figure:KEY]]` → the coded diagram, in the reading flow, in the
              // same white band the scene uses so a page with both reads as one
              // document. This is what lets an elder-kid lesson keep its figures
              // WITHOUT becoming a slide deck.
              figure={(key) => {
                const Fig = ALL_DIAGRAMS[key];
                if (!Fig) return null;
                return (
                  <div className="mx-auto max-w-[720px] rounded-2xl overflow-hidden p-4" style={{ background: "#fff", border: "1px solid var(--ctp-surface1)", boxShadow: "0 6px 20px rgba(24,17,45,0.10)" }}>
                    <FigureFit box={FIGURE_VIEWBOXES[key]}>
                      <BeatCaptionContext.Provider value={undefined}>
                        <Fig projectId={projectId} />
                      </BeatCaptionContext.Provider>
                    </FigureFit>
                  </div>
                );
              }}
              scene={LearningScene ? (
                <figure className="my-10 mx-auto max-w-[720px] rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1px solid var(--ctp-surface1)", boxShadow: "0 6px 20px rgba(24,17,45,0.10)" }}>
                  <SceneFit>
                    <BeatCaptionContext.Provider value={undefined}>
                      <LearningScene />
                    </BeatCaptionContext.Provider>
                  </SceneFit>
                </figure>
              ) : undefined}
            />
            {/* Fallback: a scene with no `[[scene]]` marker in the body still
                shows, as a band after the prose. */}
            {LearningScene && !/\[\[scene\]\]/.test(theory.body || "") && (
              <figure className="my-10 mx-auto max-w-[720px] rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1px solid var(--ctp-surface1)", boxShadow: "0 6px 20px rgba(24,17,45,0.10)" }}>
                <SceneFit>
                  <BeatCaptionContext.Provider value={undefined}>
                    <LearningScene />
                  </BeatCaptionContext.Provider>
                </SceneFit>
              </figure>
            )}
          </div>
        ) : (
          <Markdown body={theory.body} />
        )}
        <div className="clear-both" />

        {theory.graphic === "sequencing" && (
          <div className="mt-6"><SequencingGraphic className="w-full" /></div>
        )}
        {theory.graphic === "exhausting-stack" && (
          <div className="mt-6"><ExhaustingStackGraphic className="w-full" /></div>
        )}
        {theory.graphic === "loops" && (
          <div className="mt-6"><LoopsGraphic className="w-full" /></div>
        )}
        {theory.graphic === "decisions" && (
          <div className="mt-6"><DecisionsGraphic className="w-full" /></div>
        )}

        {theory.references && theory.references.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--ctp-surface0)" }}>
            <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>
              Dig deeper
            </div>
            <ul className="space-y-1.5">
              {theory.references.map((r, i) => (
                <li key={i}>
                  <a href={r.url} target="_blank" rel="noreferrer"
                     className="inline-flex items-center gap-1 text-[13px] font-semibold hover:underline"
                     style={{ color: "var(--ctp-blue)" }}>
                    → {r.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* LEARNING PAGE quick check. ADVISORY by default: a self-test with
         *  instant feedback + XP whose forward button never locks. A project
         *  with quickCheck "gate" locks EVERY completing control instead (this
         *  page's button, the › arrow, the rail Continue), so the lock is real,
         *  not one a sibling control bypasses. Reuses the beats player's
         *  QuestionPanel + persistence. */}
        {theory.check && (
          <div className="clear-both mt-10 max-w-[640px]">
            <div
              className="rounded-2xl border p-4"
              style={{
                borderColor: passed ? "var(--ctp-green)" : "var(--ctp-surface1)",
                background: "var(--ctp-mantle)",
                boxShadow: passed ? "0 0 0 1px var(--ctp-green) inset" : undefined,
              }}
            >
              <div
                className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1"
                style={{ color: passed ? "var(--ctp-green)" : "var(--ctp-mauve)" }}
              >
                <span aria-hidden>{passed ? "✅" : "❓"}</span>
                <span>{passed ? "Nice, you've got it" : checkGate ? "Quick check — answer it to go on" : "Quick check — test yourself"}</span>
              </div>
              {/* A read-the-code question grows to fit its snippet (the snippet
               *  renders inside the question, centered above it); the others
               *  keep the fixed box. */}
              <div style={theory.check.code ? { minHeight: 360 } : { height: 360 }}>
                {/* Keyed per step: QuestionPanel seeds its picked/revealed state
                 *  from `saved` ONCE, at mount. Without the key this reader,
                 *  which is reused across steps, carried step N's pick into
                 *  step N+1's question, so quick checks arrived pre-answered. */}
                <QuestionPanel
                  key={`${projectId}::${taskId}`}
                  beat={{
                    caption: theory.check.question,
                    code: theory.check.code,
                    options: theory.check.options,
                    figure: theory.check.figure,
                  }}
                  beatIndex={0}
                  saved={getQuizAnswer(quizKey(projectId, taskId, 0))}
                  onAnswer={handleCheckAnswer}
                  onResolved={() => setPassed(true)}
                />
              </div>
            </div>
          </div>
        )}

        {/* codeLab read steps had no forward affordance (only the tiny ‹ ›
         *  arrows) — the "how do I move on" blocker. A primary button under the
         *  prose marks the step done + advances (or opens the editor / ships,
         *  per the parent's onLetsTry). Advisory checks never disable it: it is
         *  the one clear way forward. A GATED check disables it until cleared. */}
        {showFinish && onLetsTry && (
          <div className="mt-8 flex justify-center">
            <button
              aria-label={checkLocked ? "Answer the quick check to go on" : finishLabel ? finishLabel.replace(/\s*→\s*$/, "") : "Next part of this step"}
              type="button"
              onClick={checkLocked ? undefined : onLetsTry}
              disabled={checkLocked}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-[15px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))",
                color: "#11111b",
                boxShadow: "0 8px 22px rgba(203,166,247,0.4)",
              }}
            >
              {checkLocked ? "🔒 Answer the quick check to go on" : (finishLabel ?? "Next →")}
            </button>
          </div>
        )}
      </div>

      {/* Concept detail drawer, floats over when a kid taps an unlocked
       *  concept card above. Same component the Concepts page uses. */}
      {openConceptId && (() => {
        const c = getConcept(openConceptId);
        if (!c) return null;
        return (
          <ConceptDetail
            concept={c}
            progress={conceptProgress(completedTaskIds, c.id)}
            meta={categoryMeta(c.category)}
            onClose={() => setOpenConceptId(null)}
          />
        );
      })()}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  Concept medallion, the beats-mode header badge. A tinted circle
 *  with the concept's icon, sitting left of the slide title. Tapping
 *  peeks the ConceptDetail drawer. A NEW concept is marked by its
 *  4px tint ring alone — no word beside it: a label next to a badge
 *  that is already lit is one signal too many. Recap slides get the
 *  plain hairline medallion.
 * ───────────────────────────────────────────────────────────────── */
function ConceptMedallion({
  concept,
  isNew,
  onPick,
}: {
  concept: NonNullable<ReturnType<typeof getConcept>>;
  isNew: boolean;
  onPick: () => void;
}) {
  const meta = categoryMeta(concept.category);
  return (
    <button
      type="button"
      onClick={onPick}
      title={`${concept.title}, tap to peek`}
      aria-label={`${concept.title}${isNew ? " (new concept)" : ""}, open details`}
      className="relative shrink-0 press-bounce"
    >
      <span
        className="rounded-full flex items-center justify-center text-[14px]"
        style={{
          width: 30, height: 30,
          background: `linear-gradient(135deg, ${meta.tint}, var(--lc-medal))`,
          boxShadow: isNew
            ? `0 0 0 2px var(--lc-bars), 0 0 0 4px ${meta.tint}, 0 6px 16px -6px color-mix(in srgb, ${meta.tint} 80%, transparent)`
            : `0 0 0 1px var(--lc-hairline), 0 3px 8px -3px rgba(0,0,0,0.25)`,
          display: "flex",
        }}
        aria-hidden
      >
        {concept.icon}
      </span>
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  Beat strip — 4px, one segment per beat, tappable jump targets, in
 *  the slot the decorative gradient stripe used to hold. Fed by the
 *  player via onProgress; renders a bare crust bed until it reports.
 * ───────────────────────────────────────────────────────────────── */
const SEGMENT_COLOR: Record<BeatSegmentState, string> = {
  seen:     "var(--lc-seen)",
  current:  "var(--lc-current)",
  gated:    "var(--lc-current)",
  ahead:    "var(--lc-ahead)",
  activity: "var(--lc-activity)",
};

/** The current/activity segment carries a soft glow in its own tint —
 *  the Aurora scheme's one lit element on the strip. Static, no pulse:
 *  the motion table keeps animation off the chrome. */
function segmentGlow(s: BeatSegmentState): string {
  if (s === "current") return `0 0 10px color-mix(in srgb, ${SEGMENT_COLOR.current} 55%, transparent)`;
  if (s === "activity") return `0 0 10px color-mix(in srgb, ${SEGMENT_COLOR.activity} 55%, transparent)`;
  return "none";
}

function BeatStripBar({ progress }: { progress: BeatsProgress | null }) {
  return (
    <div className="shrink-0 flex" style={{ height: 5, gap: 3, padding: "0 3px", background: "var(--lc-bed)" }} aria-hidden>
      {(progress?.states ?? []).map((s, i) => (
        <span
          key={i}
          onClick={() => progress?.jump(i)}
          className="flex-1 rounded-full"
          style={{
            background: SEGMENT_COLOR[s],
            opacity: s === "gated" ? 0.45 : 1,
            boxShadow: segmentGlow(s),
            cursor: "pointer",
            transition: "background-color 240ms ease, opacity 240ms ease, box-shadow 120ms ease",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px color-mix(in srgb, ${SEGMENT_COLOR[s]} 25%, transparent)`; }}
          onMouseLeave={(e) => { e.currentTarget.style.boxShadow = segmentGlow(s); }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  Earned-concept trail — medallions from EARLIER completed steps,
 *  22px at 75% overlapping −6px, in learning order, tappable. Past
 *  three earned, a +n disc opens the list.
 * ───────────────────────────────────────────────────────────────── */
function EarnedTrail({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  // the play look keeps even this badge count on the type scale (12, not 11); classic unchanged
  const playLook = useContext(QuizLookContext) === "play";
  const [listOpen, setListOpen] = useState(false);
  const resolved = ids
    .map(getConcept)
    .filter((c): c is NonNullable<ReturnType<typeof getConcept>> => !!c);
  if (resolved.length === 0) return null;
  const shown = resolved.slice(-3);
  const overflow = resolved.length - shown.length;
  return (
    // −6px right margin so the CURRENT medallion (rendered after this trail)
    // overlaps the last earned one, same as the trail overlaps itself.
    <span className="relative flex items-center" style={{ marginRight: -6 }}>
      {overflow > 0 && (
        <button
          type="button"
          onClick={() => setListOpen((o) => !o)}
          className="rounded-full flex items-center justify-center font-extrabold shrink-0 press-bounce"
          style={{ width: 22, height: 22, fontSize: 10, background: "var(--lc-ahead)", color: "var(--lc-ink)", boxShadow: "0 0 0 2px var(--lc-bars)", zIndex: 1 }}
          title={`${overflow} more concept${overflow > 1 ? "s" : ""} earned`}
          aria-label={`${overflow} more concepts earned, open the list`}
          aria-expanded={listOpen}
        >
          +{overflow}
        </button>
      )}
      {shown.map((c, i) => {
        const meta = categoryMeta(c.category);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onPick(c.id)}
            className="rounded-full flex items-center justify-center shrink-0 press-bounce"
            style={{
              width: 22, height: 22, fontSize: playLook ? 12 : 11, opacity: 0.9,
              marginLeft: overflow > 0 || i > 0 ? -6 : 0,
              background: `linear-gradient(135deg, ${meta.tint}, var(--lc-medal))`,
              boxShadow: "0 0 0 2px var(--lc-bars)",
            }}
            title={c.title}
            aria-label={`Earned concept: ${c.title}`}
          >
            {c.icon}
          </button>
        );
      })}
      {listOpen && (
        <div
          className="absolute top-8 left-0 z-30 rounded-lg py-1 min-w-[180px] animate-fade-in"
          style={{ background: "var(--lc-bars)", border: "1px solid var(--lc-hairline)", boxShadow: "0 18px 48px -24px rgba(56,50,79,0.55)" }}
        >
          {resolved.map((c) => {
            const meta = categoryMeta(c.category);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => { setListOpen(false); onPick(c.id); }}
                className="w-full text-left flex items-center gap-2 px-3 py-1.5 transition-colors"
                style={{ color: "var(--lc-ink)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--lc-stage)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
              >
                <span className="rounded-full flex items-center justify-center shrink-0"
                      style={{ width: 22, height: 22, fontSize: playLook ? 12 : 11, background: `linear-gradient(135deg, ${meta.tint}, var(--lc-medal))` }}
                      aria-hidden>
                  {c.icon}
                </span>
                <span className="text-[12px] font-bold truncate">{c.title}</span>
              </button>
            );
          })}
        </div>
      )}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  "Concept cards you just unlocked", the celebratory row of cards
 *  shown above the theory body. Tapping one opens its full detail.
 * ───────────────────────────────────────────────────────────────── */
function RelatedConcepts({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  const resolved = ids
    .map(getConcept)
    .filter((c): c is NonNullable<ReturnType<typeof getConcept>> => !!c);
  if (resolved.length === 0) return null;
  return (
    <div className="mb-5 pb-4 border-b" style={{ borderColor: "var(--ctp-surface0)" }}>
      <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--snap-pink)" }}>
        ✨ Concept cards you just unlocked
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {resolved.map((c) => {
          const meta = categoryMeta(c.category);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id)}
              className="w-full text-left flex items-center gap-3 rounded-lg px-3 py-2 transition-colors"
              style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = meta.tint; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
            >
              <span className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                    style={{ background: `linear-gradient(135deg, ${meta.tint}, var(--ctp-surface1))` }}
                    aria-hidden>
                {c.icon}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[9px] uppercase tracking-[0.18em] font-extrabold" style={{ color: meta.tint }}>
                  {meta.label} · {c.level}
                </span>
                <span className="block text-[13px] font-bold leading-tight" style={{ color: "var(--ctp-text)" }}>
                  {c.title}
                </span>
                <span className="block text-[11px] leading-snug truncate" style={{ color: "var(--ctp-subtext0)" }}>
                  {c.summary}
                </span>
              </span>
              <span className="text-[14px] shrink-0" style={{ color: "var(--ctp-overlay1)" }}>→</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Markdown({ body }: { body: string }) {
  const paragraphs = body.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <div style={{ color: "var(--ctp-subtext1)" }}>
      {paragraphs.map((p, i) => {
        // Standalone image paragraph: ![alt](url) on its own line.
        const img = p.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (img) {
          return (
            <figure key={i} className="my-4 flex justify-center">
              <img
                src={img[2]}
                alt={img[1]}
                className="max-w-[260px] w-full h-auto"
              />
            </figure>
          );
        }
        return (
          <p key={i} className="text-[14px] leading-relaxed mb-3 last:mb-0">
            {renderInline(p)}
          </p>
        );
      })}
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  // **bold** first (so it isn't caught by the single-* italic rule), then
  // `code`, then *italic*. The old version only did bold + code, so the
  // single-asterisk italics in the theory copy showed their literal *.
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(<strong key={++key} style={{ color: "var(--ctp-text)" }}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("`")) {
      out.push(
        <code key={++key} className="font-mono text-[12px] px-1 py-0.5 rounded"
              style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}>
          {tok.slice(1, -1)}
        </code>,
      );
    } else {
      out.push(<em key={++key} style={{ color: "var(--ctp-subtext0)" }}>{tok.slice(1, -1)}</em>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* ─────────────────────────────────────────────────────────────────
 *  Quiz body, same flow as QuizModal, inline.
 * ───────────────────────────────────────────────────────────────── */
function QuizBody({
  quiz,
  onCompleted,
  onPrev,
  onNext,
  position,
}: {
  quiz: LessonTaskQuiz;
  conceptIds?: string[];
  projectId: string;
  taskId: string;
  onCompleted?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
}) {
  const awardXp = useStore((s) => s.awardXp);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const total = quiz.questions.length;
  const q = quiz.questions[step];
  const isCorrect = picked !== null && picked === q?.correctIndex;
  const bonus = quiz.bonusXp ?? 15;

  function pick(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === q.correctIndex) setCorrectCount((n) => n + 1);
  }

  function next() {
    if (step + 1 < total) {
      setStep(step + 1);
      setPicked(null);
    } else {
      awardXp(bonus, "Quiz cleared");
      setDone(true);
      onCompleted?.();
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />
      <div className="max-w-[820px] mx-auto px-6 py-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>🧠</span><span>{done ? "Quiz complete" : "Quick check"}</span>
            </div>
            <h2 className="hero-text text-2xl leading-tight">{quiz.title ?? "Quick check"}</h2>
          </div>
          <NavStrip position={position} onPrev={onPrev} onNext={onNext} />
        </div>

        {!done && (
          <div className="flex gap-1.5 mb-4">
            {quiz.questions.map((_, i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full transition-colors"
                    style={{
                      background:
                        i < step ? "var(--ctp-green)" :
                        i === step ? "var(--ctp-mauve)" :
                        "var(--ctp-surface0)",
                    }} />
            ))}
          </div>
        )}

        {done ? (
          <FinalScore correct={correctCount} total={total} bonus={bonus} onNext={onNext} />
        ) : (
          <>
            <p className="text-[15px] font-semibold mb-4 leading-relaxed" style={{ color: "var(--ctp-text)" }}>
              {q.q}
            </p>
            <div className="space-y-2">
              {q.options.map((opt, i) => {
                const isPicked = picked === i;
                const isAnswerRevealed = picked !== null;
                const isThisCorrect = i === q.correctIndex;
                let bg = "var(--ctp-mantle)";
                let border = "var(--ctp-surface0)";
                let color = "var(--ctp-text)";
                let accent = "";
                if (isAnswerRevealed) {
                  if (isThisCorrect) {
                    bg = "rgba(166,227,161,0.15)";
                    border = "var(--ctp-green)";
                    accent = "✓";
                  } else if (isPicked) {
                    bg = "rgba(243,139,168,0.15)";
                    border = "var(--ctp-red)";
                    accent = "✗";
                  } else {
                    color = "var(--ctp-subtext0)";
                  }
                }
                return (
                  <button
                    key={i}
                    onClick={() => pick(i)}
                    disabled={isAnswerRevealed}
                    className="w-full text-left rounded-xl px-4 py-3 transition-all press-bounce flex items-center gap-3"
                    style={{
                      backgroundColor: bg,
                      border: `2px solid ${border}`,
                      color,
                      cursor: isAnswerRevealed ? "default" : "pointer",
                    }}
                  >
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                      style={{
                        background: isAnswerRevealed && isThisCorrect ? "var(--ctp-green)" :
                                    isAnswerRevealed && isPicked     ? "var(--ctp-red)"   :
                                    "var(--ctp-surface0)",
                        color: isAnswerRevealed && (isThisCorrect || isPicked) ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
                      }}
                    >
                      {accent || String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-[14px] font-medium flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="mt-4 rounded-lg px-4 py-3"
                   style={{
                     backgroundColor: isCorrect ? "rgba(166,227,161,0.08)" : "rgba(243,139,168,0.08)",
                     borderLeft: `3px solid ${isCorrect ? "var(--ctp-green)" : "var(--ctp-red)"}`,
                   }}>
                <div className="text-[10px] uppercase tracking-wider font-extrabold mb-1"
                     style={{ color: isCorrect ? "var(--ctp-green)" : "var(--ctp-red)" }}>
                  {isCorrect ? "Nailed it" : "Not quite"}
                </div>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
                  {q.explain}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between">
              <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
                {picked === null ? "Pick an answer to continue" : `${correctCount}/${step + 1} so far`}
              </span>
              <button
                aria-label={step + 1 < total ? "Next question" : "Finish quiz"}
                onClick={next}
                disabled={picked === null}
                className="px-5 py-2 rounded-full text-[13px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                  color: "#11111b",
                }}
              >
                {step + 1 < total ? "Next →" : "Finish quiz"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function FinalScore({ correct, total, bonus, onNext }: { correct: number; total: number; bonus: number; onNext?: () => void }) {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const flavor =
    pct === 100 ? "Perfect run! 🔥" :
    pct >= 67  ? "Solid! 💪" :
    pct >= 34  ? "Halfway there 🚀" :
                 "Worth a re-read 📖";
  return (
    <div className="text-center py-6">
      <div className="text-6xl mb-3">🧠</div>
      <div className="text-[28px] font-extrabold mb-1 hero-text">{correct} / {total}</div>
      <div className="text-[14px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>{flavor}</div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-extrabold mb-5"
           style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
        ✨ +{bonus} XP earned
      </div>
      {onNext && (
        <div>
          <button onClick={onNext}
                  className="px-6 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
                  style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
            Next concept →
          </button>
        </div>
      )}
    </div>
  );
}
