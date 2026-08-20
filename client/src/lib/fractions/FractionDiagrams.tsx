/* ── Fraction diagram kit, CODED, accurate, shared ─────────────────────────
 *  One visual language for fractions across the whole class: concept cards,
 *  quizzes, and the puzzle boards all use these SAME components, so a G3–4 child
 *  sees the identical representation everywhere. Math must be exact, so these are
 *  drawn in code (never AI): every part is truly equal.
 *
 *    • EqualPartsPizza, a pizza in exactly n EQUAL wedges (area model)
 *    • FractionBar    , a 0→1 bar in n equal segments, m shaded (linear / number-line model)
 *    • CompareRow     , two bars stacked to compare magnitudes ("which is bigger?")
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

  // a pepperoni disc, flat + bold (Duolingo-style)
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

/** A 0→1 bar partitioned into `n` equal segments with the first `m` shaded ,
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

/** A 0—1 NUMBER LINE: the axis with tick marks at each 1/`ticks`, end labels 0
 *  and 1, and a DOT plotted at each mark's position m/n — a fraction shown as a
 *  NUMBER with a home on the line (Grade-3 standard 3.NF.A.2, the model that turns
 *  "shapes you colour" into "numbers between 0 and 1"). Pass up to two `marks` so a
 *  child can SEE that 1/4 sits FARTHER from 0 than 1/8 (the antidote to "8 > 4 so
 *  1/8 is bigger"). `tone` picks a colour so two marks stay tellable apart. */
export function NumberLine({
  ticks,
  marks,
  width = 230,
}: {
  ticks: number;
  marks: { n: number; m: number; label?: string; tone?: "a" | "b" }[];
  width?: number;
}) {
  const PAD = 8; // left/right room in viewBox units so end labels/dots don't clip
  const AXIS = 100 - PAD * 2;
  const Y = 18; // axis height inside a 0..30 viewBox
  // clamp to [0,1] so a malformed mark (m>n from an authoring typo) can never
  // paint the dot/label off the axis (the svg is overflow:visible).
  const at = (frac: number) => PAD + Math.max(0, Math.min(1, frac)) * AXIS;
  const tone = (t?: "a" | "b") => (t === "b" ? "#2563eb" : FD.shade);
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <svg width="100%" viewBox="0 -8 100 40" role="img" aria-label="fraction on a number line" style={{ display: "block", overflow: "visible" }}>
        <line x1={at(0)} y1={Y} x2={at(1)} y2={Y} stroke={FD.line} strokeWidth="1.4" strokeLinecap="round" />
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const px = at(i / ticks);
          const end = i === 0 || i === ticks;
          return <line key={i} x1={px} y1={Y - (end ? 5 : 3)} x2={px} y2={Y + (end ? 5 : 3)} stroke={FD.line} strokeWidth={end ? 1.4 : 1} strokeLinecap="round" />;
        })}
        <text x={at(0)} y={28} textAnchor="middle" fontSize="6" fontWeight="800" fill={FD.ink}>0</text>
        <text x={at(1)} y={28} textAnchor="middle" fontSize="6" fontWeight="800" fill={FD.ink}>1</text>
        {(() => {
          // Group marks that land on the SAME point — two EQUIVALENT fractions
          // (e.g. 1/2 and 4/8) sit at the identical spot, so one dot with a merged
          // "1/2 = 4/8" label reads cleanly instead of two dots + labels stacking
          // on top of each other. Non-coincident marks stay separate.
          const groups: { pos: number; labels: string[]; tone?: "a" | "b" }[] = [];
          marks.forEach((mk) => {
            const pos = Math.max(0, Math.min(1, mk.m / mk.n));
            const label = mk.label ?? `${mk.m}/${mk.n}`;
            const g = groups.find((gr) => Math.abs(gr.pos - pos) < 0.001);
            if (g) g.labels.push(label);
            else groups.push({ pos, labels: [label], tone: mk.tone });
          });
          return groups.map((g, i) => {
            const px = at(g.pos);
            const col = tone(g.tone);
            // Stagger two rows so labels of nearby (not coincident) marks never
            // collide: even → higher row, odd → lower row.
            const labelY = 4 + (i % 2) * 6.5;
            return (
              <g key={i}>
                <line x1={px} y1={Y} x2={px} y2={labelY + 2} stroke={col} strokeWidth="1.1" strokeDasharray="1.5 1.5" />
                <circle cx={px} cy={Y} r="2.6" fill={col} stroke="#fff7e6" strokeWidth="1" />
                <text x={px} y={labelY} textAnchor="middle" fontSize="7" fontWeight="900" fill={col} style={{ paintOrder: "stroke", stroke: "#fff7e6", strokeWidth: 2 }}>{g.labels.join(" = ")}</text>
              </g>
            );
          });
        })()}
      </svg>
    </div>
  );
}

