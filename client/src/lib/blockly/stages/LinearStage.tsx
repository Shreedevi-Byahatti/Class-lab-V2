/**
 * LinearStage — the G8 "Two Plans, One Choice" Lab board: a SIMULATION.
 *
 * The child GRABS the mathematics. Nothing here is a stepper or a quiz pill:
 *
 *   Round 1 · THE TRIANGLE — two handles ride Plan A's line. Drag them and the
 *     rise/run triangle stretches live while the ratio chip stays pinned at
 *     $2/month. Invariance (8.EE.B.6) is WATCHED continuously, not announced.
 *   Round 2 · THE HANDLES — the ● start handle slides the line, the ▲ tilt
 *     handle pivots it. Four challenges recognized LIVE as the line satisfies
 *     them; a release that misses gets the parameter named, never "wrong".
 *   Round 3 · THE MATCHER — one story, six shuffled cards, build the set.
 *
 * While anything is dragged, every representation answers on every snap: the
 * equation chip, the month-by-month table, and Ria's bill for the year.
 *
 * THE WORLD: a teenager's study desk at dusk. Ria (the cousin the lesson is
 * about) speaks every coach line; the fairy-light string is DATA-BOUND (one
 * segment per finished round, all of it at the win). The win is HELD ~2s
 * (confetti, lights, Ria naming the maths) with a pending-flush on unmount.
 *
 * Scenes: "lab" (the three rounds) · "build" (drag the line until it IS
 * Plan B — the final-challenge board visit) · "ambient" (the calm desk for
 * teach steps' empty rail; runtime-only, never authored in JSON).
 *
 * Predictions still come first: each round's handles stay locked until the
 * child commits a prediction (never marked — the line itself answers).
 *
 * Fixed 1200x720 design space scaled uniformly; every window is EQUAL-AXIS.
 * Pure geometry/grading lives in linearEngine.ts.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playDing, playOrderComplete, preloadPuzzleSfx } from "@/lib/sfx";
import {
  PL, M_GLYPH, B_GLYPH, type Line, type ChallengeId, yAt, toPx, visibleSegment,
  TRIANGLE_WINDOW, CONTROL_WINDOW, type Window, gradeChallenge,
  M_RANGE, B_RANGE, clamp, equationOf,
} from "./linearEngine";

export type LinearConfig = {
  scene: "lab" | "build" | "ambient";
  orderText?: string;
  /** The line the child starts from — Plan A, y = mx + b. */
  plan: { m: number; b: number; label: string };
  /** Display window: x runs 0..xMax months. */
  xMax: number;
  /** Round 2's challenges (scene "lab"), recognized live on the line. */
  challenges?: { id: ChallengeId; text: string }[];
  /** Round 3, the representation matcher (storyboard S15). */
  matcher?: { m: number; b: number; story: string; unit: string };
  /** Scene "build": the line the child must turn theirs into. */
  target?: { m: number; b: number; label: string };
};

/** All no-ops: a direct-manipulation board, never worker-driven. */
const NOOP: StageHandlers = {
  say: async () => {},
  showCharacter: async () => {},
  hideCharacter: async () => {},
  setBackground: async () => {},
  showAnswerButtons: async () => false,
  bumpScore: () => {},
  resetScore: () => {},
  celebrate: async () => {},
};

const DESIGN_W = 1200;
const DESIGN_H = 720;
const TILT_X = 8; // the tilt handle rides the line at x = 8 months

/* ── tiny WebAudio voices (the Bridge pattern: no assets) ─────────────────── */
let AC: AudioContext | null = null;
function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.12, delay = 0) {
  try {
    AC ??= new AudioContext();
    const t0 = AC.currentTime + delay;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(AC.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch { /* audio blocked: the board still works in silence */ }
}
const sTick = () => tone(660, 0.05, "square", 0.05);
const sSelect = () => tone(440, 0.07, "triangle", 0.09);
const sNope = () => { tone(220, 0.12, "square", 0.1); tone(160, 0.16, "square", 0.1, 0.11); };
const sReach = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, "sine", 0.12, i * 0.13));

/* ── phase machine ───────────────────────────────────────────────────────── */

type Phase =
  | { round: 1; sub: "predict" | "drag" | "reveal" }        // the triangle
  | { round: 2; sub: "predict" | "drag"; ci: number }        // the handles
  | { round: 3; sub: "match" | "clue" | "done" }             // the matcher
  | { round: 0; sub: "drag" | "done" };                      // scene "build"

/* ── the world (always-on ambience + data-bound lights) ─────────────────── */

const KEYFRAMES = `
@keyframes lab-twinkle { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
@keyframes lab-glow { 0%,100% { opacity: .55 } 50% { opacity: .85 } }
@keyframes lab-sway { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3.5deg) } }
@keyframes lab-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
@keyframes lab-shake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-6px) } 40% { transform: translateX(5px) } 60% { transform: translateX(-4px) } 80% { transform: translateX(3px) } }
@keyframes lab-confetti { 0% { transform: translateY(-20px) rotate(0deg); opacity: 1 } 100% { transform: translateY(560px) rotate(560deg); opacity: 0 } }
@keyframes lab-drift { 0%,100% { transform: translateX(0) } 50% { transform: translateX(34px) } }
@keyframes lab-pulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.18) } }
`;

