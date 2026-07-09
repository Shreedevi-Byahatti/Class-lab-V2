import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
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

/* ── Ambient: the COMPLETE pizza-shop world, alive ───────────────────────────
 *  The flat-vector pizza-shop building (generated art) fills the rail on every
 *  non-puzzle step, with subtle idle life layered on top — drifting clouds, the
 *  oven's warm glow flickering, and a delivery scooter zipping along the street.
 *  Not a static photo: it breathes and moves like the idle-game reference. */
function AmbientScene() {
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: "#bfe6ff" }}>
      {/* the complete shop, filling the rail — gently breathing */}
      <img
        src="/tiny/pizzaworld/shop.png"
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ animation: "pz-breathe 10s ease-in-out infinite" }}
      />
      {/* drifting clouds across the top sky */}
      {[{ t: 8, d: 34 }, { t: 17, d: 46 }].map((c, i) => (
        <div
          key={i}
          aria-hidden
          className="absolute rounded-full"
          style={{
            top: `${c.t}%`,
            width: 56,
            height: 20,
            background: "rgba(255,255,255,0.9)",
            filter: "blur(1px)",
            animation: `pz-cloud ${c.d}s linear ${i * 9}s infinite`,
          }}
        />
      ))}
      {/* warm oven-glow flicker (over the brick oven, mid-right) */}
      <div
        aria-hidden
        className="absolute"
        style={{
          left: "56%",
          top: "46%",
          width: "22%",
          height: "16%",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,150,50,0.5), transparent 70%)",
          filter: "blur(6px)",
          animation: "pz-glow 1s ease-in-out infinite",
        }}
      />
      {/* delivery scooter zips along the street */}
      <div aria-hidden className="absolute" style={{ bottom: "3%", animation: "pz-scoot 8s linear infinite" }}>
        <svg width="46" height="26" viewBox="0 0 46 26">
          <rect x="0" y="6" width="11" height="12" rx="2" fill="#c98f4d" stroke="#8a5a2a" strokeWidth="1.5" />
          <rect x="3" y="12" width="30" height="9" rx="4" fill="#e2493a" />
          <rect x="25" y="2" width="9" height="14" rx="3" fill="#8a2f26" />
          <circle cx="11" cy="22" r="4.5" fill="#333" />
          <circle cx="31" cy="22" r="4.5" fill="#333" />
          <circle cx="11" cy="22" r="1.8" fill="#aaa" />
          <circle cx="31" cy="22" r="1.8" fill="#aaa" />
        </svg>
      </div>
      <style>{`
        @keyframes pz-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.02); } }
        @keyframes pz-cloud { 0% { left: -20%; opacity: 0; } 12% { opacity: 0.9; } 88% { opacity: 0.9; } 100% { left: 118%; opacity: 0; } }
        @keyframes pz-glow { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
        @keyframes pz-scoot { 0% { left: -70px; } 60%,100% { left: 112%; } }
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
