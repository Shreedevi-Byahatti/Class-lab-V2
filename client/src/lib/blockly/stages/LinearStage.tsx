/**
 * LinearStage — the G8 "Two Plans, One Choice" boards.
 *
 * THE LADDER GRAMMAR: boards carry the learning, one scene per board step
 * (the way Bridge teaches fractions plank by plank). Five scenes:
 *
 *   "rate"     — Plan A appears month by month under the child's finger: tap
 *                the next month, the point lands, the table fills. A mid-way
 *                prediction (month 6) and a NAME-THE-RATE gate come before
 *                any conclusion is shown. Then the fee toggle shifts the whole
 *                line: the y-intercept changes, the slope does not, answered
 *                by the child in those words.
 *   "triangle" — two handles ride the line; stretch the rise/run triangle and
 *                the ratio stays pinned (8.EE.B.6). Then higher-vs-steeper:
 *                predict, and unit triangles on both lines settle it.
 *   "handles"  — the ● start handle slides the line, the ▲ tilt handle pivots
 *                it; four challenges recognized LIVE; a release that misses
 *                names the handle that moved, never "wrong".
 *   "matcher"  — one story, six shuffled cards, build the set and prove it.
 *   "build"    — drag the line until it IS Plan B, then send it to Ria.
 *   ("ambient" — the calm desk for teach rails; runtime-only.)
 *
 * Every scene: prediction gates INSIDE the board before reveals; equation,
 * table and Ria's year-bill answer every snap of a drag; the win is HELD ~2s
 * (confetti, the fairy lights, Ria naming the maths) with a pending-flush on
 * unmount. Fixed 1200x720 design space scaled uniformly; EVERY window is
 * equal-axis and the grid draws unit cells on both axes, so a month and a
 * dollar are the same physical length everywhere (content review 2026-09).
 * The words on the board are the Grade 8 words: slope, y-intercept, rate of
 * change, initial value. "Tilt" and "slide" are gone.
 * Pure geometry/grading lives in linearEngine.ts.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playDing, playOrderComplete, preloadPuzzleSfx } from "@/lib/sfx";
import {
  PL, M_GLYPH, B_GLYPH, type Line, type ChallengeId, yAt, toPx, visibleSegment,
  TRIANGLE_WINDOW, CONTROL_WINDOW, RATE_WINDOW, type Window, gradeChallenge,
  M_RANGE, B_RANGE, clamp, equationOf,
} from "./linearEngine";

export type LinearConfig = {
  scene: "rate" | "triangle" | "handles" | "matcher" | "build" | "ambient";
  orderText?: string;
  /** The line the child starts from — Plan A, y = mx + b. */
  plan: { m: number; b: number; label: string };
  /** Display window: x runs 0..xMax months. */
  xMax: number;
  /** Scene "handles": the challenges, recognized live on the line. */
  challenges?: { id: ChallengeId; text: string }[];
  /** Scene "matcher" (storyboard S15); matcher2 is the second story round. */
  matcher?: { m: number; b: number; story: string; unit: string };
  matcher2?: { m: number; b: number; story: string; unit: string };
  /** Scene "build": the line the child must turn theirs into. */
  target?: { m: number; b: number; label: string };
  /** Scene "triangle" phase 2: the higher-vs-steeper pair. */
  compare?: { a: { m: number; b: number }; b: { m: number; b: number } };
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

/* ── the world ───────────────────────────────────────────────────────────── */

const KEYFRAMES = `
@keyframes lab-twinkle { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
@keyframes lab-glow { 0%,100% { opacity: .55 } 50% { opacity: .85 } }
@keyframes lab-sway { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3.5deg) } }
@keyframes lab-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
@keyframes lab-shake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-6px) } 40% { transform: translateX(5px) } 60% { transform: translateX(-4px) } 80% { transform: translateX(3px) } }
@keyframes lab-confetti { 0% { transform: translateY(-20px) rotate(0deg); opacity: 1 } 100% { transform: translateY(560px) rotate(560deg); opacity: 0 } }
@keyframes lab-drift { 0%,100% { transform: translateX(0) } 50% { transform: translateX(34px) } }
@keyframes lab-pulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.18) } }
@keyframes lab-blink { 0%, 94%, 100% { opacity: 0 } 95%, 98% { opacity: 1 } }
@keyframes lab-sweep { 0% { stroke-dashoffset: 900 } 100% { stroke-dashoffset: 0 } }
@keyframes lab-breath { 0%,100% { opacity: .5 } 50% { opacity: .9 } }
@keyframes lab-point { 0%,100% { transform: translateX(0) } 50% { transform: translateX(-8px) } }
`;

/* ── the Line Lab world ─────────────────────────────────────────────────────
 * A clean night-lab: deep indigo space, a faint dot grid, two slow aurora
 * washes, and an LED progress strip across the top that stays DATA-BOUND
 * (a segment lights per completed round; celebrate = the whole strip chases).
 * Deliberately spare — the mission bar and the glowing current action carry
 * the child's attention; the world frames them instead of competing. */
