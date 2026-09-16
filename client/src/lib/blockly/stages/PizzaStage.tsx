import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { SceneAgents, type RailReaction, type RailCast } from "./pizzaScene";
import { EqualPartsPizza, FractionBar } from "@/lib/fractions/FractionDiagrams";
import { createTraySim, createGroupsSim } from "./pizzaSim";
import { useStore } from "@/store";
import { playRailTick, playSlice, playPlaceTopping, playDing, playOrderComplete, preloadPuzzleSfx, isMuted, toggleMuted } from "@/lib/sfx";

/** Ping the ambient rail on a fair mid-puzzle action so the world reacts live
 *  (a soft tick + a firefly wink). Fire-and-forget; the rail throttles itself. */
const pingRail = (kind: "fairCut" | "place" | "mistake" | "orderDone") => useStore.getState().pulseRail(kind);

/**
 * PizzaStage, the "Fraction Pizzeria" (G3-4). A SCENE ROUTER: the same right-
 * rail stage transforms per activity. Unlike the coding stages, the KID engages
 * IN the stage itself (tap to slice), the stage IS the game.
 *
 *  • scene "ambient" , the COMPLETE pizza-shop world (a flat-vector building
 *    with the kitchen, oven, storefront, city) that runs on its own with subtle
 *    life while the child reads the story on the left. Never gates completion.
 *  • scene "slicing" , the cut board: tap the pizza to cut it into N EQUAL
 *    wedges (arc math, equal BY CONSTRUCTION, unlike SliceBot), each tap
 *    re-divides the whole into one more equal wedge, so the child learns
 *    "N equal parts → each is 1/N". Solving calls onWin + getResult win.
 *  (topping / serving scenes land next.)
 */
/** One playable station (a single scene + its params). */
export type PizzaSceneConfig = {
  scene?: "ambient" | "slicing" | "topping" | "serving" | "compare" | "capstone" | "array" | "groups";
  slices?: number;
  spots?: number;
  topNumerator?: number;
  topDenominator?: number;
  topping?: string;
  serveGuests?: number;
  /** Compare scene: the two fractions to pick the bigger of (unit fractions if m omitted). */
  compareA?: { n: number; m?: number };
  compareB?: { n: number; m?: number };
  /** Capstone scene: several topping orders, each a fraction of the N spots ,
   *  the child builds one signature pizza (e.g. 1/2 pepperoni + 1/4 mushroom +
   *  1/4 olive → the fractions add to one whole). */
  orders?: { topping: string; num: number; den: number }[];
  /** Array scene (multiplication): a `rows` × `cols` tray, placed ROW-ATOMICALLY. */
  rows?: number;
  cols?: number;
  /** Groups scene (multiplication / division): `mode` = build | fix | share | group. */
  groups?: number;
  perGroup?: number;
  total?: number;
  mode?: "build" | "fix" | "share" | "group";
  orderText?: string;
};

/** Where the ambient rail gently zooms + spotlights on the current step, so the
 *  world reacts instead of sitting still. Derived per step (see SproutSidebar). */
/** Two deliberate framings only (no more random per-step zoom): `wide` shows the
 *  COMPLETE pizzeria (idle/story steps); `order` is a steady, gentle closer view
 *  that STILL keeps the kitchen (Nonna + Chef) + the storefront counter in frame
 *  while the child works an order. */
export type RailFocus = "wide" | "order";
// `order` zooms the SAME building into its lower two floors, the first-floor
// kitchen (Nonna working, floor 0.635) + the ground-floor counter (the waiting
// customer, floor 0.9). transformOrigin sits low (near the counter) so the street
// crops away and the kitchen rises to mid-frame. Calibrated from a screenshot.
const RAIL_FOCI: Record<RailFocus, { cx: number; cy: number; scale: number }> = {
  wide: { cx: 0.5, cy: 0.5, scale: 1.0 },
  // The inside/order view (interior cutaway) zooms onto the TWO lower floors ,
  // the kitchen (Nonna working) + the counter (the customer), cropping the roof +
  // upper facade while keeping both floors fully in frame.
  order: { cx: 0.5, cy: 0.82, scale: 1.55 },
};

/** Time of day, the lesson runs morning → night across the 14 steps, so the
 *  world feels like one day. `overlay` tints the sky/scene; `lamp` lights the
 *  shop windows at dusk/night. */
export type RailTime = "dawn" | "day" | "dusk" | "night";
const TIME_SKY: Record<RailTime, { overlay: string; lamp: number; stars?: boolean }> = {
  dawn: { overlay: "linear-gradient(180deg, rgba(255,166,116,0.44) 0%, rgba(255,208,152,0.18) 40%, transparent 66%)", lamp: 0.12 },
  day: { overlay: "linear-gradient(180deg, rgba(150,206,255,0.18) 0%, transparent 46%)", lamp: 0 },
  dusk: { overlay: "linear-gradient(180deg, rgba(255,108,52,0.5) 0%, rgba(150,70,120,0.34) 46%, rgba(46,32,76,0.28) 100%)", lamp: 0.6, stars: true },
  night: { overlay: "linear-gradient(180deg, rgba(10,15,58,0.8) 0%, rgba(18,17,54,0.72) 45%, rgba(6,6,26,0.6) 100%)", lamp: 1, stars: true },
};
// deterministic little star field (no RNG, positions fixed) for the night sky.
const STARS = [
  [8, 6], [16, 12], [24, 4], [33, 9], [44, 5], [58, 11], [67, 4], [76, 9], [88, 6], [93, 13],
  [12, 20], [30, 18], [50, 22], [72, 19], [84, 22], [5, 15], [40, 15], [62, 15], [90, 19], [20, 8],
];

export type PizzaConfig = PizzaSceneConfig & {
  /** A CHAINED order (the cook-off): the child flows through these stations in
   *  turn on one canvas, solving each advances to the next; the last wins. */
  sequence?: PizzaSceneConfig[];
  forcingHint?: string;
  /** Which part of the pizzeria the ambient rail zooms toward this step. */
  railFocus?: RailFocus;
  /** Time of day + Nonna's reaction + the staged cast for the ambient rail. */
  railTime?: RailTime;
  railReaction?: RailReaction;
  railCast?: RailCast;
  /** The current order's fraction, shown on the rail's little café chalkboard ,
   *  the one element that re-anchors the child to the math. Null on non-order steps. */
  railChalk?: { num: number; den: number } | null;
  /** How many fair orders have been served so far (won interactive steps), the
   *  window fills + warms with this count. */
  railSeats?: number;
  /** Which STORY customer sprite waits at the counter this step, matches the
   *  step's story-slide identity (cust-twins / cust-family / cust-picky …).
   *  Undefined → the generic customer. */
  railCustomer?: string;
};

/** The required StageHandlers, all no-ops, a pizza scene is direct-manipulation,
 *  not worker-driven, so no block RPC ever calls these. */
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

