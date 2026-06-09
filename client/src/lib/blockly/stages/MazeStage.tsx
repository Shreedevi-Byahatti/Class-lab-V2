import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";

/**
 * Grid-based maze stage. Renders an NxM tile board with a robot, optional
 * walls, and a home tile. Exposes a `move(direction)` stage handler the
 * worker calls per movement block; animates the robot one tile at a time.
 *
 * Pedagogical pacing:
 *   - 600 ms per step (deliberately slow so kids can read along)
 *   - Active block in the kid's program highlights via the worker; this
 *     stage just animates the visible robot.
 *
 * Win/error model:
 *   - Trying to walk off the board OR into a wall → blocked = true. The
 *     stage flashes red, the robot does not move. The program keeps
 *     running (subsequent blocks still execute). At program end the
 *     panel asks `getResult()` to decide win vs. lose.
 *   - Reaching the target tile sets `atTarget = true`. Program end +
 *     atTarget → win.
 */

export type MazeConfig = {
  /** Grid columns (x) and rows (y). */
  gridSize: { cols: number; rows: number };
  /** Robot starting position (0-indexed, top-left origin). */
  startPos: { x: number; y: number };
  /** The home tile the robot must reach. */
  targetPos: { x: number; y: number };
  /** Wall tiles the robot cannot step on. */
  obstacles?: { x: number; y: number }[];
  /** Robot sprite emoji or image URL. Defaults to 🤖. */
  robotEmoji?: string;
  /** Target sprite emoji. Defaults to 🏠. */
  targetEmoji?: string;
  /** Wall sprite emoji. Defaults to 🧱. */
  wallEmoji?: string;
};

export type MazeResult = "win" | "lose" | "running";

export type MazeStageRef = {
  /** Stage handlers passed to AppLabRun. MazeStage only implements `move`;
   *  other handlers no-op so a movement program never accidentally errors
   *  if a stray block from another category sneaks in. */
  handlers: StageHandlers;
  /** Reset robot to start, clear flash/highlight state. */
  reset(): void;
  /** Asked by the panel after the program reports `done` — returns whether
   *  the kid wins (robot finished on the target) or loses. */
  getResult(): MazeResult;
};

const STEP_MS = 600;

