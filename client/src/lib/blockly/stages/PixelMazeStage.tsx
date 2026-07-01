import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { StageHandlers } from "../worker";
import type { MazeConfig, MazeStageRef } from "./MazeStage";

/**
 * PixelMazeStage — a SPIKE: the same maze logic as MazeStage, but rendered as a
 * tile-based **pixel world** on a <canvas> instead of emoji-in-divs.
 *
 * - Logical layer: the MazeConfig grid (start/target/obstacles/collectibles) —
 *   identical to MazeStage, so existing lesson stageConfigs work unchanged.
 * - Render layer: a requestAnimationFrame loop, imageSmoothing OFF (crisp
 *   pixels), tiles + procedural pixel-art sprites (robot / tree / home / star),
 *   character tweens tile-to-tile with a walk bob.
 * - Contract: implements MazeStageRef (handlers.move/pathClear/isSolved, reset,
 *   getResult) exactly like MazeStage, so it plugs into the worker drive with no
 *   changes — mounted in place of MazeStage only for the test-copy project.
 *
 * Modeled on the MIT `pixel-agents` office engine (logical grid → canvas tiles
 * → data sprites). This is a comparison spike, not the final art.
 */

const STEP_MS = 260;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Pos = { x: number; y: number };

// ── tiny pixel-art helpers ──────────────────────────────────────
function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

/** Robot, drawn in a 16-unit box. `bob` (0/1) shifts the legs for a walk cycle. */
function drawRobot(ctx: CanvasRenderingContext2D, ox: number, oy: number, u: number, bob: number) {
  const O = "#1d2236", H = "#cdd6f4", S = "#0e1730", E = "#39e0ff", B = "#5b9bf0", D = "#3f78d6", A = "#ffd166";
  // antenna
  px(ctx, ox + 7 * u, oy + 1 * u, 2 * u, 1.5 * u, A);
  px(ctx, ox + 7.4 * u, oy + 2 * u, 1.2 * u, 1.5 * u, O);
  // head
  px(ctx, ox + 4 * u, oy + 3 * u, 8 * u, 1 * u, O);
  px(ctx, ox + 3 * u, oy + 4 * u, 1 * u, 4 * u, O);
  px(ctx, ox + 12 * u, oy + 4 * u, 1 * u, 4 * u, O);
  px(ctx, ox + 4 * u, oy + 4 * u, 8 * u, 4 * u, H);
  px(ctx, ox + 4 * u, oy + 8 * u, 8 * u, 1 * u, O);
  // screen + eyes
  px(ctx, ox + 5 * u, oy + 4.5 * u, 6 * u, 3 * u, S);
  px(ctx, ox + 6 * u, oy + 5.3 * u, 1.4 * u, 1.4 * u, E);
  px(ctx, ox + 8.6 * u, oy + 5.3 * u, 1.4 * u, 1.4 * u, E);
  // body
  px(ctx, ox + 4 * u, oy + 9 * u, 8 * u, 4 * u, B);
  px(ctx, ox + 4 * u, oy + 11 * u, 8 * u, 2 * u, D);
  px(ctx, ox + 7 * u, oy + 10 * u, 2 * u, 1.4 * u, "#bfe3ff");
  // legs (walk bob)
  px(ctx, ox + 5 * u, oy + 13 * u, 2 * u, (2 + (bob ? -0.6 : 0)) * u, O);
  px(ctx, ox + 9 * u, oy + 13 * u, 2 * u, (2 + (bob ? 0 : -0.6)) * u, O);
}