/** The study-desk world. litRounds 0..3; celebrate lights everything. */
function DeskWorld({ litRounds, celebrate, full }: { litRounds: number; celebrate: boolean; full?: boolean }) {
  const BULBS = 15;
  const perSeg = BULBS / 3;
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #e8e4f4 0%, #eef2f9 42%, #f2ede2 100%)" }} />
      <div style={{ position: "absolute", left: "30%", top: -60, width: 380, height: 280, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,110,0.20), transparent 70%)", animation: "lab-drift 26s ease-in-out infinite" }} />
      <div style={{ position: "absolute", right: "6%", top: 40, width: 300, height: 240, borderRadius: "50%", background: "radial-gradient(circle, rgba(168,140,255,0.12), transparent 70%)", animation: "lab-drift 34s ease-in-out infinite reverse" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 44, background: "linear-gradient(180deg, #c89b66 0%, #b07f4c 100%)", borderTop: "3px solid #a97847" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, height: 5, background: "rgba(58,35,18,0.12)" }} />
      <svg width={DESIGN_W} height={64} viewBox={`0 0 ${DESIGN_W} 64`} style={{ position: "absolute", top: 0, left: 0 }}>
        <path d={`M 0 10 Q ${DESIGN_W / 4} 26 ${DESIGN_W / 2} 12 T ${DESIGN_W} 14`} fill="none" stroke="#b9a58a" strokeWidth={1.6} />
        {Array.from({ length: BULBS }, (_, i) => {
          const x = ((i + 0.5) / BULBS) * DESIGN_W;
          const t = (i + 0.5) / BULBS;
          const y = t < 0.5 ? 10 + 26 * Math.sin(Math.PI * t * 2) * 0.5 + 4 : 13 + 10 * Math.sin(Math.PI * (t - 0.5) * 2) * 0.5;
          const lit = celebrate || i < litRounds * perSeg;
          return (
            <circle key={i} cx={x} cy={y + 8} r={lit ? 5 : 3.5}
              fill={lit ? "#ffd66e" : "#d8d2c6"}
              style={lit ? { animation: `lab-twinkle ${2 + (i % 3) * 0.7}s ease-in-out ${i * 0.21}s infinite`, filter: "drop-shadow(0 0 6px #ffd66e)" } : undefined} />
          );
        })}
      </svg>
      {full && <>
      <svg width={150} height={120} viewBox="0 0 150 120" style={{ position: "absolute", left: 2, top: 40 }}>
        <line x1={118} y1={14} x2={60} y2={64} stroke="#8a6a3f" strokeWidth={6} strokeLinecap="round" />
        <path d="M 106 2 L 140 26 L 118 44 Z" fill="#b07f4c" stroke="#8a6a3f" strokeWidth={2} />
        <ellipse cx={104} cy={46} rx={40} ry={22} fill="#ffd66e" opacity={0.5} style={{ animation: "lab-glow 4s ease-in-out infinite" }} />
      </svg>
      <svg width={90} height={110} viewBox="0 0 90 110" style={{ position: "absolute", left: 8, bottom: 30 }}>
        <g style={{ transformOrigin: "45px 78px", animation: "lab-sway 5.5s ease-in-out infinite" }}>
          <path d="M 45 78 C 30 52 20 46 12 44 C 26 40 40 52 45 66 Z" fill="#4e9e6a" />
          <path d="M 45 78 C 58 48 70 42 80 42 C 68 36 52 48 45 64 Z" fill="#3d8a58" />
          <path d="M 45 78 C 44 50 46 40 45 30 C 52 44 50 62 47 76 Z" fill="#5cb078" />
        </g>
        <path d="M 28 78 L 62 78 L 56 106 L 34 106 Z" fill="#c96f4a" stroke="#a9552f" strokeWidth={2} />
      </svg>
      </>}
    </div>
  );
}

/** 18-piece one-shot confetti. */
function Confetti() {
  const COLORS = [PL.line, PL.m, PL.b, PL.good, PL.tri2, "#ffd66e"];
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 6 }}>
      {Array.from({ length: 18 }, (_, i) => (
        <div key={i} style={{
          position: "absolute", left: `${6 + (i * 5.2) % 88}%`, top: -12,
          width: 10 + (i % 3) * 3, height: 13 + ((i * 2) % 3) * 3,
          background: COLORS[i % COLORS.length], borderRadius: 2,
          animation: `lab-confetti ${1.7 + (i % 5) * 0.22}s ease-in ${(i % 7) * 0.08}s forwards`,
        }} />
      ))}
    </div>
  );
}

/* ── Ria, the coach (coded flat-vector, the G7 Marla pattern) ────────────── */

function Ria({ pose }: { pose: "idle" | "happy" | "think" }) {
  const HOODIE = "#d9a13b", HOODIE_DARK = "#b9832a", SKIN = "#e8b48c", HAIR = "#3a2a20";
  return (
    <svg width={86} height={112} viewBox="0 0 86 112" role="img" aria-label="Ria, your cousin"
         style={{ animation: "lab-bob 3.2s ease-in-out infinite" }}>
      <path d="M 16 112 C 14 78 22 62 43 62 C 64 62 72 78 70 112 Z" fill={HOODIE} />
      <path d="M 26 70 C 30 62 56 62 60 70 C 56 76 30 76 26 70 Z" fill={HOODIE_DARK} />
      <line x1={38} y1={72} x2={37} y2={86} stroke="#f4e6c8" strokeWidth={2} strokeLinecap="round" />
      <line x1={48} y1={72} x2={49} y2={86} stroke="#f4e6c8" strokeWidth={2} strokeLinecap="round" />
      <rect x={60} y={84} width={16} height={24} rx={3} fill="#1e293b" transform="rotate(8 68 96)" />
      <rect x={62.5} y={87} width={11} height={18} rx={1.5} fill="#f8fafc" transform="rotate(8 68 96)" />
      <circle cx={43} cy={40} r={20} fill={SKIN} />
      <path d="M 23 38 C 23 24 32 18 43 18 C 54 18 63 24 63 38 C 58 30 50 27 43 27 C 36 27 28 30 23 38 Z" fill={HAIR} />
      <circle cx={43} cy={15} r={8} fill={HAIR} />
      {pose === "happy" && (<g>
        <path d="M 33 38 Q 36 34 39 38" fill="none" stroke={HAIR} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M 47 38 Q 50 34 53 38" fill="none" stroke={HAIR} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M 35 47 Q 43 55 51 47" fill="none" stroke="#a9552f" strokeWidth={2.6} strokeLinecap="round" />
      </g>)}
      {pose === "idle" && (<g>
        <circle cx={36} cy={38} r={2.6} fill={HAIR} />
        <circle cx={50} cy={38} r={2.6} fill={HAIR} />
        <path d="M 37 48 Q 43 52 49 48" fill="none" stroke="#a9552f" strokeWidth={2.4} strokeLinecap="round" />
      </g>)}
      {pose === "think" && (<g>
        <circle cx={36} cy={38} r={2.6} fill={HAIR} />
        <circle cx={50} cy={38} r={2.6} fill={HAIR} />
        <line x1={33} y1={31} x2={40} y2={33} stroke={HAIR} strokeWidth={2.2} strokeLinecap="round" />
        <line x1={53} y1={31} x2={46} y2={33} stroke={HAIR} strokeWidth={2.2} strokeLinecap="round" />
        <path d="M 38 49 Q 43 47 48 50" fill="none" stroke="#a9552f" strokeWidth={2.4} strokeLinecap="round" />
      </g>)}
    </svg>
  );
}

/* ── small HTML atoms ─────────────────────────────────────────────────────── */

function Card(props: { x: number; y: number; w: number; h?: number; children: React.ReactNode; tint?: string }) {
  const { x, y, w, h, children, tint } = props;
  return (
    <div style={{
      position: "absolute", left: x, top: y, width: w, height: h,
      background: PL.panel, border: `1.5px solid ${tint ?? PL.panelEdge}`, borderRadius: 16,
      boxShadow: "0 3px 14px rgba(30,41,59,0.06)", padding: "14px 18px", boxSizing: "border-box",
    }}>{children}</div>
  );
}

