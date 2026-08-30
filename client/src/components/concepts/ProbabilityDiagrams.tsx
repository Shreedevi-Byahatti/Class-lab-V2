/**
 * Coded concept diagrams for the G7 probability lesson.
 *
 * Why this file exists: the lesson shipped seventeen explainer slides and not
 * one of them carried a diagram. Seventeen screens of paragraph-and-bullets in a
 * row is the reason it read as a worksheet. Every maths lesson in this repo
 * teaches through a picture — the place-value chart, the fraction bars, the
 * number line — and this one was teaching through prose.
 *
 * House grammar, copied from LessonDiagrams so the whole product speaks one
 * language: a `Frame` at natural size, white cards with a 2.6 ink stroke,
 * accent-tinted headers at 10% alpha, big numerals, a staggered `ld-rise`
 * entrance, and ONE takeaway sentence in ink along the bottom.
 *
 * Colour is load-bearing and consistent across every diagram AND every board:
 *   BLUE   = the outcome we are counting / hoping for
 *   SLATE  = everything else
 *   AMBER  = the truth: the theoretical value, the claim, the reference line
 *   GREEN  = supported by evidence · RED = not supported
 * A child is asked to compare a diagram against a board twenty minutes later, so
 * a hue that drifts between them is a bug in the teaching, not just the styling.
 */
import { Frame, fx, INK, OPEN_GREEN, COVER_RED } from "@/components/concepts/LessonDiagrams";

/* DS = 1.26 used to multiply every Frame here, and it did nothing. `Frame` sets
 * `width: w` under `maxWidth: 100%`, and every W is >= 430, so W * 1.26 >= 542
 * always exceeded the ~512px card and got clamped straight back; it cancels out
 * of the aspect ratio too. Its only real effect was to hide that the viewBox
 * widths vary from 430 to 512 — a 19% spread. Because each diagram was scaled to
 * the SAME card width, that spread became a type-size spread: an identical
 * `fontSize={13}` label rendered at 15.5 CSS px on the count-divide slide and
 * 13.0 on the next one along.
 *
 * Passing the natural W instead means a diagram renders at its authored size (all
 * are under the card width), so 13px is 13px on every slide. Type consistency
 * across consecutive slides is worth more than every picture being exactly as
 * wide as every other. */

const BLUE = "#3b82f6";
const SLATE = "#cbd5e1";
const AMBER = "#b45309";
const SUB = "#475069";
const GRID = "#e2e8f0";

/** The lesson's takeaway line: one sentence, ink, along the bottom of the card. */
function Takeaway({ cx, y, children }: { cx: number; y: number; children: React.ReactNode }) {
  return (
    <text x={cx} y={y} textAnchor="middle" fontSize={14.5} fontWeight={800} fill={INK}>
      {children}
    </text>
  );
}

/** THE spinner — 3 blue, 2 red, 2 green, 1 yellow. One object, drawn the same
 *  way everywhere it appears, so "3 out of 8" on the formula slide and "3 out of
 *  8" in step 4 are visibly the same thing rather than two similar pictures. */
export function SpinnerPie({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const seg = 360 / 8;
  const fills = ["#3b82f6", "#3b82f6", "#3b82f6", "#be2032", "#be2032", "#2b8a3e", "#2b8a3e", "#eab308"];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 3} fill={INK} />
      {fills.map((f, i) => {
        const a = i * seg, b = (i + 1) * seg, large = b - a > 180 ? 1 : 0;
        return <path key={i} d={`M ${cx} ${cy} L ${cx + r * Math.cos(rad(a))} ${cy + r * Math.sin(rad(a))} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(rad(b))} ${cy + r * Math.sin(rad(b))} Z`} fill={f} stroke="#ffffff" strokeWidth={2} />;
      })}
      <circle cx={cx} cy={cy} r={7} fill={INK} />
    </g>
  );
}

/** A pie of `n` equal sectors with the first `hit` tinted (the 70/30 lab dial). */
function Pie({ cx, cy, r, n, hit, hitColor = BLUE }: { cx: number; cy: number; r: number; n: number; hit: number; hitColor?: string }) {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const seg = 360 / n;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 2.5} fill={INK} />
      {Array.from({ length: n }, (_, i) => {
        const a = i * seg, b = (i + 1) * seg;
        const large = b - a > 180 ? 1 : 0;
        const d = `M ${cx} ${cy} L ${cx + r * Math.cos(rad(a))} ${cy + r * Math.sin(rad(a))} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(rad(b))} ${cy + r * Math.sin(rad(b))} Z`;
        return <path key={i} d={d} fill={i < hit ? hitColor : "#f8fafc"} stroke={INK} strokeWidth={1.4} />;
      })}
    </g>
  );
}

/* ─── 1 · the 0-to-1 scale ───────────────────────────────────────────────── */
/* ─── the 0-to-1 line, ONE implementation ────────────────────────────────────
 *
 *  This lesson shipped THREE different number lines: a slide diagram, a dead
 *  `probScale` figure, and — the one a child actually dragged — a plain HTML
 *  gradient bar with no ticks and no numerals on it at all. A number line with
 *  no numbers is not a number line, and teaching on one drawing then testing on
 *  a different one is the reason the scale never landed.
 *
 *  The geometry here is the house one, lifted from `NumberLineFill`
 *  (`lib/fractions/FractionDiagrams.tsx:263`) and its state catalogue
 *  (`preview-numberline.tsx`): a light track at a fixed weight, a colour fill
 *  drawn OVER it at the SAME weight, endpoint ticks tall and interior ticks
 *  short, numerals ABOVE the track, and a pentagon marker BELOW the value. Only
 *  the palette changes — probability is blue, not the fraction world's tomato.
 *
 *  Probability is continuous, so `value` is a real number rather than m/n, and
 *  the ticks are the five named anchors instead of n equal parts. Everything
 *  else is the shipped grammar, so the scale reads like the rest of the maths
 *  ladder instead of like a one-off. */

export const PROB_ANCHORS = [
  { at: 0, word: "Impossible" },
  { at: 0.25, word: "Unlikely" },
  { at: 0.5, word: "Even chance" },
  { at: 0.75, word: "Likely" },
  { at: 1, word: "Certain" },
] as const;

const PL = {
  track: "#dfe5ee",
  tick: "#aeb8c9",
  set: "#2563eb",
  correct: "#15803d",
  incorrect: "#b91c1c",
} as const;

/** Format a probability the way the lesson writes it: 0 and 1 bare, everything
 *  else as a leading-dot decimal (.25), never a percentage. The activity used to
 *  read out "50%" under a line labelled in decimals — two notations for one
 *  axis, which is the same fault as comparing 1/2 against 0.35. */
export function probLabel(v: number) {
  if (v === 0 || v === 1) return String(v);
  return v.toFixed(2).replace(/^0/, "").replace(/0$/, "");
}

export type ProbLineState = "empty" | "set" | "correct" | "incorrect";

/** The lesson's single number line. Used by the concept slide, by the drag
 *  activity, and by any beat that needs to point at a value — so the child is
 *  always looking at the same object. */
