import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * Turtle / Artist stage — the L3 "draw with a loop" lesson. Tiny holds a
 * glowing brush (the L1 signal brush, returning). `draw forward` extends a
 * line in the brush's heading; `turn` rotates it. A loop turns a few blocks
 * into a whole SHAPE: `repeat 4 [draw forward, turn a corner]` → a square;
 * `repeat 8 [draw forward, turn a little]` → a sun. The kid keeps the picture.
 *
 * Story: upstairs is dark and Pib is scared. Tiny draws LIGHT — a trail, a
 * lantern, a star, a sun — to find the way and comfort Pib (Act-I reunion).
 *
 * Win model: a level declares the intended shape as `{ sides, turn }`; the
 * stage computes the exact outline `repeat sides [forward, turn]` would trace
 * and shows it faint. Win = the kid's drawn path COVERS that outline (a
 * forgiving fraction), so small wobble still counts. Free-draw levels
 * (`free: true`) win once enough line has been drawn.
 */
export type TurtleConfig = {
  /** Brush start point in a 0–100 canvas. Default bottom-centre. */
  start?: { x: number; y: number };
  /** Start heading in degrees (0 = up, clockwise). Default 0. */
  startHeading?: number;
  /** Forward step length in canvas units. Default 16. */
  step?: number;
  /** The shape to trace: `repeat sides [forward, turn]`. Omit for free-draw. */
  targetShape?: { sides: number; turn: number; step?: number };
  /** Free-draw canvas — no target; win once `minSegments` lines are drawn. */
  free?: boolean;
  minSegments?: number;
  /** Pen colour. Default warm gold (drawing light in the dark). */
  brushColor?: string;
  /** Canvas background. Default dark (the unlit upstairs). */
  bg?: string;
  robotEmoji?: string;
};

type Pt = { x: number; y: number };
const STEP_MS = 480;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Points a `repeat sides [forward, turn]` program traces from start/heading. */
function shapeOutline(start: Pt, heading: number, step: number, sides: number, turn: number): Pt[] {
  const pts: Pt[] = [{ ...start }];
  let { x, y } = start;
  let h = heading;
  for (let i = 0; i < sides; i++) {
    x += step * Math.sin(rad(h));
    y -= step * Math.cos(rad(h));
    pts.push({ x, y });
    h += turn;
  }
  return pts;
}

/** Distance from point p to segment ab. */
function distToSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + t * dx, cy = a.y + t * dy;
  return Math.hypot(p.x - cx, p.y - cy);
}

