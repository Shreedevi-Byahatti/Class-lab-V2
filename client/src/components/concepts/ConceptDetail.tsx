import { Link } from "react-router-dom";
import type { Concept, CategoryMeta, MasteryTier } from "@/lib/concepts";
import type { ConceptUnlock } from "@/store";

/**
 * Side drawer showing the full body of a concept + where the student learned
 * it. For locked concepts, the body is hidden behind a "Complete a task to
 * unlock" message — the title + category are still visible so the student
 * knows what's still ahead.
 */
export function ConceptDetail({
  concept,
  tier,
  meta,
  unlock,
  onClose,
  alwaysOpen = false,
}: {
  concept: Concept;
  tier: MasteryTier;
  meta: CategoryMeta;
  unlock?: ConceptUnlock;
  onClose: () => void;
  /** When true (in-workspace medallions / LabConcepts panel), the lock
   *  screen is suppressed so the kid can read ahead within the project
   *  they're actively working on. Default false (global Concepts page +
   *  Portfolio show real lock state). */
  alwaysOpen?: boolean;
}) {
  const isLocked = !alwaysOpen && tier === "locked";
  const isMastered  = tier === "mastered";
  const isPracticed = tier === "practiced";
  const encounters = unlock?.projectIds.length ?? 0;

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
        {/* Gradient stripe */}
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
              <div
                className="rounded-lg px-3 py-2 mb-4 inline-flex items-center gap-2 text-[11px] font-semibold"
                style={{
                  background: isMastered
                    ? "rgba(249,226,175,0.15)"
                    : isPracticed
                    ? "rgba(186,194,222,0.12)"
                    : "rgba(166,227,161,0.12)",
                  color: isMastered
                    ? "var(--snap-yellow)"
                    : isPracticed
                    ? "var(--ctp-subtext1)"
                    : "var(--ctp-green)",
                  border: `1px solid ${
                    isMastered
                      ? "rgba(249,226,175,0.4)"
                      : isPracticed
                      ? "rgba(186,194,222,0.35)"
                      : "rgba(166,227,161,0.35)"
                  }`,
                }}
              >
                <span>{isMastered ? "★ Mastered" : isPracticed ? "✦ Practiced" : "✓ Introduced"}</span>
                <span style={{ color: "var(--ctp-subtext0)", fontWeight: 500 }}>
                  · {encounters} {encounters === 1 ? "project" : "projects"}
                </span>
              </div>

              <p
                className="text-[14px] leading-relaxed whitespace-pre-line mb-6"
                style={{ color: "var(--ctp-text)" }}
              >
                {concept.body}
              </p>

              {unlock && unlock.projectIds.length > 0 && (
                <div className="mt-6">
                  <div
                    className="text-[10px] uppercase tracking-[0.18em] font-extrabold mb-2"
                    style={{ color: "var(--ctp-overlay1)" }}
                  >
                    Where you learned it
                  </div>
                  <div className="space-y-1.5">
                    {unlock.projectIds.map((pid, i) => (
                      <Link
                        key={pid + i}
                        to={`/projects/${pid}`}
                        onClick={onClose}
                        className="block rounded-lg px-3 py-2 transition-colors text-[13px]"
                        style={{
                          backgroundColor: "var(--ctp-mantle)",
                          color: "var(--ctp-text)",
                          border: "1px solid var(--ctp-surface0)",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
                      >
                        <span style={{ color: meta.tint }}>📂</span>{" "}
                        <span className="font-semibold">{prettyProjectId(pid)}</span>
                        <span style={{ color: "var(--ctp-subtext0)" }}>
                          {" "}— {unlock.taskIds[i] ?? "task"}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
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
        🔒 Locked
      </div>
      <p
        className="text-[14px] leading-relaxed mb-4 max-w-md mx-auto"
        style={{ color: "var(--ctp-subtext1)" }}
      >
        {concept.summary}
      </p>
      <p className="text-[12px]" style={{ color: "var(--ctp-overlay1)" }}>
        You'll unlock this by completing a project task that teaches{" "}
        <span style={{ color: meta.tint, fontWeight: 700 }}>{concept.title}</span>.
      </p>
    </div>
  );
}

function prettyProjectId(id: string): string {
  return id
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}
