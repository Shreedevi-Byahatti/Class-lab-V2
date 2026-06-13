import type { Concept, ConceptState, CategoryMeta } from "@/lib/concepts";

/**
 * One concept card. Three states only:
 *   - locked   → no project teaches it yet ("coming soon" preview tile)
 *   - new      → taught by a project, kid hasn't completed a teaching task
 *   - unlocked → taught + at least one teaching task done
 *
 * Mastery tiers (introduced / practiced / mastered) were removed: concepts
 * are reference material, not a grading ladder. The NEW pulse falls off as
 * soon as the kid completes any task that teaches the concept.
 */
export function ConceptCard({
  concept,
  state,
  meta,
  onOpen,
}: {
  concept: Concept;
  state: ConceptState;
  meta: CategoryMeta;
  onOpen: () => void;
}) {
  const isLocked = state === "locked";
  const isNew = state === "new";

  return (
    <button
      onClick={onOpen}
      className="relative text-left rounded-xl p-4 transition-all press-bounce group h-full flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: `1px solid ${isNew ? "var(--snap-pink)" : "var(--ctp-surface0)"}`,
        boxShadow: isNew ? "0 0 0 3px rgba(255,45,135,0.18)" : "none",
        cursor: "pointer",
        opacity: isLocked ? 0.55 : 1,
      }}
      onMouseEnter={(e) => { if (!isNew) e.currentTarget.style.borderColor = meta.tint; }}
      onMouseLeave={(e) => { if (!isNew) e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
      aria-label={`${concept.title} — ${state}`}
    >
      {/* NEW pulse — only badge on the card now. Falls off when a teaching
          task is completed. */}
      {isNew && (
        <span
          className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-extrabold snap-pulse"
          style={{ backgroundColor: "var(--snap-pink)", color: "#11111b" }}
        >
          New
        </span>
      )}

      {/* Hero icon */}
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-3 shrink-0"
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

      {/* Category chip */}
      <div
        className="text-[9px] uppercase tracking-[0.18em] font-extrabold mb-1"
        style={{ color: isLocked ? "var(--ctp-overlay0)" : meta.tint }}
      >
        {meta.label} · {concept.level}
      </div>

      {/* Title */}
      <div
        className="text-[14px] font-extrabold leading-tight mb-1"
        style={{ color: isLocked ? "var(--ctp-subtext0)" : "var(--ctp-text)" }}
      >
        {concept.title}
      </div>

      {/* Summary OR coming-soon copy */}
      <div
        className="text-[11.5px] leading-relaxed mt-auto"
        style={{ color: isLocked ? "var(--ctp-overlay0)" : "var(--ctp-subtext1)" }}
      >
        {isLocked
          ? "Coming soon — a future project will teach this."
          : concept.summary}
      </div>
    </button>
  );
}
