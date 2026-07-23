import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Sky / Cliff climb-stage, a vertical climb, now with optional GAPS to jump.
 *
 * The kid stacks `Move up` (+1) and `Jump over` (+2), ideally inside a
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
  /** (cliff) Heights with NO ledge, a Move-up that lands here = fall; you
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
   *  image is missing, so the lesson works before the art is generated. */
  bgImage?: string;
  /** (stairs) An illustrated tread PNG tiled onto every computed step ,
   *  game-like art with robust placement (no coordinate-tuning). CSS tread if
   *  missing. */
  stepSprite?: string;
  /** (stairs) A SEAMLESS back-wall tile that repeats to fill any screen height
   *  (resolution-independent, never stretches/crops like a full-bleed bg).
   *  Falls back to the CSS gradient wall if missing. */
  bgTile?: string;
  /** (stairs) A non-interactive sleeping cat beside a step (story only in L3).
   *  `image` overrides the 🐈 emoji. */
  cat?: { step: number; image?: string };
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
    // The climber glyph, a PNG sprite when provided, the emoji otherwise; 😵 on a fall.
    const climber = (size: number, filter: string) =>
      crashed ? (
        <span style={{ fontSize: size, display: "inline-block", filter }}>😵</span>
      ) : robotImage ? (
        <OptImage src={robotImage} alt="" style={{ width: size * 1.3, height: size * 1.3, objectFit: "contain", imageRendering: "pixelated", display: "inline-block", filter }} />
      ) : (
        <span style={{ fontSize: size, display: "inline-block", filter }}>{robot}</span>
      );
    const goalEmoji = config.targetEmoji ?? (stairs ? "🧀" : "⭐");
    const gaps = new Set(stairs ? (config.gaps ?? []) : []);

    const [height, setHeight] = useState(0);
    const [crashed, setCrashed] = useState(false);
    const [hop, setHop] = useState(0); // bumped on each landing to replay the juicy hop
    const [bgError, setBgError] = useState(false);
    const [stepImgError, setStepImgError] = useState(false);
    const stepSprite = config.stepSprite;
    const cat = config.cat;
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
      setHop((n) => n + 1);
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
      ? (stairs ? "Oh no, a broken step! Jump over it." : "Oh no, fell in the gap! Jump over it.")
      : won ? (stairs ? "🎉 You made it to the top!" : "⭐ You reached the star!")
      : overshot ? (stairs ? "Too far! No step there. Try fewer." : "Too high! Try fewer.")
      : height > 0 ? (stairs ? `Climbing… step ${height}` : "Spark is flapping… ✨")
      : free ? "Free climb, add steps and press ▶ Play!"
      : (stairs ? "Press ▶ Play to climb the stairs." : "Spark is on the ground, press ▶ Play.");
    const statusColor = won ? "#0a8f5f" : (crashed || overshot) ? "#b91c1c" : "#475569";
    const statusDot = won ? "#10b981" : (crashed || overshot) ? "#ef4444" : "#94a3b8";

    if (stairs) {
      const countColor = (crashed || overshot) ? "#ef4444" : won ? "#10b981" : "#fcd9a8";

      // ART-BACKED render: climb ON a generated staircase image. Geometry maps
      // "step k" → a point on the art (steps ascend bottom-left → upper-right).
      // Tune SX0/SDX/SY0/SDY to the actual art once it's generated.
      // The old coordinate-positioned art render is only used when a full
      // staircase image is supplied WITHOUT a tread sprite. With stepSprite the
      // newer tiled render (below) owns layout and just shows bgImage behind it.
      const art = config.bgImage;
      if (art && !bgError && !stepSprite) {
        const SX0 = 24, SDX = 5.0, SY0 = 12, SDY = 7.2; // %, tuned to the art
        const sx = (k: number) => SX0 + k * SDX;
        const syb = (k: number) => SY0 + k * SDY;
        const topK = free ? 10 : target;
        const mk = Math.max(0, Math.min(height, topK + (free ? 0 : 1)));
        return (
          <div className="relative w-full h-full overflow-hidden" style={{ background: "#16131f" }}>
            <OptImage src={art} alt="" onError={() => setBgError(true)} className="absolute inset-0 w-full h-full" style={{ objectFit: "cover" }} />
            {/* goal marker on the art's step N (Pib at the top for the final climb) */}
            {!free && (
              <div className="absolute" style={{ left: `${sx(topK)}%`, bottom: `${syb(topK)}%`, transform: "translate(-50%,0)" }}>
                <span style={{ fontSize: 26, filter: "drop-shadow(0 0 9px rgba(255,205,90,0.85))" }}>{goalEmoji}</span>
              </div>
            )}
            {/* broken steps, a crack the kid must Jump over */}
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

      // Illustrated staircase, the CSS scene shown until a real `bgImage`
      // (generated art) is dropped in. Chunky lit wood treads ascending, a
      // juicy hopping Tiny, a live counter + height meter, Pib chirping at the
      // top, and broken steps drawn CRACKED so the kid sees them BEFORE jumping.
      const vT = free ? Math.max(6, height || 1) : target;
      const LX = 14, stepW = Math.min(16, 66 / vT);   // tread left% + width%
      const BY = 9, stepH = Math.min(13, 72 / vT);    // rise% per step
      const cx = (h: number) => LX + (h - 0.5) * stepW; // tread centre x%
      const cyTop = (h: number) => BY + h * stepH;      // tread top (from bottom)%
      const onStep = Math.max(0, Math.min(height, vT));
      const pibLine = crashed ? "Careful!"
        : won ? "You made it! 🎉"
        : height > 0 && height >= vT - 1 ? "So close!"
        : height > 0 ? "Keep going!"
        : "Up here! cheep!";
      return (
        <div className="relative w-full h-full overflow-hidden" style={{ background: "radial-gradient(120% 100% at 78% 12%, #3a2f5a 0%, #241d3d 55%, #191430 100%)" }}>
          {/* Back wall behind the tiled treads, a SEAMLESS tile that repeats to
              fill any screen height (never stretches/crops, unlike a full-bleed
              backdrop). Falls back to the gradient above when no tile is set. */}
          {stepSprite && config.bgTile && !bgError && (
            <div className="absolute inset-0" style={{ backgroundImage: `url(${config.bgTile})`, backgroundRepeat: "repeat", backgroundSize: "72px auto", opacity: 0.9 }} />
          )}
          {stepSprite && config.bgTile && !bgError && (
            <OptImage src={config.bgTile} alt="" onError={() => setBgError(true)} style={{ display: "none" }} />
          )}
          {/* warm window glow up top (fades in behind treads when no bg art) */}
          <div className="absolute" style={{ right: "6%", top: "8%", width: 80, height: 98, borderRadius: 10, background: "linear-gradient(180deg, rgba(255,214,140,0.34), rgba(255,214,140,0.04))", boxShadow: "0 0 60px rgba(255,205,120,0.22)" }} />
          {/* treads */}
          {Array.from({ length: vT }).map((_, i) => {
            const h = i + 1;
            const gap = gaps.has(h);
            const climbed = !crashed && height >= h;
            return (
              <div key={h} className="absolute" style={{ left: `${LX + (h - 1) * stepW}%`, bottom: `${cyTop(h)}%`, width: `${stepW}%`, height: `${Math.max(stepH * 0.6, 5)}%`, transform: "translateY(50%)" }}>
                {gap ? (
                  <div className="w-full h-full rounded-[6px]" style={{ background: "repeating-linear-gradient(45deg,#3a1414,#3a1414 5px,#241010 5px,#241010 10px)", border: "2px dashed #ef4444", boxShadow: "inset 0 0 8px rgba(0,0,0,0.6)" }} />
                ) : stepSprite && !stepImgError ? (
                  <OptImage src={stepSprite} alt="" onError={() => setStepImgError(true)} className="w-full h-full" style={{ objectFit: "fill", filter: climbed ? "drop-shadow(0 0 12px rgba(255,205,120,0.6))" : "drop-shadow(0 3px 4px rgba(0,0,0,0.4))" }} />
                ) : (
                  <div className="w-full h-full rounded-[6px]" style={{ background: "linear-gradient(180deg,#b98a52 0%,#a5763f 42%,#7c5528 100%)", borderTop: "2px solid #d8ad74", boxShadow: climbed ? "0 4px 10px rgba(0,0,0,0.4), 0 0 14px rgba(255,205,120,0.5)" : "0 4px 10px rgba(0,0,0,0.4)" }} />
                )}
              </div>
            );
          })}
          {/* Sleeping cat beside a step (story), climb past it quietly. */}
          {cat && (
            <div className="absolute flex items-end" style={{ left: `${Math.max(3, cx(cat.step) - stepW * 0.85)}%`, bottom: `${cyTop(cat.step) + stepH * 0.5}%`, transform: "translate(-50%,0)" }}>
              {cat.image ? (
                <OptImage src={cat.image} alt="" style={{ width: 44, height: 44, objectFit: "contain", filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" }} />
              ) : (
                <span style={{ fontSize: 30 }}>🐈</span>
              )}
              <span style={{ fontSize: 13, marginLeft: -2, marginBottom: 14, animation: "cf-zzz 2.6s ease-in-out infinite" }}>💤</span>
            </div>
          )}
          {/* Pib waiting at the very top, chirping */}
          {!free && (
            <div className="absolute flex flex-col items-center" style={{ left: `${cx(vT)}%`, bottom: `${cyTop(vT) + stepH * 0.5}%`, transform: "translate(-50%,0)" }}>
              <div className="mb-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap animate-fab-pop" style={{ background: "rgba(255,255,255,0.92)", color: "#7a4ad0" }}>{pibLine}</div>
              <span style={{ fontSize: 26, filter: "drop-shadow(0 0 8px rgba(255,205,120,0.7))" }}>{goalEmoji}</span>
            </div>
          )}
          {/* Tiny hopping on the current step (juicy squash on each landing) */}
          <div className="absolute" style={{ left: `${height < 1 ? 8 : cx(onStep)}%`, bottom: `${height < 1 ? BY : cyTop(onStep) + stepH * 0.5}%`, transform: "translate(-50%,0)", transition: "left .26s cubic-bezier(.4,1.4,.6,1), bottom .26s cubic-bezier(.4,1.4,.6,1)" }}>
            <div key={hop} style={{ animation: crashed ? "none" : "cf-hop .32s ease-out" }}>
              {climber(30, crashed ? "grayscale(0.6)" : "drop-shadow(0 3px 6px rgba(0,0,0,0.55))")}
            </div>
          </div>
          {/* height meter */}
          {!free && (
            <div className="absolute" style={{ right: 12, top: 16, bottom: 46, width: 10 }}>
              <div className="relative w-full h-full rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.14)" }}>
                <div className="absolute bottom-0 w-full rounded-full" style={{ height: `${Math.min(100, (height / vT) * 100)}%`, background: "linear-gradient(180deg,#ffd98a,#ff9d3c)", transition: "height .26s ease" }} />
              </div>
              <span className="absolute left-1/2 -translate-x-1/2" style={{ top: -18, fontSize: 13 }}>{goalEmoji}</span>
            </div>
          )}
          {/* live step counter */}
          <div className="absolute" style={{ left: 12, top: 12, background: "rgba(0,0,0,0.45)", borderRadius: 11, padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 14 }}>👣</span>
            <span style={{ fontSize: 16, fontWeight: 900, color: countColor }}>Step {height}{free ? "" : ` / ${vT}`}</span>
          </div>
          <div className="absolute flex items-center gap-2" style={{ left: 12, right: 12, bottom: 12, background: "rgba(255,255,255,0.92)", borderRadius: 11, padding: "9px 12px" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusDot }} />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: statusColor }}>{status}</span>
          </div>
          <style>{`@keyframes cf-hop{0%{transform:translateY(6px) scaleY(.82) scaleX(1.12)}45%{transform:translateY(-9px) scaleY(1.14) scaleX(.9)}100%{transform:translateY(0) scale(1)}}@keyframes cf-zzz{0%,100%{opacity:.4;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}`}</style>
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
