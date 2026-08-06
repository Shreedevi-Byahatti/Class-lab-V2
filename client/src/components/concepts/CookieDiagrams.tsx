/**
 * CookieDiagrams — the I-DO beats for THE COOKIE JAR.
 *
 * WHY THIS FILE EXISTS. A beat census across the repo:
 *
 *   lesson                beats image explainer diagram scene interaction question
 *   cookie-jar               15     7         0       0     0           0        5
 *   pizza-fractions          34    11        10       0     0           0       13
 *   world-cup-penalties      36    10        15      11     1           4        6
 *   tiny-l3-loops            28     5         1       0    14           0        8
 *   robo-big-day-out         41     0         0       0    41           0        0
 *
 * Cookie Jar was the only lesson in the product that TOLD A STORY and then
 * ASKED QUESTIONS without ever DEMONSTRATING anything in between. Seven static
 * story images, five multiple-choice questions, and three motionless
 * ten-frames. Every other lesson models the idea first — pizza and shootout
 * with explainers, robo and tiny with animated scenes.
 *
 * These are the missing middle: the moment the teacher says "watch this" and
 * the maths HAPPENS on screen. For an audience that cannot read a single
 * sentence, that demonstration is not a nice-to-have — it is the entire
 * teaching. Each diagram is therefore WORDLESS: numerals only, no prose, and
 * nothing that has to be read aloud to make sense.
 *
 * House conventions followed deliberately:
 *  - registered by string key into LESSON_DIAGRAMS, like the shootout set
 *  - fixed design-space viewBox, so nothing reflows across breakpoints
 *  - CSS-only entry animation, re-triggered on every visit because
 *    ConceptBeats remounts the whole slide subtree per beat (`key={safeIdx}`)
 *  - the overshoot curve cubic-bezier(.34,1.56,.64,1) for pops, as elsewhere
 *  - NO blanket reduced-motion kill: the movement IS the lesson here, exactly
 *    as the robot moving is the lesson in the maze. Individual long loops are
 *    calmed instead.
 *  - ten-frames fill TOP-LEFT first, matching the deck, the board's plate and
 *    the board's jar (all three now agree).
 */

const DOUGH = "#d69a56";
const DOUGH_DARK = "#9d6a2f";
const CHIP = "#58320f";
const INK = "#5c3a12";
const FRAME = "rgba(122,86,44,.42)";
const GAP_FILL = "rgba(120,90,55,.10)";

/** One cookie, drawn not photographed, so it scales cleanly at any size. */
function Cookie({ cx, cy, r, delay, pop = true }: {
  cx: number; cy: number; r: number; delay: number; pop?: boolean;
}) {
  return (
    <g className={pop ? "ck-pop" : undefined}
      style={{ animationDelay: `${delay}ms`, transformBox: "fill-box", transformOrigin: "center" }}>
      <circle cx={cx} cy={cy} r={r} fill={DOUGH} stroke={DOUGH_DARK} strokeWidth={r * 0.16} />
      <circle cx={cx - r * 0.34} cy={cy - r * 0.28} r={r * 0.15} fill={CHIP} />
      <circle cx={cx + r * 0.3} cy={cy - r * 0.06} r={r * 0.13} fill={CHIP} />
      <circle cx={cx - r * 0.05} cy={cy + r * 0.36} r={r * 0.12} fill={CHIP} />
    </g>
  );
}

/** An empty slot: a countable hole. The gaps are the lesson, so they are drawn
 *  as boldly as the cookies. */