function DeskWorld({ progress, celebrate }: { progress: number; celebrate: boolean }) {
  const SEGS = 12;
  const perSeg = SEGS / 3;
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${PL.labTop} 0%, ${PL.labMid} 52%, ${PL.labDeep} 100%)` }} />
      {/* faint dot grid: this is a graphing place */}
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(129,140,248,0.13) 1.2px, transparent 1.3px)", backgroundSize: "34px 34px" }} />
      {/* two slow aurora washes */}
      <div style={{ position: "absolute", left: -140, top: -160, width: 640, height: 460, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.30), transparent 68%)", animation: "lab-drift 26s ease-in-out infinite" }} />
      <div style={{ position: "absolute", right: -120, top: 30, width: 560, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(45,212,191,0.14), transparent 68%)", animation: "lab-drift 34s ease-in-out infinite reverse" }} />
      {/* LED progress strip — DATA-BOUND: one segment per completed round */}
      <div style={{ position: "absolute", left: 26, right: 26, top: 10, display: "flex", gap: 8 }}>
        {Array.from({ length: SEGS }, (_, i) => {
          const lit = celebrate || i < progress * perSeg;
          return (
            <div key={i} style={{
              flex: 1, height: 5, borderRadius: 999,
              background: lit ? PL.lamp : "rgba(255,255,255,0.07)",
              boxShadow: lit ? `0 0 10px ${PL.lamp}` : "none",
              animation: lit
                ? `lab-twinkle ${celebrate ? 0.9 + (i % 3) * 0.25 : 2.4 + (i % 3) * 0.7}s ease-in-out ${i * (celebrate ? 0.07 : 0.23)}s infinite`
                : undefined,
            }} />
          );
        })}
      </div>
      {/* the base glow: a lit desk edge, nothing more */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 64, background: "linear-gradient(180deg, transparent, rgba(79,70,229,0.20))" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(129,140,248,0.55)", filter: "blur(1px)", animation: "lab-breath 5.2s ease-in-out infinite" }} />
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

/* ── Ria, the coach — a chat avatar, like a messaging app ──────────────────
 * The lesson's frame is Ria texting her cousin, so the coach renders the way
 * a chat shows a person: a circular head-and-shoulders chip beside her
 * bubble. Faces are cropped from the fal cast sprites (ria-face-*, cut by
 * scripts/matte-linear-sprites.py's pipeline), one expression per mood. */

function Ria({ pose, glow }: { pose: "idle" | "happy" | "think" | "cheer"; glow?: boolean }) {
  return (
    <div style={{ position: "relative", width: 78, height: 78, flex: "0 0 auto" }}>
      {glow && (
        <div aria-hidden style={{ position: "absolute", inset: -14, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,110,0.45), transparent 70%)", animation: "lab-glow 1.6s ease-in-out infinite" }} />
      )}
      <div style={{
        position: "relative", width: 78, height: 78, borderRadius: "50%", overflow: "hidden",
        border: `2.5px solid ${glow ? PL.lamp : "rgba(129,140,248,0.75)"}`,
        background: "#f5eee0", boxShadow: "0 5px 16px rgba(5,7,28,0.5)",
      }}>
        <picture>
          <source srcSet={`/tiny/linear/cast/ria-face-${pose}.webp`} type="image/webp" />
          <img src={`/tiny/linear/cast/ria-face-${pose}.png`} alt="Ria, your cousin"
               style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top" }}
               draggable={false} />
        </picture>
      </div>
    </div>
  );
}

/* ── small HTML atoms ─────────────────────────────────────────────────────── */

/** The action panel: the ONE place the child acts, question and controls
 *  together. Flows inside the centered action column — never floats loose. */
function Card(props: { children: React.ReactNode; tint?: string }) {
  const { children, tint } = props;
  return (
    <div style={{
      width: "100%",
      background: PL.paper, border: `2px solid ${tint ?? PL.paperEdge}`, borderRadius: 16,
      boxShadow: tint ? `${PL.paperShadow}, 0 0 22px ${tint}55` : PL.paperShadow,
      padding: "18px 22px", boxSizing: "border-box",
    }}>
      {children}
    </div>
  );
}

/** The current step's headline: the question/instruction, INSIDE the same
 *  block as its controls — hierarchy rule #1 on this board. */
function Head({ text, sub }: { text: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div data-testid="task-text" style={{ fontSize: 21, fontWeight: 900, color: PL.ink, lineHeight: 1.25 }}>{text}</div>
      {sub && <div style={{ fontSize: 13.5, fontWeight: 700, color: PL.inkSoft, marginTop: 5 }}>{sub}</div>}
    </div>
  );
}

/** When the action lives ON THE GRAPH, the rail shows one glowing banner
 *  pointing at it — never a card that looks tappable. */
function GraphBanner({ text, sub }: { text: string; sub?: string }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 18, padding: "20px 24px", borderRadius: 16,
      background: "rgba(129,140,248,0.15)", border: "1.5px solid rgba(129,140,248,0.55)",
      boxShadow: "0 0 26px rgba(129,140,248,0.3)",
    }}>
      <div aria-hidden style={{ fontSize: 34, lineHeight: 1, animation: "lab-point 1.5s ease-in-out infinite" }}>👈</div>
      <div>
        <div data-testid="task-text" style={{ fontSize: 21, fontWeight: 900, color: "#fff", lineHeight: 1.25 }}>{text}</div>
        {sub && <div style={{ fontSize: 13.5, fontWeight: 700, color: PL.glowSub, marginTop: 5 }}>{sub}</div>}
      </div>
    </div>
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

/* ── the graph (SVG, design coordinates) ─────────────────────────────────── */

function Grid({ w }: { w: Window }) {
  const els: React.ReactNode[] = [];
  /* SQUARE CELLS. One thin line per unit on BOTH axes, a bolder line every 2
     units on both, so a cell is visibly the same size across as it is up.
     The windows were already equal-axis (px per unit identical), but the old
     grid drew y lines every 4-5 units and x lines every 1, so the cells READ
     as tall rectangles and the content review flagged every board as
     "not square-scaled". Labels every 2 units where a unit is 18px+, else 4. */
  const bold = 2;
  const labelEvery = w.yScale >= 18 ? 2 : 4;
  for (let gx = w.x0; gx <= w.x1; gx += 1) {
    const p = toPx(w, gx, w.y0), q = toPx(w, gx, w.y1);
    els.push(<line key={`vx${gx}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={gx % bold === 0 ? PL.gridBold : PL.grid} strokeWidth={gx % bold === 0 ? 1.2 : 0.8} />);
    if (gx % bold === 0) els.push(<text key={`vt${gx}`} x={p.x} y={p.y + 20} textAnchor="middle" fontSize={12} fill={PL.inkSoft}>{gx}</text>);
  }
  for (let gy = Math.ceil(w.y0); gy <= w.y1; gy += 1) {
    const p = toPx(w, w.x0, gy), q = toPx(w, w.x1, gy);
    els.push(<line key={`hy${gy}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={gy === 0 ? PL.axis : gy % bold === 0 ? PL.gridBold : PL.grid} strokeWidth={gy === 0 ? 1.5 : gy % bold === 0 ? 1.2 : 0.8} />);
    if (gy % labelEvery === 0) els.push(<text key={`ht${gy}`} x={p.x - 8} y={p.y + 4} textAnchor="end" fontSize={12} fill={PL.inkSoft}>{gy}</text>);
  }
  const bl = toPx(w, w.x0, w.y0), tr = toPx(w, w.x1, w.y1);
  els.push(<rect key="fr" x={bl.x} y={tr.y} width={tr.x - bl.x} height={bl.y - tr.y} fill="none" stroke={PL.axis} strokeWidth={1.5} rx={2} />);
  return <g>{els}</g>;
}

function LinePath({ l, w, color, width = 3.5, dash, upTo }: { l: Line; w: Window; color: string; width?: number; dash?: string; upTo?: number }) {
  const seg = visibleSegment(l, w);
  if (!seg) return null;
  const xb = upTo != null ? Math.min(seg.xb, upTo) : seg.xb;
  if (xb <= seg.xa) return null;
  const a = toPx(w, seg.xa, seg.ya), b = toPx(w, xb, yAt(l, xb));
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />;
}

/** A draggable grab-point: big hit area, ring, pulse until first use. */
function Handle({ cx, cy, color, label, onDown, pulse, testId, disabled, labelSide = "right" }: {
  cx: number; cy: number; color: string; label?: string; pulse?: boolean; disabled?: boolean;
  onDown: (e: React.PointerEvent) => void; testId: string; labelSide?: "left" | "right";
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
      {label && (
        <text x={labelSide === "left" ? cx - 16 : cx + 16} y={Math.max(cy - 12, 118)} textAnchor={labelSide === "left" ? "end" : "start"}
              fontSize={13} fontWeight={900} fill={color} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>{label}</text>
      )}
    </g>
  );
}

/* ── the stage ──────────────────────────────────────────────────────────── */

type Phase =
  /* rate */     | { k: "r-predict" } | { k: "r-steps" } | { k: "r-mid" } | { k: "r-rate" } | { k: "r-toggle" } | { k: "r-ask" }
  /* triangle */ | { k: "t-predict" } | { k: "t-drag" } | { k: "t-reveal" } | { k: "t-cmp-predict" } | { k: "t-cmp-reveal" }
  /* handles */  | { k: "h-predict"; ci: number } | { k: "h-drag"; ci: number }
  /* matcher */  | { k: "m-match" } | { k: "m-clue" }
  /* build */    | { k: "b-drag" }
  /* shared */   | { k: "done" };

const START_PHASE: Record<string, Phase> = {
  rate: { k: "r-predict" }, triangle: { k: "t-predict" }, handles: { k: "h-predict", ci: 0 },
  matcher: { k: "m-match" }, build: { k: "b-drag" },
};

export const LinearStage = forwardRef<MazeStageRef, { config: LinearConfig; onWin?: () => void }>(
  function LinearStage({ config, onWin }, ref) {
    const plan: Line = useMemo(() => ({ m: config.plan.m, b: config.plan.b }), [config.plan.m, config.plan.b]);
    const challenges = useMemo(() => config.challenges ?? [], [config.challenges]);
    const scene = config.scene;
    const target = config.target;
    const compare = config.compare;


    const [phase, setPhase] = useState<Phase>(START_PHASE[scene] ?? { k: "done" });
    const [line, setLine] = useState<Line>(plan);
    const [challengeStart, setChallengeStart] = useState<Line>(plan);
    const RIA_HELLO: Record<string, string> = {
      rate: "That is my plan, live. Watch what it does to my money.",
      triangle: "Everyone says the slope is the same everywhere on a line. Prove it to me.",
      handles: "Four challenges. Each one is solved by changing only ONE of m and b.",
      matcher: "One story, told four ways. Find the three that truly match it.",
      build: "I want to SEE Plan B before I pick. Build it for me?",
    };
    const [coach, setCoach] = useState<{ text: string; tone: "info" | "good" | "nudge" }>({
      text: RIA_HELLO[config.scene ?? ""] ?? "Ready when you are.", tone: "info",
    });
    const [won, setWon] = useState(false);
    const [celebrating, setCelebrating] = useState(false);
    const [dragging, setDragging] = useState<null | "start" | "tilt" | "t1" | "t2">(null);
    const wonRef = useRef(false);

    /* rate scene */
    const [stepped, setStepped] = useState(0);       // months planted beyond 0
    const [fee, setFee] = useState(true);            // toggle state (fee on = Plan A)
    const [toggles, setToggles] = useState(0);
    /* predictions: stored so the next coach line can quote them back */
    const [predicted, setPredicted] = useState<string | null>(null);
    /* rate scene: the month-6 prediction made after three taps */
    const [predicted6, setPredicted6] = useState<string | null>(null);
    /* triangle scene: widths only count when a drag is RELEASED at them
       (one long pull must not defeat the gate) */
    const [tri, setTri] = useState<[number, number]>([2, 3]);
    const [widths, setWidths] = useState<number[]>([1]);
    /* every triangle the child RELEASED stays on the graph as a faint outline,
       so the sizes are compared side by side, not remembered (the storyboard's
       "both triangles persistent, both visible at once") */
    const [triSeen, setTriSeen] = useState<[number, number][]>([[2, 3]]);
    /* nonce so an identical coach line still re-shakes (matcher re-checks) */
    const [coachNonce, setCoachNonce] = useState(0);
    /* matcher scene: two story rounds when matcher2 is authored */
    const [sel, setSel] = useState<number[]>([]);
    const [mRound, setMRound] = useState<1 | 2>(1);
    const matcher = mRound === 2 && config.matcher2 ? config.matcher2 : config.matcher;

    type MCard = { cat: "table" | "graph" | "equation"; v: unknown; correct: boolean; mismatch: string };
    const cards = useMemo<MCard[] | null>(() => {
      if (!matcher) return null;
      const { m, b, unit } = matcher;
      const rows = (rate: number, start: number) => [0, 1, 2].map((x) => [String(x), `$${start + rate * x}`]);
      const pool: MCard[] = [
        { cat: "table", v: rows(m, b), correct: true, mismatch: "" },
        { cat: "table", v: rows(m - 1, b), correct: false, mismatch: `Check the changes in that table: its rate is $${m - 1} per ${unit}. The story's rate is $${m} per ${unit}.` },
        { cat: "graph", v: { m, b }, correct: true, mismatch: "" },
        { cat: "graph", v: { m, b: 0 }, correct: false, mismatch: `That graph's initial value is $0. The story's initial value is $${b}.` },
        { cat: "equation", v: `y = ${m}x + ${b}`, correct: true, mismatch: "" },
        { cat: "equation", v: `y = ${b}x + ${m}`, correct: false, mismatch: `y = ${b}x + ${m} has initial value $${m} and rate $${b} per ${unit}. The numbers are swapped.` },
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
    /* the rate scene lets a right fee answer land for 1.8s before solve():
       tracked here so a step change inside that window flushes the EARNED win
       to this task instead of firing solve() on a dead instance (which would
       credit whatever task is current 2s later) */
    const answerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const winFlushed = useRef(false);
    const flushWin = useCallback(() => {
      if (winFlushed.current) return;
      winFlushed.current = true;
      onWinRef.current?.();
    }, []);
    useEffect(() => () => {
      if (winTimer.current) clearTimeout(winTimer.current);
      if (answerTimer.current) {
        clearTimeout(answerTimer.current);
        answerTimer.current = null;
        wonRef.current = true; // the answer was right: the win is earned
      }
      if (wonRef.current) flushWin();
    }, [flushWin]);

    const WIN_LINE: Record<string, string> = {
      rate: `Plan A in one line: the y-intercept is $${plan.b} (the cost at month 0) and the slope is $${plan.m} per month (the rate of change).`,
      triangle: compare
        ? `Every pair of points on the same line gives the same slope. Line A's slope is $${compare.a.m} per month and Line B's is $${compare.b.m} per month: slope belongs to the line, not to the triangle.`
        : `Every pair of points on this line gives the same slope: rise ÷ run = ${plan.m}, so $${plan.m} per month. Slope belongs to the line, not to the triangle.`,
      handles: `${M_GLYPH} m controls the slope, the rate of change. ${B_GLYPH} b controls the y-intercept, the initial value. Changing one never changes the other.`,
      matcher: `${matcher ? `${mRound === 2 ? "Ben" : "Ana"}: rate of change $${matcher.m} per ${matcher.unit}, initial value $${matcher.b}. ` : ""}The four representations match because they share the same rate of change and the same initial value.`,
      build: target ? `That is ${target.label} exactly: y = ${target.m}x + ${target.b}. Check: at 12 months, ${target.m}(12) + ${target.b} = $${yAt(target, 12)}. Now I have both models. Thank you!` : "Built.",
    };

    /* solve() is memoised, so it reads the win line through a ref: the
       matcher's line names the CURRENT story (Ana or Ben), which a closure
       captured on the first render would get wrong */
    const winLineRef = useRef(WIN_LINE);
    winLineRef.current = WIN_LINE;
    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      setCelebrating(true);
      sReach();
      playOrderComplete();
      /* the rate scene's fee answer already owns the coach line; every other
         scene gets the win line here */
      if (scene !== "rate") setCoach({ text: winLineRef.current[scene] ?? "Done.", tone: "good" });
      setPhase({ k: "done" });
      winTimer.current = setTimeout(flushWin, 2000);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flushWin, scene, plan.b, plan.m]);

    const reset = useCallback(() => {
      wonRef.current = false;
      winFlushed.current = false;
      if (winTimer.current) { clearTimeout(winTimer.current); winTimer.current = null; }
      if (answerTimer.current) { clearTimeout(answerTimer.current); answerTimer.current = null; }
      setWon(false); setCelebrating(false);
      setPhase(START_PHASE[scene] ?? { k: "done" });
      setLine(plan); setChallengeStart(plan);
      setStepped(0); setFee(true); setToggles(0);
      setPredicted(null); setPredicted6(null); setCoachNonce(0);
      setTri([2, 3]); setWidths([1]); setTriSeen([[2, 3]]);
      setSel([]); setMRound(1); setDragging(null);
      setCoach({ text: config.orderText ?? "Ready when you are.", tone: "info" });
    }, [plan, config.orderText, scene]);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    const window_: Window = scene === "handles" || scene === "build" ? CONTROL_WINDOW : scene === "rate" ? RATE_WINDOW : TRIANGLE_WINDOW;

    /* the fairy lights track progress inside the scene (0..3) */
    const progress = won ? 3
      : scene === "rate" ? (phase.k === "r-predict" ? 0 : phase.k === "r-steps" || phase.k === "r-mid" || phase.k === "r-rate" ? 1 : 2)
      : scene === "triangle" ? (phase.k === "t-predict" ? 0 : phase.k === "t-drag" ? 1 : 2)
      : scene === "handles" ? Math.min(3, ("ci" in phase ? phase.ci : 0))
      : scene === "matcher" ? Math.min(3, (mRound - 1) * 2 + (phase.k === "m-clue" ? 1 : 0) + (mRound === 2 ? 1 : 0))
      : scene === "build" ? 1 : 0;

    /* ── pointer → data space ── */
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

    /* live grading (handles + build) */
    const ci = "ci" in phase ? phase.ci : 0;
    const challenge = challenges[Math.min(ci, Math.max(challenges.length - 1, 0))];
    const liveVerdict = scene === "handles" && phase.k === "h-drag" && challenge
      ? gradeChallenge(challenge.id, challengeStart, line)
      : null;
    const buildMatched = scene === "build" && target ? line.m === target.m && line.b === target.b : false;

    /* Ria must never frown beside a passing state: the moment the live grade
       flips to pass, she says so (game-feel finding: stale nudges at success) */
    const passNow = !!liveVerdict?.pass || buildMatched;
    const passWas = useRef(false);
    useEffect(() => {
      if (passNow && !passWas.current && !wonRef.current) {
        const react: Record<string, string> = {
          steeper: "Steeper: m increased, and b stayed the same. ✓",
          shift: "The line shifted vertically: b changed, and the slope m stayed the same. ✓",
          falling: "Decreasing: m is negative, so y goes down as x goes up. ✓",
          flat: "Flat: m = 0, so y stays constant as x increases. ✓",
        };
        setCoach(scene === "build"
          ? { text: `That is ${target?.label ?? "it"} exactly: y = ${target?.m}x + ${target?.b}. ✓`, tone: "good" }
          : { text: react[challenge?.id ?? ""] ?? "There it is. ✓", tone: "good" });
      }
      passWas.current = passNow;
    }, [passNow, scene, target?.label, challenge?.id]);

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
          /* pivot around the intercept using the handle's live x (never 0) */
          const seg = visibleSegment(l, window_);
          const hx = seg ? clamp(TILT_X, Math.min(seg.xa + 1.2, seg.xb), Math.max(seg.xb - 0.6, seg.xa)) : TILT_X;
          const nm = clamp(Math.round((d.y - l.b) / Math.max(hx, 1)), M_RANGE.min, M_RANGE.max);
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



    const endDrag = () => {
      if (!dragging) return;
      setDragging(null);
      if (dragging === "t1" || dragging === "t2") {
        const wdt = tri[1] - tri[0];
        setWidths((ws) => (ws.includes(wdt) ? ws : [...ws, wdt]));
        setTriSeen((ts) => (ts.some(([a, b2]) => a === tri[0] && b2 === tri[1]) ? ts : [...ts, tri]));
      }
      if (scene === "handles" && liveVerdict && !liveVerdict.pass && (line.m !== challengeStart.m || line.b !== challengeStart.b)) {
        setCoach({ text: liveVerdict.note, tone: "nudge" });
      }
      if (scene === "build" && !buildMatched && target && (line.m !== plan.m || line.b !== plan.b)) {
        const wrongM = line.m !== target.m, wrongB = line.b !== target.b;
        if (wrongM || wrongB) {
          sNope();
          setCoach({
            text: wrongM && wrongB
              ? `Not yet. ${target.label} has a rate of $${target.m} per month and an initial value of $${target.b}.`
              : wrongM
                ? `The y-intercept is right. ${target.label}'s rate is $${target.m} per month; m is at ${line.m}.`
                : `The slope is right. ${target.label}'s initial value is $${target.b}; b is at ${line.b}.`,
            tone: "nudge",
          });
        }
      }
    };

    const lockChallenge = () => {
      if (!liveVerdict?.pass) return;
      playDing();
      setCoach({ text: liveVerdict.note, tone: "good" });
      const nextCi = ci + 1;
      setChallengeStart(line);
      if (nextCi >= challenges.length) setPhase({ k: "done" });
      else setPhase({ k: "h-predict", ci: nextCi });
    };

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
      if (bad) { sNope(); setCoachNonce((n) => n + 1); setCoach({ text: bad.mismatch, tone: "nudge" }); return; }
      playDing();
      if (mRound === 2) {
        /* round 2 is the speed-run: the proof question was answered ninety
           seconds ago — asking it again with the same answer was a dead beat.
           solve() speaks the win line, which names Ben's numbers. */
        setPhase({ k: "done" });
        solve();
        return;
      }
      setPhase({ k: "m-clue" });
      setCoach({ text: "The set of four holds. One question left: what PROVES it?", tone: "good" });
    };

    /* the live representations: table + Ria's bill */
    const liveTable = (l: Line, opts: { upTo?: number; maxMonth?: number; hideStep?: boolean; hideYear?: boolean } = {}) => {
      const { upTo, maxMonth = 4, hideStep, hideYear } = opts;
      return (
      <div data-testid="live-table" style={{ background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, borderRadius: 10, boxShadow: PL.paperShadow, padding: "10px 14px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 14.5, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
          <tbody>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>months</td>
              {Array.from({ length: maxMonth + 1 }, (_, x) => <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, textAlign: "right" }}>{x}</td>)}
            </tr>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>y ($)</td>
              {Array.from({ length: maxMonth + 1 }, (_, x) => (
                <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, borderTop: `1px solid ${PL.cardEdge}`, textAlign: "right", color: upTo != null && x > upTo ? PL.inkFaint : PL.ink }}>
                  {upTo != null && x > upTo ? "?" : yAt(l, x)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div>
          {!hideStep && (
            <div style={{ fontSize: 13.5, fontWeight: 800, color: PL.m }}>rate of change: {l.m >= 0 ? "+" : "-"}${Math.abs(l.m)} per month</div>
          )}
          {/* month 12 is what the MODEL predicts, and says so: never an assessed
              value, never "?" once the rate is known. A negative cost is named
              as the model's number, not a bill (content review, challenge 3). */}
          <div data-testid="bill" style={{ fontSize: 13.5, fontWeight: 800, color: PL.b, marginTop: 2 }}>
            {hideYear ? "month 12: ?" : l.m < 0 ? `month 12, by the model: -$${Math.abs(yAt(l, 12))} (a negative cost is not a real bill)` : `month 12, predicted by the model: $${yAt(l, 12)}`}
          </div>
        </div>
      </div>
      );
    };

    /* the two parameters, live and NAMED: the handles are m and b, and the
       child reads their values here while dragging (content review: label the
       controls m and b, never only "tilt" and "start") */
    const paramChips = (l: Line) => (
      <div data-testid="param-chips" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14.5, fontWeight: 900, background: PL.mSoft, color: PL.m, border: `1.5px solid ${PL.m}`, fontVariantNumeric: "tabular-nums" }}>
          {M_GLYPH} m = {l.m} · slope
        </div>
        <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14.5, fontWeight: 900, background: PL.bSoft, color: PL.b, border: `1.5px solid ${PL.b}`, fontVariantNumeric: "tabular-nums" }}>
          {B_GLYPH} b = {l.b} · y-intercept
        </div>
      </div>
    );

    /* ambient: the calm desk for teach steps' empty rail */
    if (scene === "ambient") {
      return (
        <div ref={outerRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: PL.labDeep }}>
          <style>{KEYFRAMES}</style>
          <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden" }}>
            <DeskWorld progress={0} celebrate={false} />
            <div style={{ position: "absolute", left: 330, top: 70, width: 540, height: 590, background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, borderRadius: 8, boxShadow: PL.paperShadow }} />
            <svg width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} role="img" aria-label="Plan A's line, resting">
              <g transform="translate(250, 10)">
                <Grid w={TRIANGLE_WINDOW} />
                <LinePath l={plan} w={TRIANGLE_WINDOW} color={PL.line} />
              </g>
            </svg>
            <div style={{ position: "absolute", left: 24, bottom: 56, display: "flex", alignItems: "flex-end", gap: 6 }}>
              <Ria pose="idle" />
              <div style={{ background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, borderRadius: 14, padding: "10px 14px", marginBottom: 26, fontSize: 14, fontWeight: 700, color: PL.inkSoft, maxWidth: 230, boxShadow: PL.paperShadow }}>
                Read the panel on the left. The board opens when there is a line to touch.
              </div>
            </div>
          </div>
        </div>
      );
    }

    const rise = plan.m * (tri[1] - tri[0]);
    const run = tri[1] - tri[0];
    const triDragOn = scene === "triangle" && phase.k === "t-drag";
    const lineDragOn = (scene === "handles" && phase.k === "h-drag") || (scene === "build" && phase.k === "b-drag");

    /* ONE instruction voice: the mission bar says exactly what to do RIGHT
       NOW (imperative, phase-by-phase); the coach only reacts. A parent, a
       teacher or a kid should know the next tap from this line alone. */
    const mission: { do: string; sub?: string } = (() => {
      if (won) {
        const wonLine: Record<string, string> = {
          rate: "Rate of change found: $2 per month. The fee changed the y-intercept only.",
          triangle: "Slope proven: rise ÷ run is the same at every size.",
          handles: "All four challenges: m for the slope, b for the y-intercept.",
          matcher: "Both sets matched and proven.",
          build: "Plan B built: y = 4x + 2, sent to Ria.",
        };
        return { do: wonLine[scene] ?? "Done." };
      }
      switch (scene) {
        case "rate":
          if (phase.k === "r-predict") return { do: "Month 0 costs $10. What will month 1 cost?", sub: "Tap your prediction below. It is never marked." };
          if (phase.k === "r-steps") return { do: `Tap month ${Math.min(stepped + 1, 6)} on the graph`, sub: `${6 - stepped} tap${6 - stepped === 1 ? "" : "s"} to go. Watch the table.` };
          if (phase.k === "r-mid") return { do: "Three months, three changes. What will month 6 cost?", sub: "Use the pattern in the table. Your prediction is never marked." };
          if (phase.k === "r-rate") return { do: "What is Plan A's constant rate of change?", sub: "The change in cost for every 1-month increase." };
          if (phase.k === "r-toggle") return { do: "Remove the $10 starting fee. What changes?", sub: "Green: y = 2x, no fee. Indigo: y = 2x + 10, the real Plan A. Remove it and put it back at least twice." };
          return { do: "What did the starting fee change?", sub: "Both equations stay on the graph. Compare the two lines." };
        case "triangle":
          if (phase.k === "t-predict") return { do: "If the triangle changes size, what happens to rise ÷ run?", sub: "Predict below. It is never marked." };
          if (phase.k === "t-drag") return widths.length < 3
            ? { do: "Resize the triangle: drag a handle on the graph.", sub: `Try ${3 - widths.length} more size${3 - widths.length === 1 ? "" : "s"}. Release to count it. Each released triangle stays on the graph.` }
            : { do: "The rise ÷ run ratio stays constant at every size. Lock it in." };
          if (phase.k === "t-cmp-predict") return { do: "Two new lines. Which has the greater slope?", sub: "Higher on the graph is not the same as steeper. Tap your pick." };
          return { do: "Slopes compared: 1 against 3. Finish it." };
        case "handles":
          if (phase.k === "h-predict") return { do: challenge?.text ?? "", sub: "First: which parameter will do it, m or b? Tap one below." };
          if (phase.k === "h-drag") return liveVerdict?.pass
            ? { do: "That is it. Lock it in.", sub: challenge?.text }
            : { do: challenge?.text ?? "", sub: "Drag your handle until the line does it." };
          return { do: "All four locked: m for the slope, b for the y-intercept. Finish it." };
        case "matcher":
          if (phase.k === "m-match") return { do: "Pick the table, the graph and the equation for THIS story.", sub: `${sel.length}/3 picked. Tap a card again to put it back.` };
          return { do: "Which mathematical clue PROVES your set?", sub: "Only one of these is evidence." };
        default:
          return buildMatched
            ? { do: target ? `${target.label} matches: y = ${target.m}x + ${target.b}. Send it to Ria.` : "It matches. Send it to Ria." }
            : { do: target ? `Change Plan A's line into ${target.label}` : (config.orderText ?? ""), sub: target ? `Target: ${target.label} is y = ${target.m}x + ${target.b} (initial value $${target.b}, rate $${target.m} per month). ${B_GLYPH} b sets the y-intercept, ${M_GLYPH} m sets the slope.` : undefined };
      }
    })();

    const startPt = toPx(window_, 0, line.b);
    /* the tilt grab-point rides the line's VISIBLE segment (aiming for x = 8),
       so a steep or shifted line can never carry a required control off the
       canvas (the confirmed handles-scene soft-lock) */
    const tiltSeg = visibleSegment(line, window_);
    const tiltX = tiltSeg ? clamp(TILT_X, Math.min(tiltSeg.xa + 1.2, tiltSeg.xb), Math.max(tiltSeg.xb - 0.6, tiltSeg.xa)) : TILT_X;
    const tiltPt = toPx(window_, tiltX, yAt(line, tiltX));
    const t1Pt = toPx(window_, tri[0], yAt(plan, tri[0]));
    const t2Pt = toPx(window_, tri[1], yAt(plan, tri[1]));
    const triCorner = toPx(window_, tri[1], yAt(plan, tri[0]));
    const cmpMode = scene === "triangle" && (phase.k === "t-cmp-predict" || phase.k === "t-cmp-reveal" || (phase.k === "done" && !!compare));

    return (
      <div ref={outerRef} style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden", touchAction: "none", userSelect: "none", background: PL.labDeep,
      }}>
        <style>{KEYFRAMES}</style>
        <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden", fontFamily: "inherit" }}>
          <DeskWorld progress={progress} celebrate={celebrating} />
          {celebrating && <Confetti />}
          {won && (
            <div style={{
              position: "absolute", left: 80, top: 108, zIndex: 5, transform: "rotate(-4deg)",
              background: PL.good, color: "#fff", borderRadius: 10, padding: "9px 20px",
              fontSize: 16, fontWeight: 900, letterSpacing: 0.5,
              border: "2.5px dashed rgba(255,255,255,0.65)",
              boxShadow: "0 4px 16px rgba(22,163,74,0.45), 0 0 0 4px rgba(22,163,74,0.9)",
            }}>
              {scene === "rate" ? "Rate of change: $2 per month ✓" : scene === "triangle" ? "Slope, proven ✓"
                : scene === "handles" ? "All 4 challenges ✓" : scene === "matcher" ? "Set matched ✓" : "Sent to Ria ✓"}
            </div>
          )}

          {/* slim chrome bar: where am I (left) + the live equation (right) */}
          <div style={{ position: "absolute", left: 24, top: 24, right: 24, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ flex: "0 0 auto", padding: "6px 14px", borderRadius: 999, fontSize: 13, fontWeight: 800, background: "rgba(129,140,248,0.18)", color: PL.glowInk, border: "1px solid rgba(129,140,248,0.45)" }}>
              {scene === "rate" ? "Watch it change" : scene === "triangle" ? "The triangle" : scene === "handles" ? `Challenge ${Math.min(ci + 1, challenges.length)} of ${challenges.length}` : scene === "matcher" ? (config.matcher2 ? `Story ${mRound} of 2` : "The matcher") : "The last build"}
            </div>
            <div style={{ flex: 1 }} />
            <div data-testid="equation" style={{
              flex: "0 0 auto", padding: "8px 18px", borderRadius: 12, background: PL.tag, border: `1.5px solid ${PL.tagEdge}`,
              fontSize: 17, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
              boxShadow: "0 4px 18px rgba(8,10,40,0.45)",
            }}>
              {scene === "matcher"
                ? <>{matcher?.unit}s and dollars</>
                : cmpMode
                  ? <>Line <span style={{ color: PL.tri1 }}>A</span> vs Line <span style={{ color: PL.tri2 }}>B</span></>
                  : scene === "rate" && phase.k !== "r-toggle" && phase.k !== "r-ask" && phase.k !== "done"
                  ? <>{config.plan.label} · month by month</>
                  : <>{(scene === "handles" || scene === "build") && (line.m !== plan.m || line.b !== plan.b) ? "Your line" : (scene === "rate" && !fee) ? "No fee" : config.plan.label} · y = <span style={{ color: PL.m }}>{scene === "rate" && !fee ? plan.m : line.m}</span>x + <span style={{ color: PL.b }}>{scene === "rate" && !fee ? 0 : line.b}</span></>}
            </div>
          </div>

          {/* graph panel; the matcher swaps it for the story spotlight */}
          <div style={{
            position: "absolute", left: 24, top: 72, width: 440, height: 636,
            background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, borderRadius: 16,
            boxShadow: PL.paperShadow,
          }} />
          {scene === "matcher" && matcher && (
            <div style={{ position: "absolute", left: 24, top: 72, width: 440, height: 636, borderRadius: 16, background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, boxShadow: PL.paperShadow, zIndex: 2, padding: "28px 26px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.6, color: PL.line }}>
                {config.matcher2 ? `STORY ${mRound} OF 2` : "A NEW STORY"}
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: PL.ink, lineHeight: 1.35 }}>{matcher.story}</div>
              {mRound === 1 && (
                <div style={{ fontSize: 15, fontWeight: 700, color: PL.inkSoft, lineHeight: 1.5 }}>
                  x = number of {matcher.unit}s. y = dollars saved.
                </div>
              )}
              {mRound === 1 ? (
                <div style={{ marginTop: 8, background: PL.card, border: `1.5px solid ${PL.cardEdge}`, borderRadius: 14, padding: "14px 16px", fontSize: 14.5, fontWeight: 700, color: PL.inkSoft, lineHeight: 1.55 }}>
                  One story can be told four ways: words, a table, a graph and an equation.
                </div>
              ) : (
                <div style={{ marginTop: 8, fontSize: 14.5, fontWeight: 800, color: PL.line }}>
                  Round 2: same job, no hints. ⚡
                </div>
              )}
            </div>
          )}

          {/* THE SIMULATION SURFACE */}
          <svg ref={svgRef} width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`}
               style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
               onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={endDrag}
               role="img" aria-label={`Graph of ${config.plan.label}`}>
            {/* everything that rides the line clips to the plot rect — no line,
                triangle or label may ever escape onto the world chrome */}
            <defs>
              <clipPath id="plotClip">
                {(() => {
                  const tl = toPx(window_, window_.x0, window_.y1);
                  const br = toPx(window_, window_.x1, window_.y0);
                  return <rect x={tl.x - 4} y={tl.y - 4} width={br.x - tl.x + 8} height={br.y - tl.y + 8} />;
                })()}
              </clipPath>
            </defs>
            <Grid w={window_} />
            <text x={58} y={380} fontSize={13} fontWeight={800} fill={PL.inkSoft} textAnchor="middle" transform="rotate(-90 58 380)">Cost ($)</text>
            <text x={(130 + 382) / 2} y={700} textAnchor="middle" fontSize={13} fontWeight={800} fill={PL.inkSoft}>Months</text>

            <g clipPath="url(#plotClip)">

            {/* ghost + legend on the handles scene only: in "build" the ghost is
                Plan A, and Plan A crossing the finished Plan B is the one picture
                this lesson must never draw (the (4, $18) leak) */}
            {scene === "handles" && (line.m !== challengeStart.m || line.b !== challengeStart.b) && (
              <g>
                <LinePath l={challengeStart} w={window_} color={PL.ghost} width={3} dash="7 6" />
                <line x1={174} y1={116} x2={202} y2={116} stroke={PL.ghost} strokeWidth={3} strokeDasharray="7 6" />
                <text x={208} y={120} fontSize={12} fontWeight={800} fill={PL.inkSoft} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>before</text>
                <line x1={262} y1={116} x2={290} y2={116} stroke={PL.line} strokeWidth={3.5} />
                <text x={296} y={120} fontSize={12} fontWeight={800} fill={PL.inkSoft} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>now</text>
              </g>
            )}

            {/* rate: the line GROWS with the child's taps, then the toggle slides it */}
            {scene === "rate" && (phase.k === "r-predict" || phase.k === "r-steps" || phase.k === "r-mid" || phase.k === "r-rate") && (
              <g>
                <LinePath l={plan} w={window_} color={PL.line} width={4} upTo={stepped} />
                {Array.from({ length: stepped + 1 }, (_, mth) => {
                  const p = toPx(window_, mth, yAt(plan, mth));
                  return <circle key={mth} cx={p.x} cy={p.y} r={6} fill={PL.line} stroke="#fff" strokeWidth={2} />;
                })}
                {/* the NEXT month pulses, waiting for the tap */}
                {phase.k === "r-steps" && stepped < 6 && (() => {
                  const nxt = stepped + 1;
                  const p = toPx(window_, nxt, yAt(plan, nxt));
                  return (
                    <g data-testid={`month-${nxt}`} style={{ pointerEvents: "auto", cursor: "pointer" }}
                       onClick={() => {
                         sTick();
                         const n = stepped + 1;
                         setStepped(n);
                         if (n === 1) setCoach({ text: `There it is: $12.${predicted && predicted !== "No way to tell yet" ? ` You said ${predicted}.` : ""} The table answered.`, tone: predicted === "$12" ? "good" : "info" });
                         else if (n === 3) { playDing(); setPhase({ k: "r-mid" }); setCoach({ text: "Three months, and the change was the same size every time. Before you tap on: predict month 6.", tone: "info" }); }
                         else if (n >= 6) { playDing(); setPhase({ k: "r-rate" }); setCoach({ text: `Month 6 is $${yAt(plan, 6)}.${predicted6 ? ` You predicted ${predicted6}.` : ""} Now name the rate.`, tone: predicted6 === `$${yAt(plan, 6)}` ? "good" : "info" }); }
                         else if (n >= 2) setCoach({ text: `Month ${n}: $${yAt(plan, n)}. The change was the same size again.`, tone: "info" });
                       }}>
                      <circle cx={p.x} cy={p.y} r={20} fill="transparent" />
                      <g style={{ transformOrigin: `${p.x}px ${p.y}px`, animation: "lab-pulse 1.4s ease-in-out infinite" }}>
                        <circle cx={p.x} cy={p.y} r={9} fill="#fff" stroke={PL.m} strokeWidth={3.5} />
                        <text x={p.x} y={p.y - 16} textAnchor="middle" fontSize={13} fontWeight={900} fill={PL.m}>tap</text>
                      </g>
                    </g>
                  );
                })()}
              </g>
            )}
            {scene === "rate" && (phase.k === "r-toggle" || phase.k === "r-ask" || phase.k === "done") && (
              <g>
                {/* y = 2x stays as the reference; the fee line is the SAME line
                    shifted up. Both equations stay labelled on the plot so the
                    child reads the change in b, never only a colour. */}
                <LinePath l={{ m: plan.m, b: 0 }} w={window_} color={PL.tri1} width={2.6} dash={fee ? "6 5" : undefined} />
                <g style={{ transform: `translateY(${fee ? 0 : plan.b * window_.yScale}px)`, transition: "transform 500ms ease" }}>
                  <LinePath l={plan} w={window_} color={PL.line} width={4} />
                  {fee && (() => {
                    /* below-right of the line, so it never clips at the plot's
                       left edge and never collides with the y = 2x label. With
                       the fee OFF the indigo line lies on y = 2x, so only the
                       green label may name it (two labels on one line lied). */
                    const lp = toPx(window_, 4, yAt(plan, 4));
                    return <text x={lp.x + 12} y={lp.y + 18} textAnchor="start" fontSize={12.5} fontWeight={900} fill={PL.line} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>y = {plan.m}x + {plan.b}</text>;
                  })()}
                </g>
                <text x={378} y={toPx(window_, 11, yAt({ m: plan.m, b: 0 }, 11)).y + 18} textAnchor="end" fontSize={12.5} fontWeight={900} fill={PL.tri1} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>y = {plan.m}x</text>
              </g>
            )}

            {/* triangle: the living triangle, then the compare pair */}
            {scene === "triangle" && !cmpMode && (
              <g>
                <LinePath l={plan} w={window_} color={PL.line} width={4} />
                {/* every RELEASED size stays as a faint outline with its ratio,
                    so the child compares triangles side by side */}
                {triSeen.filter(([a, b2]) => !(a === tri[0] && b2 === tri[1])).map(([a, b2]) => {
                  const p1 = toPx(window_, a, yAt(plan, a)), p2 = toPx(window_, b2, yAt(plan, b2)), c = toPx(window_, b2, yAt(plan, a));
                  return (
                    <g key={`seen-${a}-${b2}`} opacity={0.55}>
                      <path d={`M ${p1.x} ${p1.y} L ${c.x} ${c.y} L ${p2.x} ${p2.y} Z`} fill={PL.tri2Soft} fillOpacity={0.5} stroke={PL.tri2} strokeWidth={1.8} strokeDasharray="5 4" />
                      <text x={c.x + 6} y={(c.y + p2.y) / 2 + 4} fontSize={11.5} fontWeight={900} fill={PL.tri2} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>{plan.m * (b2 - a)}/{b2 - a}</text>
                    </g>
                  );
                })}
                {(true) && (
                  <g>
                    <path d={`M ${t1Pt.x} ${t1Pt.y} L ${triCorner.x} ${triCorner.y} L ${t2Pt.x} ${t2Pt.y} Z`} fill={PL.tri1Soft} fillOpacity={0.6} />
                    <line x1={t1Pt.x} y1={t1Pt.y} x2={triCorner.x} y2={triCorner.y} stroke={PL.tri1} strokeWidth={3.5} />
                    <line x1={triCorner.x} y1={triCorner.y} x2={t2Pt.x} y2={t2Pt.y} stroke={PL.tri1} strokeWidth={3.5} />
                    <text x={(t1Pt.x + triCorner.x) / 2} y={triCorner.y + 20} textAnchor="middle" fontSize={14} fontWeight={900} fill={PL.tri1} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>run {run}</text>
                    <text x={triCorner.x + 10} y={(triCorner.y + t2Pt.y) / 2 + 4} fontSize={14} fontWeight={900} fill={PL.tri1} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>rise {rise}</text>
                    {/* the numeric ratio rides WITH the triangle (storyboard: the
                        visual triangle and the numeric ratio, never one alone) */}
                    <text x={triCorner.x + 10} y={(triCorner.y + t2Pt.y) / 2 + 22} fontSize={12.5} fontWeight={900} fill={PL.ink} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>{rise}/{run} = {rise / run}</text>
                    <Handle cx={t1Pt.x} cy={t1Pt.y} color={PL.tri1} onDown={beginDrag("t1")} testId="handle-t1"
                            pulse={widths.length < 2 && !dragging} disabled={!triDragOn} />
                    <Handle cx={t2Pt.x} cy={t2Pt.y} color={PL.tri2} onDown={beginDrag("t2")} testId="handle-t2"
                            pulse={widths.length < 2 && !dragging} disabled={!triDragOn} />
                  </g>
                )}
              </g>
            )}
            {scene === "triangle" && cmpMode && compare && (
              <g>
                <LinePath l={compare.a} w={window_} color={PL.tri1} width={3.5} />
                <LinePath l={compare.b} w={window_} color={PL.tri2} width={3.5} />
                {(() => {
                  const aStart = toPx(window_, 0.4, yAt(compare.a, 0.4));
                  const bStart = toPx(window_, 0.4, yAt(compare.b, 0.4));
                  return (<g>
                    <text x={aStart.x + 6} y={aStart.y + 20} fontSize={13} fontWeight={900} fill={PL.tri1} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>Line A</text>
                    <text x={bStart.x + 6} y={bStart.y + 20} fontSize={13} fontWeight={900} fill={PL.tri2} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>Line B</text>
                  </g>);
                })()}
                {/* the unit triangles appear only with the verdict — drawn AWAY
                    from where the two lines cross, so the labels never collide */}
                {phase.k !== "t-cmp-predict" && ([compare.a, compare.b] as Line[]).map((l, i) => {
                  /* pick each line's unit-triangle x so the triangle AND label
                     stay inside the window (Line B at x=9 drew above the plot);
                     A hunts low x, B hunts high x, so they stay apart */
                  const fits = (x: number) => yAt(l, x) >= window_.y0 + 0.5 && yAt(l, x + 1) <= window_.y1 - 1.5;
                  const xs = i === 0
                    ? Array.from({ length: 10 }, (_, k) => window_.x0 + 1 + k)
                    : Array.from({ length: 10 }, (_, k) => window_.x1 - 2 - k);
                  const x1 = xs.find(fits) ?? window_.x0 + 1, x2 = x1 + 1;
                  const p1 = toPx(window_, x1, yAt(l, x1));
                  const p2 = toPx(window_, x2, yAt(l, x2));
                  const c = toPx(window_, x2, yAt(l, x1));
                  const col = i === 0 ? PL.tri1 : PL.tri2;
                  const riseV = yAt(l, x2) - yAt(l, x1);
                  return (
                    <g key={i}>
                      <line x1={p1.x} y1={p1.y} x2={c.x} y2={c.y} stroke={col} strokeWidth={2.6} />
                      <line x1={c.x} y1={c.y} x2={p2.x} y2={p2.y} stroke={col} strokeWidth={2.6} />
                      {/* rise, run and the slope value together: A reads to the
                          right of its triangle, B (at the right edge) to the left */}
                      <text x={i === 0 ? c.x + 8 : p1.x - 8} y={(c.y + p2.y) / 2 + 4} textAnchor={i === 0 ? "start" : "end"} fontSize={12.5} fontWeight={900} fill={col} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>rise {riseV} ÷ run 1 = {l.m}</text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* the winning line celebrates itself: a golden draw-along sweep */}
            {won && scene !== "matcher" && (
              <g style={{ opacity: 0.85 }}>
                {(() => {
                  const l = scene === "rate" || scene === "triangle" ? plan : line;
                  const seg = visibleSegment(l, window_);
                  if (!seg) return null;
                  const a = toPx(window_, seg.xa, seg.ya), b2 = toPx(window_, seg.xb, seg.yb);
                  return <line x1={a.x} y1={a.y} x2={b2.x} y2={b2.y} stroke="#ffd66e" strokeWidth={9}
                               strokeLinecap="round" strokeDasharray={900}
                               style={{ animation: "lab-sweep 1.1s ease-out forwards" }} />;
                })()}
              </g>
            )}

            {/* handles + build: the grabbable line */}
            {(scene === "handles" || scene === "build") && (
              <g>
                <LinePath l={line} w={window_} color={PL.line} width={4} />
                <Handle cx={startPt.x} cy={startPt.y} color={PL.b}
                        onDown={beginDrag("start")} testId="handle-start"
                        pulse={!dragging && line.b === challengeStart.b && line.m === challengeStart.m}
                        disabled={!lineDragOn} />
                <Handle cx={tiltPt.x} cy={tiltPt.y} color={PL.m}
                        onDown={beginDrag("tilt")} testId="handle-tilt"
                        pulse={!dragging && line.b === challengeStart.b && line.m === challengeStart.m}
                        disabled={!lineDragOn} />
              </g>
            )}
            </g>
            {/* the handle NAMES live outside the plot clip: the plot is ~160px
                wide and an 85px label clipped at either edge for steep lines;
                the panel is 440px, so to the right of the handle always fits */}
            {(scene === "handles" || scene === "build") && (
              <g style={{ pointerEvents: "none", opacity: lineDragOn ? 1 : 0.35 }}>
                {/* a name sits above its handle, but drops BELOW it near the plot's
                    top so it never lands on the before / now legend (y ≈ 116) */}
                {(() => {
                  const labelY = (cy: number) => (cy - 12 < 136 ? cy + 26 : cy - 12);
                  return (<>
                    <text x={startPt.x + 16} y={labelY(startPt.y)} fontSize={13} fontWeight={900} fill={PL.b} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>{B_GLYPH} b · y-intercept</text>
                    <text x={tiltPt.x + 16} y={labelY(tiltPt.y)} fontSize={13} fontWeight={900} fill={PL.m} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>{M_GLYPH} m · slope</text>
                  </>);
                })()}
              </g>
            )}
          </svg>

          {/* THE STEPPER — where am I in this board? done / current / next */}
          {(() => {
            const steps: { label: string; state: "done" | "now" | "todo" }[] = (() => {
              const seq = (labels: string[], cur: number): { label: string; state: "done" | "now" | "todo" }[] =>
                labels.map((label, i) => ({ label, state: i < cur ? "done" : i === cur ? "now" : "todo" }));
              if (scene === "rate") {
                const cur = phase.k === "r-predict" ? 0 : phase.k === "r-steps" || phase.k === "r-mid" ? 1 : phase.k === "r-rate" ? 2 : phase.k === "r-toggle" ? 3 : phase.k === "r-ask" ? 4 : 5;
                return seq(["Predict", "Tap months", "Name the rate", "The fee", "Answer"], cur);
              }
              if (scene === "triangle") {
                const cur = phase.k === "t-predict" ? 0 : phase.k === "t-drag" || phase.k === "t-reveal" ? 1 : phase.k === "t-cmp-predict" ? 2 : phase.k === "t-cmp-reveal" ? 3 : 4;
                return seq(["Predict", "Stretch", "Compare", "Verdict"], cur);
              }
              if (scene === "handles") {
                const doneN = phase.k === "done" ? challenges.length : ci;
                const CHIP_WORD: Record<string, string> = { steeper: "Steeper", shift: "Shift", falling: "Decreasing", flat: "Flat" };
                return challenges.map((c, i) => ({ label: CHIP_WORD[c.id], state: i < doneN ? "done" : i === doneN && phase.k !== "done" ? "now" : "todo" }));
              }
              if (scene === "matcher") {
                if (!config.matcher2) return seq(["Match", "Prove it"], phase.k === "m-match" ? 0 : 1);
                const within = phase.k === "m-match" ? 0 : 1;
                const cur = (mRound - 1) * 2 + within;
                return seq(["Match", "Prove it", "Story 2", "Prove it"], phase.k === "done" ? 4 : cur);
              }
              return seq(["Build the line", "Send it"], buildMatched ? 1 : 0);
            })();
            return (
              <div style={{ position: "absolute", left: 488, top: 72, display: "flex", gap: 8, alignItems: "center" }}>
                {steps.map((st, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 6, padding: "5px 13px", borderRadius: 999,
                    fontSize: 12.5, fontWeight: 800,
                    background: st.state === "done" ? "rgba(34,197,94,0.18)" : st.state === "now" ? "rgba(129,140,248,0.28)" : "rgba(255,255,255,0.06)",
                    color: st.state === "done" ? "#86efac" : st.state === "now" ? "#e0e7ff" : "rgba(255,255,255,0.42)",
                    border: `1.5px solid ${st.state === "done" ? "rgba(34,197,94,0.5)" : st.state === "now" ? "rgba(129,140,248,0.8)" : "rgba(255,255,255,0.12)"}`,
                    boxShadow: st.state === "now" ? "0 0 14px rgba(129,140,248,0.45)" : "none",
                  }}>
                    {st.state === "done" ? "✓ " : ""}{st.label}
                  </div>
                ))}
              </div>
            );
          })()}

          {/* THE ACTION COLUMN — one dominant block, always centered here:
              the question WITH its controls (white card), or a glowing banner
              pointing at the graph when the action lives there */}
          <div style={{ position: "absolute", left: 488, top: 104, width: 688, height: 468, display: "flex", flexDirection: "column", justifyContent: "flex-start", paddingTop: 42, boxSizing: "border-box", gap: 14 }}>

            {/* RATE: predict → tap months → lock → toggle → answer */}
            {scene === "rate" && phase.k === "r-predict" && (
              <Card tint={PL.line}>
                <Head text={mission.do} sub={mission.sub} />
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {["$11", "$12", "$14", "No way to tell yet"].map((t, i) => (
                    <Pill key={t} big testId={`r-predict-${i}`} onClick={() => {
                      setPredicted(t);
                      setPhase({ k: "r-steps" });
                      setCoach({ text: "Locked in. Let's find out.", tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
              </Card>
            )}
            {scene === "rate" && phase.k === "r-steps" && (
              <>
                <GraphBanner text={mission.do} sub={mission.sub} />
                {/* the table fills THROUGH month 6, in step with the taps; the
                    rate line stays hidden until the child names it */}
                {liveTable(plan, { upTo: stepped, maxMonth: 6, hideStep: true, hideYear: true })}
              </>
            )}
            {scene === "rate" && phase.k === "r-mid" && (
              <>
                <Card tint={PL.line}>
                  <Head text={mission.do} sub={mission.sub} />
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {["$20", "$22", "$24", "$32"].map((t, i) => (
                      <Pill key={t} big testId={`r-mid-${i}`} onClick={() => {
                        setPredicted6(t);
                        setPhase({ k: "r-steps" });
                        setCoach({ text: "Locked in. Three more taps will answer it.", tone: "info" });
                      }}>{t}</Pill>
                    ))}
                  </div>
                </Card>
                {liveTable(plan, { upTo: stepped, maxMonth: 6, hideStep: true, hideYear: true })}
              </>
            )}
            {scene === "rate" && phase.k === "r-rate" && (
              <>
                <Card tint={PL.line}>
                  <Head text={mission.do} sub={mission.sub} />
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {["+$1 per month", "+$2 per month", "+$4 per month", "+$10 per month"].map((t, i) => (
                      <Pill key={t} big testId={`r-rate-${i}`} onClick={() => {
                        const right = t === "+$2 per month";
                        if (!right) {
                          sNope();
                          setCoachNonce((n) => n + 1);
                          setCoach({ text: "Compare two rows next to each other: $10 to $12, then $12 to $14. How much does the cost change each month?", tone: "nudge" });
                          return;
                        }
                        playDing();
                        setPhase({ k: "r-toggle" });
                        setFee(true); setToggles(0);
                        setCoach({ text: "Rate of change: $2 per month, the same for every month. Now watch the starting fee.", tone: "good" });
                      }}>{t}</Pill>
                    ))}
                  </div>
                </Card>
                {liveTable(plan, { maxMonth: 6, hideStep: true, hideYear: true })}
              </>
            )}
            {scene === "rate" && (phase.k === "r-toggle" || phase.k === "r-ask" || phase.k === "done") && (
              <Card tint={phase.k === "done" ? PL.good : PL.line}>
                <Head text={mission.do} sub={mission.sub} />
                <div style={{ display: "flex", gap: 12 }}>
                  {phase.k === "r-toggle" && (
                    <Pill tone="line" big testId="fee-toggle" onClick={() => {
                      sSelect();
                      setFee((f) => !f);
                      const n = toggles + 1;
                      setToggles(n);
                      if (n >= 2) setPhase({ k: "r-ask" });
                    }}>{fee ? "Remove the $10 starting fee" : "Put the $10 starting fee back"}</Pill>
                  )}
                </div>
                {phase.k === "r-ask" && (
                  <div>
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      {["The slope", "The y-intercept", "Both the slope and the y-intercept"].map((t, i) => (
                        <Pill key={t} testId={`fee-ask-${i}`} onClick={() => {
                          setFee(true);
                          const right = t === "The y-intercept";
                          /* a wrong pick retries — celebrating a wrong answer on
                             the FIRST board taught the child answers don't matter */
                          if (!right) {
                            sNope();
                            setCoachNonce((n) => n + 1);
                            setCoach({ text: "Look once more: the two lines are parallel, so the slope did not change. Which feature moved when the fee came off?", tone: "nudge" });
                            return;
                          }
                          setCoach({ text: "Right: the line shifted by $10, so the y-intercept changed from 0 to 10. The slope stayed 2.", tone: "good" });
                          /* let the answer land before the celebration takes over */
                          setPhase({ k: "done" });
                          answerTimer.current = setTimeout(() => { answerTimer.current = null; solve(); }, 1800);
                        }}>{t}</Pill>
                      ))}
                    </div>
                  </div>
                )}
                {phase.k === "done" && (
                  <div style={{ marginTop: 14, fontSize: 16, fontWeight: 900, color: PL.good }}>
                    Changing the starting fee changes the y-intercept, not the slope. ✓
                    <div style={{ marginTop: 6, fontSize: 14, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
                      y = 2x + 0 <span style={{ color: PL.inkSoft }}>→</span> y = 2x + 10 <span style={{ color: PL.inkSoft }}>· m = 2 both times, b went 0 to 10</span>
                    </div>
                  </div>
                )}
              </Card>
            )}
            {/* the table follows the toggle (graph and table synchronised), and
                now that the rate is named it shows the rate line and the
                model's month-12 prediction */}
            {scene === "rate" && (phase.k === "r-toggle" || phase.k === "r-ask" || phase.k === "done") && (
              liveTable(fee ? plan : { m: plan.m, b: 0 }, { maxMonth: 6 })
            )}

            {/* TRIANGLE: predict → stretch → lock → compare predict → verdict */}
            {scene === "triangle" && phase.k === "t-predict" && (
              <Card tint={PL.line}>
                <Head text={mission.do} sub={mission.sub} />
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {(["It gets bigger", "It gets smaller", "It stays the same"] as const).map((t, ti) => (
                    <Pill key={t} big testId={`r1-${["bigger", "smaller", "same"][ti]}`} onClick={() => {
                      setPredicted(t);
                      setPhase({ k: "t-drag" });
                      setCoach({ text: "Locked in. The ratio will answer.", tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
              </Card>
            )}
            {scene === "triangle" && (phase.k === "t-drag" || phase.k === "t-reveal") && (
              <>
                {phase.k === "t-drag" && widths.length >= 3 ? (
                  <Card tint={PL.line}>
                    <Head text={mission.do} />
                    <Pill tone="line" big testId="lock-r1" onClick={() => {
                      playDing();
                      setPhase({ k: "t-cmp-predict" });
                      setCoach({ text: `You predicted: ${(predicted ?? "...").toLowerCase()}. Every size gave rise ÷ run = ${plan.m}: the slope is $${plan.m} per month. Now two NEW lines.`, tone: "good" });
                      setPredicted(null);
                    }}>rise ÷ run = {plan.m} at every size. Lock it in ✓</Pill>
                  </Card>
                ) : (
                  <GraphBanner text={mission.do} sub={mission.sub} />
                )}
                <Card>
                  <div data-testid="ratio" style={{
                    display: "inline-flex", background: PL.tri1Soft, border: `2px solid ${PL.tri1}`, borderRadius: 14,
                    padding: "12px 18px", fontSize: 22, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
                  }}>
                    rise ${rise} ÷ run {run} = <span style={{ color: PL.tri1, marginLeft: 8 }}>${rise / run} per month</span>
                  </div>
                  <div style={{ marginTop: 12, fontSize: 15, fontWeight: 700, color: PL.inkSoft }}>
                    Runs you have tried: {widths.slice().sort((a, b2) => a - b2).join(" · ")}
                    {widths.length < 3 && <span> · try {3 - widths.length} more</span>}
                  </div>
                </Card>
              </>
            )}
            {scene === "triangle" && phase.k === "t-cmp-predict" && (
              <Card tint={PL.line}>
                <Head text={mission.do} sub={mission.sub} />
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {["Line A", "Line B", "They are the same"].map((t, i) => (
                    <Pill key={t} big testId={`cmp-${i}`} onClick={() => {
                      playDing();
                      setPredicted(t);
                      setPhase({ k: "t-cmp-reveal" });
                      setCoach({ text: `You picked ${t}. One unit to the right on each line: compare the rises.`, tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
              </Card>
            )}
            {scene === "triangle" && phase.k === "t-cmp-reveal" && compare && (
              <Card tint={PL.good}>
                <Head text={mission.do} />
                <div style={{ fontSize: 16, color: PL.ink, lineHeight: 1.5 }}>
                  {predicted && <span>You picked <b>{predicted}</b>.{" "}</span>}
                  Line A: rise {compare.a.m} ÷ run 1 = <b>{compare.a.m}</b>, so it rises ${compare.a.m} per month. Line B: rise {compare.b.m} ÷ run 1 = <b>{compare.b.m}</b>, so it rises ${compare.b.m} per month.
                  {" "}Since {compare.b.m} &gt; {compare.a.m}, <b>Line B has the greater slope.</b><br />
                  A line's position comes from its y-intercept. Its slope tells how fast y changes as x changes.
                </div>
                <div style={{ marginTop: 16 }}>
                  <Pill tone="good" big testId="finish" onClick={solve}>Got it. Finish ✓</Pill>
                </div>
              </Card>
            )}

            {/* HANDLES: predict per challenge → drag → live lock */}
            {scene === "handles" && phase.k === "h-predict" && (
              <Card tint={PL.line}>
                <Head text={mission.do} sub={mission.sub} />
                <div style={{ display: "flex", gap: 14 }}>
                  <Pill tone="m" big testId="pick-m" onClick={() => { setPhase({ k: "h-drag", ci }); setCoach({ text: `You picked ${M_GLYPH} m, the slope. Drag it: the graph, the table and the equation update together.`, tone: "info" }); }}>
                    {M_GLYPH} m, the slope
                  </Pill>
                  <Pill tone="b" big testId="pick-b" onClick={() => { setPhase({ k: "h-drag", ci }); setCoach({ text: `You picked ${B_GLYPH} b, the y-intercept. Drag it: the graph, the table and the equation update together.`, tone: "info" }); }}>
                    {B_GLYPH} b, the y-intercept
                  </Pill>
                </div>
              </Card>
            )}
            {scene === "handles" && phase.k === "h-drag" && (
              <>
                {liveVerdict?.pass ? (
                  <Card tint={PL.good}>
                    <Head text={mission.do} sub={mission.sub} />
                    <Pill tone="good" big testId="lock" onClick={lockChallenge}>That is it. Lock it in ✓</Pill>
                  </Card>
                ) : (
                  <GraphBanner text={mission.do} sub={mission.sub} />
                )}
                {paramChips(line)}
                {/* month 3 CAP: the child can drag this line to y = 4x + 2 (Plan B),
                    and Plan B's month 4 is $18, the protected crossing value */}
                {liveTable(line, { maxMonth: 3 })}
              </>
            )}
            {scene === "handles" && phase.k === "done" && !won && (
              <Card tint={PL.good}>
                <Head text={mission.do} />
                <Pill tone="good" big testId="finish" onClick={solve}>Finish ✓</Pill>
              </Card>
            )}

            {/* MATCHER */}
            {scene === "matcher" && phase.k === "m-match" && cards && matcher && (
              <>
                <Card tint={PL.line}>
                  <Head text={mission.do} sub={mission.sub} />
                </Card>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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
                          if (!sel.includes(i) && sel.length >= 3) {
                            sNope();
                            setCoachNonce((n) => n + 1);
                            setCoach({ text: "Three cards are in. Tap one of them to put it back first.", tone: "nudge" });
                            return;
                          }
                          sSelect();
                          setSel((sl) => sl.includes(i) ? sl.filter((x) => x !== i) : [...sl, i]);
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
                          /* every graph card shares ONE window (0..3 units, 0..yMax
                             dollars) with tick labels on both axes, so the slope
                             and the y-intercept are read from numbers, never from
                             an unlabelled sketch (content review) */
                          const g = cand.v as { m: number; b: number };
                          const gw = 150, gh = 84, padL = 26, padR = 8, padT = 6, padB = 18;
                          const yMax = matcher.b + matcher.m * 3 + 2;
                          const yTick = yMax > 12 ? 5 : 2;
                          const gpy = (y: number) => gh - padB - (y / yMax) * (gh - padT - padB);
                          const gpx = (x: number) => padL + (x / 3) * (gw - padL - padR);
                          const y0 = Math.max(0, Math.min(yMax, g.b)), y3 = Math.max(0, Math.min(yMax, g.m * 3 + g.b));
                          return (
                            <svg viewBox={`0 0 ${gw} ${gh}`} width={gw} height={gh} role="img" aria-label={`candidate graph ${kWithin + 1}: initial value $${g.b}, rate $${g.m} per ${matcher.unit}`}>
                              {[0, 1, 2, 3].map((x) => (
                                <g key={`x${x}`}>
                                  <line x1={gpx(x)} y1={padT} x2={gpx(x)} y2={gh - padB} stroke={PL.grid} strokeWidth={1} />
                                  <text x={gpx(x)} y={gh - padB + 11} textAnchor="middle" fontSize={8.5} fill={PL.inkSoft}>{x}</text>
                                </g>
                              ))}
                              {Array.from({ length: Math.floor(yMax / yTick) + 1 }, (_, k) => k * yTick).map((y) => (
                                <g key={`y${y}`}>
                                  <line x1={padL} y1={gpy(y)} x2={gw - padR} y2={gpy(y)} stroke={PL.grid} strokeWidth={1} />
                                  <text x={padL - 3} y={gpy(y) + 3} textAnchor="end" fontSize={8.5} fill={PL.inkSoft}>${y}</text>
                                </g>
                              ))}
                              <line x1={padL} y1={gh - padB} x2={gw - padR} y2={gh - padB} stroke={PL.axis} strokeWidth={1.2} />
                              <line x1={padL} y1={padT} x2={padL} y2={gh - padB} stroke={PL.axis} strokeWidth={1.2} />
                              <text x={gw - padR} y={gh - 1} textAnchor="end" fontSize={8} fontWeight={700} fill={PL.inkSoft}>{matcher.unit}s</text>
                              <line x1={gpx(0)} y1={gpy(y0)} x2={gpx(3)} y2={gpy(y3)} stroke={PL.line} strokeWidth={2.6} strokeLinecap="round" />
                              <circle cx={gpx(0)} cy={gpy(y0)} r={3.5} fill="#fff" stroke={PL.ink} strokeWidth={1.8} />
                            </svg>
                          );
                        })()}
                      </button>
                    );
                  })}
                </div>

              </>
            )}
            {scene === "matcher" && (phase.k === "m-clue" || phase.k === "done") && (
              <Card tint={phase.k === "done" ? PL.good : PL.line}>
                <Head text={mission.do} sub={mission.sub} />
                {/* the set the question is about stays on screen (game-feel: the
                    clue asked about cards that had vanished) */}
                {cards && matcher && (
                  <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                    {sel.map((i) => {
                      const cand = cards[i];
                      return (
                        <div key={i} style={{ border: `2px solid ${PL.good}`, borderRadius: 10, padding: "5px 10px", fontSize: 12.5, fontWeight: 800, color: PL.ink, background: PL.goodSoft }}>
                          {cand.cat === "equation" ? String(cand.v)
                            : cand.cat === "graph" ? "the rising graph from $" + (cand.v as { b: number }).b
                            : `table: $${(cand.v as string[][])[0][1].slice(1)}, $${(cand.v as string[][])[1][1].slice(1)}, $${(cand.v as string[][])[2][1].slice(1)}`}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { t: "They use the same two numbers", note: `Having the same numbers is not enough: y = ${matcher?.b}x + ${matcher?.m} uses the same two numbers and is a different line. Check whether the rate of change AND the initial value match.` },
                    { t: "The rate of change matches AND the initial value matches", note: "" },
                    { t: "The four cards look alike", note: "Looks can mislead. Use the rate of change and the initial value to verify the match." },
                  ].map((o, i) => (
                    <Pill key={i} testId={`clue-${i}`} disabled={phase.k === "done"}
                      tone={phase.k === "done" && i === 1 ? "good" : "plain"}
                      onClick={() => {
                        if (i === 1) {
                          playDing();
                          if (mRound === 1 && config.matcher2) {
                            setMRound(2);
                            setSel([]);
                            setPhase({ k: "m-match" });
                            /* this line sits beside BEN's board: name Ana, or the
                               numbers read as Ben's (content review, Major) */
                            setCoach({ text: `Ana's set is proved: rate $${matcher?.m} per ${matcher?.unit}, initial value $${matcher?.b}. Story 2 is Ben: same job, no hints.`, tone: "good" });
                          } else {
                            setCoach({ text: `Rate of change $${matcher?.m} per ${matcher?.unit} and initial value $${matcher?.b}: both match on all four cards. That is the proof.`, tone: "good" });
                            solve();
                          }
                        } else {
                          sNope();
                          setCoach({ text: o.note, tone: "nudge" });
                        }
                      }}>{o.t}</Pill>
                  ))}
                </div>
              </Card>
            )}

            {/* BUILD */}
            {scene === "build" && (
              <>
                {won ? (
                  <Card tint={PL.good}>
                    <Head text="Sent to Ria ✓" sub={target ? `${target.label} matches: rate $${target.m} per month, initial value $${target.b}. y = ${target.m}x + ${target.b}.` : undefined} />
                  </Card>
                ) : buildMatched ? (
                  <Card tint={PL.good}>
                    <Head text={mission.do} />
                    <Pill tone="good" big testId="finish" onClick={solve}>Send it to Ria ✓</Pill>
                  </Card>
                ) : (
                  <GraphBanner text={mission.do} sub={mission.sub} />
                )}
                {/* month 4 CAPPED here: the target is Plan B, and Plan B at
                    month 4 is $18 — the other half of the protected (4, $18)
                    intersection must never be surfaced */}
                {liveTable(line, { maxMonth: 3 })}
                {target && (
                  <div data-testid="target-readout" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: line.m === target.m ? PL.goodSoft : PL.mSoft, color: line.m === target.m ? PL.good : PL.m, border: `1.5px solid ${line.m === target.m ? PL.good : PL.m}`, boxShadow: "0 2px 5px rgba(61,42,20,0.18)", fontVariantNumeric: "tabular-nums" }}>
                      {M_GLYPH} m · rate: {line.m === target.m ? `$${target.m} per month ✓` : `now $${line.m}, target $${target.m} per month`}
                    </div>
                    <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: line.b === target.b ? PL.goodSoft : PL.bSoft, color: line.b === target.b ? PL.good : PL.b, border: `1.5px solid ${line.b === target.b ? PL.good : PL.b}`, boxShadow: "0 2px 5px rgba(61,42,20,0.18)", fontVariantNumeric: "tabular-nums" }}>
                      {B_GLYPH} b · initial value: {line.b === target.b ? `$${target.b} ✓` : `now $${line.b}, target $${target.b}`}
                    </div>
                  </div>
                )}

              </>
            )}
          </div>

          {/* Ria speaks every coach line */}
          <div style={{ position: "absolute", left: 470, bottom: 26, right: 200, display: "flex", alignItems: "flex-end", gap: 4 }}>
            <div style={{ flex: "0 0 auto" }}>
              <Ria pose={won ? "cheer" : coach.tone === "good" ? "happy" : coach.tone === "nudge" ? "think" : "idle"}
                   glow={won && scene === "build"} />
            </div>
            <div data-testid="coach" key={`${coachNonce}-${coach.text.slice(0, 32)}`} style={{
              flex: 1, minHeight: 78, marginBottom: 10, position: "relative",
              background: coach.tone === "good" ? PL.goodSoft : coach.tone === "nudge" ? "#fef9c3" : PL.paper,
              border: `1.5px solid ${coach.tone === "good" ? PL.good : coach.tone === "nudge" ? "#eab308" : PL.paperEdge}`,
              borderRadius: 16, padding: "13px 18px", boxSizing: "border-box",
              fontSize: 15.5, fontWeight: 700, color: PL.ink, lineHeight: 1.45,
              display: "flex", alignItems: "center",
              animation: coach.tone === "nudge" ? "lab-shake 0.45s ease" : undefined,
            }}>
              <div style={{
                position: "absolute", left: -9, bottom: 22, width: 16, height: 16, transform: "rotate(45deg)",
                background: "inherit", borderLeft: "1.5px solid", borderBottom: "1.5px solid",
                borderColor: coach.tone === "good" ? PL.good : coach.tone === "nudge" ? "#eab308" : PL.paperEdge,
              }} />
              {coach.text}
            </div>
          </div>
        </div>
      </div>
    );
  },
);
