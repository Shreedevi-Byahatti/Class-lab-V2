/**
 * LinearStage — the G8 "Two Plans, One Choice" Lab board.
 *
 * One desk, one persistent line, four rounds:
 *   1 · pick two points on Plan A, predict the rise, read the triangle
 *   2 · predict, pick a DIFFERENT pair, watch both ratios agree (8.EE.B.6)
 *   3 · take the ▲m / ●b controls, four challenges graded by what the line
 *       actually did — a failed check names the parameter and its effect,
 *       never "wrong", with the before-line kept as a ghost
 *   4 · the representation matcher: one story, four faces
 *
 * THE WORLD: a teenager's study desk at dusk. Ria — the cousin whose phone
 * plan the whole lesson is about — stands at the coach strip and speaks every
 * coach line. The string of fairy lights along the top is DATA-BOUND: one
 * segment lights per finished round, and the whole string glows at the win
 * (the candy-balloons unlock pattern). The desk lamp breathes, the plant
 * sways: the board is never dead when nobody is touching it.
 *
 * THE WIN IS HELD, not ambushed: solve() celebrates in place (confetti, the
 * lights, Ria's line naming the maths) and releases onWin ~2s later, with a
 * pending-flush on unmount so completion is never lost (the Tower pattern).
 *
 * Scenes: "lab" (the four rounds) · "build" (turn the line into a target —
 * the final-challenge board visit) · "ambient" (the calm desk for teach
 * steps' empty rail, runtime-only, never authored in JSON).
 *
 * Design rules carried from the source docs and the G7 build:
 *   - every prediction gate lives INSIDE the board, before its reveal
 *   - every window is EQUAL-AXIS (round 3 zooms out; angles never change)
 *   - nothing resets between rounds; the win is claimed by the child's own
 *     Finish press
 *   - fixed 1200x720 design space scaled uniformly (the ClassLab pattern)
 *
 * Pure geometry/grading lives in linearEngine.ts so a headless check can call
 * every rule without mounting React.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playDing, playOrderComplete, preloadPuzzleSfx } from "@/lib/sfx";
import {
  PL, M_GLYPH, B_GLYPH, type Line, type ChallengeId, yAt, toPx, visibleSegment,
  TRIANGLE_WINDOW, CONTROL_WINDOW, type Window, risePredictOptions, gradeChallenge,
  M_RANGE, B_RANGE, clamp, equationOf,
} from "./linearEngine";

export type LinearConfig = {
  scene: "lab" | "build" | "ambient";
  orderText?: string;
  /** The line the child starts from — Plan A, y = mx + b. */
  plan: { m: number; b: number; label: string };
  /** Display window: x runs 0..xMax months. */
  xMax: number;
  /** Round 3's m/b challenges (scene "lab"), graded by what the line did. */
  challenges?: { id: ChallengeId; text: string }[];
  /** Round 4, the representation matcher (storyboard S15). The story is the
   *  anchor; the board derives all candidate cards from these numbers. */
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

/* ── tiny WebAudio voices (the Bridge pattern: no assets, five sounds) ──── */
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
  | { round: 1; sub: "pick" | "predict" | "reveal" }
  | { round: 2; sub: "predict" | "pick" | "reveal" }
  | { round: 3; sub: "predict" | "play" | "done"; ci: number }
  | { round: 4; sub: "match" | "clue" | "done" }
  | { round: 0; sub: "build" | "done" }; // scene "build" runs as its own mini-phase

type Pair = [number, number]; // months, ascending

const sameSet = (a: Pair, b: Pair) => a[0] === b[0] && a[1] === b[1];

/* ── the world (always-on ambience + data-bound lights) ─────────────────── */

const KEYFRAMES = `
@keyframes lab-twinkle { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
@keyframes lab-glow { 0%,100% { opacity: .55 } 50% { opacity: .85 } }
@keyframes lab-sway { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3.5deg) } }
@keyframes lab-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
@keyframes lab-shake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-6px) } 40% { transform: translateX(5px) } 60% { transform: translateX(-4px) } 80% { transform: translateX(3px) } }
@keyframes lab-confetti { 0% { transform: translateY(-20px) rotate(0deg); opacity: 1 } 100% { transform: translateY(560px) rotate(560deg); opacity: 0 } }
@keyframes lab-drift { 0%,100% { transform: translateX(0) } 50% { transform: translateX(34px) } }
`;

/** The study-desk world: wall, desk, lamp, plant, and the fairy-light string
 *  whose segments light up one per finished round (litRounds 0..4; -1 = all,
 *  the win). Pure decoration EXCEPT the lights, which are the child's progress. */
