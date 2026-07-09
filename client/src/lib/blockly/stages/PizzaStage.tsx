import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * PizzaStage — the "Fraction Pizzeria" (G4-5). A SCENE ROUTER: the same right-
 * rail stage transforms per activity. Unlike the coding stages, the KID engages
 * IN the stage itself (drag to slice) — the stage IS the game.
 *
 *  • scene "ambient"  — the COMPLETE pizza-shop world (a flat-vector building
 *    with the kitchen, oven, storefront, city) that runs on its own with subtle
 *    life while the child reads the story on the left. Never gates completion.
 *  • scene "slicing"  — the cut-line board: drag across the pizza to cut it into
 *    EQUAL parts. The game keeps every cut fair (unlike SliceBot), so the child
 *    learns "N equal parts → each is 1/N". Solving calls onWin + getResult win.
 *  (topping / serving scenes land next.)
 */
export type PizzaConfig = {
  scene?: "ambient" | "slicing" | "topping" | "serving";
  slices?: number;
  spots?: number;
  topNumerator?: number;
  topDenominator?: number;
  topping?: string;
  serveGuests?: number;
  orderText?: string;
  forcingHint?: string;
};

/** The required StageHandlers, all no-ops — a pizza scene is direct-manipulation,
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
      onWin?.();
    }, [onWin]);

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
        ) : (
          <AmbientScene />
        )}
      </div>
    );
  },
);

/** Measure a container and return a centred rect of the given aspect (contain).
 *  Ported from MazeStage's measure + rAF-retry so it survives first-paint 0-boxes
 *  and any rail resize — JS px, NOT CSS container-query units (those collapse in
 *  Safari/FF under indefinite flex height, per CLAUDE.md). */
