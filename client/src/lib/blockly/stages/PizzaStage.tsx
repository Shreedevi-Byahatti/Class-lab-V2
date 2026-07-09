import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { SceneAgents } from "./pizzaScene";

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
        ) : scene === "topping" ? (
          <AssembleScene key={resetKey} config={config} won={won} onSolved={solve} />
        ) : (
          <AmbientScene />
        )}
      </div>
    );
  },
);

/** Measure a container and return a COVER rect of the given aspect (w/h): the
 *  image fills the box (may exceed it), centred horizontally and BOTTOM-biased
 *  vertically so the ground stays glued to the floor and only the sky/roof clips
 *  at the top. Ported from MazeStage's measure + rAF-retry so it survives
 *  first-paint 0-boxes and any resize — JS px, NOT CSS container-query units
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

/** Calibration flag — draws floor guide lines + feet dots. Off for the clean scene. */
const PIZZA_DEBUG = false;

/* ── Ambient: the pizza-shop as a LIVE GAME STAGE ────────────────────────────
 *  The EMPTY building (building.png) is the static backdrop, pinned to a COVER
 *  rect (fills the rail, bottom-biased so the ground stays glued and only the
 *  sky clips). The living cast is driven by the scene engine (`pizzaScene.tsx`),
 *  each grounded on a painted FLOOR line so nothing floats at any size:
 *    • Nonna     — tosses dough at the counter (kitchen)
 *    • Chef-Kid  — patrols the kitchen floor (4-directional walk)
 *    • townsfolk — two walk the pavement at different speeds
 *    • SliceBot  — the rival robot rolls past on the street
 *  Plus the "Nonna's Pizza" sign and ambient FX (clouds, oven-glow, chimney
 *  smoke). `paused` freezes every animation. */
function AmbientScene({ paused = false }: { paused?: boolean }) {
  const play = paused ? "paused" : "running";
  const wrapRef = useRef<HTMLDivElement>(null);
  const rect = useCoverRect(wrapRef, 896 / 1200); // building.png is 3:4 (w/h)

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

        {/* ── the LIVING cast (scene engine): Nonna tosses at the counter, Chef-Kid
            patrols the kitchen, townsfolk cross the pavement, SliceBot rolls past —
            all grounded on floor baselines + depth-sorted. Frozen when paused. ── */}
        <SceneAgents rectH={rect.h} paused={paused} debug={PIZZA_DEBUG} />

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
        @keyframes pz-bob  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
      `}</style>
    </div>
  );
}

const FRACTION_WORD: Record<number, string> = { 2: "one half", 3: "one third", 4: "one quarter", 6: "one sixth", 8: "one eighth" };
const fractionWord = (n: number) => FRACTION_WORD[n] ?? `one ${n}th`;

const CX = 200;
const CY = 200;
const R = 150; // pizza radius in the 400x400 viewBox
const TAU = Math.PI * 2;
const START = -Math.PI / 2; // wedge 0 starts at the top

/** SVG path for equal wedge i of n, with a small angular gap so the equal
 *  parts read as separate slices. */
function wedgePath(i: number, n: number, gap = 0.045) {
  if (n <= 1) return "";
  const step = TAU / n;
  const a0 = START + i * step + gap / 2;
  const a1 = START + (i + 1) * step - gap / 2;
  const x0 = CX + R * Math.cos(a0);
  const y0 = CY + R * Math.sin(a0);
  const x1 = CX + R * Math.cos(a1);
  const y1 = CY + R * Math.sin(a1);
  const large = step > Math.PI ? 1 : 0;
  return `M ${CX} ${CY} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
}
const midAngle = (i: number, n: number) => START + (i + 0.5) * (TAU / n);

