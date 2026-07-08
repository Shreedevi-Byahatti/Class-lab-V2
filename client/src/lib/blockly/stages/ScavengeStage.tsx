import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MazeStageRef } from "./MazeStage";

/**
 * Side-scrolling natural-scene stage. Same tile-grid math under the hood as
 * MazeStage (so worker dispatch + the `move`/`pathClear` handlers are
 * identical), but the visible UI is a continuous landscape — sky gradient
 * on top, ground texture on the bottom, scene-appropriate obstacle sprites
 * scattered along the path. The grid is INVISIBLE; tiles only exist as
 * positioning anchors for sprites.
 *
 * Why a new stage instead of restyling MazeStage:
 *   - "Cells" in a grid maze force kids to think in abstract squares. A
 *     scene with grass, rocks, and a sleeping owl lets them think in story.
 *   - Without visible cell borders we don't need to fit a 6×5 visible grid
 *     into a 280×400 sidebar. The scene scales freely; sprites position via
 *     percentages, so the robot is always on-screen on any device.
 *   - Per-scene background gradients (meadow / cave / forest / rocky) give
 *     each step its own atmosphere — same code primitives, brand-new feel.
 *
 * Pedagogical pacing is identical to MazeStage (600 ms per step). Win/lose
 * model is identical: reach target = win, run off the board / into an
 * obstacle = flash red, keep running.
 */

export type ScavengeScene = "meadow" | "cave" | "forest" | "rocky" | "night";

export type ScavengeConfig = {
  /** Tile grid (cols × rows). Same axes as MazeStage — origin top-left,
   *  +x right, +y down. The grid is invisible; tiles position sprites. */
  gridSize: { cols: number; rows: number };
  startPos: { x: number; y: number };
  targetPos: { x: number; y: number };
  /** Obstacles Robo can't step on. Each carries an optional emoji to render
   *  at that tile — defaults to the scene's default obstacle glyph. */
  obstacles?: { x: number; y: number; emoji?: string }[];
  /** Visual theme. Drives sky gradient + ground texture + default obstacle
   *  glyph. Defaults to "meadow". */
  scene?: ScavengeScene;
  robotEmoji?: string;
  targetEmoji?: string;
  /** Hint text drawn in the bottom corner of the scene — e.g. "Walk to
   *  the cat" — so kids can re-read the goal without scrolling back to
   *  the step description. Optional. */
  goalHint?: string;
};

const STEP_MS = 600;

type SceneTheme = {
  sky: string;
  ground: string;
  groundAccent: string;
  defaultObstacle: string;
  ambient?: string;
};

const SCENES: Record<ScavengeScene, SceneTheme> = {
  meadow: {
    sky: "linear-gradient(180deg, #87CEEB 0%, #B5E2F8 65%, #F5F7B5 100%)",
    ground:
      "linear-gradient(180deg, rgba(132,204,22,0.85) 0%, rgba(101,163,13,0.95) 100%)",
    groundAccent: "rgba(34,80,18,0.4)",
    defaultObstacle: "🪨",
    ambient: "🌼",
  },
  cave: {
    sky: "linear-gradient(180deg, #1e1b4b 0%, #312e81 60%, #4338ca 100%)",
    ground:
      "linear-gradient(180deg, rgba(68,64,60,0.95) 0%, rgba(28,25,23,1) 100%)",
    groundAccent: "rgba(15,12,10,0.6)",
    defaultObstacle: "🪨",
    ambient: "💎",
  },
  forest: {
    sky: "linear-gradient(180deg, #0e7490 0%, #14b8a6 60%, #84cc16 100%)",
    ground:
      "linear-gradient(180deg, rgba(22,101,52,0.9) 0%, rgba(20,83,45,1) 100%)",
    groundAccent: "rgba(8,40,20,0.5)",
    defaultObstacle: "🌳",
    ambient: "🍄",
  },
  rocky: {
    sky: "linear-gradient(180deg, #fbbf24 0%, #fb923c 50%, #ef4444 100%)",
    ground:
      "linear-gradient(180deg, rgba(120,113,108,0.95) 0%, rgba(68,64,60,1) 100%)",
    groundAccent: "rgba(40,30,25,0.6)",
    defaultObstacle: "🪨",
    ambient: "🌵",
  },
  night: {
    sky: "linear-gradient(180deg, #020617 0%, #1e1b4b 50%, #4c1d95 100%)",
    ground:
      "linear-gradient(180deg, rgba(30,27,75,0.9) 0%, rgba(15,12,40,1) 100%)",
    groundAccent: "rgba(8,8,18,0.7)",
    defaultObstacle: "🌙",
    ambient: "✨",
  },
};

