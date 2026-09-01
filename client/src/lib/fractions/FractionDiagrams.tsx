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
  eaten: "#c3bdb2", // muted warm grey — a part that has been eaten/taken (opt-in "eaten-left" scheme)
  left: "#f2952e", // clear orange — the part that is LEFT (the answer to "how much is left?")
  line: "#c9772f",
  ink: "#5a2d0c",
} as const;

const TAU = Math.PI * 2;
const START = -Math.PI / 2; // wedge 0 starts at the top

/** A pizza cut into exactly `n` equal wedges; the first `shaded` wedges are
 *  filled (e.g. the part eaten / topped). Optionally label each wedge 1/n. */
/** A pizza in `n` equal slices — exact by construction, which is the point.
 *  The story art cannot be trusted with a count (an image model asked for four
 *  quarters returns six, and asked for ten floors returns nine), so anywhere the
 *  maths depends on HOW MANY, the picture is drawn here instead.
 *    shaded  — the first `shaded` slices are highlighted (the fraction taken)
 *    eaten   — the LAST `eaten` slices are gone: an empty dashed wedge where a
 *              slice used to be, so "3 eaten, 1 left" is countable
 *    topping — what sits on the highlighted slices (olive / mushroom / pepperoni)
 *
 *  labelParts writes "1/n" INSIDE a wedge. It used to write it inside EVERY
 *  wedge, so a pizza teaching "one half" showed 1/2 twice and a pizza teaching
 *  "one fourth" showed 1/4 four times — which a G3 child reads as several
 *  different fractions rather than one fraction named once (flagged on the
 *  halves, fourths and birthday screens of the Fraction Pizzeria review). When
 *  the diagram NAMES a part (`shaded >= 1`) only that part is labelled. When
 *  nothing is shaded the diagram is showing the partition itself ("here are 4
 *  equal parts, each is 1/4"), so every wedge keeps its label.
 */