function Slot({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return <circle cx={cx} cy={cy} r={r} fill={GAP_FILL} stroke={FRAME} strokeWidth={2.5} strokeDasharray="7 6" />;
}

/** A ten-frame outline, 5 across x 2 down — the shape the whole lesson rests on. */
function Frame({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#fffaf2" stroke={INK} strokeWidth={3} opacity={0.9} />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={FRAME} strokeWidth={2} />
      {[1, 2, 3, 4].map((i) => (
        <line key={i} x1={x + (w / 5) * i} y1={y} x2={x + (w / 5) * i} y2={y + h} stroke={FRAME} strokeWidth={2} />
      ))}
    </g>
  );
}

/** Cell centre for slot `i` of a 5x2 frame, filling top-left first. */
function cell(i: number, x: number, y: number, w: number, h: number) {
  const c = i % 5, r = Math.floor(i / 5);
  return { cx: x + (w / 5) * (c + 0.5), cy: y + (h / 2) * (r + 0.5) };
}

const CSS = `
@keyframes ck-pop   { 0%{transform:scale(0) translateY(-14px);opacity:0} 62%{transform:scale(1.18) translateY(2px);opacity:1} 100%{transform:scale(1) translateY(0);opacity:1} }
@keyframes ck-in    { 0%{opacity:0;transform:translateY(10px)} 100%{opacity:1;transform:translateY(0)} }
@keyframes ck-slideR{ 0%{transform:translateX(0)} 100%{transform:translateX(var(--dx))} }
@keyframes ck-count { 0%{opacity:0;transform:scale(.4)} 55%{opacity:1;transform:scale(1.25)} 100%{opacity:1;transform:scale(1)} }
@keyframes ck-glow  { 0%,100%{opacity:.25} 50%{opacity:.7} }
@keyframes ck-tenIn { 0%{opacity:0;transform:scale(.5)} 60%{opacity:1;transform:scale(1.22)} 100%{opacity:1;transform:scale(1)} }
.ck-pop   { animation: ck-pop .42s cubic-bezier(.34,1.56,.64,1) both }
.ck-in    { animation: ck-in .4s ease-out both }
.ck-slide { animation: ck-slideR .7s cubic-bezier(.5,0,.3,1) both }
.ck-count { animation: ck-count .34s cubic-bezier(.34,1.56,.64,1) both }
.ck-glow  { animation: ck-glow 1.8s ease-in-out infinite }
.ck-ten   { animation: ck-tenIn .5s cubic-bezier(.34,1.56,.64,1) both }
@media (prefers-reduced-motion: reduce) { .ck-glow { animation: none } }
`;

/** A FIXED-SIZE frame, matching `LessonDiagrams.Frame` (shootout's diagrams run
 *  500x154 to 500x202). The first cut used `w-full h-full`, so the SVG expanded
 *  to fill the whole explainer card: it pushed the slide's title up until it
 *  was CLIPPED off the top edge, and left the drawing bottom-heavy. A diagram
 *  supports the card, it does not get to size it. */
function Wrap({ h = 200, children }: { h?: number; children: React.ReactNode }) {
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: 520, height: h, maxWidth: "100%" }}>
      <style>{CSS}</style>
      <svg viewBox={`0 0 520 ${h}`} width="100%" height="100%" className="absolute inset-0" role="img">
        {children}
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 1 · COUNT ONE BY ONE — one tap, one cookie, and the LAST number is how many.
 *     Five cookies land in order, each with its counting numeral appearing as
 *     it lands, and the fifth numeral stays big. That final "5" is the whole
 *     idea of cardinality, which is the actual target of step 2.
 * ────────────────────────────────────────────────────────────────────────── */