function useContainRect<T extends HTMLElement>(ref: React.RefObject<T | null>, aspect: number) {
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
      let w = W;
      let h = W / aspect;
      if (h > H) {
        h = H;
        w = H * aspect;
      }
      setRect({ left: (W - w) / 2, top: (H - h) / 2, w, h });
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

/* ── Ambient: the pizza-shop as a LIVE GAME STAGE ────────────────────────────
 *  The EMPTY building (building.png) is the static backdrop, pinned to a centred
 *  3:4 rect so it maps 1:1 (no object-cover crop that flips on resize) and every
 *  character can be GROUNDED — feet on a floor baseline, never floating. Each
 *  character is a transparent sprite (pizzafolk/*.png) over a landmark, looping
 *  its own motion:
 *    • chef      — tosses dough at the counter
 *    • helper    — carries a pizza across the kitchen to the oven, and back
 *    • diner     — a customer served in the lit storefront window
 *    • strollers — two townsfolk walk the pavement at different speeds
 *    • scooter   — the delivery Vespa drives past on the street
 *  Plus ambient FX: drifting clouds, oven-glow flicker, chimney smoke.
 *  NOTE: this is the interim "grounded" pass — the behaviour engine (walk-to-work
 *  routes + 4-directional sprite sheets) lands next; baselines here are calibrated
 *  from a screenshot. `paused` freezes every animation. */
function AmbientScene({ paused = false }: { paused?: boolean }) {
  const play = paused ? "paused" : "running";
  const wrapRef = useRef<HTMLDivElement>(null);
  const rect = useContainRect(wrapRef, 896 / 1200); // building.png is 3:4

  return (
    <div ref={wrapRef} className="relative w-full h-full overflow-hidden" style={{ background: "#bfe6ff" }} data-pizza-stage>
      {/* the pinned 3:4 STAGE rect — building maps 1:1, sprites ground to floor baselines */}
      <div className="absolute overflow-hidden" style={{ left: rect.left, top: rect.top, width: rect.w, height: rect.h }}>
        {/* the EMPTY building — the stage (rect IS 3:4, so this fills with no crop) */}
        <img src="/tiny/pizzaworld/building.png" alt="" draggable={false} className="absolute inset-0 w-full h-full" />

        {/* "Nonna's Pizza" shop sign — crisp CSS wordmark on the storefront (the
            story shop name; baked AI text garbles, so we overlay it). rect.w drives
            the size so it scales with the stage. Position tuned from a screenshot. */}
        {rect.w > 0 && (
          <div
            className="absolute"
            style={{ left: "50%", top: "56%", transform: "translateX(-50%)", textAlign: "center", pointerEvents: "none", lineHeight: 1 }}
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
            left: "62%",
            top: "50%",
            width: "16%",
            height: "12%",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,140,40,0.6), transparent 70%)",
            filter: "blur(6px)",
            animation: "pz-glow 1.1s ease-in-out infinite",
            animationPlayState: play,
          }}
        />

        {/* ── character sprites — GROUNDED by their bottom edge (feet on a floor) ── */}

        {/* CHEF tossing dough, standing at the counter (kitchen floor) */}
        <img
          src="/tiny/pizzafolk/chef.png"
          alt=""
          draggable={false}
          className="absolute"
          style={{ left: "20%", bottom: "40%", width: "18%", transformOrigin: "bottom center", animation: "pz-toss 2.4s ease-in-out infinite", animationPlayState: play }}
        />

        {/* HELPER carries a pizza across the kitchen floor to the oven, and back */}
        <img
          src="/tiny/pizzafolk/helper.png"
          alt=""
          draggable={false}
          className="absolute"
          style={{ bottom: "38%", width: "14%", transformOrigin: "bottom center", animation: "pz-helper 6s ease-in-out infinite", animationPlayState: play }}
        />

        {/* DINER served in the lit storefront window (dining floor) */}
        <img
          src="/tiny/pizzafolk/diner.png"
          alt=""
          draggable={false}
          className="absolute"
          style={{ left: "44%", bottom: "11%", width: "24%", transformOrigin: "bottom center", animation: "pz-bob 3.6s ease-in-out infinite", animationPlayState: play }}
        />

        {/* TWO STROLLERS walking the pavement (feet on the pavement, different speeds) */}
        <img
          src="/tiny/pizzafolk/stroller.png"
          alt=""
          draggable={false}
          className="absolute"
          style={{ bottom: "5%", width: "12%", transformOrigin: "bottom center", animation: "pz-walk 13s linear infinite", animationPlayState: play }}
        />
        <img
          src="/tiny/pizzafolk/stroller.png"
          alt=""
          draggable={false}
          className="absolute"
          style={{ bottom: "5%", width: "10%", transform: "scaleX(-1)", transformOrigin: "bottom center", animation: "pz-walk-rev 17s linear infinite", animationPlayState: play }}
        />

        {/* delivery SCOOTER drives past on the street (below the pavement) */}
        <img
          src="/tiny/pizzafolk/scooter.png"
          alt=""
          draggable={false}
          className="absolute"
          style={{ bottom: "2%", width: "14%", transformOrigin: "bottom center", animation: "pz-drive 9s linear infinite", animationPlayState: play }}
        />

        {/* smoke puffs rising & fading from the chimney (top, right-of-centre) */}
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

      <style>{`
        @keyframes pz-cloud { 0% { left: -20%; opacity: 0; } 12% { opacity: 0.9; } 88% { opacity: 0.9; } 100% { left: 118%; opacity: 0; } }
        @keyframes pz-glow { 0%,100% { opacity: 0.45; } 50% { opacity: 1; } }
        @keyframes pz-smoke { 0% { transform: translateY(0) scale(0.6); opacity: 0; } 20% { opacity: 0.7; } 100% { transform: translateY(-46px) scale(1.6); opacity: 0; } }
        @keyframes pz-toss { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-4px) rotate(-3deg); } }
        @keyframes pz-bob  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        /* helper shuttles from the counter (left:34%) to the oven (left:56%) and back, with a walk-bob */
        @keyframes pz-helper {
          0%   { left: 34%; transform: translateY(0) scaleX(1); }
          8%   { transform: translateY(-2px) scaleX(1); }
          42%  { left: 56%; transform: translateY(0) scaleX(1); }
          50%  { left: 56%; transform: translateY(0) scaleX(-1); }
          92%  { left: 34%; transform: translateY(-2px) scaleX(-1); }
          100% { left: 34%; transform: translateY(0) scaleX(1); }
        }
        @keyframes pz-walk     { 0% { left: -14%; } 100% { left: 108%; } }
        @keyframes pz-walk-rev { 0% { left: 108%; } 100% { left: -12%; } }
        @keyframes pz-drive    { 0% { left: -16%; } 55%,100% { left: 112%; } }
      `}</style>
    </div>
  );
}

