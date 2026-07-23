import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Toy Room stage, the L4 EVENTS lesson ("distract the cat"). A cozy room
 * seen side-on: Tiny walks left → right to the door 🚪, but a cat sits on a
 * chokepoint tile and pounces if Tiny steps onto it. A TAPPABLE toy sits in
 * the room; tapping it fires the kid's `when toy tapped → make a noise`
 * handler, which lands here as `noise()` and makes the cat dash to the toy for
 * a few seconds, clearing Tiny's path.
 *
 * The whole point of the lesson is the WIRING: if the kid hasn't connected
 * `make a noise` inside `when toy tapped`, tapping does nothing (no handler is
 * registered in the runtime), the cat never moves, and Tiny gets caught.
 *
 * Lifecycle note: task completion is read from getResult() at program END, so
 * the WIN (reaching the door) must happen while the `when green flag` walk is
 * running, which it does. The tap-distract just has to fire mid-walk.
 */
export type ToyRoomConfig = {
  /** Lane length in tiles. Tiny starts at 0, the door is at length-1. */
  length: number;
  /** The cat's chokepoint tile. Omit for a gentle no-threat intro. */
  cat?: { x: number };
  /** Where the tappable toy sits (tile x). Defaults beside the cat. */
  toy?: { x: number };
  /** How long the cat stays lured at the toy after a noise (ms). Default 2600. */
  lureWindowMs?: number;
  robotEmoji?: string;
  catEmoji?: string;
  toyEmoji?: string;
  doorEmoji?: string;
  assets?: { robot?: string };
};

const STEP_MS = 600;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Props = {
  config: ToyRoomConfig;
  /** Called when the kid taps the toy, the panel routes it to run.tap(). */
  onToyTap?: (spriteId: string) => void;
};

