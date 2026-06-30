import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Sky / Cliff climb-stage — a vertical climb, now with optional GAPS to jump.
 *
 * The kid stacks `Move up` (+1) and `Jump over` (+2) — ideally inside a
 * `repeat` loop. Win = land on the GOAL height exactly without falling.
 *   - "sky": blue sky + clouds + ⭐ (Robo's cloud climb). Pure flap-count.
 *   - "cliff": a night rock wall with COUNTABLE stone ledges + a 🧀 at the top,
 *     a live "Climbed: N" counter, and optional `gaps` (missing ledges). Move-up
 *     INTO a gap → Tiny falls; Jump (+2) leaps OVER a gap. So it combines loops
 *     (repeat the climb), counting (count the ledges), and jump (clear the gaps).
 *
 * Same MazeStageRef contract as MazeStage (handlers.move/jump, reset, getResult).
 */

export type SkyConfig = {
  /** The GOAL height. Win = land here exactly (not over) without falling. */
  targetFlaps?: number;
  /** Free-play: any height ≥1 wins; no fixed goal. */
  free?: boolean;
  /** (cliff) Heights with NO ledge — a Move-up that lands here = fall; you
   *  must Jump (+2) OVER them. The goal height must NOT be a gap. */
  gaps?: number[];
  robotEmoji?: string;
  /** Optional PNG sprite that replaces the climber emoji (graceful: emoji if
   *  missing). */
  robotImage?: string;
  targetEmoji?: string;
  theme?: "sky" | "cliff" | "stairs";
  /** (stairs) A generated staircase ARTWORK to climb ON. When set + loadable,
   *  the stage renders this image full-bleed and positions the mouse/goal on
   *  the art's steps (geometry below). Falls back to the CSS staircase if the
   *  image is missing — so the lesson works before the art is generated. */
  bgImage?: string;
};

const STEP = 320;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const GROUND = 12;
const TOP = 80;

export const SkyStage = forwardRef<MazeStageRef, { config: SkyConfig; solved?: boolean }>(
  function SkyStage({ config, solved = false }, ref) {
    const target = Math.max(1, config.targetFlaps ?? 1);
    const free = !!config.free;
    const stairs = config.theme === "stairs" || config.theme === "cliff";
    const robot = config.robotEmoji ?? (stairs ? "🐭" : "🐲");
    const robotImage = config.robotImage;
    // The climber glyph — a PNG sprite when provided, the emoji otherwise; 😵 on a fall.
    const climber = (size: number, filter: string) =>
      crashed ? (
        <span style={{ fontSize: size, display: "inline-block", filter }}>😵</span>
      ) : robotImage ? (
        <img src={robotImage} alt="" style={{ width: size * 1.3, height: size * 1.3, objectFit: "contain", imageRendering: "pixelated", display: "inline-block", filter }} />
      ) : (
        <span style={{ fontSize: size, display: "inline-block", filter }}>{robot}</span>
      );
    const goalEmoji = config.targetEmoji ?? (stairs ? "🧀" : "⭐");
    const gaps = new Set(stairs ? (config.gaps ?? []) : []);

    const [height, setHeight] = useState(0);
    const [crashed, setCrashed] = useState(false);
    const [bgError, setBgError] = useState(false);
    const heightRef = useRef(0);
    const crashedRef = useRef(false);
    // Re-try the art when the level (and its bgImage) changes.
    useEffect(() => { setBgError(false); }, [config.bgImage]);

    const stepPct = free ? 13 : (TOP - GROUND) / target;
    const goalBottom = GROUND + (free ? 0 : target * stepPct);
    const sparkBottom = GROUND + Math.min(height, target + 2) * stepPct;

    const land = async (delta: number) => {
      if (crashedRef.current) return;
      heightRef.current += delta;
      setHeight(heightRef.current);
      if (gaps.has(heightRef.current)) {
        crashedRef.current = true;
        setCrashed(true);
      }
      await sleep(STEP);
    };

    const handlers: StageHandlers = {
      move: async (direction: string) => { if (direction === "up") await land(1); },
      jump: async () => { await land(2); },
      pathClear: async () => true,
      isSolved: () => false, // run every step so over-climb / fall is detectable
      say: async () => {},
      showCharacter: async () => {},
      hideCharacter: async () => {},
      setBackground: async () => {},
      showAnswerButtons: async () => false,
      bumpScore: () => {},
      resetScore: () => {},
      celebrate: async () => {},
    };

    useImperativeHandle(ref, () => ({
      handlers,
      reset() {
        heightRef.current = 0; crashedRef.current = false;
        setHeight(0); setCrashed(false);
      },
      getResult() {
        if (crashedRef.current) return "lose";
        const h = heightRef.current;
        return (free ? h >= 1 : h === target) ? "win" : "lose";
      },
    }), [target, free]);

    const won = !crashed && (solved || (!free && height === target && height > 0));
    const overshot = !crashed && !free && height > target;
    const status = crashed
      ? (stairs ? "Oh no — a broken step! Jump over it." : "Oh no, fell in the gap! Jump over it.")
      : won ? (stairs ? "🎉 You made it to the top!" : "⭐ You reached the star!")
      : overshot ? (stairs ? "Too far! No step there. Try fewer." : "Too high! Try fewer.")
      : height > 0 ? (stairs ? `Climbing… step ${height}` : "Spark is flapping… ✨")
      : free ? "Free climb — add steps and press ▶ Play!"
      : (stairs ? "Press ▶ Play to climb the stairs." : "Spark is on the ground — press ▶ Play.");
    const statusColor = won ? "#0a8f5f" : (crashed || overshot) ? "#b91c1c" : "#475569";
    const statusDot = won ? "#10b981" : (crashed || overshot) ? "#ef4444" : "#94a3b8";

    if (stairs) {
      const countColor = (crashed || overshot) ? "#ef4444" : won ? "#10b981" : "#fcd9a8";

      // ART-BACKED render: climb ON a generated staircase image. Geometry maps
      // "step k" → a point on the art (steps ascend bottom-left → upper-right).
      // Tune SX0/SDX/SY0/SDY to the actual art once it's generated.
      const art = config.bgImage;
      if (art && !bgError) {
        const SX0 = 24, SDX = 5.0, SY0 = 12, SDY = 7.2; // % — tuned to the art
        const sx = (k: number) => SX0 + k * SDX;
        const syb = (k: number) => SY0 + k * SDY;
        const topK = free ? 10 : target;
        const mk = Math.max(0, Math.min(height, topK + (free ? 0 : 1)));
        return (
          <div className="relative w-full h-full overflow-hidden" style={{ background: "#16131f" }}>
            <img src={art} alt="" onError={() => setBgError(true)} className="absolute inset-0 w-full h-full" style={{ objectFit: "cover" }} />
            {/* goal marker on the art's step N (Pib at the top for the final climb) */}
            {!free && (
              <div className="absolute" style={{ left: `${sx(topK)}%`, bottom: `${syb(topK)}%`, transform: "translate(-50%,0)" }}>
                <span style={{ fontSize: 26, filter: "drop-shadow(0 0 9px rgba(255,205,90,0.85))" }}>{goalEmoji}</span>
              </div>
            )}
            {/* broken steps — a crack the kid must Jump over */}
            {Array.from(gaps).map((g) => (
              <div key={g} className="absolute" style={{ left: `${sx(g)}%`, bottom: `${syb(g)}%`, transform: "translate(-50%,0)" }}>
                <span style={{ fontSize: 18, filter: "drop-shadow(0 0 6px rgba(239,68,68,0.8))" }}>💥</span>
              </div>
            ))}
            {/* Tiny climbing on the art */}
            <div className="absolute" style={{ left: `${sx(mk)}%`, bottom: `${syb(mk)}%`, transform: "translate(-50%,0)", transition: "left .28s ease, bottom .28s ease", animation: crashed ? "none" : "cf-step-bob 1.4s ease-in-out infinite" }}>
              {climber(30, crashed ? "grayscale(0.6)" : "drop-shadow(0 3px 6px rgba(0,0,0,0.55))")}
            </div>
            <div className="absolute" style={{ left: 12, top: 12, background: "rgba(0,0,0,0.5)", borderRadius: 11, padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14 }}>👣</span>
              <span style={{ fontSize: 16, fontWeight: 900, color: countColor }}>Steps: {height}</span>
            </div>
            <div className="absolute flex items-center gap-2" style={{ left: 12, right: 12, bottom: 12, background: "rgba(255,255,255,0.92)", borderRadius: 11, padding: "9px 12px" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusDot }} />
              <span style={{ fontSize: 12.5, fontWeight: 800, color: statusColor }}>{status}</span>
            </div>
            <style>{`@keyframes cf-step-bob{0%,100%{transform:translate(-50%,0) translateY(0)}50%{transform:translate(-50%,0) translateY(-3px)}}`}</style>
          </div>
        );
      }

      // SVG coords 0..100 (y DOWN). One CONNECTED staircase silhouette (reads as
      // stairs, not floating bars); 18% top headroom keeps the cheese in frame.
      const floorY = 90, topMargin = 18;
      const vT = free ? Math.max(7, height || 1) : target;
      const unit = (floorY - topMargin) / vT;   // rise per step
      const stepW = 68 / vT;                     // tread width
      const xL = (h: number) => 16 + (h - 1) * stepW;
      const xR = (h: number) => 16 + h * stepW;
      const treadY = (h: number) => floorY - h * unit;
      const pts: Array<[number, number]> = [[16, floorY]];
      for (let h = 1; h <= vT; h++) { pts.push([xL(h), treadY(h)]); pts.push([xR(h), treadY(h)]); }
      pts.push([xR(vT), floorY]);
      const poly = pts.map((p) => p.join(",")).join(" ");
      const onStep = Math.max(1, Math.min(height, vT));
      const atFloor = height < 1 && !crashed;
      const mLeft = atFloor ? 10 : (xL(onStep) + xR(onStep)) / 2;
      const mBottom = atFloor ? (100 - floorY) : (100 - treadY(onStep));
      const capH = Math.min(2.4, unit * 0.45);
      return (
        <div className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(160deg, #2c3350 0%, #232a44 45%, #1a2036 100%)" }}>
          {/* moonlit window glow behind the stairs */}
          <div className="absolute" style={{ right: "7%", top: "7%", width: 64, height: 84, borderRadius: 8, background: "linear-gradient(180deg, rgba(150,170,220,0.30), rgba(150,170,220,0.05))", boxShadow: "0 0 50px rgba(150,170,220,0.18)" }} />
          {/* connected staircase silhouette + tread caps + broken steps */}
          <svg className="absolute inset-0" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polygon points={poly} fill="#6e4a2b" stroke="#4d3320" strokeWidth={0.5} />
            {Array.from({ length: vT }).map((_, i) => {
              const h = i + 1;
              if (gaps.has(h)) {
                return <rect key={h} x={xL(h) + 0.6} y={treadY(h)} width={stepW - 1.2} height={unit * 0.8} fill="rgba(0,0,0,0.4)" stroke="#ef4444" strokeWidth={0.7} strokeDasharray="2 1.4" />;
              }
              return <rect key={h} x={xL(h)} y={treadY(h)} width={stepW} height={capH} fill="#c79a63" />;
            })}
          </svg>
          {/* cheese on the top step */}
          {!free && (
            <div className="absolute" style={{ left: `${(xL(vT) + xR(vT)) / 2}%`, bottom: `${100 - treadY(vT)}%`, transform: "translateX(-50%)" }}>
              <span style={{ fontSize: 28 }}>{goalEmoji}</span>
            </div>
          )}
          {/* Tiny on the current step */}
          <div className="absolute" style={{ left: `${mLeft}%`, bottom: `${mBottom}%`, transform: "translateX(-50%)", transition: "left .28s ease, bottom .28s ease", animation: crashed ? "none" : "cf-step-bob 1.4s ease-in-out infinite" }}>
            {climber(32, crashed ? "grayscale(0.6)" : "none")}
          </div>
          {/* live step counter */}
          <div className="absolute" style={{ left: 12, top: 12, background: "rgba(0,0,0,0.45)", borderRadius: 11, padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 14 }}>👣</span>
            <span style={{ fontSize: 16, fontWeight: 900, color: countColor }}>Steps: {height}</span>
          </div>
          <div className="absolute flex items-center gap-2" style={{ left: 12, right: 12, bottom: 12, background: "rgba(255,255,255,0.92)", borderRadius: 11, padding: "9px 12px" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusDot }} />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: statusColor }}>{status}</span>
          </div>
          <style>{`@keyframes cf-step-bob{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-3px)}}`}</style>
        </div>
      );
    }

    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: "#bfe6fb" }}>
        <div className="absolute inset-x-0 bottom-0" style={{ height: "30%", background: "#a7d9f5" }} />
        <div className="absolute" style={{ right: 26, top: 24, width: 42, height: 42, borderRadius: "50%", background: "#ffe08a" }} />
        <div className="absolute" style={{ left: 34, top: 40, width: 58, height: 18, borderRadius: 999, background: "#fff", opacity: 0.92, animation: "cf-sky-drift 6s ease-in-out infinite alternate" }} />
        <div className="absolute" style={{ right: 74, top: 92, width: 44, height: 15, borderRadius: 999, background: "#fff", opacity: 0.85, animation: "cf-sky-drift 7.5s ease-in-out infinite alternate-reverse" }} />
        <div className="absolute" style={{ left: "50%", top: "16%", bottom: "12%", width: 0, borderLeft: "3px dashed rgba(255,255,255,0.8)", transform: "translateX(-50%)" }} />
        {!free && (
          <div className="absolute flex flex-col items-center" style={{ left: "50%", transform: "translateX(-50%)", bottom: `${goalBottom}%`, gap: 3 }}>
            <span style={{ fontSize: 34 }}>{goalEmoji}</span>
            <span className="font-extrabold" style={{ fontSize: 9, color: "#0369a1", background: "rgba(255,255,255,0.8)", borderRadius: 6, padding: "1px 7px" }}>GOAL</span>
          </div>
        )}
        <div className="absolute" style={{ left: "50%", bottom: `${sparkBottom}%`, transition: "bottom .28s ease", animation: "cf-sky-float 2.6s ease-in-out infinite" }}>
          <span style={{ fontSize: 42 }}>{robot}</span>
        </div>
        <div className="absolute flex items-center gap-2" style={{ left: 12, right: 12, bottom: 12, background: "rgba(255,255,255,0.92)", borderRadius: 11, padding: "9px 12px" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusDot }} />
          <span style={{ fontSize: 12.5, fontWeight: 800, color: statusColor }}>{status}</span>
        </div>
        <style>{`
          @keyframes cf-sky-float{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-7px)}}
          @keyframes cf-sky-drift{0%{transform:translateX(-6px)}100%{transform:translateX(8px)}}
        `}</style>
      </div>
    );
  },
);
