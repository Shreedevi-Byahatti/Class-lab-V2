import { useState } from "react";
import type { LessonTask } from "./LessonSidebar";

/**
 * StepTracker — the canonical "Step N of M · progress dots · expand-to-list"
 * header used across lessons. The design is lifted verbatim from SproutSidebar's
 * header (the Robo / Tiny rail): a "Step N of M" label ("of M" in brand purple),
 * a row of jump-to-step dots (green = done · blue+ring = you-are-here · grey =
 * upcoming), and a chevron that reveals the whole-lesson step list.
 *
 * Self-contained (owns its open state + renders its own dropdown), so any rail
 * can drop it in. Used by the runtime:"web" codeLab rail; SproutSidebar keeps its
 * own body-coupled drawer for now (its expand toggles the whole stage area).
 */
export function StepTracker({
  tasks,
  currentTaskId,
  completed,
  onSelectTask,
}: {
  tasks: LessonTask[];
  currentTaskId?: string;
  completed: Set<string>;
  onSelectTask: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const currentIdx = Math.max(0, tasks.findIndex((t) => t.id === currentTaskId));

  return (
    <div style={{ background: "#ffffff", borderBottom: "1px solid #edeaf5" }}>
      {/* Header: "Step N of M" + progress dots + expand chevron. */}
      <div className="h-11 shrink-0 px-4 flex items-center justify-between gap-3 w-full">
        <h2 className="flex-1 min-w-0 text-[13px] font-extrabold truncate pr-2" style={{ color: "#3a3f55" }}>
          Step {currentIdx + 1} <span style={{ color: "#8839ef", fontWeight: 800 }}>of {tasks.length}</span>
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 pr-1">
            {tasks.map((t, i) => {
              const done = completed.has(t.id);
              const current = i === currentIdx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { if (!current) onSelectTask(t.id); }}
                  className="rounded-full transition-all press-bounce"
                  style={{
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
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Hide all steps" : "Show all steps"}
            title={open ? "Hide all steps" : "Show all steps"}
            className="w-8 h-8 rounded-lg flex items-center justify-center press-bounce transition-colors"
            style={{ background: open ? "#ede9fe" : "#f4f1fb", border: "1px solid #e2d9f7", color: "#8839ef" }}
          >
            <svg
              width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 180ms ease" }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>

      {/* Expanded: the whole-lesson step list floats as a FULL-HEIGHT overlay
          over the rail body (absolute, anchored to the aside), from just below
          this header to the bottom, so it fills the rail like the other lesson
          rails and never pushes the live preview down. */}
      {open && (
        <div
          className="rail-scroll px-3 pb-3 pt-2 space-y-1.5"
          style={{
            position: "absolute",
            top: 45,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 40,
            background: "#ffffff",
            boxShadow: "0 16px 30px rgba(24,17,45,0.12)",
            overflowY: "auto",
          }}
        >
          {tasks.map((t, i) => {
            const done = completed.has(t.id);
            const cur = i === currentIdx;
            const locked = !done && i > currentIdx;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { if (!cur) onSelectTask(t.id); setOpen(false); }}
                className="w-full text-left rounded-xl flex items-center gap-3 p-2 transition-all press-bounce"
                style={{
                  background: "#fff",
                  border: `1.5px solid ${cur ? "#c9a8f5" : "#eef0f4"}`,
                  boxShadow: cur ? "0 4px 14px rgba(136,57,239,0.14)" : "0 1px 2px rgba(0,0,0,0.03)",
                }}
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-black shrink-0"
                  style={{
                    background: done ? "#dcfce7" : locked ? "#f4f4f7" : "#eff6ff",
                    border: `1px solid ${done ? "#bbf7d0" : locked ? "#e8e8ee" : "#bfdbfe"}`,
                    color: done ? "#16a34a" : locked ? "#b3b6c0" : "#3b82f6",
                  }}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span
                  className="flex-1 min-w-0 block truncate text-[13px] font-extrabold"
                  style={{ color: cur ? "#6b21a8" : done ? "#3a3f55" : "#7a808f" }}
                >
                  {t.title}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