function DeskWorld({ litRounds, celebrate, full }: { litRounds: number; celebrate: boolean; full?: boolean }) {
  const BULBS = 16;
  const perSeg = BULBS / 4;
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* wall + dusk gradient */}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #e8e4f4 0%, #eef2f9 42%, #f2ede2 100%)" }} />
      {/* warm evening light drifting across the wall */}
      <div style={{ position: "absolute", left: "30%", top: -60, width: 380, height: 280, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,110,0.20), transparent 70%)", animation: "lab-drift 26s ease-in-out infinite" }} />
      <div style={{ position: "absolute", right: "6%", top: 40, width: 300, height: 240, borderRadius: "50%", background: "radial-gradient(circle, rgba(168,140,255,0.12), transparent 70%)", animation: "lab-drift 34s ease-in-out infinite reverse" }} />
      {/* desk surface along the bottom */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 44, background: "linear-gradient(180deg, #c89b66 0%, #b07f4c 100%)", borderTop: "3px solid #a97847" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, height: 5, background: "rgba(58,35,18,0.12)" }} />
      {/* the fairy-light string: one segment per finished round */}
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
      {/* desk lamp, top-left, breathing */}
      <svg width={150} height={120} viewBox="0 0 150 120" style={{ position: "absolute", left: 2, top: 40 }}>
        <line x1={118} y1={14} x2={60} y2={64} stroke="#8a6a3f" strokeWidth={6} strokeLinecap="round" />
        <path d="M 106 2 L 140 26 L 118 44 Z" fill="#b07f4c" stroke="#8a6a3f" strokeWidth={2} />
        <ellipse cx={104} cy={46} rx={40} ry={22} fill="#ffd66e" opacity={0.5} style={{ animation: "lab-glow 4s ease-in-out infinite" }} />
      </svg>
      {/* plant, bottom-left, swaying */}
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

/** 18-piece one-shot confetti (the Bridge/Candy celebration pattern). */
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
      {/* hoodie body + hood */}
      <path d="M 16 112 C 14 78 22 62 43 62 C 64 62 72 78 70 112 Z" fill={HOODIE} />
      <path d="M 26 70 C 30 62 56 62 60 70 C 56 76 30 76 26 70 Z" fill={HOODIE_DARK} />
      {/* drawstrings */}
      <line x1={38} y1={72} x2={37} y2={86} stroke="#f4e6c8" strokeWidth={2} strokeLinecap="round" />
      <line x1={48} y1={72} x2={49} y2={86} stroke="#f4e6c8" strokeWidth={2} strokeLinecap="round" />
      {/* phone in hand */}
      <rect x={60} y={84} width={16} height={24} rx={3} fill="#1e293b" transform="rotate(8 68 96)" />
      <rect x={62.5} y={87} width={11} height={18} rx={1.5} fill="#f8fafc" transform="rotate(8 68 96)" />
      {/* head */}
      <circle cx={43} cy={40} r={20} fill={SKIN} />
      {/* hair + bun */}
      <path d="M 23 38 C 23 24 32 18 43 18 C 54 18 63 24 63 38 C 58 30 50 27 43 27 C 36 27 28 30 23 38 Z" fill={HAIR} />
      <circle cx={43} cy={15} r={8} fill={HAIR} />
      {/* face by pose */}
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

/* ── small HTML atoms (all inside the scaled design space) ───────────────── */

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
  // frame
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

function Triangle({ pair, plan, w, color, soft, dim }: { pair: Pair; plan: Line; w: Window; color: string; soft: string; dim?: boolean }) {
  const [x1, x2] = pair;
  const p1 = toPx(w, x1, yAt(plan, x1));
  const p2 = toPx(w, x2, yAt(plan, x2));
  const corner = toPx(w, x2, yAt(plan, x1));
  const run = x2 - x1, rise = yAt(plan, x2) - yAt(plan, x1);
  const op = dim ? 0.45 : 1;
  return (
    <g opacity={op}>
      <path d={`M ${p1.x} ${p1.y} L ${corner.x} ${corner.y} L ${p2.x} ${p2.y} Z`} fill={soft} fillOpacity={0.55} stroke="none" />
      <line x1={p1.x} y1={p1.y} x2={corner.x} y2={corner.y} stroke={color} strokeWidth={3} />
      <line x1={corner.x} y1={corner.y} x2={p2.x} y2={p2.y} stroke={color} strokeWidth={3} />
      {/* a dimmed triangle keeps its shape but drops its labels: the ratio
          chips carry the numbers, and a label under a fresh triangle's leg
          reads as a strikethrough (found by the round-2 screenshot) */}
      {!dim && <text x={(p1.x + corner.x) / 2} y={corner.y + 18} textAnchor="middle" fontSize={13} fontWeight={800} fill={color}>run {run}</text>}
      {!dim && <text x={corner.x + 8} y={(corner.y + p2.y) / 2 + 4} textAnchor="start" fontSize={13} fontWeight={800} fill={color}>rise ${rise}</text>}
    </g>
  );
}

