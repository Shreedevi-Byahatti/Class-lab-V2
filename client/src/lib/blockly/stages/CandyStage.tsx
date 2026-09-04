import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ForwardedRef, type ReactNode } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playPlaceTopping, playDing, playOrderComplete, preloadPuzzleSfx } from "@/lib/sfx";

/**
 * CandyStage — "Tiny's Candy Shop" (Grade-1 MATHS demo class, number bonds).
 *
 * A living tap manipulative in the PizzaStage family: the KID engages IN the
 * stage (tap the jars to fill two trays), the stage IS the game — no blocks, no
 * worker RPC. It teaches NUMBER BONDS (part-part-whole) with three linked views
 * that update together on every tap: the two TRAYS (the parts), a live TEN-FRAME
 * (the whole, so "how many more" is visible), and a part-part-whole CHERRY +
 * `a + b = whole` equation (the abstraction).
 *
 * TWO SURFACES, each a fixed design-canvas scaled to fit ANY container by a single
 * `--s` custom property (so positioned/overlapping elements stay LOCKED together at
 * every device size):
 *   • CandyBoard — the interactive 1040-wide COUNTER (a zoomed-in slice of the shop):
 *     the two candy JARS are the +1 controls, a live ten-frame + `a + b = whole`
 *     equation sit above, and the primary CTA (Give / Add way / Wrap) lives in an
 *     UNSCALED dock so it never drops below the 44px touch floor.
 *   • CandyRail — the ambient 640×960 portrait SHOP scene (the living game): a packed
 *     candy-shelf wall, Tiny keeping shop behind the counter, the current customer
 *     waiting out front with their order, Pib on the sign, décor blooming with
 *     served-progress; on a win the customer + Tiny cheer and confetti falls.
 * Characters are the fal-painted cast (webp cutouts under /tiny/candy/cast) via
 * CastArt / CastAnim (idle blink), NOT inline SVG.
 *
 * Feedback is NEVER punitive: a short order gently pulses the empty ten-frame boxes
 * and coaches ("you need 2 more"), and a jar that would take the total past the whole
 * simply refuses the tap and says why. Candies are always KEPT so the child adjusts,
 * never restarts, and the minus paddle stays live at every count.
 *
 * NOTE: overfilling used to be POSSIBLE (bounded to target + 3) and is now impossible;
 * the reviewer asked for the hard stop. The red-overflow cells, the over-full wiggle and
 * the "N too many" branch are therefore unreachable for every shipped stageConfig. The forcing moves: exact-target win with
 * a difference scaffold, and the "make it a DIFFERENT way" phase that rejects a
 * repeated bond or its flip. Create mode builds a whole bond FAMILY, with ghost
 * slots showing the ways still hidden so "found them all" is something the child sees.
 */

type CustomerId = "bella" | "remy" | "finn" | "poppy" | "kip" | "olive";

export type CandyConfig = {
  /** The whole to make (omit for mode:"create", where the child picks it). */
  target?: number;
  /** Pre-fill one tray so the child finds the MISSING part (counting-on). */
  prefill?: { tray: 1 | 2; count: number };
  customer?: CustomerId;
  /** Override the customer's default order / different-way / farewell lines. */
  orderText?: string;
  extOrderText?: string;
  doneText?: string;
  /** doneText names a make-a-ten result, so only show it when one part IS ten. */
  tenOnly?: boolean;
  /** 2 = after the first win, ask for the same total a DIFFERENT way. */
  phases?: 1 | 2;
  requireDistinctSplits?: boolean;
  /** Bonds the STORY says are already used, e.g. Bella's first box. Seeds
   *  `usedCombos`, so a "make it a different way" step actually rejects them.
   *  Without this a single-phase step has no memory of the step before it and
   *  the child can rebuild the exact pair the lesson just marked wrong. */
  usedAlready?: number[][];
  /** The order must be a REAL bond: something in BOTH jars. Without this a child
   *  can mash one jar to the total and never make two parts at all, which is the
   *  whole lesson. (0 and 5 is still a legitimate bond, and the create board still
   *  celebrates it -- but a customer asking for a MIX is where two parts are taught.) */
  requireBothParts?: boolean;
  /** The COMPOSITION the order asks for, not just the total. Give BOTH parts for a
   *  worked example (the child's first bond), or ONE part to leave the other to be
   *  derived -- which is what a number bond actually is, and what Finn's prefilled
   *  jar already does. Stating only the total let a child mash one jar and finish
   *  the lesson without ever making two parts. */
  orderSplit?: { pink?: number; blue?: number };
  /** Make-a-ten: one jar must hold exactly ten before the rest goes in the other,
   *  so the child performs the strategy the step exists to teach. */
  requireTenPart?: boolean;
  /** Overrides the derived second line under the order. */
  orderHint?: string;
  /** Scaffold: child taps the total to finish "a + b = ?" before giving (predict + author). */
  askTotal?: boolean;
  maxPerTray?: number;
  /** Ten-frame size (defaults to 5 for targets <= 5, else 10; = target in create). */
  frame?: number;
  /** "create" = the child taps a number, then builds its whole bond family. */
  mode?: "make" | "create";
  chooseFrom?: number[];
  /** Rail-only: a LIVING candy shop shown alongside the beats (passed by the
   *  sidebar, never from task.stageConfig). The current step's customer waits at
   *  the counter; `served`/`totalOrders` warm the shop as orders complete;
   *  `reaction` makes the customer + Tiny cheer when this step is won. */
  ambient?: boolean;
  served?: number;
  totalOrders?: number;
  reaction?: "idle" | "cheer";
};

/** NOTE: `order` and `ext` are DEAD — the render site voids orderBubble (see the
 *  `void orderBubble` line) and the board draws its own "N needs exactly X candies".
 *  Only `done` reaches a child, at the win. */
const CUSTOMERS: Record<CustomerId, { name: string; order: (n: number) => string; ext: (n: number) => string; done: string }> = {
  bella: { name: "Bella Bear", order: (n) => `It's my sister's birthday! I need exactly ${n} candies for her party bag.`, ext: (n) => `She wants to share! Make ${n} a different way.`, done: "My festival box is perfect! Thank you, Tiny!" },
  remy: { name: "Remy Rabbit", order: (n) => `Picnic by the stream! ${n} candies please.`, ext: (n) => `My cousins hopped in too! Make ${n} a different way.`, done: "Hop hop hooray! Our festival blanket is ready!" },
  finn: { name: "Finn Fox", order: (n) => `Share day at Forest School! I need exactly ${n} candies.`, ext: (n) => `Teacher wants a second plate! Make ${n} a different way.`, done: "My festival box is full! Thank you, Tiny!" },
  poppy: { name: "Poppy Panda", order: (n) => `Movie night in the bamboo grove! ${n} candies for the bowl.`, ext: (n) => `Double feature! Make ${n} a different way.`, done: "A giant festival box! Thank you, Tiny!" },
  kip: { name: "Kip Koala", order: (n) => `I need ${n} candies to stay awake for the star parade.`, ext: (n) => `One more pouch! Make ${n} a different way.`, done: "Zzz... I mean, THANK YOU!" },
  olive: { name: "Olive Owl", order: (n) => `My book club reads better with ${n} candies!`, ext: (n) => `Chapter two! Make ${n} a different way.`, done: "Whoo-hoo! See you at midnight!" },
};

const PINK = "#f5588f";
const BLUE = "#5b8def";
const GOLD = "#f4b942";
const TEAL = "#0E7C7B";
const DESIGN_W = 1280;
const DESIGN_H = 720;
/** The maroon striped letterbox backdrop (from the source #scene / body). */
const BACKDROP =
  "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0 34px, rgba(0,0,0,0.04) 34px 68px), radial-gradient(120% 120% at 50% 18%, #8a4a52 0%, #582a36 55%, #371520 100%)";

/** No-op handlers: a candy scene is direct-manipulation, no block RPC. */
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

const bondKey = (a: number, b: number) => `${a}+${b}`;
/** The count of distinct unordered bonds of n, including 0+n (e.g. 5 -> 3). */
const fullFamilySize = (n: number) => Math.floor(n / 2) + 1;

/* =========================================================================
   CHARACTER ART — inline SVG (no bundled images). Each gradient id is unique
   per character; two scenes (board + rail) that render the same character get
   identical duplicate defs, which browsers resolve to identical art.
   ========================================================================= */

function ShelfArt() {
  return (
    <svg viewBox="0 0 312 148">
      <rect x="6" y="60" width="300" height="16" rx="4" fill="#a8703f" stroke="#7a4a26" strokeWidth="3" />
      <rect x="6" y="128" width="300" height="16" rx="4" fill="#a8703f" stroke="#7a4a26" strokeWidth="3" />
      {[36, 108, 180, 252].map((x, i) => {
        const c = ["#ff6fa5", "#7fd6ff", "#ffd36e", "#b6e39a"][i];
        return (
          <g key={i}>
            <rect x={x} y={22} width="46" height="16" rx="4" fill="#8a5a38" />
            <rect x={x + 2} y={30} width="42" height="34" rx="8" fill="rgba(255,255,255,.5)" stroke="#cfa06a" strokeWidth="2.5" />
            <circle cx={x + 14} cy={50} r="6" fill={c} /><circle cx={x + 30} cy={52} r="6" fill={c} /><circle cx={x + 22} cy={44} r="6" fill={c} />
          </g>
        );
      })}
    </svg>
  );
}

function WallFramesArt() {
  return (
    <svg viewBox="0 0 156 124">
      <g>
        <rect x="6" y="10" width="66" height="66" rx="4" fill="#fff8ec" stroke="#b98055" strokeWidth="5" />
        <circle cx="39" cy="43" r="18" fill="#ff9ec4" /><circle cx="33" cy="38" r="5" fill="#fff" opacity=".7" />
      </g>
      <g>
        <rect x="86" y="30" width="60" height="80" rx="4" fill="#fff8ec" stroke="#b98055" strokeWidth="5" />
        <path d="M116 92 l-16 -18 q-8 -10 2 -16 q8 -4 14 6 q6 -10 14 -6 q10 6 2 16 Z" fill="#ff6fa5" />
      </g>
    </svg>
  );
}