function drawTree(ctx: CanvasRenderingContext2D, ox: number, oy: number, u: number) {
  const T = "#6b4a2a", L = "#3f9d52", L2 = "#2f7d40", O = "#21321f";
  px(ctx, ox + 7 * u, oy + 11 * u, 2 * u, 4 * u, T); // trunk
  // canopy (stepped triangle)
  px(ctx, ox + 6 * u, oy + 3 * u, 4 * u, 2 * u, L);
  px(ctx, ox + 4.5 * u, oy + 5 * u, 7 * u, 2 * u, L);
  px(ctx, ox + 3 * u, oy + 7 * u, 10 * u, 2.4 * u, L);
  px(ctx, ox + 2.5 * u, oy + 9 * u, 11 * u, 2.4 * u, L2);
  px(ctx, ox + 6 * u, oy + 4 * u, 2 * u, 1.5 * u, "#5ec06d"); // hi-light
  px(ctx, ox + 2.5 * u, oy + 11 * u, 11 * u, 0.6 * u, O); // ground shade
}

function drawHome(ctx: CanvasRenderingContext2D, ox: number, oy: number, u: number) {
  const R = "#ef6f6f", W = "#fff4e6", O = "#7a2e2e", D = "#8b5a2b";
  px(ctx, ox + 3 * u, oy + 6 * u, 10 * u, 1 * u, O);
  px(ctx, ox + 2 * u, oy + 5 * u, 12 * u, 1.6 * u, R); // roof
  px(ctx, ox + 4 * u, oy + 7 * u, 8 * u, 6 * u, W); // wall
  px(ctx, ox + 4 * u, oy + 7 * u, 8 * u, 1 * u, O);
  px(ctx, ox + 6.5 * u, oy + 9 * u, 3 * u, 4 * u, D); // door
  px(ctx, ox + 4 * u, oy + 12.4 * u, 8 * u, 0.8 * u, O);
}

function drawStar(ctx: CanvasRenderingContext2D, ox: number, oy: number, u: number) {
  const Y = "#ffd23f", O = "#caa01f";
  px(ctx, ox + 7 * u, oy + 4 * u, 2 * u, 8 * u, Y);
  px(ctx, ox + 4 * u, oy + 7 * u, 8 * u, 2 * u, Y);
  px(ctx, ox + 5.5 * u, oy + 5.5 * u, 5 * u, 5 * u, Y);
  px(ctx, ox + 6.5 * u, oy + 6.5 * u, 1.5 * u, 1.5 * u, "#fff3b0");
  px(ctx, ox + 7 * u, oy + 11.4 * u, 2 * u, 0.7 * u, O);
}

