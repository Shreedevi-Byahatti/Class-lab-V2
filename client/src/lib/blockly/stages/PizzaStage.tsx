import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * PizzaStage — the "Fraction Pizzeria" (G4-5). A SCENE ROUTER: the same right-
 * rail stage transforms per activity (like the pizzeria's counter / slicing
 * board / topping station). Unlike the coding stages, the KID engages IN the
 * stage itself (drag to slice, drag toppings) — the stage is the game.
 *
 *  • scene "ambient"  — a living pizzeria that just runs while the child reads
 *    the story on the left (no interaction, never gates completion).
 *  • scene "slicing"  — the cut-line board: drag across the pizza to cut it into
 *    EQUAL parts. The game keeps every cut fair (unlike SliceBot), so the child
 *    learns "N equal parts → each is 1/N". Solving calls onWin + getResult win.
 *  (topping / serving scenes land next.)
 *
 * Shares the MazeStageRef contract so the parent wires it like any other stage.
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
        // Ambient scenes never gate (the teach step completes via its beats);
        // interactive scenes report "win" once the child solves the fraction.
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

/* ── Ambient: the pizzeria is ALIVE ─────────────────────────────────────────
 *  A warm pizzeria backdrop with gentle life (rising steam, a glowing oven,
 *  drifting sparkles) so the world feels running even on a story step. */
function AmbientScene() {
  return (
    <div
      className="relative w-full h-full"
      style={{
        backgroundImage: "url(/tiny/pizza/town-saved.png)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* warm vignette so overlaid life reads */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(20,10,6,0.5))" }} />
      {/* rising steam wisps */}
      {[18, 44, 70].map((left, i) => (
        <span
          key={left}
          aria-hidden
          className="absolute rounded-full"
          style={{
            left: `${left}%`,
            bottom: "34%",
            width: 14,
            height: 14,
            background: "rgba(255,255,255,0.45)",
            filter: "blur(6px)",
            animation: `pz-steam 3.4s ease-in ${i * 0.9}s infinite`,
          }}
        />
      ))}
      {/* drifting warm sparkles (string-light twinkle) */}
      {[10, 30, 55, 78, 92].map((left, i) => (
        <span
          key={`s${left}`}
          aria-hidden
          className="absolute rounded-full"
          style={{
            left: `${left}%`,
            top: `${8 + (i % 3) * 6}%`,
            width: 5,
            height: 5,
            background: "#ffd98a",
            boxShadow: "0 0 8px #ffcf6b",
            animation: `pz-twinkle 2.6s ease-in-out ${i * 0.5}s infinite`,
          }}
        />
      ))}
      {/* soft oven glow bottom-left */}
      <div
        aria-hidden
        className="absolute"
        style={{
          left: "6%",
          bottom: "8%",
          width: "26%",
          height: "34%",
          background: "radial-gradient(circle, rgba(255,150,50,0.5), transparent 70%)",
          filter: "blur(10px)",
          animation: "pz-glow 2.8s ease-in-out infinite",
        }}
      />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-3 px-3 py-1 rounded-full text-[12px] font-extrabold"
        style={{ background: "rgba(8,8,18,0.6)", color: "#ffe9c7" }}>
        🍕 Nonna's Pizzeria
      </div>
      <style>{`
        @keyframes pz-steam { 0% { opacity:0; transform: translateY(0) scale(0.8);} 25%{opacity:0.7;} 100% { opacity:0; transform: translateY(-90px) scale(1.6);} }
        @keyframes pz-twinkle { 0%,100% { opacity:0.35; transform: scale(0.8);} 50% { opacity:1; transform: scale(1.3);} }
        @keyframes pz-glow { 0%,100% { opacity:0.7; } 50% { opacity:1; } }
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
  const onUp = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const p = toLocal(e);
    const dist = Math.hypot(p.x - dragRef.current.x, p.y - dragRef.current.y);
    dragRef.current = null;
    setPreview(null);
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
    <div className="relative w-full h-full flex flex-col items-center justify-center gap-2 p-3"
      style={{ background: "linear-gradient(160deg,#3a2417,#241009)" }}>
      {config.orderText && (
        <div className="px-3 py-1.5 rounded-xl text-[13px] font-extrabold text-center"
          style={{ background: "rgba(255,255,255,0.92)", color: "#7a3b12", boxShadow: "0 4px 14px rgba(0,0,0,0.3)" }}>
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
        {/* crust + cheese */}
        <circle cx={CX} cy={CY} r={R + 12} fill="#d98a3d" />
        <circle cx={CX} cy={CY} r={R} fill="#f2c14e" />
        <circle cx={CX} cy={CY} r={R} fill="url(#cheese)" opacity="0.5" />
        <defs>
          <radialGradient id="cheese"><stop offset="0%" stopColor="#ffe08a" /><stop offset="100%" stopColor="#e8a83c" /></radialGradient>
        </defs>
        {/* a few pepperoni for life */}
        {[[150, 150], [250, 150], [180, 250], [255, 240], [130, 210]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="16" fill="#c0392b" stroke="#8e2a20" strokeWidth="2" />
        ))}
        {/* committed fair cuts */}
        {diameters.map((l, i) => (
          <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#3a1e0e" strokeWidth="4" strokeLinecap="round" />
        ))}
        {/* preview cut-line while dragging */}
        {preview && (
          <line x1={preview.x1} y1={preview.y1} x2={preview.x2} y2={preview.y2}
            stroke="#fff" strokeWidth="3" strokeDasharray="8 6" strokeLinecap="round" opacity="0.9" />
        )}
      </svg>
      {/* live fraction readout */}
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