function BackCaseArt() {
  return (
    <svg viewBox="0 0 312 122">
      <rect x="4" y="6" width="304" height="112" rx="10" fill="rgba(210,235,255,.32)" stroke="#cfe6f2" strokeWidth="4" />
      <rect x="12" y="58" width="288" height="6" fill="#e6d3b3" />
      {[46, 110, 174, 238].map((x, i) => (
        <g key={i}>
          <ellipse cx={x} cy={44} rx="22" ry="9" fill="#e8b64c" />
          <path d={`M${x - 20} 44 h40 v-14 q-20 -8 -40 0 Z`} fill={["#ffd9c0", "#ffc2d6", "#fff0b8", "#d6b3ff"][i]} stroke="#e2a97e" strokeWidth="2" />
          <circle cx={x} cy={26} r="4" fill="#e2415f" />
        </g>
      ))}
      {[46, 110, 174, 238].map((x, i) => (
        <g key={"b" + i}>
          <ellipse cx={x} cy={104} rx="22" ry="9" fill="#e8b64c" />
          <path d={`M${x - 18} 104 q18 -14 36 0 Z`} fill={["#c8f0d0", "#ffe0a8", "#ffd0e0", "#cfe4ff"][i]} stroke="#e2a97e" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}

function BalloonArt({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 56 92">
      <path d="M28 4 Q50 6 50 30 Q50 54 28 60 Q6 54 6 30 Q6 6 28 4 Z" fill={color} stroke="rgba(0,0,0,.12)" strokeWidth="2" />
      <path d="M18 16 Q14 26 18 38" stroke="#fff" strokeWidth="3" opacity=".5" fill="none" strokeLinecap="round" />
      <path d="M28 60 l-3 6 l6 0 Z" fill={color} />
      <path d="M28 66 q-4 12 2 26" stroke="#b98033" strokeWidth="1.6" fill="none" />
    </svg>
  );
}

/** One tray candy (tap to put back) or a static gift-box candy. */
/** A candy confetti burst (ported from PizzaStage's Confetti). */
function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 30 }} aria-hidden>
      {Array.from({ length: 22 }).map((_, i) => (
        <div key={i} className="absolute" style={{ left: `${5 + i * 4.3}%`, top: "22%", width: 12, height: 12, borderRadius: i % 2 ? 999 : 2, background: ["#ff6fa5", "#ffd36e", "#7fd6ff", "#b6e39a", "#ffa1c4"][i % 5], animation: `cd-confetti 1.2s ease-out ${(i % 5) * 0.05}s forwards` }} />
      ))}
    </div>
  );
}

/** All candy-stage keyframes in one place (cd-* = interaction juice, cs-* = scene). */
/** The COMBINE moment on "Give": the two flavor groups fly in from left + right and
 *  pour into one gift box that pops open with the whole number — addition-as-joining
 *  (two parts become one whole) made visible for a beat before the cheer. */
function CombineOverlay({ a, b, whole }: { a: number; b: number; whole: number }) {
  const fan = (n: number, baseDx: number) =>
    Array.from({ length: n }, (_, i) => ({
      dx: baseDx + (baseDx < 0 ? (i % 4) * 15 : -(i % 4) * 15),
      dy: -36 + Math.floor(i / 4) * 20 + (i % 2) * 4,
      d: i * 0.045,
    }));
  const candy = (key: string, grad: string, p: { dx: number; dy: number; d: number }) => (
    <span key={key} className="absolute rounded-full" style={{ left: "50%", top: "45%", width: 22, height: 22, background: grad, boxShadow: "inset 0 -3px 0 rgba(0,0,0,.12)", "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, animation: `cd-fly 1.15s cubic-bezier(.5,0,.55,1) ${p.d}s both` } as CSSProperties} />
  );
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 45 }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(closest-side, rgba(255,247,230,.5), rgba(255,247,230,0) 75%)", animation: "cd-cofade 1.3s ease both" }} />
      <div className="absolute" style={{ left: "50%", top: "45%", fontSize: 96, filter: "drop-shadow(0 8px 10px rgba(80,40,10,.3))", animation: "cd-boxpop 1.3s cubic-bezier(.34,1.56,.64,1) both" }} aria-hidden>🎁</div>
      <div className="absolute font-black tabular-nums" style={{ left: "50%", top: "43%", color: "#fff", fontSize: 46, textShadow: "0 2px 0 #c26a2b, 0 0 14px rgba(255,203,77,.85)", animation: "cd-numpop 1.3s ease both", zIndex: 2 }}>{whole}</div>
      {fan(a, -240).map((p, i) => candy("a" + i, "radial-gradient(circle at 7px 5px,#ffd0e0,#ff5f8d 72%)", p))}
      {fan(b, 240).map((p, i) => candy("b" + i, "radial-gradient(circle at 7px 5px,#cdeeff,#22b5f5 72%)", p))}
    </div>
  );
}

function CandyKeyframes() {
  return (
    <style>{`
      @keyframes cd-pop { 0% { transform: scale(0.2); opacity: 0; } 70% { transform: scale(1.18); } 100% { transform: scale(1); opacity: 1; } }
      @keyframes cd-bump { 0%,100% { transform: translateY(0) scale(1); } 45% { transform: translateY(-4px) scale(1.14); } }
      @keyframes cd-bob  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
      @keyframes cd-hop  { 0%,100% { transform: translateY(0); } 30% { transform: translateY(-12px); } 60% { transform: translateY(0); } }
      @keyframes cd-shake { 0%,100% { transform: translateX(0) rotate(0); } 25% { transform: translateX(-3px) rotate(-5deg); } 75% { transform: translateX(3px) rotate(5deg); } }
      @keyframes cd-ring { 0% { transform: scale(0.55); opacity: 0.9; } 100% { transform: scale(1.8); opacity: 0; } }
      @keyframes cd-shimmer { 0% { transform: translateX(-140%); } 100% { transform: translateX(340%); } }
      @keyframes cd-pulse { 0%,100% { opacity: 0.55; transform: scale(1); } 50% { opacity: 1; transform: scale(1.14); } }
      @keyframes cd-coin { 0% { transform: translate(-50%,0) scale(.6); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(-50%,-48px) scale(1); opacity: 0; } }
      @keyframes cd-fly { from { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1); opacity: 1; } 68% { opacity: 1; } to { transform: translate(-50%,-50%) scale(.22); opacity: 0; } }
      @keyframes cd-boxpop { 0% { transform: translate(-50%,-50%) scale(.45); } 60% { transform: translate(-50%,-50%) scale(.55); } 76% { transform: translate(-50%,-50%) scale(1.28); } 100% { transform: translate(-50%,-50%) scale(1); } }
      @keyframes cd-numpop { 0%,62% { opacity: 0; transform: translate(-50%,-50%) scale(.4); } 80% { opacity: 1; transform: translate(-50%,-50%) scale(1.35); } 100% { opacity: 1; transform: translate(-50%,-50%) scale(1); } }
      @keyframes cd-cofade { 0% { opacity: 0; } 18% { opacity: 1; } 82% { opacity: 1; } 100% { opacity: 0; } }
      @keyframes cd-jarfly { 0% { transform: translateY(-22px) scale(.4); opacity: 0; } 70% { transform: translateY(0) scale(1.12); } 100% { transform: scale(1); opacity: 1; } }
      @keyframes cd-confetti { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(420px) rotate(340deg); opacity: 0; } }
      @keyframes cd-twinkle { 0%,100% { opacity: 0.25; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.3); } }
      @keyframes cs-happy { 0%,100% { transform: translateY(0) rotate(0); } 40% { transform: translateY(-18px) rotate(-4deg); } 70% { transform: translateY(0) rotate(2deg); } }
      @keyframes cs-attract { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-5px) scale(1.05); } }
      @keyframes cd-breathe {
        0%   { transform: translateY(0) rotate(0deg) scale(1,1); }
        22%  { transform: translateY(-8px) rotate(-1.4deg) scale(0.985,1.025); }
        50%  { transform: translateY(0) rotate(0deg) scale(1.035,0.972); }
        74%  { transform: translateY(-4px) rotate(1.4deg) scale(0.995,1.01); }
        100% { transform: translateY(0) rotate(0deg) scale(1,1); }
      }
      @keyframes cd-cheer {
        0%   { transform: translateY(0) rotate(0deg) scale(1,1); }
        14%  { transform: translateY(5px) rotate(0deg) scale(1.07,0.9); }
        40%  { transform: translateY(-32px) rotate(-8deg) scale(0.92,1.11); }
        62%  { transform: translateY(0) rotate(0deg) scale(1.08,0.9); }
        80%  { transform: translateY(-13px) rotate(7deg) scale(0.97,1.04); }
        100% { transform: translateY(0) rotate(0deg) scale(1,1); }
      }
      @keyframes cd-enter {
        0%   { transform: translateX(96px) translateY(8px) rotate(5deg) scale(0.8); opacity: 0; }
        58%  { transform: translateX(-12px) translateY(0) rotate(-2.5deg) scale(1.06); opacity: 1; }
        80%  { transform: translateX(5px) rotate(1deg) scale(0.98); }
        100% { transform: translateX(0) translateY(0) rotate(0deg) scale(1); opacity: 1; }
      }
      @keyframes cd-shadow { 0%,100% { transform: translateX(-50%) scaleX(1); opacity:.26; } 50% { transform: translateX(-50%) scaleX(1.16); opacity:.34; } }
      @keyframes cd-sway { 0%,100% { transform: rotate(-2.4deg); } 50% { transform: rotate(2.4deg); } }
      @keyframes cd-blink { 0%,90%,100% { opacity: 0; } 93.5%,96% { opacity: 1; } }
    `}</style>
  );
}