/* ── Slicing: the cut-line board ────────────────────────────────────────────
 *  Drag across the pizza to add a fair cut. The game keeps every cut EQUAL
 *  (evenly-spaced diameters), so N cuts → 2N equal slices, each 1/(2N). Reach
 *  the order's target slice count to serve. Fair-by-design = the anti-SliceBot. */
function SlicingScene({
  config,
  won,
  onSolved,
}: {
  config: PizzaConfig;
  won: boolean;
  onSolved: () => void;
}) {
  const target = Math.max(2, config.slices ?? 2);
  const [cuts, setCuts] = useState(0); // diameters; slices = cuts * 2
  const slices = cuts * 2;
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const R = 150; // pizza radius in the 400x400 viewBox
  const CX = 200;
  const CY = 200;

  useEffect(() => {
    if (slices === target && !won) onSolved();
  }, [slices, target, won, onSolved]);

  const toLocal = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 400, y: ((e.clientY - r.top) / r.height) * 400 };
  };
  const inPizza = (p: { x: number; y: number }) => Math.hypot(p.x - CX, p.y - CY) <= R + 30;

  const onDown = (e: React.PointerEvent) => {
    if (won || slices >= target) return;
    const p = toLocal(e);
    if (!inPizza(p)) return;
    dragRef.current = p;
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const p = toLocal(e);
    setPreview({ x1: dragRef.current.x, y1: dragRef.current.y, x2: p.x, y2: p.y });
  };
  const onUp = () => {
    if (!dragRef.current) return;
    const startedInside = true;
    dragRef.current = null;
    const p = preview;
    setPreview(null);
    if (!p || !startedInside) return;
    const dist = Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
    if (dist > 40 && slices < target) setCuts((c) => c + 1); // a real cut across → one fair diameter
  };

  // Evenly-spaced diameters → equal wedges. k cuts → angles i*180/k.
  const diameters = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i < cuts; i++) {
      const a = (Math.PI * i) / cuts;
      lines.push({
        x1: CX + Math.cos(a) * R,
        y1: CY + Math.sin(a) * R,
        x2: CX - Math.cos(a) * R,
        y2: CY - Math.sin(a) * R,
      });
    }
    return lines;
  }, [cuts]);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center gap-2 p-3"
      style={{ background: "linear-gradient(160deg,#3a2417,#241009)" }}
    >
      {config.orderText && (
        <div
          className="px-3 py-1.5 rounded-xl text-[13px] font-extrabold text-center"
          style={{ background: "rgba(255,255,255,0.92)", color: "#7a3b12", boxShadow: "0 4px 14px rgba(0,0,0,0.3)" }}
        >
          🧾 {config.orderText}
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        className="max-h-[70%] w-auto touch-none select-none cursor-crosshair"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
      >
        <defs>
          <radialGradient id="cheese"><stop offset="0%" stopColor="#ffe08a" /><stop offset="100%" stopColor="#e8a83c" /></radialGradient>
        </defs>
        <circle cx={CX} cy={CY} r={R + 12} fill="#d98a3d" />
        <circle cx={CX} cy={CY} r={R} fill="#f2c14e" />
        <circle cx={CX} cy={CY} r={R} fill="url(#cheese)" opacity="0.5" />
        {[[150, 150], [250, 150], [180, 250], [255, 240], [130, 210]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="16" fill="#c0392b" stroke="#8e2a20" strokeWidth="2" />
        ))}
        {diameters.map((l, i) => (
          <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#3a1e0e" strokeWidth="4" strokeLinecap="round" />
        ))}
        {preview && (
          <line
            x1={preview.x1}
            y1={preview.y1}
            x2={preview.x2}
            y2={preview.y2}
            stroke="#fff"
            strokeWidth="3"
            strokeDasharray="8 6"
            strokeLinecap="round"
            opacity="0.9"
          />
        )}
      </svg>
      <div className="text-center">
        {slices === 0 ? (
          <div className="text-[13px] font-bold" style={{ color: "#ffd98a" }}>Drag across the pizza to cut a fair slice ✂️</div>
        ) : (
          <div className="text-[15px] font-extrabold" style={{ color: won ? "#7CFC98" : "#ffe9c7" }}>
            {won ? "🎉 Fair slices — perfect!" : `${slices} equal slices · each is 1/${slices}`}
          </div>
        )}
        <div className="text-[12px] mt-0.5" style={{ color: "#c9a888" }}>Order: {target} equal slices</div>
      </div>
    </div>
  );
}
