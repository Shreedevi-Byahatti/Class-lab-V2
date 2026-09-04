/**
 * LinearStage — the G8 "Two Plans, One Choice" boards.
 *
 * THE LADDER GRAMMAR: boards carry the learning, one scene per board step
 * (the way Bridge teaches fractions plank by plank). Five scenes:
 *
 *   "rate"     — Plan A appears month by month under the child's finger: tap
 *                the next month, the point lands, the table fills, the +$2
 *                step announces itself. Then the fee toggle slides the whole
 *                line: SAME RATE, DIFFERENT START, answered by the child.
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
 * unmount. Fixed 1200x720 design space scaled uniformly; equal-axis windows.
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
@keyframes lab-steam { 0% { transform: translateY(0) scaleX(1); opacity: 0 } 25% { opacity: .5 } 100% { transform: translateY(-26px) scaleX(1.6); opacity: 0 } }
@keyframes lab-flutter { 0%,100% { transform: rotate(-2deg) } 50% { transform: rotate(2.5deg) } }
`;

/* ── the Evidence Wall (docs/g8-linear-canvas-direction.md) ────────────────
 * One place, back to front: a framed corkboard fills the canvas (everything
 * the child touches is PINNED to it), a brass lamp reaches in from the top-
 * left and breathes a warm pool over the work, a string of fairy lights sags
 * across the top and stays DATA-BOUND (segments light per completed round),
 * red evidence yarn runs pin-to-pin behind the cards, and a walnut desk edge
 * closes the bottom with a steaming mug, pens and a calculator. Ria stands
 * at the desk. Same room as the onboarding art (lamp, dusk, fairy lights). */