export const ToyRoomStage = forwardRef<MazeStageRef, Props>(function ToyRoomStage(
  { config, onToyTap },
  ref,
) {
  const length = Math.max(2, config.length);
  const lastX = length - 1;
  const cat = config.cat;
  // The toy sits AWAY from the cat's post (default: the far-left shelf) so
  // luring actually pulls the cat OFF the chokepoint. Same-tile would leave
  // the cat blocking the path.
  const toyX = config.toy?.x ?? 0;
  const lureWindowMs = config.lureWindowMs ?? 2600;
  const robotEmoji = config.robotEmoji ?? "🐭";
  const catEmoji = config.catEmoji ?? "🐈";
  const toyEmoji = config.toyEmoji ?? "🔔";
  const doorEmoji = config.doorEmoji ?? "🚪";

  // ── Live state (refs drive the run; state drives the render) ──────────
  const posRef = useRef(0);
  const caughtRef = useRef(false);
  const wonRef = useRef(false);
  const distractedRef = useRef(false);
  const lureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pos, setPos] = useState(0);
  const [caught, setCaught] = useState(false);
  const [won, setWon] = useState(false);
  const [catAtToy, setCatAtToy] = useState(false);
  const [toyPing, setToyPing] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [flash, setFlash] = useState<"none" | "bonk">("none");

  const clearLure = () => {
    if (lureTimer.current) { clearTimeout(lureTimer.current); lureTimer.current = null; }
  };

  const handlers: StageHandlers = useMemo(() => ({
    move: async (direction) => {
      if (caughtRef.current || wonRef.current) return;
      // The room is a one-way lane; only "right" advances toward the door.
      if (direction !== "right") {
        setFlash("bonk");
        await sleep(STEP_MS);
        setFlash("none");
        return;
      }
      const nx = posRef.current + 1;
      // Stepping onto the cat while it's still on its post = caught.
      if (cat && nx === cat.x && !distractedRef.current) {
        caughtRef.current = true;
        setCaught(true);
        setFlash("bonk");
        await sleep(STEP_MS);
        return;
      }
      if (nx > lastX) {
        setFlash("bonk");
        await sleep(STEP_MS);
        setFlash("none");
        return;
      }
      posRef.current = nx;
      setPos(nx);
      if (nx === lastX) {
        wonRef.current = true;
        setWon(true);
      }
      await sleep(STEP_MS);
    },
    // Fired from inside `when toy tapped → make a noise`. Cat dashes to the
    // toy and stays lured for a window, opening the chokepoint.
    noise: async () => {
      distractedRef.current = true;
      setCatAtToy(true);
      setToyPing(true);
      setTimeout(() => setToyPing(false), 420);
      clearLure();
      lureTimer.current = setTimeout(() => {
        distractedRef.current = false;
        setCatAtToy(false);
      }, lureWindowMs);
      await sleep(300); // let the run register the noise before continuing
    },
    isSolved: () => wonRef.current,
    // No-op sprite-stage handlers so a stray block never crashes the worker.
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
  }), [cat, lastX, lureWindowMs]);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      clearLure();
      posRef.current = 0;
      caughtRef.current = false;
      wonRef.current = false;
      distractedRef.current = false;
      setPos(0);
      setCaught(false);
      setWon(false);
      setCatAtToy(false);
      setToyPing(false);
      setFlash("none");
      // NOTE: `tapped` stays, the "tap me" hint only needs to teach once.
    },
    getResult() {
      if (caughtRef.current) return "lose";
      if (wonRef.current) return "win";
      return "running";
    },
  }), [handlers]);

  // Percentage helpers across the lane.
  const xPct = (x: number) => ((x + 0.5) / length) * 100;
  const catX = catAtToy ? toyX : (cat?.x ?? -1);

  const onTapToy = () => {
    setTapped(true);
    onToyTap?.("TOY");
  };

  // Cross-browser sizing: this scene's sprites use container-query units (cqh)
  // on a container-type:size root, which collapse to 0 on Safari/Firefox (size
  // containment needs a definite height). Pin a measured px height so they
  // resolve everywhere. Mirror of the verified SinkStage fix. (This stage is
  // not used by any live lesson yet, fix is untested in-browser, mechanical.)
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

  return (
    <div
      ref={rootRef}
      className="relative w-full h-full overflow-hidden rounded-[18px]"
      style={{
        background:
          "linear-gradient(180deg,#3a2f5a 0%,#2c2448 46%,#241d3d 100%)",
        containerType: "size",
        height: boxH > 0 ? `${boxH}px` : undefined,
      }}
    >
      {/* warm lamp glow up top */}
      <div className="absolute" style={{ right: "8%", top: "6%", width: 90, height: 90, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,140,0.34) 0%, rgba(255,214,140,0) 68%)" }} />

      {/* Floor band */}
      <div className="absolute inset-x-0" style={{ bottom: "18%", height: "26%", background: "linear-gradient(180deg,#7c5528,#5e3f1e)", borderTop: "3px solid #a5763f" }} />

      {/* Door at the far right */}
      <div
        className="absolute flex items-center justify-center"
        style={{ left: `${xPct(lastX)}%`, bottom: "24%", transform: "translateX(-50%)", fontSize: "clamp(28px,9cqh,52px)", filter: won ? "drop-shadow(0 0 14px rgba(255,205,120,0.9))" : "drop-shadow(0 3px 6px rgba(0,0,0,0.5))", transition: "filter .3s ease" }}
      >
        {doorEmoji}
      </div>

      {/* The tappable toy */}
      <button
        type="button"
        onClick={onTapToy}
        className="absolute"
        aria-label="Tap the toy"
        style={{ left: `${xPct(toyX)}%`, bottom: "46%", transform: "translateX(-50%)", background: "transparent", border: "none", cursor: "pointer", padding: 6, lineHeight: 1 }}
      >
        <span style={{ display: "inline-block", fontSize: "clamp(22px,7cqh,40px)", filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.5))", animation: toyPing ? "maze-part-pulse 0.42s ease-out" : (tapped ? "none" : "maze-part-pulse 1.4s ease-in-out infinite") }}>
          {toyEmoji}
        </span>
        {/* "tap me" ring until first tap */}
        {!tapped && (
          <span aria-hidden className="absolute inset-0" style={{ borderRadius: "50%", boxShadow: "0 0 0 3px rgba(255,214,140,0.5)", animation: "maze-part-pulse 1.4s ease-in-out infinite" }} />
        )}
        {toyPing && (
          <span aria-hidden className="absolute" style={{ left: "50%", top: "-70%", transform: "translateX(-50%)", fontSize: "clamp(12px,4cqh,20px)" }}>🔔</span>
        )}
      </button>

      {/* The cat, slides between its post and the toy when lured */}
      {cat && (
        <div
          className="absolute flex items-center justify-center"
          style={{ left: `${xPct(catX)}%`, bottom: "24%", transform: "translateX(-50%)", fontSize: "clamp(26px,8cqh,46px)", filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.5))", transition: "left .5s cubic-bezier(.34,1.2,.64,1)" }}
        >
          {catAtToy ? "🙀" : catEmoji}
          {!catAtToy && (
            <span className="absolute" style={{ top: "-30%", right: "-16%", fontSize: "clamp(9px,3cqh,15px)", animation: "mz-zzz 3.2s ease-in-out infinite" }}>💤</span>
          )}
        </div>
      )}

      {/* Tiny */}
      <div
        className="absolute flex items-center justify-center"
        style={{ left: `${xPct(pos)}%`, bottom: "24%", transform: "translateX(-50%)", transition: "left .3s ease", filter: flash === "bonk" ? "drop-shadow(0 0 8px rgba(248,113,113,0.9))" : "drop-shadow(0 3px 5px rgba(0,0,0,0.5))" }}
      >
        {config.assets?.robot ? (
          <OptImage src={config.assets.robot} alt="" style={{ width: "clamp(26px,8cqh,46px)", height: "clamp(26px,8cqh,46px)", objectFit: "contain" }} />
        ) : (
          <span style={{ fontSize: "clamp(26px,8cqh,46px)", lineHeight: 1 }}>{robotEmoji}</span>
        )}
      </div>

      {/* Caught overlay */}
      {caught && (
        <div className="absolute inset-0 z-40 flex items-center justify-center animate-fade-in" style={{ background: "rgba(30,10,10,0.34)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold" style={{ background: "rgba(255,255,255,0.94)", color: "#c0392b" }}>Caught! Tap Reset and try again 🙀</div>
        </div>
      )}
      {won && (
        <div className="absolute z-30" style={{ left: "50%", top: "10%", transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#7a4ad0" }}>You made it out! 🎉</div>
        </div>
      )}
    </div>
  );
});
