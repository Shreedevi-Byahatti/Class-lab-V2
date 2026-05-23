/**
 * Decorative animated SVG "lab" ornaments — used as corner garnishes on the
 * LandingPage hero to reinforce the wild-lab Gen-Z theme. Pure CSS animations,
 * infinite loops, GPU-friendly.
 *
 * Patterns (all loop forever):
 *  • BubblingBeaker — bubbles drift up through colored liquid
 *  • Flame         — Bunsen-burner flame that breathes
 *  • OrbitSparkles — three sparkles orbiting a center
 *
 * All ornaments use the .lab-* keyframes registered in index.css.
 */

export function BubblingBeaker({
  size = 64,
  liquid = "var(--snap-pink)",
  glow = "rgba(255,45,135,0.5)",
}: { size?: number; liquid?: string; glow?: string }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 60 72" fill="none" aria-hidden>
      <defs>
        <clipPath id="beakerClip">
          {/* Inside-beaker shape — bubbles get clipped here */}
          <path d="M14 20 L14 56 Q14 64 22 64 L38 64 Q46 64 46 56 L46 20 Z" />
        </clipPath>
      </defs>
      {/* Glass body */}
      <path
        d="M14 20 L14 56 Q14 64 22 64 L38 64 Q46 64 46 56 L46 20"
        stroke="rgba(255,255,255,0.4)"
        strokeWidth={2}
        fill="rgba(255,255,255,0.05)"
        strokeLinejoin="round"
      />
      {/* Lip */}
      <path d="M10 18 H50" stroke="rgba(255,255,255,0.55)" strokeWidth={3} strokeLinecap="round" />
      {/* Liquid */}
      <g clipPath="url(#beakerClip)">
        <rect x="14" y="38" width="32" height="28" fill={liquid} />
        {/* Wavy top of liquid */}
        <path d="M14 38 Q22 34 30 38 T46 38 L46 42 L14 42 Z" fill={liquid} />
      </g>
      {/* Bubbles — three offset and looping */}
      <g clipPath="url(#beakerClip)" style={{ filter: `drop-shadow(0 0 4px ${glow})` }}>
        <circle cx="22" cy="62" r="2.4" fill="rgba(255,255,255,0.85)" className="lab-bubble" style={{ animationDelay: "0s" }} />
        <circle cx="30" cy="62" r="1.8" fill="rgba(255,255,255,0.85)" className="lab-bubble" style={{ animationDelay: "0.7s" }} />
        <circle cx="37" cy="62" r="2"   fill="rgba(255,255,255,0.85)" className="lab-bubble" style={{ animationDelay: "1.5s" }} />
      </g>
      {/* Glow halo */}
      <ellipse cx="30" cy="55" rx="14" ry="9" fill={glow} opacity="0.35" style={{ filter: "blur(6px)" }} />
    </svg>
  );
}

export function Flame({
  size = 36,
  hue = "var(--snap-flame)",
  hue2 = "var(--snap-yellow)",
}: { size?: number; hue?: string; hue2?: string }) {
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 40 56" fill="none" aria-hidden>
      <g className="lab-flicker" style={{ transformOrigin: "20px 48px" }}>
        {/* Outer flame */}
        <path
          d="M20 4 Q12 18 12 30 Q12 44 20 50 Q28 44 28 30 Q28 18 20 4 Z"
          fill={hue}
          style={{ filter: "drop-shadow(0 0 12px rgba(255,107,53,0.6))" }}
        />
        {/* Inner flame */}
        <path
          d="M20 14 Q15 22 15 32 Q15 42 20 46 Q25 42 25 32 Q25 22 20 14 Z"
          fill={hue2}
          opacity="0.85"
        />
        {/* Hot core */}
        <ellipse cx="20" cy="38" rx="3" ry="5" fill="white" opacity="0.8" />
      </g>
      {/* Wick */}
      <rect x="19" y="46" width="2" height="6" fill="var(--ctp-surface2)" />
      {/* Candle / base */}
      <rect x="14" y="50" width="12" height="6" rx="2" fill={hue} opacity="0.4" />
    </svg>
  );
}

export function OrbitSparkles({ size = 90 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden>
      <g className="lab-orbit" style={{ transformOrigin: "40px 40px" }}>
        <Sparkle cx={40} cy={8}  color="var(--snap-yellow)" />
        <Sparkle cx={68} cy={50} color="var(--snap-pink)" />
        <Sparkle cx={14} cy={56} color="var(--ctp-mauve)" />
      </g>
    </svg>
  );
}

function Sparkle({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill={color} />
    </g>
  );
}