export const ScavengeStage = forwardRef<
  MazeStageRef,
  { config: ScavengeConfig; solved?: boolean }
>(function ScavengeStage({ config, solved = false }, ref) {
  const { gridSize, startPos, targetPos } = config;
  const obstacles = useMemo(() => config.obstacles ?? [], [config.obstacles]);
  const robotEmoji = config.robotEmoji ?? "🤖";
  const targetEmoji = config.targetEmoji ?? "✨";
  const scene = SCENES[config.scene ?? "meadow"];

  const [pos, setPos] = useState(startPos);
  const [flash, setFlash] = useState<"none" | "bonk" | "win">("none");
  // Refs so the worker callback (which never re-binds after the first run)
  // reads fresh state without re-renders. Same pattern as MazeStage.
  const posRef = useRef(startPos);
  const targetRef = useRef(targetPos);
  const obstaclesRef = useRef(obstacles);
  const gridRef = useRef(gridSize);
  const atTargetRef = useRef(false);

  useEffect(() => {
    posRef.current = startPos;
    targetRef.current = targetPos;
    obstaclesRef.current = obstacles;
    gridRef.current = gridSize;
    atTargetRef.current = false;
    setPos(startPos);
    setFlash("none");
  }, [startPos, targetPos, obstacles, gridSize]);

  function isInBounds(x: number, y: number): boolean {
    return (
      x >= 0 &&
      y >= 0 &&
      x < gridRef.current.cols &&
      y < gridRef.current.rows
    );
  }
  function isWall(x: number, y: number): boolean {
    return obstaclesRef.current.some((o) => o.x === x && o.y === y);
  }

  const handlers = {
    pathClear: async (direction: "up" | "down" | "left" | "right") => {
      const cur = posRef.current;
      let nx = cur.x, ny = cur.y;
      if (direction === "up") ny -= 1;
      else if (direction === "down") ny += 1;
      else if (direction === "left") nx -= 1;
      else if (direction === "right") nx += 1;
      return isInBounds(nx, ny) && !isWall(nx, ny);
    },
    move: async (direction: string) => {
      const cur = posRef.current;
      let nx = cur.x, ny = cur.y;
      if (direction === "up") ny -= 1;
      else if (direction === "down") ny += 1;
      else if (direction === "left") nx -= 1;
      else if (direction === "right") nx += 1;

      if (!isInBounds(nx, ny) || isWall(nx, ny)) {
        setFlash("bonk");
        await sleep(STEP_MS);
        setFlash("none");
        return;
      }
      posRef.current = { x: nx, y: ny };
      setPos({ x: nx, y: ny });
      if (nx === targetRef.current.x && ny === targetRef.current.y) {
        atTargetRef.current = true;
      }
      await sleep(STEP_MS);
    },
    // No-op handlers for sprite-stage primitives that could leak into a
    // scavenge program. Keeps the worker dispatch from throwing.
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
  };

  useImperativeHandle(
    ref,
    () => ({
      handlers,
      reset() {
        posRef.current = startPos;
        atTargetRef.current = false;
        setPos(startPos);
        setFlash("none");
      },
      getResult() {
        return atTargetRef.current ? "win" : "lose";
      },
    }),
    // handlers captures refs, safe to omit
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startPos],
  );

  useEffect(() => {
    if (pos.x === targetPos.x && pos.y === targetPos.y) {
      setFlash("win");
    }
  }, [pos, targetPos]);

  // Tile → percentage. Sprites position by % of stage width/height so the
  // scene scales freely with the parent — no fixed cell size to outgrow.
  function tilePct(x: number, y: number): { left: string; top: string } {
    const left = ((x + 0.5) / gridSize.cols) * 100;
    const top = ((y + 0.5) / gridSize.rows) * 100;
    return { left: `${left}%`, top: `${top}%` };
  }

  // Sprite size scales with the smaller of (stage width / cols, stage height
  // / rows), capped so giant single-tile scenes don't get a moon-sized robot.
  const spriteSize = `min(${Math.min(70 / gridSize.cols, 70 / gridSize.rows)}vh, 56px)`;

  // Cross-browser frame sizing: the largest (cols/rows)-aspect rectangle that
  // fits the panel. The cq form (min(100cqw, 100cqh*AR)) collapses to 0 on
  // Safari/Firefox (size containment needs a definite height); measure the
  // content box in JS px instead. Mirror of the WorkshopStage fix. (Not used by
  // any live lesson yet — untested, mechanical.)
  const arC = Math.max(gridSize.cols, 3), arR = Math.max(gridSize.rows, 2);
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [frameW, setFrameW] = useState(0);
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    let raf = 0, tries = 0;
    const measure = (): boolean => {
      const cs = getComputedStyle(el);
      const W = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const H = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const w = Math.min(W, (H * arC) / arR);
      if (w > 0) { setFrameW(w); return true; }
      return false;
    };
    const tick = () => { if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick); };
    tick();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [arC, arR]);

  return (
    <div
      ref={outerRef}
      className="h-full w-full flex items-center justify-center p-3 overflow-hidden"
      style={{ background: "var(--ctp-crust)", containerType: "size" }}
    >
      <div
        className="relative rounded-3xl overflow-hidden border-4 border-white shadow-2xl"
        style={{
          // Largest rectangle of (cols/rows) aspect that fits the parent —
          // measured in JS px (frameW); the cq form is only a pre-measure
          // fallback (it collapses to 0 on Safari/Firefox).
          aspectRatio: `${arC} / ${arR}`,
          width: frameW > 0 ? `${frameW}px` : `min(100cqw, calc(100cqh * ${arC} / ${arR}))`,
          height: "auto",
          background: scene.sky,
          boxShadow: solved
            ? "0 0 0 4px rgba(46,196,182,0.6), 0 18px 36px rgba(0,0,0,0.32)"
            : "0 18px 36px rgba(0,0,0,0.32)",
        }}
      >
        {/* "Solved" badge — appears on revisit. */}
        {solved && (
          <div
            className="absolute -top-3 -right-3 z-30 px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 pointer-events-none"
            style={{
              background: "linear-gradient(135deg, #2EC4B6, #0FABA0)",
              color: "white",
              boxShadow: "0 6px 14px rgba(15,171,160,0.55), 0 0 0 2px white",
            }}
          >
            <span aria-hidden>✓</span>
            <span>Solved</span>
          </div>
        )}

        {/* Ground strip — bottom slab covering the bottom half/third. Gives
         *  the scene a horizon line so Robo isn't "floating in the sky." */}
        <div
          className="absolute left-0 right-0 bottom-0"
          style={{
            height: "44%",
            background: scene.ground,
            boxShadow: `inset 0 2px 0 ${scene.groundAccent}`,
          }}
        />

        {/* Ambient scatter — a few decorative glyphs (flowers / crystals /
         *  stars) to fill empty visual space. Purely cosmetic; doesn't
         *  affect movement. Positions are deterministic per gridSize so the
         *  scene doesn't shuffle on every render. */}
        <AmbientScatter
          glyph={scene.ambient ?? ""}
          cols={gridSize.cols}
          rows={gridSize.rows}
          obstacles={obstacles}
          startPos={startPos}
          targetPos={targetPos}
        />

        {/* Obstacles */}
        {obstacles.map((o, i) => {
          const p = tilePct(o.x, o.y);
          return (
            <div
              key={`obstacle-${i}`}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-end justify-center select-none pointer-events-none"
              style={{
                left: p.left,
                top: p.top,
                fontSize: spriteSize,
                lineHeight: 1,
                filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.35))",
              }}
              aria-hidden
            >
              {o.emoji ?? scene.defaultObstacle}
            </div>
          );
        })}

        {/* Target */}
        {(() => {
          const p = tilePct(targetPos.x, targetPos.y);
          return (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none"
              style={{ left: p.left, top: p.top }}
            >
              <div
                className="relative flex items-center justify-center rounded-full"
                style={{
                  width: `calc(${spriteSize} * 1.4)`,
                  height: `calc(${spriteSize} * 1.4)`,
                  background:
                    "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%)",
                  animation: "scavenge-pulse 2s ease-in-out infinite",
                }}
                aria-hidden
              >
                <span
                  style={{
                    fontSize: spriteSize,
                    lineHeight: 1,
                    filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.4))",
                  }}
                >
                  {targetEmoji}
                </span>
              </div>
            </div>
          );
        })()}

        {/* Robot — animated translate via tilePct, smooth ease. */}
        {(() => {
          const p = tilePct(pos.x, pos.y);
          return (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{
                left: p.left,
                top: p.top,
                transition:
                  "left 380ms cubic-bezier(.34,1.36,.64,1), top 380ms cubic-bezier(.34,1.36,.64,1)",
                zIndex: 10,
              }}
            >
              <div
                className="rounded-2xl flex items-center justify-center bg-white"
                style={{
                  width: `calc(${spriteSize} * 1.25)`,
                  height: `calc(${spriteSize} * 1.25)`,
                  fontSize: spriteSize,
                  lineHeight: 1,
                  boxShadow:
                    flash === "bonk"
                      ? "0 0 0 4px #FF6680, 0 6px 14px rgba(231,29,54,0.5)"
                      : flash === "win"
                        ? "0 0 0 4px #2EC4B6, 0 0 30px rgba(46,196,182,0.75)"
                        : "0 6px 14px rgba(0,0,0,0.35), inset 0 -3px 0 rgba(99,102,241,0.25)",
                  transform: flash === "bonk" ? "translateX(3px)" : "none",
                  transition:
                    "box-shadow 200ms ease, transform 280ms cubic-bezier(.34,1.56,.64,1)",
                }}
                aria-label="Robo"
              >
                <span aria-hidden>{robotEmoji}</span>
              </div>
            </div>
          );
        })()}

        {/* Optional goal hint — glass card pinned in the corner OPPOSITE
         *  the robot's starting tile, so it can never overlap the sprite
         *  on small grids (the 2×2 step-1 case had robot-on-badge). For
         *  robot starting in the bottom half we drop to top-left; in the
         *  top half we anchor bottom-left. The badge is also pinned to
         *  the opposite half horizontally when the robot is on the left
         *  edge of a tall grid, so it never bumps the path either. */}
        {config.goalHint && (() => {
          const verticalTop = startPos.y >= gridSize.rows / 2; // robot lower half → badge top
          const horizontalRight = startPos.x < gridSize.cols / 2; // robot left → badge right
          const pos = {
            ...(verticalTop ? { top: 12 } : { bottom: 12 }),
            ...(horizontalRight ? { right: 12 } : { left: 12 }),
          };
          return (
            <div
              className="absolute px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md pointer-events-none"
              style={{
                ...pos,
                background: "rgba(8,8,18,0.45)",
                border: "1px solid rgba(255,255,255,0.18)",
                color: "white",
              }}
            >
              🎯 {config.goalHint}
            </div>
          );
        })()}
      </div>

      {/* Pulse keyframes — co-located here so the stage is self-contained
       *  and we don't pollute the global stylesheet. */}
      <style>{`
        @keyframes scavenge-pulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50%      { transform: scale(1.12); opacity: 1; }
        }
      `}</style>
    </div>
  );
});

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Deterministic ambient scatter — sprinkles a handful of decorative glyphs
 * (flowers / crystals / stars) over tiles that aren't the start, target, or
 * an obstacle. Positions hash from (col, row) so they don't reshuffle on
 * every render — the scene feels stable across animations.
 */