/** A clean 0→1 NUMBER LINE with a CHUNKY filled sweep (Duolingo-style, our
 *  warm palette): the axis is divided into `n` equal segments and a fat, rounded
 *  bar fills the fraction as a LENGTH, with white unit-dividers so a child can
 *  COUNT the filled parts. This is the "fraction as a length you can see" model,
 *  the same visual voice as the pizza wedges + bars. `from` lets a run start off
 *  0 (pattern / comparison rows); `m` is how many 1/n units are filled. */
export function NumberLineFill({
  n,
  m,
  from = 0,
  width = 220,
  showEnds = true,
  showLabel = false,
  accent = FD.shade, // tomato — our "this part is filled" colour
}: {
  n: number;
  m: number;
  from?: number;
  width?: number;
  showEnds?: boolean;
  showLabel?: boolean;
  accent?: string;
}) {
  // Deliberately SLIM: the card house-style is text-forward, so the line should
  // read as a light, elegant support — not a fat bar that dominates.
  const PAD = 7; // room so end labels never clip
  const AXIS = 100 - PAD * 2;
  const Y = 14;
  const at = (frac: number) => PAD + Math.max(0, Math.min(1, frac)) * AXIS;
  const start = Math.max(0, Math.min(n, from));
  const end = Math.max(start, Math.min(n, from + m));
  const hasFill = end > start;
  const FILL = 6.4; // bar thickness (slim)
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <svg width="100%" viewBox="0 0 100 24" role="img" aria-label={`${m} of ${n} on a number line`} style={{ display: "block", overflow: "visible" }}>
        {/* track */}
        <line x1={at(0)} y1={Y} x2={at(1)} y2={Y} stroke={FD.barEmpty} strokeWidth={1.8} strokeLinecap="round" />
        {/* segment ticks (end ticks a touch taller) */}
        {Array.from({ length: n + 1 }).map((_, i) => {
          const px = at(i / n);
          const endTick = i === 0 || i === n;
          const h = endTick ? 4.6 : 3;
          return <line key={i} x1={px} y1={Y - h} x2={px} y2={Y + h} stroke={FD.line} strokeWidth={endTick ? 1.5 : 1} strokeLinecap="round" opacity={endTick ? 0.9 : 0.7} />;
        })}
        {/* the fill + white unit dividers. A rounded RECT (not a stroked line) so
            the coloured LENGTH is EXACTLY the fraction — round caps would bulge
            past the endpoints and overstate m/n. */}
        {hasFill && (
          <>
            <rect x={at(start / n)} y={Y - FILL / 2} width={at(end / n) - at(start / n)} height={FILL} rx={FILL / 2} fill={accent} />
            {Array.from({ length: end - start - 1 }).map((_, i) => {
              const px = at((start + i + 1) / n);
              return <line key={i} x1={px} y1={Y - 2.2} x2={px} y2={Y + 2.2} stroke="#fff" strokeWidth={1.1} strokeLinecap="round" opacity={0.9} />;
            })}
          </>
        )}
        {showEnds && (
          <>
            <text x={at(0)} y={Y - 6.5} textAnchor="middle" fontSize={5} fontWeight={800} fill={FD.ink}>0</text>
            <text x={at(1)} y={Y - 6.5} textAnchor="middle" fontSize={5} fontWeight={800} fill={FD.ink}>1</text>
          </>
        )}
        {showLabel && (
          <text x={50} y={Y + 10} textAnchor="middle" fontSize={6} fontWeight={900} fill="#b45309">{from > 0 ? `${from}/${n} → ${end}/${n}` : `${m}/${n}`}</text>
        )}
      </svg>
    </div>
  );
}

/** Two fraction bars stacked so the child can SEE which is bigger, the antidote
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
