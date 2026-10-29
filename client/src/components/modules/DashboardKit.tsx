/**
 * The small parts the Modules home and the module page share: state pill,
 * number badge, progress bar, ring, button, lock glyph. Styles live in
 * pages/studioDashboard.css under .sd-root; these only pick the class.
 * State is said ONCE per row or card, and this is where its words live.
 */
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LessonState, ModuleState } from "@/lib/modules";

export type State = LessonState | ModuleState;

/** The child-facing word for a state. Modules say "Shipped" where lessons say "Completed". */
export function stateLabel(state: State, opts: { current?: boolean; module?: boolean } = {}): string {
  switch (state) {
    case "done": return opts.module ? "Shipped" : "Completed";
    case "inprogress": return opts.current ? "You are here" : "In progress";
    case "next": return "Up next";
    case "todo": return "Not started";
    case "coming": return "Coming soon";
    // WP2 widened LessonState (lib/modules.ts); WP3 owns the final words.
    case "locked": return "Locked";
    case "ready": return "Ready";
    case "teacher-preview": return "Teacher preview";
  }
}

const PILL_CLASS: Record<State, string> = {
  done: "done",
  inprogress: "current dot",
  next: "next",
  todo: "todo",
  coming: "locked",
  locked: "locked",
  ready: "todo",
  "teacher-preview": "todo",
};

export function Pill({ state, children }: { state: State; children: ReactNode }) {
  return <span className={`sd-pill ${PILL_CLASS[state]}`}>{children}</span>;
}

export function NumBadge({ n, state, current }: { n: number | string; state: State; current?: boolean }) {
  const tone = current && state !== "done" ? "current" : state;
  return (
    <span className={`sd-num is-${tone}`} aria-hidden>
      {state === "done" ? "✓" : n}
    </span>
  );
}

/** 0..1 → a filled bar. `green` is the rail's "module progress" fill. */
export function Bar({ pct, green, label }: { pct: number; green?: boolean; label?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(pct * 100)));
  return (
    <span
      className={`sd-bar${green ? " done" : ""}`}
      role="progressbar"
      aria-label={label ?? "Progress"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={p}
    >
      <i style={{ width: `${p}%` }} />
    </span>
  );
}

/** A doughnut ring, 0..1, for an in-progress lesson. */
export function Ring({ pct }: { pct: number }) {
  const p = Math.max(0, Math.min(1, pct));
  return <span className="sd-ring" style={{ "--p": p } as CSSProperties} aria-hidden />;
}

export function Btn({
  to,
  onClick,
  variant = "neutral",
  size,
  pulse,
  className,
  children,
}: {
  to?: string;
  onClick?: () => void;
  variant?: "primary" | "amber" | "purple" | "neutral";
  size?: "sm" | "lg";
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const cls = ["sd-btn", variant === "neutral" ? "" : variant, size ?? "", pulse ? "pulse" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {children}
    </button>
  );
}

/** A padlock, drawn, not an emoji (Safari renders our emoji subsets blank). */
export function LockIcon() {
  return (
    <svg className="sd-lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.8" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}
