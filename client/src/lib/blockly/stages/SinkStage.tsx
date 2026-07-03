import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Sink stage — the L4 EVENTS lesson ("The Sink-Top Dash"). A slippery sink seen
 * side-on: Tiny walks left → right to the exit 🚪 under a `when 🟢 flag → walk`
 * program. Along the counter sit hazards — 💧 drips and 🪥 clutter.
 *
 * WORLD-TRIGGERED events (no tapping, no timing): each `when <hazard>` hat the
 * kid builds runs ONCE up-front and calls `registerHazard(type, action)`, so the
 * stage learns which hazards are handled + how (hop / jump). Then `walk` walks
 * Tiny across; at each hazard the stage looks up the registered reaction and
 * plays it — a handled hazard is crossed safely, an UNHANDLED one fails there.
 * One rule fires at EVERY matching hazard: that's the events lesson.
 *
 * Completion reads getResult() at program end; the win (reaching the exit)
 * happens inside the `walk` action, which finishes before the program ends.
 */
export type SinkConfig = {
  /** Lane length in tiles. Tiny starts at 0, exit at length-1. */
  length: number;
  /** Tiles (x) with a falling drip — needs a `when 💧 drip → hop` rule. */
  drips?: number[];
  /** Tiles (x) with clutter in the path — needs a `when 🪥 clutter → jump` rule. */
  clutter?: number[];
  robotEmoji?: string;
  dripEmoji?: string;
  clutterEmoji?: string;
  exitEmoji?: string;
  /** Real-art sprites (all graceful, emoji/CSS fallbacks). */
  assets?: {
    robot?: string; faucet?: string; drip?: string; clutter?: string; exit?: string;
    ledge?: string; wall?: string; pipe?: string; leak?: string;
    cabinet?: string; dressing?: string[];
  };
};

const STEP_MS = 600;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Props = {
  config: SinkConfig;
  /** Kept for API compatibility (the old tap path); unused by v2. */
  onToyTap?: (spriteId: string) => void;
};

