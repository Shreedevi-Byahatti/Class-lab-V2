/**
 * ConceptGraphic — a colorful, kid-friendly hero illustration for a
 * LabConcepts theory page. One per concept; rendered at the top of the
 * reading column so every concept slide leads with a relevant picture,
 * not just text.
 *
 * Pure inline SVG (no asset files) so it ships instantly, scales crisply,
 * and theme-matches. Add a new illustration by adding a case to the switch.
 */

export function ConceptGraphic({ id, className = "" }: { id?: string; className?: string }) {
  const art = ART[id ?? ""];
  if (!art) return null;
  return (
    <div
      className={`rounded-xl overflow-hidden ${className}`}
      style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.10)", border: "1px solid var(--ctp-surface0)" }}
    >
      <svg viewBox="0 0 600 220" className="w-full h-auto block" role="img" aria-label={art.label}>
        {art.svg}
      </svg>
    </div>
  );
}

type Art = { label: string; svg: React.ReactNode };

const ART: Record<string, Art> = {
  /* ── EVENTS: tap the green flag → the game springs to life ───────────── */
  events: {
    label: "Tapping the green flag starts the game",
    svg: (
      <>
        <defs>
          <linearGradient id="cg-ev-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
          <linearGradient id="cg-ev-flag" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <radialGradient id="cg-ev-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="600" height="220" fill="url(#cg-ev-bg)" />

        {/* Big green-flag / play button on the left — the EVENT */}
        <g transform="translate(150, 110)">
          <circle r="62" fill="#A7F3D0" />
          <circle r="50" fill="url(#cg-ev-flag)" />
          {/* play triangle */}
          <path d="M -16 -22 L 24 0 L -16 22 Z" fill="white" />
          {/* finger tapping */}
          <g transform="translate(34, 40)">
            <ellipse cx="0" cy="26" rx="20" ry="6" fill="rgba(0,0,0,0.12)" />
            <rect x="-9" y="-26" width="18" height="40" rx="9" fill="#FBBF24" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="0" cy="-26" r="10" fill="#FCD34D" stroke="#B45309" strokeWidth="2.5" />
          </g>
        </g>

        {/* Arrow → */}
        <g transform="translate(300, 110)" stroke="#92400E" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line x1="-26" y1="0" x2="34" y2="0" />
          <polyline points="14,-18 34,0 14,18" />
        </g>

        {/* Result on the right — the game springs to life */}
        <g transform="translate(450, 108)">
          <circle r="78" fill="url(#cg-ev-glow)" />
          {/* little robot waking up */}
          <g transform="translate(0,4)">
            <rect x="-34" y="-30" width="68" height="58" rx="16" fill="white" stroke="#94A3B8" strokeWidth="3" />
            <rect x="-26" y="-22" width="52" height="30" rx="8" fill="#1E293B" />
            <circle cx="-11" cy="-8" r="6" fill="#38BDF8" />
            <circle cx="11" cy="-8" r="6" fill="#38BDF8" />
            <rect x="-12" y="6" width="24" height="4" rx="2" fill="#38BDF8" />
            <line x1="0" y1="-30" x2="0" y2="-44" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="0" cy="-46" r="5" fill="#EF4444" />
          </g>
          {/* sparkles */}
          <g fill="#F59E0B">
            <path d="M -56 -40 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 z" />
            <path d="M 54 44 l 3 7 l 7 3 l -7 3 l -3 7 l -3 -7 l -7 -3 l 7 -3 z" />
          </g>
        </g>
      </>
    ),
  },
};