function Pill(props: { onClick?: () => void; disabled?: boolean; children: React.ReactNode; tone?: "line" | "plain" | "m" | "b" | "good"; big?: boolean; testId?: string }) {
  const { onClick, disabled, children, tone = "plain", big, testId } = props;
  const bg = tone === "line" ? PL.line : tone === "m" ? PL.mSoft : tone === "b" ? PL.bSoft : tone === "good" ? PL.good : "#fff";
  const fg = tone === "line" || tone === "good" ? "#fff" : PL.ink;
  const edge = tone === "m" ? PL.m : tone === "b" ? PL.b : tone === "line" ? PL.line : tone === "good" ? PL.good : PL.cardEdge;
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} data-testid={testId}
      style={{
        background: bg, color: fg, border: `2px solid ${edge}`, borderRadius: 999,
        padding: big ? "12px 26px" : "9px 18px", fontSize: big ? 17 : 15, fontWeight: 800,
        cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.45 : 1,
        boxShadow: disabled ? "none" : "0 2px 8px rgba(30,41,59,0.10)",
      }}
    >{children}</button>
  );
}

/* ── the graph (SVG layer, design coordinates) ──────────────────────────── */

function Grid({ w }: { w: Window }) {
  const els: React.ReactNode[] = [];
  const xStep = 2, yStep = w.yScale === TRIANGLE_WINDOW.yScale ? 4 : 10;
  const yFirst = Math.ceil(w.y0 / yStep) * yStep;
  for (let gx = w.x0; gx <= w.x1; gx += 1) {
    const p = toPx(w, gx, w.y0), q = toPx(w, gx, w.y1);
    els.push(<line key={`vx${gx}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={gx % xStep === 0 ? PL.gridBold : PL.grid} strokeWidth={1} />);
    if (gx % xStep === 0) els.push(<text key={`vt${gx}`} x={p.x} y={p.y + 20} textAnchor="middle" fontSize={12} fill={PL.inkSoft}>{gx}</text>);
  }
  for (let gy = yFirst; gy <= w.y1; gy += yStep) {
    const p = toPx(w, w.x0, gy), q = toPx(w, w.x1, gy);
    els.push(<line key={`hy${gy}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={gy === 0 ? PL.axis : PL.grid} strokeWidth={gy === 0 ? 1.5 : 1} />);
    els.push(<text key={`ht${gy}`} x={p.x - 8} y={p.y + 4} textAnchor="end" fontSize={12} fill={PL.inkSoft}>{gy}</text>);
  }
  const bl = toPx(w, w.x0, w.y0), tr = toPx(w, w.x1, w.y1);
  els.push(<rect key="fr" x={bl.x} y={tr.y} width={tr.x - bl.x} height={bl.y - tr.y} fill="none" stroke={PL.axis} strokeWidth={1.5} rx={2} />);
  return <g>{els}</g>;
}

function LinePath({ l, w, color, width = 3.5, dash }: { l: Line; w: Window; color: string; width?: number; dash?: string }) {
  const seg = visibleSegment(l, w);
  if (!seg) return null;
  const a = toPx(w, seg.xa, seg.ya), b = toPx(w, seg.xb, seg.yb);
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />;
}

/** A draggable grab-point: big hit area, ring, grab cursor, pulse until first use. */
function Handle({ cx, cy, color, label, onDown, pulse, testId, disabled }: {
  cx: number; cy: number; color: string; label?: string; pulse?: boolean; disabled?: boolean;
  onDown: (e: React.PointerEvent) => void; testId: string;
}) {
  return (
    <g data-testid={testId}
       style={{ pointerEvents: disabled ? "none" : "auto", cursor: "grab", opacity: disabled ? 0.35 : 1 }}
       onPointerDown={onDown}>
      <circle cx={cx} cy={cy} r={22} fill="transparent" />
      <g style={pulse ? { transformOrigin: `${cx}px ${cy}px`, animation: "lab-pulse 1.6s ease-in-out infinite" } : undefined}>
        <circle cx={cx} cy={cy} r={11} fill="#fff" stroke={color} strokeWidth={4} />
        <circle cx={cx} cy={cy} r={4} fill={color} />
      </g>
      {label && <text x={cx + 16} y={cy - 12} fontSize={13} fontWeight={900} fill={color}>{label}</text>}
    </g>
  );
}

/* ── the stage ──────────────────────────────────────────────────────────── */

export const LinearStage = forwardRef<MazeStageRef, { config: LinearConfig; onWin?: () => void }>(
  function LinearStage({ config, onWin }, ref) {
    const plan: Line = useMemo(() => ({ m: config.plan.m, b: config.plan.b }), [config.plan.m, config.plan.b]);
    const challenges = useMemo(() => config.challenges ?? [], [config.challenges]);
    const scene = config.scene;
    const target = config.target;

    const [phase, setPhase] = useState<Phase>(scene === "build" ? { round: 0, sub: "drag" } : { round: 1, sub: "predict" });
    const [line, setLine] = useState<Line>(plan);
    const [challengeStart, setChallengeStart] = useState<Line>(plan);
    /* round 1: the triangle's two feet (months), and the widths visited */
    const [tri, setTri] = useState<[number, number]>([2, 3]);
    const [widths, setWidths] = useState<number[]>([1]);
    const [predict1, setPredict1] = useState<string | null>(null);
    const [coach, setCoach] = useState<{ text: string; tone: "info" | "good" | "nudge" }>({
      text: config.orderText ?? "Grab a handle and drag it.", tone: "info",
    });
    const [won, setWon] = useState(false);
    const [celebrating, setCelebrating] = useState(false);
    const [dragging, setDragging] = useState<null | "start" | "tilt" | "t1" | "t2">(null);
    const wonRef = useRef(false);

    /* round 3: SIX shuffled cards (3 right + 3 distractors), pick the set */
    const [sel, setSel] = useState<number[]>([]);
    const [cluePick, setCluePick] = useState<number | null>(null);
    const matcher = config.matcher;
    type MCard = { cat: "table" | "graph" | "equation"; v: unknown; correct: boolean; mismatch: string };
    const cards = useMemo<MCard[] | null>(() => {
      if (!matcher) return null;
      const { m, b, unit } = matcher;
      const rows = (rate: number, start: number) => [0, 1, 2].map((x) => [String(x), `$${start + rate * x}`]);
      const pool: MCard[] = [
        { cat: "table", v: rows(m, b), correct: true, mismatch: "" },
        { cat: "table", v: rows(m - 1, b), correct: false, mismatch: `Check the jumps in that table: it grows $${m - 1} each ${unit}. The story grows $${m}.` },
        { cat: "graph", v: { m, b }, correct: true, mismatch: "" },
        { cat: "graph", v: { m, b: 0 }, correct: false, mismatch: `That line starts at $0. The story starts with $${b} already saved.` },
        { cat: "equation", v: `y = ${m}x + ${b}`, correct: true, mismatch: "" },
        { cat: "equation", v: `y = ${b}x + ${m}`, correct: false, mismatch: `y = ${b}x + ${m} starts at $${m} and grows $${b} each ${unit}. The numbers are swapped.` },
      ];
      const seed = m * 7 + b * 3;
      for (let i = pool.length - 1; i > 0; i--) {
        const j = (seed * (i + 3) + i * 5) % (i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool;
    }, [matcher]);

    // fit the fixed design space into the slot (CoordGame pattern)
    const outerRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [scale, setScale] = useState(1);
    useEffect(() => {
      const el = outerRef.current;
      if (!el) return;
      const fit = () => setScale(Math.min((el.clientWidth || 1) / DESIGN_W, (el.clientHeight || 1) / DESIGN_H));
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    useEffect(() => { preloadPuzzleSfx(); }, []);

    /* THE WIN, HELD (Tower pattern: pending-flush on unmount) */
    const onWinRef = useRef(onWin);
    onWinRef.current = onWin;
    const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const winFlushed = useRef(false);
    const flushWin = useCallback(() => {
      if (winFlushed.current) return;
      winFlushed.current = true;
      onWinRef.current?.();
    }, []);
    useEffect(() => () => {
      if (winTimer.current) clearTimeout(winTimer.current);
      if (wonRef.current) flushWin();
    }, [flushWin]);

    const winLine = scene === "build" && target
      ? `That is ${target.label} exactly: $${target.m} each month from $${target.b}. Now I have both models. Thank you!`
      : `Three rounds, one idea: ${M_GLYPH} tilt changes the rate, ${B_GLYPH} start slides the line, and the story, table, graph and equation all say the same thing.`;

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      setCelebrating(true);
      sReach();
      playOrderComplete();
      setCoach({ text: winLine, tone: "good" });
      winTimer.current = setTimeout(flushWin, 2000);
    }, [flushWin, winLine]);

    const reset = useCallback(() => {
      wonRef.current = false;
      winFlushed.current = false;
      if (winTimer.current) { clearTimeout(winTimer.current); winTimer.current = null; }
      setWon(false); setCelebrating(false);
      setPhase(scene === "build" ? { round: 0, sub: "drag" } : { round: 1, sub: "predict" });
      setLine(plan); setChallengeStart(plan);
      setTri([2, 3]); setWidths([1]); setPredict1(null);
      setSel([]); setCluePick(null); setDragging(null);
      setCoach({ text: config.orderText ?? "Grab a handle and drag it.", tone: "info" });
    }, [plan, config.orderText, scene]);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    const window_: Window = phase.round === 1 ? TRIANGLE_WINDOW : CONTROL_WINDOW;
    const litRounds = phase.round === 0 ? (won ? 3 : 0)
      : won ? 3
      : phase.round === 3 && phase.sub === "done" ? 3
      : phase.round - 1;

    /* ── pointer → data space (the simulation's core) ── */
    const dataAt = (e: { clientX: number; clientY: number }) => {
      const el = svgRef.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width) * DESIGN_W;
      const dy = ((e.clientY - r.top) / r.height) * DESIGN_H;
      return {
        x: window_.x0 + (dx - 130) / window_.xScale,
        y: window_.y0 + (652 - dy) / window_.yScale,
      };
    };

    /* live grading in round 2 / build, evaluated on every snap */
    const ci = phase.round === 2 ? phase.ci : 0;
    const challenge = challenges[Math.min(ci, Math.max(challenges.length - 1, 0))];
    const liveVerdict = phase.round === 2 && phase.sub === "drag" && challenge
      ? gradeChallenge(challenge.id, challengeStart, line)
      : null;
    const buildMatched = scene === "build" && target ? line.m === target.m && line.b === target.b : false;

    const beginDrag = (which: "start" | "tilt" | "t1" | "t2") => (e: React.PointerEvent) => {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      setDragging(which);
    };

    const onMove = (e: React.PointerEvent) => {
      if (!dragging) return;
      const d = dataAt(e);
      if (!d) return;
      if (dragging === "start") {
        const nb = clamp(Math.round(d.y / B_RANGE.step) * B_RANGE.step, B_RANGE.min, B_RANGE.max);
        setLine((l) => { if (l.b !== nb) { sTick(); return { ...l, b: nb }; } return l; });
      } else if (dragging === "tilt") {
        setLine((l) => {
          const nm = clamp(Math.round((d.y - l.b) / TILT_X), M_RANGE.min, M_RANGE.max);
          if (l.m !== nm) { sTick(); return { ...l, m: nm }; }
          return l;
        });
      } else {
        const mth = Math.round(d.x);
        setTri(([a, b2]) => {
          if (dragging === "t1") {
            const na = clamp(mth, 0, b2 - 1);
            if (na !== a) { sTick(); return [na, b2]; }
          } else {
            const nb2 = clamp(mth, a + 1, 11);
            if (nb2 !== b2) { sTick(); return [a, nb2]; }
          }
          return [a, b2];
        });
      }
    };

    /* track the widths the child has SEEN (round 1 unlocks after 3 of them) */
    useEffect(() => {
      const wdt = tri[1] - tri[0];
      setWidths((ws) => (ws.includes(wdt) ? ws : [...ws, wdt]));
    }, [tri]);

    const endDrag = () => {
      if (!dragging) return;
      setDragging(null);
      /* a release that misses the challenge gets the parameter named — the
         never-"wrong" grading voice, now at the moment of letting go */
      if (phase.round === 2 && liveVerdict && !liveVerdict.pass && (line.m !== challengeStart.m || line.b !== challengeStart.b)) {
        setCoach({ text: liveVerdict.note, tone: "nudge" });
      }
      if (scene === "build" && !buildMatched && target && (line.m !== plan.m || line.b !== plan.b)) {
        const wrongM = line.m !== target.m, wrongB = line.b !== target.b;
        if (wrongM || wrongB) {
          sNope();
          setCoach({
            text: wrongM && wrongB
              ? `Not yet. ${target.label} charges $${target.m} each month and starts at $${target.b}.`
              : wrongM
                ? `The start is right. ${target.label} charges $${target.m} each month; the tilt is at ${line.m}.`
                : `The rate is right. ${target.label} starts at $${target.b}; the start is at ${line.b}.`,
            tone: "nudge",
          });
        }
      }
    };

    /* round 2: lock a met challenge in */
    const lockChallenge = () => {
      if (!liveVerdict?.pass) return;
      playDing();
      setCoach({ text: liveVerdict.note, tone: "good" });
      const nextCi = ci + 1;
      setChallengeStart(line);
      if (nextCi >= challenges.length) {
        if (matcher) {
          setPhase({ round: 3, sub: "match" });
          setCoach({ text: `Round 3. A new story, new units: ${matcher.unit}s and dollars saved. Build its matching set.`, tone: "info" });
        } else { setPhase({ round: 3, sub: "done" }); }
      } else {
        setPhase({ round: 2, sub: "predict", ci: nextCi });
      }
    };

    /* round 3 grading: name the FIRST specific mismatch, never "wrong" */
    const checkMatch = () => {
      if (!cards) return;
      if (sel.length !== 3) { setCoach({ text: "Pick three cards: one table, one graph, one equation.", tone: "info" }); return; }
      const picked = sel.map((i) => cards[i]);
      const cats = picked.map((c) => c.cat);
      for (const k of ["table", "graph", "equation"] as const) {
        const n = cats.filter((c) => c === k).length;
        if (n > 1) { sNope(); setCoach({ text: `You picked two ${k}s. The set needs one of each kind.`, tone: "nudge" }); return; }
        if (n === 0) { setCoach({ text: `The set still needs a ${k}.`, tone: "info" }); return; }
      }
      const bad = picked.find((c) => !c.correct);
      if (bad) { sNope(); setCoach({ text: bad.mismatch, tone: "nudge" }); return; }
      playDing();
      setPhase({ round: 3, sub: "clue" });
      setCoach({ text: "The set of four holds. One question left: what PROVES it?", tone: "good" });
    };

    /* ── render helpers ── */
    const roundChip = (n: 1 | 2 | 3, label: string) => {
      const active = phase.round === n;
      const past = phase.round > n || won || (n === 3 && phase.round === 3 && phase.sub === "done");
      return (
        <div key={n} style={{
          padding: "6px 16px", borderRadius: 999, fontSize: 14, fontWeight: 800,
          background: active && !past ? PL.line : past ? PL.goodSoft : "#fff",
          color: active && !past ? "#fff" : past ? PL.good : PL.inkSoft,
          border: `1.5px solid ${active && !past ? PL.line : past ? PL.good : PL.cardEdge}`,
        }}>{past ? "✓ " : ""}{n} · {label}</div>
      );
    };

    /* the live representations: table + Ria's bill, always synchronized */
    const liveTable = (l: Line) => (
      <div data-testid="live-table" style={{ marginTop: 14, background: PL.panel, border: `1.5px solid ${PL.cardEdge}`, borderRadius: 14, padding: "10px 14px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 14.5, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
          <tbody>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>months</td>
              {[0, 1, 2, 3, 4].map((x) => <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, textAlign: "right" }}>{x}</td>)}
            </tr>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>y ($)</td>
              {[0, 1, 2, 3, 4].map((x) => <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, borderTop: `1px solid ${PL.cardEdge}`, textAlign: "right" }}>{yAt(l, x)}</td>)}
            </tr>
          </tbody>
        </table>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: PL.m }}>step: {l.m >= 0 ? "+" : ""}{l.m} each month</div>
          <div data-testid="bill" style={{ fontSize: 13.5, fontWeight: 800, color: PL.b, marginTop: 2 }}>
            a whole year: ${yAt(l, 12)}
          </div>
        </div>
      </div>
    );

    /* ambient: the calm desk with Plan A drawn — for teach steps' empty rail */
    if (scene === "ambient") {
      return (
        <div ref={outerRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: PL.board }}>
          <style>{KEYFRAMES}</style>
          <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden" }}>
            <DeskWorld litRounds={0} celebrate={false} full />
            <div style={{ position: "absolute", left: 330, top: 70, width: 540, height: 590, background: PL.panel, border: `1.5px solid ${PL.panelEdge}`, borderRadius: 18, boxShadow: "0 3px 14px rgba(30,41,59,0.08)" }} />
            <svg width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} role="img" aria-label="Plan A's line, resting">
              <g transform="translate(250, 10)">
                <Grid w={TRIANGLE_WINDOW} />
                <LinePath l={plan} w={TRIANGLE_WINDOW} color={PL.line} />
              </g>
            </svg>
            <div style={{ position: "absolute", left: 24, bottom: 56, display: "flex", alignItems: "flex-end", gap: 6 }}>
              <Ria pose="idle" />
              <div style={{ background: "#fff", border: `1.5px solid ${PL.cardEdge}`, borderRadius: 14, padding: "10px 14px", marginBottom: 26, fontSize: 14, fontWeight: 700, color: PL.inkSoft, maxWidth: 230 }}>
                Read the panel on the left. The Lab opens when there is a line to grab.
              </div>
            </div>
          </div>
        </div>
      );
    }

    const rise = plan.m * (tri[1] - tri[0]);
    const run = tri[1] - tri[0];
    const dragEnabled =
      (phase.round === 1 && phase.sub === "drag") ||
      (phase.round === 2 && phase.sub === "drag") ||
      (phase.round === 0 && phase.sub === "drag");

    const taskText =
      scene === "build" ? (config.orderText ?? `Drag the line until it IS ${target?.label ?? "the target"}.`)
      : phase.round === 1 ? "Stretch the triangle. Watch rise ÷ run."
      : phase.round === 2 ? (challenge?.text ?? "")
      : phase.sub === "clue" || phase.sub === "done" ? "Which clue PROVES your match?"
      : "One story, four faces. Build the matching set.";

    const startPt = toPx(window_, 0, line.b);
    const tiltPt = toPx(window_, TILT_X, yAt(line, TILT_X));
    const t1Pt = toPx(window_, tri[0], yAt(plan, tri[0]));
    const t2Pt = toPx(window_, tri[1], yAt(plan, tri[1]));
    const triCorner = toPx(window_, tri[1], yAt(plan, tri[0]));

    return (
      <div ref={outerRef} style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden", touchAction: "none", userSelect: "none", background: PL.board,
      }}>
        <style>{KEYFRAMES}</style>
        <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden", fontFamily: "inherit" }}>
          <DeskWorld litRounds={litRounds} celebrate={celebrating} />
          {celebrating && <Confetti />}

          {/* top strip: rounds + live equation */}
          <div style={{ position: "absolute", left: 24, top: 22, right: 24, display: "flex", alignItems: "center", gap: 10 }}>
            {scene === "lab" && (<>
              {roundChip(1, "Triangle")}
              {roundChip(2, "Handles")}
              {matcher && roundChip(3, "Matcher")}
            </>)}
            {scene === "build" && (
              <div style={{ padding: "6px 16px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: PL.line, color: "#fff" }}>
                Build {target?.label}
              </div>
            )}
            <div style={{ flex: 1 }} />
            <div data-testid="equation" style={{
              padding: "7px 18px", borderRadius: 12, background: "#fff", border: `1.5px solid ${PL.cardEdge}`,
              fontSize: 17, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
            }}>
              {phase.round === 3
                ? <>Round 3 · {matcher?.unit}s and dollars</>
                : <>{(phase.round === 2 || phase.round === 0) && (line.m !== plan.m || line.b !== plan.b) ? "Your line" : config.plan.label} · y = <span style={{ color: PL.m }}>{line.m}</span>x + <span style={{ color: PL.b }}>{line.b}</span></>}
            </div>
          </div>

          {/* graph panel (rounds 1-2 + build); round 3 gets the story spotlight */}
          <div style={{
            position: "absolute", left: 24, top: 64, width: 440, height: 644,
            background: PL.panel, border: `1.5px solid ${PL.panelEdge}`, borderRadius: 18,
            boxShadow: "0 3px 14px rgba(30,41,59,0.06)",
          }} />
          {phase.round === 3 && matcher && (
            <div style={{ position: "absolute", left: 24, top: 64, width: 440, height: 644, borderRadius: 18, background: PL.panel, border: `1.5px solid ${PL.panelEdge}`, zIndex: 2, padding: "28px 26px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.6, color: PL.line }}>A NEW STORY</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: PL.ink, lineHeight: 1.35 }}>{matcher.story}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: PL.inkSoft, lineHeight: 1.5 }}>
                x counts {matcher.unit}s. y is the dollars saved.
              </div>
              <div style={{ marginTop: "auto", background: PL.card, border: `1.5px solid ${PL.cardEdge}`, borderRadius: 14, padding: "14px 16px", fontSize: 14.5, fontWeight: 700, color: PL.inkSoft, lineHeight: 1.55 }}>
                One story can be told four ways: words, a table, a graph and an equation.
                Find the table, the graph and the equation that tell THIS story.
              </div>
            </div>
          )}

          {/* THE SIMULATION SURFACE: one svg, pointer events live here */}
          <svg ref={svgRef} width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`}
               style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
               onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={endDrag}
               role="img" aria-label={`Graph of ${config.plan.label}`}>
            <Grid w={window_} />
            <text x={130} y={92} fontSize={13} fontWeight={800} fill={PL.inkSoft}>Cost ($)</text>
            <text x={(130 + 382) / 2} y={700} textAnchor="middle" fontSize={13} fontWeight={800} fill={PL.inkSoft}>Months</text>

            {/* ghost (the challenge's start / Plan A in build) under the live line */}
            {(phase.round === 2 || phase.round === 0) && (line.m !== challengeStart.m || line.b !== challengeStart.b) && (
              <g>
                <LinePath l={challengeStart} w={window_} color={PL.ghost} width={3} dash="7 6" />
                <line x1={236} y1={88} x2={264} y2={88} stroke={PL.ghost} strokeWidth={3} strokeDasharray="7 6" />
                <text x={270} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>before</text>
                <line x1={330} y1={88} x2={358} y2={88} stroke={PL.line} strokeWidth={3.5} />
                <text x={364} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>now</text>
              </g>
            )}
            <LinePath l={phase.round === 1 ? plan : line} w={window_} color={PL.line} width={4} />

            {/* round 1: the living triangle */}
            {phase.round === 1 && phase.sub !== "predict" && (
              <g>
                <path d={`M ${t1Pt.x} ${t1Pt.y} L ${triCorner.x} ${triCorner.y} L ${t2Pt.x} ${t2Pt.y} Z`} fill={PL.tri1Soft} fillOpacity={0.6} />
                <line x1={t1Pt.x} y1={t1Pt.y} x2={triCorner.x} y2={triCorner.y} stroke={PL.tri1} strokeWidth={3.5} />
                <line x1={triCorner.x} y1={triCorner.y} x2={t2Pt.x} y2={t2Pt.y} stroke={PL.tri1} strokeWidth={3.5} />
                <text x={(t1Pt.x + triCorner.x) / 2} y={triCorner.y + 20} textAnchor="middle" fontSize={14} fontWeight={900} fill={PL.tri1}>run {run}</text>
                <text x={triCorner.x + 10} y={(triCorner.y + t2Pt.y) / 2 + 4} fontSize={14} fontWeight={900} fill={PL.tri1}>rise ${rise}</text>
                <Handle cx={t1Pt.x} cy={t1Pt.y} color={PL.tri1} onDown={beginDrag("t1")} testId="handle-t1"
                        pulse={widths.length < 2 && !dragging} disabled={!dragEnabled} />
                <Handle cx={t2Pt.x} cy={t2Pt.y} color={PL.tri2} onDown={beginDrag("t2")} testId="handle-t2"
                        pulse={widths.length < 2 && !dragging} disabled={!dragEnabled} />
              </g>
            )}

            {/* rounds 2 + build: the start and tilt handles ON the line */}
            {(phase.round === 2 || phase.round === 0) && (
              <g>
                <Handle cx={startPt.x} cy={startPt.y} color={PL.b} label={`${B_GLYPH} start`}
                        onDown={beginDrag("start")} testId="handle-start"
                        pulse={!dragging && line.b === challengeStart.b && line.m === challengeStart.m}
                        disabled={!dragEnabled} />
                <Handle cx={tiltPt.x} cy={tiltPt.y} color={PL.m} label={`${M_GLYPH} tilt`}
                        onDown={beginDrag("tilt")} testId="handle-tilt"
                        pulse={!dragging && line.b === challengeStart.b && line.m === challengeStart.m}
                        disabled={!dragEnabled} />
              </g>
            )}
          </svg>

          {/* right column: task card */}
          <Card x={488} y={64} w={688} h={104}>
            <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.6, color: PL.inkFaint, textTransform: "uppercase" }}>
              {scene === "build" ? "The last build"
                : phase.round === 2 ? `Round 2 · Challenge ${Math.min(ci + 1, challenges.length)} of ${challenges.length}`
                : `Round ${phase.round} of ${matcher ? 3 : 2}`}
            </div>
            <div data-testid="task-text" style={{ fontSize: 20, fontWeight: 800, color: PL.ink, marginTop: 6, lineHeight: 1.3 }}>
              {taskText}
            </div>
          </Card>

          {/* interaction zone */}
          <div style={{ position: "absolute", left: 488, top: 184, width: 688, height: 392 }}>

            {/* R1 predict gate: locked before the handles wake up */}
            {scene === "lab" && phase.round === 1 && phase.sub === "predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink, lineHeight: 1.4 }}>
                  Two handles sit on Plan A's line. You are about to stretch the triangle between them.<br />
                  As it gets wider, what happens to <b>rise ÷ run</b>?
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {(["It gets bigger", "It gets smaller", "It stays the same"] as const).map((t, ti) => (
                    <Pill key={t} testId={`r1-${["bigger", "smaller", "same"][ti]}`} onClick={() => {
                      setPredict1(t);
                      setPhase({ round: 1, sub: "drag" });
                      setCoach({ text: "Locked in. Grab a handle and stretch the triangle.", tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The triangle itself will answer.</div>
              </Card>
            )}

            {/* R1 live readout while dragging */}
            {scene === "lab" && phase.round === 1 && phase.sub !== "predict" && (
              <>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <div data-testid="ratio" style={{
                    background: PL.tri1Soft, border: `2px solid ${PL.tri1}`, borderRadius: 14,
                    padding: "12px 18px", fontSize: 22, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
                  }}>
                    rise ${rise} ÷ run {run} = <span style={{ color: PL.tri1 }}>${rise / run} per month</span>
                  </div>
                </div>
                <div style={{ marginTop: 12, fontSize: 15, fontWeight: 700, color: PL.inkSoft }}>
                  Widths you have tried: {widths.slice().sort((a, b2) => a - b2).map((wd) => `${wd}`).join(" · ")}
                  {widths.length < 3 && <span> — try {3 - widths.length} more</span>}
                </div>
                {phase.sub === "drag" && widths.length >= 3 && (
                  <div style={{ marginTop: 16 }}>
                    <Pill tone="line" big testId="lock-r1" onClick={() => {
                      playDing();
                      setPhase({ round: 1, sub: "reveal" });
                      setCoach({ text: `You predicted: ${predict1?.toLowerCase() ?? "..."}. Every width you tried gave $${plan.m} per month. Slope belongs to the line, not to the triangle.`, tone: "good" });
                    }}>It stays at ${plan.m}. Lock it in ✓</Pill>
                  </div>
                )}
                {phase.sub === "reveal" && (
                  <div style={{ marginTop: 16 }}>
                    <Pill tone="line" big testId="to-round-2" onClick={() => {
                      setPhase({ round: 2, sub: "predict", ci: 0 });
                      setChallengeStart(line);
                      setCoach({ text: "Round 2. The line itself is yours now: one handle slides it, one tilts it.", tone: "info" });
                    }}>Round 2: grab the line →</Pill>
                  </div>
                )}
              </>
            )}

            {/* R2 predict gate per challenge */}
            {scene === "lab" && phase.round === 2 && phase.sub === "predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink }}>Which handle will do it?</div>
                <div style={{ display: "flex", gap: 14, marginTop: 16 }}>
                  <Pill tone="m" big testId="pick-m" onClick={() => { setPhase({ round: 2, sub: "drag", ci }); setCoach({ text: "Locked in. Drag, and watch everything answer.", tone: "info" }); }}>
                    {M_GLYPH} the tilt handle
                  </Pill>
                  <Pill tone="b" big testId="pick-b" onClick={() => { setPhase({ round: 2, sub: "drag", ci }); setCoach({ text: "Locked in. Drag, and watch everything answer.", tone: "info" }); }}>
                    {B_GLYPH} the start handle
                  </Pill>
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The line itself will answer.</div>
              </Card>
            )}

            {/* R2 live representations + lock-when-met */}
            {scene === "lab" && phase.round === 2 && phase.sub === "drag" && (
              <>
                {liveTable(line)}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14, minHeight: 56 }}>
                  {liveVerdict?.pass
                    ? <Pill tone="good" big testId="lock" onClick={lockChallenge}>That is it. Lock it in ✓</Pill>
                    : <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkFaint }}>drag until the line does the job, then lock it</div>}
                </div>
                {/* challenge progress */}
                <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                  {challenges.map((c, i) => {
                    const state = i < ci ? "done" : i === ci ? "now" : "todo";
                    const CHIP_WORD: Record<string, string> = { steeper: "Steeper", shift: "Slide", falling: "Falling", flat: "Flat" };
                    return (
                      <div key={c.id} style={{
                        padding: "5px 12px", borderRadius: 999, fontSize: 12.5, fontWeight: 800,
                        background: state === "done" ? PL.goodSoft : state === "now" ? PL.lineSoft : "#fff",
                        color: state === "done" ? PL.good : state === "now" ? PL.line : PL.inkFaint,
                        border: `1.5px solid ${state === "done" ? PL.good : state === "now" ? PL.line : PL.cardEdge}`,
                      }}>{state === "done" ? "✓ " : ""}{i + 1} · {CHIP_WORD[c.id]}</div>
                    );
                  })}
                </div>
              </>
            )}

            {/* build scene: live representations + target readout + send */}
            {scene === "build" && (
              <>
                {liveTable(line)}
                {target && (
                  <div data-testid="target-readout" style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                    <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: line.m === target.m ? PL.goodSoft : "#fff", color: line.m === target.m ? PL.good : PL.inkSoft, border: `1.5px solid ${line.m === target.m ? PL.good : PL.cardEdge}` }}>
                      rate ${target.m} each month {line.m === target.m ? "✓" : `(now ${line.m})`}
                    </div>
                    <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: line.b === target.b ? PL.goodSoft : "#fff", color: line.b === target.b ? PL.good : PL.inkSoft, border: `1.5px solid ${line.b === target.b ? PL.good : PL.cardEdge}` }}>
                      start ${target.b} {line.b === target.b ? "✓" : `(now ${line.b})`}
                    </div>
                  </div>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 16, minHeight: 56 }}>
                  {buildMatched && !won && <Pill tone="good" big testId="finish" onClick={solve}>Send it to Ria ✓</Pill>}
                  {won && <div style={{ fontSize: 17, fontWeight: 900, color: PL.good }}>Sent ✓</div>}
                  {!buildMatched && <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkFaint }}>{equationOf(line)}</div>}
                </div>
              </>
            )}

            {/* R3 · the matcher grid */}
            {scene === "lab" && phase.round === 3 && phase.sub === "match" && cards && matcher && (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                  <div style={{
                    flex: 1, background: PL.panel, border: `2px solid ${PL.line}`, borderRadius: 14,
                    padding: "9px 14px", fontSize: 15, fontWeight: 800, color: PL.ink,
                  }}>
                    <span style={{ color: PL.line, fontSize: 12, fontWeight: 900, marginRight: 8 }}>THE STORY</span>
                    {matcher.story}
                  </div>
                  <Pill tone="line" testId="match-check" onClick={checkMatch}>Check the set ✓</Pill>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  {cards.map((cand, i) => {
                    const chosen = sel.includes(i);
                    const kWithin = cards.filter((c, k) => c.cat === cand.cat && k <= i).length - 1;
                    return (
                      <button key={i} type="button" data-testid={`mcard-${i}`} data-cat={cand.cat} data-k={kWithin}
                        onClick={() => {
                          sSelect();
                          setSel((sl) => sl.includes(i) ? sl.filter((x) => x !== i) : sl.length >= 3 ? sl : [...sl, i]);
                        }}
                        style={{
                          minHeight: 118, borderRadius: 14, cursor: "pointer",
                          background: chosen ? PL.lineSoft : PL.panel,
                          border: `2.5px solid ${chosen ? PL.line : PL.cardEdge}`,
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 8,
                        }}>
                        <span style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.5, color: chosen ? PL.line : PL.inkFaint }}>{cand.cat.toUpperCase()}</span>
                        {cand.cat === "equation" && (
                          <span style={{ fontSize: 19, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>{String(cand.v)}</span>
                        )}
                        {cand.cat === "table" && (
                          <table style={{ borderCollapse: "collapse", fontSize: 13, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
                            <tbody>
                              <tr>
                                <td style={{ padding: "1px 7px", color: PL.inkSoft, fontSize: 11 }}>{matcher.unit}s</td>
                                {(cand.v as string[][]).map((r) => <td key={r[0]} style={{ padding: "1px 8px", borderLeft: `1px solid ${PL.cardEdge}` }}>{r[0]}</td>)}
                              </tr>
                              <tr>
                                <td style={{ padding: "1px 7px", color: PL.inkSoft, fontSize: 11 }}>saved</td>
                                {(cand.v as string[][]).map((r) => <td key={r[0]} style={{ padding: "1px 8px", borderLeft: `1px solid ${PL.cardEdge}`, borderTop: `1px solid ${PL.cardEdge}` }}>{r[1]}</td>)}
                              </tr>
                            </tbody>
                          </table>
                        )}
                        {cand.cat === "graph" && (() => {
                          const g = cand.v as { m: number; b: number };
                          const gw = 132, gh = 64, pad = 9;
                          const yMax = matcher.b + matcher.m * 3 + 2;
                          const gpy = (y: number) => gh - pad - (y / yMax) * (gh - 2 * pad);
                          const gpx = (x: number) => pad + (x / 3) * (gw - 2 * pad);
                          const y0 = Math.max(0, Math.min(yMax, g.b)), y3 = Math.max(0, Math.min(yMax, g.m * 3 + g.b));
                          return (
                            <svg viewBox={`0 0 ${gw} ${gh}`} width={gw} height={gh} role="img" aria-label={`candidate graph ${kWithin + 1}`}>
                              <line x1={pad} y1={gh - pad} x2={gw - pad} y2={gh - pad} stroke={PL.axis} strokeWidth={1.2} />
                              <line x1={pad} y1={pad} x2={pad} y2={gh - pad} stroke={PL.axis} strokeWidth={1.2} />
                              <line x1={gpx(0)} y1={gpy(y0)} x2={gpx(3)} y2={gpy(y3)} stroke={PL.line} strokeWidth={2.6} strokeLinecap="round" />
                              <circle cx={gpx(0)} cy={gpy(y0)} r={3.5} fill="#fff" stroke={PL.ink} strokeWidth={1.8} />
                            </svg>
                          );
                        })()}
                      </button>
                    );
                  })}
                </div>
                <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: PL.inkFaint }}>
                  Pick three cards: one of each kind. Tap a card again to put it back. ({sel.length}/3)
                </div>
              </>
            )}

            {/* R3 · the proving clue */}
            {scene === "lab" && phase.round === 3 && (phase.sub === "clue" || phase.sub === "done") && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink }}>Your four cards match. What PROVES it?</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                  {[
                    { t: "They use the same two numbers", note: "The swapped equation uses the same two numbers and is wrong. Numbers alone prove nothing." },
                    { t: "The rate matches AND the start matches", note: "" },
                    { t: "The four cards look alike", note: "Looks are not a clue. Name the numbers that agree." },
                  ].map((o, i) => (
                    <Pill key={i} testId={`clue-${i}`} disabled={phase.sub === "done"}
                      tone={phase.sub === "done" && i === 1 ? "good" : "plain"}
                      onClick={() => {
                        setCluePick(i);
                        if (i === 1) {
                          playDing();
                          setPhase({ round: 3, sub: "done" });
                          setCoach({ text: `Rate $${matcher?.m} each ${matcher?.unit} and start $${matcher?.b}: both match on all four cards. That is the proof.`, tone: "good" });
                        } else {
                          sNope();
                          setCoach({ text: o.note, tone: "nudge" });
                        }
                      }}>{o.t}</Pill>
                  ))}
                </div>
                {phase.sub === "done" && (
                  <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 14 }}>
                    {!won && <Pill tone="good" big testId="finish" onClick={solve}>Finish the Lab ✓</Pill>}
                    {won && <div style={{ fontSize: 17, fontWeight: 900, color: PL.good }}>Lab complete ✓</div>}
                  </div>
                )}
              </Card>
            )}
            {void cluePick}
          </div>

          {/* Ria speaks every coach line */}
          <div style={{ position: "absolute", left: 470, bottom: 26, right: 24, display: "flex", alignItems: "flex-end", gap: 4 }}>
            <div style={{ flex: "0 0 auto" }}>
              <Ria pose={won ? "happy" : coach.tone === "good" ? "happy" : coach.tone === "nudge" ? "think" : "idle"} />
            </div>
            <div data-testid="coach" key={coach.text.slice(0, 32)} style={{
              flex: 1, minHeight: 78, marginBottom: 10, position: "relative",
              background: coach.tone === "good" ? PL.goodSoft : coach.tone === "nudge" ? "#fef9c3" : "#fff",
              border: `1.5px solid ${coach.tone === "good" ? PL.good : coach.tone === "nudge" ? "#eab308" : PL.cardEdge}`,
              borderRadius: 16, padding: "13px 18px", boxSizing: "border-box",
              fontSize: 15.5, fontWeight: 700, color: PL.ink, lineHeight: 1.45,
              display: "flex", alignItems: "center",
              animation: coach.tone === "nudge" ? "lab-shake 0.45s ease" : undefined,
            }}>
              <div style={{
                position: "absolute", left: -9, bottom: 22, width: 16, height: 16, transform: "rotate(45deg)",
                background: "inherit", borderLeft: "1.5px solid", borderBottom: "1.5px solid",
                borderColor: coach.tone === "good" ? PL.good : coach.tone === "nudge" ? "#eab308" : PL.cardEdge,
              }} />
              {coach.text}
            </div>
          </div>
        </div>
      </div>
    );
  },
);