export const PixelMazeStage = forwardRef<MazeStageRef, { config: MazeConfig; solved?: boolean }>(
  function PixelMazeStage({ config, solved = false }, ref) {
    const { gridSize, startPos, targetPos } = config;
    const cols = gridSize.cols, rows = gridSize.rows;
    const obstacles = config.obstacles ?? [];
    const collectibles = config.collectibles ?? [];

    const posRef = useRef<Pos>(startPos);
    const atTargetRef = useRef(false);
    const collectedRef = useRef<Set<string>>(new Set());
    const crashedRef = useRef(false);
    const tweenRef = useRef<{ from: Pos; to: Pos; t0: number } | null>(null);
    const flashRef = useRef(0); // bonk flash timestamp
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const wrapRef = useRef<HTMLDivElement | null>(null);

    const isWall = (x: number, y: number) => obstacles.some((o) => o.x === x && o.y === y);
    const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;

    const handlers: StageHandlers = {
      pathClear: async (direction) => {
        const c = posRef.current;
        let nx = c.x, ny = c.y;
        if (direction === "up") ny -= 1; else if (direction === "down") ny += 1;
        else if (direction === "left") nx -= 1; else if (direction === "right") nx += 1;
        return inBounds(nx, ny) && !isWall(nx, ny);
      },
      move: async (direction) => {
        if (crashedRef.current) return;
        const c = posRef.current;
        let nx = c.x, ny = c.y;
        if (direction === "up") ny -= 1; else if (direction === "down") ny += 1;
        else if (direction === "left") nx -= 1; else if (direction === "right") nx += 1;
        if (!inBounds(nx, ny) || isWall(nx, ny)) {
          flashRef.current = performance.now();
          if (config.crashOnWall) { crashedRef.current = true; }
          await sleep(STEP_MS);
          return;
        }
        tweenRef.current = { from: { ...c }, to: { x: nx, y: ny }, t0: performance.now() };
        posRef.current = { x: nx, y: ny };
        const key = `${nx},${ny}`;
        if (collectibles.some((p) => p.x === nx && p.y === ny)) collectedRef.current.add(key);
        if (nx === targetPos.x && ny === targetPos.y) atTargetRef.current = true;
        await sleep(STEP_MS);
      },
      isSolved: () => atTargetRef.current && collectedRef.current.size >= collectibles.length && !crashedRef.current,
      say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {},
      setBackground: async () => {}, showAnswerButtons: async () => false,
      bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
    };

    useImperativeHandle(ref, () => ({
      handlers,
      reset() {
        posRef.current = startPos; atTargetRef.current = false;
        collectedRef.current = new Set(); crashedRef.current = false; tweenRef.current = null;
      },
      getResult() {
        if (crashedRef.current) return "lose";
        return atTargetRef.current && collectedRef.current.size >= collectibles.length ? "win" : "lose";
      },
    }), [startPos.x, startPos.y]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── render loop ─────────────────────────────────────────────
    useEffect(() => {
      let raf = 0;
      const draw = () => {
        const canvas = canvasRef.current, wrap = wrapRef.current;
        if (!canvas || !wrap) { raf = requestAnimationFrame(draw); return; }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = wrap.clientWidth, H = wrap.clientHeight;
        if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
          canvas.width = W * dpr; canvas.height = H * dpr;
        }
        const ctx = canvas.getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
        const now = performance.now();

        // grass scene fills the whole stage
        px(ctx, 0, 0, W, H, "#bfe6c9");

        const cell = Math.floor(Math.min((W * 0.92) / cols, (H * 0.92) / rows));
        const gw = cell * cols, gh = cell * rows;
        const offX = Math.round((W - gw) / 2), offY = Math.round((H - gh) / 2);
        const u = cell / 16; // pixel unit

        // floor tiles (subtle checker)
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const base = (r + c) % 2 === 0 ? "#a9dca8" : "#9fd49d";
          px(ctx, offX + c * cell, offY + r * cell, cell, cell, base);
          px(ctx, offX + c * cell + 3 * u, offY + r * cell + 3 * u, 1.4 * u, 1.4 * u, "rgba(60,120,60,0.18)");
        }

        // goal
        drawHome(ctx, offX + targetPos.x * cell, offY + targetPos.y * cell, u);
        // collectibles (uncollected)
        for (const p of collectibles) {
          if (collectedRef.current.has(`${p.x},${p.y}`)) continue;
          const bob = Math.sin(now / 240 + p.x) * u;
          drawStar(ctx, offX + p.x * cell, offY + p.y * cell - bob, u);
        }
        // walls = trees
        for (const o of obstacles) drawTree(ctx, offX + o.x * cell, offY + o.y * cell, u);

        // robot (tween + walk bob)
        let rx = posRef.current.x, ry = posRef.current.y;
        const tw = tweenRef.current;
        let walking = false;
        if (tw) {
          const t = Math.min(1, (now - tw.t0) / STEP_MS);
          rx = tw.from.x + (tw.to.x - tw.from.x) * t;
          ry = tw.from.y + (tw.to.y - tw.from.y) * t;
          walking = t < 1;
          if (t >= 1) tweenRef.current = null;
        }
        const idleBob = walking ? 0 : Math.sin(now / 320) * 0.6 * u;
        const bobFrame = walking ? (Math.floor(now / 90) % 2) : 0;
        drawRobot(ctx, offX + rx * cell, offY + ry * cell - idleBob, u, bobFrame);

        // bonk flash
        const since = now - flashRef.current;
        if (since < 240) { px(ctx, 0, 0, W, H, `rgba(255,60,60,${0.28 * (1 - since / 240)})`); }
        // solved tint
        if (solved) px(ctx, 0, 0, W, H, "rgba(64,200,120,0.16)");

        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(raf);
    }, [cols, rows, solved]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
      <div ref={wrapRef} className="relative w-full h-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      </div>
    );
  },
);