export function ProbLine({
  value,
  state = "set",
  words = false,
  loose = false,
  valueLabel,
  trail,
  band,
  claim,
  marks,
  width = 460,
}: {
  value?: number;
  state?: ProbLineState;
  /** Show the five word anchors under the track (the teaching slide does; the
   *  drag activity does not, because the words are what it is assessing). */
  words?: boolean;
  /** "Only the ends are fixed" mode: interior ticks go dashed and each interior
   *  word gets a slide-arrow under it, while the ends are marked fixed. Same
   *  line, different claim about it — which is the whole point of drawing it
   *  with the same component instead of a fourth bespoke one. */
  loose?: boolean;
  valueLabel?: string;
  /** Earlier estimates of the same quantity, oldest first. Drawn as fading
   *  hollow ticks so a child can SEE an estimate swing early and settle late —
   *  which is the whole of "how much evidence you have is part of the answer". */
  trail?: number[];
  /** An honest-variation band: where results from a TRUTHFUL source actually
   *  landed. Turns "is this far off?" from a feeling into a comparison. */
  band?: [number, number];
  /** The claimed value, marked separately from the measured one. */
  claim?: number;
  /** Named results to compare on one line, each with its own marker and label.
   *  Labels alternate above/below their pentagon so two nearby marks never print
   *  through each other. */
  marks?: { at: number; label: string; tone?: "good" | "bad" }[];
  width?: number;
}) {
  const W = 460, PAD = 30, Y = 30;
  const showWords = words || loose;
  /* loose mode draws a pin + the word "fixed" under each end, which lands at
   * y=122; a 150-tall box tops out at y=120 and clipped it by 4.5px. */
  const H = loose ? 162 : marks?.length ? 148 : showWords ? 132 : 104;
  const at = (v: number) => PAD + Math.max(0, Math.min(1, v)) * (W - PAD * 2);
  const col = state === "correct" ? PL.correct : state === "incorrect" ? PL.incorrect : PL.set;
  const has = state !== "empty" && value != null;
  // pentagon, house shape: flat top under the track, point-free base
  const marker = (cx: number) => `M${cx} 41 L${cx + 11} 52 L${cx + 11} 64 L${cx - 11} 64 L${cx - 11} 52 Z`;
  return (
    <svg
      width="100%"
      viewBox={`0 -30 ${W} ${H}`}
      style={{ display: "block", maxWidth: width, margin: "0 auto" }}
      role="img"
      aria-label={has ? `probability scale, marker at ${probLabel(value!)}` : "probability scale from 0 to 1"}
    >
      {/* The honest band is NARROW on purpose — that is the finding — so at 16%
       *  opacity it was an 8px sliver nobody could see under a caption calling it
       *  "the shaded band". It needs a fill you can find and an edge. */}
      {band ? (
        <g>
          <rect x={at(band[0])} y={Y - 17} width={Math.max(5, at(band[1]) - at(band[0]))} height={34} rx={4}
                fill="#f59e0b" opacity={0.34} stroke="#b45309" strokeWidth={1.6} />
          <text x={at((band[0] + band[1]) / 2)} y={Y - 24} textAnchor="middle" fontSize={10.5} fontWeight={900} fill="#b45309">
            honest 40%
          </text>
        </g>
      ) : null}
      <line x1={at(0)} y1={Y} x2={at(1)} y2={Y} stroke={PL.track} strokeWidth={6} strokeLinecap="round" />
      {claim != null ? (
        <g>
          <line x1={at(claim)} y1={Y - 20} x2={at(claim)} y2={Y + 20} stroke="#b45309" strokeWidth={3.5} strokeLinecap="round" />
          {!band ? (
            <text x={at(claim)} y={Y + 36} textAnchor="middle" fontSize={11.5} fontWeight={900} fill="#b45309">claimed</text>
          ) : null}
        </g>
      ) : null}
      {has && value! > 0 && (
        <line x1={at(0)} y1={Y} x2={at(value!)} y2={Y} stroke={col} strokeWidth={6} strokeLinecap="round" />
      )}
      {PROB_ANCHORS.map((a) => {
        const end = a.at === 0 || a.at === 1;
        const passed = has && !end && a.at <= value! + 1e-9;
        const h = end ? 13 : 8;
        return (
          <g key={a.at}>
            <line
              x1={at(a.at)} y1={Y - h} x2={at(a.at)} y2={Y + h}
              stroke={passed ? col : end ? INK : PL.tick}
              strokeWidth={end ? 4.5 : 4}
              strokeLinecap="round"
              strokeDasharray={loose && !end ? "3.5 3.5" : undefined}
            />
            {/* The numerals the activity was missing entirely. An anchor drops
             *  out when the marker's own label would land on top of it — the
             *  same trick NumberLineFill uses for its 0 and 1
             *  (`FractionDiagrams.tsx:309`). */}
            {!(has && !end && Math.abs(a.at - value!) < 0.07) && (
              <text
                x={at(a.at)} y={-10} textAnchor="middle"
                fontSize={end ? 17 : 14} fontWeight={800}
                fill={end ? INK : SUB}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {probLabel(a.at)}
              </text>
            )}
            {showWords && (
              <text x={at(a.at)} y={94} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={end ? INK : SUB}>
                {a.word}
              </text>
            )}
            {loose && (end ? (
              /* "this end is pinned": a drawn pin driven into the track, not an
               * emoji. The old version printed a 10px 🔒 glyph, which rendered at
               * OS-emoji size and read as clip-art beside drawn marks. */
              <g style={fx("ld-rise", 0.5)}>
                <path d={`M${at(a.at)} 100 v9`} stroke={OPEN_GREEN} strokeWidth={2.4} strokeLinecap="round" />
                <circle cx={at(a.at)} cy={99} r={4.2} fill={OPEN_GREEN} />
                <text x={at(a.at)} y={122} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={OPEN_GREEN}>
                  fixed
                </text>
              </g>
            ) : (
              /* A slide-arrow: this word is not pinned to this number. It has to
               * read as a DRAWN arrow. At 1.6px with a 3-3 dash and 4px heads it
               * read as a typed "&lt;----&gt;", which is the clip-art tell. Solid
               * shaft, filled triangular heads, wider span. */
              <g style={fx("ld-rise", 0.5)}>
                <path d={`M${at(a.at) - 17} 108 h34`} stroke={SUB} strokeWidth={2.2} strokeLinecap="round" />
                <path d={`M${at(a.at) - 25} 108 l9 -5 v10 Z`} fill={SUB} />
                <path d={`M${at(a.at) + 25} 108 l-9 -5 v10 Z`} fill={SUB} />
              </g>
            ))}
          </g>
        );
      })}
      {trail?.length ? (
        <g>
          <line x1={at(Math.min(...trail))} y1={7} x2={at(Math.max(...trail))} y2={7}
                stroke={col} strokeWidth={1.5} opacity={0.28} strokeLinecap="round" />
          {trail.map((t, i) => (
            <line
              key={i}
              x1={at(t)} y1={1} x2={at(t)} y2={13}
              stroke={col} strokeWidth={3} strokeLinecap="round"
              opacity={0.25 + 0.55 * ((i + 1) / trail.length)}
            />
          ))}
        </g>
      ) : null}
      {marks?.map((m, i) => {
        const c = m.tone === "bad" ? PL.incorrect : m.tone === "good" ? PL.correct : PL.set;
        const ly = i % 2 === 0 ? 80 : 100;
        return (
          <g key={m.label}>
            <path d={marker(at(m.at))} fill={c} />
            <line x1={at(m.at)} y1={64} x2={at(m.at)} y2={ly - 11} stroke={c} strokeWidth={1.6} strokeDasharray="2.5 2.5" />
            <text x={at(m.at)} y={ly} textAnchor="middle" fontSize={13} fontWeight={900} fill={c}
                  style={{ paintOrder: "stroke", stroke: "#ffffff", strokeWidth: 4 }}>
              {m.label}
            </text>
          </g>
        );
      })}
      {/* The value is drawn even when named marks are present. It used to be
       *  gated on `!marks?.length`, which deleted the evidence from the one beat
       *  that compares two models AGAINST the evidence. Its label sits lower so
       *  it cannot collide with a mark's. */}
      {has && (
        <g>
          {marks?.length ? (
            /* alongside named marks the value is a bold tick, not a pentagon —
               a pentagon at .808 sits on top of a mark at .80 */
            <line x1={at(value!)} y1={Y - 22} x2={at(value!)} y2={Y + 22}
                  stroke={col} strokeWidth={5} strokeLinecap="round" />
          ) : (
            <path d={marker(at(value!))} fill={col} />
          )}
          {/* The value label shares the y=-10 row with the 0 and 1 anchors, so a
            * value near either end printed straight through it — the sealed box
            * shows .03 after its first few spins and it collided with "0" by
            * 6.8px. The end anchors define the scale and must always show, so
            * the label is what moves: it is held clear of both ends, and the
            * marker below still says exactly where the value is. */}
          <text
            x={Math.min(Math.max(at(value!), PAD + 34), W - PAD - 34)}
            y={-10} textAnchor="middle" fontSize={17} fontWeight={900} fill={col}
            style={{ fontVariantNumeric: "tabular-nums", paintOrder: "stroke", stroke: "#ffffff", strokeWidth: 5 }}
          >
            {valueLabel ?? probLabel(value!)}
          </text>
        </g>
      )}
    </svg>
  );
}

