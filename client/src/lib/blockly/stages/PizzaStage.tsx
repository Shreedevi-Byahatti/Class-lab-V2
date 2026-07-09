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

/* ── Ambient: the pizzeria is ALIVE (hand-built animated SVG game scene) ──────
 *  A flat-cartoon pizzeria that RUNS on its own: Nonna kneads behind the
 *  counter, the brick oven fire flickers, a fresh pizza steams, string lights
 *  twinkle, a delivery scooter zips past, coins pop. Built from shapes (not a
 *  photo) so it reads like the idle-game reference and animates forever. */
function AmbientScene() {
  return (
    <div className="relative w-full h-full">
      <svg viewBox="0 0 300 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a4a2a" /><stop offset="100%" stopColor="#6d381f" />
          </linearGradient>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#12203a" /><stop offset="100%" stopColor="#1f2f52" />
          </linearGradient>
          <radialGradient id="ovenGlow"><stop offset="0%" stopColor="#ffb347" /><stop offset="100%" stopColor="#7a2f10" /></radialGradient>
        </defs>

        {/* walls + wood floor */}
        <rect x="0" y="0" width="300" height="330" fill="url(#wall)" />
        <rect x="0" y="330" width="300" height="110" fill="#5a3a22" />
        <rect x="0" y="330" width="300" height="6" fill="#43291a" />

        {/* window to the street — SliceBot's cold blue glow across the way */}
        <g>
          <rect x="150" y="46" width="120" height="120" rx="6" fill="url(#sky)" stroke="#3a2416" strokeWidth="6" />
          <rect x="182" y="96" width="56" height="34" rx="4" fill="#20406a" />
          <rect x="188" y="100" width="44" height="14" rx="3" fill="#ff5a7a" opacity="0.9">
            <animate attributeName="opacity" values="0.5;1;0.5" dur="1.6s" repeatCount="indefinite" />
          </rect>
          <line x1="210" y1="46" x2="210" y2="166" stroke="#3a2416" strokeWidth="4" />
          <line x1="150" y1="106" x2="270" y2="106" stroke="#3a2416" strokeWidth="4" />
        </g>

        {/* string lights */}
        <path d="M0 26 Q75 60 150 30 T300 34" fill="none" stroke="#2c1a10" strokeWidth="3" />
        {[16, 58, 100, 150, 200, 244, 286].map((x, i) => (
          <circle key={x} cx={x} cy={30 + (i % 2) * 12} r="5" fill="#ffd98a">
            <animate attributeName="opacity" values="0.4;1;0.4" dur={`${2 + (i % 3) * 0.6}s`} begin={`${i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}

        {/* brick oven (left) with flickering fire */}
        <g>
          <rect x="14" y="150" width="120" height="120" rx="10" fill="#9a6b48" stroke="#6d4126" strokeWidth="5" />
          {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
            <rect key={`${r}-${c}`} x={22 + c * 28} y={158 + r * 26} width="24" height="20" rx="3" fill="#a9764f" stroke="#7c4a2a" strokeWidth="2" />
          )))}
          <ellipse cx="74" cy="222" rx="42" ry="34" fill="#2a1206" />
          <ellipse cx="74" cy="230" rx="30" ry="20" fill="url(#ovenGlow)">
            <animate attributeName="rx" values="26;33;28;31;26" dur="0.9s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;1;0.85;1;0.8" dur="0.7s" repeatCount="indefinite" />
          </ellipse>
          <path d="M62 236 Q68 216 74 234 Q80 214 86 236 Z" fill="#ffcf5e">
            <animate attributeName="d" values="M62 236 Q68 216 74 234 Q80 214 86 236 Z;M62 236 Q68 208 74 232 Q80 220 86 236 Z;M62 236 Q68 216 74 234 Q80 214 86 236 Z" dur="0.5s" repeatCount="indefinite" />
          </path>
        </g>

        {/* counter */}
        <rect x="0" y="300" width="300" height="40" fill="#b07a3f" />
        <rect x="0" y="300" width="300" height="8" fill="#c98f4d" />

        {/* Nonna behind the counter — gentle knead/bob */}
        <g style={{ transformOrigin: "205px 300px", animation: "pz-bob 2.4s ease-in-out infinite" }}>
          <ellipse cx="205" cy="300" rx="34" ry="40" fill="#f6efe6" />           {/* apron */}
          <rect x="185" y="270" width="40" height="24" rx="10" fill="#c98a63" />  {/* arms/sleeves */}
          <circle cx="205" cy="250" r="22" fill="#f2c9a6" />                        {/* head */}
          <path d="M185 246 a22 22 0 0 1 40 0 a30 16 0 0 0 -40 0" fill="#d9d3cb" /> {/* silver hair */}
          <circle cx="198" cy="250" r="2.4" fill="#3a2a1a" /><circle cx="212" cy="250" r="2.4" fill="#3a2a1a" />
          <path d="M200 258 q5 4 10 0" stroke="#a05a3a" strokeWidth="2" fill="none" />
          {/* hands kneading dough on the counter */}
          <g style={{ transformOrigin: "205px 296px", animation: "pz-knead 0.8s ease-in-out infinite" }}>
            <circle cx="196" cy="296" r="6" fill="#f2c9a6" /><circle cx="214" cy="296" r="6" fill="#f2c9a6" />
            <ellipse cx="205" cy="300" rx="16" ry="7" fill="#f4e3bf" />
          </g>
        </g>

        {/* fresh pizza on the counter + steam */}
        <g>
          <ellipse cx="95" cy="312" rx="34" ry="12" fill="#000" opacity="0.15" />
          <ellipse cx="95" cy="306" rx="34" ry="13" fill="#e2a84a" />
          <ellipse cx="95" cy="304" rx="28" ry="10" fill="#f2c14e" />
          {[[80, 302], [104, 300], [92, 308], [110, 306]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill="#c0392b" />
          ))}
          {[82, 95, 108].map((x, i) => (
            <path key={x} d={`M${x} 292 q6 -12 0 -22`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6">
              <animate attributeName="opacity" values="0;0.6;0" dur="2.6s" begin={`${i * 0.7}s`} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values="0 0; 0 -14" dur="2.6s" begin={`${i * 0.7}s`} repeatCount="indefinite" />
            </path>
          ))}
        </g>

        {/* floating coins (idle-game juice) */}
        {[120, 175, 235].map((x, i) => (
          <g key={x} style={{ transformOrigin: `${x}px 300px` }}>
            <circle cx={x} cy="300" r="7" fill="#ffcf3a" stroke="#d99b16" strokeWidth="2">
              <animate attributeName="cy" values="300;270;300" dur={`${3 + i}s`} begin={`${i * 1.1}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur={`${3 + i}s`} begin={`${i * 1.1}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}

        {/* delivery scooter zips past along the floor */}
        <g style={{ animation: "pz-scoot 7s linear infinite" }}>
          <rect x="-2" y="404" width="26" height="10" rx="5" fill="#e2493a" />
          <rect x="4" y="392" width="10" height="14" rx="3" fill="#8a2f26" />
          <circle cx="3" cy="416" r="6" fill="#333" /><circle cx="22" cy="416" r="6" fill="#333" />
          <circle cx="3" cy="416" r="2.5" fill="#888" /><circle cx="22" cy="416" r="2.5" fill="#888" />
          <rect x="-8" y="398" width="10" height="12" rx="2" fill="#c98f4d" /> {/* pizza box */}
        </g>
      </svg>

      <div className="absolute left-1/2 -translate-x-1/2 bottom-2 px-3 py-1 rounded-full text-[11px] font-extrabold"
        style={{ background: "rgba(8,8,18,0.6)", color: "#ffe9c7" }}>
        🍕 Nonna's Pizzeria
      </div>
      <style>{`
        @keyframes pz-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes pz-knead { 0%,100% { transform: translateY(0) scaleX(1); } 50% { transform: translateY(2px) scaleX(1.06); } }
        @keyframes pz-scoot { 0% { transform: translateX(-40px); } 55%,100% { transform: translateX(340px); } }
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
