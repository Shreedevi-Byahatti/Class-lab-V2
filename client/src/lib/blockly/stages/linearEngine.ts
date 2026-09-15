/**
 * linearEngine — pure helpers for the G8 Line Lab (LinearStage).
 *
 * Everything that can be wrong in a way a child would inherit lives here,
 * outside React: the plot geometry (equal-axis discipline), the predict-option
 * builder, and the challenge grader whose feedback names the parameter and its
 * effect instead of saying "wrong". Keep this file free of JSX and DOM so a
 * headless check can call every rule directly.
 */

/* ── palette ──────────────────────────────────────────────────────────────
 * m and b each get a GLYPH and a COLOUR (never colour alone — the doc's
 * accessibility rule). The glyphs are ▲ (tilt) and ● (start) everywhere. */
export const PL = {
  board: "#eef2f9",
  panel: "#ffffff",
  panelEdge: "#dbe3f0",
  grid: "#e4eaf4",
  gridBold: "#d3dcec",
  axis: "#94a3b8",
  ink: "#1e293b",
  inkSoft: "#64748b",
  inkFaint: "#94a3b8",
  line: "#4f46e5",     // Plan A's line (the lesson tint)
  lineSoft: "#c7d2fe",
  ghost: "#a3b0c6",    // the "before" line in round 3
  m: "#d97706",        // ▲ slope / rate
  mSoft: "#fef3c7",
  b: "#2563eb",        // ● start / intercept
  bSoft: "#dbeafe",
  tri1: "#0e9488",     // round 1 triangle
  tri1Soft: "#ccfbf1",
  tri2: "#9333ea",     // round 2 triangle
  tri2Soft: "#f3e8ff",
  good: "#16a34a",
  goodSoft: "#dcfce7",
  card: "#f8fafc",
  cardEdge: "#e2e8f0",
  /* the Line Lab world (docs/g8-linear-canvas-direction.md) — a clean,
     premium night-lab: deep indigo space, glowing panels, an LED progress
     strip. Every world colour lives here, never as raw hex in the JSX. */
  labDeep: "#101432",
  labTop: "#2b2a5e",
  labMid: "#1b1c44",
  glowInk: "#c7d2fe",
  glowSub: "#a5b4fc",
  paper: "#ffffff",
  paperShadow: "0 12px 44px rgba(8,10,40,0.5), 0 2px 8px rgba(8,10,40,0.35)",
  paperEdge: "#e3e7fb",
  tag: "#ffffff",
  tagEdge: "#c7d2fe",
  lamp: "#ffd66e",
} as const;

export const M_GLYPH = "▲";
export const B_GLYPH = "●";

/* ── the line ─────────────────────────────────────────────────────────── */

export type Line = { m: number; b: number };

export const yAt = (l: Line, x: number) => l.m * x + l.b;

/* ── plot windows ─────────────────────────────────────────────────────────
 * Rounds 1-2 show rise/run triangles, so the axes MUST be equal-scaled
 * (8.EE.B.6: a triangle read on unequal axes lies about the ratio). Round 3
 * has no triangles (whole-line comparisons), so y may compress to fit falling
 * lines; x keeps the same scale so the plot never changes width. */

export type Window = { x0: number; x1: number; y0: number; y1: number; xScale: number; yScale: number; xPad?: number };

export const TRIANGLE_WINDOW: Window = { x0: 0, x1: 12, y0: 8, y1: 34, xScale: 21, yScale: 21 };
/* Round 3 compares steepness (ghost against live), so it stays EQUAL-AXIS too:
 * a smaller px-per-unit zooms out without changing any angle. y dips just far
 * enough below zero for a falling line to read as falling. */
export const CONTROL_WINDOW: Window = { x0: 0, x1: 12, y0: -6, y1: 36, xScale: 13, yScale: 13, xPad: 36 };
/* The rate scene's fee toggle lands the line on y = 0, so its window starts
 * at 0. It stays EQUAL-AXIS like every other board (content review 2026-09:
 * one month and one dollar must be the same physical length on every graph),
 * so the top is 26 instead of 34: the taps stop at month 6 ($22) and the
 * whole-year value lives in the table, not on the plot. */
export const RATE_WINDOW: Window = { x0: 0, x1: 12, y0: 0, y1: 26, xScale: 21, yScale: 21 };

/** Plot-area anchor in the 1200x720 design space (left edge, bottom edge). */
export const PLOT = { left: 130, bottom: 652 } as const;

export const toPx = (w: Window, x: number, y: number) => ({
  /* xPad centres a narrow equal-axis plot in the panel instead of leaving a
     40% blank gutter on the right (the CONTROL window is 13px/unit) */
  x: PLOT.left + (w.xPad ?? 0) + (x - w.x0) * w.xScale,
  y: PLOT.bottom - (y - w.y0) * w.yScale,
});

/** The segment of a line visible inside a window, clipped in DATA space
 *  (so the SVG never draws outside the plot even without a clipPath). */
export function visibleSegment(l: Line, w: Window): { xa: number; ya: number; xb: number; yb: number } | null {
  let xa = w.x0, xb = w.x1;
  if (l.m !== 0) {
    const xAtY = (y: number) => (y - l.b) / l.m;
    const [yLo, yHi] = [w.y0, w.y1];
    const cands = [xAtY(yLo), xAtY(yHi)].sort((p, q) => p - q);
    xa = Math.max(xa, cands[0]);
    xb = Math.min(xb, cands[1]);
  } else if (l.b < w.y0 || l.b > w.y1) {
    return null;
  }
  if (xa >= xb) return null;
  return { xa, ya: yAt(l, xa), xb, yb: yAt(l, xb) };
}