/** A warm fal-painted cast cutout (Tiny, Bella, Finn, Remy, Olive, Pib…). The
 *  storybook art from LabConcepts — used in the game instead of the flat SVGs. */
function CastArt({ name, style }: { name: string; style?: CSSProperties }) {
  return <img src={`/tiny/candy/cast/${name}.webp`} alt="" draggable={false} style={{ width: "100%", height: "auto", display: "block", objectFit: "contain", filter: "drop-shadow(0 6px 5px rgba(70,35,12,.22))", ...style }} />;
}

/** frames that have a matching `<name>-blink.webp` for the periodic idle blink. */
const BLINK_FRAMES = new Set(["tiny-idle", "bella", "finn", "remy", "olive", "poppy", "kip"]);

/** A cast cutout that periodically BLINKS — the eyes-closed frame flashes over the
 *  open-eyed base for ~120ms on a stagger, so a static pose feels alive. */
function CastAnim({ name, blinkDur }: { name: string; blinkDur?: number }) {
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <CastArt name={name} />
      {BLINK_FRAMES.has(name) && (
        <img src={`/tiny/candy/cast/${name}-blink.webp`} alt="" aria-hidden draggable={false}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "auto", display: "block", opacity: 0, animation: `cd-blink ${blinkDur ?? 4.4}s ease-in-out infinite` }} />
      )}
    </div>
  );
}

/** The candy-shop chrome — the source candy-combo.html scene CSS, scoped under
 *  `.cshop` with ids rewritten to classes so it never leaks and two live scenes
 *  (board + rail) can co-exist. Coordinates are verbatim in the 1280x720 space. */
/** A glass source JAR that IS the +1 control — the candy pile height is the count.
 *  Tap the jar body to add one; a big − paddle removes one. Missing-part = capped. */
function JarControl({ tray, count, col, onAdd, onRemove, capped, wiggle, lastFilled, disabled, addDisabled }: { tray: 1 | 2; count: number; col: string; onAdd: () => void; onRemove: () => void; capped: boolean; wiggle: boolean; lastFilled: boolean; disabled: boolean; addDisabled?: boolean }) {
  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", animation: wiggle ? "cd-shake .4s ease" : "cd-bob 3.6s ease-in-out infinite" }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: col, opacity: capped ? 0 : count === 0 ? 1 : 0.5, marginBottom: 2 }}>{capped ? "" : "tap ▾"}</div>
      <div aria-hidden style={{ width: 80, height: 14, borderRadius: 7, background: capped ? "#8a5a38" : "linear-gradient(#f2d287,#d9a441 60%,#a8781f)", border: "2px solid #7a5220", zIndex: 2 }} />
      {/* a tray-coloured ribbon under the lid so the PINK jar and the BLUE jar are
          told apart at a glance, even before any candy is dropped in. */}
      <div aria-hidden style={{ width: 90, height: 10, marginTop: -3, borderRadius: 4, background: col, boxShadow: `inset 0 -2px 0 rgba(0,0,0,.14)`, opacity: capped ? 0.4 : 1, zIndex: 3 }} />
      <button onClick={() => { if (!capped) onAdd(); }} disabled={capped || disabled || addDisabled} title={capped ? "started for you" : "add one candy"} style={{ position: "relative", width: 112, height: 132, marginTop: -3, borderRadius: "11px 11px 30px 30px", border: `3px solid ${col}66`, background: `linear-gradient(160deg,rgba(255,255,255,.62) 0 12%,${col}24 42%,${col}3d)`, boxShadow: `0 8px 9px rgba(90,45,15,.26), inset -8px 0 10px -5px ${col}55, inset 0 -6px 8px -3px ${col}55`, cursor: capped || disabled || addDisabled ? "default" : "pointer", overflow: "hidden", display: "flex", flexWrap: "wrap-reverse", alignContent: "flex-start", justifyContent: "center", gap: 3, padding: 9 }}>
        <span aria-hidden style={{ position: "absolute", left: 15, top: 13, width: 12, height: 90, borderRadius: 8, background: "linear-gradient(rgba(255,255,255,.75),rgba(255,255,255,0))", transform: "rotate(6deg)", pointerEvents: "none" }} />
        {Array.from({ length: count }, (_, i) => (
          <span key={i} aria-hidden style={{ width: 22, height: 22, borderRadius: "50%", background: tray === 1 ? "radial-gradient(circle at 7px 5px,#ffd0e0,#ff5f8d 72%)" : "radial-gradient(circle at 7px 5px,#cdeeff,#22b5f5 72%)", boxShadow: "inset 0 -3px 0 rgba(0,0,0,.12)", animation: i === count - 1 && lastFilled ? "cd-jarfly .4s cubic-bezier(.34,1.56,.64,1)" : undefined }} />
        ))}
        {capped && <span aria-hidden style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(45deg,rgba(90,55,30,.10) 0 8px,transparent 8px 16px)" }} />}
      </button>
      {!capped
        ? <button onClick={onRemove} disabled={disabled || count === 0} title="take one out" style={{ position: "absolute", right: -8, bottom: 26, width: 44, height: 44, borderRadius: "50%", fontSize: 28, fontWeight: 900, lineHeight: 1, background: "#fff", color: col, border: `2.5px solid ${col}`, boxShadow: `0 2px 0 ${col}`, opacity: disabled || count === 0 ? 0.35 : 1, zIndex: 4, cursor: disabled || count === 0 ? "default" : "pointer" }}>−</button>
        : <span style={{ position: "absolute", bottom: 32, background: "#fff", color: "#8a5a3a", border: "1.5px solid #cdae86", borderRadius: 20, fontSize: 12, fontWeight: 800, padding: "1px 9px" }}>given ✓</span>}
      <div aria-hidden style={{ width: 92, height: 12, borderRadius: "50%", background: "rgba(70,35,12,.3)", filter: "blur(3px)", marginTop: -2 }} />
    </div>
  );
}

/** One ten-frame cell (pink part / blue part / empty), with the pop, over-full
 *  shake, and coach-pulse juice from the original inline grid. */
function BoxCell({ c, i, over, filledIdx, coachShort, px }: { c: "p" | "b" | "e"; i: number; over: boolean; filledIdx: number; coachShort: boolean; px: number }) {
  return (
    <div key={c === "e" ? `e${i}` : `f${i}`} style={{ width: px, height: px, borderRadius: Math.round(px / 5), background: c === "p" ? PINK : c === "b" ? BLUE : "#fdeede", border: over ? "2px solid #e0524f" : "1px solid #e7b98d", boxShadow: over ? "0 0 0 2px rgba(224,82,79,.35)" : undefined, animation: c !== "e" && i === filledIdx ? "cd-pop .32s cubic-bezier(.34,1.56,.64,1)" : over ? "cd-shake .45s ease" : c === "e" && coachShort ? "cd-pulse 1s ease-in-out infinite" : undefined }} />
  );
}

/** The candy-box frame. For a whole ≤ 10 it's one 5- or 10-frame. For within-20
 *  it becomes a DOUBLE ten-frame split by a bold TEN-LINE drawn after the tenth
 *  box, so "make a ten, then a few more" (bridging through ten) is visible: the
 *  top row IS the ten, the extras spill below the line. Without the line 13
 *  candies read as one 20-box with 13 in it, not as 10 + 3. */
function BoxFrame({ cells, frame, complete, filledIdx, coachShort }: { cells: ("p" | "b" | "e")[]; frame: number; complete: boolean; filledIdx: number; coachShort: boolean }) {
  // ONE candy box that GROWS with the number (matching the shop reference): a
  // 5-wide grid for small wholes, a 10-wide grid for within-20 — cell size shrinks
  // as it widens. Always gold-framed with a soft halo, like the shop box.
  const cols = frame <= 5 ? frame : frame <= 10 ? 5 : 10;
  const px = cols >= 10 ? 38 : 50;
  const gap = cols >= 10 ? 6 : 8;
  const pad = cols >= 10 ? 8 : 10;
  return (
    <div style={{ position: "relative", display: "grid", gap, padding: pad, borderRadius: cols >= 10 ? 13 : 14, background: "#fff", gridTemplateColumns: `repeat(${cols},1fr)`, border: `4px solid ${GOLD}`, boxShadow: "0 0 0 5px rgba(244,185,66,.32)", overflow: "hidden" }}>
      {cells.map((c, i) => <BoxCell key={i} c={c} i={i} over={i >= frame} filledIdx={filledIdx} coachShort={coachShort} px={px} />)}
      {/* the TEN line: a within-20 box (cols === 10) puts boxes 1-10 on the top row,
          so a rule centred in the first row-gap separates the whole ten from the
          few more. Sits inside the frame's own overflow, so it can never escape. */}
      {frame > 10 && (
        <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: pad + px + gap / 2 - 1.5, height: 3, background: "#c98f52", boxShadow: "0 1px 0 rgba(255,255,255,.75)" }} />
      )}
      {complete && <div aria-hidden style={{ position: "absolute", top: 0, bottom: 0, width: "40%", background: "linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent)", animation: "cd-shimmer .7s ease-out" }} />}
    </div>
  );
}

/** A rounded uppercase caption pill sitting atop a part/whole column. */
function TagPill({ label, bg, fg, shadow }: { label: string; bg: string; fg: string; shadow: string }) {
  return <div style={{ height: 40, display: "flex", alignItems: "center", padding: "0 24px", borderRadius: 999, background: bg, color: fg, fontSize: 18, fontWeight: 900, letterSpacing: ".1em", textTransform: "uppercase", boxShadow: `0 3px 0 ${shadow}`, whiteSpace: "nowrap" }}>{label}</div>;
}

/** The big +/= operator that sits centred beside the jars in the equation row. */
function EqOp({ sign }: { sign: string }) {
  return <div aria-hidden style={{ alignSelf: "stretch", position: "relative", width: 30 }}><div style={{ position: "absolute", left: 0, right: 0, top: 64, bottom: 74, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 48, fontWeight: 900, color: "#c69a64", textShadow: "0 3px 0 #fff6e6" }}>{sign}</div></div>;
}

