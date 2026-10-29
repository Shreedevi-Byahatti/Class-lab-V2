/**
 * The small parts every CodeAI Studio screen shares (student home, module
 * page, portfolio): state pill, number badge, progress bar, ring, button,
 * lock glyph. Styles live in styles/studio-kit.css under .sd-root and read
 * only the role tokens in styles/studio-tokens.css, so they follow the
 * student's theme; these components only pick the class.
 * State is said ONCE per row or card, and this is where its words live.
 */
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LessonState, ModuleState } from "@/lib/modules";
import { PLACEHOLDER_GLYPH, placeholderLabel } from "@/lib/lessonArt";
// main.tsx imports the tokens once for the app. Importing them here as well
// keeps any entry that renders the kit WITHOUT main.tsx themed (the preview
// harnesses, the public shell). Vite emits a CSS module once however often it
// is imported, so the bundle still carries a single copy.
import "@/styles/studio-tokens.css";
import "@/styles/studio-kit.css";

export type State = LessonState | ModuleState;

/** The child-facing word for a state. Modules say "Finished" where lessons say "Completed". */
export function stateLabel(state: State, opts: { current?: boolean; module?: boolean } = {}): string {
  switch (state) {
    case "done": return opts.module ? "Finished" : "Completed";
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

/**
 * 0..1 → a filled bar. `green` is the rail's "module progress" fill.
 * `valueText` is what a screen reader says instead of a percentage, e.g.
 * "3 of 9 lessons" (no percentages for kids, on screen or read aloud).
 */
export function Bar({ pct, green, label, valueText }: { pct: number; green?: boolean; label?: string; valueText?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(pct * 100)));
  return (
    <span
      className={`sd-bar${green ? " done" : ""}`}
      role="progressbar"
      aria-label={label ?? "Progress"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={p}
      aria-valuetext={valueText}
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

/**
 * Art with no picture (QA3-02): a designed placeholder, never an empty box.
 * The tile is the curriculum tint (`--track-color`, set by the page from
 * lib/lessonArt `tintOf`) mixed with the page ground, a stroked code-bracket
 * glyph in a soft ring, and the lesson number when the art belongs to a
 * lesson. Decorative (aria-hidden): the row or band already says the title.
 * `fill` lays it over a positioned parent (the home band's art column).
 */
export function ArtTile({ lessonN, size = "sm", fill }: { lessonN?: number | null; size?: "sm" | "lg"; fill?: boolean }) {
  const label = placeholderLabel(lessonN);
  return (
    <span className={`sd-arttile ${size}${fill ? " fill" : ""}`} aria-hidden>
      <span className="ring">
        <svg viewBox={PLACEHOLDER_GLYPH.viewBox} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {PLACEHOLDER_GLYPH.paths.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </span>
      {label && <span className="n">{size === "sm" ? lessonN : label}</span>}
    </span>
  );
}