export const PizzaStage = forwardRef<MazeStageRef, { config: PizzaConfig; onWin?: () => void }>(
  function PizzaStage({ config, onWin }, ref) {
    const scene = config.scene ?? "ambient";
    const [won, setWon] = useState(false);
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      playOrderComplete(); // the happy "order complete" chime, puzzles only
      onWin?.();
    }, [onWin]);

    // preload the puzzle SFX when an interactive board mounts (audio on puzzles only)
    useEffect(() => { if (scene !== "ambient") preloadPuzzleSfx(); }, [scene]);

    const reset = useCallback(() => {
      wonRef.current = false;
      setWon(false);
      setResetKey((k) => k + 1);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        handlers: NOOP,
        reset,
        getResult: () => (scene === "ambient" ? "win" : wonRef.current ? "win" : "running"),
      }),
      [reset, scene],
    );

    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: "#2a1a12" }}>
        {scene === "slicing" ? (
          <SlicingScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : scene === "topping" ? (
          <SliceToppingScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : scene === "compare" ? (
          <CompareScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : scene === "serving" ? (
          <ServeScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : scene === "capstone" ? (
          <SliceToppingScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : scene === "array" ? (
          <ArrayScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : scene === "groups" ? (
          <GroupsScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : (
          <AmbientScene focus={config.railFocus} time={config.railTime} reaction={config.railReaction} cast={config.railCast} chalk={config.railChalk} seats={config.railSeats} customer={config.railCustomer} />
        )}
      </div>
    );
  },
);

/** Measure a container and return a COVER rect of the given aspect (w/h): the
 *  image fills the box (may exceed it), centred horizontally and BOTTOM-biased
 *  vertically so the ground stays glued to the floor and only the sky/roof clips
 *  at the top. Ported from MazeStage's measure + rAF-retry so it survives
 *  first-paint 0-boxes and any resize, JS px, NOT CSS container-query units
 *  (those collapse in Safari/FF under indefinite flex height, per CLAUDE.md). */
function useCoverRect<T extends HTMLElement>(ref: React.RefObject<T | null>, aspect: number) {
  const [rect, setRect] = useState({ left: 0, top: 0, w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let tries = 0;
    const measure = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (W === 0 || H === 0) return false;
      // cover: scale so BOTH dims are filled (aspect = w/h)
      let w = W;
      let h = W / aspect;
      if (h < H) {
        h = H;
        w = H * aspect;
      }
      setRect({ left: (W - w) / 2, top: H - h, w, h }); // centre X, bottom-align Y
      return true;
    };
    const tick = () => {
      if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick);
    };
    tick();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [ref, aspect]);
  return rect;
}

/** Calibration flag, draws floor guide lines + feet dots. Off for the clean scene. */
const PIZZA_DEBUG = false;

/* ── Ambient: the pizza-shop as a LIVE GAME STAGE ────────────────────────────
 *  The EMPTY building (building.png) is the static backdrop, pinned to a COVER
 *  rect (fills the rail, bottom-biased so the ground stays glued and only the
 *  sky clips). The living cast is driven by the scene engine (`pizzaScene.tsx`),
 *  each grounded on a painted FLOOR line so nothing floats at any size:
 *    • Nonna    , tosses dough at the counter (kitchen)
 *    • Chef-Kid , patrols the kitchen floor (4-directional walk)
 *    • townsfolk, two walk the pavement at different speeds
 *    • SliceBot , the rival robot rolls past on the street
 *  Plus the "Nonna's Pizza" sign and ambient FX (clouds, oven-glow, chimney
 *  smoke). `paused` freezes every animation. */
function AmbientScene({ paused = false, focus = "wide", time = "day", reaction = "idle", cast = "quiet", chalk = null, seats = 0, customer }: { paused?: boolean; focus?: RailFocus; time?: RailTime; reaction?: RailReaction; cast?: RailCast; chalk?: { num: number; den: number } | null; seats?: number; customer?: string }) {
  const play = paused ? "paused" : "running";
  const wrapRef = useRef<HTMLDivElement>(null);
  const rect = useCoverRect(wrapRef, 896 / 1200); // building.png is 3:4 (w/h)
  const f = RAIL_FOCI[focus] ?? RAIL_FOCI.wide;
  // INSIDE view (order steps) = the interior cutaway; OUTSIDE (story) = exterior.
  const inside = focus === "order";
  const sky = TIME_SKY[time] ?? TIME_SKY.day;

  // LIVE mid-puzzle acks: the centre puzzle pings `railPulse` on each fair action;
  // the rail answers with a soft tick + a firefly wink at the window. Deliberately
  // tiny + peripheral (mistakes get NO rail reaction, never punishing).
  const pulse = useStore((s) => s.railPulse);
  const lastPulse = useRef(0);
  const [wink, setWink] = useState(0);
  useEffect(() => {
    if (pulse.seq === 0 || pulse.seq === lastPulse.current) return;
    lastPulse.current = pulse.seq;
    if (pulse.kind !== "mistake") { playRailTick(); setWink(pulse.seq); }
  }, [pulse.seq, pulse.kind]);

  return (
    <div ref={wrapRef} className="relative w-full h-full overflow-hidden" style={{ background: "#bfe6ff" }} data-pizza-stage data-seats={seats}>
      {/* the pinned 3:4 STAGE rect, building maps 1:1, sprites ground to floor baselines */}
      <div className="absolute overflow-hidden" style={{ left: rect.left, top: rect.top, width: rect.w, height: rect.h }}>
        {/* the ZOOM layer, a gentle per-step push toward the focus area; the
            spotlight vignette below sits OUTSIDE it so it stays a stable highlight */}
        <div
          className="absolute inset-0"
          style={{
            transform: `scale(${f.scale})`,
            transformOrigin: `${(f.cx * 100).toFixed(1)}% ${(f.cy * 100).toFixed(1)}%`,
            transition: "transform 0.85s cubic-bezier(.4,0,.2,1)",
          }}
        >
        {/* the EMPTY building cutaway, always the same world; order steps ZOOM in
            (RAIL_FOCI.order) rather than swapping to a separate scene. rect IS 3:4
            so it fills with no crop; sprites ground to the painted floor lines. */}
        <OptImage src={inside ? "/tiny/pizzaworld/building-cutaway.png" : "/tiny/pizzaworld/building.png"} alt="" draggable={false} className="absolute inset-0 w-full h-full" />

        {/* "Nonna's Pizza" shop sign, crisp CSS wordmark on the storefront (the
            story shop name; baked AI text garbles, so we overlay it). rect.w drives
            the size so it scales with the stage. Position tuned from a screenshot. */}
        {!inside && rect.w > 0 && (
          <div
            className="absolute"
            style={{ left: "50%", top: "60%", transform: "translateX(-50%)", textAlign: "center", pointerEvents: "none", lineHeight: 1 }}
          >
            <div
              style={{
                fontFamily: "'Snell Roundhand','Brush Script MT','Segoe Script',cursive",
                fontWeight: 700,
                color: "#fff7e6",
                fontSize: rect.w * 0.08,
                textShadow: "0 2px 0 #7a2018, 0 3px 8px rgba(0,0,0,0.45)",
                transform: "rotate(-3deg)",
              }}
            >
              Nonna's
            </div>
            <div
              style={{
                display: "inline-block",
                marginTop: rect.w * 0.004,
                padding: `${rect.w * 0.004}px ${rect.w * 0.02}px`,
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontWeight: 800,
                letterSpacing: rect.w * 0.006,
                color: "#c0392b",
                background: "#fff7e6",
                borderRadius: rect.w * 0.012,
                fontSize: rect.w * 0.05,
                boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
              }}
            >
              PIZZA
            </div>
          </div>
        )}

        {/* drifting clouds across the top sky */}
        {[{ t: 8, d: 34 }, { t: 17, d: 46 }].map((c, i) => (
          <div
            key={`cloud-${i}`}
            aria-hidden
            className="absolute rounded-full"
            style={{
              top: `${c.t}%`,
              left: "-20%",
              width: "12%",
              height: "2.6%",
              background: "rgba(255,255,255,0.9)",
              filter: "blur(1px)",
              animation: `pz-cloud ${c.d}s linear ${i * 9}s infinite`,
              animationPlayState: play,
            }}
          />
        ))}

        {/* warm oven-glow flicker (over the brick oven, right of the kitchen) */}
        <div
          aria-hidden
          className="absolute"
          style={{
            left: inside ? "66%" : "62%",
            top: inside ? "52%" : "50%",
            width: "16%",
            height: "12%",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,140,40,0.6), transparent 70%)",
            filter: "blur(6px)",
            animation: "pz-glow 1.1s ease-in-out infinite",
            animationPlayState: play,
          }}
        />

        {/* ── the LIVING cast: Nonna + Chef-Kid always in the kitchen, plus the
            step's crowd. On order steps the cast is a clean kitchen + the waiting
            customer at the counter (the zoom frames exactly them). ── */}
        <SceneAgents rectH={rect.h} paused={paused} debug={PIZZA_DEBUG} reaction={reaction} cast={cast} seats={seats} inside={inside} customer={customer} />

        {/* smoke puffs rising & fading from the chimney */}
        {[0, 1, 2].map((i) => (
          <div
            key={`smoke-${i}`}
            aria-hidden
            className="absolute rounded-full"
            style={{
              left: "80%",
              top: "13%",
              width: "2.8%",
              height: "2.1%",
              background: "rgba(215,215,215,0.7)",
              filter: "blur(2px)",
              animation: `pz-smoke 3.3s ease-out ${i * 1.1}s infinite`,
              animationPlayState: play,
            }}
          />
        ))}
        </div>
        {/* stable spotlight vignette, gently darkens the periphery so the
            focused area reads as highlighted (only when zoomed in) */}
        {f.scale > 1.02 && (
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${(f.cx * 100).toFixed(1)}% ${(f.cy * 100).toFixed(1)}%, transparent 34%, rgba(30,16,4,0.30) 78%)`,
              transition: "background 0.85s ease",
            }}
          />
        )}
        {/* time-of-day tint, the lesson runs morning → night across the steps */}
        {sky.overlay !== "transparent" && (
          <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: sky.overlay, transition: "background 1s ease" }} />
        )}
        {/* NIGHT sky, a glowing moon + a twinkling star field, drawn OVER the dark tint */}
        {sky.stars && (
          <>
            <div aria-hidden className="absolute pointer-events-none" style={{ left: "80%", top: "5%", width: "10%", aspectRatio: "1", borderRadius: "50%", background: "radial-gradient(circle at 38% 38%, #fff8e6, #ffe9b0 55%, rgba(255,233,176,0.25) 80%, transparent)", boxShadow: "0 0 26px rgba(255,236,180,0.55)", opacity: sky.lamp }} />
            {STARS.map(([x, y], i) => (
              <div key={`star-${i}`} aria-hidden className="absolute pointer-events-none" style={{ left: `${x}%`, top: `${y}%`, width: 3, height: 3, borderRadius: "50%", background: "#fff", boxShadow: "0 0 4px rgba(255,255,255,0.9)", opacity: sky.lamp, animation: `pz-twinkle ${(2 + (i % 4) * 0.6).toFixed(1)}s ease-in-out ${((i % 5) * 0.4).toFixed(1)}s infinite`, animationPlayState: play }} />
            ))}
          </>
        )}
        {/* LIT-SHOP glow at dusk/night, the interior, windows + oven glow WARM and
            punch through the dark (screen blend) so the shop reads as lit, not just dim */}
        {sky.lamp > 0 && (
          <>
            <div aria-hidden className="absolute pointer-events-none" style={{ left: "50%", top: "62%", width: "58%", height: "30%", transform: "translateX(-50%)", background: "radial-gradient(ellipse at center, rgba(255,203,122,0.8), transparent 66%)", opacity: sky.lamp, filter: "blur(9px)", mixBlendMode: "screen", transition: "opacity 1s ease" }} />
            <div aria-hidden className="absolute pointer-events-none" style={{ left: "38%", top: "45%", width: "42%", height: "22%", transform: "translateX(-50%)", background: "radial-gradient(ellipse at center, rgba(255,192,104,0.62), transparent 70%)", opacity: sky.lamp * 0.9, filter: "blur(8px)", mixBlendMode: "screen", transition: "opacity 1s ease" }} />
            <div aria-hidden className="absolute pointer-events-none" style={{ left: "62%", top: "50%", width: "16%", height: "14%", background: "radial-gradient(circle, rgba(255,142,52,0.72), transparent 70%)", opacity: sky.lamp, filter: "blur(5px)", mixBlendMode: "screen" }} />
          </>
        )}
        {/* WARMTH-AS-SCORE: the shop glows warmer from the storefront as the
            window fills (each served guest adds warmth), the light IS the score */}
        {seats > 0 && (
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{ background: "radial-gradient(ellipse 92% 52% at 50% 94%, rgba(255,178,88,0.85), transparent 66%)", opacity: Math.min(seats / 8, 1) * 0.5, mixBlendMode: "soft-light", transition: "opacity 1.4s ease" }}
          />
        )}
      </div>

      {/* ── the café chalkboard, "today's order" as a fraction, the one element
          that re-anchors the child to the math. Stable (unzoomed) so it's always
          readable; a little sandwich-board on the pavement. ── */}
      {chalk && (
        <div key={`${chalk.num}/${chalk.den}`} className="absolute" style={{ left: 10, bottom: 12, zIndex: 6, animation: "pz-chalk-in 0.5s cubic-bezier(.34,1.56,.64,1) both" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "6px 12px 8px", borderRadius: 10, background: "linear-gradient(180deg,#2f3b31,#232c26)", border: "3px solid #7a5230", boxShadow: "0 6px 14px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(255,255,255,0.05)" }}>
            <span style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: "0.14em", color: "#cdb48f", textTransform: "uppercase" }}>Today's order</span>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1, fontFamily: "'Chalkboard SE','Comic Sans MS',system-ui,cursive", color: "#f6f0e2" }}>
              <span style={{ fontSize: 19, fontWeight: 800 }}>{chalk.num}</span>
              <span style={{ width: 22, height: 2, background: "#f6f0e2", margin: "2px 0", borderRadius: 2 }} />
              <span style={{ fontSize: 19, fontWeight: 800 }}>{chalk.den}</span>
            </div>
          </div>
        </div>
      )}

      {/* live firefly wink at the window on each fair mid-puzzle action */}
      {wink > 0 && (
        <div
          key={wink}
          aria-hidden
          className="absolute pointer-events-none"
          style={{ left: `${40 + (wink % 6) * 3.5}%`, top: `${52 + (wink % 4) * 4}%`, width: 11, height: 11, marginLeft: -5.5, borderRadius: "50%", zIndex: 6, background: "radial-gradient(circle, rgba(255,244,190,0.95), rgba(255,205,110,0.55) 45%, transparent 72%)", animation: "pz-wink 0.65s ease-out both" }}
        />
      )}

      <style>{`
        /* clouds travel by transform (compositor-only), NOT left: animating a layout
           property forced a full main-thread style+layout pass every frame for the whole
           rail. The element is 12% wide and travels 138% of the sky (-20% → 118%), which
           is 1150% of its own width, so the path and timing are unchanged. */
        @keyframes pz-cloud { 0% { transform: translateX(0); opacity: 0; } 12% { opacity: 0.9; } 88% { opacity: 0.9; } 100% { transform: translateX(1150%); opacity: 0; } }
        @keyframes pz-glow { 0%,100% { opacity: 0.45; } 50% { opacity: 1; } }
        @keyframes pz-smoke { 0% { transform: translateY(0) scale(0.6); opacity: 0; } 20% { opacity: 0.7; } 100% { transform: translateY(-46px) scale(1.6); opacity: 0; } }
        @keyframes pz-bob  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes pz-chalk-in { 0% { transform: translateY(8px) rotate(-4deg) scale(0.85); opacity: 0; } 100% { transform: translateY(0) rotate(-2deg) scale(1); opacity: 1; } }
        @keyframes pz-wink { 0% { transform: scale(0.2); opacity: 0; } 35% { opacity: 1; } 100% { transform: scale(1.5) translateY(-8px); opacity: 0; } }
        @keyframes pz-twinkle { 0%,100% { opacity: 0.25; } 50% { opacity: 1; } }
      `}</style>
    </div>
  );
}

const FRACTION_WORD: Record<number, string> = { 2: "one half", 3: "one third", 4: "one fourth", 6: "one sixth", 8: "one eighth" };
const fractionWord = (n: number) => FRACTION_WORD[n] ?? `one ${n}th`;
/** The PLURAL name of the parts, so a finished cut is named in the lesson's own
 *  vocabulary ("2 equal halves", "4 equal fourths") instead of the generic
 *  "slices" — the review counted three words for the same thing on one board. */
const PARTS_WORD: Record<number, string> = { 2: "halves", 3: "thirds", 4: "fourths", 6: "sixths", 8: "eighths" };
const partsWord = (n: number) => PARTS_WORD[n] ?? "slices";

const CX = 200;
const CY = 200;
const R = 150; // pizza radius (the pizza still lives at 200,200 r150)
const TAU = Math.PI * 2;
const START = -Math.PI / 2; // wedge 0 starts at the top
// The slicing board's viewBox is PADDED well beyond the pizza so the whole board
// (not just the pizza) is a comfortable tap target for adding a slice, and so the
// wedges have room to fan apart on the win.
const VB_MIN = -60;
const VB_SPAN = 520;


/* ── The game-stage shell: warm card + a DOT progress counter + a single-line
 *  order ticket + a green confirm button. Every scene renders inside it. ── */

/** Order-progress dots, "3 of 6": one dot per unit of the task, filled as the
 *  child progresses.
 *
 *  The numeral used to read "3/6". On a FRACTIONS board that is the one notation
 *  the child is being taught to read as a quantity, so a progress readout wrote
 *  "3/4" beside a pizza that was not three quarters, and "0/1" beside a single
 *  compare question. It is a count, so it says so in words. `label` names what
 *  is being counted ("Slices: 0 of 2"); `text` replaces the readout outright for
 *  a board where nothing is being counted at all ("Question 1"). */
function DotCounter({ done, total, label, text }: { done: number; total: number; label?: string; text?: string }) {
  const shown = Math.min(total, 12);
  const filled = Math.max(0, Math.min(done, shown));
  return (
    // dark contrast pill so the dots + count read on the warm wooden backdrop
    <div
      className="flex items-center gap-2.5 px-3 py-1.5 rounded-full"
      style={{ background: "rgba(30,20,12,0.82)", boxShadow: "0 2px 9px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.1)" }}
    >
      <div className="flex items-center gap-1.5">
        {Array.from({ length: shown }).map((_, i) => {
          const active = i === filled && filled < shown; // the current order light
          return (
            <div
              key={i}
              style={{
                width: 13,
                height: 13,
                borderRadius: 999,
                background: i < filled ? "#7CFC98" : active ? "#ffd36b" : "rgba(255,255,255,0.2)",
                border: i < filled ? "1.5px solid #46b869" : active ? "1.5px solid #e0a83a" : "1.5px solid rgba(255,255,255,0.4)",
                boxShadow: i < filled ? "0 0 7px rgba(124,252,152,0.7)" : active ? "0 0 9px rgba(255,211,107,0.95)" : "none",
                transition: "background 0.25s, border 0.25s, box-shadow 0.25s",
                animation: active ? "pz-dotpulse 1s ease-in-out infinite" : undefined,
              }}
            />
          );
        })}
      </div>
      <span className="text-[13px] font-extrabold" style={{ color: "#fff2da" }}>
        {text ?? `${label ? `${label}: ` : ""}${done} of ${total}`}
      </span>
      <style>{`@keyframes pz-dotpulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.32); } }`}</style>
    </div>
  );
}

function Confetti() {
  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({ length: 16 }).map((_, i) => (
        <div key={i} className="absolute" style={{ left: `${6 + i * 5.6}%`, top: "34%", width: 9, height: 9, borderRadius: i % 2 ? 999 : 2, background: ["#ff5252", "#ffd54a", "#7CFC98", "#54a0ff", "#ff8c42"][i % 5], animation: `pz-confetti 1.15s ease-out ${(i % 5) * 0.05}s forwards` }} />
      ))}
      <style>{`@keyframes pz-confetti { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(260px) rotate(320deg); opacity: 0; } }`}</style>
    </div>
  );
}

/** TOP-DOWN view of Nonna's prep table, you're the chef looking down at your
 *  work. A warm wooden table surface (top-down planks + grain), an overhead
 *  light + depth vignette, a flour dusting, and a few top-down props (pizza
 *  cutter, basil, a checkered napkin corner) framing the board. The interactive
 *  pizza sits on a cutting board (drawn per-scene) so it never floats. */
function KitchenBackdrop() {
  return (
    <div aria-hidden className="absolute inset-0 z-0 overflow-hidden">
      {/* the real TOP-DOWN Nonna's-table art (flour, cutter, tomatoes, cheese,
          pepperoni, basil, checkered napkin, clear floured centre for the pizza) */}
      <OptImage src="/tiny/pizzatable/table.png" alt="" draggable={false} className="absolute inset-0 w-full h-full" style={{ objectFit: "cover" }} />
      {/* gentle overhead warm light on the centre + a soft depth vignette so the
          pizza (drawn on its board) pops in the middle */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(52% 46% at 50% 45%, rgba(255,238,184,0.16), transparent 60%)" }} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(74% 68% at 50% 46%, transparent 42%, rgba(26,13,3,0.30) 100%)" }} />
    </div>
  );
}

/** The cutting board the pizza sits on, a wooden round board drawn INSIDE a
 *  scene's SVG (viewBox 0 0 400 400) so it scales with the pizza. Tags the pizza's
 *  spot on the table so it never looks random. */
function CuttingBoard() {
  return (
    <g aria-hidden>
      <circle cx={CX} cy={CY} r={R + 40} fill="#8a5a30" />
      <circle cx={CX} cy={CY} r={R + 40} fill="none" stroke="#6f451f" strokeWidth="4" />
      <circle cx={CX} cy={CY} r={R + 30} fill="#a5723f" />
      {/* faint board grain */}
      <circle cx={CX} cy={CY} r={R + 22} fill="none" stroke="rgba(255,230,190,0.12)" strokeWidth="2" />
    </g>
  );
}

/** The stacked fraction chip (num over den with a bar) for the dashboard. */
function FractionChip({ num, den }: { num: number; den: number }) {
  return (
    <div className="flex flex-col items-center justify-center font-extrabold shrink-0 rounded-xl px-3 py-1.5 text-[22px]" style={{ background: "#f1e7d0", border: "2px solid #e2d4b0", color: "#3a2417", lineHeight: 1 }}>
      <span className="px-1.5" style={{ borderBottom: "3px solid #ea7a2a", paddingBottom: 3 }}>{num}</span>
      <span className="px-1.5 pt-1">{den}</span>
    </div>
  );
}

function StageShell({
  progress,
  orderText,
  fraction,
  children,
  readout,
  confirmLabel,
  confirmReady,
  onConfirm,
  celebrating,
}: {
  progress?: { done: number; total: number; label?: string; text?: string };
  orderText?: string;
  fraction?: { num: number; den: number };
  children: React.ReactNode;
  readout: React.ReactNode;
  confirmLabel?: string;
  confirmReady?: boolean;
  onConfirm?: () => void;
  celebrating?: boolean;
}) {
  return (
    <div className="relative w-full h-full overflow-hidden">
      <KitchenBackdrop />
      <MuteButton />
      <div className="relative z-10 w-full h-full flex flex-col items-center px-3 pt-2 pb-3 gap-2">
        {progress && (
          <div className="shrink-0">
            <DotCounter done={progress.done} total={progress.total} label={progress.label} text={progress.text} />
          </div>
        )}
        {orderText && (
          <div
            className="shrink-0 max-w-2xl px-3.5 py-1 rounded-full text-[12.5px] font-bold text-center"
            style={{ background: "rgba(255,247,230,0.94)", color: "#7a3b12", boxShadow: "0 2px 7px rgba(0,0,0,0.22)" }}
          >
            📋 {orderText}
          </div>
        )}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">{children}</div>
        {/* footer dashboard card (mockup-style): fraction chip · instruction · confirm */}
        <div className="shrink-0 w-full flex justify-center">
          <div
            className="w-full max-w-2xl flex items-center gap-3 rounded-2xl px-4 py-2.5"
            style={{ background: "#fff7e6", border: "2px solid rgba(255,255,255,0.75)", boxShadow: "0 5px 0 rgba(0,0,0,0.18), 0 10px 22px rgba(0,0,0,0.28)" }}
          >
            {fraction && <FractionChip num={fraction.num} den={fraction.den} />}
            <div className="flex-1 min-w-0 text-center" style={{ color: "#3a2417" }}>{readout}</div>
            {onConfirm && (
              <button
                type="button"
                onClick={() => confirmReady && onConfirm()}
                disabled={!confirmReady}
                className="shrink-0 px-5 py-2.5 rounded-xl font-extrabold text-[15px] uppercase tracking-wide press-bounce transition-all inline-flex items-center gap-2"
                style={confirmReady ? { background: "#22C55E", color: "#fff", border: "2px solid #fff", boxShadow: "0 5px 0 #16A34A" } : { background: "#e2d4b0", color: "#a99a78", cursor: "not-allowed", border: "2px solid #f1e7d0" }}
              >
                {confirmLabel}
              </button>
            )}
          </div>
        </div>
      </div>
      {celebrating && <Confetti />}
    </div>
  );
}

/** A little sound on/off toggle in the puzzle corner (audio lives on puzzles only). */
function MuteButton() {
  const [muted, setMuted] = useState(isMuted());
  return (
    <button
      type="button"
      onClick={() => setMuted(toggleMuted())}
      className="absolute top-2 right-2 z-20 w-9 h-9 rounded-full flex items-center justify-center text-[16px] press-bounce"
      style={{ background: "rgba(255,247,230,0.92)", border: "2px solid rgba(0,0,0,0.12)", boxShadow: "0 2px 6px rgba(0,0,0,0.2)" }}
      title={muted ? "Sound off, tap for sound" : "Sound on, tap to mute"}
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
    >
      <span aria-hidden>{muted ? "🔇" : "🔊"}</span>
    </button>
  );
}

/** A point in the pizza board's SVG space. Used by the topping-ring layout in
 *  the Assemble / Capstone scenes. */
type Pt = { x: number; y: number };

/** A Duolingo-style − PIECE / + PIECE control button (blue, rounded, drop-shadow). */
function PieceButton({ kind, onClick, disabled }: { kind: "plus" | "minus"; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onClick()}
      disabled={disabled}
      aria-label={kind === "plus" ? "Add a slice" : "Remove a slice"}
      className="press-bounce inline-flex items-center gap-2 rounded-2xl font-extrabold uppercase select-none"
      style={{
        padding: "11px 20px",
        fontSize: 15,
        letterSpacing: "0.04em",
        color: disabled ? "#a99a78" : "#fff",
        background: disabled ? "#e6d9bc" : "#F0912E", // warm pizzeria orange (theme), not Duolingo blue
        boxShadow: disabled ? "0 3px 0 #d0c09a" : "0 5px 0 #C66E19",
        cursor: disabled ? "default" : "pointer",
      }}
    >
      <span className="inline-flex items-center justify-center rounded-full" style={{ width: 24, height: 24, background: "rgba(255,255,255,0.32)", fontSize: 20, lineHeight: 1, paddingBottom: 2 }} aria-hidden>
        {kind === "plus" ? "+" : "−"}
      </span>
      Slice
    </button>
  );
}

/* ── Slicing: cut the pizza into N equal wedges, Duolingo-style ───────────────
 *  FAST tap interaction for young kids: tap + PIECE / − PIECE to set how many
 *  equal slices the pizza is cut into (1 whole → 2 → 3 → …). The pizza is drawn
 *  IN CODE as N exactly-equal FLAT wedges (arc math, clean Duolingo look: flat
 *  cheese, gaps between slices, a tiny centre hole, no realistic texture), so
 *  every state is geometrically equal and the win is simply reaching the target
 *  count. Teaches: N equal parts → each is 1/N. */
export function SlicingScene({
  config,
  won,
  onSolved,
  initialCount,
}: {
  config: PizzaConfig;
  won: boolean;
  onSolved: () => void;
  initialCount?: number; // preview/debug only — start already cut into N pieces
}) {
  const target = Math.max(2, config.slices ?? 2);
  const [count, setCount] = useState(initialCount ?? 1); // how many equal pieces (1 = whole)
  const [flash, setFlash] = useState(0);
  const isCorrect = count === target;

  // Each tap HALVES what is there — 1 -> 2 -> 4 -> 8 — which is how a pizza is
  // actually cut and, more importantly, keeps every state a real partition of the
  // whole. Stepping +1 re-divided the pizza into n equal parts on every tap, so on
  // the way to fourths it passed through THIRDS: a child who stopped there, or
  // simply looked, took away a wrong picture of a fourth. It also labelled that
  // state "3/4" in the counter, which is a different fraction again.
  // Odd targets keep the old +1 step; nothing in this lesson uses one.
  const halving = target % 2 === 0 && Number.isInteger(Math.log2(target));
  const addPiece = () => {
    if (won || count >= target) return;
    setCount((c) => Math.min(target, halving ? c * 2 : c + 1));
    setFlash((f) => f + 1); playSlice(); pingRail("fairCut");
  };
  const removePiece = () => {
    if (won || count <= 1) return;
    setCount((c) => Math.max(1, halving ? Math.floor(c / 2) : c - 1));
    playSlice();
  };

  // one exactly-equal FLAT wedge: a gap between slices + a tiny centre hole give
  // the clean Duolingo "separated slices" look; equal BY CONSTRUCTION (TAU/n each).
  const RIN = R * 0.055;
  const flatWedge = (i: number, n: number) => {
    const step = TAU / n;
    const g = Math.min(0.06, step * 0.28); // gap can't exceed the slice for big n
    const a0 = START + i * step + g / 2;
    const a1 = START + (i + 1) * step - g / 2;
    const ox0 = CX + R * Math.cos(a0), oy0 = CY + R * Math.sin(a0);
    const ox1 = CX + R * Math.cos(a1), oy1 = CY + R * Math.sin(a1);
    const ix0 = CX + RIN * Math.cos(a0), iy0 = CY + RIN * Math.sin(a0);
    const ix1 = CX + RIN * Math.cos(a1), iy1 = CY + RIN * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${ix0.toFixed(1)} ${iy0.toFixed(1)} L ${ox0.toFixed(1)} ${oy0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${RIN} ${RIN} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z`;
  };
  const wedgeMid = (i: number, n: number) => START + (i + 0.5) * (TAU / n);
  const CHEESE = "#F6C445", CRUST = "#E0982E";

  return (
    <StageShell
      // a whole (uncut) pie shows 0 slices made; each + Slice adds one equal slice.
      // ONE TERM across the lesson: the review asked us to "settle on one term", and
      // the content says "slice" 136 times to "piece" 44 — every fraction sentence is
      // built on it ("1 of the 4 equal slices", "which slice is bigger").
      // clamp at target so an overshoot never reads as a numerator above the
      // denominator (e.g. "3/2") before the child taps − Slice.
      progress={{ done: Math.min(count === 1 ? 0 : count, target), total: target, label: "Slices" }}
      orderText={config.orderText}
      confirmLabel="Serve it!"
      confirmReady={isCorrect && !won}
      onConfirm={onSolved}
      celebrating={won}
      // The bottom bar reports STATE, it does not repeat the order. The banner
      // above already carries the instruction ("Cut ONE pizza into 2 equal
      // halves"); printing a second, differently-worded copy of it down here was
      // the same task told twice on one screen. "Fair share" is gone too — the
      // condition being taught is EQUAL, and fair is the story word for it.
      readout={
        won ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>🎉 Equal share! Each slice is 1/{target} ({fractionWord(target)})</div>
        ) : isCorrect ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>{target} equal slices! Each one is 1/{target}.</div>
        ) : count > 1 ? (
          <div className="text-[16px] font-bold" style={{ color: "#7a3b12" }}>Slices: <b>{count}</b> of <b>{target}</b>, cut each one in half again.</div>
        ) : (
          <div className="text-[16px] font-bold" style={{ color: "#7a3b12" }}>One whole pizza. Tap <b>+ Slice</b> to cut it. 🍕</div>
        )
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-4">
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          <svg
            viewBox="0 0 400 400"
            className="w-auto select-none"
            style={{ maxHeight: "100%", maxWidth: "100%", filter: won ? "drop-shadow(0 0 18px rgba(120,220,120,0.6))" : "none" }}
          >
            {/* keep the wooden board (matches the kitchen backdrop); the flat cheese
                TILES sit on it, with gaps between slices showing the crust/board. */}
            <CuttingBoard />
            <circle cx={CX} cy={CY} r={R + 8} fill="#e6a24b" />
            <circle cx={CX} cy={CY} r={R + 3} fill="#c9772f" />
            {count <= 1 ? (
              <circle cx={CX} cy={CY} r={R} fill={CHEESE} stroke={CRUST} strokeWidth="5" />
            ) : (
              Array.from({ length: count }).map((_, i) => {
                const off = won ? 12 : 0; // fan the equal slices apart on the win
                const a = wedgeMid(i, count);
                const dx = Math.cos(a), dy = Math.sin(a);
                return (
                  <g key={`w${i}`} style={{ transform: `translate(${(dx * off).toFixed(1)}px, ${(dy * off).toFixed(1)}px)`, transition: "transform 0.45s cubic-bezier(.34,1.56,.64,1)" }}>
                    <path d={flatWedge(i, count)} fill={CHEESE} stroke={CRUST} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
                    {isCorrect && (
                      <text x={(CX + R * 0.56 * dx).toFixed(1)} y={(CY + R * 0.56 * dy).toFixed(1)} textAnchor="middle" dominantBaseline="central" fontWeight="900" fontSize={count > 6 ? "17" : "23"} fill="#7a3b12" style={{ paintOrder: "stroke", stroke: "#fff7e6", strokeWidth: 4 }}>
                        1/{target}
                      </text>
                    )}
                  </g>
                );
              })
            )}
            {flash > 0 && <circle key={flash} cx={CX} cy={CY} r={R + 6} fill="none" stroke="#fff" strokeWidth="6" style={{ animation: "pz-cutflash 0.4s ease-out forwards" }} />}
          </svg>
        </div>
        {/* Duolingo-style − PIECE / + PIECE controls: one fast tap adds/removes a slice */}
        <div className="shrink-0 flex items-center justify-center gap-3" style={{ height: 54 }}>
          <PieceButton kind="minus" onClick={removePiece} disabled={won || count <= 1} />
          <PieceButton kind="plus" onClick={addPiece} disabled={won || count >= target} />
        </div>
      </div>
      <style>{`
        @keyframes pz-cutflash { 0% { opacity: 0.85; } 100% { opacity: 0; } }
      `}</style>
    </StageShell>
  );
}