/**
 * CandyRail — the LIVING candy-shop scene for the right rail (the story layer).
 * The SAME built shop as the board, non-interactive: Tiny keeps shop, the
 * current step's customer waits with their order (= config.target), Pib perches.
 * The shop warms + unlocks décor with `served/totalOrders` (warmth-as-score);
 * on a win the customer +
 * Tiny cheer and confetti falls. No ref, no onWin — pure ambiance.
 */
function CandyRail({ config }: { config: CandyConfig }) {
  const cust = config.customer ? CUSTOMERS[config.customer] : undefined;
  const served = config.served ?? 0;
  const total = Math.max(1, config.totalOrders ?? 5);
  const warm = Math.min(served / total, 1);
  const cheering = config.reaction === "cheer";
  const target = config.target ?? null;

  // ── PORTRAIT rail on a FIXED 640×960 design canvas scaled to COVER the rail, so
  //    the composition is LOCKED at any rail size — a candy-shelf wall (no void), a
  //    grounded counter with Tiny keeping shop and Bella waiting in front, her order
  //    bubble, and served-progress. Reacts on win. (Same scale-to-fit as the board.) ──
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wrap = wrapRef.current, stage = stageRef.current;
    if (!wrap || !stage) return;
    const measure = () => {
      const s = Math.max(0.2, Math.max(wrap.clientWidth / 640, wrap.clientHeight / 960));
      stage.style.setProperty("--s", String(s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const bounce = cheering ? "cd-cheer .8s ease infinite" : "cd-breathe 3s ease-in-out infinite";
  return (
    <div ref={wrapRef} className="relative w-full h-full overflow-hidden" style={{ color: "#4a2f22", background: "#f6dfc4" }}>
      <div ref={stageRef} className="absolute" style={{ left: "50%", top: "50%", width: 640, height: 960, transform: "translate(-50%,-50%) scale(var(--s,1))", transformOrigin: "center center" }}>
        {/* warm plank WALL */}
        <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(ellipse 72% 34% at 50% 16%, rgba(255,238,208,.5), transparent 72%), repeating-linear-gradient(90deg,#ffeedd 0 54px,#f6dfc4 54px 58px,#ffeedd 58px 112px,#ffdfe6 112px 116px)" }} />
        <div aria-hidden className="absolute left-0 right-0 top-0" style={{ height: 22, background: "linear-gradient(#fff9ee,#f2ddbe 55%,#dfc094)", borderBottom: "3px solid #c69a64", zIndex: 4 }} />
        <div aria-hidden className="absolute left-0 right-0" style={{ top: 22, height: 12, background: "repeating-linear-gradient(90deg,#ee6f9d 0 30px,#fff8ec 30px 60px)", zIndex: 4 }}>
          <div style={{ position: "absolute", bottom: -9, left: 0, right: 0, height: 10, background: "radial-gradient(circle at 9px 0, #ee6f9d 9px, transparent 10px) 0 0 / 18px 10px repeat-x" }} />
        </div>

        {/* window + sign + Pib */}
        <div aria-hidden className="absolute" style={{ right: 60, top: 108, width: 84 }}>
          <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", borderRadius: 11, background: "linear-gradient(#83cdf2 0 56%,#c3ebfb 56% 72%,#9fd47e 72% 84%,#82c065 84%)", border: "6px solid #fdf6ea", boxShadow: "0 0 0 4px #c69a64, 0 8px 14px rgba(90,45,15,.2)" }}>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(rgba(0,0,0,0) 47%, #fdf6ea 47% 53%, rgba(0,0,0,0) 53%), linear-gradient(90deg, rgba(0,0,0,0) 47%, #fdf6ea 47% 53%, rgba(0,0,0,0) 53%)" }} />
            <div style={{ position: "absolute", top: 5, right: 7, width: 14, height: 14, borderRadius: "50%", background: "#ffe081", boxShadow: "0 0 8px #ffedb0" }} />
          </div>
        </div>
        <div className="absolute" style={{ left: "50%", top: 104, transform: "translateX(-50%)" }}>
          <div className="relative" style={{ background: "linear-gradient(#8a5a38,#6d4426)", border: "3px solid #d9a441", borderRadius: 12, padding: "8px 22px", color: "#ffedc8", fontWeight: 900, fontSize: 24, letterSpacing: 0.5, boxShadow: "0 0 0 3px #5a361c, 0 6px 12px rgba(60,25,10,.3)", textShadow: "0 2px 0 #4a2c14", whiteSpace: "nowrap" }}>
            🍬 Tiny's Candy Shop
            <div className="absolute" style={{ top: -24, right: -12, width: 46 }}><CastArt name="pib" /></div>
          </div>
        </div>

        {/* the candy-shelf WALL (packed, fixed — no void) */}
        <div aria-hidden className="absolute" style={{ left: "50%", top: 204, transform: "translateX(-50%)", width: 322, filter: "drop-shadow(0 7px 8px rgba(90,45,15,.26))" }}><ShelfArt /></div>
        <div aria-hidden className="absolute" style={{ left: "50%", top: 316, transform: "translateX(-50%)", width: 190, filter: "drop-shadow(0 6px 7px rgba(90,45,15,.24))" }}><WallFramesArt /></div>
        <div aria-hidden className="absolute" style={{ left: "50%", top: 446, transform: "translateX(-50%)", width: 322, filter: "drop-shadow(0 7px 8px rgba(90,45,15,.26))" }}><ShelfArt /></div>
        {warm > 0.2 && (
          <div aria-hidden className="absolute" style={{ left: 44, top: 214, display: "flex", gap: 10 }}>
            <div style={{ width: 30, height: 40, animation: "cd-bob 3.4s ease-in-out infinite" }}><BalloonArt color="#ff6fa5" /></div>
            <div style={{ width: 30, height: 40, marginTop: 12, animation: "cd-bob 3.8s ease-in-out infinite" }}><BalloonArt color="#7fd6ff" /></div>
          </div>
        )}

        {/* wood FLOOR (behind the counter, down to the canvas bottom) */}
        <div aria-hidden className="absolute inset-x-0" style={{ top: 704, bottom: 0, background: "linear-gradient(rgba(70,32,8,.22), rgba(70,32,8,.04) 24%, transparent 60%), repeating-linear-gradient(0deg,#9c6631 0 4px,#cf9451 4px 20px,#c2853f 20px 38px,#9c6631 38px 42px)", zIndex: 1 }} />

        {/* Tiny the shopkeeper — standing BEHIND the counter, peeking over it. Her
         *  feet sit below the counter top (700) so the counter (zIndex 3) hides her
         *  lower half; she reads as grounded behind the counter, not floating. */}
        <div className="absolute" style={{ right: 96, top: 604, width: 132, zIndex: 2 }}>
          <div style={{ transformOrigin: "bottom center", animation: bounce }}>
            {cheering ? <CastArt name="tiny-cheer" /> : <CastAnim name="tiny-idle" blinkDur={4.9} />}
          </div>
        </div>

        {/* the wooden serving COUNTER */}
        <div aria-hidden className="absolute" style={{ left: -30, right: -30, top: 700, zIndex: 3 }}>
          <div style={{ height: 18, background: "linear-gradient(#ecbd86,#c9965f 58%,#a8763f)", borderTop: "3px solid #5f3b1f", boxShadow: "inset 0 3px 0 rgba(255,238,205,.6), 0 3px 8px rgba(60,25,10,.28)" }} />
          <div style={{ height: 8, background: "repeating-linear-gradient(90deg,#ff8fb8 0 22px,#fff6ec 22px 44px)" }} />
          <div style={{ height: 96, background: "repeating-linear-gradient(90deg,#7a4a26 0 4px,#a1704b 4px 62px,#935c31 62px 118px,#7a4a26 118px 122px)", borderTop: "3px solid #5f3b1f", boxShadow: "inset 0 5px 8px rgba(255,220,170,.16)" }} />
        </div>

        {/* glass cupcake case + till, on the counter */}
        <div aria-hidden className="absolute" style={{ left: 56, top: 700, width: 106, zIndex: 4, filter: "drop-shadow(0 6px 7px rgba(70,30,10,.22))" }}><BackCaseArt /></div>
        <div aria-hidden className="absolute" style={{ right: 60, top: 704, width: 54, height: 32, background: "linear-gradient(#a34a63 0 30%,#7e3149 30%)", borderRadius: "7px 7px 3px 3px", border: "3px solid #571d33", zIndex: 4 }}>
          <div style={{ position: "absolute", top: -13, left: "50%", transform: "translateX(-50%)", background: "#fff8e6", border: "2px solid #571d33", borderRadius: 4, fontSize: 9, fontWeight: 800, color: "#7e3149", padding: "0 4px" }}>5¢</div>
        </div>

        {/* The current customer — in front of the counter, grounded, order bubble.
         *  ONLY rendered when a customer is configured (interactive order steps).
         *  Teach/story steps have no customer, so the shop stays calm — no empty
         *  "Hi! I'm" bubble and no missing-character gap. */}
        {cust && (
        <div className="absolute" style={{ left: 214, bottom: 128, width: 168, zIndex: 6 }}>
          <div className="relative">
            <div style={{ position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-44%)", marginBottom: 6, background: "#fff", border: "3px solid #ff9ec4", borderRadius: 18, padding: "9px 16px", boxShadow: "0 6px 13px rgba(0,0,0,.16)", textAlign: "center", whiteSpace: "nowrap" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: cheering ? "#2a7d2a" : "#c26a2b" }}>{cheering ? "Thank you! 🎉" : `Hi! I'm ${cust.name.split(" ")[0]}`}</div>
              {!cheering && (target != null
                ? <div style={{ fontSize: 18, fontWeight: 900, color: "#7c1445", marginTop: 2, lineHeight: 1.1 }}>I'd like <span style={{ color: "#c26a2b", fontSize: "1.4em" }}>{target}</span> 🍬</div>
                : <div style={{ fontSize: 16, fontWeight: 900, color: "#7c1445", marginTop: 2, lineHeight: 1.1 }}>Make me a box YOUR way! 🍬</div>)}
              <div aria-hidden style={{ position: "absolute", bottom: -14, left: "50%", transform: "translateX(-50%)", borderLeft: "9px solid transparent", borderRight: "9px solid transparent", borderTop: "14px solid #ff9ec4" }} />
            </div>
            <div style={{ transformOrigin: "bottom center", animation: bounce }}>
              {cheering ? <CastArt name={`${config.customer}-happy`} /> : <CastAnim name={config.customer!} blinkDur={5.1} />}
            </div>
          </div>
          <div aria-hidden style={{ width: "50%", height: 14, margin: "-4px auto 0", borderRadius: "50%", background: "rgba(70,35,12,.26)", filter: "blur(4px)" }} />
        </div>
        )}

        {/* served-progress */}
        <div className="absolute" style={{ left: "50%", top: 858, transform: "translateX(-50%)", zIndex: 7, display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,.95)", border: "2px solid #ffd7b0", borderRadius: 999, padding: "5px 15px", boxShadow: "0 3px 6px rgba(90,50,20,.2)", whiteSpace: "nowrap" }}>
          <span style={{ fontSize: 15 }}>{served > 0 ? "⭐".repeat(Math.min(served, 6)) : "🛎️"}</span>
          <span style={{ fontSize: 14, fontWeight: 800, color: "#8a5a3a" }}>{served}/{total} served</span>
        </div>

        <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(130% 84% at 50% 44%, transparent 46%, rgba(112,52,26,.18))", zIndex: 8 }} />
        {cheering && <Confetti />}
      </div>
      {/* clean top border pinned to the container (the scaled stage is cover-cropped) */}
      <div aria-hidden className="absolute top-0 left-0 right-0" style={{ zIndex: 20 }}>
        <div style={{ height: 20, background: "linear-gradient(#fff9ee,#f2ddbe 55%,#dfc094)", borderBottom: "3px solid #c69a64", boxShadow: "0 3px 6px rgba(90,50,20,.16)" }} />
        <div style={{ position: "relative", height: 13, background: "repeating-linear-gradient(90deg,#ee6f9d 0 30px,#fff8ec 30px 60px)" }}>
          <div style={{ position: "absolute", bottom: -10, left: 0, right: 0, height: 11, background: "radial-gradient(circle at 10px 0, #ee6f9d 10px, transparent 11px) 0 0 / 20px 11px repeat-x" }} />
        </div>
      </div>
      <CandyKeyframes />
    </div>
  );
}

export const CandyStage = forwardRef<MazeStageRef, { config: CandyConfig; onWin?: () => void }>(
  function CandyStage({ config, onWin }, ref) {
    useEffect(() => { preloadPuzzleSfx(); }, []);

    // ── the LIVING candy shop rail (early-return BEFORE any interactive hooks so
    //    the rail instance never runs tray/win logic; it owns its own hooks) ──
    if (config.ambient) return <CandyRail config={config} />;

    return <CandyBoard config={config} onWin={onWin} fwdRef={ref} />;
  },
);

/** The interactive board — split into its own component so every hook below runs
 *  unconditionally (the ambient early-return happens in the parent). */
function CandyBoard({ config, onWin, fwdRef }: { config: CandyConfig; onWin?: () => void; fwdRef: ForwardedRef<MazeStageRef> }) {
  const cust = config.customer ? CUSTOMERS[config.customer] : undefined;
  const isCreate = config.mode === "create";

  // ── state ──────────────────────────────────────────────────────────────
  const [chosen, setChosen] = useState<number | null>(isCreate ? null : (config.target ?? null));
  const target = isCreate ? chosen : (config.target ?? null);
  // The WHOLE is a HARD ceiling: the box fills, then it stops taking candy.
  // Overshoot used to be deliberate ("fix a total that is too small or too big"),
  // first at a flat 16 per jar (a target of 5 could reach 32) and then bounded to
  // target + 3. The curriculum review rejected both, on every make-a-box screen:
  // at 16/5 or 16/13 the child is no longer practising number bonds, they are
  // undoing a UI accident. So the tap at the whole is refused, the total is named,
  // and the child is pointed at the button that ships the bond. Too FEW is still
  // reachable and still coached on Give, which is where "fix a total" now lives.
  const maxPerTray = config.maxPerTray ?? (target ?? 10);
  const maxTotal = target ?? Infinity;
  // Frame size tiers to the whole: 5-frame, ten-frame, or a DOUBLE ten-frame for
  // within-20 (so make-a-ten bridging is visible). Task can override via config.frame.
  const frameFor = (n: number) => (n <= 5 ? 5 : n <= 10 ? 10 : 20);
  const frame = config.frame ?? frameFor(target ?? 10);
  const isWide = frame > 10;

  const [t1, setT1] = useState(config.prefill?.tray === 1 ? config.prefill.count : 0);
  const [t2, setT2] = useState(config.prefill?.tray === 2 ? config.prefill.count : 0);
  const [phase, setPhase] = useState<1 | 2>(1);
  const [usedCombos, setUsedCombos] = useState<string[]>(() => (config.usedAlready ?? []).map(([a, b]) => bondKey(a, b)));
  const [family, setFamily] = useState<string[]>([]);
  const [fb, setFb] = useState<{ tone: "coach" | "win"; msg: string } | null>(null);

  const [won, setWon] = useState(false);
  const wonRef = useRef(false);
  const total = t1 + t2;
  // `total` is THIS render's value, and two taps can land before the re-render, so
  // a ceiling guarded on it is not a hard ceiling (mash both jars and the box goes
  // one past the whole). The live count is mirrored in a ref that add() advances
  // synchronously; every commit re-syncs it, so it can never drift.
  const totalRef = useRef(total);
  useEffect(() => { totalRef.current = t1 + t2; }, [t1, t2]);

  // ── animation / juice state ──────────────────────────────────────────────
  const [lastTray, setLastTray] = useState<1 | 2 | null>(null);
  const [coachShort, setCoachShort] = useState(false); // pulse empty boxes
  const [wiggle, setWiggle] = useState<1 | 2 | null>(null); // wiggle over-full tray
  const [cheer, setCheer] = useState(false);   // Tiny cheer + customer hop
  const [celebrate, setCelebrate] = useState(false); // confetti burst
  const [combining, setCombining] = useState(false); // "Give" → the two flavors pour into one box
  const combineParts = useRef<{ a: number; b: number; whole: number } | null>(null);
  // askTotal (predict + author-the-sentence): the child must TAP the total to finish
  // "a + b = ?" before giving the box. `authored` = they placed the correct total this round.
  const [authored, setAuthored] = useState(false);
  const [coins, setCoins] = useState<{ id: number; label: string }[]>([]);
  const coinId = useRef(0);
  const floatCoin = (label: string) => {
    const id = ++coinId.current;
    setCoins((c) => [...c, { id, label }]);
    window.setTimeout(() => setCoins((c) => c.filter((k) => k.id !== id)), 1000);
  };

  const complete = target != null && total === target;
  const needsAuthor = !!config.askTotal && complete && !authored && !won;
  const authorTiles = useMemo(() => {
    if (target == null) return [] as number[];
    const opts = [target, Math.max(0, target - 1), target + 1];
    const rot = target % 3; // vary the correct tile's position by target
    return opts.slice(rot).concat(opts.slice(0, rot));
  }, [target]);
  const familyFull = isCreate && target != null && family.length >= fullFamilySize(target);

  // ── ref contract ─────────────────────────────────────────────────────────
  const reset = useCallback(() => {
    wonRef.current = false;
    setWon(false);
    setT1(config.prefill?.tray === 1 ? config.prefill.count : 0);
    setT2(config.prefill?.tray === 2 ? config.prefill.count : 0);
    setPhase(1);
    setUsedCombos([]);
    setFamily([]);
    setFb(null);
    setChosen(isCreate ? null : (config.target ?? null));
    setCoachShort(false); setWiggle(null); setCheer(false); setCelebrate(false); setCombining(false); setAuthored(false); setCoins([]);
    setLastTray(null);
  }, [config.prefill, config.target, isCreate]);

  useImperativeHandle(
    fwdRef,
    () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }),
    [reset],
  );

  const solve = useCallback(() => {
    if (wonRef.current) return;
    wonRef.current = true;
    setWon(true);
    setCheer(true);
    setCelebrate(true);
    playOrderComplete();
    onWin?.();
  }, [onWin]);

  // ── candy add / remove (the felt loop) ───────────────────────────────────
  /** The box is exactly full. Name the total and point at the button that
   *  finishes the bond, so "you cannot add more" is never a dead tap. */
  /** The second line under the order: the COMPOSITION the order asks for. Stating
   *  only the total let a child satisfy every customer by tapping one jar. */
  const orderHint = config.orderHint ?? (() => {
    const sp = config.orderSplit;
    if (sp?.pink != null && sp?.blue != null) return `Make it with ${sp.pink} pink and ${sp.blue} blue.`;
    if (sp?.pink != null) return `Put ${sp.pink} in the pink jar. How many blue?`;
    if (sp?.blue != null) return `Put ${sp.blue} in the blue jar. How many pink?`;
    if (config.requireTenPart) return "Fill a whole TEN in one jar, then add the rest.";
    if (config.requireBothParts) return "Use BOTH jars: some pink and some blue.";
    return null;
  })();
  const fullBoxMsg = () =>
    isCreate
      ? `That's ${target}! Tap "Add this way" to put it on your wall.`
      : cust
        ? `That's ${target}! Give ${cust.name.split(" ")[0]} the box.`
        : `That's ${target}! Give the box.`;
  const add = (tray: 1 | 2) => {
    if (won) return;
    if ((tray === 1 ? t1 : t2) >= maxPerTray) return;
    const live = totalRef.current;
    // At the ceiling, say WHY rather than swallowing the tap — a refusal with no
    // reason teaches nothing. At exactly the whole the true thing to say is not
    // "too many", it is "that is it, now give the box".
    if (live >= maxTotal) {
      if (target != null && live === target) setFb({ tone: "coach", msg: fullBoxMsg() });
      else {
        setWiggle(t1 >= t2 ? 1 : 2);
        setFb({ tone: "coach", msg: `That's already more than ${target}! Tap a − button to take some out.` });
      }
      return;
    }
    totalRef.current = live + 1;
    setCoachShort(false); setWiggle(null); setAuthored(false);
    // the tap that FILLS the box says so, and names the next move (unless askTotal
    // is on, where the sentence-tiles above are the next move).
    setFb(target != null && live + 1 === target && !config.askTotal ? { tone: "coach", msg: fullBoxMsg() } : null);
    if (tray === 1) setT1((n) => Math.min(maxPerTray, n + 1));
    else setT2((n) => Math.min(maxPerTray, n + 1));
    setLastTray(tray);
    playPlaceTopping();
  };
  const remove = (tray: 1 | 2) => {
    if (won) return;
    setFb(null); setCoachShort(false); setWiggle(null); setAuthored(false);
    if (tray === 1) setT1((n) => Math.max(0, n - 1));
    else setT2((n) => Math.max(0, n - 1));
    playPlaceTopping();
  };


  // ── ship the order ───────────────────────────────────────────────────────
  const ship = () => {
    if (won || target == null) return;
    if (total !== target) {
      const diff = Math.abs(target - total);
      if (total < target) {
        setCoachShort(true);
        setFb({ tone: "coach", msg: `Almost! You need ${diff} more ${diff === 1 ? "candy" : "candies"} to make ${target}. Tap a jar!` });
      } else {
        setWiggle(t1 >= t2 ? 1 : 2);
        setFb({ tone: "coach", msg: `Ooh, ${diff} too many! Tap a − button ${diff === 1 ? "one time" : `${diff} times`} to take ${diff === 1 ? "one out" : "some out"}.` });
      }
      return;
    }
    // askTotal (predict + author-the-sentence): the child must place the total to
    // finish "a + b = ?" before the box can be given.
    if (config.askTotal && !authored) {
      setFb({ tone: "coach", msg: `Finish the sentence! What do ${t1} and ${t2} make? Tap it above.` });
      return;
    }
    // The composition the order asked for. Checked BEFORE the bond is banked, so a
    // one-jar total is refused with the reason rather than quietly accepted.
    if (config.requireBothParts && (t1 === 0 || t2 === 0)) {
      setWiggle(t1 === 0 ? 1 : 2);
      setFb({ tone: "coach", msg: `${first || "This order"} wants a MIX. Put some in the pink jar AND some in the blue jar.` });
      return;
    }
    const sp = config.orderSplit;
    if (sp?.pink != null && t1 !== sp.pink) {
      setWiggle(1);
      setFb({ tone: "coach", msg: `The order asks for ${sp.pink} pink. You have ${t1}. Fix the pink jar first.` });
      return;
    }
    if (sp?.blue != null && t2 !== sp.blue) {
      setWiggle(2);
      setFb({ tone: "coach", msg: `The order asks for ${sp.blue} blue. You have ${t2}. Fix the blue jar first.` });
      return;
    }
    if (config.requireTenPart && t1 !== 10 && t2 !== 10) {
      setWiggle(t1 >= t2 ? 1 : 2);
      setFb({ tone: "coach", msg: `Fill a whole TEN in one jar first, then put the rest in the other jar.` });
      return;
    }
    const key = bondKey(t1, t2);
    const flip = bondKey(t2, t1);
    // Default distinctness ON in the "different way" phase + create mode, so the
    // second bond must genuinely differ even if a task forgets requireDistinctSplits.
    const needDistinct = (isCreate || (config.phases === 2 && phase === 2) || !!config.usedAlready?.length) && (config.requireDistinctSplits ?? true);
    if (needDistinct && (usedCombos.includes(key) || usedCombos.includes(flip))) {
      // A pair seeded by `usedAlready` came from the STORY, not from this child —
      // "you already made it" would be false for a child who never built it.
      const fromStory = (config.usedAlready ?? []).some(([a, b]) => bondKey(a, b) === key || bondKey(b, a) === key);
      setFb({ tone: "coach", msg: fromStory
        ? `${t1} and ${t2} is the box ${cust ? cust.name.split(" ")[0] : "she"} already has. Find a new way, two different parts!`
        : `You already made ${target} with ${t1} and ${t2}. Find a new way, two different parts!` });
      return;
    }

    // a valid bond — reward it
    const nextUsed = [...usedCombos, key];
    setUsedCombos(nextUsed);
    playDing();
    floatCoin("+1 ⭐");
    setCheer(true);
    window.setTimeout(() => setCheer(false), 900);

    if (isCreate) {
      const nextFamily = [...family, `${t1} + ${t2}`];
      setFamily(nextFamily);
      if (nextFamily.length >= fullFamilySize(target)) {
        // The wall is FULL — the whole family is found. That final way IS the
        // win: no separate "wrap" step (that second button confused kids). Keep
        // the winning pair on the trays, dramatize the combine, then solve.
        combineParts.current = { a: t1, b: t2, whole: target };
        setCombining(true);
        window.setTimeout(() => setCombining(false), 1300);
        setFb({ tone: "win", msg: `WOW! You found ALL ${nextFamily.length} ways to make ${target}! Your box is FAMOUS in Berry Woods! 🌟` });
        solve();
        return;
      }
      setFb({ tone: "win", msg: `${t1} + ${t2} = ${target}. A new way on your wall! Find another way.` });
      setT1(0); setT2(0);
      return;
    }

    if (config.phases === 2 && phase === 1) {
      setFb({ tone: "win", msg: `${t1} + ${t2} = ${target}. Now make ${target} a DIFFERENT way!` });
      setPhase(2);
      setAuthored(false);
      setT1(0); setT2(0);
      return;
    }

    // final win for this order — dramatize the COMBINE (two flavors → one box) first
    combineParts.current = { a: t1, b: t2, whole: target };
    setCombining(true);
    window.setTimeout(() => setCombining(false), 1300);
    // doneText names the make-a-ten payoff, so it may only be shown when the
    // child ACTUALLY made a ten. Building 6 and 7 and being told "10 + 3 = 13"
    // is the words contradicting what the child just did.
    const madeATen = t1 === 10 || t2 === 10;
    const winMsg = config.doneText && (!config.tenOnly || madeATen)
      ? config.doneText
      : madeATen || !config.tenOnly
        ? (cust ? cust.done : `${t1} + ${t2} = ${target}. Order complete!`)
        : `${t1} + ${t2} = ${target}. That works too! Filling a whole ten first is the quick way.`;
    setFb({ tone: "win", msg: winMsg });
    solve();
  };

  // ── order line ───────────────────────────────────────────────────────────
  const orderLine = useMemo(() => {
    if (isCreate) return chosen == null ? "Pick a number, then find every pair of parts that makes it!" : `Find every pair of parts that makes ${chosen}!`;
    if (phase === 2) return config.extOrderText ?? (cust ? cust.ext(target ?? 0) : `Make ${target} a different way!`);
    return config.orderText ?? (cust ? cust.order(target ?? 0) : `I need exactly ${target} candies!`);
  }, [isCreate, chosen, phase, config.extOrderText, config.orderText, cust, target]);

  // ── ten-frame cells (pink = tray1, blue = tray2, empty = missing) ─────────
  // the ten-frame is `frame` boxes, but if the child OVERSHOOTS it must never lie: it
  // grows to hold every candy so it always agrees with the jars + the equation.
  const cells = Array.from({ length: Math.max(frame, t1 + t2) }, (_, i) => (i < t1 ? "p" : i < t1 + t2 ? "b" : "e")) as ("p" | "b" | "e")[];
  const filledIdx = t1 + t2 - 1; // the box that just filled (for the pop)

  // warmth-as-score: the shop glows warmer with progress
  const warmth = isCreate
    ? (target ? Math.min(family.length / fullFamilySize(target), 1) : 0)
    : won ? 1 : config.phases === 2 ? (phase - 1) * 0.5 + Math.min(total / (target || 1), 1) * 0.4 : Math.min(total / (target || 1), 1) * 0.8;

  // ── bubbles + HUD ─────────────────────────────────────────────────────────
  const orderBubble = cust ? (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: 1, color: "#c26a2b", marginBottom: 3 }}>{cust.name}</div>
      <div>{orderLine}</div>
    </div>
  ) : null;

  const tinyBubble = fb
    ? <span style={{ color: fb.tone === "win" ? "#2a7d2a" : "#9a6a1a" }}>{fb.msg}</span>
    : (!cust ? <span>{orderLine}</span> : null);

  const waysCount = isCreate ? family.length : usedCombos.length;
  const hudRight = waysCount > 0 ? (
    <div style={{ background: "rgba(255,255,255,.9)", border: "2px solid #ffd7b0", borderRadius: 10, padding: "5px 10px", fontWeight: 800, color: "#a3702a", fontSize: 14 }}>⭐ {waysCount} way{waysCount === 1 ? "" : "s"}</div>
  ) : null;

  const familyGoal = target ? fullFamilySize(target) : 0;

  // ── THE BOARD = a zoomed-in slice of the shop COUNTER (not the whole shop —
  //    that lives in the rail). THREE layers so it resizes perfectly on any device:
  //    (L3a) an UNSCALED answer banner on top, (L1+L2) a fixed 1040×720 counter
  //    canvas scaled-to-fit (art + jars locked together), (L3b) an UNSCALED control
  //    dock below. Chrome never scales below the tap/legibility floor; décor bleeds
  //    to fill so there are never letterbox bars. ──
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wrap = wrapRef.current, stage = stageRef.current;
    if (!wrap || !stage) return;
    const measure = () => {
      const s = Math.max(0.42, Math.min(1.4, Math.min(wrap.clientWidth / 1180, wrap.clientHeight / 724)));
      stage.style.setProperty("--s", String(s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Tiny dips his scoop for a beat whenever a candy is added.
  const [scooping, setScooping] = useState(false);
  const prevTotal = useRef(0);
  useEffect(() => {
    if (total > prevTotal.current && !won) {
      setScooping(true);
      const t = setTimeout(() => setScooping(false), 430);
      prevTotal.current = total;
      return () => clearTimeout(t);
    }
    prevTotal.current = total;
  }, [total, won]);

  void warmth; void orderBubble; void tinyBubble; void hudRight;
  const pickN = config.chooseFrom?.length ? config.chooseFrom : [5, 6, 7, 8, 9, 10];
  const cap1 = config.prefill?.tray === 1 && (config.prefill?.count ?? 0) > 0;
  const cap2 = config.prefill?.tray === 2 && (config.prefill?.count ?? 0) > 0;
  const showPicker = isCreate && chosen == null;
  // Passed as `addDisabled`, NOT `disabled`. Wiring the per-tray cap to the whole
  // JarControl also greyed out the − paddle, so a child who tapped one jar up to the
  // target could no longer take one back — against the read-aloud on that very step
  // ("Too many? Take one back... You never start over!"). The only escape was ↺,
  // which in Olive's create step wipes every pair already earned on the wall.
  const maxT = maxPerTray;

  const first = cust ? cust.name.split(" ")[0] : "";
  const dotsShown = Math.min(target ?? 5, 10);
  return (
    <div className="relative w-full h-full" style={{ background: "#f6dfc4", color: "#4a2f22", overflow: "hidden" }}>
      <div ref={wrapRef} className="relative w-full h-full" style={{ overflow: "hidden" }}>
        {/* décor bleed so a differently-shaped container never shows empty bars */}
        <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(ellipse 74% 44% at 50% 18%,rgba(255,240,212,.62),transparent 70%),repeating-linear-gradient(90deg,#ffeedd 0 54px,#f6dfc4 54px 58px,#ffeedd 58px 112px,#ffdfe6 112px 116px)" }} />

        {/* ══ the fixed 1180×724 candy-shop frame, scaled to fit ══ */}
        <div ref={stageRef} className="absolute" style={{ left: "50%", top: "50%", width: 1180, height: 724, transform: "translate(-50%,-50%) scale(var(--s,1))", transformOrigin: "center center", overflow: "hidden", background: "#f6dfc4" }}>

          {/* striped candy-shop wall */}
          <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(ellipse 74% 44% at 50% 18%,rgba(255,240,212,.62),transparent 70%),repeating-linear-gradient(90deg,#ffeedd 0 54px,#f6dfc4 54px 58px,#ffeedd 58px 112px,#ffdfe6 112px 116px)" }} />
          {/* top shelf valance */}
          <div aria-hidden className="absolute left-0 right-0 top-0" style={{ height: 24, background: "linear-gradient(#fff9ee,#f2ddbe 55%,#dfc094)", borderBottom: "3px solid #c69a64", zIndex: 6 }} />
          {/* pink scalloped awning */}
          <div aria-hidden className="absolute left-0 right-0" style={{ top: 24, height: 14, background: "repeating-linear-gradient(90deg,#ee6f9d 0 30px,#fff8ec 30px 60px)", zIndex: 6 }}>
            <div style={{ position: "absolute", bottom: -11, left: 0, right: 0, height: 12, background: "radial-gradient(circle at 10px 0,#ee6f9d 10px,transparent 11px) 0 0 / 20px 12px repeat-x" }} />
          </div>
          {/* bunting flags — left + right */}
          <div aria-hidden className="absolute" style={{ left: 76, top: 48, height: 32, display: "flex", zIndex: 5 }}>
            {["#ff8fb8", "#ffe081", "#9fd9f5", "#b6e39a", "#ff8fb8"].map((c, i) => (
              <div key={i} style={{ width: 32, height: 32, background: c, clipPath: "polygon(0 0,100% 0,50% 100%)", transformOrigin: "top center", animation: `cd-sway ${3.1 + i * 0.28}s ease-in-out infinite` }} />
            ))}
          </div>
          <div aria-hidden className="absolute" style={{ right: 76, top: 48, height: 32, display: "flex", zIndex: 5 }}>
            {["#ff8fb8", "#ffe081", "#9fd9f5", "#b6e39a", "#ff8fb8"].map((c, i) => (
              <div key={i} style={{ width: 32, height: 32, background: c, clipPath: "polygon(0 0,100% 0,50% 100%)", transformOrigin: "top center", animation: `cd-sway ${3.1 + i * 0.28}s ease-in-out infinite` }} />
            ))}
          </div>
          {/* twinkle stars */}
          {[{ x: 66, y: 206, s: 12, d: 0 }, { x: 116, y: 372, s: 11, d: 1.1 }, { x: 1064, y: 180, s: 13, d: .5 }, { x: 1122, y: 274, s: 12, d: .8 }].map((t, i) => (
            <div key={i} aria-hidden className="absolute" style={{ left: t.x, top: t.y, width: t.s, height: t.s, background: "#fff3c4", clipPath: "polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)", animation: `cd-twinkle ${2.6 + i * 0.3}s ease-in-out ${t.d}s infinite`, zIndex: 3 }} />
          ))}

          {showPicker ? (
            <>
              <div className="absolute left-0 right-0 text-center" style={{ top: 104, fontWeight: 900, color: "#7a3b12", fontSize: 30, zIndex: 8 }}>Pick a number to find its number bonds 🍬</div>
              <div className="absolute inset-0 flex flex-wrap items-center justify-center" style={{ gap: 22, padding: 130 }}>
                {pickN.map((n) => (
                  <button key={n} onClick={() => setChosen(n)} style={{ fontSize: 44, fontWeight: 900, borderRadius: 22, padding: "22px 34px", background: GOLD, color: "#4a2f22", boxShadow: "0 6px 0 #cf9a2f", border: "none", cursor: "pointer" }}>{n}</button>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* ── progress dots pill ── */}
              {target != null && (
                <div className="absolute left-0 right-0 flex justify-center" style={{ top: 52, zIndex: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 18px", borderRadius: 999, background: "rgba(30,20,12,.82)", boxShadow: "0 3px 10px rgba(0,0,0,.34),inset 0 0 0 1px rgba(255,255,255,.1)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {Array.from({ length: dotsShown }, (_, i) => {
                        const done = i < Math.min(total, dotsShown);
                        const cur = i === total && total < target && total < dotsShown;
                        return <div key={i} style={{ width: 15, height: 15, borderRadius: 999, background: done ? "#7CFC98" : cur ? "#ffd36b" : "rgba(255,255,255,.2)", border: `2px solid ${done ? "#46b869" : cur ? "#e0a83a" : "rgba(255,255,255,.4)"}`, boxShadow: done ? "0 0 8px rgba(124,252,152,.7)" : cur ? "0 0 10px rgba(255,211,107,.95)" : "none", animation: cur ? "cd-pulse 1s ease-in-out infinite" : undefined }} />;
                      })}
                    </div>
                    <span className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: "#fff2da" }}>{Math.min(total, target)}/{target}</span>
                  </div>
                </div>
              )}
              {/* ── order banner ── */}
              {target != null && (
                <div className="absolute left-0 right-0 flex justify-center" style={{ top: 104, zIndex: 8, padding: "0 20px" }}>
                  <div style={{ padding: "9px 26px", borderRadius: 999, background: "rgba(255,247,230,.94)", boxShadow: "0 3px 9px rgba(90,45,15,.24)", whiteSpace: "nowrap", maxWidth: "100%", textAlign: "center" }}>
                    <span style={{ fontSize: 25, fontWeight: 800, color: "#7a3b12" }}>
                      {isCreate
                        ? <>Show me the ways to make <span style={{ fontWeight: 900, color: "#c26a2b" }}>{target}</span>!</>
                        : phase === 2
                          ? <>🔔 {first || "Make"} wants <span style={{ fontWeight: 900, color: "#c26a2b" }}>{target}</span> a NEW way</>
                          : cust
                            ? <>🔔 {first} needs exactly <span style={{ fontWeight: 900, color: "#c26a2b" }}>{target}</span> candies</>
                            : <>🎯 Make exactly <span style={{ fontWeight: 900, color: "#c26a2b" }}>{target}</span> candies</>}
                    </span>
                    {orderHint && !isCreate && (
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#a8703a", marginTop: 1, textAlign: "center" }}>{orderHint}</div>
                    )}
                  </div>
                </div>
              )}

              {/* ── askTotal: tap the total to finish the sentence ── */}
              {needsAuthor && (
                <div className="absolute left-0 right-0 flex justify-center" style={{ top: 150, zIndex: 13 }}>
                  <div className="flex items-center" style={{ gap: 8, background: "rgba(255,253,247,.97)", border: "2px solid #e7b98d", borderRadius: 16, padding: "6px 12px 7px", boxShadow: "0 6px 14px rgba(90,50,20,.22)", whiteSpace: "nowrap" }}>
                    <span style={{ fontWeight: 800, color: "#8a5a3a", fontSize: 14 }}>tap the total 👇</span>
                    {authorTiles.map((n) => (
                      <button key={n} onClick={() => {
                        if (n === target) { setAuthored(true); playDing(); floatCoin("✓"); setFb(null); }
                        else { setWiggle(t1 >= t2 ? 1 : 2); setFb({ tone: "coach", msg: `Not quite! Count them all: ${t1} and ${t2} more.` }); }
                      }} style={{ fontSize: 22, fontWeight: 900, width: 48, height: 48, borderRadius: 12, background: GOLD, color: "#4a2f22", border: "2.5px solid #cf9a2f", boxShadow: "0 3px 0 #cf9a2f", cursor: "pointer" }}>{n}</button>
                    ))}
                  </div>
                </div>
              )}

              {/* ══ EQUATION (part jar + part jar = whole box) + TINY — one centred
                  flex, so a WIDER box (bigger number) pushes Tiny right and they never
                  overlap. Bottom-anchored so everything stands on the counter. ══ */}
              <div className="absolute" style={{ left: 0, right: 0, bottom: 256, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 26, padding: "0 30px", zIndex: 9 }}>
                <div style={{ display: "flex", alignItems: "stretch", justifyContent: "center", gap: isWide ? 14 : 20 }}>
                  {/* pink part */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <TagPill label="part" bg={PINK} fg="#fff" shadow="#d33a70" />
                    <div style={{ flex: 1, marginTop: 15, display: "flex", alignItems: "flex-end" }}>
                      <div style={{ transform: "scale(1.06)", transformOrigin: "bottom center" }}>
                        <JarControl tray={1} count={t1} col={PINK} onAdd={() => add(1)} onRemove={() => remove(1)} capped={cap1} wiggle={wiggle === 1} lastFilled={lastTray === 1} disabled={won} addDisabled={t1 >= maxT} />
                      </div>
                    </div>
                  </div>
                  <EqOp sign="+" />
                  {/* blue part */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <TagPill label="part" bg={BLUE} fg="#fff" shadow="#3a6cc9" />
                    <div style={{ flex: 1, marginTop: 15, display: "flex", alignItems: "flex-end" }}>
                      <div style={{ transform: "scale(1.06)", transformOrigin: "bottom center" }}>
                        <JarControl tray={2} count={t2} col={BLUE} onAdd={() => add(2)} onRemove={() => remove(2)} capped={cap2} wiggle={wiggle === 2} lastFilled={lastTray === 2} disabled={won} addDisabled={t2 >= maxT} />
                      </div>
                    </div>
                  </div>
                  <EqOp sign="=" />
                  {/* whole box — grows with the number */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <TagPill label="whole" bg={GOLD} fg="#4a2f22" shadow="#cf9a2f" />
                    <div style={{ flex: 1, marginTop: 15, display: "flex", alignItems: "flex-end" }}>
                      <div style={{ position: "relative", padding: "22px 18px 14px", borderRadius: 20, background: "linear-gradient(#fffdf6,#fdeede)", border: "5px solid #e0a86a", boxShadow: "0 12px 22px rgba(90,45,15,.28)" }}>
                        <div style={{ position: "absolute", top: -15, left: "50%", transform: "translateX(-50%)", padding: "4px 18px", borderRadius: 10, background: "#e0a86a", color: "#fff", fontSize: 15, fontWeight: 800, whiteSpace: "nowrap", boxShadow: "0 2px 5px rgba(90,45,15,.24)" }}>🎁 the candy box</div>
                        <BoxFrame cells={cells} frame={frame} complete={complete} filledIdx={filledIdx} coachShort={coachShort} />
                        <div style={{ marginTop: 12, display: "flex", alignItems: "baseline", justifyContent: "center", gap: 8 }}>
                          <span key={total} className="tabular-nums" style={{ fontSize: 40, fontWeight: 900, lineHeight: 1, color: complete ? "#3a9d3a" : "#a3702a", display: "inline-block", animation: "cd-bump .3s ease" }}>{total}</span>
                          <span style={{ fontSize: 20, fontWeight: 800, color: "#8a5a3a" }}>of {target}{complete ? " ✓" : ""}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* TINY — the host, standing right of the box; the flex shifts him as the box grows */}
                <div style={{ position: "relative", width: 168, alignSelf: "flex-end", zIndex: 10 }}>
                  <div aria-hidden style={{ position: "absolute", left: "50%", bottom: 2, transform: "translateX(-50%)", width: 122, height: 16, borderRadius: "50%", background: "rgba(70,35,12,.3)", filter: "blur(4px)" }} />
                  <div style={{ transformOrigin: "bottom center", animation: cheer || won ? "cd-cheer .8s ease infinite" : "cd-bob 3.6s ease-in-out infinite" }}>
                    {cheer || won ? <CastArt name="tiny-cheer" /> : scooping ? <CastArt name="tiny-scoop" /> : <CastAnim name="tiny-idle" blinkDur={4.6} />}
                  </div>
                </div>
              </div>

              {/* coin float (+1 ⭐) */}
              {coins.map((c) => (
                <div key={c.id} aria-hidden className="absolute" style={{ left: "50%", bottom: 300, transform: "translateX(-50%)", color: "#c26a2b", fontWeight: 900, fontSize: 24, animation: "cd-coin 1s ease forwards", zIndex: 15, pointerEvents: "none" }}>{c.label}</div>
              ))}

              {/* create-mode bond wall (kept; no shop reference for it) */}
              {isCreate && chosen != null && (() => {
                const n = chosen;
                const found = new Set(family.map((b) => { const [a, c] = b.split(" + ").map(Number); return `${Math.min(a, c)}+${Math.max(a, c)}`; }));
                const rungs = fullFamilySize(n);
                const chip = (bg: string, val: string | number, dashed?: boolean) => (
                  <span style={{ display: "inline-grid", placeItems: "center", minWidth: 26, height: 26, borderRadius: 7, background: bg, color: dashed ? "#b28a5c" : "#fff", fontSize: 15, fontWeight: 900, border: dashed ? "2px dashed #cda876" : "2px solid rgba(0,0,0,.08)" }}>{val}</span>
                );
                return (
                  <div className="absolute" style={{ right: 16, top: 150, background: "linear-gradient(180deg,#f6e3cf,#eed0b3)", borderBottom: "6px solid #cda876", borderRadius: 12, padding: "8px 12px", zIndex: 11 }}>
                    <div style={{ fontSize: 12, textTransform: "uppercase", fontWeight: 800, color: "#b07a4e", textAlign: "center", marginBottom: 5 }}>your wall · {family.length}/{familyGoal}{familyFull ? " 🌟" : ""}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      {Array.from({ length: rungs }, (_, k) => {
                        const other = n - k;
                        const isFound = found.has(`${Math.min(k, other)}+${Math.max(k, other)}`);
                        return (
                          <div key={k} style={{ display: "flex", alignItems: "center", gap: 5, opacity: isFound ? 1 : 0.9 }}>
                            {/* A bond is unordered: the wall lists each way's two parts in a
                                NEUTRAL colour, never pink/blue — so a child who fills the PINK
                                jar with the larger amount is not told "pink = 0". */}
                            {chip("#b5794a", k)}
                            <span style={{ color: "#b07a4e", fontSize: 11, fontWeight: 800 }}>and</span>
                            {isFound ? chip("#b5794a", other) : chip("rgba(255,255,255,.4)", "?", true)}
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: "#b07a4e", textAlign: "center", marginTop: 6, opacity: 0.92 }}>🫙 an empty jar is a way too!</div>
                  </div>
                );
              })()}

              {/* feedback pill */}
              {fb && (
                <div className="absolute left-0 right-0 flex justify-center" style={{ bottom: 100, zIndex: 13, pointerEvents: "none", padding: "0 20px" }}>
                  <div style={{ textAlign: "center", fontWeight: 800, fontSize: 17, padding: "8px 20px", borderRadius: 999, background: fb.tone === "win" ? "#e2f7e2" : "#fff4d6", color: fb.tone === "win" ? "#2a7d2a" : "#9a6a1a", boxShadow: "0 4px 12px rgba(90,50,20,.2)", maxWidth: "82%" }}>{fb.msg}</div>
                </div>
              )}
            </>
          )}

          {/* ── the wooden COUNTER shelf the candies stand on (bleeds past the edges) ── */}
          <div aria-hidden className="absolute" style={{ left: -30, right: -30, top: 466, zIndex: 2, filter: "drop-shadow(0 10px 11px rgba(90,45,15,.3))" }}>
            <div style={{ height: 20, borderRadius: 6, background: "linear-gradient(#c98f52,#a8703f 55%,#8a5a32)", border: "3px solid #7a4a26", boxShadow: "inset 0 3px 0 rgba(255,232,192,.5)" }} />
            <div style={{ height: 7, margin: "0 18px", background: "linear-gradient(#7a4a26,#5f3b1f)", borderRadius: "0 0 6px 6px" }} />
          </div>

          {/* ── CTA row: reset + give ── */}
          {!showPicker && target != null && (
            <div className="absolute left-0 right-0 flex items-center justify-center" style={{ bottom: 26, gap: 18, zIndex: 12 }}>
              <button onClick={() => { if (!won) reset(); }} title="start over" style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(255,255,255,.72)", border: "2px solid #d9b891", color: "#96704e", fontSize: 24, fontWeight: 800, cursor: "pointer" }}>↺</button>
              {isCreate ? (
                // ONE button — each valid way lights a jar on the wall; the LAST way auto-wins.
                <button onClick={ship} style={{ height: 62, padding: "0 34px", borderRadius: 18, background: complete ? GOLD : "#f7e2b8", border: "2px solid #d9a441", boxShadow: "0 3px 0 #d9a441", color: "#7a4a1c", fontSize: 24, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap", animation: complete && !won ? "cd-bump .7s ease infinite" : undefined }}>Add this way ➕</button>
              ) : (
                <button onClick={ship} style={{ height: 62, padding: "0 36px", borderRadius: 18, background: complete ? GOLD : "#f7e2b8", border: "2px solid #d9a441", boxShadow: complete ? "0 3px 0 #d9a441, 0 0 0 5px rgba(244,185,66,.4)" : "0 3px 0 #d9a441", color: "#7a4a1c", fontSize: 26, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap", animation: complete && !won ? "cd-bump .7s ease infinite" : undefined }}>{cust ? `Give ${first} the box` : "Give the box 🎁"}</button>
              )}
            </div>
          )}

          {/* vignette */}
          <div aria-hidden className="absolute inset-0" style={{ pointerEvents: "none", zIndex: 14, background: "radial-gradient(128% 82% at 50% 42%,transparent 48%,rgba(112,52,26,.2))" }} />
        </div>

        {combining && combineParts.current && <CombineOverlay a={combineParts.current.a} b={combineParts.current.b} whole={combineParts.current.whole} />}
        {celebrate && <Confetti />}
      </div>
      <CandyKeyframes />
    </div>
  );
}
