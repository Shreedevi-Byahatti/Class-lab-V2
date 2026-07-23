import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Sink stage, the L4 EVENTS lesson ("The Sink-Top Dash"). A slippery sink seen
 * side-on: Tiny walks left → right to the exit 🚪 under a `when 🟢 flag → walk`
 * program. Along the counter sit hazards, 💧 drips and 🪥 clutter.
 *
 * WORLD-TRIGGERED events (no tapping, no timing): each `when <hazard>` hat the
 * kid builds runs ONCE up-front and calls `registerHazard(type, action)`, so the
 * stage learns which hazards are handled + how (hop / jump). Then `walk` walks
 * Tiny across; at each hazard the stage looks up the registered reaction and
 * plays it, a handled hazard is crossed safely, an UNHANDLED one fails there.
 * One rule fires at EVERY matching hazard: that's the events lesson.
 *
 * Completion reads getResult() at program end; the win (reaching the exit)
 * happens inside the `walk` action, which finishes before the program ends.
 */
export type SinkConfig = {
  /** Lane length in tiles. Tiny starts at 0, exit at length-1. */
  length: number;
  /** Tiles (x) with a falling drip, needs a `when 💧 drip → hop` rule. */
  drips?: number[];
  /** Tiles (x) with clutter in the path, needs a `when 🪥 clutter → jump` rule. */
  clutter?: number[];
  robotEmoji?: string;
  dripEmoji?: string;
  clutterEmoji?: string;
  exitEmoji?: string;
  /** Real-art sprites (all graceful, emoji/CSS fallbacks). */
  assets?: {
    robot?: string; drip?: string; clutter?: string; exit?: string;
    ledge?: string; wall?: string; pipe?: string; leak?: string;
    cabinet?: string; dressing?: string[];
    /** Décor hanging on the wall above the pipe (mirror, towel, …). */
    wallDecor?: string[];
    /** Sprite sheet (4 cols x 7 rows, same layout as the maze): idle / walk
     *  x4 dirs / celebrate / bonk / jump. Animates the walk + jump pose. */
    robotSheet?: string;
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
  const passedRef = useRef(0); // hazards handled so far, a strict win needs ALL of them
  // Rules the kid registered this run: { drip?: "hop"|"jump", clutter?: ... }
  const handlersRef = useRef<Record<string, string>>({});

  const [pos, setPos] = useState(0);
  const [won, setWon] = useState(false);
  const [failed, setFailed] = useState<null | "drip" | "clutter">(null);
  const [reaction, setReaction] = useState<null | "hop" | "jump">(null);
  const [passed, setPassed] = useState(0); // hazards crossed safely
  const [flash, setFlash] = useState<"none" | "splash" | "bonk">("none");
  const [moving, setMoving] = useState(false); // drives the walk cycle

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
      // handled → play the registered reaction as he crosses the hazard tile.
      // DELIBERATELY forgiving on WHICH dodge (hop vs jump): the L4 concept is
      // EVENTS, register a handler and the world fires it, which is forced by
      // requiring a handler at all (an unhandled hazard fails above). The
      // hop/jump pairing is narrative flavor, not the concept; enforcing it
      // would test memory of an arbitrary pairing, not events, and unfairly
      // punish a 6-year-old on a hop-vs-jump distinction. So any dodge crosses.
      setReaction(handlersRef.current[hz] === "jump" ? "jump" : "hop");
      posRef.current = nx; setPos(nx);
      passedRef.current += 1; setPassed((p) => p + 1);
      await sleep(STEP_MS);
      setReaction(null);
    } else {
      posRef.current = nx; setPos(nx);
      await sleep(STEP_MS);
    }
    // STRICT win: reach the door AND handle EVERY hazard on the way, no more
    // "Safe 0/2" passes. With one-tile moves the kid must also stack enough of
    // them to arrive, so the block count has to match the distance to the door.
    if (nx === lastX && !failedRef.current && passedRef.current === hazardCount) { wonRef.current = true; setWon(true); }
    return true;
  };

  const handlers: StageHandlers = useMemo(() => ({
    // Register a hazard rule (from a `when 💧 / 🪥` hat), before the walk runs.
    registerHazard: async (hazard: string, action: string) => {
      handlersRef.current[hazard] = action;
    },
    // Walk all the way across, reacting at each hazard on the way.
    walk: async () => {
      setMoving(true);
      while (!failedRef.current && !wonRef.current && posRef.current < lastX) {
        const ok = await stepOnto(posRef.current + 1);
        if (!ok) break;
      }
      setMoving(false);
    },
    // Legacy: a single Move-right still works (walk one tile + react).
    move: async (direction: string) => {
      if (failedRef.current || wonRef.current) return;
      if (direction !== "right") { setFlash("bonk"); await sleep(STEP_MS); setFlash("none"); return; }
      const nx = posRef.current + 1;
      if (nx > lastX) { setFlash("bonk"); await sleep(STEP_MS); setFlash("none"); return; }
      setMoving(true);
      await stepOnto(nx);
      setMoving(false);
    },
    dodge: async () => {}, // legacy tap action, no-op in v2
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
      passedRef.current = 0;
      handlersRef.current = {};
      setPos(0); setWon(false); setFailed(null); setReaction(null); setPassed(0); setFlash("none"); setMoving(false);
    },
    getResult() { return failedRef.current ? "lose" : wonRef.current ? "win" : "running"; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  // ── Cross-browser sizing ────────────────────────────────────────────────
  // This scene sizes every sprite off container-query units (cqmin/cqh) on a
  // `container-type: size` root. Size containment needs a DEFINITE height; the
  // root is h-full inside a flex ancestor whose height is indefinite, so on
  // Safari/Firefox the cq units resolve to 0 → every sprite collapses → blank
  // sink. Fix: measure a real pixel height (JS) and pin it on the root, which
  // makes the cq units resolve everywhere. We measure the PARENT, with size
  // containment the root's OWN box can collapse to 0 on Safari, but the parent
  // isn't contained, so it keeps a real height. Same rAF-retry + ResizeObserver
  // pattern as MazeStage so it can never stay 0 on first paint.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [boxH, setBoxH] = useState(0);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const parent = el.parentElement;
    let raf = 0, tries = 0;
    const measure = (): boolean => {
      const selfH = el.getBoundingClientRect().height;
      const h = selfH > 0 ? selfH : (parent?.getBoundingClientRect().height ?? 0);
      if (h > 0) { setBoxH(h); return true; }
      return false;
    };
    const tick = () => { if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick); };
    tick();
    const ro = new ResizeObserver(() => measure());
    if (parent) ro.observe(parent);
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  // Full-width walk lane (the cracked pipe is the water source, no tap).
  const LANE_L = 0;
  const laneW = 100 - LANE_L;
  const xPct = (x: number) => LANE_L + ((x + 0.5) / length) * laneW;

  const A = config.assets;

  return (
    <div ref={rootRef} className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(180deg,#bfe3f2 0%,#a7d4ea 50%,#8fc3dd 100%)", containerType: "size", height: boxH > 0 ? `${boxH}px` : undefined }}>
      {/* kitchen-wall backdrop above the counter */}
      {A?.wall && (
        <div aria-hidden className="absolute inset-x-0 top-0" style={{ height: "56%", backgroundImage: `url(${A.wall})`, backgroundSize: "11cqmin 11cqmin", imageRendering: "pixelated", opacity: 0.9 }} />
      )}
      {/* the leaky supply pipe, the water's SOURCE, wall-to-wall at
       *  attached-plumbing height; a leak clamp above every drip tile */}
      {A?.pipe && drips.size > 0 && (
        <div aria-hidden className="absolute" style={{ left: 0, right: 0, bottom: "56%", height: "5.5cqmin", backgroundImage: `url(${A.pipe})`, backgroundSize: "auto 100%", backgroundRepeat: "repeat-x", imageRendering: "pixelated", filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.22))" }} />
      )}
      {A?.leak && [...drips].map((x) => (
        <div key={`leak${x}`} aria-hidden className="absolute" style={{ left: `${xPct(x)}%`, bottom: "50.5%", transform: "translateX(-50%)", width: "9cqmin", height: "11cqmin", backgroundImage: `url(${A.leak})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center top", imageRendering: "pixelated", zIndex: 1 }} />
      ))}
      {/* wall décor above the pipe, the wall is a place, not empty tile */}
      {(A?.wallDecor ?? []).slice(0, 2).map((img, i) => (
        <div key={`wd${i}`} aria-hidden className="absolute" style={{ left: i === 0 ? "26%" : "60%", top: i === 0 ? "8%" : "10%", width: "10cqmin", height: "10cqmin", backgroundImage: `url(${img})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center top", imageRendering: "pixelated", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.18))" }} />
      ))}

      {/* Safe counter, how many hazards Tiny's rules handled */}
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
      {/* walk-lane tile grid, ONLY on the wooden counter-top strip where Tiny
       *  walks (the cabinet front below keeps its own texture, no grid over
       *  it). Drip tiles wash blue, clutter amber, exit gold. */}
      {Array.from({ length }, (_, x) => {
        const hz = hazardAt(x);
        const isExit = x === lastX;
        return (
          <div key={`tile${x}`} aria-hidden className="absolute" style={{
            // lane-aligned: same coordinate system as xPct (Tiny/drips/exit), so
            // every tile sits directly under the sprite that walks it.
            left: `${LANE_L + (x / length) * laneW}%`, bottom: "36%", width: `${laneW / length}%`, height: "8%",
            borderRight: x < lastX ? "1.5px dashed rgba(13,11,20,0.5)" : "none",
            background: hz === "drip" ? "rgba(56,132,222,0.22)" : hz === "clutter" ? "rgba(240,180,40,0.22)" : isExit ? "rgba(240,180,40,0.22)" : "transparent",
          }} />
        );
      })}

      {/* (no décor on the lane, props mid-view read as fake hazards; the
       *  faucet, pipe, and cabinet carry the scene) */}

      {/* falling drips, they form at the leaks and land on the counter top */}
      {[...drips].map((x) => (
        <div key={`drip${x}`} className="absolute" style={{ left: `${xPct(x)}%`, bottom: "49%", transform: "translateX(-50%)", ...(A?.drip ? { width: "5cqmin", height: "5cqmin", backgroundImage: `url(${A.drip})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", imageRendering: "pixelated" } : { fontSize: "clamp(16px,5cqh,26px)" }), animation: "sink-drip 1.3s ease-in infinite", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.15))" }}>
          {A?.drip ? null : dripEmoji}
        </div>
      ))}
      {/* clutter lying ON the counter top, in the path */}
      {[...clutter].map((x) => (
        <div key={`clut${x}`} aria-hidden className="absolute" style={{ left: `${xPct(x)}%`, bottom: "41.5%", transform: "translateX(-50%)", ...(A?.clutter ? { width: "10cqmin", height: "10cqmin", backgroundImage: `url(${A.clutter})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated" } : { fontSize: "clamp(20px,7cqh,32px)" }), filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.2))" }}>
          {A?.clutter ? null : clutterEmoji}
        </div>
      ))}

      {/* Exit, standing on the counter top like everything else */}
      <div className="absolute flex items-center justify-center" style={{ left: `min(${xPct(lastX)}%, 100% - 7cqmin)`, bottom: "41%", transform: "translateX(-50%)", ...(A?.exit ? { width: "13cqmin", height: "13cqmin", backgroundImage: `url(${A.exit})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center bottom", imageRendering: "pixelated" } : { fontSize: "clamp(26px,9cqh,48px)" }), filter: won ? "drop-shadow(0 0 14px rgba(255,205,120,0.9))" : "drop-shadow(0 3px 6px rgba(0,0,0,0.35))" }}>
        {A?.exit ? null : exitEmoji}
      </div>

      {/* Tiny, glides along a FIXED ground line; hops/jumps are a parabolic
       *  arc (keyframes with squash + landing) on an inner wrapper, and the
       *  sprite sheet supplies real poses: walk cycle while moving, the jump
       *  frame mid-air, idle (with a blink) when standing. */}
      <div className="absolute" style={{ left: `${xPct(pos)}%`, bottom: "41%", transform: "translateX(-50%)", transition: `left ${STEP_MS * 0.92}ms linear`, filter: flash === "splash" ? "drop-shadow(0 0 10px rgba(56,132,222,0.95))" : flash === "bonk" ? "drop-shadow(0 0 10px rgba(240,180,40,0.95))" : "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}>
        <div style={{ animation: reaction === "jump" ? `sink-arc-jump ${STEP_MS}ms cubic-bezier(.3,.9,.6,1) both` : reaction === "hop" ? `sink-arc-hop ${STEP_MS}ms cubic-bezier(.3,.9,.6,1) both` : "none" }}>
          {A?.robotSheet ? (
            <div
              aria-hidden
              className={reaction ? "sinkm sinkm--jump" : moving && !won && !failed ? "sinkm sinkm--walk" : "sinkm sinkm--idle"}
              style={{ width: "clamp(26px,8cqh,46px)", height: "clamp(26px,8cqh,46px)", backgroundImage: `url(${A.robotSheet})`, backgroundSize: "400% 700%", imageRendering: "pixelated" }}
            />
          ) : A?.robot ? (
            <OptImage src={A.robot} alt="" style={{ width: "clamp(26px,8cqh,46px)", height: "clamp(26px,8cqh,46px)", objectFit: "contain" }} />
          ) : (
            <span style={{ fontSize: "clamp(26px,8cqh,46px)", lineHeight: 1 }}>{robotEmoji}</span>
          )}
        </div>
      </div>

      {failed && (
        <div className="absolute inset-0 z-40 flex items-center justify-center animate-fade-in" style={{ background: failed === "drip" ? "rgba(56,132,222,0.22)" : "rgba(240,180,40,0.20)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold" style={{ background: "rgba(255,255,255,0.94)", color: "#2f6fb3" }}>
            {failed === "drip" ? "Splash! 💦" : "Bonk! 🪥"} Press ▶ to try again
          </div>
        </div>
      )}
      {won && (
        <div className="absolute z-30" style={{ left: "50%", top: "10%", transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2f6fb3" }}>Across the sink! 🎉</div>
        </div>
      )}
      <style>{`
        @keyframes sink-drip{0%{transform:translate(-50%,0);opacity:.3}45%{opacity:1}100%{transform:translate(-50%,26px);opacity:0}}
        /* sheet poses, same 4x7 layout as the maze (rows: idle/walk-right/
           walk-up/walk-down/celebrate/bonk/jump) */
        .sinkm { background-repeat: no-repeat; background-position: 0% 0%; }
        .sinkm--idle { animation: sinkm-idle 3.4s infinite; }
        .sinkm--walk { background-position-y: 16.6667%; animation: sinkm-walk4 0.56s steps(4) infinite; }
        .sinkm--jump { background-position: 0% 100%; }
        @keyframes sinkm-walk4 { from { background-position-x: 0%; } to { background-position-x: 133.3333%; } }
        @keyframes sinkm-idle { 0%, 91% { background-position-x: 0%; } 91.001%, 100% { background-position-x: 33.3333%; } }
        /* parabolic hop/jump arc with a squash at takeoff + landing */
        @keyframes sink-arc-hop {
          0%   { transform: translateY(0) scale(1, 1); }
          12%  { transform: translateY(2%) scale(1.08, 0.9); }
          45%  { transform: translateY(-88%) scale(0.96, 1.05); }
          70%  { transform: translateY(-60%) scale(0.98, 1.02); }
          92%  { transform: translateY(2%) scale(1.06, 0.92); }
          100% { transform: translateY(0) scale(1, 1); }
        }
        @keyframes sink-arc-jump {
          0%   { transform: translateY(0) scale(1, 1); }
          12%  { transform: translateY(3%) scale(1.12, 0.86); }
          45%  { transform: translateY(-150%) scale(0.94, 1.08); }
          70%  { transform: translateY(-105%) scale(0.97, 1.03); }
          92%  { transform: translateY(3%) scale(1.08, 0.9); }
          100% { transform: translateY(0) scale(1, 1); }
        }
      `}</style>
    </div>
  );
});