export function EqualPartsPizza({
  n,
  shaded = 0,
  eaten = 0,
  scheme,
  topping,
  size = 150,
  labelParts = false,
  gap = 0.03,
}: {
  n: number;
  shaded?: number;
  eaten?: number;
  /** "eaten-left": colour eaten parts GREY and the shaded (remaining) part
   *  ORANGE, matching the number line so the same colour never means two
   *  things. Default (undefined) keeps the classic cream-eaten / tomato-shaded. */
  scheme?: "eaten-left";
  topping?: "olive" | "mushroom" | "pepperoni";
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
          const isEaten = i >= n - eaten;
          const isShaded = !isEaten && i < shaded;
          const a = mid(i);
          const pr = R * (labelParts ? 0.8 : 0.62);
          const topCol = topping === "olive" ? "#3a3550" : topping === "mushroom" ? "#e8ddc8" : FD.pep;
          return (
            <g key={i}>
              {/* an eaten slice is an EMPTY place, not an absence: the wedge outline
                  stays so the child can count what is gone as well as what is left */}
              {/* fill:none is NOT empty here — the crust and rim discs are drawn
                  behind the wedges, so an unfilled slice still reads as cheese.
                  Paint the gap explicitly in the pale board colour. */}
              {/* eaten-left scheme: eaten = solid grey (taken, still counted), shaded = orange (left).
                  classic scheme: eaten = pale cream dashed (an empty place), shaded = tomato. */}
              <path d={wedgePath(i)}
                    fill={isEaten ? (scheme === "eaten-left" ? FD.eaten : FD.barEmpty) : isShaded ? (scheme === "eaten-left" ? FD.left : FD.shade) : FD.cheese}
                    stroke={isEaten && scheme !== "eaten-left" ? "#c2a985" : FD.line} strokeWidth={isEaten && scheme !== "eaten-left" ? 1.1 : 1.4}
                    strokeDasharray={isEaten && scheme !== "eaten-left" ? "3 2.5" : undefined} strokeLinejoin="round" />
              {/* topping sits on the slices the fraction names, so 1/4 olive READS as 1/4 */}
              {isShaded && topping && n <= 12 && [-0.42, 0, 0.42].map((off, k) => (
                <circle key={`t${i}-${k}`} cx={(CX + pr * 0.86 * Math.cos(a + off * 0.34)).toFixed(1)} cy={(CY + pr * 0.86 * Math.sin(a + off * 0.34)).toFixed(1)}
                        r={(R * 0.085).toFixed(1)} fill={topCol} stroke={FD.pepLine} strokeWidth="0.4" />
              ))}
              {!isShaded && !isEaten && n <= 12 && pep(CX + pr * Math.cos(a), CY + pr * Math.sin(a), R * 0.1, `p${i}`)}
              {labelParts && !isEaten && (shaded < 1 || isShaded) && (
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

/** A 0→1 BAR partitioned into `n` equal cells with the first `m` filled — the
 *  linear / area model in the Duolingo state-catalogue style: thin light
 *  structure (a hairline outline + dividers), a fill painted OVER the dividers
 *  it crosses (no per-cell strokes, no white gaps), and an optional numeral
 *  BELOW in the state's colour. ClassLab palette; `state` recolours the fill. */
export function FractionBar({
  n,
  m,
  width = 240,
  showLabel = true,
  state = "set",
}: {
  n: number;
  m: number;
  width?: number;
  showLabel?: boolean;
  state?: "empty" | "set" | "correct" | "incorrect";
}) {
  const fill = state === "correct" ? NL_COLORS.correct : state === "incorrect" ? NL_COLORS.incorrect : NL_COLORS.set;
  const filled = state === "empty" ? 0 : Math.max(0, Math.min(n, m));
  const X = 4, Y = 12, W = 152, H = 36, cw = W / n;
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <svg width="100%" viewBox="0 0 160 60" role="img" aria-label={`${m} of ${n}`} style={{ display: "block" }}>
        {/* structure: white cells + thin dividers */}
        <rect x={X} y={Y} width={W} height={H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2} />
        {Array.from({ length: n - 1 }).map((_, i) => {
          const px = X + cw * (i + 1);
          return <line key={i} x1={px} y1={Y} x2={px} y2={Y + H} stroke={NL_COLORS.track} strokeWidth={2} />;
        })}
        {/* the fill paints over the structure it covers */}
        {filled > 0 && <rect x={X} y={Y} width={cw * filled} height={H} fill={fill} />}
        {/* redraw the outline so the fill can't eat the left edge */}
        <rect x={X} y={Y} width={W} height={H} fill="none" stroke={NL_COLORS.track} strokeWidth={2} />
      </svg>
      {showLabel && (
        <div style={{ textAlign: "center", fontWeight: 900, fontSize: 15, marginTop: 4, color: filled > 0 ? fill : NL_COLORS.tick }}>{m}/{n}</div>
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
      {/* viewBox starts above 0: the top row of mark labels sits at y=4 with a
          ~5.6 ascender, so it drew above the frame and spilled onto whatever sat
          above the line. overflow:visible hid the fault instead of clipping it. */}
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

/** Palette for the number-line state model. Mirrors the Duolingo fraction
 *  state-catalogue ROLES (structure / set / correct / incorrect) but in
 *  ClassLab's warm fraction colours instead of the Duo blue-green-red. */
export const NL_COLORS = {
  track: "#eae3d5", // structure — the light 5px track (their #E5E5E5)
  tick: "#bcac90", // ticks + unreached numerals (their #AFAFAF)
  set: FD.shade, // tomato — a committed value (their #1CB0F6 Macaw)
  correct: "#5ab13f", // a graded-correct value (their #58CC02)
  incorrect: "#cf4033", // a graded-wrong value (their #FF4B4B)
} as const;

/** A 0→1 NUMBER LINE in the Duolingo state-catalogue geometry, ClassLab palette.
 *  Structure is a light 5px track with thin ticks (endpoints tall + always grey,
 *  interior short). A same-weight COLOUR fill is drawn OVER the track from 0 to
 *  the value, the interior passed ticks recolour, a pentagon marker sits BELOW
 *  the value, and the numerals live ABOVE the track (0/1 at the ends, the value
 *  over its marker) in the state's colour. No white dividers, no outline on the
 *  fill — fill paints over structure. `state` recolours the whole figure. */
export function NumberLineFill({
  n,
  m,
  from = 0,
  width = 300,
  state = "set",
  showValue = true,
  label,
  eaten,
}: {
  n: number;
  m: number;
  from?: number;
  width?: number;
  state?: "empty" | "set" | "correct" | "incorrect";
  showValue?: boolean;
  label?: string;
  /** Two-tone "eaten-left": paint 0→eaten/n GREY (eaten) and eaten/n→1 ORANGE
   *  (left), matching the pizza's eaten-left scheme so the number line reads the
   *  same way. When set, overrides the single-fill rendering below. */
  eaten?: number;
}) {
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const at = (frac: number) => 12 + clamp(frac) * 276; // track x: 12 → 288, PAD 12
  const Y = 26;
  const fill = state === "correct" ? NL_COLORS.correct : state === "incorrect" ? NL_COLORS.incorrect : NL_COLORS.set;
  const startF = clamp(from / n);
  const endF = clamp((from + m) / n);
  const hasFill = state !== "empty" && endF > startF;
  const valLabel = label ?? `${from + m}/${n}`;
  const marker = (cx: number) => `M${cx} 34 L${cx + 10} 44 L${cx + 10} 54 L${cx - 10} 54 L${cx - 10} 44 Z`;

  // Two-tone eaten-left: 0→eaten grey, eaten→1 orange (the LEFT part is the answer).
  if (eaten != null && eaten > 0 && eaten < n) {
    const splitF = eaten / n; // where eaten ends and "left" begins
    const leftMidF = (splitF + 1) / 2; // middle of the orange (left) region
    const leftLabel = label ?? `${n - eaten}/${n}`;
    return (
      <div style={{ width, maxWidth: "100%" }}>
        <svg width="100%" viewBox="0 -26 300 92" role="img" aria-label={`${n - eaten} of ${n} left on a number line`} style={{ display: "block", overflow: "visible" }}>
          <line x1={at(0)} y1={Y} x2={at(1)} y2={Y} stroke={NL_COLORS.track} strokeWidth={5} strokeLinecap="round" />
          <line x1={at(0)} y1={Y} x2={at(splitF)} y2={Y} stroke={FD.eaten} strokeWidth={5} strokeLinecap="round" />
          <line x1={at(splitF)} y1={Y} x2={at(1)} y2={Y} stroke={FD.left} strokeWidth={5} strokeLinecap="round" />
          {Array.from({ length: n + 1 }).map((_, i) => {
            const f = i / n, px = at(f), end = i === 0 || i === n;
            const col = end ? NL_COLORS.tick : f < splitF - 1e-9 ? FD.eaten : FD.left;
            const h = end ? 10 : 7;
            return <line key={i} x1={px} y1={Y - h} x2={px} y2={Y + h} stroke={col} strokeWidth={4} strokeLinecap="round" />;
          })}
          {/* pentagon marker under the LEFT (orange) region — that is what "how much is left?" asks */}
          <path d={marker(at(leftMidF))} fill={FD.left} />
          <g fontSize={15} fontWeight={800} textAnchor="middle">
            <text x={at(0)} y={-8} fill={NL_COLORS.tick}>0</text>
            <text x={at(1)} y={-8} fill={NL_COLORS.tick}>1</text>
            <text x={at(leftMidF)} y={68} fill={FD.left}>{leftLabel}</text>
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div style={{ width, maxWidth: "100%" }}>
      <svg width="100%" viewBox="0 -26 300 92" role="img" aria-label={`${m} of ${n} on a number line`} style={{ display: "block", overflow: "visible" }}>
        {/* track (structure) */}
        <line x1={at(0)} y1={Y} x2={at(1)} y2={Y} stroke={NL_COLORS.track} strokeWidth={5} strokeLinecap="round" />
        {/* colour fill over the track */}
        {hasFill && <line x1={at(startF)} y1={Y} x2={at(endF)} y2={Y} stroke={fill} strokeWidth={5} strokeLinecap="round" />}
        {/* ticks: endpoints tall + always grey; interior short, passed = fill */}
        {Array.from({ length: n + 1 }).map((_, i) => {
          const f = i / n;
          const px = at(f);
          const end = i === 0 || i === n;
          const passed = hasFill && !end && f > startF - 1e-9 && f < endF + 1e-9;
          const h = end ? 10 : 7;
          return <line key={i} x1={px} y1={Y - h} x2={px} y2={Y + h} stroke={passed ? fill : NL_COLORS.tick} strokeWidth={4} strokeLinecap="round" />;
        })}
        {/* pentagon marker below the value */}
        {hasFill && <path d={marker(at(endF))} fill={fill} />}
        {/* numerals above the track */}
        <g fontSize={15} fontWeight={800} textAnchor="middle">
          {(!hasFill || endF > 0.07) && <text x={at(0)} y={-8} fill={hasFill && startF < 0.001 ? fill : NL_COLORS.tick}>0</text>}
          {(!hasFill || endF < 0.93) && <text x={at(1)} y={-8} fill={hasFill && endF > 0.999 ? fill : NL_COLORS.tick}>1</text>}
          {hasFill && showValue && <text x={at(endF)} y={-8} fill={fill}>{valLabel}</text>}
        </g>
      </svg>
    </div>
  );
}

/** Two fraction bars stacked so the child can SEE which is bigger, the antidote
 *  to "bigger denominator = bigger fraction". */
export function CompareRow({ a, b, width = 240 }: { a: { n: number; m?: number }; b: { n: number; m?: number }; width?: number }) {
  const rows = [a, b];
  return (
    <div className="flex flex-col gap-2.5" style={{ width, maxWidth: "100%" }}>
      {rows.map((f, i) => (
        <div key={i} className="flex items-center gap-2.5">
          <span style={{ fontSize: 15, fontWeight: 900, color: NL_COLORS.set, minWidth: 34, textAlign: "right" }}>{f.m ?? 1}/{f.n}</span>
          <div className="flex-1 min-w-0">
            <FractionBar n={f.n} m={f.m ?? 1} showLabel={false} />
          </div>
        </div>
      ))}
    </div>
  );
}