/* ── Slicing: the CUT-LINE board (the big centre activity) ───────────────────
 *  Drag across the pizza to make a fair cut. The game keeps every cut EQUAL
 *  (evenly-spaced), so the child always builds N EQUAL parts — the anti-SliceBot.
 *  Faint guides preview the goal; each drag lights the next cut; on the target
 *  the slices fan apart and each is labelled 1/N. Teaches: N equal parts →
 *  each is 1/N ("one half"), the fraction ↔ word ↔ quantity link. */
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
  const [flash, setFlash] = useState(0); // bump to replay the cut flash
  const svgRef = useRef<SVGSVGElement | null>(null);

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
    dragRef.current = null;
    const p = preview;
    setPreview(null);
    if (!p) return;
    const dist = Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
    if (dist > 40 && slices < target) {
      setCuts((c) => c + 1); // a real cut across → one fair diameter (2 slices)
      setFlash((f) => f + 1);
    }
  };

  // Pepperoni per wedge (deterministic, index-based — no RNG).
  const pep = (i: number, n: number) => {
    const m = midAngle(i, n);
    const rr = n <= 2 ? [0.42, 0.68] : [0.55];
    return rr.map((f, k) => ({
      x: CX + R * f * Math.cos(m + (k === 0 ? -0.18 : 0.2)),
      y: CY + R * f * Math.sin(m + (k === 0 ? -0.18 : 0.2)),
    }));
  };
  const wedgeCount = Math.max(1, slices);
  const fanned = won || slices === target;

  return (
    <div className="relative w-full h-full flex flex-col items-center py-3 px-3 gap-2 overflow-hidden" style={{ background: "radial-gradient(120% 100% at 50% 0%, #3a2417, #1c0d06)" }}>
      {/* order ticket */}
      <div className="flex flex-col items-center gap-1.5 shrink-0">
        {config.orderText && (
          <div className="px-4 py-2 rounded-2xl text-[15px] font-extrabold text-center max-w-md" style={{ background: "#fff7e6", color: "#7a3b12", boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }}>
            🧾 {config.orderText}
          </div>
        )}
        <div className="text-[13px] font-bold" style={{ color: "#ffd98a" }}>
          Cut it into <b style={{ color: "#fff" }}>{target}</b> equal parts
        </div>
      </div>

      {/* the pizza — fills the middle row so the readout below never clips */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        className="w-auto touch-none select-none cursor-crosshair"
        style={{ maxHeight: "100%", maxWidth: "100%", filter: fanned ? "drop-shadow(0 0 16px rgba(255,210,120,0.5))" : "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
      >
        <defs>
          <radialGradient id="cheese" cx="45%" cy="40%"><stop offset="0%" stopColor="#ffe7a0" /><stop offset="100%" stopColor="#eab54a" /></radialGradient>
        </defs>

        {/* faint GUIDE lines previewing the target equal parts */}
        {!fanned && Array.from({ length: target }).map((_, i) => {
          const a = START + i * (TAU / target);
          return <line key={`g${i}`} x1={CX} y1={CY} x2={(CX + (R + 6) * Math.cos(a)).toFixed(1)} y2={(CY + (R + 6) * Math.sin(a)).toFixed(1)} stroke="#ffffff" strokeWidth="2" strokeDasharray="4 7" opacity="0.28" strokeLinecap="round" />;
        })}

        {/* crust ring */}
        <circle cx={CX} cy={CY} r={R + 13} fill="#c9772f" />
        <circle cx={CX} cy={CY} r={R + 6} fill="#e6a24b" />

        {/* cheese: whole when uncut, else equal wedges that fan apart on solve */}
        {slices === 0 ? (
          <g>
            <circle cx={CX} cy={CY} r={R} fill="url(#cheese)" />
            {[[150, 150], [250, 150], [180, 250], [255, 240], [130, 210]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="15" fill="#c0392b" stroke="#8e2a20" strokeWidth="2" />
            ))}
          </g>
        ) : (
          Array.from({ length: wedgeCount }).map((_, i) => {
            const m = midAngle(i, wedgeCount);
            const off = fanned ? 12 : 0;
            const dx = Math.cos(m) * off;
            const dy = Math.sin(m) * off;
            return (
              <g key={`w${i}`} style={{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`, transition: "transform 0.45s cubic-bezier(.34,1.56,.64,1)" }}>
                <path d={wedgePath(i, wedgeCount)} fill="url(#cheese)" stroke="#c9772f" strokeWidth="3" strokeLinejoin="round" />
                {pep(i, wedgeCount).map((c, k) => (
                  <circle key={k} cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r="13" fill="#c0392b" stroke="#8e2a20" strokeWidth="2" />
                ))}
                {fanned && (
                  <text x={(CX + R * 0.62 * Math.cos(m)).toFixed(1)} y={(CY + R * 0.62 * Math.sin(m)).toFixed(1)} textAnchor="middle" dominantBaseline="central" fontWeight="900" fontSize="26" fill="#5a2d0c" style={{ paintOrder: "stroke", stroke: "#fff7e6", strokeWidth: 4 }}>
                    1/{target}
                  </text>
                )}
              </g>
            );
          })
        )}

        {/* live drag preview */}
        {preview && (
          <line x1={preview.x1} y1={preview.y1} x2={preview.x2} y2={preview.y2} stroke="#fff" strokeWidth="4" strokeDasharray="9 7" strokeLinecap="round" opacity="0.95" />
        )}
        {/* cut flash (opacity-only ring — reliable cross-browser) */}
        {flash > 0 && <circle key={flash} cx={CX} cy={CY} r={R + 8} fill="none" stroke="#fff" strokeWidth="6" style={{ animation: "pz-cutflash 0.45s ease-out forwards" }} />}
      </svg>
      </div>

      {/* readout / coach line */}
      <div className="text-center shrink-0 min-h-[52px] flex flex-col justify-center">
        {slices === 0 ? (
          <div className="text-[15px] font-bold" style={{ color: "#ffd98a" }}>Drag across the pizza to cut it fair ✂️</div>
        ) : won ? (
          <div className="text-[19px] font-extrabold leading-snug">
            <span style={{ color: "#7CFC98" }}>🎉 Fair share!</span>{" "}
            <span style={{ color: "#fff" }}>{target} equal parts — each is </span>
            <span style={{ color: "#ffd98a" }}>1/{target} ({fractionWord(target)})</span>
          </div>
        ) : (
          <div className="text-[17px] font-extrabold" style={{ color: "#ffe9c7" }}>
            {slices} equal {slices === 1 ? "part" : "parts"} · each is <span style={{ color: "#ffd98a" }}>1/{slices}</span>
            <div className="text-[12px] font-bold mt-0.5" style={{ color: "#c9a888" }}>{target - slices} more to go</div>
          </div>
        )}
      </div>

      {/* confetti on solve */}
      {won && (
        <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="absolute" style={{ left: `${8 + i * 6.2}%`, top: "38%", width: 9, height: 9, borderRadius: i % 2 ? 999 : 2, background: ["#ff5252", "#ffd54a", "#7CFC98", "#54a0ff", "#ff8c42"][i % 5], animation: `pz-confetti 1.1s ease-out ${(i % 5) * 0.06}s forwards` }} />
          ))}
        </div>
      )}

      <style>{`
        @keyframes pz-cutflash { 0% { opacity: 0.85; } 100% { opacity: 0; } }
        @keyframes pz-confetti { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(240px) rotate(320deg); opacity: 0; } }
      `}</style>
    </div>
  );
}

/** A single topping mark, drawn by kind. */
function ToppingMark({ x, y, kind }: { x: number; y: number; kind: string }) {
  if (kind === "mushroom")
    return (
      <g>
        <circle cx={x} cy={y} r="15" fill="#efe3c8" stroke="#b09a6a" strokeWidth="2.5" />
        <circle cx={x} cy={y} r="6" fill="#cbb488" />
      </g>
    );
  if (kind === "olive")
    return (
      <g>
        <circle cx={x} cy={y} r="14" fill="#4a6a2a" stroke="#33481d" strokeWidth="2.5" />
        <circle cx={x} cy={y} r="5" fill="#2a1a12" />
      </g>
    );
  // pepperoni (default)
  return <circle cx={x} cy={y} r="15" fill="#c0392b" stroke="#8e2a20" strokeWidth="2.5" />;
}

/* ── Assemble: fraction of a COLLECTION (the Cuemath model, story-wrapped) ────
 *  The pizza has N topping SPOTS. The order asks for a fraction (num/den) of
 *  them topped — tap M = num/den × N spots. Teaches: numerator/denominator of a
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

  const [filled, setFilled] = useState<boolean[]>(() => Array(N).fill(false));
  const count = filled.filter(Boolean).length;

  useEffect(() => {
    if (count === target && !won) onSolved();
  }, [count, target, won, onSolved]);

  const toggle = (i: number) => {
    if (won) return;
    setFilled((f) => f.map((v, k) => (k === i ? !v : v)));
  };

  // spot positions: one ring for N<=8, two rings otherwise
  const spots = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    if (N <= 8) {
      for (let i = 0; i < N; i++) {
        const a = START + (i * TAU) / N;
        pts.push({ x: CX + R * 0.6 * Math.cos(a), y: CY + R * 0.6 * Math.sin(a) });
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
    <div className="relative w-full h-full flex flex-col items-center py-3 px-3 gap-2 overflow-hidden" style={{ background: "radial-gradient(120% 100% at 50% 0%, #3a2417, #1c0d06)" }}>
      <div className="flex flex-col items-center gap-1.5 shrink-0">
        {config.orderText && (
          <div className="px-4 py-2 rounded-2xl text-[15px] font-extrabold text-center max-w-md" style={{ background: "#fff7e6", color: "#7a3b12", boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }}>
            🧾 {config.orderText}
          </div>
        )}
        <div className="text-[13px] font-bold" style={{ color: "#ffd98a" }}>
          Put <b style={{ color: "#fff" }}>{fracLabel}</b> {topping} on the pizza
        </div>
      </div>

      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
        <svg viewBox="0 0 400 400" className="w-auto touch-none select-none" style={{ maxHeight: "100%", maxWidth: "100%", filter: won ? "drop-shadow(0 0 16px rgba(255,210,120,0.5))" : "none" }}>
          <defs>
            <radialGradient id="cheese2" cx="45%" cy="40%"><stop offset="0%" stopColor="#ffe7a0" /><stop offset="100%" stopColor="#eab54a" /></radialGradient>
          </defs>
          <circle cx={CX} cy={CY} r={R + 13} fill="#c9772f" />
          <circle cx={CX} cy={CY} r={R + 6} fill="#e6a24b" />
          <circle cx={CX} cy={CY} r={R} fill="url(#cheese2)" />
          {spots.map((s, i) =>
            filled[i] ? (
              <g key={i} onPointerDown={() => toggle(i)} style={{ cursor: "pointer" }}>
                <ToppingMark x={s.x} y={s.y} kind={topping} />
              </g>
            ) : (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r="16"
                fill="rgba(0,0,0,0.06)"
                stroke="#b98a3c"
                strokeWidth="2.5"
                strokeDasharray="5 5"
                onPointerDown={() => toggle(i)}
                style={{ cursor: "pointer" }}
              />
            ),
          )}
        </svg>
      </div>

      <div className="text-center shrink-0 min-h-[52px] flex flex-col justify-center">
        {won ? (
          <div className="text-[19px] font-extrabold leading-snug">
            <span style={{ color: "#7CFC98" }}>🎉 Perfect!</span>{" "}
            <span style={{ color: "#fff" }}>{target} of {N} spots — that's </span>
            <span style={{ color: "#ffd98a" }}>{num}/{den} ({fracLabel})</span>
          </div>
        ) : count === 0 ? (
          <div className="text-[15px] font-bold" style={{ color: "#ffd98a" }}>Tap the spots to add {topping} 🍕</div>
        ) : (
          <div className="text-[17px] font-extrabold" style={{ color: "#ffe9c7" }}>
            {count} of {N} · that's <span style={{ color: "#ffd98a" }}>{count}/{N}</span>
            <div className="text-[12px] font-bold mt-0.5" style={{ color: count > target ? "#ff9b7a" : "#c9a888" }}>
              {count > target
                ? `Too many — ${num}/${den} of ${N} is ${target}`
                : `${num}/${den} of ${N} = ${target} (split ${N} into ${den}, take ${num})`}
            </div>
          </div>
        )}
      </div>

      {won && (
        <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="absolute" style={{ left: `${8 + i * 6.2}%`, top: "38%", width: 9, height: 9, borderRadius: i % 2 ? 999 : 2, background: ["#ff5252", "#ffd54a", "#7CFC98", "#54a0ff", "#ff8c42"][i % 5], animation: `pz-confetti 1.1s ease-out ${(i % 5) * 0.06}s forwards` }} />
          ))}
        </div>
      )}
      <style>{`@keyframes pz-confetti { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(240px) rotate(320deg); opacity: 0; } }`}</style>
    </div>
  );
}
