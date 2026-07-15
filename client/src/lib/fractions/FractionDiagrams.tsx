/* ── Fraction diagram kit — CODED, accurate, shared ─────────────────────────
 *  One visual language for fractions across the whole class: concept cards,
 *  quizzes, and the puzzle boards all use these SAME components, so a G3–4 child
 *  sees the identical representation everywhere. Math must be exact, so these are
 *  drawn in code (never AI): every part is truly equal.
 *
 *    • EqualPartsPizza — a pizza in exactly n EQUAL wedges (area model)
 *    • FractionBar     — a 0→1 bar in n equal segments, m shaded (linear / number-line model)
 *    • CompareRow      — two bars stacked to compare magnitudes ("which is bigger?")
 *
 *  Shared palette (matches the pizza board + kitchen theme). */

export const FD = {
  crust: "#d98a34", // bold outer crust
  rim: "#f2b457", // inner rim highlight
  cheese: "#ffcf47", // FLAT bright cheese (Duolingo-style, no gradient)
  cheese0: "#ffe7a0", // (kept for compat)
  cheese1: "#eab54a",
  shade: "#ef6a4d", // a bold tomato-shaded part (the fraction taken)
  pep: "#d5402c", // pepperoni
  pepLine: "#9e2a1e",
  barEmpty: "#f6ead0",
  barFill: "#ffcf47",
  line: "#c9772f",
  ink: "#5a2d0c",
} as const;

const TAU = Math.PI * 2;
const START = -Math.PI / 2; // wedge 0 starts at the top

/** A pizza cut into exactly `n` equal wedges; the first `shaded` wedges are
 *  filled (e.g. the part eaten / topped). Optionally label each wedge 1/n. */
export function EqualPartsPizza({
  n,
  shaded = 0,
  size = 150,
  labelParts = false,
  gap = 0.03,
}: {
  n: number;
  shaded?: number;
  size?: number;
  labelParts?: boolean;
  gap?: number;
}) {
  const CX = 50;
  const CY = 50;
  const R = 44;
  const wedgePath = (i: number) => {
    if (n <= 1) return "";
    const step = TAU / n;
    const a0 = START + i * step + gap / 2;
    const a1 = START + (i + 1) * step - gap / 2;
    const x0 = CX + R * Math.cos(a0);
    const y0 = CY + R * Math.sin(a0);
    const x1 = CX + R * Math.cos(a1);
    const y1 = CY + R * Math.sin(a1);
    const large = step > Math.PI ? 1 : 0;
    return `M ${CX} ${CY} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
  };
  const mid = (i: number) => START + (i + 0.5) * (TAU / n);

  // a pepperoni disc — flat + bold (Duolingo-style)
  const pep = (px: number, py: number, r: number, key: string) => (
    <circle key={key} cx={px.toFixed(1)} cy={py.toFixed(1)} r={r.toFixed(1)} fill={FD.pep} stroke={FD.pepLine} strokeWidth="0.5" />
  );
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`pizza in ${n} equal parts`}>
      <circle cx={CX} cy={CY} r={R + 4.5} fill={FD.crust} />
      <circle cx={CX} cy={CY} r={R + 1.5} fill={FD.rim} />
      {n <= 1 ? (
        <>
          <circle cx={CX} cy={CY} r={R} fill={shaded >= 1 ? FD.shade : FD.cheese} stroke={FD.line} strokeWidth="1.4" />
          {shaded < 1 && [[-0.42, -0.28], [0.34, -0.36], [0.44, 0.22], [-0.2, 0.44], [-0.5, 0.18], [0.1, 0.02]].map(([dx, dy], i) => pep(CX + R * dx, CY + R * dy, R * 0.11, `w${i}`))}
        </>
      ) : (
        Array.from({ length: n }).map((_, i) => {
          const isShaded = i < shaded;
          const a = mid(i);
          const pr = R * (labelParts ? 0.8 : 0.62);
          return (
            <g key={i}>
              <path d={wedgePath(i)} fill={isShaded ? FD.shade : FD.cheese} stroke={FD.line} strokeWidth="1.4" strokeLinejoin="round" />
              {/* a pepperoni on each cheese slice (shaded slices stay clean so the fraction reads) */}
              {!isShaded && n <= 12 && pep(CX + pr * Math.cos(a), CY + pr * Math.sin(a), R * 0.1, `p${i}`)}
              {labelParts && (
                <text x={(CX + R * 0.55 * Math.cos(a)).toFixed(1)} y={(CY + R * 0.55 * Math.sin(a)).toFixed(1)} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="900" fill={FD.ink} style={{ paintOrder: "stroke", stroke: "#fff7e6", strokeWidth: 2.5 }}>
                  1/{n}
                </text>
              )}
            </g>
          );
        })
      )}
    </svg>
  );
}

/** A 0→1 bar partitioned into `n` equal segments with the first `m` shaded —
 *  the linear / number-line model (fraction as a length/magnitude). */
export function FractionBar({
  n,
  m,
  width = 240,
  showEnds = true,
  showLabel = true,
  fill = FD.barFill,
}: {
  n: number;
  m: number;
  width?: number;
  showEnds?: boolean;
  showLabel?: boolean;
  fill?: string;
}) {
  const segW = 100 / n;
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <svg width="100%" viewBox="0 0 100 16" preserveAspectRatio="none" role="img" aria-label={`${m} of ${n}`} style={{ display: "block" }}>
        <rect x="0" y="2" width="100" height="12" rx="1.5" fill={FD.barEmpty} stroke={FD.line} strokeWidth="0.7" />
        {Array.from({ length: n }).map((_, i) => (
          <rect key={i} x={(i * segW).toFixed(3)} y="2" width={segW.toFixed(3)} height="12" fill={i < m ? fill : "transparent"} stroke={FD.line} strokeWidth="0.5" />
        ))}
      </svg>
      {(showEnds || showLabel) && (
        <div className="flex items-center justify-between mt-0.5" style={{ fontSize: 11, fontWeight: 800, color: FD.ink }}>
          {showEnds ? <span>0</span> : <span />}
          {showLabel && <span style={{ color: "#b45309" }}>{m}/{n}</span>}
          {showEnds ? <span>1</span> : <span />}
        </div>
      )}
    </div>
  );
}

/** Two fraction bars stacked so the child can SEE which is bigger — the antidote
 *  to "bigger denominator = bigger fraction". */
export function CompareRow({ a, b, width = 240 }: { a: { n: number; m?: number }; b: { n: number; m?: number }; width?: number }) {
  const rows = [a, b];
  return (
    <div className="flex flex-col gap-2" style={{ width, maxWidth: "100%" }}>
      {rows.map((f, i) => (
        <div key={i} className="flex items-center gap-2">
          <span style={{ fontSize: 15, fontWeight: 900, color: "#b45309", minWidth: 34, textAlign: "right" }}>{f.m ?? 1}/{f.n}</span>
          <div className="flex-1 min-w-0">
            <FractionBar n={f.n} m={f.m ?? 1} showEnds={false} showLabel={false} />
          </div>
        </div>
      ))}
    </div>
  );
}