function DeskWorld({ progress, celebrate, tidy }: { progress: number; celebrate: boolean; tidy?: boolean }) {
  const BULBS = 15;
  const perSeg = BULBS / 3;
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* cork, edge to edge, framed by the wrapper's dark wood bleed */}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${PL.corkLight} 0%, ${PL.cork} 38%, ${PL.corkDark} 100%)` }} />
      <svg width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`} style={{ position: "absolute", inset: 0 }}>
        {/* cork grain: soft blotches in two tones + old pin holes */}
        {[[90, 180, 46], [300, 520, 60], [620, 120, 52], [860, 400, 70], [1080, 210, 44], [180, 600, 56], [980, 620, 50], [520, 660, 40], [720, 300, 38], [60, 400, 34]].map(([x, y, r], i) => (
          <ellipse key={`k${i}`} cx={x} cy={y} rx={r} ry={r * 0.62} fill={i % 2 ? PL.corkDark : PL.corkLight} opacity={0.26} />
        ))}
        {[[240, 90, 3], [430, 300, 2.5], [700, 560, 3], [1120, 480, 2.5], [160, 340, 2], [900, 150, 2.5], [560, 210, 2], [1040, 660, 2]].map(([x, y, r], i) => (
          <circle key={`h${i}`} cx={x} cy={y} r={r} fill={PL.deskDark} opacity={0.2} />
        ))}
        {/* red evidence yarn: one sagging run tying the graph sheet's corner
            pin to the task card's pin, through a cork pin under the lamp */}
        <path d="M 452 74 Q 520 96 596 46 Q 716 84 832 60" fill="none" stroke={PL.yarn} strokeWidth={2.4} opacity={0.8} />
        <g>
          <circle cx={596} cy={46} r={5.5} fill={PL.pinRed} />
          <circle cx={594.5} cy={44.5} r={1.8} fill="#fff" opacity={0.65} />
        </g>
      </svg>
      {/* fairy lights: DATA-BOUND — one segment of bulbs lights per completed
          round; celebrate = the whole string chases */}
      <svg width={DESIGN_W} height={64} viewBox={`0 0 ${DESIGN_W} 64`} style={{ position: "absolute", top: 0, left: 0 }}>
        <path d={`M 0 10 Q ${DESIGN_W / 4} 26 ${DESIGN_W / 2} 12 T ${DESIGN_W} 14`} fill="none" stroke="#6d4a26" strokeWidth={1.8} />
        {Array.from({ length: BULBS }, (_, i) => {
          const x = ((i + 0.5) / BULBS) * DESIGN_W;
          const t = (i + 0.5) / BULBS;
          const y = t < 0.5 ? 10 + 26 * Math.sin(Math.PI * t * 2) * 0.5 + 4 : 13 + 10 * Math.sin(Math.PI * (t - 0.5) * 2) * 0.5;
          const lit = celebrate || i < progress * perSeg;
          return (
            <circle key={i} cx={x} cy={y + 8} r={lit ? 5 : 3.8}
              fill={lit ? PL.lamp : "#8a6c46"}
              style={lit
                ? { animation: `lab-twinkle ${celebrate ? 0.9 + (i % 3) * 0.25 : 2 + (i % 3) * 0.7}s ease-in-out ${i * (celebrate ? 0.07 : 0.21)}s infinite`, filter: `drop-shadow(0 0 6px ${PL.lamp})` }
                : { animation: `lab-breath ${3 + (i % 4) * 0.8}s ease-in-out ${i * 0.3}s infinite` }} />
          );
        })}
      </svg>
      {/* a clamp lamp on the board's top edge (the onboarding art's lamp),
          head over the centre, pool washing the work below */}
      <svg width={200} height={64} viewBox="0 0 200 64" style={{ position: "absolute", left: 560, top: 0 }}>
        <rect x={90} y={0} width={32} height={8} rx={3} fill="#57402a" />
        <line x1={106} y1={6} x2={106} y2={26} stroke="#6b5136" strokeWidth={6} strokeLinecap="round" />
        <path d="M 86 24 L 126 24 L 120 50 L 92 50 Z" fill="#8a6a44" stroke="#57402a" strokeWidth={2.5} strokeLinejoin="round" />
        <ellipse cx={106} cy={50} rx={17} ry={6} fill={PL.lamp} opacity={0.95} style={{ animation: "lab-glow 4s ease-in-out infinite" }} />
      </svg>
      {/* the lamp's pool: a warm breathing wash over the middle of the board */}
      <div style={{ position: "absolute", left: 330, top: -40, width: 740, height: 520, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,110,0.16), transparent 66%)", animation: "lab-glow 5.5s ease-in-out infinite" }} />
      {/* dusk vignette: it is evening outside the lamp's reach */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(120% 110% at 30% 20%, transparent 55%, rgba(43,36,58,0.18) 100%)" }} />
      {/* the desk edge closes the bottom: lit top edge + grain */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 40, background: `linear-gradient(180deg, ${PL.desk} 0%, ${PL.deskDark} 100%)`, borderTop: "3px solid #c99a5e" }} />
      <svg width={DESIGN_W} height={40} viewBox={`0 0 ${DESIGN_W} 40`} style={{ position: "absolute", bottom: 0, left: 0, opacity: 0.5 }}>
        {[[40, 9, 220], [420, 20, 300], [820, 12, 260], [660, 30, 180], [1060, 24, 120]].map(([x, y, w], i) => (
          <path key={i} d={`M ${x} ${y} q ${w / 2} ${i % 2 ? 3 : -3} ${w} 0`} fill="none" stroke={PL.deskDark} strokeWidth={1.6} />
        ))}
      </svg>
      {/* desk props, far right where no card ever lands: calculator, mug
          (steaming), two pens */}
      <svg width={210} height={104} viewBox="0 0 210 104" style={{ position: "absolute", right: 2, bottom: 26 }}>
        <rect x={8} y={44} width={52} height={54} rx={5} fill="#e9e2d2" stroke="#b8a884" strokeWidth={2} />
        <rect x={14} y={50} width={40} height={12} rx={2} fill="#9db4ad" />
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
          <rect key={`${r}${c}`} x={15 + c * 13.5} y={67 + r * 10.5} width={10} height={7.5} rx={1.6} fill="#cfc4ae" />
        )))}
        <path d="M 92 58 h 40 v 32 a 9 9 0 0 1 -9 9 h -22 a 9 9 0 0 1 -9 -9 Z" fill="#b6543f" stroke="#8f3f2f" strokeWidth={2.4} />
        <path d="M 132 64 q 15 5 0 19" fill="none" stroke="#8f3f2f" strokeWidth={3.4} />
        <path d="M 103 52 q 3 -9 0 -16" fill="none" stroke="#e9e2d2" strokeWidth={2.6} strokeLinecap="round" style={{ animation: "lab-steam 2.8s ease-out infinite" }} />
        <path d="M 116 54 q 3 -9 0 -16" fill="none" stroke="#e9e2d2" strokeWidth={2.6} strokeLinecap="round" style={{ animation: "lab-steam 3.4s ease-out 0.9s infinite" }} />
        <line x1={152} y1={96} x2={196} y2={78} stroke={PL.pin} strokeWidth={4.5} strokeLinecap="round" />
        <line x1={158} y1={99} x2={200} y2={90} stroke={PL.m} strokeWidth={4.5} strokeLinecap="round" />
      </svg>
      {/* pinned ephemera in the cork's open pocket — behind the cards, so a
          growing sheet simply covers them (paper over paper). The matcher's
          card grid HALF-covers this pocket, and half-poking corners read as
          glitches, so busy scenes pass tidy and the pocket clears. */}
      {!tidy && <>
      <div style={{ position: "absolute", left: 962, top: 292, width: 118, height: 150, background: PL.paper, border: `1px solid ${PL.paperEdge}`, boxShadow: PL.paperShadow, transform: "rotate(4deg)" }}>
        <div style={{ position: "absolute", left: 8, top: 8, right: 8, height: 108, background: "#efe4cf", overflow: "hidden", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ transform: "scale(0.78)", transformOrigin: "bottom center", marginBottom: -6 }}>
            <Ria pose="happy" />
          </div>
        </div>
        <div style={{ position: "absolute", bottom: 4, left: 0, right: 0, textAlign: "center", fontSize: 13, fontWeight: 800, color: PL.inkSoft }}>Ria 🤙</div>
        <div style={{ position: "absolute", left: 44, top: -7, width: 30, height: 15, background: "rgba(255,240,180,0.85)", transform: "rotate(-4deg)", transformOrigin: "top center", animation: "lab-flutter 5s ease-in-out infinite" }} />
      </div>
      <div style={{ position: "absolute", left: 940, top: 468, padding: "8px 14px", background: PL.tag, border: `1.5px dashed ${PL.tagEdge}`, borderRadius: 6, transform: "rotate(-3deg)", boxShadow: PL.paperShadow, fontSize: 13, fontWeight: 900, color: PL.inkSoft, letterSpacing: 1 }}>
        CASE: TWO PLANS
      </div>
      <div style={{ position: "absolute", left: 742, top: 402, width: 128, height: 118, background: "#fff3a8", boxShadow: "0 5px 12px rgba(61,42,20,0.28)", transform: "rotate(2deg)", padding: "12px 10px", boxSizing: "border-box" }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: "#7a6215", lineHeight: 1.4, fontStyle: "italic" }}>y = mx + b<br />▲ then ●</div>
        <div style={{ position: "absolute", left: 50, top: -6, width: 12, height: 12, borderRadius: "50%", background: PL.pinRed, boxShadow: "0 2px 3px rgba(61,42,20,0.4)" }} />
      </div>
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

function Ria({ pose, glow }: { pose: "idle" | "happy" | "think" | "cheer"; glow?: boolean }) {
  const HOODIE = "#d9a13b", HOODIE_DARK = "#b9832a", SKIN = "#e8b48c", HAIR = "#3a2a20";
  return (
    <svg width={108} height={140} viewBox="0 0 86 116" role="img" aria-label="Ria, your cousin"
         style={{ animation: `lab-bob ${pose === "cheer" ? 1.4 : 3.2}s ease-in-out infinite` }}>
      {/* grounded: a soft shadow under her */}
      <ellipse cx={43} cy={112} rx={26} ry={4} fill="rgba(58,35,18,0.18)" />
      <path d="M 16 112 C 14 78 22 62 43 62 C 64 62 72 78 70 112 Z" fill={HOODIE} />
      <path d="M 26 70 C 30 62 56 62 60 70 C 56 76 30 76 26 70 Z" fill={HOODIE_DARK} />
      <line x1={38} y1={72} x2={37} y2={86} stroke="#f4e6c8" strokeWidth={2} strokeLinecap="round" />
      <line x1={48} y1={72} x2={49} y2={86} stroke="#f4e6c8" strokeWidth={2} strokeLinecap="round" />
      {/* cheer: the free arm goes up */}
      {pose === "cheer" && (
        <path d="M 22 78 C 14 66 10 54 12 44" fill="none" stroke={HOODIE} strokeWidth={9} strokeLinecap="round" />
      )}
      <g transform={pose === "cheer" ? "rotate(-26 68 96) translate(0 -14)" : undefined}>
        <rect x={60} y={84} width={16} height={24} rx={3} fill="#1e293b" transform="rotate(8 68 96)" />
        <rect x={62.5} y={87} width={11} height={18} rx={1.5}
              fill={glow ? "url(#riaPhoneGlow)" : "#f8fafc"} transform="rotate(8 68 96)"
              style={glow ? { filter: "drop-shadow(0 0 7px #ffd66e)" } : undefined} />
      </g>
      {glow && (
        <defs>
          <linearGradient id="riaPhoneGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#0e9488" />
          </linearGradient>
        </defs>
      )}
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
        {/* a blink every few seconds keeps her alive at rest */}
        <g style={{ animation: "lab-blink 4.6s linear infinite" }}>
          <rect x={31} y={34} width={10} height={8} rx={3} fill={SKIN} />
          <rect x={45} y={34} width={10} height={8} rx={3} fill={SKIN} />
        </g>
      </g>)}
      {pose === "cheer" && (<g>
        <path d="M 33 37 Q 36 33 39 37" fill="none" stroke={HAIR} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M 47 37 Q 50 33 53 37" fill="none" stroke={HAIR} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M 34 46 Q 43 57 52 46" fill="none" stroke="#a9552f" strokeWidth={2.8} strokeLinecap="round" />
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

/** A sheet PINNED to the cork: warm paper, one pushpin, a real shadow. */
function Card(props: { x: number; y: number; w: number; h?: number; children: React.ReactNode; tint?: string }) {
  const { x, y, w, h, children, tint } = props;
  return (
    <div style={{
      position: "absolute", left: x, top: y, width: w, height: h,
      background: PL.paper, border: `1.5px solid ${tint ?? PL.paperEdge}`, borderRadius: 10,
      boxShadow: PL.paperShadow, padding: "14px 18px", boxSizing: "border-box",
    }}>
      <div aria-hidden style={{ position: "absolute", left: "50%", top: -6, transform: "translateX(-50%)" }}>
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: tint ?? PL.pin, boxShadow: "0 2px 3px rgba(61,42,20,0.4), inset -2px -2px 3px rgba(0,0,0,0.25)" }} />
      </div>
      {children}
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
  const xStep = 2, yStep = (w.y1 - w.y0) <= 26 ? 4 : (w.y1 - w.y0) <= 36 ? 5 : 10;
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

function LinePath({ l, w, color, width = 3.5, dash, upTo }: { l: Line; w: Window; color: string; width?: number; dash?: string; upTo?: number }) {
  const seg = visibleSegment(l, w);
  if (!seg) return null;
  const xb = upTo != null ? Math.min(seg.xb, upTo) : seg.xb;
  if (xb <= seg.xa) return null;
  const a = toPx(w, seg.xa, seg.ya), b = toPx(w, xb, yAt(l, xb));
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />;
}

/** A draggable grab-point: big hit area, ring, pulse until first use. */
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

type Phase =
  /* rate */     | { k: "r-predict" } | { k: "r-steps" } | { k: "r-lock" } | { k: "r-toggle" } | { k: "r-ask" }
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
    const [coach, setCoach] = useState<{ text: string; tone: "info" | "good" | "nudge" }>({
      text: config.orderText ?? "Ready when you are.", tone: "info",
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
    /* triangle scene: widths only count when a drag is RELEASED at them
       (one long pull must not defeat the gate) */
    const [tri, setTri] = useState<[number, number]>([2, 3]);
    const [widths, setWidths] = useState<number[]>([1]);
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

    const WIN_LINE: Record<string, string> = {
      rate: `That is the whole secret of Plan A: it starts at $${plan.b} and rises $${plan.m} every single month.`,
      triangle: `Any triangle on this line says the same thing: $${plan.m} per month. Slope belongs to the line.`,
      handles: `${M_GLYPH} tilt changes the rate. ${B_GLYPH} start slides the line. They never do each other's jobs.`,
      matcher: "One story, four faces: the words, the table, the graph and the equation all agree.",
      build: target ? `That is ${target.label} exactly: $${target.m} each month from $${target.b}. Now I have both models. Thank you!` : "Built.",
    };

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      setCelebrating(true);
      sReach();
      playOrderComplete();
      /* the rate scene's fee answer already owns the coach line; every other
         scene gets the win line here */
      if (scene !== "rate") setCoach({ text: WIN_LINE[scene] ?? "Done.", tone: "good" });
      setPhase({ k: "done" });
      winTimer.current = setTimeout(flushWin, 2000);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flushWin, scene, plan.b, plan.m]);

    const reset = useCallback(() => {
      wonRef.current = false;
      winFlushed.current = false;
      if (winTimer.current) { clearTimeout(winTimer.current); winTimer.current = null; }
      setWon(false); setCelebrating(false);
      setPhase(START_PHASE[scene] ?? { k: "done" });
      setLine(plan); setChallengeStart(plan);
      setStepped(0); setFee(true); setToggles(0);
      setPredicted(null); setCoachNonce(0);
      setTri([2, 3]); setWidths([1]);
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
      : scene === "rate" ? (phase.k === "r-predict" ? 0 : phase.k === "r-steps" ? 1 : 2)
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
        setCoach(scene === "build"
          ? { text: `That is ${target?.label ?? "it"}. Send it. ✓`, tone: "good" }
          : { text: "There it is. Lock it in. ✓", tone: "good" });
      }
      passWas.current = passNow;
    }, [passNow, scene, target?.label]);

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
              ? `Not yet. ${target.label} charges $${target.m} each month and starts at $${target.b}.`
              : wrongM
                ? `The start is right. ${target.label} charges $${target.m} each month; the tilt is at ${line.m}.`
                : `The rate is right. ${target.label} starts at $${target.b}; the start is at ${line.b}.`,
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
      setPhase({ k: "m-clue" });
      setCoach({ text: "The set of four holds. One question left: what PROVES it?", tone: "good" });
    };

    /* the live representations: table + Ria's bill */
    const liveTable = (l: Line, upTo?: number) => (
      <div data-testid="live-table" style={{ marginTop: 14, background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, borderRadius: 10, boxShadow: PL.paperShadow, padding: "10px 14px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 14.5, fontWeight: 800, color: PL.ink, fontVariantNumeric: "tabular-nums" }}>
          <tbody>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>months</td>
              {[0, 1, 2, 3, 4].map((x) => <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, textAlign: "right" }}>{x}</td>)}
            </tr>
            <tr>
              <td style={{ padding: "2px 10px", color: PL.inkSoft, fontSize: 12, fontWeight: 900 }}>y ($)</td>
              {[0, 1, 2, 3, 4].map((x) => (
                <td key={x} style={{ padding: "2px 12px", borderLeft: `1px solid ${PL.cardEdge}`, borderTop: `1px solid ${PL.cardEdge}`, textAlign: "right", color: upTo != null && x > upTo ? PL.inkFaint : PL.ink }}>
                  {upTo != null && x > upTo ? "?" : yAt(l, x)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div>
          {(upTo == null || upTo >= 3) && (
            <div style={{ fontSize: 13.5, fontWeight: 800, color: PL.m }}>step: {l.m >= 0 ? "+" : ""}{l.m} each month</div>
          )}
          <div data-testid="bill" style={{ fontSize: 13.5, fontWeight: 800, color: PL.b, marginTop: 2 }}>
            {l.m < 0 ? `at month 12: $${yAt(l, 12)}` : `a whole year: ${upTo != null && upTo < 12 ? "?" : `$${yAt(l, 12)}`}`}
          </div>
        </div>
      </div>
    );

    /* ambient: the calm desk for teach steps' empty rail */
    if (scene === "ambient") {
      return (
        <div ref={outerRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: PL.frame }}>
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

    const TASK: Record<string, string> = {
      rate: phase.k === "r-predict" ? "Month 0 costs $10. What happens next?"
        : phase.k === "r-steps" || phase.k === "r-lock" ? "Tap the next month. Watch the table."
        : "Now the fee. Watch what it can and cannot do.",
      triangle: phase.k === "t-cmp-predict" || phase.k === "t-cmp-reveal" ? "Two new lines. Which has the greater slope?"
        : "Stretch the triangle. Watch rise ÷ run.",
      handles: challenge?.text ?? "",
      matcher: phase.k === "m-clue" ? "Which clue PROVES your match?" : "One story, four faces. Build the matching set.",
      build: config.orderText ?? `Drag the line until it IS ${target?.label ?? "the target"}.`,
    };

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
        overflow: "hidden", touchAction: "none", userSelect: "none", background: PL.frame,
      }}>
        <style>{KEYFRAMES}</style>
        <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden", fontFamily: "inherit" }}>
          <DeskWorld progress={progress} celebrate={celebrating} tidy={scene === "matcher"} />
          {celebrating && <Confetti />}
          {won && (
            <div style={{
              position: "absolute", left: 80, top: 108, zIndex: 5, transform: "rotate(-4deg)",
              background: PL.good, color: "#fff", borderRadius: 10, padding: "9px 20px",
              fontSize: 16, fontWeight: 900, letterSpacing: 0.5,
              border: "2.5px dashed rgba(255,255,255,0.65)",
              boxShadow: "0 4px 16px rgba(22,163,74,0.45), 0 0 0 4px rgba(22,163,74,0.9)",
            }}>
              {scene === "rate" ? "Plan A, cracked ✓" : scene === "triangle" ? "Slope, proven ✓"
                : scene === "handles" ? "Four for four ✓" : scene === "matcher" ? "The set holds ✓" : "Sent to Ria ✓"}
            </div>
          )}

          {/* top strip: scene name + live equation */}
          <div style={{ position: "absolute", left: 24, top: 22, right: 24, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ padding: "6px 16px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: PL.line, color: "#fff" }}>
              {scene === "rate" ? "Watch it change" : scene === "triangle" ? "The triangle" : scene === "handles" ? "The handles" : scene === "matcher" ? "The matcher" : `Build ${target?.label ?? ""}`}
            </div>
            {scene === "handles" && (
              <div style={{ display: "flex", gap: 8 }}>
                {challenges.map((c, i) => {
                  const doneN = phase.k === "done" ? challenges.length : ci;
                  const state = i < doneN ? "done" : i === ci && phase.k !== "done" ? "now" : "todo";
                  const CHIP_WORD: Record<string, string> = { steeper: "Steeper", shift: "Slide", falling: "Falling", flat: "Flat" };
                  return (
                    <div key={c.id} style={{
                      padding: "5px 12px", borderRadius: 999, fontSize: 12.5, fontWeight: 800,
                      background: state === "done" ? PL.goodSoft : state === "now" ? PL.lineSoft : PL.paper,
                      color: state === "done" ? PL.good : state === "now" ? PL.line : PL.inkFaint,
                      border: `1.5px solid ${state === "done" ? PL.good : state === "now" ? PL.line : PL.cardEdge}`,
                    }}>{state === "done" ? "✓ " : ""}{CHIP_WORD[c.id]}</div>
                  );
                })}
              </div>
            )}
            <div style={{ flex: 1 }} />
            <div data-testid="equation" style={{
              padding: "7px 18px 7px 26px", borderRadius: 8, background: PL.tag, border: `1.5px solid ${PL.tagEdge}`,
              fontSize: 17, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
              boxShadow: "0 3px 8px rgba(61,42,20,0.25)", position: "relative",
            }}>
              <span aria-hidden style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", width: 8, height: 8, borderRadius: "50%", background: "transparent", border: `2px solid ${PL.tagEdge}` }} />
              {scene === "matcher"
                ? <>{matcher?.unit}s and dollars</>
                : scene === "rate" && phase.k !== "r-toggle" && phase.k !== "r-ask" && phase.k !== "done"
                  ? <>{config.plan.label} · month by month</>
                  : <>{(scene === "handles" || scene === "build") && (line.m !== plan.m || line.b !== plan.b) ? "Your line" : (scene === "rate" && !fee) ? "No fee" : config.plan.label} · y = <span style={{ color: PL.m }}>{scene === "rate" && !fee ? plan.m : line.m}</span>x + <span style={{ color: PL.b }}>{scene === "rate" && !fee ? 0 : line.b}</span></>}
            </div>
          </div>

          {/* graph panel; the matcher swaps it for the story spotlight */}
          <div style={{
            position: "absolute", left: 24, top: 64, width: 440, height: 644,
            background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, borderRadius: 8,
            boxShadow: PL.paperShadow,
          }}>
            {/* the sheet is PINNED to the cork: four corner pushpins */}
            {[[10, 10], [430, 10], [10, 634], [430, 634]].map(([px, py], i) => (
              <div aria-hidden key={i} style={{ position: "absolute", left: px - 6, top: py - 6, width: 12, height: 12, borderRadius: "50%", background: i % 2 ? PL.pinRed : PL.pin, boxShadow: "0 2px 3px rgba(61,42,20,0.4), inset -2px -2px 3px rgba(0,0,0,0.25)" }} />
            ))}
          </div>
          {scene === "matcher" && matcher && (
            <div style={{ position: "absolute", left: 24, top: 64, width: 440, height: 644, borderRadius: 8, background: PL.paper, border: `1.5px solid ${PL.paperEdge}`, boxShadow: PL.paperShadow, zIndex: 2, padding: "28px 26px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.6, color: PL.line }}>
                {config.matcher2 ? `STORY ${mRound} OF 2` : "A NEW STORY"}
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: PL.ink, lineHeight: 1.35 }}>{matcher.story}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: PL.inkSoft, lineHeight: 1.5 }}>
                x counts {matcher.unit}s. y is the dollars saved.
              </div>
              <div style={{ marginTop: 8, background: PL.card, border: `1.5px solid ${PL.cardEdge}`, borderRadius: 14, padding: "14px 16px", fontSize: 14.5, fontWeight: 700, color: PL.inkSoft, lineHeight: 1.55 }}>
                One story can be told four ways: words, a table, a graph and an equation.
                Find the table, the graph and the equation that tell THIS story.
              </div>
            </div>
          )}

          {/* THE SIMULATION SURFACE */}
          <svg ref={svgRef} width={DESIGN_W} height={DESIGN_H} viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`}
               style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
               onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={endDrag}
               role="img" aria-label={`Graph of ${config.plan.label}`}>
            <Grid w={window_} />
            <text x={130} y={92} fontSize={13} fontWeight={800} fill={PL.inkSoft}>Cost ($)</text>
            <text x={(130 + 382) / 2} y={700} textAnchor="middle" fontSize={13} fontWeight={800} fill={PL.inkSoft}>Months</text>

            {/* ghost + legend on the handles scene only: in "build" the ghost is
                Plan A, and Plan A crossing the finished Plan B is the one picture
                this lesson must never draw (the (4, $18) leak) */}
            {scene === "handles" && (line.m !== challengeStart.m || line.b !== challengeStart.b) && (
              <g>
                <LinePath l={challengeStart} w={window_} color={PL.ghost} width={3} dash="7 6" />
                <line x1={236} y1={88} x2={264} y2={88} stroke={PL.ghost} strokeWidth={3} strokeDasharray="7 6" />
                <text x={270} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>before</text>
                <line x1={330} y1={88} x2={358} y2={88} stroke={PL.line} strokeWidth={3.5} />
                <text x={364} y={92} fontSize={12} fontWeight={800} fill={PL.inkSoft}>now</text>
              </g>
            )}

            {/* rate: the line GROWS with the child's taps, then the toggle slides it */}
            {scene === "rate" && (phase.k === "r-predict" || phase.k === "r-steps" || phase.k === "r-lock") && (
              <g>
                <LinePath l={plan} w={window_} color={PL.line} width={4} upTo={stepped} />
                {Array.from({ length: stepped + 1 }, (_, mth) => {
                  const p = toPx(window_, mth, yAt(plan, mth));
                  return <circle key={mth} cx={p.x} cy={p.y} r={6} fill={PL.line} stroke="#fff" strokeWidth={2} />;
                })}
                {/* the NEXT month pulses, waiting for the tap */}
                {phase.k === "r-steps" && stepped < 11 && (() => {
                  const nxt = stepped + 1;
                  const p = toPx(window_, nxt, yAt(plan, nxt));
                  return (
                    <g data-testid={`month-${nxt}`} style={{ pointerEvents: "auto", cursor: "pointer" }}
                       onClick={() => {
                         sTick();
                         const n = stepped + 1;
                         setStepped(n);
                         if (n === 1) setCoach({ text: `There it is: $12.${predicted && predicted !== "No way to tell yet" ? ` You said ${predicted}.` : ""} The table answered.`, tone: predicted === "$12" ? "good" : "info" });
                         else if (n >= 6) { playDing(); setPhase({ k: "r-lock" }); setCoach({ text: "Six months, six steps of exactly $2. Lock it in.", tone: "good" }); }
                         else if (n >= 2) setCoach({ text: `Up $2 again. That is ${n} months, ${n} steps of $2.`, tone: "info" });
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
                    slid up — the tilt visibly cannot change */}
                <LinePath l={{ m: plan.m, b: 0 }} w={window_} color={PL.tri1} width={2.6} dash={fee ? "6 5" : undefined} />
                <g style={{ transform: `translateY(${fee ? 0 : plan.b * window_.yScale}px)`, transition: "transform 500ms ease" }}>
                  <LinePath l={plan} w={window_} color={PL.line} width={4} />
                </g>
                <text x={378} y={toPx(window_, 11, yAt({ m: plan.m, b: 0 }, 11)).y + 18} textAnchor="end" fontSize={12} fontWeight={800} fill={PL.tri1}>y = {plan.m}x</text>
              </g>
            )}

            {/* triangle: the living triangle, then the compare pair */}
            {scene === "triangle" && !cmpMode && (
              <g>
                <LinePath l={plan} w={window_} color={PL.line} width={4} />
                {(true) && (
                  <g>
                    <path d={`M ${t1Pt.x} ${t1Pt.y} L ${triCorner.x} ${triCorner.y} L ${t2Pt.x} ${t2Pt.y} Z`} fill={PL.tri1Soft} fillOpacity={0.6} />
                    <line x1={t1Pt.x} y1={t1Pt.y} x2={triCorner.x} y2={triCorner.y} stroke={PL.tri1} strokeWidth={3.5} />
                    <line x1={triCorner.x} y1={triCorner.y} x2={t2Pt.x} y2={t2Pt.y} stroke={PL.tri1} strokeWidth={3.5} />
                    <text x={(t1Pt.x + triCorner.x) / 2} y={triCorner.y + 20} textAnchor="middle" fontSize={14} fontWeight={900} fill={PL.tri1}>run {run}</text>
                    <text x={triCorner.x + 10} y={(triCorner.y + t2Pt.y) / 2 + 4} fontSize={14} fontWeight={900} fill={PL.tri1}>rise ${rise}</text>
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
                    <text x={aStart.x + 6} y={aStart.y - 10} fontSize={13} fontWeight={900} fill={PL.tri1}>Line A</text>
                    <text x={bStart.x + 6} y={bStart.y + 20} fontSize={13} fontWeight={900} fill={PL.tri2}>Line B</text>
                  </g>);
                })()}
                {/* the unit triangles appear only with the verdict — drawn AWAY
                    from where the two lines cross, so the labels never collide */}
                {phase.k !== "t-cmp-predict" && ([compare.a, compare.b] as Line[]).map((l, i) => {
                  const x1 = i === 0 ? 1 : 9, x2 = x1 + 1;
                  const p1 = toPx(window_, x1, yAt(l, x1));
                  const p2 = toPx(window_, x2, yAt(l, x2));
                  const c = toPx(window_, x2, yAt(l, x1));
                  const col = i === 0 ? PL.tri1 : PL.tri2;
                  return (
                    <g key={i}>
                      <line x1={p1.x} y1={p1.y} x2={c.x} y2={c.y} stroke={col} strokeWidth={2.6} />
                      <line x1={c.x} y1={c.y} x2={p2.x} y2={p2.y} stroke={col} strokeWidth={2.6} />
                      <text x={c.x + 8} y={(c.y + p2.y) / 2 + 4} fontSize={12.5} fontWeight={900} fill={col} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>rise {yAt(l, x2) - yAt(l, x1)}</text>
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
                <Handle cx={startPt.x} cy={startPt.y} color={PL.b} label={`${B_GLYPH} start`}
                        onDown={beginDrag("start")} testId="handle-start"
                        pulse={!dragging && line.b === challengeStart.b && line.m === challengeStart.m}
                        disabled={!lineDragOn} />
                <Handle cx={tiltPt.x} cy={tiltPt.y} color={PL.m} label={`${M_GLYPH} tilt`}
                        onDown={beginDrag("tilt")} testId="handle-tilt"
                        pulse={!dragging && line.b === challengeStart.b && line.m === challengeStart.m}
                        disabled={!lineDragOn} />
              </g>
            )}
          </svg>

          {/* task card */}
          <Card x={488} y={64} w={688} h={104}>
            <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.6, color: PL.inkFaint, textTransform: "uppercase" }}>
              {scene === "handles" ? (phase.k === "done" ? "All four done ✓" : `Challenge ${Math.min(ci + 1, challenges.length)} of ${challenges.length}`) : scene === "rate" ? "Plan A, live" : scene === "triangle" ? "Slope, in your hands" : scene === "matcher" ? "Four faces" : "The last build"}
            </div>
            <div data-testid="task-text" style={{ fontSize: 20, fontWeight: 800, color: PL.ink, marginTop: 6, lineHeight: 1.3 }}>
              {TASK[scene]}
            </div>
          </Card>

          {/* interaction zone */}
          <div style={{ position: "absolute", left: 488, top: 184, width: 688, height: 392 }}>

            {/* RATE: predict → tap months → lock → toggle → answer */}
            {scene === "rate" && phase.k === "r-predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink, lineHeight: 1.4 }}>
                  The first point is planted: month 0 costs $10.<br />What will month 1 cost?
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {["$11", "$12", "$14", "No way to tell yet"].map((t, i) => (
                    <Pill key={t} testId={`r-predict-${i}`} onClick={() => {
                      setPredicted(t);
                      setPhase({ k: "r-steps" });
                      setCoach({ text: "Locked in. Tap month 1 and find out.", tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The table itself will answer.</div>
              </Card>
            )}
            {scene === "rate" && (phase.k === "r-steps" || phase.k === "r-lock") && (
              <>
                {liveTable(plan, phase.k === "r-lock" ? undefined : stepped)}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14, minHeight: 56 }}>
                  {phase.k === "r-lock"
                    ? <Pill tone="line" big testId="r-lock" onClick={() => {
                        playDing();
                        setPhase({ k: "r-toggle" });
                        setFee(true); setToggles(0);
                        setCoach({ text: "Now the $10 fee. Take it away and watch what changes, and what cannot.", tone: "info" });
                      }}>It rises $2 every month. Lock it in ✓</Pill>
                    : <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkFaint }}>tap the pulsing month on the graph</div>}
                </div>
              </>
            )}
            {scene === "rate" && (phase.k === "r-toggle" || phase.k === "r-ask" || phase.k === "done") && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 16.5, fontWeight: 800, color: PL.ink, lineHeight: 1.45 }}>
                  The green line is Plan A with NO fee: y = 2x.<br />The indigo line is the real Plan A.
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
                  {phase.k === "r-toggle" && (
                    <Pill tone="line" big testId="fee-toggle" onClick={() => {
                      sSelect();
                      setFee((f) => !f);
                      const n = toggles + 1;
                      setToggles(n);
                      if (n >= 2) setPhase({ k: "r-ask" });
                    }}>{fee ? "Take the $10 fee away" : "Put the $10 fee back"}</Pill>
                  )}
                </div>
                {phase.k === "r-ask" && (
                  <div style={{ marginTop: 14 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: PL.ink }}>The fee came and went. What did it change?</div>
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
                      {["How fast the cost grows", "Where the cost starts", "Both of them"].map((t, i) => (
                        <Pill key={t} testId={`fee-ask-${i}`} onClick={() => {
                          setFee(true);
                          const right = t === "Where the cost starts";
                          setCoach(right
                            ? { text: "Right: the whole line slid by $10. The tilt never moved.", tone: "good" }
                            : { text: "Look once more: the tilt never moved. The fee only changed WHERE the line starts.", tone: "nudge" });
                          if (!right) sNope();
                          /* let the answer land before the celebration takes over */
                          setPhase({ k: "done" });
                          setTimeout(solve, 1800);
                        }}>{t}</Pill>
                      ))}
                    </div>
                  </div>
                )}
                {phase.k === "r-ask" && <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 10 }}>Never marked. The graph already answered.</div>}
                {phase.k === "done" && <div style={{ marginTop: 14, fontSize: 16, fontWeight: 900, color: PL.good }}>Same rate. Different start. ✓</div>}
              </Card>
            )}

            {/* TRIANGLE: predict → stretch → lock → compare predict → verdict */}
            {scene === "triangle" && phase.k === "t-predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink, lineHeight: 1.4 }}>
                  Two handles sit on Plan A's line. You are about to stretch the triangle between them.<br />
                  As it gets wider, what happens to <b>rise ÷ run</b>?
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {(["It gets bigger", "It gets smaller", "It stays the same"] as const).map((t, ti) => (
                    <Pill key={t} testId={`r1-${["bigger", "smaller", "same"][ti]}`} onClick={() => {
                      setPredicted(t);
                      setPhase({ k: "t-drag" });
                      setCoach({ text: "Locked in. Grab a handle and stretch the triangle.", tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The triangle itself will answer.</div>
              </Card>
            )}
            {scene === "triangle" && (phase.k === "t-drag" || phase.k === "t-reveal") && (
              <>
                <div data-testid="ratio" style={{
                  display: "inline-flex", background: PL.tri1Soft, border: `2px solid ${PL.tri1}`, borderRadius: 14,
                  padding: "12px 18px", fontSize: 22, fontWeight: 900, color: PL.ink, fontVariantNumeric: "tabular-nums",
                }}>
                  rise ${rise} ÷ run {run} = <span style={{ color: PL.tri1, marginLeft: 8 }}>${rise / run} per month</span>
                </div>
                <div style={{ marginTop: 12, fontSize: 15, fontWeight: 700, color: PL.inkSoft }}>
                  Widths you have tried: {widths.slice().sort((a, b2) => a - b2).join(" · ")}
                  {widths.length < 3 && <span> — try {3 - widths.length} more</span>}
                </div>
                {phase.k === "t-drag" && widths.length >= 3 && (
                  <div style={{ marginTop: 16 }}>
                    <Pill tone="line" big testId="lock-r1" onClick={() => {
                      playDing();
                      setPhase({ k: "t-cmp-predict" });
                      setCoach({ text: `You predicted: ${(predicted ?? "...").toLowerCase()}. Every width you released said $${plan.m} per month. Now two NEW lines.`, tone: "good" });
                      setPredicted(null);
                    }}>Lock it in ✓</Pill>
                  </div>
                )}
              </>
            )}
            {scene === "triangle" && phase.k === "t-cmp-predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink, lineHeight: 1.4 }}>
                  Line A starts higher. Line B climbs faster.<br />Which one has the greater <b>slope</b>?
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {["Line A", "Line B", "They are the same"].map((t, i) => (
                    <Pill key={t} testId={`cmp-${i}`} onClick={() => {
                      playDing();
                      setPredicted(t);
                      setPhase({ k: "t-cmp-reveal" });
                      setCoach({ text: `You picked ${t}. One step to the right on each line decides it.`, tone: "info" });
                    }}>{t}</Pill>
                  ))}
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The triangles will answer.</div>
              </Card>
            )}
            {scene === "triangle" && phase.k === "t-cmp-reveal" && compare && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 16, color: PL.ink, lineHeight: 1.5 }}>
                  {predicted && <span>You picked <b>{predicted}</b>.{" "}</span>}
                  One step to the right: Line A rises <b>${compare.a.m}</b>, Line B rises <b>${compare.b.m}</b>.<br />
                  Height is where a line IS. Slope is how fast it climbs. <b>Line B wins.</b>
                </div>
                <div style={{ marginTop: 16 }}>
                  <Pill tone="good" big testId="finish" onClick={solve}>Got it. Finish ✓</Pill>
                </div>
              </Card>
            )}

            {/* HANDLES: predict per challenge → drag → live lock */}
            {scene === "handles" && phase.k === "h-predict" && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink }}>Which handle will do it?</div>
                <div style={{ display: "flex", gap: 14, marginTop: 16 }}>
                  <Pill tone="m" big testId="pick-m" onClick={() => { setPhase({ k: "h-drag", ci }); setCoach({ text: `You picked ${M_GLYPH} tilt. Drag, and watch everything answer.`, tone: "info" }); }}>
                    {M_GLYPH} the tilt handle
                  </Pill>
                  <Pill tone="b" big testId="pick-b" onClick={() => { setPhase({ k: "h-drag", ci }); setCoach({ text: `You picked ${B_GLYPH} start. Drag, and watch everything answer.`, tone: "info" }); }}>
                    {B_GLYPH} the start handle
                  </Pill>
                </div>
                <div style={{ fontSize: 13, color: PL.inkFaint, marginTop: 12 }}>Never marked. The line itself will answer.</div>
              </Card>
            )}
            {scene === "handles" && phase.k === "h-drag" && (
              <>
                {liveTable(line)}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14, minHeight: 56 }}>
                  {liveVerdict?.pass
                    ? <Pill tone="good" big testId="lock" onClick={lockChallenge}>That is it. Lock it in ✓</Pill>
                    : <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkFaint }}>drag until the line does the job, then lock it</div>}
                  <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkSoft, fontVariantNumeric: "tabular-nums" }}>{equationOf(line)}</div>
                </div>
              </>
            )}
            {scene === "handles" && phase.k === "done" && !won && (
              <Card x={0} y={0} w={688}>
                <div style={{ fontSize: 16.5, fontWeight: 800, color: PL.ink }}>All four challenges done.</div>
                <div style={{ marginTop: 14 }}>
                  <Pill tone="good" big testId="finish" onClick={solve}>Finish ✓</Pill>
                </div>
              </Card>
            )}

            {/* MATCHER */}
            {scene === "matcher" && phase.k === "m-match" && cards && matcher && (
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
                {/* on cork, faint ink is unreadable — a warm pill (house surface) */}
                <div style={{ marginTop: 10, display: "inline-block", padding: "5px 14px", borderRadius: 999, background: "rgba(255,252,244,0.92)", boxShadow: "0 2px 5px rgba(61,42,20,0.18)", fontSize: 13, fontWeight: 800, color: PL.inkSoft }}>
                  Pick three cards: one of each kind. Tap a card again to put it back. ({sel.length}/3)
                </div>
              </>
            )}
            {scene === "matcher" && (phase.k === "m-clue" || phase.k === "done") && (
              <Card x={0} y={0} w={688}>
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
                <div style={{ fontSize: 17, fontWeight: 800, color: PL.ink }}>Your four cards match. What PROVES it?</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                  {[
                    { t: "They use the same two numbers", note: "The swapped equation uses the same two numbers and is wrong. Numbers alone prove nothing." },
                    { t: "The rate matches AND the start matches", note: "" },
                    { t: "The four cards look alike", note: "Looks are not a clue. Name the numbers that agree." },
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
                            setCoach({ text: `Proof accepted: rate $${matcher?.m}, start $${matcher?.b}. One more story, fresh cards.`, tone: "good" });
                          } else {
                            setCoach({ text: `Rate $${matcher?.m} each ${matcher?.unit} and start $${matcher?.b}: both match on all four cards. That is the proof.`, tone: "good" });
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
                {liveTable(line)}
                {target && (
                  <div data-testid="target-readout" style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                    <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: line.m === target.m ? PL.goodSoft : PL.paper, color: line.m === target.m ? PL.good : PL.inkSoft, border: `1.5px solid ${line.m === target.m ? PL.good : PL.paperEdge}`, boxShadow: "0 2px 5px rgba(61,42,20,0.18)" }}>
                      rate ${target.m} each month {line.m === target.m ? "✓" : `(now ${line.m})`}
                    </div>
                    <div style={{ padding: "7px 14px", borderRadius: 999, fontSize: 14, fontWeight: 800, background: line.b === target.b ? PL.goodSoft : PL.paper, color: line.b === target.b ? PL.good : PL.inkSoft, border: `1.5px solid ${line.b === target.b ? PL.good : PL.paperEdge}`, boxShadow: "0 2px 5px rgba(61,42,20,0.18)" }}>
                      start ${target.b} {line.b === target.b ? "✓" : `(now ${line.b})`}
                    </div>
                  </div>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 16, minHeight: 56 }}>
                  {buildMatched && !won && <Pill tone="good" big testId="finish" onClick={solve}>Send it to Ria ✓</Pill>}
                  {won && <div style={{ fontSize: 17, fontWeight: 900, color: PL.good }}>Sent ✓</div>}
                  {!buildMatched && <div style={{ fontSize: 15, fontWeight: 800, color: PL.inkSoft, padding: "5px 14px", borderRadius: 999, background: "rgba(255,252,244,0.92)", boxShadow: "0 2px 5px rgba(61,42,20,0.18)" }}>{equationOf(line)}</div>}
                </div>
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
