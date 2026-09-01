/**
 * LinearStage — the G8 "Two Plans, One Choice" Lab board.
 *
 * One canvas, one persistent line, three rounds:
 *   1 · pick two points on Plan A, predict the rise, read the triangle
 *   2 · predict, pick a DIFFERENT pair, watch both ratios agree (8.EE.B.6)
 *   3 · take the ▲m / ●b controls, four challenges graded by what the line
 *       actually did — a failed check names the parameter and its effect,
 *       never "wrong", with the before-line kept as a ghost
 *
 * Design rules carried from the source docs and the G7 build:
 *   - every prediction gate lives INSIDE the board, before its reveal
 *   - rounds 1-2 are equal-axis (a triangle on unequal axes lies about the
 *     ratio); round 3 has no triangles so y compresses to fit falling lines
 *   - nothing resets between rounds; the win is claimed by the child's own
 *     Finish press, never by an ambush splash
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
  scene: "lab";
  orderText?: string;
  /** The line the child pulls apart — Plan A, y = mx + b. */
  plan: { m: number; b: number; label: string };
  /** Display window: x runs 0..xMax months. */
  xMax: number;
  /** Round 3's m/b challenges, graded by what the line actually did. */
  challenges: { id: ChallengeId; text: string }[];
  /** Round 4, the representation matcher (storyboard S15). The story is the
   *  anchor; the board derives all candidate cards from these numbers. */
  matcher?: { m: number; b: number; story: string; unit: string };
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

/* ── phase machine ───────────────────────────────────────────────────────── */

type Phase =
  | { round: 1; sub: "pick" | "predict" | "reveal" }
  | { round: 2; sub: "predict" | "pick" | "reveal" }
  | { round: 3; sub: "predict" | "play" | "done"; ci: number }
  | { round: 4; sub: "match" | "clue" | "done" };

type Pair = [number, number]; // months, ascending