function CountOneByOne() {
  const N = 5, r = 26, y = 62;
  const startX = 112, gap = 72;
  const lastX = startX + (N - 1) * gap;
  return (
    <Wrap>
      {Array.from({ length: N }).map((_, i) => {
        const cx = startX + i * gap;
        return (
          <g key={i}>
            <Cookie cx={cx} cy={y} r={r} delay={i * 460} />
            {/* the counting numeral sits BELOW the cookie and ABOVE the bracket.
                It used to be placed at cookie+78 while the bracket sat at 214,
                so the green line ran straight through the digits. */}
            <text className="ck-count"
              x={cx} y={y + 56} textAnchor="middle"
              fontSize={i === N - 1 ? 40 : 28} fontWeight={900}
              fill={i === N - 1 ? "#2f8f4e" : INK}
              style={{ animationDelay: `${i * 460 + 160}ms`, transformBox: "fill-box", transformOrigin: "center" }}>
              {i + 1}
            </text>
          </g>
        );
      })}
      {/* "the last number is how many" — restated under a bracket */}
      <g className="ck-in" style={{ animationDelay: `${N * 460 + 260}ms` }}>
        <path d={`M ${startX - 30} 132 L ${startX - 30} 144 L ${lastX + 30} 144 L ${lastX + 30} 132`}
          fill="none" stroke="#2f8f4e" strokeWidth={4} strokeLinecap="round" />
        <text x={(startX + lastX) / 2} y={188} textAnchor="middle"
          fontSize={42} fontWeight={900} fill="#2f8f4e">{N}</text>
      </g>
    </Wrap>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2 · FIVE AND SOME MORE — the top row always holds five, so 7 is "five and
 *     two". The top row fills as one block, THEN the extras land below, so the
 *     child sees the five-structure rather than counting from one every time.
 * ────────────────────────────────────────────────────────────────────────── */
function FiveAndSomeMore() {
  const held = 7;
  const X = 118, Y = 44, W = 270, H = 100, r = 21;
  return (
    <Wrap>
      <Frame x={X} y={Y} w={W} h={H} />
      {Array.from({ length: 10 }).map((_, i) => {
        const { cx, cy } = cell(i, X, Y, W, H);
        if (i >= held) return <Slot key={i} cx={cx} cy={cy} r={r} />;
        // the top row lands as ONE block — that is the five-structure — and the
        // extras land one at a time after it
        const delay = i < 5 ? 120 : 900 + (i - 5) * 380;
        return <Cookie key={i} cx={cx} cy={cy} r={r} delay={delay} />;
      })}
      <g className="ck-in" style={{ animationDelay: "620ms" }}>
        <text x={X + W / 2} y={Y - 14} textAnchor="middle" fontSize={30} fontWeight={900} fill={INK}>5</text>
      </g>
      <g className="ck-in" style={{ animationDelay: "1700ms" }}>
        <text x={X + W * 0.2} y={Y + H + 36} textAnchor="middle" fontSize={30} fontWeight={900} fill={INK}>2</text>
      </g>
      <g className="ck-ten" style={{ animationDelay: "2050ms", transformBox: "fill-box", transformOrigin: "center" }}>
        <text x={X + W + 62} y={Y + H / 2 + 14} textAnchor="middle"
          fontSize={48} fontWeight={900} fill="#2f8f4e">7</text>
      </g>
    </Wrap>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3 · MAKE TEN — the centre of the whole lesson, and the beat that used to
 *     render a bouncing dragon. Two plates of 6 and 4 slide together and their
 *     cookies land in one ten-frame, which then reads 10. The child sees the
 *     PARTS become the WHOLE; the numerals stay on screen throughout so the
 *     bond 6 + 4 = 10 is written down, not merely implied.
 * ────────────────────────────────────────────────────────────────────────── */
function MakeTen() {
  const A = 6, B = 4, r = 20;
  const PY = 40;                                  // the two PARTS
  const FX = 122, FY = 84, FW = 270, FH = 94;     // the WHOLE
  const EY = FY + FH + 42;                        // the number sentence
  return (
    <Wrap h={236}>
      {/* PART ONE */}
      <g className="ck-in">
        <ellipse cx={128} cy={PY} rx={88} ry={32} fill="#fffaf2" stroke={INK} strokeWidth={3} />
        {Array.from({ length: A }).map((_, i) => (
          <Cookie key={i} cx={128 - 52 + (i % 3) * 52} cy={PY - 13 + Math.floor(i / 3) * 26} r={11} delay={90 + i * 70} />
        ))}
        <text x={34} y={PY + 12} textAnchor="middle" fontSize={36} fontWeight={900} fill={INK}>{A}</text>
      </g>

      {/* PART TWO */}
      <g className="ck-in" style={{ animationDelay: "160ms" }}>
        <ellipse cx={392} cy={PY} rx={70} ry={32} fill="#fffaf2" stroke={INK} strokeWidth={3} />
        {Array.from({ length: B }).map((_, i) => (
          <Cookie key={i} cx={392 - 28 + (i % 2) * 56} cy={PY - 13 + Math.floor(i / 2) * 26} r={11} delay={250 + i * 70} />
        ))}
        <text x={486} y={PY + 12} textAnchor="middle" fontSize={36} fontWeight={900} fill={INK}>{B}</text>
      </g>

      {/* THE WHOLE — six arrive first, then four, so the child sees two GROUPS */}
      <g className="ck-in" style={{ animationDelay: "760ms" }}>
        <Frame x={FX} y={FY} w={FW} h={FH} />
      </g>
      {Array.from({ length: 10 }).map((_, i) => {
        const { cx, cy } = cell(i, FX, FY, FW, FH);
        const delay = i < A ? 1000 + i * 110 : 1900 + (i - A) * 150;
        return <Cookie key={i} cx={cx} cy={cy} r={19} delay={delay} />;
      })}

      {/* the bond, written down */}
      <g className="ck-in" style={{ animationDelay: "1000ms" }}>
        <text x={FX + FW / 2 - 66} y={EY} textAnchor="middle" fontSize={36} fontWeight={900} fill={INK}>{A}</text>
        <text x={FX + FW / 2 - 28} y={EY} textAnchor="middle" fontSize={36} fontWeight={900} fill={INK}>+</text>
      </g>
      <g className="ck-in" style={{ animationDelay: "1900ms" }}>
        <text x={FX + FW / 2 + 8} y={EY} textAnchor="middle" fontSize={36} fontWeight={900} fill={INK}>{B}</text>
        <text x={FX + FW / 2 + 44} y={EY} textAnchor="middle" fontSize={36} fontWeight={900} fill={INK}>=</text>
      </g>
      <g className="ck-ten" style={{ animationDelay: "2500ms", transformBox: "fill-box", transformOrigin: "center" }}>
        <text x={FX + FW / 2 + 96} y={EY} textAnchor="middle" fontSize={42} fontWeight={900} fill="#2f8f4e">10</text>
      </g>
    </Wrap>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4 · THE MISSING PART — a jar holding 8 with 2 holes. The holes pulse, then
 *     exactly two cookies fly in and fill them. This is the inverse of make-ten
 *     and the target of the hardest board, and it is the one idea the lesson
 *     previously introduced with no demonstration at all.
 * ────────────────────────────────────────────────────────────────────────── */
function MissingPart() {
  const held = 8, r = 21;
  const X = 118, Y = 34, W = 270, H = 100;
  return (
    <Wrap>
      <Frame x={X} y={Y} w={W} h={H} />
      {Array.from({ length: 10 }).map((_, i) => {
        const { cx, cy } = cell(i, X, Y, W, H);
        if (i < held) return <Cookie key={i} cx={cx} cy={cy} r={r} delay={90 + i * 60} />;
        return (
          <g key={i}>
            <Slot cx={cx} cy={cy} r={r} />
            {/* the GAP announces itself before anything fills it — counting the
                holes is the trick this whole step turns on */}
            <circle className="ck-glow" cx={cx} cy={cy} r={r + 4} fill="none"
              stroke="#e0932a" strokeWidth={4} style={{ animationDelay: `${(i - held) * 240}ms` }} />
            <Cookie cx={cx} cy={cy} r={r} delay={1750 + (i - held) * 420} />
          </g>
        );
      })}
      <g className="ck-in" style={{ animationDelay: "700ms" }}>
        <text x={X - 40} y={Y + H / 2 + 12} textAnchor="middle" fontSize={38} fontWeight={900} fill={INK}>8</text>
      </g>
      <g className="ck-in" style={{ animationDelay: "1150ms" }}>
        <text x={X + W + 44} y={Y + H / 2 + 12} textAnchor="middle" fontSize={38} fontWeight={900} fill="#e0932a">?</text>
      </g>
      <g className="ck-ten" style={{ animationDelay: "2400ms", transformBox: "fill-box", transformOrigin: "center" }}>
        <text x={X + W + 44} y={Y + H / 2 + 12} textAnchor="middle" fontSize={42} fontWeight={900} fill="#2f8f4e">2</text>
      </g>
      <g className="ck-in" style={{ animationDelay: "2750ms" }}>
        <text x={X + W / 2} y={Y + H + 46} textAnchor="middle" fontSize={34} fontWeight={900} fill={INK}>
          8 + 2 = <tspan fill="#2f8f4e">10</tspan>
        </text>
      </g>
    </Wrap>
  );
}

export const COOKIE_DIAGRAMS: Record<string, React.ComponentType> = {
  "count-one-by-one": CountOneByOne,
  "five-and-some-more": FiveAndSomeMore,
  "make-ten": MakeTen,
  "missing-part": MissingPart,
};
