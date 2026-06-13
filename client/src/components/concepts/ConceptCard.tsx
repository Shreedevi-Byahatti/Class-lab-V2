import type { Concept, ConceptProgress, CategoryMeta } from "@/lib/concepts";
import { renderInline } from "@/lib/markdown";

/**
 * One concept card. Four states (derived in concepts.ts):
 *   - locked       → 🔒 + "coming soon" copy, 55% opacity
 *   - new          → pink NEW pulse, no count
 *   - in-progress  → yellow progress ring with `X/N` count inside
 *   - mastered     → gold ring with ★ X/N
 *
 * The ring is rendered with conic-gradient (single SVG-free div) — calm
 * on the eye, scales with the count, gives a glance-level read of how far
 * the kid is from mastering this concept across the whole system.
 */
export function ConceptCard({
  concept,
  progress,
  meta,
  onOpen,
}: {
  concept: Concept;
  progress: ConceptProgress;
  meta: CategoryMeta;
  onOpen: () => void;
}) {
  const { status, completed, total, pct } = progress;
  const isLocked = status === "locked";
  const isNew = status === "new";
  const isInProgress = status === "in-progress";
  const isMastered = status === "mastered";

  // Card chrome — NEW gets the pink ring of attention; mastered gets a soft
  // gold tint; otherwise calm surface0 border.
  const borderColor = isNew
    ? "var(--snap-pink)"
    : isMastered
      ? "rgba(249,226,175,0.6)"
      : "var(--ctp-surface0)";
  const cardShadow = isNew
    ? "0 0 0 3px rgba(255,45,135,0.18)"
    : isMastered
      ? "0 0 0 2px rgba(249,226,175,0.20), 0 8px 20px rgba(249,226,175,0.10)"
      : "none";

  return (
    <button
      onClick={onOpen}
      className="relative text-left rounded-xl p-4 transition-all press-bounce group h-full flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: `1px solid ${borderColor}`,
        boxShadow: cardShadow,
        cursor: "pointer",
        opacity: isLocked ? 0.55 : 1,
      }}
      onMouseEnter={(e) => {
        if (!isNew && !isMastered) e.currentTarget.style.borderColor = meta.tint;
      }}
      onMouseLeave={(e) => {
        if (!isNew && !isMastered) e.currentTarget.style.borderColor = "var(--ctp-surface0)";
      }}
      aria-label={`${concept.title} — ${status}${isInProgress || isMastered ? `, ${completed} of ${total}` : ""}`}
    >
      {/* Top-right indicator: NEW pulse (no progress yet) OR progress ring */}
      {isNew && (
        <span
          className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-extrabold snap-pulse"
          style={{ backgroundColor: "var(--snap-pink)", color: "#11111b" }}
        >
          New
        </span>
      )}
      {(isInProgress || isMastered) && (
        <ProgressRing
          completed={completed}
          total={total}
          pct={pct}
          tone={isMastered ? "gold" : "yellow"}
        />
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

      {/* Summary / coming-soon copy */}
      <div
        className="text-[11.5px] leading-relaxed mt-auto"
        style={{ color: isLocked ? "var(--ctp-overlay0)" : "var(--ctp-subtext1)" }}
      >
        {isLocked
          ? "Coming soon — a future project will teach this."
          : renderInline(concept.summary)}
      </div>
    </button>
  );
}

/** Conic-gradient progress ring — yellow when in-progress, gold when
 *  mastered. The count sits inside the ring (e.g. "2/3", or "★ 3/3" when
 *  mastered) so the affordance is both visual and numerical. */
function ProgressRing({
  completed,
  total,
  pct,
  tone,
}: {
  completed: number;
  total: number;
  pct: number;
  tone: "yellow" | "gold";
}) {
  const fillColor = tone === "gold" ? "var(--snap-yellow)" : "var(--ctp-yellow)";
  const trackColor = "var(--ctp-surface0)";
  const deg = Math.round(Math.max(0, Math.min(1, pct)) * 360);
  return (
    <span
      className="absolute top-1.5 right-1.5 w-9 h-9 rounded-full flex items-center justify-center"
      style={{
        background: `conic-gradient(${fillColor} ${deg}deg, ${trackColor} ${deg}deg 360deg)`,
      }}
      title={`${completed} of ${total} tasks done${tone === "gold" ? " — mastered" : ""}`}
      aria-hidden
    >
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center text-[9px] font-extrabold tabular-nums"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          color: tone === "gold" ? "var(--snap-yellow)" : "var(--ctp-text)",
        }}
      >
        {tone === "gold" ? "★" : `${completed}/${total}`}
      </span>
    </span>
  );
}