/** Where a probability can live. Only the two ENDS are inked, because only the
 *  two ends have fixed meanings — the visual has to say what the caption says. */
export function ProbScaleDiagram() {
  return (
    <Frame w={460} h={172}>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ gap: 6 }}>
        <div style={{ ...fx("ld-rise", 0.05), width: "100%" }}>
          <ProbLine state="empty" words />
        </div>
        <div
          className="text-center"
          style={{ ...fx("ld-rise", 0.5), fontSize: 14.5, fontWeight: 800, color: INK }}
        >
          Never below 0. Never above 1.
        </div>
      </div>
    </Frame>
  );
}

/* ─── 2 · count, count, divide ───────────────────────────────────────────── */
/** The counting rule made physical: count the blue sectors, count all the
 *  sectors, and the two counts drop into the two halves of one fraction.
 *
 *  Labels sit ABOVE the numerator and BELOW the denominator rather than beside
 *  them. Beside, "results POSSIBLE" ran straight into the 8 — the picture that
 *  is supposed to make the rule legible had two bits of it overlapping. */
export function CountDivideDiagram() {
  const W = 430, H = 224;
  const FX = 306; // the fraction's center line
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-pop", 0.05)}><SpinnerPie cx={96} cy={110} r={64} /></g>
        <g style={fx("ld-rise", 0.32)}>
          <text x={FX} y={30} textAnchor="middle" fontSize={13} fontWeight={900} fill={BLUE}>results you WANT</text>
          <path d="M176 84 C 214 74 236 66 262 62" stroke={BLUE} strokeWidth={2.4} fill="none" strokeLinecap="round" markerEnd="url(#pd-cd1)" />
          <text x={FX} y={86} textAnchor="middle" fontSize={46} fontWeight={900} fill={BLUE}>3</text>
        </g>
        <g style={fx("ld-rise", 0.5)}>
          <line x1={FX - 42} y1={104} x2={FX + 42} y2={104} stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
        </g>
        <g style={fx("ld-rise", 0.66)}>
          <path d="M176 138 C 214 148 236 152 262 152" stroke={SUB} strokeWidth={2.4} fill="none" strokeLinecap="round" markerEnd="url(#pd-cd2)" />
          <text x={FX} y={152} textAnchor="middle" fontSize={46} fontWeight={900} fill={INK}>8</text>
          <text x={FX} y={180} textAnchor="middle" fontSize={13} fontWeight={900} fill={SUB}>results POSSIBLE</text>
        </g>
        <defs>
          <marker id="pd-cd1" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill={BLUE} /></marker>
          <marker id="pd-cd2" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill={SUB} /></marker>
        </defs>
        <g style={fx("ld-rise", 0.85)}>
          <Takeaway cx={W / 2} y={H - 10}>Only when every result has an equal chance.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── INTENTIONALLY UNUSED, as of the 2026-08-30 rebuild ──────────────────────
 *  Four diagrams below are registered but referenced by no beat. That pattern is
 *  what misled a whole review round — five orphans here were read as evidence of
 *  content silently cut, and they were — so the reasons are written down:
 *
 *    prob-the-gap     its TEXT survived; the two points now sit on prob-symmetry,
 *                     which already shows the gap instead of asserting it.
 *    prob-feeling     no mathematics on it at all: a dashed cloud and a box.
 *    prob-ruler       restated the data table it sat directly beneath.
 *    prob-combine     busts a misconception this lesson never raises.
 *
 *  Keep or delete on purpose. Do NOT read them as a cut that needs restoring.
 * ──────────────────────────────────────────────────────────────────────────── */

/* ─── 3 · trial · outcome · event ────────────────────────────────────────── */
/** The three words on one die, so they are told apart by picture rather than by
 *  definition: one roll, one face, and the set of faces you are watching for. */
export function VocabDiagram() {
  const W = 450, H = 176;
  const die = (x: number, pips: number[][], tint: string) => (
    <g>
      <rect x={x} y={54} width={54} height={54} rx={11} fill={tint} stroke={INK} strokeWidth={2.4} />
      {pips.map(([px, py], i) => <circle key={i} cx={x + px} cy={54 + py} r={4.6} fill={INK} />)}
    </g>
  );
  const P = { one: [[27, 27]], four: [[16, 16], [38, 16], [16, 38], [38, 38]], two: [[16, 16], [38, 38]], six: [[16, 14], [38, 14], [16, 27], [38, 27], [16, 40], [38, 40]] };
  /* EVENT used to be a single die showing a 2, captioned "an even number". One
   * die shows one outcome; it cannot depict a SET, which is the exact thing the
   * word event means. On a slide whose whole job is defining the vocabulary, that
   * taught the opposite. Three dice, so the set is visibly a set. */
  const MP: Record<string, number[][]> = {
    two: [[10, 10], [25, 25]],
    four: [[10, 10], [25, 10], [10, 25], [25, 25]],
    six: [[10, 9], [25, 9], [10, 17.5], [25, 17.5], [10, 26], [25, 26]],
  };
  const mini = (x: number, pips: number[][]) => (
    <g key={x}>
      <rect x={x} y={62} width={35} height={35} rx={7.5} fill="#dcfce7" stroke={INK} strokeWidth={2} />
      {pips.map(([px, py], i) => <circle key={i} cx={x + px} cy={62 + py} r={3.1} fill={INK} />)}
    </g>
  );
  const cols = [
    { x: 24, label: "TRIAL", sub: "one roll", c: INK, body: die(24, P.four, "#ffffff") },
    { x: 176, label: "OUTCOME", sub: "one result", c: BLUE, body: die(176, P.four, "#dbeafe") },
    { x: 328, label: "EVENT", sub: "the ones you want", c: OPEN_GREEN,
      body: <>{[MP.two, MP.four, MP.six].map((p, i) => mini(310 + i * 43, p))}</> },
  ];
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        {cols.map((c, i) => (
          <g key={c.label} style={fx("ld-rise", 0.08 + i * 0.14)}>
            <text x={c.x + 27} y={26} textAnchor="middle" fontSize={13} fontWeight={900} letterSpacing={0.5} fill={c.c}>{c.label}</text>
            <text x={c.x + 27} y={43} textAnchor="middle" fontSize={11} fontWeight={700} fill="#7a8296">{c.sub}</text>
            {c.body}
          </g>
        ))}
        <g style={fx("ld-rise", 0.55)}>
          <text x={374} y={122} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={OPEN_GREEN}>“an even number”</text>
          <Takeaway cx={W / 2} y={H - 12}>One go. One result. The results you are watching for.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 4 · two outcomes is not 50-50 ──────────────────────────────────────── */
/** The pivot of the whole lesson.
 *
 *  The first version drew a small coin beside a small cap and printed "1/2 and
 *  1/2" under one and "0.35 and 0.65" under the other. Two things were wrong
 *  with it, and both were teaching failures rather than styling ones: at that
 *  size you could not SEE that the cap is asymmetric, which is the entire
 *  argument; and the coin's half was asserted in text rather than shown.
 *
 *  Now both objects get the SAME visual grammar — one bar, split — so the
 *  comparison is quantitative and instant. The coin's bar splits exactly down
 *  the middle. The cap's does not, and the forty drops that decided where it
 *  splits are drawn above it, because that evidence is what beat the child's
 *  own prediction two beats ago. */
export function SymmetryDiagram() {
  const W = 480, H = 246;
  const BAR = { w: 196, h: 34 };
  const panel = (x: number, ok: boolean) => (
    <rect x={x} y={22} width={224} height={202} rx={15} fill={ok ? "#f0fdf4" : "#fef2f2"} stroke={ok ? OPEN_GREEN : COVER_RED} strokeWidth={2.6} />
  );
  // 40 drops, 14 up: drawn as real marks, 20 to a row.
  const drops = Array.from({ length: 40 }, (_, i) => i < 14);
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        {/* ── the coin: symmetric, so the split can be COUNTED ── */}
        <g style={fx("ld-rise", 0.06)}>
          {panel(12, true)}
          <text x={124} y={44} textAnchor="middle" fontSize={13} fontWeight={900} fill={OPEN_GREEN}>SYMMETRIC</text>
          <circle cx={44} cy={78} r={17} fill="#f0c96b" stroke="#b98d24" strokeWidth={2.2} />
          <line x1={44} y1={59} x2={44} y2={97} stroke={OPEN_GREEN} strokeWidth={2} strokeDasharray="4 3" />
          <text x={72} y={74} fontSize={12} fontWeight={800} fill={INK}>the two sides</text>
          <text x={72} y={89} fontSize={12} fontWeight={800} fill={INK}>are the same</text>
          <g style={fx("ld-rise", 0.3)}>
            <rect x={26} y={120} width={BAR.w} height={BAR.h} rx={8} fill="#e2e8f0" stroke={INK} strokeWidth={2} />
            <rect x={26} y={120} width={BAR.w / 2} height={BAR.h} rx={8} fill={OPEN_GREEN} />
            <rect x={26 + BAR.w / 2 - 8} y={120} width={16} height={BAR.h} fill={OPEN_GREEN} />
            <line x1={26 + BAR.w / 2} y1={114} x2={26 + BAR.w / 2} y2={160} stroke={INK} strokeWidth={2.6} />
            <text x={26 + BAR.w / 4} y={143} textAnchor="middle" fontSize={15} fontWeight={900} fill="#ffffff">1/2</text>
            <text x={26 + (3 * BAR.w) / 4} y={143} textAnchor="middle" fontSize={15} fontWeight={900} fill={INK}>1/2</text>
          </g>
          <text x={124} y={182} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={OPEN_GREEN}>COUNTED from the shape</text>
          <text x={124} y={205} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={SUB}>no dropping needed</text>
        </g>

        {/* ── the cap: not symmetric, so the split had to be MEASURED ── */}
        <g style={fx("ld-rise", 0.22)}>
          {panel(244, false)}
          <text x={356} y={44} textAnchor="middle" fontSize={13} fontWeight={900} fill={COVER_RED}>NOT SYMMETRIC</text>
          <ellipse cx={278} cy={86} rx={19} ry={6.5} fill="#7c2d12" />
          <path d="M259 86 L259 77 Q278 68 297 77 L297 86 Z" fill="#c2410c" />
          <ellipse cx={278} cy={77} rx={19} ry={6.5} fill="#9a3412" />
          <ellipse cx={278} cy={78} rx={13} ry={4.2} fill="#431407" />
          <text x={304} y={74} fontSize={12} fontWeight={800} fill={INK}>one side is</text>
          <text x={304} y={89} fontSize={12} fontWeight={800} fill={INK}>wider and heavier</text>
          {/* the forty drops that decided it */}
          <g style={fx("ld-rise", 0.42)}>
            {drops.map((up, i) => (
              <circle key={i} cx={262 + (i % 20) * 9.8} cy={106 + Math.floor(i / 20) * 9} r={3.2} fill={up ? BLUE : "#cbd5e1"} />
            ))}
          </g>
          <g style={fx("ld-rise", 0.58)}>
            <rect x={258} y={130} width={BAR.w} height={BAR.h} rx={8} fill="#e2e8f0" stroke={INK} strokeWidth={2} />
            <rect x={258} y={130} width={BAR.w * 0.35} height={BAR.h} rx={8} fill={BLUE} />
            <rect x={258 + BAR.w * 0.35 - 8} y={130} width={16} height={BAR.h} fill={BLUE} />
            <line x1={258 + BAR.w * 0.35} y1={124} x2={258 + BAR.w * 0.35} y2={170} stroke={INK} strokeWidth={2.6} />
            <text x={258 + BAR.w * 0.175} y={153} textAnchor="middle" fontSize={14} fontWeight={900} fill="#ffffff">0.35</text>
            <text x={258 + BAR.w * 0.67} y={153} textAnchor="middle" fontSize={14} fontWeight={900} fill={INK}>0.65</text>
          </g>
          <text x={356} y={192} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={COVER_RED}>MEASURED from 40 drops</text>
          <text x={356} y={210} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={SUB}>14 up · 26 down</text>
        </g>

        <g style={fx("ld-rise", 0.8)}>
          <Takeaway cx={W / 2} y={H - 6}>Two outcomes does not mean two EQUAL outcomes.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 5 · probability × tries ────────────────────────────────────────────── */
/** Expected frequency as a center, not a promise: the arithmetic on top, and
 *  underneath it the spread of results an honest 15% app actually produces —
 *  which is the half most lessons leave out and every misconception lives in. */
export function ExpectedDiagram() {
  const W = 440, H = 196, CX = W / 2;
  const chip = (x: number, label: string, tint: string, tc: string) => (
    <g>
      <rect x={x} y={26} width={92} height={46} rx={11} fill={tint} stroke={tc} strokeWidth={2.2} />
      <text x={x + 46} y={55} textAnchor="middle" fontSize={19} fontWeight={900} fill={tc}>{label}</text>
    </g>
  );
  const X0 = 60, X1 = W - 60, Y = 126;
  const at = (v: number) => X0 + ((v - 20) / 20) * (X1 - X0); // 20..40 wins
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0.05)}>{chip(28, "0.15", "#dbeafe", BLUE)}</g>
        <g style={fx("ld-rise", 0.14)}><text x={140} y={57} textAnchor="middle" fontSize={20} fontWeight={900} fill={SUB}>×</text></g>
        <g style={fx("ld-rise", 0.22)}>{chip(158, "200", "#f1f5f9", INK)}</g>
        <g style={fx("ld-rise", 0.3)}><text x={270} y={57} textAnchor="middle" fontSize={20} fontWeight={900} fill={SUB}>=</text></g>
        <g style={fx("ld-rise", 0.38)}>{chip(290, "30", "#fef3c7", AMBER)}</g>
        {/* the spread: where honest runs actually land */}
        <g style={fx("ld-rise", 0.55)}>
          <line x1={X0} y1={Y} x2={X1} y2={Y} stroke={GRID} strokeWidth={7} strokeLinecap="round" />
          {[24, 26, 27, 29, 30, 31, 32, 34, 36].map((v, i) => (
            <circle key={i} cx={at(v)} cy={Y} r={5.5} fill={BLUE} opacity={0.55} />
          ))}
          <line x1={at(30)} y1={Y - 20} x2={at(30)} y2={Y + 20} stroke={AMBER} strokeWidth={3} strokeDasharray="5 4" />
          <text x={at(30)} y={Y - 26} textAnchor="middle" fontSize={11.5} fontWeight={900} fill={AMBER}>30</text>
          <text x={X0} y={Y + 30} fontSize={10.5} fontWeight={800} fill={SUB}>fewer</text>
          <text x={X1} y={Y + 30} textAnchor="end" fontSize={10.5} fontWeight={800} fill={SUB}>more</text>
        </g>
        <g style={fx("ld-rise", 0.75)}>
          <Takeaway cx={CX} y={H - 12}>A center, not a promise. Real runs land around it.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 6 · the ruler: three honest runs ───────────────────────────────────── */
/** The yardstick the Final Challenge spends: three runs of a spinner we KNOW is
 *  honest, and how far each one missed. The miss sizes are the point, so they
 *  are the only numbers drawn large. */
export function RulerDiagram() {
  const W = 440, H = 190;
  const runs = [{ got: 3, off: 2 }, { got: 7, off: 2 }, { got: 6, off: 1 }];
  const X0 = 70, X1 = W - 40, Y = 74;
  const at = (v: number) => X0 + ((v - 1) / 10) * (X1 - X0); // 1..11 sevens
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0.05)}>
          <line x1={X0} y1={Y} x2={X1} y2={Y} stroke={GRID} strokeWidth={7} strokeLinecap="round" />
          <line x1={at(5)} y1={Y - 30} x2={at(5)} y2={Y + 30} stroke={AMBER} strokeWidth={3} strokeDasharray="5 4" />
          <text x={at(5)} y={Y - 37} textAnchor="middle" fontSize={12} fontWeight={900} fill={AMBER}>expected 5</text>
        </g>
        {runs.map((r, i) => (
          <g key={i} style={fx("ld-pop", 0.2 + i * 0.14)}>
            <circle cx={at(r.got)} cy={Y} r={13} fill={BLUE} stroke="#ffffff" strokeWidth={2.4} />
            <text x={at(r.got)} y={Y + 4.5} textAnchor="middle" fontSize={12} fontWeight={900} fill="#ffffff">{r.got}</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.7)}>
          <text x={14} y={20} fontSize={11.5} fontWeight={900} fill={SUB}>3 runs of 30 rolls</text>
          <rect x={W / 2 - 118} y={Y + 34} width={236} height={40} rx={11} fill="#fff7ed" stroke={AMBER} strokeWidth={2.2} />
          <text x={W / 2} y={Y + 60} textAnchor="middle" fontSize={14.5} fontWeight={900} fill={AMBER}>
            missed by 2, 2 and 1
          </text>
        </g>
        <g style={fx("ld-rise", 0.88)}>
          <Takeaway cx={W / 2} y={H - 10}>A roll or two out. Not ten. That is an ordinary miss.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 7 · count error up, percentage error down ──────────────────────────── */
/** The lesson's signature idea, and the one a table cannot make land: two
 *  quantities moving in opposite directions across the same five runs. Drawn as
 *  two arrows so the contradiction is visible before it is explained. */
export function TwoErrorsDiagram() {
  const W = 512, H = 210;
  const rows = [
    { n: "30", cnt: 1.67, pct: 5.56 },
    { n: "120", cnt: 2, pct: 1.67 },
    { n: "1,200", cnt: 8, pct: 0.67 },
  ];
  const colX = [166, 300, 434];
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <text x={22} y={30} fontSize={11.5} fontWeight={900} fill={SUB}>ROLLS</text>
        {rows.map((r, i) => (
          <g key={r.n} style={fx("ld-rise", 0.08 + i * 0.12)}>
            <text x={colX[i]} y={30} textAnchor="middle" fontSize={15} fontWeight={900} fill={INK}>{r.n}</text>
            <rect x={colX[i] - 34} y={48} width={68} height={44} rx={10} fill="#fee2e2" stroke={COVER_RED} strokeWidth={2} />
            <text x={colX[i]} y={77} textAnchor="middle" fontSize={18} fontWeight={900} fill={COVER_RED}>{r.cnt}</text>
            <rect x={colX[i] - 34} y={116} width={68} height={44} rx={10} fill="#dcfce7" stroke={OPEN_GREEN} strokeWidth={2} />
            <text x={colX[i]} y={145} textAnchor="middle" fontSize={18} fontWeight={900} fill={OPEN_GREEN}>{r.pct}</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.5)}>
          <text x={22} y={64} fontSize={10.5} fontWeight={900} fill={COVER_RED}>MISS BY</text>
          <text x={22} y={77} fontSize={10.5} fontWeight={900} fill={COVER_RED}>(count)</text>
          <path d="M124 88 L 470 60" stroke={COVER_RED} strokeWidth={2.6} strokeDasharray="6 5" markerEnd="url(#pd-up)" opacity={0.7} />
          <text x={22} y={132} fontSize={10.5} fontWeight={900} fill={OPEN_GREEN}>MISS BY</text>
          <text x={22} y={145} fontSize={10.5} fontWeight={900} fill={OPEN_GREEN}>(points)</text>
          <path d="M124 120 L 470 154" stroke={OPEN_GREEN} strokeWidth={2.6} strokeDasharray="6 5" markerEnd="url(#pd-dn)" opacity={0.7} />
        </g>
        <defs>
          <marker id="pd-up" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill={COVER_RED} /></marker>
          <marker id="pd-dn" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill={OPEN_GREEN} /></marker>
        </defs>
        <g style={fx("ld-rise", 0.8)}>
          <Takeaway cx={W / 2} y={H - 12}>Further away in count. Closer in percentage.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 8 · settling on the line ───────────────────────────────────────────── */
/** The Law of Large Numbers as a shape: an estimate thrashing early and flat by
 *  the end, against the value we already knew. Randomness does not leave — it
 *  stops mattering, and only a curve says that. */
export function ConvergeDiagram() {
  const W = 440, H = 178;
  const PAD = { l: 44, r: 18, t: 26, b: 44 };
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const y = (v: number) => PAD.t + ih - (Math.min(v, 50) / 50) * ih; // 1/6 lives low, so the axis stops at 50%
  // A hand-shaped run: wild, then damping onto 70. Fixed, so the picture the
  // child sees here is the picture they meet on the Lab board later.
  const pts = [0, 50, 33, 25, 10, 25, 12, 20, 13, 21, 15, 19, 16, 18.5, 16.2, 18, 16.6, 17.6, 17, 17.3];
  const path = pts.map((v, i) => `${i ? "L" : "M"} ${PAD.l + (i / (pts.length - 1)) * iw} ${y(v)}`).join(" ");
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <rect x={PAD.l} y={PAD.t} width={iw} height={ih} rx={8} fill="#ffffff" stroke={GRID} strokeWidth={1.6} />
        {[0, 25, 50].map((g) => (
          <g key={g}>
            <line x1={PAD.l} y1={y(g)} x2={PAD.l + iw} y2={y(g)} stroke="#f1f5f9" />
            <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" fontSize={10} fontWeight={800} fill={SUB}>{g}%</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.1)}>
          <line x1={PAD.l} y1={y(100 / 6)} x2={PAD.l + iw} y2={y(100 / 6)} stroke={AMBER} strokeWidth={2.6} strokeDasharray="6 5" />
          <text x={PAD.l + iw} y={y(100 / 6) - 7} textAnchor="end" fontSize={11} fontWeight={900} fill={AMBER}>6/36 — what you counted</text>
        </g>
        <g style={fx("ld-flow", 0.25, 1.1)}>
          <path d={path} fill="none" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        </g>
        <g style={fx("ld-rise", 0.9)}>
          <text x={PAD.l + 6} y={H - 26} fontSize={10.5} fontWeight={800} fill={SUB}>few rolls</text>
          <text x={PAD.l + iw} y={H - 26} textAnchor="end" fontSize={10.5} fontWeight={800} fill={SUB}>many rolls</text>
          <Takeaway cx={W / 2} y={H - 8}>It stops bouncing. It never stops wobbling.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 9 · the booth's money chain ────────────────────────────────────────── */
/** Probability turned into a consequence, in the only four steps the lesson
 *  allows: your slice, the wins it predicts, what those wins cost, what is left.
 *  Deliberately stops there — solving backwards from a target profit is a
 *  Grade 11 idea and a diagram that invited it would teach the wrong lesson. */
export function BoothMathDiagram() {
  const W = 470, H = 168;
  const steps = [
    { label: "your slice", val: "20%", tint: "#dbeafe", c: BLUE },
    { label: "wins in 1,000", val: "200", tint: "#f1f5f9", c: INK },
    { label: "prizes cost", val: "$1,000", tint: "#fee2e2", c: COVER_RED },
    { label: "you took", val: "$1,000", tint: "#dcfce7", c: OPEN_GREEN },
  ];
  const w = 96, gap = 26, x0 = (W - (steps.length * w + (steps.length - 1) * gap)) / 2;
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        {steps.map((s, i) => {
          const x = x0 + i * (w + gap);
          return (
            <g key={s.label} style={fx("ld-rise", 0.06 + i * 0.13)}>
              <rect x={x} y={34} width={w} height={62} rx={12} fill={s.tint} stroke={s.c} strokeWidth={2.2} />
              <text x={x + w / 2} y={70} textAnchor="middle" fontSize={20} fontWeight={900} fill={s.c}>{s.val}</text>
              <text x={x + w / 2} y={112} textAnchor="middle" fontSize={11} fontWeight={800} fill={SUB}>{s.label}</text>
              {i < steps.length - 1 ? (
                <path d={`M${x + w + 5} 65 L${x + w + gap - 7} 65`} stroke="#64748b" strokeWidth={2.4} markerEnd="url(#pd-arr)" />
              ) : null}
            </g>
          );
        })}
        <defs><marker id="pd-arr" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill="#64748b" /></marker></defs>
        <g style={fx("ld-rise", 0.65)}>
          <Takeaway cx={W / 2} y={H - 14}>Break even on paper. Today will not land exactly there.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 10 · the cliffhanger ───────────────────────────────────────────────── */
/** Two probabilities the child owns, and the wrong way to join them disproved on
 *  screen. The question has to leave a HOLE, not a vague sense of more to come,
 *  so addition is shown being ruled out rather than merely not mentioned. */
export function CombineDiagram() {
  const W = 440, H = 186;
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0.05)}>
          <circle cx={92} cy={58} r={30} fill="#f0c96b" stroke="#b98d24" strokeWidth={2.4} />
          <text x={92} y={65} textAnchor="middle" fontSize={22} fontWeight={900} fill="#5c440d">H</text>
          <text x={92} y={106} textAnchor="middle" fontSize={16} fontWeight={900} fill={INK}>1/2</text>
        </g>
        <g style={fx("ld-rise", 0.18)}><text x={168} y={68} textAnchor="middle" fontSize={24} fontWeight={900} fill={SUB}>and</text></g>
        <g style={fx("ld-rise", 0.3)}>
          <rect x={218} y={28} width={60} height={60} rx={13} fill="#ffffff" stroke={INK} strokeWidth={2.4} />
          {[[16, 15], [44, 15], [16, 30], [44, 30], [16, 45], [44, 45]].map(([px, py], i) => (
            <circle key={i} cx={218 + px} cy={28 + py} r={4.6} fill={INK} />
          ))}
          <text x={248} y={106} textAnchor="middle" fontSize={16} fontWeight={900} fill={INK}>1/6</text>
        </g>
        <g style={fx("ld-rise", 0.45)}>
          <text x={334} y={68} textAnchor="middle" fontSize={24} fontWeight={900} fill={SUB}>=</text>
          <text x={392} y={70} textAnchor="middle" fontSize={26} fontWeight={900} fill={SUB}>?</text>
        </g>
        <g style={fx("ld-rise", 0.62)}>
          <rect x={82} y={124} width={276} height={34} rx={10} fill="#fef2f2" stroke={COVER_RED} strokeWidth={2.2} />
          <text x={220} y={146} textAnchor="middle" fontSize={14} fontWeight={900} fill={COVER_RED}>1/2 + 1/6 = 2/3</text>
          <line x1={96} y1={141} x2={344} y2={141} stroke={COVER_RED} strokeWidth={2.6} />
        </g>
        <g style={fx("ld-rise", 0.8)}>
          <Takeaway cx={W / 2} y={H - 8}>More often than heads alone? It cannot be addition.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 11 · what should happen vs what does ───────────────────────────────── */
/** The whole lesson's arc as one picture, shown at the start so the child knows
 *  where they are going and again implicitly every time the gap reappears. */
export function TheGapDiagram() {
  const W = 460, H = 162;
  const box = (x: number, title: string, sub: string, tint: string, c: string) => (
    <g>
      <rect x={x} y={34} width={150} height={66} rx={13} fill={tint} stroke={c} strokeWidth={2.4} />
      <text x={x + 75} y={62} textAnchor="middle" fontSize={14} fontWeight={900} fill={c}>{title}</text>
      <text x={x + 75} y={82} textAnchor="middle" fontSize={11} fontWeight={800} fill={SUB}>{sub}</text>
    </g>
  );
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0.06)}>{box(24, "SHOULD happen", "count it out", "#fef3c7", AMBER)}</g>
        <g style={fx("ld-rise", 0.24)}>{box(286, "DOES happen", "run it and see", "#dbeafe", BLUE)}</g>
        <g style={fx("ld-rise", 0.42)}>
          <path d="M182 67 L272 67" stroke="#64748b" strokeWidth={2.6} markerEnd="url(#pd-arr2)" />
          <text x={230} y={54} textAnchor="middle" fontSize={11.5} fontWeight={900} fill={SUB}>the gap</text>
        </g>
        <defs><marker id="pd-arr2" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill="#64748b" /></marker></defs>
        <g style={fx("ld-rise", 0.6)}>
          <Takeaway cx={W / 2} y={H - 26}>That gap is today&apos;s whole lesson.</Takeaway>
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={SUB}>
            Too big a gap, and somebody&apos;s number is not telling the truth.
          </text>
        </g>
      </svg>
    </Frame>
  );
}


/* ─── 12 · the eight-sector spinner ──────────────────────────────────────── */
/** The spinner the whole of step 4 asks about. It had NO picture: three
 *  questions in a row asked a child to count sectors they could not see, which
 *  is the exact word-problem-as-floating-text the fraction lessons were pulled
 *  up for. The count is drawn, and the colour tally is spelled out beside it so
 *  "eight sectors, four colours" is settled before the misconception arrives. */
const SPIN8 = [
  { c: BLUE, n: 3, label: "blue" },
  { c: COVER_RED, n: 2, label: "red" },
  { c: OPEN_GREEN, n: 2, label: "green" },
  { c: "#eab308", n: 1, label: "yellow" },
];
export function Spinner8({ compact = false }: { compact?: boolean }) {
  const W = compact ? 250 : 430, H = compact ? 150 : 196;
  const cx = compact ? 74 : 108, cy = compact ? 74 : 96, r = compact ? 54 : 70;
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const seg = 360 / 8;
  const fills = SPIN8.flatMap((s) => Array.from({ length: s.n }, () => s.c));
  const lx = compact ? 148 : 218;
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-pop", 0.05)}>
          <circle cx={cx} cy={cy} r={r + 3} fill={INK} />
          {fills.map((f, i) => {
            const a = i * seg, b = (i + 1) * seg, large = b - a > 180 ? 1 : 0;
            return <path key={i} d={`M ${cx} ${cy} L ${cx + r * Math.cos(rad(a))} ${cy + r * Math.sin(rad(a))} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(rad(b))} ${cy + r * Math.sin(rad(b))} Z`} fill={f} stroke="#ffffff" strokeWidth={2} />;
          })}
          <circle cx={cx} cy={cy} r={7} fill={INK} />
        </g>
        {SPIN8.map((s, i) => (
          <g key={s.label} style={fx("ld-rise", 0.2 + i * 0.09)}>
            <rect x={lx} y={(compact ? 18 : 30) + i * (compact ? 30 : 34)} width={18} height={18} rx={5} fill={s.c} stroke={INK} strokeWidth={1.6} />
            <text x={lx + 27} y={(compact ? 32 : 44) + i * (compact ? 30 : 34)} fontSize={compact ? 12 : 14} fontWeight={800} fill={INK}>
              {s.n} {s.label}
            </text>
          </g>
        ))}
        {!compact ? (
          <g style={fx("ld-rise", 0.65)}>
            <Takeaway cx={W / 2} y={H - 12}>Eight equal sectors. Four colors. Count the sectors.</Takeaway>
          </g>
        ) : null}
      </svg>
    </Frame>
  );
}


/* ─── 13 · the four objectives, opening and closing ──────────────────────── */
/** One board used twice: as the promise at the start and the report card at the
 *  end, so the lesson visibly closes the loop it opened. `done` swaps the empty
 *  markers for ticks — the child sees the SAME four rows fill in. */
export function SkillsBoard({ done = false }: { done?: boolean }) {
  const W = 466, H = 206;
  const rows = [
    { icon: "🎯", c: BLUE, text: "Work out a probability by counting" },
    { icon: "⚖️", c: COVER_RED, text: "Know when counting is not allowed" },
    { icon: "🔢", c: AMBER, text: "Predict how many times in N tries" },
    { icon: "🔍", c: OPEN_GREEN, text: "Judge a claim against its data" },
  ];
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        {rows.map((r, i) => {
          const y = 14 + i * 46;
          return (
            <g key={r.text} style={fx("ld-rise", 0.06 + i * 0.11)}>
              <rect x={16} y={y} width={W - 32} height={38} rx={11} fill={done ? `${r.c}14` : "#f8fafc"} stroke={done ? r.c : "#e2e8f0"} strokeWidth={2.2} />
              <text x={38} y={y + 26} textAnchor="middle" fontSize={17}>{r.icon}</text>
              <text x={60} y={y + 25} fontSize={13.5} fontWeight={800} fill={INK}>{r.text}</text>
              {done ? (
                <g style={fx("ld-stamp", 0.5 + i * 0.11)}>
                  <circle cx={W - 40} cy={y + 19} r={12} fill={OPEN_GREEN} />
                  <path d={`M${W - 46} ${y + 19} l4 4 l8 -9`} stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              ) : (
                <circle cx={W - 40} cy={y + 19} r={11} fill="none" stroke="#cbd5e1" strokeWidth={2.2} strokeDasharray="4 4" />
              )}
            </g>
          );
        })}
      </svg>
    </Frame>
  );
}

/* ─── 14 · only the ends are fixed ───────────────────────────────────────── */
/** Why the words in the middle are not mathematics: the two ends are locked and
 *  inked, the three middle labels sit on dashed posts that could slide. The
 *  picture argues the point the caption only asserts. */
export function LooseWordsDiagram() {
  return (
    <Frame w={460} h={190}>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ gap: 4 }}>
        <div style={{ ...fx("ld-rise", 0.05), width: "100%" }}>
          <ProbLine state="empty" loose />
        </div>
        <div
          className="text-center"
          style={{ ...fx("ld-rise", 0.7), fontSize: 14.5, fontWeight: 800, color: INK }}
        >
          The number is the maths. The word is just how people talk.
        </div>
      </div>
    </Frame>
  );
}

/* ─── 15 · a feeling becomes a measurement ───────────────────────────────── */
/** The hinge between the worked examples and the Lab. The child has just
 *  refused to call something cheating on instinct; this names the instinct as
 *  correct-but-unmeasured, which is exactly what the Lab then fixes. */
export function FeelingDiagram() {
  const W = 440, H = 158;
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0.06)}>
          <path d="M40 62 q-16 0 -16 -16 q0 -15 15 -16 q3 -16 20 -16 q14 0 19 12 q6 -5 13 -5 q16 0 17 17 q13 2 13 15 q0 16 -17 16 z"
                fill="#f1f5f9" stroke="#64748b" strokeWidth={2.2} strokeDasharray="5 4" />
          <text x={82} y={94} textAnchor="middle" fontSize={13} fontWeight={900} fill={SUB}>A FEELING</text>
          <text x={82} y={112} textAnchor="middle" fontSize={11} fontWeight={700} fill={SUB}>“that doesn’t seem</text>
          <text x={82} y={126} textAnchor="middle" fontSize={11} fontWeight={700} fill={SUB}>like enough spins”</text>
        </g>
        <g style={fx("ld-rise", 0.3)}>
          <path d="M176 62 L246 62" stroke="#64748b" strokeWidth={2.6} markerEnd="url(#pd-arr3)" />
          <text x={211} y={50} textAnchor="middle" fontSize={11} fontWeight={900} fill={SUB}>measure it</text>
        </g>
        <defs><marker id="pd-arr3" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill="#64748b" /></marker></defs>
        <g style={fx("ld-rise", 0.5)}>
          <rect x={266} y={30} width={140} height={64} rx={13} fill="#dbeafe" stroke={BLUE} strokeWidth={2.4} />
          <text x={336} y={58} textAnchor="middle" fontSize={13} fontWeight={900} fill={BLUE}>A NUMBER</text>
          <text x={336} y={78} textAnchor="middle" fontSize={12} fontWeight={800} fill={INK}>“off by 2, not 100”</text>
          <text x={336} y={112} textAnchor="middle" fontSize={11} fontWeight={800} fill={SUB}>you can argue with this</text>
        </g>
        <g style={fx("ld-rise", 0.72)}>
          <Takeaway cx={W / 2} y={H - 8}>Your instinct was right. Now give it a size.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── 16 · the truth you worked out yourself ─────────────────────────────── */
