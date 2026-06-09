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
        style={{ background: "linear-gradient(180deg, #87CEEB 0%, #B5E2F8 100%)" }}
      >
        {/* The maze frame: aspect-ratio locks cells to squares, max-w/h-full
         *  ensures it scales down to fit whatever container SproutSidebar
         *  gives us. All rows always visible — no more clipped robots at
         *  the bottom on tall grids. */}
        <div
          className="relative rounded-3xl p-2 border-4 border-white shadow-2xl"
          style={{
            background: "rgba(255,255,255,0.18)",
            aspectRatio: `${gridSize.cols} / ${gridSize.rows}`,
            maxWidth: "100%",
            maxHeight: "100%",
            boxShadow: solved
              ? "0 0 0 4px rgba(46,196,182,0.6), 0 18px 36px rgba(0,0,0,0.32)"
              : "0 18px 36px rgba(0,0,0,0.32)",
          }}
        >
          {/* "You've already solved this one" badge — only when revisiting a
           *  done level via prev/next. Floats above the grid corner so the
           *  kid sees they're not starting over from scratch. */}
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
          <div
            className="grid gap-1 w-full h-full"
            style={{
              // 1fr columns + rows, parent's aspect-ratio guarantees
              // square cells. The grid fills the frame entirely — every
              // cell renders, every row visible, robot always on-screen.
              gridTemplateColumns: `repeat(${gridSize.cols}, 1fr)`,
              gridTemplateRows: `repeat(${gridSize.rows}, 1fr)`,
            }}
          >
            {Array.from({ length: gridSize.cols * gridSize.rows }).map((_, i) => {
              const x = i % gridSize.cols;
              const y = Math.floor(i / gridSize.cols);
              const wall = isWall(x, y);
              const isTarget = x === targetPos.x && y === targetPos.y;
              const isRobot = pos.x === x && pos.y === y;
              return (
                <div
                  key={i}
                  // text-[min(60%,28px)] keeps emojis legible at any cell
                  // size — they scale with the cell width but cap at 28 px
                  // so they never overflow even on tiny grids.
                  className="rounded-lg flex items-center justify-center relative"
                  style={{
                    fontSize: "min(70%, 28px)",
                    background: wall
                      ? "rgba(30,30,46,0.78)"
                      : "rgba(255,255,255,0.55)",
                    border: wall ? "2px solid rgba(0,0,0,0.25)" : "2px solid rgba(255,255,255,0.7)",
                    boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.08)",
                  }}
                >
                  {wall && <span aria-hidden>{wallEmoji}</span>}
                  {isTarget && !isRobot && <span aria-hidden>{targetEmoji}</span>}
                  {isRobot && (
                    <div
                      className="absolute inset-1 rounded-lg bg-white flex items-center justify-center"
                      style={{
                        fontSize: "min(80%, 28px)",
                        boxShadow:
                          flash === "bonk"
                            ? "0 0 0 4px #FF6680, 0 6px 14px rgba(231,29,54,0.5)"
                            : flash === "win"
                            ? "0 0 0 4px #2EC4B6, 0 0 24px rgba(46,196,182,0.7)"
                            : "0 6px 12px rgba(0,0,0,0.25), inset 0 -3px 0 rgba(99,102,241,0.25)",
                        transition: "box-shadow 200ms ease, transform 280ms cubic-bezier(.34,1.56,.64,1)",
                        transform: flash === "bonk" ? "translateX(2px)" : "none",
                      }}
                    >
                      <span aria-hidden>{robotEmoji}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  },
);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