export const MazeStage = forwardRef<MazeStageRef, { config: MazeConfig; solved?: boolean }>(
  function MazeStage({ config, solved = false }, ref) {
    const { gridSize, startPos, targetPos } = config;
    const obstacles = useMemo(() => config.obstacles ?? [], [config.obstacles]);
    const robotEmoji = config.robotEmoji ?? "🤖";
    const targetEmoji = config.targetEmoji ?? "🏠";
    const wallEmoji = config.wallEmoji ?? "🧱";

    // Glyph sizing — scales with the CELL, not the inherited body font.
    // The wrapper sets containerType:size, so cqw/cqh are the panel's
    // measured pixels. A cell is ~1/cols of the frame width, so an emoji
    // at ~52% of the cell is `min(52/cols cqw, 52/rows cqh)`. The old
    // `min(80%, 36px)` resolved % against the ~16px body font (≈13px) and
    // never reached the cap — that's why sprites were tiny.
    const robotGlyph = `min(${(52 / gridSize.cols).toFixed(2)}cqw, ${(52 / gridSize.rows).toFixed(2)}cqh)`;
    const targetGlyph = `min(${(60 / gridSize.cols).toFixed(2)}cqw, ${(60 / gridSize.rows).toFixed(2)}cqh)`;
    const wallGlyph = `min(${(50 / gridSize.cols).toFixed(2)}cqw, ${(50 / gridSize.rows).toFixed(2)}cqh)`;

    const [pos, setPos] = useState(startPos);
    const [flash, setFlash] = useState<"none" | "bonk" | "win">("none");
    // Track latest position in a ref so the worker callback (which never
    // re-binds after the first run) reads fresh state without re-renders.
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
      return x >= 0 && y >= 0 && x < gridRef.current.cols && y < gridRef.current.rows;
    }
    function isWall(x: number, y: number): boolean {
      return obstaclesRef.current.some((o) => o.x === x && o.y === y);
    }

    const handlers: StageHandlers = {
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
      // No-op handlers for any sprite-stage primitives that might leak into
      // a maze project's program. Keeps the worker dispatch from throwing.
      say: async () => {},
      showCharacter: async () => {},
      hideCharacter: async () => {},
      setBackground: async () => {},
      showAnswerButtons: async () => false,
      bumpScore: () => {},
      resetScore: () => {},
      celebrate: async () => {},
    };

    useImperativeHandle(ref, () => ({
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
    }), [startPos]); // handlers captures refs, safe to omit

    // Trigger the win flash when atTarget flips true mid-run.
    useEffect(() => {
      if (pos.x === targetPos.x && pos.y === targetPos.y) {
        setFlash("win");
      }
    }, [pos, targetPos]);

    return (
      <div
        className="h-full w-full flex items-center justify-center p-3 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, #DBEAFE 0%, #BFDBFE 60%, #93C5FD 100%)",
          // Container queries — lets the frame below compute its size
          // against the actual available space (cqw / cqh), not its
          // intrinsic content. Fixes the "tiny 150px maze in a huge
          // sidebar" bug: aspect-ratio alone gives a div with no size.
          containerType: "size",
        }}
      >
        {/* The maze frame — sized to the LARGEST rectangle of the requested
         *  aspect ratio that fits in the parent. min(100cqw, ...cqh) is the
         *  pure-CSS "object-fit: contain" for a div. */}
        <div
          className="relative rounded-[28px] p-3 sm:p-4"
          style={{
            background: "#BFDBFE",
            border: "6px solid white",
            aspectRatio: `${gridSize.cols} / ${gridSize.rows}`,
            width: `min(100cqw, calc(100cqh * ${gridSize.cols} / ${gridSize.rows}))`,
            height: "auto",
            boxShadow: solved
              ? "0 0 0 4px rgba(34,197,94,0.55), 0 20px 40px rgba(30,58,138,0.25), 0 8px 16px rgba(30,58,138,0.18)"
              : "0 20px 40px rgba(30,58,138,0.25), 0 8px 16px rgba(30,58,138,0.18)",
          }}
        >
          {solved && (
            <div
              className="absolute -top-3 -right-3 z-30 px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 pointer-events-none"
              style={{
                background: "linear-gradient(135deg, #22C55E, #16A34A)",
                color: "white",
                boxShadow:
                  "0 6px 14px rgba(34,197,94,0.55), 0 0 0 2px white",
              }}
            >
              <span aria-hidden>✓</span>
              <span>Solved</span>
            </div>
          )}
          <div
            className="grid gap-1.5 w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${gridSize.cols}, 1fr)`,
              gridTemplateRows: `repeat(${gridSize.rows}, 1fr)`,
            }}
          >
            {Array.from({ length: gridSize.cols * gridSize.rows }).map(
              (_, i) => {
                const x = i % gridSize.cols;
                const y = Math.floor(i / gridSize.cols);
                const wall = isWall(x, y);
                const isTarget =
                  x === targetPos.x && y === targetPos.y;
                const isRobot = pos.x === x && pos.y === y;
                return (
                  <div
                    key={i}
                    className="rounded-2xl flex items-center justify-center relative"
                    style={{
                      background: wall
                        ? "rgba(100,116,139,0.55)"
                        : "rgba(255,255,255,0.78)",
                      // Subtle dot pattern inside each empty cell so the
                      // grid reads as a tactile board, not a flat wash.
                      backgroundImage: wall
                        ? "none"
                        : "radial-gradient(rgba(147,197,253,0.35) 1px, transparent 1px)",
                      backgroundSize: "8px 8px",
                      boxShadow: wall
                        ? "inset 0 -3px 0 rgba(0,0,0,0.18), inset 0 2px 0 rgba(255,255,255,0.25)"
                        : "inset 0 -2px 0 rgba(59,130,246,0.08)",
                    }}
                  >
                    {wall && (
                      <span
                        aria-hidden
                        style={{
                          fontSize: wallGlyph,
                          lineHeight: 1,
                          filter:
                            "drop-shadow(0 2px 3px rgba(0,0,0,0.25))",
                        }}
                      >
                        {wallEmoji}
                      </span>
                    )}
                    {isTarget && !isRobot && (
                      <span
                        aria-hidden
                        style={{
                          fontSize: targetGlyph,
                          lineHeight: 1,
                          filter:
                            "drop-shadow(0 4px 8px rgba(30,58,138,0.35))",
                        }}
                      >
                        {targetEmoji}
                      </span>
                    )}
                    {isRobot && (
                      <div
                        className="absolute inset-[8%] rounded-2xl bg-white flex items-center justify-center"
                        style={{
                          fontSize: robotGlyph,
                          lineHeight: 1,
                          boxShadow:
                            flash === "bonk"
                              ? "0 0 0 4px #F87171, 0 6px 14px rgba(220,38,38,0.5)"
                              : flash === "win"
                                ? "0 0 0 4px #22C55E, 0 0 24px rgba(34,197,94,0.7)"
                                : "0 8px 16px rgba(30,58,138,0.35), inset 0 -3px 0 rgba(59,130,246,0.25)",
                          transition:
                            "box-shadow 200ms ease, transform 280ms cubic-bezier(.34,1.56,.64,1)",
                          transform:
                            flash === "bonk" ? "translateX(3px)" : "none",
                        }}
                      >
                        <span aria-hidden>{robotEmoji}</span>
                      </div>
                    )}
                  </div>
                );
              },
            )}
          </div>
        </div>
      </div>
    );
  },
);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