/* ── the stage ──────────────────────────────────────────────────────────── */

export const LinearStage = forwardRef<MazeStageRef, { config: LinearConfig; onWin?: () => void }>(
  function LinearStage({ config, onWin }, ref) {
    const plan: Line = useMemo(() => ({ m: config.plan.m, b: config.plan.b }), [config.plan.m, config.plan.b]);
    const challenges = useMemo(() => config.challenges ?? [], [config.challenges]);
    const scene = config.scene;

    const [phase, setPhase] = useState<Phase>(scene === "build" ? { round: 0, sub: "build" } : { round: 1, sub: "pick" });
    const [picks, setPicks] = useState<number[]>([]);
    const [pair1, setPair1] = useState<Pair | null>(null);
    const [pair2, setPair2] = useState<Pair | null>(null);
    const [predict1, setPredict1] = useState<string | null>(null);
    const [predict2, setPredict2] = useState<string | null>(null);
    const [line, setLine] = useState<Line>(plan);
    const [challengeStart, setChallengeStart] = useState<Line>(plan);
    const [coach, setCoach] = useState<{ text: string; tone: "info" | "good" | "nudge" }>({
      text: config.orderText ?? "Pick two points on Plan A.", tone: "info",
    });
    const [won, setWon] = useState(false);
    const [celebrating, setCelebrating] = useState(false);
    const [shake, setShake] = useState<{ key: "m" | "b" | "both" | null; n: number }>({ key: null, n: 0 });
    const wonRef = useRef(false);

    /* round 4: the story anchors; SIX shuffled cards (3 right + 3 distractors),
       the child picks the three that tell the story */
    const [sel, setSel] = useState<number[]>([]);
    const [cluePick, setCluePick] = useState<number | null>(null);
    const matcher = config.matcher;
    type MCard = { cat: "table" | "graph" | "equation"; v: unknown; correct: boolean; mismatch: string };
    const cards = useMemo<MCard[] | null>(() => {
      if (!matcher) return null;
      const { m, b, unit } = matcher;
      const rows = (rate: number, start: number) => [0, 1, 2].map((x) => [String(x), `$${start + rate * x}`]);
      /* one distractor per storyboarded misconception, ALL of them rising so
         nothing is eliminable at a glance: D2 wrong RATE (table), D1 wrong
         START (graph, through the origin), and the m/b swap (equation) — so
         both proving clues, rate AND start, are genuinely tested */
      const pool: MCard[] = [
        { cat: "table", v: rows(m, b), correct: true, mismatch: "" },
        { cat: "table", v: rows(m - 1, b), correct: false, mismatch: `Check the jumps in that table: it grows $${m - 1} each ${unit}. The story grows $${m}.` },
        { cat: "graph", v: { m, b }, correct: true, mismatch: "" },
        { cat: "graph", v: { m, b: 0 }, correct: false, mismatch: `That line starts at $0. The story starts with $${b} already saved.` },
        { cat: "equation", v: `y = ${m}x + ${b}`, correct: true, mismatch: "" },
        { cat: "equation", v: `y = ${b}x + ${m}`, correct: false, mismatch: `y = ${b}x + ${m} starts at $${m} and grows $${b} each ${unit}. The numbers are swapped.` },
      ];
      /* deterministic shuffle (a teacher replaying the board sees the same
         board; no Math.random on a graded surface) */
      const seed = m * 7 + b * 3;
      for (let i = pool.length - 1; i > 0; i--) {
        const j = (seed * (i + 3) + i * 5) % (i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool;
    }, [matcher]);

    // fit the fixed design space into the slot (CoordGame pattern)
    const outerRef = useRef<HTMLDivElement | null>(null);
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

    /* THE WIN, HELD: celebrate in place, release onWin ~2s later, and flush
     * the pending completion on unmount so it is never lost (Tower pattern). */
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

    const winLine = scene === "build" && config.target
      ? `That is ${config.target.label} exactly: $${config.target.m} each month from $${config.target.b}. Now I have both models. Thank you!`
      : `Four rounds, one idea: ${M_GLYPH} m tilts, ${B_GLYPH} b slides, and the story, table, graph and equation all say the same thing.`;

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
      setPhase(scene === "build" ? { round: 0, sub: "build" } : { round: 1, sub: "pick" });
      setPicks([]); setPair1(null); setPair2(null);
      setPredict1(null); setPredict2(null);
      setLine(plan); setChallengeStart(plan);
      setSel([]); setCluePick(null); setShake({ key: null, n: 0 });
      setCoach({ text: config.orderText ?? "Pick two points on Plan A.", tone: "info" });
    }, [plan, config.orderText, scene]);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    const window_: Window = phase.round >= 3 || phase.round === 0 ? CONTROL_WINDOW : TRIANGLE_WINDOW;
    const picking = (phase.round === 1 && phase.sub === "pick") || (phase.round === 2 && phase.sub === "pick");
    const litRounds = phase.round === 0 ? (won ? 4 : 0) : Math.min(phase.round - 1 + (phase.round === 4 && phase.sub === "done" ? 1 : 0), 4);

    /* point picking (months 0..11 stay inside the equal-axis window) */
    const onDot = (m: number) => {
      if (!picking) return;
      if (picks.includes(m)) return;
      sSelect();
      const next = [...picks, m].slice(0, 2);
      setPicks(next);
      if (next.length < 2) { setCoach({ text: "One more point.", tone: "info" }); return; }
      const pr: Pair = [Math.min(next[0], next[1]), Math.max(next[0], next[1])];
      if (phase.round === 1) {
        setPair1(pr);
        setPhase({ round: 1, sub: "predict" });
        setCoach({ text: "Before the triangle draws, make your prediction on the right.", tone: "info" });
      } else {
        if (pair1 && sameSet(pr, pair1)) {
          setPicks([]);
          sNope();
          setCoach({ text: "That is the same pair as round 1. Pick a pair you have not tried.", tone: "nudge" });
          return;
        }
        setPair2(pr);
        playDing();
        setPhase({ round: 2, sub: "reveal" });
        setCoach({ text: "Two different triangles. Compare the two ratios on the right.", tone: "good" });
      }
    };

    const riseOpts = useMemo(
      () => (pair1 ? risePredictOptions(pair1[1] - pair1[0], plan.m) : []),
      [pair1, plan.m],
    );

    /* round 3 + build helpers */
    const ci = phase.round === 3 ? phase.ci : 0;
    const challenge = challenges[Math.min(ci, Math.max(challenges.length - 1, 0))];
    const bump = (which: "m" | "b", dir: 1 | -1) => {
      sTick();
      setLine((l) => which === "m"
        ? { ...l, m: clamp(l.m + dir * M_RANGE.step, M_RANGE.min, M_RANGE.max) }
        : { ...l, b: clamp(l.b + dir * B_RANGE.step, B_RANGE.min, B_RANGE.max) });
    };
    const failFx = (v: { note: string }) => {
      sNope();
      const dm = line.m !== challengeStart.m, db = line.b !== challengeStart.b;
      setShake((s) => ({ key: dm && db ? "both" : db ? "b" : "m", n: s.n + 1 }));
      setCoach({ text: v.note, tone: "nudge" });
    };
    const check = () => {
      if (!challenge) return;
      const v = gradeChallenge(challenge.id, challengeStart, line);
      if (!v.pass) { failFx(v); return; }
      playDing();
      setCoach({ text: v.note, tone: "good" });
      const nextCi = ci + 1;
      setChallengeStart(line);
      if (nextCi >= challenges.length) {
        if (matcher) {
          setPhase({ round: 4, sub: "match" });
          setCoach({ text: `Round 4. A new story, new units: ${matcher.unit}s and dollars saved. Build its matching set.`, tone: "info" });
        } else setPhase({ round: 3, sub: "done", ci });
      } else setPhase({ round: 3, sub: "predict", ci: nextCi });
    };

    /* scene "build": turn the line into the target */
    const target = config.target;
    const checkBuild = () => {
      if (!target) return;
      if (line.m === target.m && line.b === target.b) {
        setPhase({ round: 0, sub: "done" });
        playDing();
        setCoach({ text: `y = ${target.m}x + ${target.b}. ${target.label}, built by hand.`, tone: "good" });
        return;
      }
      const wrongM = line.m !== target.m, wrongB = line.b !== target.b;
      failFx({
        note: wrongM && wrongB
          ? `Not yet. ${target.label} charges $${target.m} each month and starts at $${target.b}. Check both controls.`
          : wrongM
            ? `The start is right. ${target.label} charges $${target.m} each month; ${M_GLYPH} m is at ${line.m}.`
            : `The rate is right. ${target.label} starts at $${target.b}; ${B_GLYPH} b is at ${line.b}.`,
      });
    };

    /* round 4 grading: name the FIRST specific mismatch, never "wrong" */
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
      setPhase({ round: 4, sub: "clue" });
      setCoach({ text: "The set of four holds. One question left: what PROVES it?", tone: "good" });
    };

    /* ── render ── */
    const roundChip = (n: 1 | 2 | 3 | 4, label: string) => {
      const active = phase.round === n;
      const past = phase.round > n || (won && phase.round === n);
      return (
        <div key={n} style={{
          padding: "6px 16px", borderRadius: 999, fontSize: 14, fontWeight: 800,
          background: active && !past ? PL.line : past ? PL.goodSoft : "#fff",
          color: active && !past ? "#fff" : past ? PL.good : PL.inkSoft,
          border: `1.5px solid ${active && !past ? PL.line : past ? PL.good : PL.cardEdge}`,
        }}>{past ? "✓ " : ""}{n} · {label}</div>
      );
    };

    const ratioChip = (pair: Pair, color: string, soft: string, name: string) => {
      const run = pair[1] - pair[0], rise = plan.m * run;
      return (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 10, background: soft,
          border: `2px solid ${color}`, borderRadius: 14, padding: "9px 16px", fontSize: 16, fontWeight: 800, color: PL.ink,
        }}>
          <span style={{ color, fontSize: 13, fontWeight: 900 }}>{name}</span>
          rise ${rise} ÷ run {run} = <span style={{ color }}>${rise / run} per month</span>
        </div>
      );
    };

    const dots = window_ === TRIANGLE_WINDOW ? Array.from({ length: 12 }, (_, m) => m) : [];

    const controlCards = (disabled: boolean) => (
      <div style={{ display: "flex", gap: 16 }}>
        {([
          { key: "m" as const, glyph: M_GLYPH, color: PL.m, value: line.m, sub: "dollars per month", lo: M_RANGE.min, hi: M_RANGE.max },
          { key: "b" as const, glyph: B_GLYPH, color: PL.b, value: line.b, sub: "dollars at the start", lo: B_RANGE.min, hi: B_RANGE.max },
        ]).map((c) => (
          <div key={`${c.key}-${shake.n}`} style={{
            flex: 1, background: PL.panel, border: `2px solid ${c.color}`, borderRadius: 16,
            padding: "12px 16px", boxShadow: "0 3px 14px rgba(30,41,59,0.06)",
            animation: shake.key && (shake.key === c.key || shake.key === "both") ? "lab-shake 0.45s ease" : undefined,
          }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: c.color }}>{c.glyph} {c.key}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 6 }}>
              <Pill testId={`${c.key}-minus`} disabled={disabled || c.value <= c.lo} onClick={() => bump(c.key, -1)}>−</Pill>
              <div data-testid={`${c.key}-value`} style={{ fontSize: 32, fontWeight: 900, color: PL.ink, minWidth: 64, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{c.value}</div>
              <Pill testId={`${c.key}-plus`} disabled={disabled || c.value >= c.hi} onClick={() => bump(c.key, 1)}>+</Pill>
            </div>
            <div style={{ fontSize: 13, color: PL.inkSoft, marginTop: 4 }}>{c.sub}</div>
          </div>
        ))}
      </div>
    );

    const liveTable = (
      <div data-testid="live-table" style={{ marginTop: 14, background: PL.panel, border: `1.5px solid ${PL.cardEdge}`, borderRadius: 14, padding: "10px 14px", display: "flex", alignItems: "center", gap: 18 }}>
        <table style={{ borderCollapse: "collapse", fontSize: 14.5, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
          <tbody>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>months</td>
              {[0, 1, 2, 3, 4].map((x) => <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, textAlign: "right" }}>{x}</td>)}
            </tr>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>y ($)</td>
              {[0, 1, 2, 3, 4].map((x) => <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, borderTop: `1px solid ${PL.cardEdge}`, textAlign: "right" }}>{yAt(line, x)}</td>)}
            </tr>
          </tbody>
        </table>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: PL.m }}>step: {line.m >= 0 ? "+" : ""}{line.m} each month</div>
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
                Read the panel on the left. The Lab opens when there is a line to change.
              </div>
            </div>
          </div>
        </div>
      );
    }

    const taskText =
      scene === "build" ? (config.orderText ?? `Turn this line into ${target?.label ?? "the target"}.`)
      : phase.round === 1 ? "Pick two points on Plan A's line."
      : phase.round === 2 ? "A different pair, same line."
      : phase.round === 3 ? (challenge?.text ?? "")
      : phase.sub === "clue" || phase.sub === "done" ? "Which clue PROVES your match?"
      : "One story, four faces. Build the matching set.";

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
              {roundChip(2, "Same slope")}
              {roundChip(3, "Controls")}
              {matcher && roundChip(4, "Matcher")}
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
              {phase.round === 4
                ? <>Round 4 · {matcher?.unit}s and dollars</>
                : <>{(phase.round === 3 || phase.round === 0) && (line.m !== plan.m || line.b !== plan.b) ? "Your line" : config.plan.label} · y = <span style={{ color: PL.m }}>{line.m}</span>x + <span style={{ color: PL.b }}>{line.b}</span></>}
            </div>
          </div>

          {/* graph panel (rounds 1-3 + build); round 4 swaps it for the story
              spotlight, so two relationships never share one screen */}
          <div style={{
            position: "absolute", left: 24, top: 64, width: 440, height: 644,
            background: PL.panel, border: `1.5px solid ${PL.panelEdge}`, borderRadius: 18,
            boxShadow: "0 3px 14px rgba(30,41,59,0.06)",
          }} />
          {phase.round === 4 && matcher && (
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
          <svg width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} role="img" aria-label={`Graph of ${config.plan.label}`}>
            <Grid w={window_} />
            <text x={130} y={92} fontSize={13} fontWeight={800} fill={PL.inkSoft}>Cost ($)</text>
            <text x={(130 + 382) / 2} y={700} textAnchor="middle" fontSize={13} fontWeight={800} fill={PL.inkSoft}>Months</text>

            {/* ghost (the challenge's start / Plan A in build) under the live line */}
            {(phase.round === 3 || phase.round === 0) && (line.m !== challengeStart.m || line.b !== challengeStart.b) && (
              <g>
                <LinePath l={challengeStart} w={window_} color={PL.ghost} width={3} dash="7 6" />
                <line x1={236} y1={88} x2={264} y2={88} stroke={PL.ghost} strokeWidth={3} strokeDasharray="7 6" />
                <text x={270} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>before</text>
                <line x1={330} y1={88} x2={358} y2={88} stroke={PL.line} strokeWidth={3.5} />
                <text x={364} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>now</text>
              </g>
            )}
            <LinePath l={phase.round >= 3 || phase.round === 0 ? line : plan} w={window_} color={PL.line} />

            {/* triangles persist through rounds 1-2 (equal axes only) */}
            {window_ === TRIANGLE_WINDOW && pair1 && (phase.round > 1 || phase.sub === "reveal") && (
              <Triangle pair={pair1} plan={plan} w={window_} color={PL.tri1} soft={PL.tri1Soft} dim={phase.round === 2 && !!pair2} />
            )}
            {window_ === TRIANGLE_WINDOW && pair2 && <Triangle pair={pair2} plan={plan} w={window_} color={PL.tri2} soft={PL.tri2Soft} />}

            {/* pickable month dots */}
            {dots.map((m) => {
              const p = toPx(window_, m, yAt(plan, m));
              const chosen = picks.includes(m) || (pair1 && (pair1[0] === m || pair1[1] === m) && phase.round === 1)
                || (pair2 && (pair2[0] === m || pair2[1] === m));
              return (
                <g key={m} style={{ pointerEvents: picking ? "auto" : "none", cursor: picking ? "pointer" : "default" }}
                   onClick={() => onDot(m)} data-testid={`dot-${m}`} role={picking ? "button" : undefined}
                   aria-label={picking ? `month ${m}, cost $${yAt(plan, m)}` : undefined}>
                  <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={chosen ? 8 : 5.5} fill={chosen ? PL.line : "#fff"} stroke={PL.line} strokeWidth={2.5} />
                </g>
              );
            })}
          </svg>

          {/* right column */}
          <Card x={488} y={64} w={688} h={112}>
            <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.6, color: PL.inkFaint, textTransform: "uppercase" }}>
              {scene === "build" ? "The last build"
                : phase.round === 3 ? `Round 3 · Challenge ${Math.min(ci + 1, challenges.length)} of ${challenges.length}`
                : `Round ${phase.round} of ${matcher ? 4 : 3}`}
            </div>
            <div data-testid="task-text" style={{ fontSize: 20, fontWeight: 800, color: PL.ink, marginTop: 6, lineHeight: 1.3 }}>
              {taskText}
            </div>
          </Card>

          {/* interaction zone */}
          <div style={{ position: "absolute", left: 488, top: 192, width: 688, height: 384 }}>

            {/* scene build: the controls, the live table, the target check */}
            {scene === "build" && (
              <>
                {controlCards(phase.sub === "done")}
                {liveTable}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
                  {phase.sub === "build" && <Pill tone="line" big testId="check" onClick={checkBuild}>Check the line ✓</Pill>}
                  {phase.sub === "done" && !won && <Pill tone="good" big testId="finish" onClick={solve}>Send it to Ria ✓</Pill>}
                  {won && <div style={{ fontSize: 17, fontWeight: 900, color: PL.good }}>Sent ✓</div>}
                  <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkSoft, fontVariantNumeric: "tabular-nums" }}>{equationOf(line)}</div>
                </div>
              </>
            )}

            {/* R1 predict */}
            {scene === "lab" && phase.round === 1 && phase.sub === "predict" && pair1 && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink, lineHeight: 1.4 }}>
                  Months {pair1[0]} and {pair1[1]} are <b>{pair1[1] - pair1[0]} apart</b>.<br />
                  How much MORE does Plan A cost at month {pair1[1]} than at month {pair1[0]}?
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {riseOpts.map((o) => (
                    <Pill key={o.label} testId={`predict-${o.label.replace("$", "")}`} onClick={() => {
                      setPredict1(o.label);
                      playDing();
                      setPhase({ round: 1, sub: "reveal" });
                      setCoach({ text: "Locked in. Read the triangle.", tone: "info" });
                    }}>{o.label}</Pill>
                  ))}
                </div>
              </Card>
            )}

            {/* R1 reveal */}
            {scene === "lab" && phase.round === 1 && phase.sub === "reveal" && pair1 && (
              <Card x={0} y={0} w={688}>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{ratioChip(pair1, PL.tri1, PL.tri1Soft, "TRIANGLE 1")}</div>
                <div style={{ fontSize: 16, color: PL.ink, marginTop: 14, lineHeight: 1.5 }}>
                  {predict1 && (
                    <span>You said <b>{predict1}</b>. The triangle shows <b>${plan.m * (pair1[1] - pair1[0])}</b>.{" "}</span>
                  )}
                  Rise ÷ run = <b>${plan.m} per month</b>, the same rate the table showed.
                </div>
                <div style={{ marginTop: 18 }}>
                  <Pill tone="line" big testId="to-round-2" onClick={() => {
                    setPicks([]);
                    setPhase({ round: 2, sub: "predict" });
                    setCoach({ text: "Round 2. Predict first, then pick.", tone: "info" });
                  }}>Round 2 →</Pill>
                </div>
              </Card>
            )}

            {/* R2 predict gate (before picking unlocks) */}
            {scene === "lab" && phase.round === 2 && phase.sub === "predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink, lineHeight: 1.4 }}>
                  You will pick a DIFFERENT pair of points on the same line.<br />
                  Will rise ÷ run give the same number?
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {["The same number", "A different number", "Depends how far apart"].map((t) => (
                    <Pill key={t} testId={`r2-${t.split(" ")[1]}`} onClick={() => {
                      setPredict2(t);
                      setPhase({ round: 2, sub: "pick" });
                      setCoach({ text: "Locked in. Pick two new points on the line.", tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Your prediction is never marked. The triangles answer it.</div>
              </Card>
            )}

            {/* R2 reveal */}
            {scene === "lab" && phase.round === 2 && phase.sub === "reveal" && pair1 && pair2 && (
              <Card x={0} y={0} w={688}>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {ratioChip(pair1, PL.tri1, PL.tri1Soft, "TRIANGLE 1")}
                  {ratioChip(pair2, PL.tri2, PL.tri2Soft, "TRIANGLE 2")}
                </div>
                <div style={{ fontSize: 16, color: PL.ink, marginTop: 14, lineHeight: 1.5 }}>
                  {predict2 && <span>You predicted: <b>{predict2.toLowerCase()}</b>.{" "}</span>}
                  Different triangles, same ratio: <b>${plan.m} per month</b> from ANY pair. Slope belongs to the line, not to the points.
                </div>
                <div style={{ marginTop: 18 }}>
                  <Pill tone="line" big testId="to-round-3" onClick={() => {
                    setPhase({ round: 3, sub: "predict", ci: 0 });
                    setChallengeStart(line);
                    setCoach({ text: "The graph zooms out so falling lines fit. Same squares, smaller: no angle changes.", tone: "info" });
                  }}>Round 3: take the controls →</Pill>
                </div>
              </Card>
            )}

            {/* R3 predict gate (per challenge, before controls unlock) */}
            {scene === "lab" && phase.round === 3 && phase.sub === "predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink }}>Which control will do it?</div>
                <div style={{ display: "flex", gap: 14, marginTop: 16 }}>
                  <Pill tone="m" big testId="pick-m" onClick={() => { setPhase({ round: 3, sub: "play", ci }); setCoach({ text: "Locked in. Take the controls, then check the line.", tone: "info" }); }}>
                    {M_GLYPH} m, the rate
                  </Pill>
                  <Pill tone="b" big testId="pick-b" onClick={() => { setPhase({ round: 3, sub: "play", ci }); setCoach({ text: "Locked in. Take the controls, then check the line.", tone: "info" }); }}>
                    {B_GLYPH} b, the start
                  </Pill>
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The line itself will answer.</div>
              </Card>
            )}

            {/* R3 controls */}
            {scene === "lab" && phase.round === 3 && (phase.sub === "play" || phase.sub === "done") && (
              <>
                {controlCards(phase.sub === "done")}
                {liveTable}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
                  {phase.sub === "play" && <Pill tone="line" big testId="check" onClick={check}>Check the line ✓</Pill>}
                  {phase.sub === "done" && !won && <Pill tone="good" big testId="finish" onClick={solve}>Finish the Lab ✓</Pill>}
                  {won && <div style={{ fontSize: 17, fontWeight: 900, color: PL.good }}>Lab complete ✓</div>}
                  <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkSoft, fontVariantNumeric: "tabular-nums" }}>{equationOf(line)}</div>
                </div>

                {/* challenge progress */}
                <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                  {challenges.map((c, i) => {
                    const doneN = phase.sub === "done" ? challenges.length : ci;
                    const state = i < doneN ? "done" : i === ci && phase.sub !== "done" ? "now" : "todo";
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

            {/* R4 · the representation matcher */}
            {scene === "lab" && phase.round === 4 && phase.sub === "match" && cards && matcher && (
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
                        {cand.cat === "table" && matcher && (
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
                        {cand.cat === "graph" && matcher && (() => {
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

            {/* R4 · the proving clue */}
            {scene === "lab" && phase.round === 4 && (phase.sub === "clue" || phase.sub === "done") && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink }}>Your four cards match. What PROVES it?</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                  {[
                    { t: "They use the same two numbers", note: "The swapped equation uses the same two numbers and is wrong. Numbers alone prove nothing." },
                    { t: "The rate matches AND the start matches", note: "" },
                    { t: "The four cards look alike", note: "Looks are not a clue. Name the numbers that agree." },
                  ].map((o, i) => (
                    <Pill key={i} testId={`clue-${i}`} disabled={phase.sub === "done"}
                      tone={phase.sub === "done" && i === 1 ? "good" : cluePick === i && i !== 1 ? "plain" : "plain"}
                      onClick={() => {
                        setCluePick(i);
                        if (i === 1) {
                          playDing();
                          setPhase({ round: 4, sub: "done" });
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
          </div>

          {/* Ria speaks every coach line: one voice, evidence only */}
          <div style={{ position: "absolute", left: 470, bottom: 26, right: 24, display: "flex", alignItems: "flex-end", gap: 4 }}>
            <div style={{ flex: "0 0 auto" }}>
              <Ria pose={won ? "happy" : coach.tone === "good" ? "happy" : coach.tone === "nudge" ? "think" : "idle"} />
            </div>
            <div data-testid="coach" key={`${coach.text.slice(0, 24)}-${shake.n}`} style={{
              flex: 1, minHeight: 78, marginBottom: 10, position: "relative",
              background: coach.tone === "good" ? PL.goodSoft : coach.tone === "nudge" ? "#fef9c3" : "#fff",
              border: `1.5px solid ${coach.tone === "good" ? PL.good : coach.tone === "nudge" ? "#eab308" : PL.cardEdge}`,
              borderRadius: 16, padding: "13px 18px", boxSizing: "border-box",
              fontSize: 15.5, fontWeight: 700, color: PL.ink, lineHeight: 1.45,
              display: "flex", alignItems: "center",
              animation: coach.tone === "nudge" ? "lab-shake 0.45s ease" : undefined,
            }}>
              {/* bubble tail toward Ria */}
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
