/**
 * LinearDiagrams — the G8 linear-relationships figure kit.
 *
 * One renderer (LinearGraphFigure) draws every coded line graph in the lesson:
 * the slope triangles, higher-vs-steeper, the gift-card descent, the two-point
 * transfer plot, and the crossing-lines cliffhanger. Lesson JSON only ever
 * supplies numbers and tone names (schema `linearGraph`); every colour and
 * font size lives here.
 *
 * Equal-axis discipline is structural: when `equalAxis` is set the same
 * px-per-unit is used on both axes (the schema REQUIRES it whenever a
 * rise/run triangle shows — a triangle on unequal axes lies about the ratio,
 * 8.EE.B.6). Otherwise each axis fits its span independently.
 *
 * LINEAR_DIAGRAMS at the bottom exposes fixed compositions for concept-beat
 * explainers (`explainer.diagram`), the maths house style: coded flat-vector
 * diagrams in text-forward cards.
 */
import type { ComponentType } from "react";

const TONE: Record<string, { stroke: string; soft: string }> = {
  plan: { stroke: "#4f46e5", soft: "#e0e7ff" },
  alt: { stroke: "#0e9488", soft: "#ccfbf1" },
  fall: { stroke: "#dc2626", soft: "#fee2e2" },
  ghost: { stroke: "#a3b0c6", soft: "#e2e8f0" },
};
const INK = "#1e293b", INK_SOFT = "#64748b", GRID = "#e4eaf4", AXIS = "#94a3b8";

export type LinearGraphSpec = {
  window: { x0: number; x1: number; y0: number; y1: number };
  equalAxis?: boolean;
  xLabel?: string;
  yLabel?: string;
  lines: { m: number; b: number; tone?: "plan" | "alt" | "fall" | "ghost"; label?: string; labelAt?: "start" | "end"; dash?: boolean }[];
  triangles?: { line: number; x1: number; x2: number }[];
  points?: { x: number; y: number; label?: string }[];
  /** Question cards hold stem + figure + four options in a 420px budget, so
   *  the compact form drops the axis captions and shrinks hard. Big evidence
   *  figures belong on their own story slide, never squeezed into a question. */
  compact?: boolean;
  /** Height budget for the full-size form (explainer slides cap lower). */
  maxH?: number;
};

/** A "nice" grid step so any window gets readable, uncluttered lines. */
function niceStep(span: number, minStep = 1): number {
  for (const s of [1, 2, 4, 5, 10, 20, 25, 50]) if (s >= minStep && span / s <= 8) return s;
  return Math.ceil(span / 8);
}