function AmbientScatter({
  glyph,
  cols,
  rows,
  obstacles,
  startPos,
  targetPos,
}: {
  glyph: string;
  cols: number;
  rows: number;
  obstacles: { x: number; y: number }[];
  startPos: { x: number; y: number };
  targetPos: { x: number; y: number };
}) {
  if (!glyph) return null;
  const blocked = new Set<string>([
    `${startPos.x},${startPos.y}`,
    `${targetPos.x},${targetPos.y}`,
    ...obstacles.map((o) => `${o.x},${o.y}`),
  ]);
  // Pick up to ~one glyph per 4 free tiles, capped at 8 — enough to feel
  // alive without crowding the path.
  const slots: { x: number; y: number; size: number }[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (blocked.has(`${x},${y}`)) continue;
      // Cheap deterministic hash → in-range pseudo-random.
      const h = ((x * 73856093) ^ (y * 19349663)) & 0xffff;
      if (h % 5 !== 0) continue;
      slots.push({ x, y, size: 0.55 + (h % 100) / 250 });
      if (slots.length >= 8) break;
    }
    if (slots.length >= 8) break;
  }
  return (
    <>
      {slots.map((s, i) => {
        const left = ((s.x + 0.3 + ((i * 17) % 40) / 100) / cols) * 100;
        const top = ((s.y + 0.6 + ((i * 11) % 40) / 100) / rows) * 100;
        return (
          <span
            key={`amb-${i}`}
            className="absolute select-none pointer-events-none"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              transform: `translate(-50%, -50%) scale(${s.size})`,
              fontSize: `min(${50 / Math.max(cols, rows)}vh, 22px)`,
              filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.25))",
              opacity: 0.85,
            }}
            aria-hidden
          >
            {glyph}
          </span>
        );
      })}
    </>
  );
}
