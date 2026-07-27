import type { Concept, CategoryMeta, ConceptProgress } from "@/lib/concepts";
import { Markdown, renderInline } from "@/lib/markdown";

/**
 * Side drawer with the full body of a concept. Shows a quiet mastery
 * banner at the top reflecting where the kid stands across all projects
 * that teach this concept.
 *
 * `alwaysOpen` lets the in-workspace medallions / theory popup suppress the
 * "Coming soon" lock screen even for concepts that aren't taught by any
 * shipped project yet, so the student can read freely within an active
 * lesson without bumping into a global lock.
 */
export function ConceptDetail({
  concept,
  progress,
  meta,
  onClose,
  alwaysOpen = false,
}: {
  concept: Concept;
  progress: ConceptProgress;
  meta: CategoryMeta;
  onClose: () => void;
  alwaysOpen?: boolean;
}) {
  const { status, completed, total } = progress;
  const isLocked = !alwaysOpen && status === "locked";

  return (
    <div
      className="fixed inset-0 z-[180] flex justify-end animate-fade-in"
      style={{ background: "rgba(17,17,27,0.7)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="h-full w-full max-w-[560px] overflow-y-auto animate-slide-in-right"
        style={{
          backgroundColor: "var(--ctp-base)",
          borderLeft: "1px solid var(--ctp-surface0)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${meta.tint}, var(--snap-pink))` }} />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div
              className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-2"
              style={{ color: meta.tint }}
            >
              <span>{meta.icon}</span>
              <span>{meta.label}</span>
              <span style={{ color: "var(--ctp-overlay0)" }}>·</span>
              <span style={{ color: "var(--ctp-subtext0)" }}>{concept.level}</span>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0"
                style={{
                  background: isLocked
                    ? "var(--ctp-surface0)"
                    : `linear-gradient(135deg, ${meta.tint}, var(--ctp-surface1))`,
                  filter: isLocked ? "grayscale(0.85)" : "none",
                }}
                aria-hidden
              >
                {isLocked ? "🔒" : concept.icon}
              </div>
              <h2 className="hero-text text-2xl leading-tight">{concept.title}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--ctp-surface0)";
              e.currentTarget.style.color = "var(--ctp-text)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "var(--ctp-subtext0)";
            }}
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-8">
          {isLocked ? (
            <LockedBody concept={concept} meta={meta} />
          ) : (
            <>
              <ProgressBanner status={status} completed={completed} total={total} />
              <div className="mb-6" style={{ color: "var(--ctp-text)" }}>
                <Markdown body={concept.body} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressBanner({
  status,
  completed,
  total,
}: {
  status: "new" | "in-progress" | "mastered" | "locked";
  completed: number;
  total: number;
}) {
  if (status === "locked") return null;
  const meta =
    status === "mastered"
      ? { label: "Mastered", icon: "★", bg: "rgba(249,226,175,0.15)", color: "var(--snap-yellow)", border: "rgba(249,226,175,0.4)" }
      : status === "in-progress"
        ? { label: "In progress", icon: "●", bg: "rgba(249,226,175,0.10)", color: "var(--ctp-yellow)", border: "rgba(249,226,175,0.3)" }
        : { label: "New", icon: "✨", bg: "rgba(255,45,135,0.12)", color: "var(--snap-pink)", border: "rgba(255,45,135,0.35)" };
  const showCount = status !== "new" && total > 0;
  return (
    <div
      className="rounded-lg px-3 py-2 mb-4 inline-flex items-center gap-2 text-[11px] font-semibold"
      style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
    >
      <span>{meta.icon} {meta.label}</span>
      {showCount && (
        <span style={{ color: "var(--ctp-subtext0)", fontWeight: 500 }}>
          · {completed} of {total} {total === 1 ? "task" : "tasks"} done
        </span>
      )}
      {status === "new" && total > 0 && (
        <span style={{ color: "var(--ctp-subtext0)", fontWeight: 500 }}>
          · {total} {total === 1 ? "task teaches" : "tasks teach"} this
        </span>
      )}
    </div>
  );
}

function LockedBody({ concept, meta }: { concept: Concept; meta: CategoryMeta }) {
  return (
    <div className="text-center py-6">
      <div
        className="inline-block text-[11px] font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full mb-4"
        style={{
          backgroundColor: "var(--ctp-surface0)",
          color: "var(--ctp-subtext0)",
        }}
      >
        🔒 Coming soon
      </div>
      <p
        className="text-[14px] leading-relaxed mb-4 max-w-md mx-auto"
        style={{ color: "var(--ctp-subtext1)" }}
      >
        {renderInline(concept.summary)}
      </p>
      <p className="text-[12px]" style={{ color: "var(--ctp-overlay1)" }}>
        A future project will teach{" "}
        <span style={{ color: meta.tint, fontWeight: 700 }}>{concept.title}</span>.
      </p>
    </div>
  );
}