const sameSet = (a: Pair, b: Pair) => a[0] === b[0] && a[1] === b[1];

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
    const challenges = config.challenges;

    const [phase, setPhase] = useState<Phase>({ round: 1, sub: "pick" });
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
    const wonRef = useRef(false);

    /* round 4: one pick per category; every candidate derived from the numbers */
    const [sel, setSel] = useState<{ table?: number; graph?: number; equation?: number }>({});
    const [cluePick, setCluePick] = useState<number | null>(null);
    const matcher = config.matcher;
    const cards = useMemo(() => {
      if (!matcher) return null;
      const { m, b, unit } = matcher;
      const rows = (rate: number, start: number) => [0, 1, 2].map((x) => [String(x), `$${start + rate * x}`]);
      const mk = <T,>(right: T, wrong: T, i: number) =>
        (i + m) % 2 === 0 ? [{ v: right, correct: true }, { v: wrong, correct: false }]
                          : [{ v: wrong, correct: false }, { v: right, correct: true }];
      return {
        /* one distractor per misconception: wrong START (table), wrong SIGN
           (graph), swapped m and b (equation) — so both proving clues, the
           matching rate AND the matching start, are genuinely tested */
        table: mk(rows(m, b), rows(m, b + 1), 0),
        graph: mk({ m, b }, { m: -m, b }, 1),
        equation: mk(`y = ${m}x + ${b}`, `y = ${b}x + ${m}`, 2),
        mismatch: {
          table: `Check ${unit} 0 in that table: it starts at $${b + 1}. The story starts at $${b}.`,
          graph: `That line falls as the ${unit}s pass. The story grows every ${unit}.`,
          equation: `y = ${b}x + ${m} starts at $${m} and grows $${b} each ${unit}. The numbers are swapped.`,
        } as Record<string, string>,
      };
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

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      playOrderComplete();
      onWin?.();
    }, [onWin]);

    const reset = useCallback(() => {
      wonRef.current = false;
      setWon(false);
      setPhase({ round: 1, sub: "pick" });
      setPicks([]); setPair1(null); setPair2(null);
      setPredict1(null); setPredict2(null);
      setLine(plan); setChallengeStart(plan);
      setSel({}); setCluePick(null);
      setCoach({ text: config.orderText ?? "Pick two points on Plan A.", tone: "info" });
    }, [plan, config.orderText]);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    const window_: Window = phase.round >= 3 ? CONTROL_WINDOW : TRIANGLE_WINDOW;
    const picking = (phase.round === 1 && phase.sub === "pick") || (phase.round === 2 && phase.sub === "pick");

    /* point picking (months 0..11 stay inside the equal-axis window) */
    const onDot = (m: number) => {
      if (!picking) return;
      if (picks.includes(m)) return;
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

    /* round 3 helpers */
    const ci = phase.round === 3 ? phase.ci : 0;
    const challenge = challenges[Math.min(ci, challenges.length - 1)];
    const bump = (which: "m" | "b", dir: 1 | -1) => {
      setLine((l) => which === "m"
        ? { ...l, m: clamp(l.m + dir * M_RANGE.step, M_RANGE.min, M_RANGE.max) }
        : { ...l, b: clamp(l.b + dir * B_RANGE.step, B_RANGE.min, B_RANGE.max) });
    };
    const check = () => {
      const v = gradeChallenge(challenge.id, challengeStart, line);
      if (!v.pass) { setCoach({ text: v.note, tone: "nudge" }); return; }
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

    /* round 4 grading: name the FIRST specific mismatch, never "wrong" */
    const checkMatch = () => {
      if (!cards) return;
      const catKeys = ["table", "graph", "equation"] as const;
      for (const k of catKeys) {
        if (sel[k] == null) { setCoach({ text: "Pick one card in every row first.", tone: "info" }); return; }
      }
      for (const k of catKeys) {
        if (!cards[k][sel[k]!].correct) { setCoach({ text: cards.mismatch[k], tone: "nudge" }); return; }
      }
      playDing();
      setPhase({ round: 4, sub: "clue" });
      setCoach({ text: "The set of four holds. One question left: what PROVES it?", tone: "good" });
    };

    /* ── render ── */
    const roundChip = (n: 1 | 2 | 3 | 4, label: string) => {
      const active = phase.round === n;
      const past = phase.round > n;
      return (
        <div key={n} style={{
          padding: "6px 16px", borderRadius: 999, fontSize: 14, fontWeight: 800,
          background: active ? PL.line : past ? PL.goodSoft : "#fff",
          color: active ? "#fff" : past ? PL.good : PL.inkSoft,
          border: `1.5px solid ${active ? PL.line : past ? PL.good : PL.cardEdge}`,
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

    return (
      <div ref={outerRef} style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden", touchAction: "none", userSelect: "none", background: PL.board,
      }}>
        <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden", fontFamily: "inherit" }}>

          {/* top strip: rounds + live equation */}
          <div style={{ position: "absolute", left: 24, top: 14, right: 24, display: "flex", alignItems: "center", gap: 10 }}>
            {roundChip(1, "Triangle")}
            {roundChip(2, "Same slope")}
            {roundChip(3, "Controls")}
            {matcher && roundChip(4, "Matcher")}
            <div style={{ flex: 1 }} />
            <div data-testid="equation" style={{
              padding: "7px 18px", borderRadius: 12, background: "#fff", border: `1.5px solid ${PL.cardEdge}`,
              fontSize: 17, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
            }}>
              {phase.round === 4
                ? <>Round 4 · {matcher?.unit}s and dollars</>
                : <>{phase.round === 3 && (line.m !== plan.m || line.b !== plan.b) ? "Your line" : config.plan.label} · y = <span style={{ color: PL.m }}>{line.m}</span>x + <span style={{ color: PL.b }}>{line.b}</span></>}
            </div>
          </div>

          {/* graph panel (rounds 1-3); round 4 swaps it for the story spotlight,
              so two relationships and two time units never share one screen */}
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


            {/* round 3: ghost (the challenge's start) under the live line */}
            {phase.round === 3 && (line.m !== challengeStart.m || line.b !== challengeStart.b) && (
              <g>
                <LinePath l={challengeStart} w={window_} color={PL.ghost} width={3} dash="7 6" />
                <line x1={236} y1={88} x2={264} y2={88} stroke={PL.ghost} strokeWidth={3} strokeDasharray="7 6" />
                <text x={270} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>before</text>
                <line x1={330} y1={88} x2={358} y2={88} stroke={PL.line} strokeWidth={3.5} />
                <text x={364} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>now</text>
              </g>
            )}
            <LinePath l={phase.round >= 3 ? line : plan} w={window_} color={PL.line} />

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
              {phase.round === 3 ? `Round 3 · Challenge ${Math.min(ci + 1, challenges.length)} of ${challenges.length}` : `Round ${phase.round} of ${matcher ? 4 : 3}`}
            </div>
            <div data-testid="task-text" style={{ fontSize: 20, fontWeight: 800, color: PL.ink, marginTop: 6, lineHeight: 1.3 }}>
              {phase.round === 1 && "Pick two points on Plan A's line."}
              {phase.round === 2 && "A different pair, same line."}
              {phase.round === 3 && challenge.text}
              {phase.round === 4 && (phase.sub === "clue" ? "Which clue PROVES your match?" : "One story, four faces. Build the matching set.")}
            </div>
          </Card>

          {/* interaction zone */}
          <div style={{ position: "absolute", left: 488, top: 192, width: 688, height: 404 }}>

            {/* R1 predict */}
            {phase.round === 1 && phase.sub === "predict" && pair1 && (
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
            {phase.round === 1 && phase.sub === "reveal" && pair1 && (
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
            {phase.round === 2 && phase.sub === "predict" && (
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
            {phase.round === 2 && phase.sub === "reveal" && pair1 && pair2 && (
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
            {phase.round === 3 && phase.sub === "predict" && (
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
            {phase.round === 3 && (phase.sub === "play" || phase.sub === "done") && (
              <>
                <div style={{ display: "flex", gap: 16 }}>
                  {([
                    { key: "m" as const, glyph: M_GLYPH, color: PL.m, soft: PL.mSoft, value: line.m, sub: "dollars per month", lo: M_RANGE.min, hi: M_RANGE.max },
                    { key: "b" as const, glyph: B_GLYPH, color: PL.b, soft: PL.bSoft, value: line.b, sub: "dollars at the start", lo: B_RANGE.min, hi: B_RANGE.max },
                  ]).map((c) => (
                    <div key={c.key} style={{
                      flex: 1, background: PL.panel, border: `2px solid ${c.color}`, borderRadius: 16,
                      padding: "12px 16px", boxShadow: "0 3px 14px rgba(30,41,59,0.06)",
                    }}>
                      <div style={{ fontSize: 14, fontWeight: 900, color: c.color }}>{c.glyph} {c.key}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 6 }}>
                        <Pill testId={`${c.key}-minus`} disabled={phase.sub === "done" || c.value <= c.lo} onClick={() => bump(c.key, -1)}>−</Pill>
                        <div data-testid={`${c.key}-value`} style={{ fontSize: 32, fontWeight: 900, color: PL.ink, minWidth: 64, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{c.value}</div>
                        <Pill testId={`${c.key}-plus`} disabled={phase.sub === "done" || c.value >= c.hi} onClick={() => bump(c.key, 1)}>+</Pill>
                      </div>
                      <div style={{ fontSize: 13, color: PL.inkSoft, marginTop: 4 }}>{c.sub}</div>
                    </div>
                  ))}
                </div>

                {/* the live table: the same line, month by month — m IS the step */}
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

                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
                  {phase.sub === "play" && <Pill tone="line" big testId="check" onClick={check}>Check the line ✓</Pill>}
                  {phase.sub === "done" && !won && <Pill tone="good" big testId="finish" onClick={solve}>Finish the Lab ✓</Pill>}
                  {won && <div style={{ fontSize: 17, fontWeight: 900, color: PL.good }}>Lab complete ✓</div>}
                  <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkSoft, fontVariantNumeric: "tabular-nums" }}>{equationOf(line)}</div>
                </div>

                {/* challenge progress */}
                <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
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
            {phase.round === 4 && phase.sub === "match" && cards && matcher && (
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
                {(["table", "graph", "equation"] as const).map((cat) => (
                  <div key={cat} style={{ display: "flex", alignItems: "stretch", gap: 10, marginBottom: 8 }}>
                    <div style={{ width: 86, display: "flex", alignItems: "center", fontSize: 13, fontWeight: 900, color: PL.inkSoft, textTransform: "uppercase" }}>{cat}</div>
                    {cards[cat].map((cand, i) => {
                      const chosen = sel[cat] === i;
                      return (
                        <button key={i} type="button" data-testid={`${cat}-${i}`}
                          onClick={() => setSel((sl) => ({ ...sl, [cat]: i }))}
                          style={{
                            flex: 1, minHeight: 92, borderRadius: 14, cursor: "pointer",
                            background: chosen ? PL.lineSoft : PL.panel,
                            border: `2.5px solid ${chosen ? PL.line : PL.cardEdge}`,
                            display: "flex", alignItems: "center", justifyContent: "center", padding: 8,
                          }}>
                          {cat === "equation" && (
                            <span style={{ fontSize: 21, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>{String(cand.v)}</span>
                          )}
                          {cat === "table" && (
                            <table style={{ borderCollapse: "collapse", fontSize: 14.5, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
                              <tbody>
                                <tr>
                                  <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12 }}>{matcher.unit}s</td>
                                  {(cand.v as string[][]).map((r) => <td key={r[0]} style={{ padding: "2px 10px", borderLeft: `1px solid ${PL.cardEdge}` }}>{r[0]}</td>)}
                                </tr>
                                <tr>
                                  <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12 }}>saved</td>
                                  {(cand.v as string[][]).map((r) => <td key={r[0]} style={{ padding: "2px 10px", borderLeft: `1px solid ${PL.cardEdge}`, borderTop: `1px solid ${PL.cardEdge}` }}>{r[1]}</td>)}
                                </tr>
                              </tbody>
                            </table>
                          )}
                          {cat === "graph" && (() => {
                            const g = cand.v as { m: number; b: number };
                            const gw = 132, gh = 72, pad = 10;
                            const yMax = matcher.b + matcher.m * 3 + 2;
                            const gpy = (y: number) => gh - pad - (y / yMax) * (gh - 2 * pad);
                            const gpx = (x: number) => pad + (x / 3) * (gw - 2 * pad);
                            const y0 = Math.max(0, Math.min(yMax, g.b)), y3 = Math.max(0, Math.min(yMax, g.m * 3 + g.b));
                            return (
                              <svg viewBox={`0 0 ${gw} ${gh}`} width={gw} height={gh} role="img" aria-label={`candidate graph ${i + 1}`}>
                                <line x1={pad} y1={gh - pad} x2={gw - pad} y2={gh - pad} stroke={PL.axis} strokeWidth={1.2} />
                                <line x1={pad} y1={pad} x2={pad} y2={gh - pad} stroke={PL.axis} strokeWidth={1.2} />
                                <line x1={gpx(0)} y1={gpy(y0)} x2={gpx(g.m > 0 ? 3 : (g.b - y3) / -g.m > 3 ? 3 : (g.b) / -g.m)} y2={gpy(g.m > 0 ? y3 : 0)} stroke={PL.line} strokeWidth={2.6} strokeLinecap="round" />
                                <circle cx={gpx(0)} cy={gpy(y0)} r={3.5} fill="#fff" stroke={PL.ink} strokeWidth={1.8} />
                              </svg>
                            );
                          })()}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </>
            )}

            {/* R4 · the proving clue */}
            {phase.round === 4 && (phase.sub === "clue" || phase.sub === "done") && (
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

          {/* coach strip: one voice, evidence only */}
          <div data-testid="coach" style={{
            position: "absolute", left: 488, bottom: 16, width: 688, minHeight: 84,
            background: coach.tone === "good" ? PL.goodSoft : coach.tone === "nudge" ? "#fef9c3" : "#fff",
            border: `1.5px solid ${coach.tone === "good" ? PL.good : coach.tone === "nudge" ? "#eab308" : PL.cardEdge}`,
            borderRadius: 16, padding: "14px 18px", boxSizing: "border-box",
            fontSize: 15.5, fontWeight: 700, color: PL.ink, lineHeight: 1.45,
            display: "flex", alignItems: "center",
          }}>
            {coach.text}
          </div>
        </div>
      </div>
    );
  },
);
