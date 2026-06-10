/**
 * ConceptGraphic — a small, lively illustration for a LabConcepts theory.
 * Placed at the BOTTOM of the reading column (after the text), centered, so
 * it reads as the "here's the idea in a picture" payoff. Pure inline SVG +
 * CSS keyframes (no asset files), so it ships instantly and animates.
 *
 * Add a new illustration by adding a case to ART.
 */

export function ConceptGraphic({ id, className = "" }: { id?: string; className?: string }) {
  const art = ART[id ?? ""];
  if (!art) return null;
  return (
    <figure
      className={`rounded-2xl overflow-hidden ${className}`}
      style={{ boxShadow: "0 6px 18px rgba(0,0,0,0.10)", border: "1px solid var(--ctp-surface0)" }}
    >
      <svg viewBox="0 0 600 200" className="w-full h-auto block" role="img" aria-label={art.label}>
        {art.svg}
      </svg>
      {art.caption && (
        <figcaption
          className="text-center text-[11px] font-bold uppercase tracking-widest py-2"
          style={{ background: "var(--ctp-mantle)", color: "var(--ctp-subtext0)" }}
        >
          {art.caption}
        </figcaption>
      )}
      {/* Co-located keyframes — scoped by the cg- class prefixes. */}
      <style>{`
        .cg-anim [class^="cg-"] { transform-box: fill-box; }
        @keyframes cg-pulse  { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
        @keyframes cg-glow   { 0%,100% { opacity: 0.55; } 50% { opacity: 1; } }
        @keyframes cg-tap    { 0%,55%,100% { transform: translateY(0); } 70% { transform: translateY(7px); } }
        @keyframes cg-nudge  { 0%,100% { transform: translateX(0); } 50% { transform: translateX(6px); } }
        @keyframes cg-bob    { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes cg-blink  { 0%,92%,100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
        @keyframes cg-twinkle{ 0%,100% { transform: scale(0.7); opacity: 0.5; } 50% { transform: scale(1.1); opacity: 1; } }
        .cg-play   { animation: cg-pulse 2.6s ease-in-out infinite; transform-origin: center; }
        .cg-glow   { animation: cg-glow 2.6s ease-in-out infinite; }
        .cg-finger { animation: cg-tap 2.6s ease-in-out infinite; }
        .cg-arrow  { animation: cg-nudge 1.8s ease-in-out infinite; }
        .cg-robot  { animation: cg-bob 2.8s ease-in-out infinite; }
        .cg-eye    { animation: cg-blink 4s ease-in-out infinite; transform-origin: center; }
        .cg-spark  { animation: cg-twinkle 2.2s ease-in-out infinite; transform-origin: center; }
        .cg-spark2 { animation: cg-twinkle 2.2s ease-in-out 1.1s infinite; transform-origin: center; }
      `}</style>
    </figure>
  );
}

type Art = { label: string; caption?: string; svg: React.ReactNode };

const ART: Record<string, Art> = {
  /* ── EVENTS: tap the green flag → the game springs to life ───────────── */
  events: {
    label: "Tapping the green flag starts the game",
    caption: "Tap ▶ → the game starts",
    svg: (
      <g className="cg-anim">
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
        <rect width="600" height="200" fill="url(#cg-ev-bg)" />

        {/* Big green-flag / play button on the left — the EVENT */}
        <g transform="translate(150, 100)">
          <circle className="cg-glow" r="62" fill="#A7F3D0" />
          <g className="cg-play">
            <circle r="50" fill="url(#cg-ev-flag)" />
            <path d="M -16 -22 L 24 0 L -16 22 Z" fill="white" />
          </g>
          {/* finger tapping */}
          <g className="cg-finger" transform="translate(34, 40)">
            <ellipse cx="0" cy="26" rx="20" ry="6" fill="rgba(0,0,0,0.12)" />
            <rect x="-9" y="-26" width="18" height="40" rx="9" fill="#FBBF24" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="0" cy="-26" r="10" fill="#FCD34D" stroke="#B45309" strokeWidth="2.5" />
          </g>
        </g>

        {/* Arrow → */}
        <g className="cg-arrow" transform="translate(300, 100)" stroke="#92400E" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line x1="-26" y1="0" x2="34" y2="0" />
          <polyline points="14,-18 34,0 14,18" />
        </g>

        {/* Result on the right — the game springs to life */}
        <g transform="translate(450, 98)">
          <circle r="76" fill="url(#cg-ev-glow)" />
          <g className="cg-robot" transform="translate(0,4)">
            <rect x="-34" y="-30" width="68" height="58" rx="16" fill="white" stroke="#94A3B8" strokeWidth="3" />
            <rect x="-26" y="-22" width="52" height="30" rx="8" fill="#1E293B" />
            <circle className="cg-eye" cx="-11" cy="-8" r="6" fill="#38BDF8" />
            <circle className="cg-eye" cx="11" cy="-8" r="6" fill="#38BDF8" />
            <rect x="-12" y="6" width="24" height="4" rx="2" fill="#38BDF8" />
            <line x1="0" y1="-30" x2="0" y2="-44" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="0" cy="-46" r="5" fill="#EF4444" />
          </g>
          <path className="cg-spark" transform="translate(-56,-40)" d="M 0 -10 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 z" fill="#F59E0B" />
          <path className="cg-spark2" transform="translate(54,44)" d="M 0 -8 l 3 7 l 7 3 l -7 3 l -3 7 l -3 -7 l -7 -3 l 7 -3 z" fill="#F59E0B" />
        </g>
      </g>
    ),
  },
};