/** A clean FLAT-VECTOR topping (Cuemath-style), centred at (x,y), optionally
 *  rotated. One visual language for the crate + the pizza + the capstone. */
const TOPPINGS: Record<string, { label: string; emoji: string }> = {
  pepperoni: { label: "Pepperoni", emoji: "🍕" },
  mushroom: { label: "Mushroom", emoji: "🍄" },
  olive: { label: "Olive", emoji: "🫒" },
  pepper: { label: "Green pepper", emoji: "🫑" },
  basil: { label: "Basil", emoji: "🌿" },
};
function ToppingIcon({ x, y, kind, rot = 0, r = 13 }: { x: number; y: number; kind: string; rot?: number; r?: number }) {
  let shape: React.ReactNode;
  switch (kind) {
    case "mushroom":
      shape = (
        <g>
          <path d="M -12 3 C -12 -11, 12 -11, 12 3 C 12 6, -12 6, -12 3 Z" fill="#efe3c8" stroke="#c3ac7e" strokeWidth="1.6" />
          <ellipse cx="0" cy="2.5" rx="4.5" ry="2.3" fill="#cbb488" />
        </g>
      );
      break;
    case "olive":
      shape = (
        <g>
          <circle r="12" fill="#33343d" stroke="#1f2027" strokeWidth="1.6" />
          <circle r="4.6" fill="#d79a52" />
        </g>
      );
      break;
    case "pepper":
      shape = (
        <g>
          <circle r="12" fill="#4e9a3a" stroke="#3a7a2b" strokeWidth="1.6" />
          <circle r="5" fill="#eab54a" />
        </g>
      );
      break;
    case "basil":
      shape = (
        <g>
          <path d="M 0 -12 C 8 -6, 8 6, 0 12 C -8 6, -8 -6, 0 -12 Z" fill="#4c9a3f" stroke="#3a7a2f" strokeWidth="1.4" />
          <path d="M 0 -8.5 L 0 8.5" stroke="#3a7a2f" strokeWidth="1.2" />
        </g>
      );
      break;
    default: // pepperoni
      shape = (
        <g>
          <circle r="13" fill="#d24a3c" stroke="#a5342a" strokeWidth="2.2" />
          <circle cx="-4.5" cy="-3.5" r="2.1" fill="#b23a2e" />
          <circle cx="4.5" cy="2.5" r="2.5" fill="#b23a2e" />
          <circle cx="-2" cy="5.5" r="1.7" fill="#b23a2e" />
          <circle cx="5" cy="-4.5" r="1.6" fill="#b23a2e" />
        </g>
      );
  }
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${r / 13})`}>{shape}</g>;
}

/* ── Assemble: fraction of a COLLECTION (the Cuemath model, story-wrapped) ────
 *  The pizza has N topping SPOTS. The order asks for a fraction (num/den) of
 *  them topped, tap M = num/den × N spots. Teaches: numerator/denominator of a
 *  set + the operator routine (split N by the denominator, take the numerator).
 *  Fair-share framing, corrective feedback, "M of N = num/den" readout. */
function AssembleScene({
  config,
  won,
  onSolved,
}: {
  config: PizzaConfig;
  won: boolean;
  onSolved: () => void;
}) {
  const N = Math.max(2, config.spots ?? 8);
  const num = Math.max(1, config.topNumerator ?? 1);
  const den = Math.max(2, config.topDenominator ?? 2);
  const topping = config.topping ?? "pepperoni";
  const target = Math.max(0, Math.min(N, Math.round((N * num) / den)));
  const fracLabel = num === 1 ? fractionWord(den) : `${num}/${den}`;

  // which SUPPLY items have been moved onto the pizza (the collection is the supply of N)
  const [placed, setPlaced] = useState<boolean[]>(() => Array(N).fill(false));
  const count = placed.filter(Boolean).length;
  const isCorrect = count === target;

  const toggle = (i: number) => {
    if (won) return;
    setPlaced((p) => {
      if (!p[i]) { pingRail("place"); playPlaceTopping(); } // adding a topping → pop
      return p.map((v, k) => (k === i ? !v : v));
    });
  };

  const cols = N <= 4 ? N : N <= 6 ? 3 : 4;
  const rows = Math.ceil(N / cols);

  // ring positions on the PIZZA, the first `count` fill in order as toppings land
  const ring = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    if (N <= 8) {
      for (let i = 0; i < N; i++) {
        const a = START + (i * TAU) / N;
        pts.push({ x: CX + R * 0.58 * Math.cos(a), y: CY + R * 0.58 * Math.sin(a) });
      }
    } else {
      const inner = Math.ceil(N / 3);
      const outer = N - inner;
      for (let i = 0; i < inner; i++) {
        const a = START + (i * TAU) / inner;
        pts.push({ x: CX + R * 0.32 * Math.cos(a), y: CY + R * 0.32 * Math.sin(a) });
      }
      for (let i = 0; i < outer; i++) {
        const a = START + (i * TAU) / outer + 0.25;
        pts.push({ x: CX + R * 0.7 * Math.cos(a), y: CY + R * 0.7 * Math.sin(a) });
      }
    }
    return pts;
  }, [N]);

  return (
    <StageShell
      progress={{ done: count, total: N }}
      orderText={config.orderText}
      fraction={{ num, den }}
      confirmLabel={won ? "Sent ✓" : "Confirm"}
      confirmReady={isCorrect && !won}
      onConfirm={onSolved}
      celebrating={won}
      readout={
        won ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>🎉 That's {fracLabel}, {num}/{den} of the pizza!</div>
        ) : isCorrect ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>That's {fracLabel}! Press Confirm ✅</div>
        ) : count > target ? (
          <div className="text-[15px] font-extrabold" style={{ color: "#c0392b" }}>Too many, take a few off.</div>
        ) : (
          <div className="text-[16px] font-bold" style={{ color: "#7a3b12" }}>Put <b>{fracLabel}</b> of the {topping} on the pizza 🍕</div>
        )
      }
    >
      <div className="w-full h-full flex items-stretch justify-center gap-4 md:gap-7 overflow-hidden">
        {/* SUPPLY crate, the collection of N toppings (crisp Cuemath crate) */}
        <div className="flex-1 min-w-0 h-full flex flex-col items-center justify-center gap-2">
          <div className="flex items-center justify-between w-full max-w-[94%] px-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#ffe0b0" }}>
            <span>Supply</span>
            <span className="px-2 py-0.5 rounded-md" style={{ background: "rgba(0,0,0,0.32)", color: "#ffd9a8" }}>{N - count} left</span>
          </div>
          <div
            className="grid gap-2.5 rounded-2xl p-3.5"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gridAutoRows: "1fr", aspectRatio: `${cols} / ${rows}`, maxHeight: "calc(100% - 28px)", maxWidth: "100%", background: "#1E293B", boxShadow: "inset 0 8px 16px rgba(0,0,0,0.42), 0 8px 0 rgba(0,0,0,0.12)" }}
          >
            {Array.from({ length: N }).map((_, i) => (
              <button key={i} type="button" onClick={() => toggle(i)} disabled={won} className="relative flex items-center justify-center" style={{ cursor: won ? "default" : "pointer" }}>
                <svg viewBox="-18 -18 36 36" className="w-full h-full topping-btn" style={{ opacity: placed[i] ? 0.16 : 1, transition: "opacity 0.15s, transform 0.12s" }}>
                  {placed[i] ? (
                    <circle r="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="3 3" />
                  ) : (
                    <ToppingIcon x={0} y={0} kind={topping} rot={(i * 47 + 13) % 360} r={14} />
                  )}
                </svg>
              </button>
            ))}
          </div>
        </div>

        {/* target PIZZA board (crisp layered board + dashed drop-target) */}
        <div className="flex-1 min-w-0 h-full flex flex-col items-center justify-center gap-2">
          <div className="flex items-center justify-between w-full max-w-[94%] px-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#ffe0b0" }}>
            <span>Order</span>
            <span className="px-2 py-0.5 rounded-md" style={{ background: "rgba(0,0,0,0.32)", color: "#ffd9a8" }}>{count} added</span>
          </div>
          <svg viewBox="0 0 400 400" className="w-auto" style={{ maxHeight: "calc(100% - 28px)", maxWidth: "100%", filter: won ? "drop-shadow(0 0 18px rgba(255,210,120,0.6))" : "drop-shadow(0 10px 18px rgba(0,0,0,0.28))" }}>
            <defs>
              <radialGradient id="base2" cx="42%" cy="36%"><stop offset="0%" stopColor="#ffd98a" /><stop offset="100%" stopColor="#F7C06D" /></radialGradient>
            </defs>
            <CuttingBoard />
            <circle cx={CX} cy={CY} r={R + 16} fill="#C4823B" />
            <circle cx={CX} cy={CY} r={R + 8} fill="#DE9B52" />
            <circle cx={CX} cy={CY} r={R} fill="url(#base2)" />
            {count === 0 && (
              <g opacity="0.32" stroke="#D97706" strokeWidth="2.5" strokeDasharray="6 6" fill="none">
                <circle cx={CX} cy={CY} r={R * 0.78} />
                <line x1={CX} y1={CY - R * 0.78} x2={CX} y2={CY + R * 0.78} opacity="0.6" />
                <line x1={CX - R * 0.78} y1={CY} x2={CX + R * 0.78} y2={CY} opacity="0.6" />
              </g>
            )}
            {ring.slice(0, count).map((p, k) => (
              <g key={k} style={{ transformBox: "fill-box", transformOrigin: "center", animation: "pz-pop 0.3s cubic-bezier(.34,1.56,.64,1)" }}>
                <ToppingIcon x={p.x} y={p.y} kind={topping} rot={(k * 61 + 20) % 360} r={15} />
              </g>
            ))}
          </svg>
        </div>
      </div>
      <style>{`@keyframes pz-pop { 0% { transform: scale(0) rotate(-40deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } } .topping-btn:hover { transform: scale(1.12); } .topping-btn:active { transform: scale(0.94); }`}</style>
    </StageShell>
  );
}

/* ── Capstone: build YOUR signature pizza (several fractions on one pizza) ────
 *  The pizza has N spots. Each order is a fraction of them, e.g. 1/2 pepperoni
 *  + 1/4 mushroom + 1/4 olive, and the fractions add to one whole pizza. Pick a
 *  topping, tap spots to place it; match every fraction to serve. Teaches:
 *  several fractions of the SAME set, and that they combine to a whole. */
function CapstoneScene({ config, won, onSolved }: { config: PizzaConfig; won: boolean; onSolved: () => void }) {
  const N = Math.max(4, config.spots ?? 8);
  const orders = useMemo(
    () =>
      (config.orders ?? [{ topping: "pepperoni", num: 1, den: 2 }]).map((o) => {
        const num = Math.max(1, o.num), den = Math.max(2, o.den);
        return { topping: o.topping, num, den, target: Math.max(0, Math.min(N, Math.round((N * num) / den))), label: num === 1 ? fractionWord(den) : `${num}/${den}` };
      }),
    [config.orders, N],
  );
  const [spots, setSpots] = useState<(string | null)[]>(() => Array(N).fill(null));
  const [active, setActive] = useState(orders[0]?.topping ?? "pepperoni");
  const countOf = (t: string) => spots.filter((s) => s === t).length;
  const allCorrect = orders.length > 0 && orders.every((o) => countOf(o.topping) === o.target);

  const tapSpot = (i: number) => {
    if (won) return;
    setSpots((prev) => {
      const next = [...prev];
      if (next[i] !== active) { pingRail("place"); playPlaceTopping(); } // placing a topping → pop
      next[i] = next[i] === active ? null : active; // tap again with same topping = clear
      return next;
    });
  };

  const ring = useMemo(() => {
    const pts: Pt[] = [];
    if (N <= 8) {
      for (let i = 0; i < N; i++) { const a = START + (i * TAU) / N; pts.push({ x: CX + R * 0.56 * Math.cos(a), y: CY + R * 0.56 * Math.sin(a) }); }
    } else {
      const inner = Math.ceil(N / 3), outer = N - inner;
      for (let i = 0; i < inner; i++) { const a = START + (i * TAU) / inner; pts.push({ x: CX + R * 0.3 * Math.cos(a), y: CY + R * 0.3 * Math.sin(a) }); }
      for (let i = 0; i < outer; i++) { const a = START + (i * TAU) / outer + 0.25; pts.push({ x: CX + R * 0.7 * Math.cos(a), y: CY + R * 0.7 * Math.sin(a) }); }
    }
    return pts;
  }, [N]);

  return (
    <StageShell
      progress={{ done: spots.filter(Boolean).length, total: orders.reduce((a, o) => a + o.target, 0) }}
      orderText={config.orderText}
      confirmLabel={won ? "Served ✓" : "Serve it!"}
      confirmReady={allCorrect && !won}
      onConfirm={onSolved}
      celebrating={won}
      readout={
        won ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#3a2417" }}>
            <span style={{ color: "#16a34a" }}>🎉 Chef's Special!</span> Every topping is the right fraction of the pizza.
          </div>
        ) : (
          <div className="text-[13.5px] font-bold" style={{ color: "#7a3b12" }}>
            Pick a topping below, then tap the {N} spots. Make each fraction:
            <div className="text-[12px] mt-0.5" style={{ color: "#a06a3a" }}>
              {orders.map((o) => `${o.label} ${o.topping} (${countOf(o.topping)} on)`).join(" · ")}
            </div>
          </div>
        )
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-3">
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          <svg viewBox="0 0 400 400" className="w-auto touch-none" style={{ maxHeight: "100%", maxWidth: "100%", filter: won ? "drop-shadow(0 0 18px rgba(255,210,120,0.6))" : "drop-shadow(0 10px 18px rgba(0,0,0,0.28))" }}>
            <defs><radialGradient id="baseCap" cx="42%" cy="36%"><stop offset="0%" stopColor="#ffd98a" /><stop offset="100%" stopColor="#F7C06D" /></radialGradient></defs>
            <CuttingBoard />
            <circle cx={CX} cy={CY} r={R + 16} fill="#C4823B" />
            <circle cx={CX} cy={CY} r={R + 8} fill="#DE9B52" />
            <circle cx={CX} cy={CY} r={R} fill="url(#baseCap)" />
            {ring.map((p, i) => (
              <g key={i} onClick={() => tapSpot(i)} style={{ cursor: won ? "default" : "pointer" }}>
                <circle cx={p.x} cy={p.y} r="26" fill="transparent" />
                {spots[i] ? (
                  <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "pz-pop 0.3s cubic-bezier(.34,1.56,.64,1)" }}>
                    <ToppingIcon x={p.x} y={p.y} kind={spots[i] as string} rot={(i * 61 + 20) % 360} r={16} />
                  </g>
                ) : (
                  <circle cx={p.x} cy={p.y} r="15" fill="none" stroke="#b45309" strokeWidth="2" strokeDasharray="4 4" opacity="0.3" />
                )}
              </g>
            ))}
          </svg>
        </div>
        {/* topping palette, each shows its fraction + placed/target progress */}
        <div className="shrink-0 flex items-center justify-center gap-2 flex-wrap px-2">
          {orders.map((o) => {
            const c = countOf(o.topping);
            const ok = c === o.target;
            const sel = active === o.topping;
            return (
              <button
                key={o.topping}
                type="button"
                onClick={() => setActive(o.topping)}
                disabled={won}
                title={TOPPINGS[o.topping]?.label ?? o.topping}
                className="flex items-center gap-2 rounded-xl px-3 py-1.5 press-bounce transition-all"
                style={{ background: sel ? "rgba(255,217,138,0.2)" : "rgba(0,0,0,0.18)", boxShadow: sel ? "0 0 0 2.5px #ffd98a" : "0 0 0 1.5px rgba(255,255,255,0.16)", cursor: won ? "default" : "pointer" }}
              >
                <svg viewBox="-16 -16 32 32" width="30" height="30"><ToppingIcon x={0} y={0} kind={o.topping} r={14} /></svg>
                <div className="flex flex-col items-start leading-none gap-0.5">
                  <span className="font-extrabold text-[14px]" style={{ color: "#fff3df" }}>{o.label}</span>
                  <span className="font-bold text-[11px]" style={{ color: ok ? "#7CFC98" : "#e6b98a" }}>{c}/{o.target}{ok ? " ✓" : ""}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <style>{`@keyframes pz-pop { 0% { transform: scale(0) rotate(-40deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }`}</style>
    </StageShell>
  );
}

/* ── Compare: "which slice is bigger?", kills the bigger-denominator myth ────
 *  Two fractions shown as a pizza wedge AND a bar; the child taps the bigger and
 *  confirms. Correct → "fewer cuts = bigger pieces". The number-line/area pairing
 *  is exactly what the research (Siegler) says builds fraction magnitude. */
/* ── Slice-topping: assign a topping to each SLICE of one cut pizza ─────────
 *  Replaces the two off-grade "spots" scenes. Those defined the whole as a SET of
 *  8 discrete spots, so "1/2 pepperoni" meant 4 of 8 — fraction-of-a-set, which is
 *  4.NF/5.NF, not Grade 3. Worse, the pizza was drawn UNCUT, so no fraction of a
 *  whole ever appeared and the task could be completed by counting to a target.
 *
 *  Here the whole is ONE pizza cut into equal slices, which is 3.NF.A.1. Each
 *  order is a number of those slices: 1/2 pepperoni on a pizza cut in 4 is two
 *  adjacent slices, so the child SEES that two fourths make a half rather than
 *  being told. Finishing produces a pizza where 1/2, 1/4 and 1/4 are visible as
 *  regions, which is what the order actually said.
 */
function SliceToppingScene({ config, won, onSolved }: { config: PizzaConfig; won: boolean; onSolved: () => void }) {
  const orders = useMemo(() => (config.orders ?? [{ topping: "olive", num: 1, den: 4 }]), [config.orders]);
  // slices = the common denominator the order is written in
  const slices = Math.max(2, config.slices ?? Math.max(...orders.map((o) => o.den ?? 4)));
  const needFor = (o: { num?: number; den?: number }) => Math.round(((o.num ?? 1) / (o.den ?? slices)) * slices);
  const [paint, setPaint] = useState<(string | null)[]>(() => Array(slices).fill(null));
  const [active, setActive] = useState<string>(orders[0]?.topping ?? "olive");
  useEffect(() => { setPaint(Array(slices).fill(null)); }, [slices]);

  const countOf = (t: string) => paint.filter((p) => p === t).length;
  // The order is the win condition — NOT "every slice has something on it".
  // `paint.every(Boolean)` made a partial order (olives on 1/4 of a 4-slice pizza)
  // unsatisfiable: the order wants 1 olive slice, that test wants all 4 topped, and
  // olive is the only topping in the palette. Serve stayed grey forever and the
  // lesson dead-ended at step 6 of 11. The palette only offers order toppings, so
  // matching every order exactly already implies `topped === needTotal`.
  const needTotal = orders.reduce((n, o) => n + needFor(o), 0);
  const wholePizza = needTotal === slices; // the capstone: the orders tile the whole
  const done = orders.every((o) => countOf(o.topping) === needFor(o));
  const topped = paint.filter(Boolean).length;

  const tap = (i: number) => {
    if (won) return;
    setPaint((p) => p.map((v, k) => (k === i ? (v === active ? null : active) : v)));
    playPlaceTopping(); pingRail("place");
  };

  const RIN = R * 0.055;
  const wedge = (i: number) => {
    const step = TAU / slices, g = Math.min(0.05, step * 0.22);
    const a0 = START + i * step + g / 2, a1 = START + (i + 1) * step - g / 2;
    const ox0 = CX + R * Math.cos(a0), oy0 = CY + R * Math.sin(a0);
    const ox1 = CX + R * Math.cos(a1), oy1 = CY + R * Math.sin(a1);
    const ix0 = CX + RIN * Math.cos(a0), iy0 = CY + RIN * Math.sin(a0);
    const ix1 = CX + RIN * Math.cos(a1), iy1 = CY + RIN * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${ix0.toFixed(1)} ${iy0.toFixed(1)} L ${ox0.toFixed(1)} ${oy0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${RIN} ${RIN} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z`;
  };
  const mid = (i: number) => START + (i + 0.5) * (TAU / slices);

  return (
    <StageShell
      // a plain count, not "2/4" — fraction notation on a progress readout was
      // being read as the fraction the task is about
      progress={{ done: topped, total: needTotal, label: "Slices topped" }}
      orderText={config.orderText}
      confirmLabel="Serve it!"
      confirmReady={done && !won}
      onConfirm={onSolved}
      celebrating={won}
      readout={
        won ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>
            🎉 {orders.map((o) => `${o.num}/${o.den} ${o.topping}`).join(" + ")}{wholePizza ? " = one whole pizza!" : ", order served!"}
          </div>
        ) : done ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>{wholePizza ? "Every slice topped!" : "That is the order!"} Tap Serve ✅</div>
        ) : (
          <div className="text-[16px] font-bold" style={{ color: "#7a3b12" }}>
            Slices topped: <b>{topped}</b> of <b>{needTotal}</b>.
          </div>
        )
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-3">
        <svg viewBox="0 0 400 400" className="w-auto" style={{ maxHeight: "62%", maxWidth: "100%" }}>
          <CuttingBoard />
          <circle cx={CX} cy={CY} r={R + 13} fill="#c9772f" />
          <circle cx={CX} cy={CY} r={R + 6} fill="#e6a24b" />
          {Array.from({ length: slices }, (_, i) => {
            const t = paint[i];
            return (
              <g key={i} onClick={() => tap(i)} style={{ cursor: won ? "default" : "pointer" }}>
                <path d={wedge(i)} fill={t ? "#f0b842" : "#F6C445"} stroke="#E0982E" strokeWidth="3" strokeLinejoin="round" />
                {t ? <ToppingIcon x={CX + R * 0.55 * Math.cos(mid(i))} y={CY + R * 0.55 * Math.sin(mid(i))} kind={t} r={15} /> : null}
              </g>
            );
          })}
        </svg>
        <div className="flex items-center justify-center gap-2 flex-wrap px-2">
          {orders.map((o) => {
            const need = needFor(o), have = countOf(o.topping), on = active === o.topping;
            return (
              <button key={o.topping} type="button" onClick={() => setActive(o.topping)} disabled={won}
                className="flex items-center gap-2 rounded-2xl px-3 py-2 press-bounce transition-all"
                style={{ background: on ? "rgba(255,217,138,0.22)" : "rgba(0,0,0,0.14)", boxShadow: on ? "0 0 0 3px #ffd98a" : "0 0 0 2px rgba(255,255,255,0.14)", cursor: won ? "default" : "pointer" }}>
                <svg viewBox="0 0 34 34" width="26" height="26"><ToppingIcon x={17} y={17} kind={o.topping} r={13} /></svg>
                <span style={{ color: "#ffe9c9", fontWeight: 800, fontSize: 14 }}>
                  {o.num}/{o.den} {TOPPINGS[o.topping]?.label ?? o.topping}
                  {/* the target is withheld until the child has placed something, so the task
                      cannot be finished by matching numbers instead of reading the order.
                      After the first placement it becomes ordinary progress feedback. */}
                  {topped > 0 ? <span style={{ opacity: 0.75, fontWeight: 700 }}>{"  "}{have} of {need} slices</span> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </StageShell>
  );
}

function CompareScene({ config, won, onSolved }: { config: PizzaConfig; won: boolean; onSolved: () => void }) {
  const A = config.compareA ?? { n: 4, m: 1 };
  const B = config.compareB ?? { n: 8, m: 1 };
  const mA = A.m ?? 1;
  const mB = B.m ?? 1;
  const equal = mA / A.n === mB / B.n;
  const bothUnit = mA === 1 && mB === 1; // "more cuts = smaller" only holds for unit fractions
  const bigger: "A" | "B" = mA / A.n >= mB / B.n ? "A" : "B";
  const [picked, setPicked] = useState<"A" | "B" | null>(null);
  const [tries, setTries] = useState(0);
  const wrong = tries > 0 && !equal && picked !== bigger;
  const label = (n: number, m: number) => (m === 1 ? `1/${n}` : `${m}/${n}`);

  const confirm = () => {
    if (equal || picked === bigger) onSolved();
    // Clear the wrong choice on a miss. It used to stay ringed while the confirm
    // button sat lit beside it, which reads as the wrong answer being approved —
    // the reviewer saw exactly that and read it as feedback firing before submit.
    else { setTries((t) => t + 1); setPicked(null); pingRail("mistake"); }
  };

  const Option = ({ k, n, m }: { k: "A" | "B"; n: number; m: number }) => {
    const sel = picked === k;
    return (
      <button
        type="button"
        onClick={() => !won && setPicked(k)}
        disabled={won}
        className="flex flex-col items-center gap-2 rounded-2xl p-3 press-bounce transition-all"
        style={{ background: sel ? "rgba(255,217,138,0.16)" : "rgba(0,0,0,0.14)", boxShadow: sel ? "0 0 0 3px #ffd98a" : "0 0 0 2px rgba(255,255,255,0.12)", cursor: won ? "default" : "pointer" }}
      >
        <EqualPartsPizza n={n} shaded={m} size={104} />
        <div style={{ fontSize: 24, fontWeight: 900, color: "#ffd98a" }}>{label(n, m)}</div>
        <FractionBar n={n} m={m} width={130} showLabel={false} />
      </button>
    );
  };

  return (
    <StageShell
      // one question, not a quantity: "0/1" printed fraction notation as a score
      progress={{ done: won ? 1 : 0, total: 1, text: "Question 1" }}
      orderText={config.orderText}
      confirmLabel={won ? "Correct ✓" : "That\u2019s my answer"}
      confirmReady={picked !== null && !won}
      onConfirm={confirm}
      celebrating={won}
      readout={
        won ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#3a2417" }}>
            <span style={{ color: "#16a34a" }}>🎉 Right!</span>{" "}
            <span style={{ color: "#c2681a" }}>{label(bigger === "A" ? A.n : B.n, bigger === "A" ? mA : mB)}</span> is bigger, <b>{bothUnit ? "fewer cuts = bigger pieces." : "look at the shaded lengths."}</b>
          </div>
        ) : wrong ? (
          <div className="text-[15px] font-extrabold" style={{ color: "#c0392b" }}>{bothUnit ? "More cuts make smaller pieces, look at the bars again!" : "Look at the shaded lengths, pick the longer one!"}</div>
        ) : (
          <div className="text-[14px] font-bold" style={{ color: "#7a3b12" }}>Both pizzas are the <b>same size</b>. Tap the <b>bigger</b> slice, then confirm.</div>
        )
      }
    >
      <div className="w-full h-full flex flex-wrap items-center justify-center gap-4">
        <Option k="A" n={A.n} m={mA} />
        <div style={{ fontSize: 26, fontWeight: 900, color: "#ffe0b0" }}>or</div>
        <Option k="B" n={B.n} m={mB} />
      </div>
    </StageShell>
  );
}

/* ── Serve: give each guest a FAIR (equal) share, distribution ──────────────
 *  A pizza cut into `guests` equal slices; tap each guest to hand them their
 *  slice. When everyone has one, each guest has exactly 1/guests. Teaches fair
 *  distribution + "each share is 1/N". */
function ServeScene({ config, won, onSolved }: { config: PizzaConfig; won: boolean; onSolved: () => void }) {
  const guests = Math.max(2, config.serveGuests ?? 3);
  const [served, setServed] = useState<boolean[]>(() => Array(guests).fill(false));
  const count = served.filter(Boolean).length;
  const isCorrect = count === guests;
  const faces = ["🧑", "👦", "👧", "🧒", "👩", "👨", "🧓", "👵"];

  const give = (i: number) => {
    if (won || served[i]) return;
    pingRail("place"); playDing(); // a guest served → a bright ding
    setServed((s) => s.map((v, k) => (k === i ? true : v)));
  };

  return (
    <StageShell
      progress={{ done: count, total: guests }}
      orderText={config.orderText}
      confirmLabel="All served!"
      confirmReady={isCorrect && !won}
      onConfirm={onSolved}
      celebrating={won}
      readout={
        won ? (
          <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>🎉 Fair share! Each friend gets 1/{guests}</div>
        ) : (
          <div className="text-[16px] font-bold" style={{ color: "#7a3b12" }}>Give each friend a fair slice 🍕</div>
        )
      }
    >
      <div className="w-full h-full flex flex-col items-center justify-center gap-4">
        <svg viewBox="0 0 400 400" className="w-auto" style={{ maxHeight: "58%", maxWidth: "100%" }}>
          <CuttingBoard />
          <circle cx={CX} cy={CY} r={R + 13} fill="#c9772f" />
          <circle cx={CX} cy={CY} r={R + 6} fill="#e6a24b" />
          {Array.from({ length: guests }).map((_, i) => {
            const step = (Math.PI * 2) / guests;
            const a0 = -Math.PI / 2 + i * step + 0.03;
            const a1 = -Math.PI / 2 + (i + 1) * step - 0.03;
            const x0 = CX + R * Math.cos(a0), y0 = CY + R * Math.sin(a0);
            const x1 = CX + R * Math.cos(a1), y1 = CY + R * Math.sin(a1);
            const large = step > Math.PI ? 1 : 0;
            return <path key={i} d={`M ${CX} ${CY} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`} fill={served[i] ? "rgba(120,80,40,0.25)" : "#eab54a"} stroke="#c9772f" strokeWidth="3" strokeLinejoin="round" />;
          })}
        </svg>
        <div className="flex items-end justify-center gap-3 flex-wrap px-2">
          {Array.from({ length: guests }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => give(i)}
              disabled={won || served[i]}
              className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 press-bounce transition-all"
              style={{
                cursor: won || served[i] ? "default" : "pointer",
                background: served[i] ? "rgba(124,252,152,0.16)" : "rgba(255,255,255,0.1)",
                boxShadow: served[i] ? "0 0 0 2px #7CFC98" : "0 0 0 2px rgba(255,255,255,0.18)",
                minWidth: 60,
              }}
            >
              <span style={{ fontSize: 36, lineHeight: 1 }}>{faces[i % faces.length]}</span>
              <span style={{ fontSize: 18 }}>{served[i] ? "🍕" : "👋"}</span>
            </button>
          ))}
        </div>
      </div>
    </StageShell>
  );
}

/* ── Array (multiplication as rows × cols) ────────────────────────────────────
 *  A rectangular tray of rows×cols pizza slots. Placement is ROW-ATOMIC, a tap
 *  fills the NEXT empty row (a whole row of `cols`), so unequal rows and one-by-
 *  one counting are impossible (the forcing lives in `pizzaSim.createTraySim`,
 *  which exposes no per-cell op). The readout builds the fact 4 · 8 · 12 as the
 *  rows land, so the child SEES rows × per-row = total. */
function ArrayScene({ config, won, onSolved }: { config: PizzaConfig; won: boolean; onSolved: () => void }) {
  const rows = Math.max(1, config.rows ?? 3);
  const cols = Math.max(1, config.cols ?? 4);
  // Authoritative game state lives in a ref (created once per mount), NOT a
  // useMemo, which React is free to discard + recompute, wiping progress. The
  // scene remounts per task (PizzaStage key) + per reset (resetKey), so a fresh
  // sim per mount is correct.
  const simRef = useRef<ReturnType<typeof createTraySim> | null>(null);
  if (!simRef.current) simRef.current = createTraySim({ rows, cols });
  const sim = simRef.current;
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);

  const filled = sim.filledRows;
  const total = sim.total;
  const done = sim.orderSatisfied();

  const addRow = () => {
    if (won || sim.filledRows >= rows) return;
    sim.placeRow();
    pingRail("place");
    playPlaceTopping();
    bump();
  };
  const undo = () => {
    if (won || sim.filledRows === 0) return;
    sim.removeRow();
    bump();
  };

  const cell = cols >= 6 ? 40 : cols >= 5 ? 46 : 52;

  const readout = won ? (
    <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>🎉 {rows} rows of {cols} = {rows * cols}!</div>
  ) : done ? (
    <div className="text-[16px] font-extrabold" style={{ color: "#16a34a" }}>{rows} rows of {cols} = {rows * cols}. Press Confirm ✅</div>
  ) : filled === 0 ? (
    <div className="text-[15px] font-bold" style={{ color: "#7a3b12" }}>Tap the tray to add a row of <b>{cols}</b> 🍕</div>
  ) : (
    <div className="text-[15px] font-bold" style={{ color: "#7a3b12" }}>{filled} {filled === 1 ? "row" : "rows"} of {cols} = <b>{total}</b> so far…</div>
  );

  return (
    <StageShell
      progress={{ done: filled, total: rows }}
      orderText={config.orderText}
      confirmLabel={won ? "Sent ✓" : "Confirm"}
      confirmReady={done && !won}
      onConfirm={onSolved}
      celebrating={won}
      readout={readout}
    >
      <div className="flex flex-col items-center gap-3 max-w-full">
        <div className="rounded-2xl p-3" style={{ background: "#a5723f", boxShadow: "inset 0 0 0 4px #8a5a30, 0 8px 0 rgba(0,0,0,0.18)", maxWidth: "100%", overflowX: "auto" }}>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, ${cell}px)` }}>
            {Array.from({ length: rows * cols }).map((_, idx) => {
              const r = Math.floor(idx / cols);
              const isFilled = r < filled;
              const isNextRow = r === filled && !won;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={addRow}
                  disabled={won || filled >= rows}
                  className="relative flex items-center justify-center rounded-full"
                  style={{
                    width: cell,
                    height: cell,
                    background: isFilled ? "radial-gradient(circle at 40% 35%, #ffd98a, #F7C06D)" : "rgba(0,0,0,0.16)",
                    border: isFilled ? "2px solid #d98a3a" : isNextRow ? "2.5px dashed #ffd36b" : "2px dashed rgba(255,255,255,0.28)",
                    cursor: won || filled >= rows ? "default" : "pointer",
                    animation: isFilled ? "pz-pop 0.3s cubic-bezier(.34,1.56,.64,1)" : undefined,
                  }}
                >
                  {isFilled ? <span style={{ fontSize: cell * 0.5 }}>🍕</span> : isNextRow ? <span className="font-black" style={{ color: "#ffd36b", fontSize: 20 }}>＋</span> : null}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[13px] font-bold" style={{ color: "#ffe0b0" }}>
          <span>{cols} per row</span>
          {filled > 0 && <span style={{ color: "#7CFC98" }}>· {Array.from({ length: filled }, (_, i) => (i + 1) * cols).join(" · ")}</span>}
          {filled > 0 && !won && (
            <button type="button" onClick={undo} className="ml-2 px-2 py-0.5 rounded-md" style={{ background: "rgba(0,0,0,0.3)", color: "#ffd9a8" }}>Undo row</button>
          )}
        </div>
      </div>
      <style>{`@keyframes pz-pop { 0% { transform: scale(0) rotate(-30deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }`}</style>
    </StageShell>
  );
}

/** A single plate/box: shows `count` pizzas, greens when it reaches `target`. */
function GroupsPlate({ count, target, selected, disabled, onClick }: { count: number; target: number; selected?: boolean; disabled?: boolean; onClick?: () => void }) {
  const full = count === target;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      className="flex flex-col items-center justify-center rounded-2xl p-2 press-bounce transition-all"
      style={{
        minWidth: 66,
        minHeight: 66,
        cursor: disabled || !onClick ? "default" : "pointer",
        background: full ? "rgba(124,252,152,0.16)" : "rgba(255,255,255,0.1)",
        boxShadow: selected ? "0 0 0 3px #ffd36b" : full ? "0 0 0 2px #7CFC98" : "0 0 0 2px rgba(255,255,255,0.18)",
      }}
    >
      <div className="flex flex-wrap items-center justify-center gap-0.5" style={{ maxWidth: 84 }}>
        {count === 0 ? (
          <span style={{ fontSize: 22, opacity: 0.5 }}>🍽️</span>
        ) : (
          Array.from({ length: count }).map((_, i) => (
            <span key={i} style={{ fontSize: 18, lineHeight: 1 }}>🍕</span>
          ))
        )}
      </div>
      <span className="text-[12px] font-extrabold mt-0.5" style={{ color: full ? "#16a34a" : "#ffe0b0" }}>{count}</span>
    </button>
  );
}

/* ── Groups (equal groups × / partition ÷ / measurement ÷) ────────────────────
 *  `mode` picks the model, all placement is GROUP-ATOMIC (see pizzaSim):
 *    build : tap an empty plate → it fills with `perGroup` (G groups of K = total).
 *    fix   : SliceBot's plates start ragged; tap a full plate then a short one to
 *            move ONE slice; win when every plate holds `perGroup`.
 *    share : deal a fair round (+1 to EVERY plate) until the pile empties
 *            (partition ÷, the quotient total/groups is DISCOVERED).
 *    group : pack a box of `perGroup` from the pile until empty
 *            (measurement ÷, the number of boxes total/perGroup is DISCOVERED). */
function GroupsScene({ config, won, onSolved }: { config: PizzaConfig; won: boolean; onSolved: () => void }) {
  const mode = config.mode ?? "build";
  const groups = Math.max(1, config.groups ?? 3);
  const perGroup = Math.max(1, config.perGroup ?? 3);
  const total = Math.max(1, config.total ?? groups * perGroup);
  // Authoritative state in a ref (created once per mount), not a droppable useMemo.
  const simRef = useRef<ReturnType<typeof createGroupsSim> | null>(null);
  if (!simRef.current) simRef.current = createGroupsSim({ mode, groups, perGroup, total });
  const sim = simRef.current;
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);
  const [pick, setPick] = useState<number | null>(null);

  const boxes = sim.boxes;
  const pile = sim.pile;
  const done = sim.orderSatisfied();

  const tapBuild = (i: number) => {
    if (won) return;
    if (boxes[i] === 0) {
      sim.fillBox(i);
      pingRail("place");
      playPlaceTopping();
    } else {
      sim.emptyBox(i);
    }
    bump();
  };
  const spread = () => sim.boxes.reduce((s, b) => s + Math.abs(b - perGroup), 0);
  const tapFix = (i: number) => {
    if (won) return;
    if (pick === null) {
      // A move only helps FROM a plate that has too many → only let a full plate be
      // the source, so a tap can never make things worse (honest feedback below too).
      if (sim.boxes[i] <= perGroup) {
        pingRail("mistake");
        return;
      }
      setPick(i);
      return;
    }
    if (pick === i) {
      setPick(null);
      return;
    }
    const before = spread();
    sim.move(pick, i);
    // Honest cue: the happy chime ONLY when the move actually got closer to equal;
    // a no-op / regressing move plays the distinct "mistake" cue (never a false reward).
    if (spread() < before) {
      pingRail("place");
      playPlaceTopping();
    } else {
      pingRail("mistake");
    }
    setPick(null);
    bump();
  };
  const deal = () => {
    if (won || pile < groups) return;
    sim.dealRound();
    pingRail("place");
    playDing();
    bump();
  };
  const pack = () => {
    if (won || pile < perGroup) return;
    sim.packBox();
    pingRail("place");
    playPlaceTopping();
    bump();
  };

  const quotient = mode === "share" ? Math.floor(total / groups) : mode === "group" ? Math.floor(total / perGroup) : 0;

  let progressDone = 0;
  let progressTotal = groups;
  let readoutNode: React.ReactNode;
  if (mode === "build") {
    progressDone = boxes.filter((b) => b === perGroup).length;
    progressTotal = groups;
    readoutNode = won ? (
      <b style={{ color: "#16a34a" }}>🎉 {groups} plates of {perGroup} = {groups * perGroup}!</b>
    ) : done ? (
      <b style={{ color: "#16a34a" }}>{groups} × {perGroup} = {groups * perGroup}. Press Confirm ✅</b>
    ) : (
      <span style={{ color: "#7a3b12" }}>Tap each plate to add <b>{perGroup}</b>, make <b>{groups}</b> equal plates 🍕</span>
    );
  } else if (mode === "fix") {
    progressDone = boxes.filter((b) => b === perGroup).length;
    progressTotal = groups;
    readoutNode = won ? (
      <b style={{ color: "#16a34a" }}>🎉 All fair: {groups} plates of {perGroup}!</b>
    ) : done ? (
      <b style={{ color: "#16a34a" }}>Every plate has {perGroup}. Press Confirm ✅</b>
    ) : pick === null ? (
      <span style={{ color: "#7a3b12" }}>Tap a plate with too many, then one with too few, make every plate <b>{perGroup}</b></span>
    ) : (
      <span style={{ color: "#7a3b12" }}>Now tap the plate that needs more 🍕</span>
    );
  } else if (mode === "share") {
    progressDone = total - pile;
    progressTotal = total;
    readoutNode = won ? (
      <b style={{ color: "#16a34a" }}>🎉 {total} ÷ {groups} = {quotient} each!</b>
    ) : done ? (
      <b style={{ color: "#16a34a" }}>{total} ÷ {groups} = {quotient} each. Press Confirm ✅</b>
    ) : (
      <span style={{ color: "#7a3b12" }}>Deal fair rounds, share <b>{total}</b> among <b>{groups}</b>. <b style={{ color: "#b45309" }}>{pile}</b> left</span>
    );
  } else {
    progressDone = total - pile;
    progressTotal = total;
    readoutNode = won ? (
      <b style={{ color: "#16a34a" }}>🎉 {total} ÷ {perGroup} = {boxes.length} boxes!</b>
    ) : done ? (
      <b style={{ color: "#16a34a" }}>{total} ÷ {perGroup} = {boxes.length} boxes. Press Confirm ✅</b>
    ) : (
      <span style={{ color: "#7a3b12" }}>Pack boxes of <b>{perGroup}</b> from the pile. <b style={{ color: "#b45309" }}>{pile}</b> left</span>
    );
  }

  return (
    <StageShell
      progress={{ done: progressDone, total: progressTotal }}
      orderText={config.orderText}
      confirmLabel={won ? "Sent ✓" : "Confirm"}
      confirmReady={done && !won}
      onConfirm={onSolved}
      celebrating={won}
      readout={readoutNode}
    >
      <div className="flex flex-col items-center justify-center gap-4 w-full">
        {(mode === "share" || mode === "group") && (
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#ffe0b0" }}>Pile · {pile} left</span>
            <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl p-2" style={{ maxWidth: 280, background: "rgba(0,0,0,0.22)" }}>
              {pile === 0 ? (
                <span className="text-[13px] font-bold" style={{ color: "#7CFC98" }}>Pile empty ✓</span>
              ) : (
                Array.from({ length: pile }).map((_, i) => <span key={i} style={{ fontSize: 16 }}>🍕</span>)
              )}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {mode === "build" && Array.from({ length: groups }).map((_, i) => (
            <GroupsPlate key={i} count={boxes[i] ?? 0} target={perGroup} disabled={won} onClick={() => tapBuild(i)} />
          ))}
          {mode === "fix" && boxes.map((c, i) => (
            <GroupsPlate key={i} count={c} target={perGroup} selected={pick === i} disabled={won} onClick={() => tapFix(i)} />
          ))}
          {mode === "share" && boxes.map((c, i) => (
            <GroupsPlate key={i} count={c} target={quotient} disabled />
          ))}
          {mode === "group" && (boxes.length === 0
            ? <span className="text-[13px] font-bold" style={{ color: "#ffe0b0" }}>No boxes yet, pack one from the pile!</span>
            : boxes.map((c, i) => <GroupsPlate key={i} count={c} target={perGroup} disabled />))}
        </div>
        {mode === "share" && !won && (
          <button type="button" onClick={deal} disabled={pile < groups}
            className="px-5 py-2 rounded-xl font-extrabold text-[14px] press-bounce transition-all"
            style={pile >= groups ? { background: "#ea7a2a", color: "#fff", boxShadow: "0 4px 0 #b45309" } : { background: "#e2d4b0", color: "#a99a78", cursor: "not-allowed" }}>
            🍽️ Deal a round (one to each)
          </button>
        )}
        {mode === "group" && !won && (
          <button type="button" onClick={pack} disabled={pile < perGroup}
            className="px-5 py-2 rounded-xl font-extrabold text-[14px] press-bounce transition-all"
            style={pile >= perGroup ? { background: "#ea7a2a", color: "#fff", boxShadow: "0 4px 0 #b45309" } : { background: "#e2d4b0", color: "#a99a78", cursor: "not-allowed" }}>
            📦 Pack a box of {perGroup}
          </button>
        )}
      </div>
    </StageShell>
  );
}
