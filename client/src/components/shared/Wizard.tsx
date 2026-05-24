import { ReactNode, useEffect, useState } from "react";

export type WizardStep = {
  /** Stable id — used as React key on the step content. */
  id: string;
  /** Short label shown in the breadcrumb (e.g. "Source", "Idea", "Style"). */
  label: string;
  /** Optional one-line subtitle under the title for this step. */
  subtitle?: string;
  /** Optional emoji shown next to the breadcrumb label. Used as fallback
   *  when iconUrl isn't set. */
  emoji?: string;
  /** Optional URL of a Discord-style icon PNG to render instead of emoji.
   *  Lives in /public/icons/wizard/. Trumps `emoji` when present. */
  iconUrl?: string;
  /** Returns true if the student can move past this step. Disables Next. */
  isValid: () => boolean;
  /** Step body. Owns its own input state via closures from the parent. */
  render: () => ReactNode;
};

/**
 * Step-by-step modal for kid-friendly generation flows. Owns ONLY the
 * navigation chrome (header, breadcrumb, Back/Next/Submit). The caller
 * owns all field state and the submit action.
 *
 * Conventions:
 *  - The last step is always the "Review + Submit" step. Its CTA label
 *    comes from `submitLabel` and cost from `submitCost` (in credits).
 *  - `isValid` on the LAST step controls whether submit is enabled.
 *  - Submit is async; the wizard disables the form + shows a spinner while
 *    `busy` is true. After resolve, the parent should close the wizard.
 */
export function Wizard({
  title,
  steps,
  onSubmit,
  submitLabel,
  submitCost,
  busy = false,
  error,
  onClose,
  size = "lg",
}: {
  title: string;
  steps: WizardStep[];
  onSubmit: () => Promise<void> | void;
  submitLabel: string;
  /** Cost in credits, displayed beside the submit button. Omit for free actions. */
  submitCost?: number;
  busy?: boolean;
  error?: string | null;
  onClose: () => void;
  size?: "md" | "lg" | "xl";
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const isLast = stepIdx === steps.length - 1;
  const step = steps[stepIdx];
  const canAdvance = step.isValid();

  // Escape closes (unless busy — don't yank the modal mid-generation).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const widthClass = { md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={busy ? undefined : onClose}
      role="presentation"
    >
      <div
        className={`w-full ${widthClass} max-h-[90vh] flex flex-col rounded-2xl overflow-hidden animate-scale-in`}
        style={{
          backgroundColor: "var(--ctp-mantle)",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 12px 36px rgba(0,0,0,0.55)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header — bold title + close */}
        <div className="px-6 pt-5 pb-3 flex items-start justify-between shrink-0">
          <div className="min-w-0">
            <div
              className="text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1"
              style={{ color: "var(--snap-pink)" }}
            >
              Step {stepIdx + 1} of {steps.length}
            </div>
            <h2
              className="text-xl font-extrabold leading-tight"
              style={{ color: "var(--ctp-text)" }}
            >
              {title}
            </h2>
            {step.subtitle && (
              <p className="text-[12.5px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
                {step.subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            className="ml-4 w-8 h-8 rounded flex items-center justify-center transition-colors disabled:opacity-30"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { if (!busy) e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Breadcrumb — clickable for completed steps so students can jump back */}
        <Breadcrumb
          steps={steps}
          currentIdx={stepIdx}
          onJump={(idx) => { if (!busy && idx <= stepIdx) setStepIdx(idx); }}
        />

        {/* Body — owns the actual step UI */}
        <div className="px-6 py-5 overflow-y-auto flex-1" style={{ color: "var(--ctp-subtext1)" }}>
          <div key={step.id} className="animate-fade-in">
            {step.render()}
          </div>
          {error && (
            <div
              className="mt-4 rounded-lg px-3 py-2 text-[12px]"
              style={{
                background: "rgba(243,139,168,0.10)",
                borderLeft: "3px solid var(--ctp-red)",
                color: "var(--ctp-red)",
              }}
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer — Back / Next or Submit */}
        <div
          className="px-6 py-4 flex items-center justify-between gap-3 shrink-0"
          style={{ background: "var(--ctp-crust)", borderTop: "1px solid var(--ctp-surface0)" }}
        >
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0 || busy}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors disabled:opacity-30"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { if (stepIdx > 0 && !busy) e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
          >
            ← Back
          </button>

          <div className="flex items-center gap-3">
            {isLast && typeof submitCost === "number" && submitCost > 0 && (
              <span
                className="text-[11px] font-semibold flex items-center gap-1"
                style={{ color: "var(--ctp-subtext0)" }}
              >
                💎 {submitCost} {submitCost === 1 ? "credit" : "credits"}
              </span>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={() => void onSubmit()}
                disabled={!canAdvance || busy}
                className="px-5 py-2.5 rounded-full text-[13px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
                style={{
                  background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                  color: "#11111b",
                  boxShadow: !canAdvance || busy ? "none" : "0 4px 14px rgba(255,45,135,0.35)",
                }}
              >
                {busy ? (
                  <>
                    <Spinner /> Working…
                  </>
                ) : (
                  <>✨ {submitLabel}</>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                disabled={!canAdvance}
                className="px-5 py-2.5 rounded-full text-[13px] font-extrabold press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "var(--ctp-mauve)",
                  color: "var(--ctp-crust)",
                }}
              >
                Next →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Breadcrumb({
  steps,
  currentIdx,
  onJump,
}: {
  steps: WizardStep[];
  currentIdx: number;
  onJump: (idx: number) => void;
}) {
  return (
    <div
      className="px-6 py-2.5 flex items-center gap-1 shrink-0 overflow-x-auto thin-scroll"
      style={{ background: "var(--ctp-base)", borderTop: "1px solid var(--ctp-surface0)", borderBottom: "1px solid var(--ctp-surface0)" }}
    >
      {steps.map((s, i) => {
        const isCurrent = i === currentIdx;
        const isDone = i < currentIdx;
        const isFuture = i > currentIdx;
        // Color scheme — icon already conveys "what step", so we drop the
        // numbered circle and let the pill background tell the story:
        //   current  → mauve  (where you are)
        //   done     → green  (you cleared this)
        //   future   → transparent
        const bg = isCurrent
          ? "var(--ctp-mauve)"
          : isDone
          ? "rgba(166,227,161,0.20)"
          : "transparent";
        const fg = isCurrent
          ? "var(--ctp-crust)"
          : isDone
          ? "var(--ctp-green)"
          : "var(--ctp-overlay0)";
        const border = isDone ? "1px solid rgba(166,227,161,0.45)" : "1px solid transparent";
        return (
          <div key={s.id} className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onJump(i)}
              disabled={isFuture}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider transition-colors disabled:cursor-not-allowed"
              style={{ background: bg, color: fg, border }}
            >
              {s.iconUrl ? (
                <img src={s.iconUrl} alt="" className="w-5 h-5 -my-0.5 shrink-0" aria-hidden />
              ) : s.emoji ? (
                <span>{s.emoji}</span>
              ) : null}
              <span>{s.label}</span>
              {isDone && (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
            {i < steps.length - 1 && (
              <span className="text-[10px]" style={{ color: "var(--ctp-overlay0)" }}>›</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Spinner() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" className="animate-spin">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