export function LinearGraphFigure(spec: LinearGraphSpec) {
  const { window: w, equalAxis, lines, triangles = [], points = [], compact } = spec;
  const spanX = w.x1 - w.x0, spanY = w.y1 - w.y0;

  // plot box inside the viewBox, leaving room for tick labels + captions
  const ML = compact ? 38 : 46, MR = compact ? 10 : 14, MT = compact ? 8 : 12, MB = compact ? 26 : 40;
  // Story slides give a figure the full card under a caption (~330px). The
  // equal-axis rule shrinks tall windows into narrow plots, so the height
  // budget is the ONLY lever that keeps the protected triangle comparisons
  // legible — never "fix" a sliver by unequal axes.
  // compact equal-axis plots need height to be legible at all (a 132px budget
  // rendered the slope-check triangles ~105px wide); non-triangle compacts
  // stay short so question cards never clip their reveals
  const MAX_W = compact ? 380 : 440, MAX_H = compact ? (equalAxis ? 205 : 132) : (spec.maxH ?? 320);
  let plotW: number, plotH: number;
  if (equalAxis) {
    const s = Math.min((MAX_W - ML - MR) / spanX, (MAX_H - MT - MB) / spanY);
    plotW = spanX * s; plotH = spanY * s;
  } else {
    plotW = MAX_W - ML - MR; plotH = MAX_H - MT - MB;
  }
  const W = ML + plotW + MR, H = MT + plotH + MB;
  const sx = plotW / spanX, sy = plotH / spanY;
  const px = (x: number) => ML + (x - w.x0) * sx;
  const py = (y: number) => MT + plotH - (y - w.y0) * sy;
  const yOf = (l: { m: number; b: number }, x: number) => l.m * x + l.b;

  // clip a line to the window in data space
  const seg = (l: { m: number; b: number }) => {
    let xa = w.x0, xb = w.x1;
    if (l.m !== 0) {
      const xAt = (y: number) => (y - l.b) / l.m;
      const c = [xAt(w.y0), xAt(w.y1)].sort((p, q) => p - q);
      xa = Math.max(xa, c[0]); xb = Math.min(xb, c[1]);
    } else if (l.b < w.y0 || l.b > w.y1) return null;
    return xa < xb ? { xa, xb } : null;
  };

  const gx = niceStep(spanX, compact ? 2 : 1), gy = niceStep(spanY, compact ? 4 : 1);
  const gridEls: React.ReactNode[] = [];
  // Equal-axis figures also draw a thin line on EVERY unit of both axes, so
  // the cells are visibly square (the labelled lines keep their nice step).
  // On a non-equal figure unit cells would be rectangles and would mislead.
  const unitCells = !!equalAxis && sx >= 7;
  if (unitCells) {
    for (let x = Math.ceil(w.x0); x <= w.x1; x += 1)
      if (x % gx !== 0) gridEls.push(<line key={`uv${x}`} x1={px(x)} y1={MT} x2={px(x)} y2={MT + plotH} stroke={GRID} strokeWidth={0.6} />);
    for (let y = Math.ceil(w.y0); y <= w.y1; y += 1)
      if (y % gy !== 0) gridEls.push(<line key={`uh${y}`} x1={ML} y1={py(y)} x2={ML + plotW} y2={py(y)} stroke={GRID} strokeWidth={0.6} />);
  }
  for (let x = Math.ceil(w.x0 / gx) * gx; x <= w.x1; x += gx) {
    gridEls.push(<line key={`v${x}`} x1={px(x)} y1={MT} x2={px(x)} y2={MT + plotH} stroke={GRID} strokeWidth={unitCells ? 1.3 : 1} />);
    gridEls.push(<text key={`vt${x}`} x={px(x)} y={MT + plotH + 16} textAnchor="middle" fontSize={11} fill={INK_SOFT}>{x}</text>);
  }
  for (let y = Math.ceil(w.y0 / gy) * gy; y <= w.y1; y += gy) {
    gridEls.push(<line key={`h${y}`} x1={ML} y1={py(y)} x2={ML + plotW} y2={py(y)} stroke={y === 0 ? AXIS : GRID} strokeWidth={y === 0 ? 1.4 : unitCells ? 1.3 : 1} />);
    gridEls.push(<text key={`ht${y}`} x={ML - 6} y={py(y) + 4} textAnchor="end" fontSize={11} fill={INK_SOFT}>{y}</text>);
  }

  return (
    <div style={{ width: "100%", maxWidth: Math.min(compact ? 360 : 470, Math.ceil(W)), margin: "0 auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
           aria-label={spec.lines.length ? spec.lines.map((l) => `${l.label ?? "line"} y = ${l.m}x + ${l.b}`).join("; ") : "plotted points"}>
        {gridEls}
        <rect x={ML} y={MT} width={plotW} height={plotH} fill="none" stroke={AXIS} strokeWidth={1.4} rx={2} />
        {!compact && spec.yLabel && <text x={ML} y={MT - 2} fontSize={11} fontWeight={700} fill={INK_SOFT}>{spec.yLabel}</text>}
        {!compact && spec.xLabel && <text x={ML + plotW / 2} y={H - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK_SOFT}>{spec.xLabel}</text>}

        {triangles.map((t, i) => {
          const l = lines[t.line]; if (!l) return null;
          const tone = TONE[l.tone ?? "plan"];
          const p1 = { x: px(t.x1), y: py(yOf(l, t.x1)) };
          const p2 = { x: px(t.x2), y: py(yOf(l, t.x2)) };
          const c = { x: px(t.x2), y: py(yOf(l, t.x1)) };
          const run = t.x2 - t.x1, rise = yOf(l, t.x2) - yOf(l, t.x1);
          return (
            <g key={`tri${i}`}>
              <path d={`M ${p1.x} ${p1.y} L ${c.x} ${c.y} L ${p2.x} ${p2.y} Z`} fill={tone.soft} fillOpacity={0.6} />
              <line x1={p1.x} y1={p1.y} x2={c.x} y2={c.y} stroke={tone.stroke} strokeWidth={2.4} />
              <line x1={c.x} y1={c.y} x2={p2.x} y2={p2.y} stroke={tone.stroke} strokeWidth={2.4} />
              <text x={(p1.x + c.x) / 2} y={c.y + 14} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={tone.stroke} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>run {run}</text>
              {/* the rise label flips inside the triangle when the frame's right
                  edge would clip it (a vertical leg near the window's edge) */}
              {c.x + 46 <= ML + plotW
                ? <text x={c.x + 6} y={(c.y + p2.y) / 2 + 4} fontSize={11.5} fontWeight={800} fill={tone.stroke} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>rise {rise}</text>
                : <text x={c.x - 6} y={(c.y + p2.y) / 2 + 4} textAnchor="end" fontSize={11.5} fontWeight={800} fill={tone.stroke} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>rise {rise}</text>}
            </g>
          );
        })}

        {lines.map((l, i) => {
          const sgm = seg(l); if (!sgm) return null;
          const tone = TONE[l.tone ?? (i === 0 ? "plan" : "alt")];
          const a = { x: px(sgm.xa), y: py(yOf(l, sgm.xa)) };
          const b = { x: px(sgm.xb), y: py(yOf(l, sgm.xb)) };
          // label sits at the chosen end of the line, nudged inward and clamped
          const atStart = l.labelAt === "start";
          const lx = atStart ? Math.max(a.x + 4, ML + 8) : Math.min(b.x - 4, ML + plotW - 8);
          const ly = Math.max(MT + 12, Math.min(MT + plotH - 6, (atStart ? a.y : b.y) - 8));
          return (
            <g key={`ln${i}`}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone.stroke} strokeWidth={3}
                    strokeLinecap="round" strokeDasharray={l.dash ? "7 6" : undefined} />
              {l.label && <text x={lx} y={ly} textAnchor={atStart ? "start" : "end"} fontSize={12} fontWeight={800} fill={tone.stroke} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>{l.label}</text>}
            </g>
          );
        })}

        {points.map((pt, i) => {
          // a label near the frame's right edge reads to the LEFT of its
          // point, and one near the bottom edge sits above it (the review
          // saw "(4, 1" and a hidden "week 10: $0" clipped by the frame)
          const cx = px(pt.x), cy = py(pt.y);
          const flipX = cx + 9 + (pt.label?.length ?? 0) * 6.6 > ML + plotW;
          const flipY = cy + 12 > MT + plotH - 4;
          return (
            <g key={`pt${i}`}>
              <circle cx={cx} cy={cy} r={5} fill="#fff" stroke={INK} strokeWidth={2.4} />
              {pt.label && (
                <text x={flipX ? cx - 9 : cx + 9} y={flipY ? cy - 9 : cy - 7} textAnchor={flipX ? "end" : "start"}
                      fontSize={11.5} fontWeight={800} fill={INK} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>{pt.label}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ── fixed compositions for concept-beat explainers (`explainer.diagram`) ── */

const SlopeTriangleDiagram = () => (
  <LinearGraphFigure maxH={300}
    window={{ x0: 0, x1: 5, y0: 9, y1: 21 }} equalAxis
    xLabel="Months" yLabel="Cost ($)"
    lines={[{ m: 2, b: 10, tone: "plan", label: "Plan A" }]}
    triangles={[{ line: 0, x1: 1, x2: 3 }]}
  />
);

/* No triangle here, so the axes may compress: the subject is one POINT. */
const InterceptDiagram = () => (
  <LinearGraphFigure maxH={240}
    window={{ x0: 0, x1: 6, y0: 0, y1: 24 }}
    xLabel="Months" yLabel="Cost ($)"
    lines={[{ m: 2, b: 10, tone: "plan", label: "Plan A" }]}
    points={[{ x: 0, y: 10, label: "(0, 10)" }]}
  />
);

/* The six skills, in the same words the onboarding chips and the lesson's
 * outcomes use (content review 2026-09: precise mathematical terms) —
 * ticked report card at the end (the G7 SkillsBoard loop, in the linear
 * palette). */
const SKILLS = [
  "Determine the constant rate of change from a table",
  "Calculate slope from two points",
  "Identify the slope and the y-intercept",
  "Write a linear equation in the form y = mx + b",
  "Match equivalent linear representations",
  "Compare two linear functions over time",
];

function SkillsBoard({ done }: { done?: boolean }) {
  const W = 430, ROW = 30, H = SKILLS.length * ROW + 14;
  return (
    <div style={{ width: "100%", maxWidth: W, margin: "0 auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
           aria-label={done ? "Report card: every skill ticked" : "The six skills this lesson builds"}>
        {SKILLS.map((t, i) => {
          const y = 10 + i * ROW;
          return (
            <g key={t}>
              <rect x={4} y={y - 4} width={W - 8} height={ROW - 6} rx={8}
                    fill={done ? "#dcfce7" : "#f8fafc"} stroke={done ? "#16a34a" : "#e2e8f0"} strokeWidth={1.2} />
              <circle cx={22} cy={y + 8} r={8} fill={done ? "#16a34a" : "#fff"} stroke={done ? "#16a34a" : "#94a3b8"} strokeWidth={1.6} />
              {done && <path d={`M 18 ${y + 8} L 21 ${y + 11} L 26.5 ${y + 4.5}`} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
              <text x={38} y={y + 12.5} fontSize={13} fontWeight={700} fill={INK}>{done ? "I can " : ""}{done ? t[0].toLowerCase() + t.slice(1) : t}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
const ObjectivesBoard = () => <SkillsBoard />;
const RecapBoard = () => <SkillsBoard done />;

export const LINEAR_DIAGRAMS: Record<string, ComponentType> = {
  "linear-slope-triangle": SlopeTriangleDiagram,
  "linear-intercept": InterceptDiagram,
  "linear-objectives": ObjectivesBoard,
  "linear-recap": RecapBoard,
};