export const SinkStage = forwardRef<MazeStageRef, Props>(function SinkStage({ config }, ref) {
  const length = Math.max(2, config.length);
  const lastX = length - 1;
  const drips = useMemo(() => new Set(config.drips ?? []), [config.drips]);
  const clutter = useMemo(() => new Set(config.clutter ?? []), [config.clutter]);
  const hazardCount = drips.size + clutter.size;
  const robotEmoji = config.robotEmoji ?? "🐭";
  const dripEmoji = config.dripEmoji ?? "💧";
  const clutterEmoji = config.clutterEmoji ?? "🪥";
  const exitEmoji = config.exitEmoji ?? "🚪";

  const posRef = useRef(0);
  const wonRef = useRef(false);
  const failedRef = useRef(false);
  // Rules the kid registered this run: { drip?: "hop"|"jump", clutter?: ... }
  const handlersRef = useRef<Record<string, string>>({});

  const [pos, setPos] = useState(0);
  const [won, setWon] = useState(false);
  const [failed, setFailed] = useState<null | "drip" | "clutter">(null);
  const [reaction, setReaction] = useState<null | "hop" | "jump">(null);
  const [passed, setPassed] = useState(0); // hazards crossed safely
  const [flash, setFlash] = useState<"none" | "splash" | "bonk">("none");

  const hazardAt = (x: number): "drip" | "clutter" | null =>
    drips.has(x) ? "drip" : clutter.has(x) ? "clutter" : null;

  // Step Tiny onto tile nx, reacting to any hazard there. Returns false if he
  // failed (an unhandled hazard) so the caller stops the walk.
  const stepOnto = async (nx: number): Promise<boolean> => {
    const hz = hazardAt(nx);
    if (hz && !handlersRef.current[hz]) {
      // no rule for this hazard → Tiny walks right into it
      posRef.current = nx; setPos(nx);
      failedRef.current = true; setFailed(hz);
      setFlash(hz === "drip" ? "splash" : "bonk");
      await sleep(STEP_MS);
      return false;
    }
    if (hz) {
      // handled → play the registered reaction as he crosses the hazard tile
      setReaction(handlersRef.current[hz] === "jump" ? "jump" : "hop");
      posRef.current = nx; setPos(nx);
      setPassed((p) => p + 1);
      await sleep(STEP_MS);
      setReaction(null);
    } else {
      posRef.current = nx; setPos(nx);
      await sleep(STEP_MS);
    }
    if (nx === lastX && !failedRef.current) { wonRef.current = true; setWon(true); }
    return true;
  };

  const handlers: StageHandlers = useMemo(() => ({
    // Register a hazard rule (from a `when 💧 / 🪥` hat), before the walk runs.
    registerHazard: async (hazard: string, action: string) => {
      handlersRef.current[hazard] = action;
    },
    // Walk all the way across, reacting at each hazard on the way.
    walk: async () => {
      while (!failedRef.current && !wonRef.current && posRef.current < lastX) {
        const ok = await stepOnto(posRef.current + 1);
        if (!ok) break;
      }
    },
    // Legacy: a single Move-right still works (walk one tile + react).
    move: async (direction: string) => {
      if (failedRef.current || wonRef.current) return;
      if (direction !== "right") { setFlash("bonk"); await sleep(STEP_MS); setFlash("none"); return; }
      const nx = posRef.current + 1;
      if (nx > lastX) { setFlash("bonk"); await sleep(STEP_MS); setFlash("none"); return; }
      await stepOnto(nx);
    },
    dodge: async () => {}, // legacy tap action — no-op in v2
    isSolved: () => wonRef.current,
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [drips, clutter, lastX]);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      posRef.current = 0; wonRef.current = false; failedRef.current = false;
      handlersRef.current = {};
      setPos(0); setWon(false); setFailed(null); setReaction(null); setPassed(0); setFlash("none");
    },
    getResult() { return failedRef.current ? "lose" : wonRef.current ? "win" : "running"; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  // The walk lane leaves a margin on the left for the faucet.
  const LANE_L = 13;
  const laneW = 100 - LANE_L;
  const xPct = (x: number) => LANE_L + ((x + 0.5) / length) * laneW;

  const A = config.assets;
  // Everything STANDS ON the counter top (~42%) — same ground line as the
  // faucet and dressing, so nobody floats inside the counter's front face.
  const tinyBottom = reaction === "jump" ? "60%" : reaction === "hop" ? "52%" : "41%";

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(180deg,#bfe3f2 0%,#a7d4ea 50%,#8fc3dd 100%)", containerType: "size" }}>
      {/* kitchen-wall backdrop above the counter */}
      {A?.wall && (
        <div aria-hidden className="absolute inset-x-0 top-0" style={{ height: "56%", backgroundImage: `url(${A.wall})`, backgroundSize: "11cqmin 11cqmin", imageRendering: "pixelated", opacity: 0.9 }} />
      )}
      {/* the leaky supply pipe on the wall — runs above the drips */}
      {A?.pipe && drips.size > 0 && (
        <div aria-hidden className="absolute" style={{ left: "8%", right: 0, bottom: "56%", height: "5.5cqmin", backgroundImage: `url(${A.pipe})`, backgroundSize: "auto 100%", backgroundRepeat: "repeat-x", imageRendering: "pixelated", filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.22))" }} />
      )}
      {A?.leak && [...drips].map((x) => (
        <div key={`leak${x}`} aria-hidden className="absolute" style={{ left: `${xPct(x)}%`, bottom: "50.5%", transform: "translateX(-50%)", width: "9cqmin", height: "11cqmin", backgroundImage: `url(${A.leak})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center top", imageRendering: "pixelated", zIndex: 1 }} />
      ))}
      {/* vertical riser joining the faucet column to the pipe */}
      {A?.pipe && A?.faucet && drips.size > 0 && (
        <div aria-hidden className="absolute" style={{ left: "5%", bottom: "44%", width: "2.4cqmin", height: "13%", background: "linear-gradient(90deg,#8d949e 0%,#e8ecf1 45%,#aab2bc 100%)", borderLeft: "1.5px solid #161018", borderRight: "1.5px solid #161018" }} />
      )}
      {/* the tap on the counter's left end — CONSTRAINED to the margin zone
       *  (width = LANE_L%), so it can never reach tile 0 on any lane length */}
      <div className="absolute" style={{ left: "0%", bottom: "42%", width: `${LANE_L}%`, ...(A?.faucet ? { height: "18cqmin", backgroundImage: `url(${A.faucet})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated", filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.25))", zIndex: 1 } : { fontSize: "clamp(20px,7cqh,34px)" }) }}>
        {A?.faucet ? null : "🚰"}
      </div>

      {/* Safe counter — how many hazards Tiny's rules handled */}
      {hazardCount > 0 && (
        <div className="absolute z-30 flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-extrabold" style={{ right: "5%", top: "5%", background: "rgba(255,255,255,0.92)", color: "#2f6fb3", boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}>
          <span aria-hidden>✅</span>
          <span className="tabular-nums">Safe {passed}/{hazardCount}</span>
        </div>
      )}

      {/* counter band */}
      <div className="absolute inset-x-0" style={{ bottom: "20%", height: "24%", ...(A?.ledge ? { backgroundImage: `url(${A.ledge})`, backgroundSize: "auto 100%", backgroundRepeat: "repeat-x", imageRendering: "pixelated" } : { background: "linear-gradient(180deg,#dfeef5,#c3dde8)", borderTop: "3px solid #ffffff" }) }} />
      {/* cabinet under the counter */}
      <div aria-hidden className="absolute inset-x-0 bottom-0" style={{ height: "20%", ...(A?.cabinet ? { backgroundImage: `url(${A.cabinet})`, backgroundSize: "13cqmin 13cqmin", imageRendering: "pixelated" } : { background: "linear-gradient(180deg,#8a5a34,#6f4526)" }) }}>
        <div className="absolute inset-x-0 top-0" style={{ height: 4, background: "rgba(40,24,12,0.5)" }} />
      </div>
      {/* walk-lane tile grid — drip tiles wash blue, clutter tiles wash amber, exit gold */}
      {Array.from({ length }, (_, x) => {
        const hz = hazardAt(x);
        const isExit = x === lastX;
        return (
          <div key={`tile${x}`} aria-hidden className="absolute" style={{
            // lane-aligned: same coordinate system as xPct (Tiny/drips/exit), so
            // every tile sits directly under the sprite that walks it.
            left: `${LANE_L + (x / length) * laneW}%`, bottom: "20%", width: `${laneW / length}%`, height: "24%",
            borderRight: x < lastX ? "1.5px dashed rgba(13,11,20,0.5)" : "none",
            background: hz === "drip" ? "rgba(56,132,222,0.16)" : hz === "clutter" ? "rgba(240,180,40,0.16)" : isExit ? "rgba(240,180,40,0.16)" : "transparent",
          }} />
        );
      })}

      {/* décor clutter behind the lane, standing on the counter top */}
      {(A?.dressing ?? []).slice(0, 2).map((img, i) => (
        <div key={`dress${i}`} aria-hidden className="absolute" style={{ left: i === 0 ? "31%" : "78%", bottom: "42%", width: "10cqmin", height: "10cqmin", backgroundImage: `url(${img})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.25))", opacity: 0.92 }} />
      ))}

      {/* falling drips — they form at the leaks and land on the counter top */}
      {[...drips].map((x) => (
        <div key={`drip${x}`} className="absolute" style={{ left: `${xPct(x)}%`, bottom: "49%", transform: "translateX(-50%)", ...(A?.drip ? { width: "5cqmin", height: "5cqmin", backgroundImage: `url(${A.drip})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", imageRendering: "pixelated" } : { fontSize: "clamp(16px,5cqh,26px)" }), animation: "sink-drip 1.3s ease-in infinite", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.15))" }}>
          {A?.drip ? null : dripEmoji}
        </div>
      ))}
      {/* clutter lying ON the counter top, in the path */}
      {[...clutter].map((x) => (
        <div key={`clut${x}`} aria-hidden className="absolute" style={{ left: `${xPct(x)}%`, bottom: "41.5%", transform: "translateX(-50%) rotate(-8deg)", ...(A?.clutter ? { width: "10cqmin", height: "10cqmin", backgroundImage: `url(${A.clutter})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated" } : { fontSize: "clamp(20px,7cqh,32px)" }), filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.2))" }}>
          {A?.clutter ? null : clutterEmoji}
        </div>
      ))}

      {/* Exit — standing on the counter top like everything else */}
      <div className="absolute flex items-center justify-center" style={{ left: `${xPct(lastX)}%`, bottom: "41%", transform: "translateX(-50%)", ...(A?.exit ? { width: "13cqmin", height: "13cqmin", backgroundImage: `url(${A.exit})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated" } : { fontSize: "clamp(26px,9cqh,48px)" }), filter: won ? "drop-shadow(0 0 14px rgba(255,205,120,0.9))" : "drop-shadow(0 3px 6px rgba(0,0,0,0.35))" }}>
        {A?.exit ? null : exitEmoji}
      </div>

      {/* Tiny — walks + hops/jumps on his own */}
      <div className="absolute" style={{ left: `${xPct(pos)}%`, bottom: tinyBottom, transform: "translateX(-50%)", transition: "left .3s ease, bottom .2s ease", filter: flash === "splash" ? "drop-shadow(0 0 10px rgba(56,132,222,0.95))" : flash === "bonk" ? "drop-shadow(0 0 10px rgba(240,180,40,0.95))" : "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}>
        {A?.robot ? (
          <img src={A.robot} alt="" style={{ width: "clamp(26px,8cqh,46px)", height: "clamp(26px,8cqh,46px)", objectFit: "contain" }} />
        ) : (
          <span style={{ fontSize: "clamp(26px,8cqh,46px)", lineHeight: 1 }}>{robotEmoji}</span>
        )}
      </div>

      {failed && (
        <div className="absolute inset-0 z-40 flex items-center justify-center animate-fade-in" style={{ background: failed === "drip" ? "rgba(56,132,222,0.22)" : "rgba(240,180,40,0.20)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold" style={{ background: "rgba(255,255,255,0.94)", color: "#2f6fb3" }}>
            {failed === "drip" ? "Splash! 💦" : "Bonk! 🪥"} Tap Reset and try again
          </div>
        </div>
      )}
      {won && (
        <div className="absolute z-30" style={{ left: "50%", top: "10%", transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2f6fb3" }}>Across the sink! 🎉</div>
        </div>
      )}
      <style>{`@keyframes sink-drip{0%{transform:translate(-50%,0);opacity:.3}45%{opacity:1}100%{transform:translate(-50%,26px);opacity:0}}`}</style>
    </div>
  );
});
