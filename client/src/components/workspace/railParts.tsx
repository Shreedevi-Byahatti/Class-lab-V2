/**
 * The standard lesson-rail parts, ONE copy shared by every rail:
 *   - SproutSidebar   (Robo / Tiny / Hawkeye / maths rails)
 *   - StepTracker     (the codeLab rail's dots + step list: Planner, Times-Table Machine)
 *   - CodeLabSidebar  (machine lessons' bottom nav)
 *
 * Moved verbatim out of SproutSidebar (no new design): the whole-lesson step
 * card (step-type emoji tile · title + type label · 3-state XP pill), the ← →
 * nav arrows, and the done / locked pill styles of the bottom nav.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { LessonTask } from "./LessonSidebar";
import { TeacherBriefPanel, type TeacherBrief } from "./railTeacher";

export const STEP_META: Record<string, { emoji: string; label: string; color: string }> = {
  // a paid lesson's visible opening task (the story, the goal, the question to hold)
  intro: { emoji: "🎬", label: "Introduction", color: "#a855f7" },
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

/** One row of the whole-lesson step list. White card; per-step icon + category
 *  + a 3-state XP pill (earned green · active blue · locked/pending gray).
 *  Lessons whose tasks carry no stepType (e.g. Robo) fall back to a numbered badge. */
export function StepListCard({ task, index, currentIdx, done, onPick, noXp, brief, briefOpen, standard = false }: {
  task: LessonTask;
  index: number;
  currentIdx: number;
  done: boolean;
  /** Module 8 batch 8.1 simulation preview: no XP is paid and no step locks,
   *  so the pill says so instead of promising XP behind a padlock. */
  noXp?: boolean;
  /** Called on tap; the caller selects the step (if not current) and closes its list. */
  onPick: () => void;
  /** TEACHERS ONLY (railTeacher.tsx): the step's brief, shown under the row while the card is open. Without
   *  it the card is exactly the plain row every rail has always drawn. */
  brief?: TeacherBrief | null;
  /** keep the brief open (the step the class is on); others open on hover or keyboard focus */
  briefOpen?: boolean;
  /** standard type (14 / 12 / 12 px), the standard-size lessons only (lib/standardSizes); the rest keep 13.5 / 11 / 10 */
  standard?: boolean;
}) {
  const st = (task as { stepType?: string }).stepType;
  const m = STEP_META[st ?? "teach"] ?? STEP_META.teach;
  const cur = index === currentIdx;
  const locked = !noXp && !done && index > currentIdx;
  const qCount = st === "checkpoint"
    ? ((task as { theory?: { beats?: { type?: string; options?: unknown[] }[] } }).theory?.beats ?? []).filter((b) => b.type === "question" || Array.isArray(b.options)).length
    : 0;
  const xp = 25 + 5 * qCount; // XP_AWARDS.taskComplete (+quizCorrect per question)
  const cardStyle: CSSProperties = {
    background: "#fff",
    border: `1.5px solid ${cur ? "#c9a8f5" : "#eef0f4"}`,
    boxShadow: cur ? "0 4px 14px rgba(136,57,239,0.14)" : "0 1px 2px rgba(0,0,0,0.03)",
  };
  const row = (
    <button
      type="button"
      onClick={onPick}
      className="w-full text-left rounded-2xl flex items-center gap-3 p-2.5 transition-all press-bounce"
      style={brief ? { background: "transparent" } : cardStyle}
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
        {done ? "✓" : st ? m.emoji : index + 1}
      </span>
      <span className="flex-1 min-w-0">
        <span className={`block truncate ${standard ? "text-[14px]" : "text-[13.5px]"} font-extrabold`} style={{ color: cur ? "#6b21a8" : done ? "#3a3f55" : "#7a808f" }}>{task.title}</span>
        {st && <span className={`block ${standard ? "text-[12px]" : "text-[11px]"} font-semibold`} style={{ color: locked ? "#b3b6c0" : m.color }}>{m.label}{brief?.minutes ? <span style={{ color: "#9aa0ad" }}> · {brief.minutes} min</span> : null}</span>}
      </span>
      <span
        className={`shrink-0 ${standard ? "text-[12px]" : "text-[10px]"} font-black rounded-full px-2 py-0.5 border tabular-nums`}
        style={{
          background: done ? "#f0fdf4" : cur ? "#eff6ff" : "#f4f4f7",
          color: done ? "#16a34a" : cur ? "#3b82f6" : "#a2a6b2",
          borderColor: done ? "#bbf7d0" : cur ? "#bfdbfe" : "#eaeaef",
        }}
      >
        {noXp ? "no XP" : done ? `✓ ${xp} XP` : cur ? `+${xp} XP` : `🔒 ${xp} XP`}
      </span>
    </button>
  );
  if (!brief) return row;
  return <BriefCard brief={brief} open={!!briefOpen} style={cardStyle}>{row}</BriefCard>;
}

/** A step card that grows downward to show the teacher's brief: open while the class is on it, or after a
 *  short hover (180ms, so sweeping the mouse down the rail does not flap every card) or keyboard focus. */
