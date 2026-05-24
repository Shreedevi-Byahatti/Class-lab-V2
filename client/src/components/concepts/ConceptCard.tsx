import type { Concept, ConceptState, MasteryTier, CategoryMeta } from "@/lib/concepts";

/**
 * One concept card. Two orthogonal visual signals:
 *  - state:  locked / new / unlocked  → drives the lock icon vs. NEW pulse
 *  - tier:   locked / introduced / practiced / mastered  → drives the corner
 *            star (silver for practiced, gold-glow for mastered)
 */
export function ConceptCard({
  concept,
  state,
  tier,
  encounters,
  meta,
  onOpen,
}: {
  concept: Concept;
  state: ConceptState;
  tier: MasteryTier;
  encounters: number;
  meta: CategoryMeta;
  onOpen: () => void;
}) {
  const isLocked = tier === "locked";
  const isNew = state === "new";
  const isMastered  = tier === "mastered";
  const isPracticed = tier === "practiced";

  return (
    <button
      onClick={onOpen}
      className="relative text-left rounded-xl p-4 transition-all press-bounce group h-full flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: `1px solid ${
          isNew ? "var(--snap-pink)"
            : isMastered ? "var(--ctp-yellow, var(--snap-yellow))"
            : "var(--ctp-surface0)"
        }`,
        boxShadow: isNew
          ? "0 0 0 3px rgba(255,45,135,0.18)"
          : isMastered
          ? "0 0 0 2px rgba(249,226,175,0.25), 0 8px 24px rgba(249,226,175,0.10)"
          : "none",
        cursor: "pointer",
        opacity: isLocked ? 0.55 : 1,
      }}
      onMouseEnter={(e) => {
        if (!isNew && !isMastered) e.currentTarget.style.borderColor = meta.tint;
      }}
      onMouseLeave={(e) => {
        if (!isNew && !isMastered) e.currentTarget.style.borderColor = "var(--ctp-surface0)";
      }}
      aria-label={`${concept.title} — ${tier}${isNew ? " (new)" : ""}`}
    >
      {/* Top-right badges: NEW pulse OR mastery star */}
      {isNew ? (
        <span
          className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-extrabold snap-pulse"
          style={{ backgroundColor: "var(--snap-pink)", color: "#11111b" }}
        >
          New
        </span>
      ) : isMastered ? (
        <MasteryStar tone="gold" title={`Mastered — ${encounters} projects`} />
      ) : isPracticed ? (
        <MasteryStar tone="silver" title={`Practiced — ${encounters} projects`} />
      ) : null}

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

      {/* Summary OR mastery line */}
      <div
        className="text-[11.5px] leading-relaxed mt-auto"
        style={{ color: isLocked ? "var(--ctp-overlay0)" : "var(--ctp-subtext1)" }}
      >
        {isLocked
          ? "Locked — complete a task that teaches this."
          : concept.summary}
      </div>

      {!isLocked && encounters > 1 && (
        <div
          className="text-[10px] font-semibold mt-1.5"
          style={{ color: isMastered ? "var(--snap-yellow)" : "var(--ctp-overlay1)" }}
        >
          {isMastered ? "★ " : "✦ "}{encounters} projects
        </div>
      )}
    </button>
  );
}

function MasteryStar({ tone, title }: { tone: "silver" | "gold"; title: string }) {
  const colors = tone === "gold"
    ? { bg: "var(--snap-yellow)", glow: "0 0 12px rgba(249,226,175,0.6)" }
    : { bg: "var(--ctp-overlay2, var(--ctp-subtext0))", glow: "none" };
  return (
    <span
      className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-[12px]"
      style={{ background: colors.bg, color: "#11111b", boxShadow: colors.glow }}
      title={title}
      aria-label={title}
    >
      ★
    </span>
  );
}