/** The Lab's premise, and the reason it is dice rather than a dial.
 *
 *  A spinner can only ANNOUNCE its setting — "it is 70% blue, I am not hiding
 *  anything" — and the child has to take that on trust before watching an
 *  experiment stray from it. Two dice let them COUNT it: the six ordered pairs
 *  that make seven, out of thirty-six. This slide holds up the six pairs they
 *  found, because everything the Lab does next is measured against a number
 *  they produced rather than one they were given. */
export function CountedTruthDiagram() {
  const W = 470, H = 196;
  const pairs: Array<[number, number]> = [[1, 6], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]];
  const pip = (x: number, y: number, sz: number, n: number) => {
    const P: Record<number, number[][]> = {
      1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
      4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
      6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
    };
    return (
      <g>
        <rect x={x} y={y} width={sz} height={sz} rx={sz * 0.2} fill="#ffffff" stroke={INK} strokeWidth={1.9} />
        {P[n].map(([dx, dy], i) => <circle key={i} cx={x + sz / 2 + dx * sz * 0.26} cy={y + sz / 2 + dy * sz * 0.26} r={sz * 0.088} fill={INK} />)}
      </g>
    );
  };
  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        {pairs.map(([a, b], i) => (
          <g key={i} style={fx("ld-pop", 0.05 + i * 0.08)}>
            <rect x={12 + i * 76} y={28} width={68} height={62} rx={10} fill="#dbeafe" stroke={BLUE} strokeWidth={2.2} />
            {pip(18 + i * 76, 40, 26, a)}
            {pip(48 + i * 76, 40, 26, b)}
            <text x={46 + i * 76} y={84} textAnchor="middle" fontSize={10.5} fontWeight={900} fill={BLUE}>{a} + {b}</text>
          </g>
        ))}
        <g style={fx("ld-rise", 0.6)}>
          <text x={W / 2} y={118} textAnchor="middle" fontSize={13} fontWeight={900} fill={SUB}>
            six ways to make seven, out of thirty-six possible rolls
          </text>
          <rect x={W / 2 - 92} y={130} width={184} height={38} rx={11} fill="#fef3c7" stroke={AMBER} strokeWidth={2.4} />
          <text x={W / 2} y={156} textAnchor="middle" fontSize={19} fontWeight={900} fill={AMBER} style={{ fontVariantNumeric: "tabular-nums" }}>
            6/36 = 1 in 6
          </text>
        </g>
        <g style={fx("ld-rise", 0.8)}>
          <Takeaway cx={W / 2} y={H - 6}>Nobody told you that. You counted it.</Takeaway>
        </g>
      </svg>
    </Frame>
  );
}

export const PROBABILITY_DIAGRAMS = {
  "prob-scale": ProbScaleDiagram,
  "prob-count-divide": CountDivideDiagram,
  "prob-vocab": VocabDiagram,
  "prob-symmetry": SymmetryDiagram,
  "prob-expected": ExpectedDiagram,
  "prob-ruler": RulerDiagram,
  "prob-two-errors": TwoErrorsDiagram,
  "prob-converge": ConvergeDiagram,
  "prob-booth-math": BoothMathDiagram,
  "prob-combine": CombineDiagram,
  "prob-the-gap": TheGapDiagram,
  "prob-spinner-8": () => <Spinner8 />,
  "prob-objectives": () => <SkillsBoard />,
  "prob-recap": () => <SkillsBoard done />,
  "prob-loose-words": LooseWordsDiagram,
  "prob-feeling": FeelingDiagram,
  "prob-counted-truth": CountedTruthDiagram,
};