function BriefCard({ brief, open, style, children }: { brief: TeacherBrief; open: boolean; style: CSSProperties; children: React.ReactNode }) {
  const [hover, setHover] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const enter = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setHover(true), 180); };
  const leave = () => { window.clearTimeout(timer.current); setHover(false); };
  const shown = open || hover;
  // the step the class is on: once its brief has grown (200ms), bring the whole card into the rail's view (the
  // rail scrolls the step in BEFORE it grows, which left its last point under the rail's edge). Hover never
  // scrolls: the rail must not jump under the mouse.
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    // only the step list's own vertical scroll moves: scrollIntoView also scrolled every ancestor sideways, and on an
    // iPad (rail folded to its icon strip, the list waiting off the right edge) it slid the whole workspace left
    const t = window.setTimeout(() => {
      const el = card.current; if (!el?.offsetParent) return;
      let box = el.parentElement;
      while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
      if (!box) return;
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      const bottom = top + el.offsetHeight;
      if (top < box.scrollTop) box.scrollTo({ top, behavior: "smooth" });
      else if (bottom > box.scrollTop + box.clientHeight) box.scrollTo({ top: bottom - box.clientHeight, behavior: "smooth" });
    }, 260);
    return () => window.clearTimeout(t);
  }, [open]);
  return (
    <div ref={card} className="rounded-2xl transition-all" style={style} data-teacher-brief={shown ? "open" : "closed"}
      onMouseEnter={enter} onMouseLeave={leave} onFocus={() => setHover(true)} onBlur={leave}>
      {children}
      {/* 0fr → 1fr: the card grows to the brief's own height, no fixed max-height */}
      <div className="grid transition-[grid-template-rows] duration-200 ease-out" style={{ gridTemplateRows: shown ? "1fr" : "0fr" }} aria-hidden={!shown}>
        <div className="overflow-hidden"><TeacherBriefPanel brief={brief} /></div>
      </div>
    </div>
  );
}

/** TEACHERS ONLY, Studio steps (Suneet 2026-11-15): the rail is the activity there (the TV and its button), so the
 *  step's card is not on screen. A small 🎓 beside the rail header's Learn button; hovering it (or tapping it, on a
 *  touch screen) opens THIS step's card over the rail, opened, exactly as the step list draws it. */
export function StudioBriefPeek({ task, index, done, noXp, brief }: { task: LessonTask; index: number; done: boolean; noXp?: boolean; brief: TeacherBrief }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { setOpen(false); }, [task.id]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  // a short grace on leave, so the mouse can travel from the icon onto the card
  const enter = () => { window.clearTimeout(timer.current); setOpen(true); };
  const leave = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(false), 200); };
  return (
    <div data-studio-brief={open ? "open" : "closed"} className="relative" onMouseEnter={enter} onMouseLeave={leave}>
      <button type="button" aria-label="Teacher notes for this step" aria-expanded={open} onClick={() => setOpen((o) => !o)} onFocus={enter} onBlur={leave}
        className="w-8 h-8 rounded-full grid place-items-center press-bounce"
        style={{ background: open ? "#ede9fe" : "#f4f1fb", border: "1px solid #e2d9f7", boxShadow: "0 2px 6px rgba(136,57,239,0.15)", fontSize: 15 }}>
        🎓
      </button>
      {open ? (
        // over the rail, under the header row, right edge on the header's: the card never leaves the rail
        <div className="absolute z-40" style={{ top: 38, right: -44, width: 300, filter: "drop-shadow(0 10px 24px rgba(56,50,79,0.18))" }}>
          <StepListCard task={task} index={index} currentIdx={index} done={done} noXp={noXp} onPick={() => setOpen(false)} brief={brief} briefOpen standard />
        </div>
      ) : null}
    </div>
  );
}

/** The bottom nav bar's container style: height = the global --bottom-nav-h
 *  token (index.css), shared with the LabConcepts band so the two bottom bars
 *  are ALWAYS identical. */
export const RAIL_NAV_STYLE: CSSProperties = {
  height: "var(--bottom-nav-h)",
  borderTop: "1px solid #edeaf5",
  background: "#fff",
};

/** ← / → of the bottom nav: free browsing between steps. */
export function RailNavArrow({ dir, target, onSelect, lockedTitle }: {
  dir: "prev" | "next";
  target?: LessonTask | null;
  onSelect: (id: string) => void;
  /** the next step EXISTS but strict order holds it: say so ("Finish this step first"), never "No next step" */
  lockedTitle?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => target && onSelect(target.id)}
      disabled={!target}
      className="w-11 h-11 rounded-[13px] flex items-center justify-center font-extrabold text-[18px] press-bounce transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: "#f4f1fb", color: "#8b7bbf" }}
      aria-label={dir === "prev" ? "Previous step" : lockedTitle ? `Next step: ${lockedTitle}` : "Next step"}
      title={target ? `${dir === "prev" ? "Previous" : "Next"}: ${target.title}` : lockedTitle ?? (dir === "prev" ? "No previous step" : "No next step")}
    >
      {dir === "prev" ? "←" : "→"}
    </button>
  );
}

/** The main pill once the step is done ("Next step →" / "All done! 🎉"). */
export const RAIL_DONE_PILL_STYLE: CSSProperties = {
  background: "linear-gradient(135deg, var(--ctp-green), #5dd47e)",
  color: "#11111b",
  boxShadow: "0 8px 18px rgba(166,227,161,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)",
};

/** The main pill while the step is still locked ("🔒 Run your program first"). */
export const RAIL_LOCKED_PILL_STYLE: CSSProperties = {
  background: "#e3e8f0",
  color: "#a4adc0",
  cursor: "not-allowed",
};

export function CheckCircle() {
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