/** Fraction of the target outline covered by the drawn polyline (within tol). */
function coverage(target: Pt[], drawn: Pt[], tol: number): number {
  if (target.length < 2 || drawn.length < 2) return 0;
  let samples = 0, hit = 0;
  for (let i = 0; i < target.length - 1; i++) {
    const a = target[i], b = target[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(2, Math.round(segLen / 2)); // ~every 2 units
    for (let s = 0; s <= n; s++) {
      const p = { x: a.x + ((b.x - a.x) * s) / n, y: a.y + ((b.y - a.y) * s) / n };
      samples++;
      let best = Infinity;
      for (let j = 0; j < drawn.length - 1; j++) {
        best = Math.min(best, distToSeg(p, drawn[j], drawn[j + 1]));
        if (best <= tol) break;
      }
      if (best <= tol) hit++;
    }
  }
  return samples ? hit / samples : 0;
}

type Props = { config: TurtleConfig };

export const TurtleStage = forwardRef<MazeStageRef, Props>(function TurtleStage({ config }, ref) {
  const start = config.start ?? { x: 50, y: 74 };
  const startHeading = config.startHeading ?? 0;
  const step = config.targetShape?.step ?? config.step ?? 16;
  const brushColor = config.brushColor ?? "#ffd77a";
  const bg = config.bg ?? "radial-gradient(120% 100% at 50% 0%, #2c2448 0%, #201a38 60%, #17122b 100%)";
  const robotEmoji = config.robotEmoji ?? "🐭";
  const minSegments = config.minSegments ?? 6;

  const target = useMemo(
    () => (config.targetShape ? shapeOutline(start, startHeading, step, config.targetShape.sides, config.targetShape.turn) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.targetShape?.sides, config.targetShape?.turn, step],
  );

  const posRef = useRef<Pt>({ ...start });
  const headRef = useRef(startHeading);
  const pathRef = useRef<Pt[]>([{ ...start }]);
  const wonRef = useRef(false);

  const [path, setPath] = useState<Pt[]>([{ ...start }]);
  const [pos, setPos] = useState<Pt>({ ...start });
  const [head, setHead] = useState(startHeading);
  const [won, setWon] = useState(false);

  const checkWin = () => {
    if (config.free) {
      if (pathRef.current.length - 1 >= minSegments) wonRef.current = true;
    } else if (target) {
      // BIDIRECTIONAL coverage @ a tight tol: the drawing must cover the
      // target AND stay on it. A tight tol is fine because the pen is
      // deterministic — a correct `repeat sides [forward, turn]` traces the
      // outline exactly (distance 0). This rejects a single line OR a wrong
      // shape (e.g. a square where a triangle was asked) while a correct
      // drawing scores ~1.0. (Verified by simulation.)
      const TOL = 5;
      const fwd = coverage(target, pathRef.current, TOL);
      const rev = coverage(pathRef.current, target, TOL);
      if (Math.min(fwd, rev) >= 0.78) wonRef.current = true;
    }
    if (wonRef.current) setWon(true);
  };

  const handlers: StageHandlers = useMemo(() => ({
    forward: async () => {
      const h = headRef.current;
      const nx = posRef.current.x + step * Math.sin(rad(h));
      const ny = posRef.current.y - step * Math.cos(rad(h));
      const np = { x: nx, y: ny };
      posRef.current = np;
      pathRef.current = [...pathRef.current, np];
      setPos(np);
      setPath(pathRef.current);
      checkWin();
      await sleep(STEP_MS);
    },
    turn: async (deg: number) => {
      headRef.current = (headRef.current + deg) % 360;
      setHead(headRef.current);
      await sleep(STEP_MS * 0.5);
    },
    isSolved: () => wonRef.current,
    // No-op sprite handlers so stray blocks never crash the worker.
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [step, config.free, minSegments, target]);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      posRef.current = { ...start };
      headRef.current = startHeading;
      pathRef.current = [{ ...start }];
      wonRef.current = false;
      setPos({ ...start });
      setHead(startHeading);
      setPath([{ ...start }]);
      setWon(false);
    },
    getResult() {
      return wonRef.current ? "win" : "running";
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  const drawnPoints = path.map((p) => `${p.x},${p.y}`).join(" ");
  const targetPoints = target ? target.map((p) => `${p.x},${p.y}`).join(" ") : "";

  return (
    <div className="relative w-full h-full overflow-hidden rounded-[18px]" style={{ background: bg, containerType: "size" }}>
      {/* faint sparkles for the dark room */}
      <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(1.5px 1.5px at 20% 30%, rgba(255,255,255,0.25), transparent), radial-gradient(1.5px 1.5px at 70% 20%, rgba(255,255,255,0.18), transparent), radial-gradient(1.5px 1.5px at 85% 60%, rgba(255,255,255,0.2), transparent)" }} />

      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid meet">
        {/* target outline to trace (guided levels) */}
        {target && !won && (
          <polyline points={targetPoints} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1.4} strokeDasharray="2 2.4" strokeLinejoin="round" strokeLinecap="round" />
        )}
        {/* the kid's drawn light */}
        <polyline
          points={drawnPoints}
          fill="none"
          stroke={brushColor}
          strokeWidth={2.6}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 3px ${brushColor})` }}
        />
      </svg>

      {/* Pib waiting up top — the reason for the light */}
      <div className="absolute" style={{ left: "50%", top: "6%", transform: "translateX(-50%)", fontSize: "clamp(16px,5cqh,26px)", filter: won ? "drop-shadow(0 0 8px rgba(255,215,120,0.9))" : "none" }}>
        🐦
      </div>

      {/* the brush / Tiny at the pen tip */}
      <div
        className="absolute"
        style={{
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          transform: `translate(-50%,-50%) rotate(${head}deg)`,
          fontSize: "clamp(16px,5cqh,26px)",
          transition: "left .42s linear, top .42s linear, transform .2s ease",
          filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
        }}
      >
        {robotEmoji}
      </div>

      {won && (
        <div className="absolute z-30" style={{ left: "50%", top: "10%", transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#7a4ad0" }}>You drew it! ✨</div>
        </div>
      )}
    </div>
  );
});