/* ── round 1: the rise prediction ─────────────────────────────────────────
 * The child picked two months `run` apart on Plan A (m = 2). Before the
 * triangle draws they predict the rise. Options are built around their OWN
 * pick, deterministic (no Math.random on a board a teacher replays), with the
 * correct answer's position rotated by run so it never sits in one slot. */

export function risePredictOptions(run: number, m: number): { label: string; correct: boolean }[] {
  const correct = m * run;
  const pool = [run, correct * 2, correct + 2, correct - 1, run * 3];
  const distractors: number[] = [];
  for (const d of pool) {
    if (d !== correct && d > 0 && !distractors.includes(d)) distractors.push(d);
    if (distractors.length === 3) break;
  }
  const opts = distractors.map((d) => ({ label: `$${d}`, correct: false }));
  opts.splice(run % (opts.length + 1), 0, { label: `$${correct}`, correct: true });
  return opts;
}

/* ── round 3: the challenge grader ────────────────────────────────────────
 * Graded by what the line ACTUALLY did between the challenge's start snapshot
 * and the moment the child presses Check. A failed check is never "wrong":
 * `note` names the parameter that moved and the effect it had, and the ghost
 * line stays on screen so before and after are visible together. Every note
 * uses the Grade 8 words (slope, y-intercept, shifted vertically); the
 * playground words tilt / slide never reach a child. */

export type ChallengeId = "steeper" | "shift" | "falling" | "flat";

export type Verdict = { pass: boolean; note: string };

const money = (n: number) => `$${n}`;

export function gradeChallenge(id: ChallengeId, start: Line, now: Line): Verdict {
  const dm = now.m !== start.m, db = now.b !== start.b;
  if (!dm && !db) return { pass: false, note: "The line has not moved yet. Change a control, then check." };

  switch (id) {
    case "steeper": {
      if (Math.abs(now.m) > Math.abs(start.m) && !db)
        return { pass: true, note: `The slope increased: ${M_GLYPH} m went ${start.m} to ${now.m}, while the y-intercept stayed ${start.b}. A slope further from 0 is a steeper line.` };
      if (!dm && db)
        return { pass: false, note: `${B_GLYPH} b went ${start.b} to ${now.b}: the line shifted vertically, but its slope is still ${start.m}. Steeper needs a larger slope, so change ${M_GLYPH} m.` };
      if (Math.abs(now.m) > Math.abs(start.m) && db)
        return { pass: false, note: `The slope increased, but the y-intercept also changed, ${start.b} to ${now.b}. Put ${B_GLYPH} b back to ${start.b}.` };
      if (dm && Math.abs(now.m) === Math.abs(start.m))
        return { pass: false, note: `${M_GLYPH} m went ${start.m} to ${now.m}: the same size, opposite sign. Steeper means a slope further from 0.` };
      return { pass: false, note: `${M_GLYPH} m went ${start.m} to ${now.m}: the rate of change got smaller. Steeper means a slope further from 0.` };
    }
    case "shift": {
      if (!dm && db)
        return { pass: true, note: `The y-intercept changed: ${B_GLYPH} b went ${start.b} to ${now.b}, while the slope remained ${now.m}. The line shifted vertically without changing its slope.` };
      if (dm && !db)
        return { pass: false, note: `${M_GLYPH} m went ${start.m} to ${now.m}: that changes the slope. Shifting the line without changing its slope is ${B_GLYPH} b's job.` };
      return { pass: false, note: `Both m and b changed, so the slope AND the y-intercept moved. Put ${M_GLYPH} m back to ${start.m}, then change only ${B_GLYPH} b.` };
    }
    case "falling": {
      if (now.m < 0)
        return { pass: true, note: `${M_GLYPH} m = ${now.m}: y decreases by ${money(Math.abs(now.m))} for every 1-month increase in x. A negative slope gives a decreasing relationship.` };
      if (now.m === 0)
        return { pass: false, note: `${M_GLYPH} m = 0 gives a constant value: y never changes. A decreasing relationship needs a slope BELOW 0.` };
      return { pass: false, note: `${M_GLYPH} m = ${now.m} still increases y by ${money(now.m)} each month. A decreasing relationship needs a negative slope.` };
    }
    case "flat": {
      if (now.m === 0)
        return { pass: true, note: `${M_GLYPH} m = 0: y remains ${money(now.b)} as x increases. A slope of 0 gives a horizontal line.` };
      return {
        pass: false,
        note: now.m > 0
          ? `y still increases by ${money(now.m)} each month. Flat means the slope is exactly 0.`
          : `y still decreases by ${money(Math.abs(now.m))} each month. Flat means the slope is exactly 0.`,
      };
    }
  }
}

/* ── control ranges (round 3) ─────────────────────────────────────────── */

export const M_RANGE = { min: -2, max: 4, step: 1 } as const;
export const B_RANGE = { min: 0, max: 20, step: 2 } as const;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The live equation string, always in y = mx + b shape (m = 1/0/-1 kept
 *  explicit on purpose: the lesson reads coefficients, never hides them). */
export const equationOf = (l: Line) => `y = ${l.m}x + ${l.b}`;
