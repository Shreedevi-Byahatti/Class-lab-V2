import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import { playPaintSfx } from "@/lib/sfx";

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
  /** Collectible parts scattered on the grid. The robot must pass OVER
   *  every one (and reach the target) to win. This is the spaceship-parts
   *  mechanic: each level the kid plans a path that picks up the scattered
   *  rocket pieces before reaching home/the launchpad. Empty/undefined =
   *  no collectibles (early teaching levels). */
  collectibles?: { x: number; y: number; emoji?: string }[];
  /** MOVING obstacles — asteroids that travel along a path, one cell per
   *  rocket move (lockstep, so it's deterministic + plannable). The asteroid
   *  in column/row `path[tick % path.length]`. Landing on one CRASHES the
   *  run (try again). This turns a level into a timing puzzle: you must
   *  arrive at the crossing on a tick when the asteroid isn't there.
   *  `path` is the list of {x,y} cells the asteroid cycles through. */
  movingObstacles?: { path: { x: number; y: number }[]; emoji?: string }[];
  /** Robot sprite emoji or image URL. Defaults to 🤖. */
  robotEmoji?: string;
  /** Target sprite emoji. Defaults to 🏠. */
  targetEmoji?: string;
  /** Wall sprite emoji. Defaults to 🧱. */
  wallEmoji?: string;
  /** When true, running INTO a wall (or off the grid) crashes the run —
   *  Robo flashes red, the program halts, and getResult() returns "lose"
   *  ("try again"). Default (false) is the gentle behaviour: a bonk just
   *  skips that one move and the program keeps going. Turn this on for
   *  levels where avoiding the wall IS the puzzle — e.g. the "look before
   *  you leap" / if-path-clear level, where a free crash defeats the
   *  lesson. */
  crashOnWall?: boolean;
  /** FOG OF WAR — the "flashlight in the dark" mechanic. When true, the kid
   *  can only SEE tiles within `visionRadius` of Robo (plus a faint beacon on
   *  the goal). Walls ahead are hidden, so the maze can't be pre-read and
   *  hardcoded — the ONLY program that can win is the general
   *  `if path clear → move`. This is what makes the Decisions concept
   *  actually necessary. Tiles Robo has already lit stay revealed (a trail),
   *  so it never feels disorienting. Default (false/undefined) = the whole
   *  board is visible, exactly as before. */
  fogOfWar?: boolean;
  /** How many tiles around Robo are lit when `fogOfWar` is on. Default 1 —
   *  Robo sees exactly the cells `if path clear` can sense ("you see as far
   *  as you can check"). Manhattan distance. */
  visionRadius?: number;
  /** Visual setting for the board. Each value re-skins the frame, wrapper,
   *  cells and ambient decorations to match a story beat — same grid
   *  mechanic, different place, so a level reads as "Sparky's cave" or
   *  "Glimmer's meadow" while staying just as clear and countable.
   *  "garden" is the default kid-friendly baby-blue board. */
  theme?: ThemeName;
  /** Optional theme to switch to once the level is SOLVED (completed). Lets a
   *  level start dark (e.g. "night", flashlight off) and brighten to a lit
   *  theme once the kid's decision code clears the path — the visuals follow
   *  the story. Backward compatible: undefined → theme never changes. */
  solvedTheme?: ThemeName;
};

export type ThemeName =
  | "garden"
  | "forest"
  | "meadow"
  | "cave"
  | "night"
  | "space"
  | "flashlight"
  | "party";

type ThemeStyle = {
  wrapperBg: string;
  frameBg: string;
  frameBorder: string;
  cellBg: string;
  cellDots: string;
  cellShadow: string;
  wallBg: string;
  robotShadowIdle: string;
  /** Ambient background dressing rendered in a clipped layer behind the
   *  grid. `starfield` paints the dotted star wash (dark themes). Emoji
   *  floaters were trialled here but removed — they cluttered the board;
   *  the setting now reads purely from the wrapper/frame gradients. */
  decor?: {
    starfield?: boolean;
  };
};

// Dotted starfield wash, shared by the dark themes (space + night).
const STARFIELD =
  "radial-gradient(1px 1px at 14% 20%, white 99%, transparent)," +
  "radial-gradient(1px 1px at 32% 68%, white 99%, transparent)," +
  "radial-gradient(1.5px 1.5px at 58% 28%, white 99%, transparent)," +
  "radial-gradient(1px 1px at 78% 56%, white 99%, transparent)," +
  "radial-gradient(1px 1px at 88% 16%, white 99%, transparent)," +
  "radial-gradient(1px 1px at 46% 86%, white 99%, transparent)";

const THEMES: Record<ThemeName, ThemeStyle> = {
  garden: {
    wrapperBg:
      "radial-gradient(ellipse at 50% 0%, #DBEAFE 0%, #BFDBFE 60%, #93C5FD 100%)",
    frameBg: "linear-gradient(180deg, #DBEAFE 0%, #BFDBFE 100%)",
    frameBorder: "6px solid white",
    cellBg: "rgba(255,255,255,0.74)",
    cellDots: "radial-gradient(rgba(147,197,253,0.35) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(59,130,246,0.08)",
    wallBg: "rgba(100,116,139,0.55)",
    robotShadowIdle:
      "0 8px 16px rgba(30,58,138,0.35), inset 0 -3px 0 rgba(59,130,246,0.25)",
  },
  forest: {
    wrapperBg:
      "radial-gradient(ellipse at 50% 0%, #DCFCE7 0%, #BBF7D0 60%, #86EFAC 100%)",
    frameBg: "linear-gradient(180deg, #BBF7D0 0%, #86EFAC 100%)",
    frameBorder: "6px solid white",
    cellBg: "rgba(255,255,255,0.74)",
    cellDots: "radial-gradient(rgba(34,197,94,0.30) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(22,163,74,0.10)",
    wallBg: "rgba(21,128,61,0.45)",
    robotShadowIdle:
      "0 8px 16px rgba(20,83,45,0.30), inset 0 -3px 0 rgba(34,197,94,0.25)",
  },
  meadow: {
    // Softened off the blinding pure-yellow (#FEF08A) to a gentle lime→green
    // so white path cells and the pale part emoji actually read against it.
    wrapperBg:
      "radial-gradient(ellipse at 50% 0%, #ECFCCB 0%, #BBF7D0 55%, #86EFAC 100%)",
    frameBg: "linear-gradient(180deg, #D9F99D 0%, #86EFAC 100%)",
    frameBorder: "6px solid white",
    cellBg: "rgba(255,255,255,0.85)",
    cellDots: "radial-gradient(rgba(101,163,13,0.28) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(22,101,52,0.12)",
    // Earthy stone tile under the 🪨 boulders so they're clearly distinct
    // from the bright path cells.
    wallBg: "rgba(120,113,108,0.55)",
    robotShadowIdle:
      "0 8px 16px rgba(20,83,45,0.28), inset 0 -3px 0 rgba(101,163,13,0.28)",
  },
  cave: {
    wrapperBg:
      "radial-gradient(ellipse at 60% 25%, #57534e 0%, #292524 55%, #1c1917 100%)",
    frameBg: "linear-gradient(180deg, #44403c 0%, #1c1917 100%)",
    frameBorder: "6px solid rgba(251,191,36,0.65)",
    cellBg: "rgba(214,211,209,0.16)",
    cellDots: "radial-gradient(rgba(251,191,36,0.30) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(0,0,0,0.30)",
    wallBg: "rgba(12,10,9,0.72)",
    robotShadowIdle:
      "0 8px 16px rgba(0,0,0,0.55), inset 0 -3px 0 rgba(251,191,36,0.35)",
  },
  night: {
    wrapperBg:
      "radial-gradient(ellipse at 70% 12%, #3730a3 0%, #1e293b 55%, #0f172a 100%)",
    frameBg: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
    frameBorder: "6px solid rgba(148,163,184,0.6)",
    cellBg: "rgba(226,232,240,0.14)",
    cellDots: "radial-gradient(rgba(148,163,184,0.30) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(0,0,0,0.30)",
    wallBg: "rgba(15,23,42,0.72)",
    robotShadowIdle:
      "0 8px 16px rgba(0,0,0,0.5), inset 0 -3px 0 rgba(148,163,184,0.30)",
    decor: { starfield: true },
  },
  space: {
    wrapperBg:
      "radial-gradient(ellipse at 70% 30%, #312e81 0%, #1e1b4b 55%, #020617 100%)",
    frameBg: "#1e1b4b",
    frameBorder: "6px solid rgba(165,180,252,0.85)",
    cellBg: "rgba(99,102,241,0.14)",
    cellDots: "radial-gradient(rgba(165,180,252,0.35) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(99,102,241,0.18)",
    wallBg: "rgba(2,6,23,0.72)",
    robotShadowIdle:
      "0 8px 16px rgba(2,6,23,0.6), inset 0 -3px 0 rgba(99,102,241,0.4)",
    decor: { starfield: true },
  },
  // Warm, torch-lit board — the "flashlight ON" reveal that a dark level
  // (e.g. "night") brightens into once the kid's decision code clears the
  // path, so the visuals follow the story.
  flashlight: {
    wrapperBg:
      "radial-gradient(ellipse at 50% 12%, #FEF9C3 0%, #FDE68A 50%, #FBBF24 100%)",
    frameBg: "linear-gradient(180deg, #FEF3C7 0%, #FBBF24 100%)",
    frameBorder: "6px solid white",
    cellBg: "rgba(255,255,255,0.85)",
    cellDots: "radial-gradient(rgba(180,83,9,0.26) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(180,83,9,0.12)",
    wallBg: "rgba(120,113,108,0.55)",
    robotShadowIdle:
      "0 8px 16px rgba(120,53,15,0.30), inset 0 -3px 0 rgba(245,158,11,0.32)",
  },
  party: {
    wrapperBg:
      "radial-gradient(ellipse at 50% 0%, #FCE7F3 0%, #FBCFE8 50%, #DDD6FE 100%)",
    frameBg: "linear-gradient(180deg, #FCE7F3 0%, #DDD6FE 100%)",
    frameBorder: "6px solid white",
    cellBg: "rgba(255,255,255,0.78)",
    cellDots: "radial-gradient(rgba(236,72,153,0.25) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(219,39,119,0.10)",
    wallBg: "rgba(168,85,247,0.45)",
    robotShadowIdle:
      "0 8px 16px rgba(112,26,117,0.25), inset 0 -3px 0 rgba(236,72,153,0.25)",
  },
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
    const collectibles = useMemo(() => config.collectibles ?? [], [config.collectibles]);
    const robotEmoji = config.robotEmoji ?? "🤖";
    const targetEmoji = config.targetEmoji ?? "🏠";
    const wallEmoji = config.wallEmoji ?? "🧱";
    // Theme palette — drives the wrapper bg, frame fill, cell look and
    // ambient decorations. Looked up by name from the THEMES map; unknown
    // names fall back to the default garden board. `space` stays a derived
    // boolean because the launch level's asteroid SPIN is a mechanic, not
    // just a skin. (Theme is resolved below, after the run-`flash` state, so
    // the optional `solvedTheme` reveal can react to an in-run win.)
    const baseTheme: ThemeName = (config.theme as ThemeName) ?? "garden";

    // FIXED-SIZE STAGE: the white frame is always the same square box
    // regardless of grid dimensions. Only the cell density inside changes
    // — a 4x4 shows big cells, a 6x5 shows smaller cells, but the box (and
    // therefore the whole sidebar's stage height) never moves. `--cell` is
    // the square cell edge: the largest that fits BOTH the columns and rows
    // inside the frame. 92 (not 100) leaves room for gaps + padding slack.
    const cell = `min(${(92 / gridSize.cols).toFixed(2)}cqw, ${(92 / gridSize.rows).toFixed(2)}cqh)`;
    // Glyphs are a fraction of the cell — clean and proportional at any
    // density. Target/part slightly bigger than the robot so goals pop.
    const robotGlyph = `calc(${cell} * 0.6)`;
    const targetGlyph = `calc(${cell} * 0.68)`;
    const wallGlyph = `calc(${cell} * 0.58)`;

    const movingObstacles = useMemo(() => config.movingObstacles ?? [], [config.movingObstacles]);

    const [pos, setPos] = useState(startPos);
    const [flash, setFlash] = useState<"none" | "bonk" | "win">("none");
    // Which collectible cells have been picked up this run, as "x,y" keys.
    const [collected, setCollected] = useState<Set<string>>(new Set());

    // ── Fog of war ────────────────────────────────────────────────────
    const fogOfWar = config.fogOfWar ?? false;
    const visionRadius = config.visionRadius ?? 1;
    // Cells Robo has lit at some point this run — they stay revealed (a
    // trail behind him) so the dark maze never feels disorienting. Reset
    // with the rest of the run state below.
    const [litCells, setLitCells] = useState<Set<string>>(new Set());

    // The level is "finished" when it's been marked solved (persists across
    // visits) OR the program reached the goal this run (flash === "win").
    // Drives BOTH the theme reveal and the full fog lift for the finale.
    const finished = solved || flash === "win";

    // Resolve the theme. An optional `solvedTheme` takes over once the level
    // is finished — so a dark "flashlight off" board lights up the instant
    // the path is cleared, and stays lit on later visits. Undefined → never
    // changes.
    const themeName: ThemeName =
      finished && config.solvedTheme ? config.solvedTheme : baseTheme;
    const TH = THEMES[themeName] ?? THEMES.garden;
    const space = themeName === "space";

    // ── Robo micro-animations state ───────────────────────────────────
    // Wired further down (after collectiblesRef is declared) — we just
    // declare the state hooks here in their natural place.
    const [moveDir, setMoveDir] = useState<"up" | "down" | "left" | "right" | null>(null);
    const [stepping, setStepping] = useState(false);
    const [picking, setPicking] = useState(false);
    // Lockstep timer for moving asteroids — one step per rocket move.
    const [tick, setTick] = useState(0);
    // Set true when the rocket lands on a moving asteroid: the run failed,
    // show the "try again" overlay and getResult() returns lose.
    const [crashed, setCrashed] = useState(false);
    // Auto-dismiss the Crashed! overlay after 2s. On a timing-only step
    // (launch dodge) the blocks themselves are usually correct — the kid
    // just needs to re-hit Play with the same code. Holding the modal
    // until they manually tap Reset slows the loop unnecessarily.
    useEffect(() => {
      if (!crashed) return;
      const t = setTimeout(() => setCrashed(false), 2000);
      return () => clearTimeout(t);
    }, [crashed]);
    // Track latest position in a ref so the worker callback (which never
    // re-binds after the first run) reads fresh state without re-renders.
    const posRef = useRef(startPos);
    const targetRef = useRef(targetPos);
    const obstaclesRef = useRef(obstacles);
    const collectiblesRef = useRef(collectibles);
    const collectedRef = useRef<Set<string>>(new Set());
    const movingRef = useRef(movingObstacles);

    // ── Robo micro-animations driver ──────────────────────────────────
    // Tracks the previous cell so we can tell which way Robo just stepped
    // and lean the sprite that direction. Triggers a brief 'stepping'
    // pulse on every position change so Robo bounces between cells
    // instead of teleporting, and a 'picking' sparkle when he lands on a
    // collectible the same tick it gets grabbed.
    const prevPosRef = useRef(pos);
    useEffect(() => {
      const prev = prevPosRef.current;
      if (prev.x === pos.x && prev.y === pos.y) return;
      const dir: "up" | "down" | "left" | "right" =
        pos.y < prev.y ? "up"
        : pos.y > prev.y ? "down"
        : pos.x < prev.x ? "left"
        : "right";
      setMoveDir(dir);
      setStepping(true);
      const key = `${pos.x},${pos.y}`;
      if (
        collected.has(key) &&
        collectiblesRef.current.some((c) => c.x === pos.x && c.y === pos.y)
      ) {
        setPicking(true);
        window.setTimeout(() => setPicking(false), 520);
      }
      prevPosRef.current = pos;
      const t = window.setTimeout(() => setStepping(false), 260);
      return () => window.clearTimeout(t);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pos.x, pos.y]);
    // Reset on stage re-init (new project / new task).
    useEffect(() => {
      prevPosRef.current = startPos;
      setMoveDir(null);
      setStepping(false);
      setPicking(false);
    }, [startPos.x, startPos.y]);

    const tickRef = useRef(0);
    const crashedRef = useRef(false);
    const gridRef = useRef(gridSize);
    const atTargetRef = useRef(false);

    // Where each moving asteroid sits at a given tick.
    const movingCellsAt = (t: number) =>
      movingRef.current.map((m) => m.path[t % m.path.length]);

    useEffect(() => {
      posRef.current = startPos;
      targetRef.current = targetPos;
      obstaclesRef.current = obstacles;
      collectiblesRef.current = collectibles;
      movingRef.current = movingObstacles;
      gridRef.current = gridSize;
      atTargetRef.current = false;
      collectedRef.current = new Set();
      tickRef.current = 0;
      crashedRef.current = false;
      setCollected(new Set());
      setTick(0);
      setCrashed(false);
      setPos(startPos);
      setFlash("none");
      setLitCells(new Set());
    }, [startPos, targetPos, obstacles, collectibles, movingObstacles, gridSize]);

    // As Robo moves, light (and permanently reveal) every cell within
    // visionRadius of his current position. Only runs when fog is on.
    useEffect(() => {
      if (!fogOfWar) return;
      setLitCells((prev) => {
        const next = new Set(prev);
        for (let dy = -visionRadius; dy <= visionRadius; dy++) {
          for (let dx = -visionRadius; dx <= visionRadius; dx++) {
            if (Math.abs(dx) + Math.abs(dy) > visionRadius) continue;
            next.add(`${pos.x + dx},${pos.y + dy}`);
          }
        }
        return next;
      });
    }, [pos, fogOfWar, visionRadius]);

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
        // Once crashed into a moving asteroid, the run is over — ignore the
        // rest of the program so the kid clearly sees the crash + retries.
        if (crashedRef.current) return;
        const cur = posRef.current;
        let nx = cur.x, ny = cur.y;
        if (direction === "up") ny -= 1;
        else if (direction === "down") ny += 1;
        else if (direction === "left") nx -= 1;
        else if (direction === "right") nx += 1;

        if (!isInBounds(nx, ny) || isWall(nx, ny)) {
          setFlash("bonk");
          // On crashOnWall levels, a wall hit ends the run: mark crashed so
          // the rest of the program is ignored (no bonk-then-finish) and
          // getResult() returns "lose" → the kid is asked to try again.
          if (config.crashOnWall) {
            crashedRef.current = true;
            setCrashed(true);
            await sleep(STEP_MS);
            return;
          }
          await sleep(STEP_MS);
          setFlash("none");
          return;
        }
        posRef.current = { x: nx, y: ny };
        setPos({ x: nx, y: ny });

        // Crash if the rocket flew INTO an asteroid's current cell. The
        // asteroid moves on its OWN clock (the interval below) — it is NOT
        // advanced by the rocket's moves, so it never travels in lockstep
        // alongside the rocket. This only catches the rocket-into-asteroid
        // case; the interval catches asteroid-into-rocket.
        if (movingRef.current.length > 0) {
          const hit = movingCellsAt(tickRef.current).some(
            (c) => c && c.x === nx && c.y === ny,
          );
          if (hit) {
            crashedRef.current = true;
            setCrashed(true);
            setFlash("bonk");
            await sleep(STEP_MS);
            return;
          }
        }

        // Collect a part if the robot stepped onto a collectible cell.
        const key = `${nx},${ny}`;
        const isPart = collectiblesRef.current.some((c) => c.x === nx && c.y === ny);
        if (isPart && !collectedRef.current.has(key)) {
          const next = new Set(collectedRef.current);
          next.add(key);
          collectedRef.current = next;
          setCollected(next);
          playPaintSfx();
        }
        if (nx === targetRef.current.x && ny === targetRef.current.y) {
          atTargetRef.current = true;
        }
        await sleep(STEP_MS);
      },
      // True the moment the robot stands on the target with every part
      // collected (and hasn't crashed). The worker checks this after each
      // move and halts the program, so a loop never grinds on past the win.
      isSolved: () =>
        atTargetRef.current &&
        collectedRef.current.size >= collectiblesRef.current.length &&
        !crashedRef.current,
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
        collectedRef.current = new Set();
        tickRef.current = 0;
        crashedRef.current = false;
        setCollected(new Set());
        setTick(0);
        setCrashed(false);
        setPos(startPos);
        setFlash("none");
      },
      getResult() {
        // Crashing into a moving asteroid = lose (try again), even if the
        // rocket technically reached home. Otherwise win requires the
        // target AND every collectible part.
        if (crashedRef.current) return "lose";
        const total = collectiblesRef.current.length;
        const gotAll = collectedRef.current.size >= total;
        return atTargetRef.current && gotAll ? "win" : "lose";
      },
    }), [startPos]); // handlers captures refs, safe to omit

    // Trigger the win flash only when the robot reaches the target AND all
    // parts are collected (and didn't crash) — landing home with parts still
    // on the grid, or after a crash, is not a win.
    useEffect(() => {
      if (crashed) return;
      const onTarget = pos.x === targetPos.x && pos.y === targetPos.y;
      const gotAll = collected.size >= collectibles.length;
      if (onTarget && gotAll) {
        setFlash("win");
      }
    }, [pos, targetPos, collected, collectibles.length, crashed]);

    // Moving asteroids pace on their OWN real-time clock — one cell every
    // ASTEROID_MS, independent of the rocket's moves. This is what makes it
    // a timing mission: the kid watches the asteroid travel and crosses
    // when it's clear. If the asteroid paces INTO the rocket's cell, crash.
    useEffect(() => {
      if (movingObstacles.length === 0) return;
      const ASTEROID_MS = 640;
      const id = window.setInterval(() => {
        if (crashedRef.current) return;
        const next = tickRef.current + 1;
        tickRef.current = next;
        setTick(next);
        const r = posRef.current;
        const hit = movingCellsAt(next).some((c) => c && c.x === r.x && c.y === r.y);
        if (hit) {
          crashedRef.current = true;
          setCrashed(true);
          setFlash("bonk");
        }
      }, ASTEROID_MS);
      return () => window.clearInterval(id);
      // Restart the pacer whenever the level config changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [movingObstacles, gridSize, startPos]);

    // Current moving-asteroid cells for THIS render (drives the visual).
    const movingCells = movingObstacles.map((m) => m.path[tick % m.path.length]);

    return (
      <div
        className="h-full w-full flex items-center justify-center p-3 overflow-hidden"
        style={{
          background: TH.wrapperBg,
          // Container queries — lets the frame below compute its size
          // against the actual available space (cqw / cqh), not its
          // intrinsic content. Fixes the "tiny 150px maze in a huge
          // sidebar" bug: aspect-ratio alone gives a div with no size.
          containerType: "size",
        }}
      >
        {/* The maze frame — ALWAYS a fixed square that fills the panel.
         *  aspect-ratio is locked to 1/1 (not the grid's), so the white box
         *  is identical on every step. containerType:size makes it the
         *  reference for the cells' `--cell` sizing below. */}
        <div
          className="relative rounded-[28px] p-3 sm:p-4 flex items-center justify-center"
          style={{
            background: TH.frameBg,
            border: TH.frameBorder,
            aspectRatio: "1 / 1",
            width: "min(100cqw, 100cqh)",
            height: "auto",
            containerType: "size",
            boxShadow: solved
              ? "0 0 0 4px rgba(34,197,94,0.55), 0 20px 40px rgba(30,58,138,0.25), 0 8px 16px rgba(30,58,138,0.18)"
              : "0 20px 40px rgba(30,58,138,0.25), 0 8px 16px rgba(30,58,138,0.18)",
          }}
        >
          {/* Themed ambient decoration: a dotted starfield wash on the dark
           *  themes (space, night). Lives in its OWN clipped layer (rounded
           *  + overflow-hidden) so the frame itself can stay un-clipped —
           *  otherwise the "Solved"/"Parts" badges, which sit at negative
           *  offsets outside the box, get cut off. */}
          {TH.decor?.starfield && (
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ borderRadius: 22 }}
            >
              <div
                className="absolute inset-0"
                style={{ backgroundImage: STARFIELD, opacity: 0.7 }}
              />
            </div>
          )}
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
          {/* Parts tracker — floats above the grid's top-left when the
           *  level has collectibles. Shows each part as a chip that lights
           *  up when picked up, so the kid sees "2 of 3 parts" at a glance
           *  and knows they still have one to grab. */}
          {collectibles.length > 0 && (
            <div
              className="absolute -top-3 left-3 z-30 flex items-center gap-1.5 px-2.5 py-1 rounded-full pointer-events-none"
              style={{
                background: "white",
                boxShadow: "0 6px 14px rgba(30,58,138,0.25), 0 0 0 2px #BFDBFE",
              }}
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wide" style={{ color: "#1E3A8A" }}>
                Parts
              </span>
              {collectibles.map((c, ci) => {
                const got = collected.has(`${c.x},${c.y}`);
                return (
                  <span
                    key={ci}
                    className="text-[13px] leading-none transition-all"
                    style={{
                      filter: got ? "none" : "grayscale(1) opacity(0.4)",
                      transform: got ? "scale(1.1)" : "scale(0.9)",
                    }}
                    aria-hidden
                  >
                    {c.emoji ?? "⭐"}
                  </span>
                );
              })}
            </div>
          )}
          <div
            className="grid gap-1.5"
            style={{
              // Fixed square cells, centered in the fixed square frame. A
              // sparse grid (4x4) → big cells; a dense one (6x5) → smaller
              // cells; the frame itself never resizes.
              gridTemplateColumns: `repeat(${gridSize.cols}, ${cell})`,
              gridTemplateRows: `repeat(${gridSize.rows}, ${cell})`,
              placeContent: "center",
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
                const part = collectibles.find((c) => c.x === x && c.y === y);
                const partGot = part ? collected.has(`${x},${y}`) : false;
                // A moving asteroid currently parked on this cell.
                const movingHere = movingCells.find((c) => c && c.x === x && c.y === y);
                const movingEmoji = movingHere
                  ? movingObstacles.find((m) => m.path.some((p) => p.x === movingHere.x && p.y === movingHere.y))?.emoji ?? "☄️"
                  : null;
                // Fog: a cell is LIT if fog is off, the level is finished
                // (the whole board lights up for the finale), it's within
                // Robo's flashlight radius, or Robo already revealed it this
                // run. Un-lit cells render dark and hide whatever's on them.
                // The target still shows a faint BEACON when far, so the kid
                // always knows which way home is.
                const litNow =
                  !fogOfWar ||
                  finished ||
                  Math.abs(x - pos.x) + Math.abs(y - pos.y) <= visionRadius ||
                  litCells.has(`${x},${y}`);
                const dark = fogOfWar && !litNow;
                const beacon = dark && isTarget;
                return (
                  <div
                    key={i}
                    className="rounded-2xl flex items-center justify-center relative"
                    style={{
                      background: dark ? "rgba(8,11,24,0.92)" : wall ? TH.wallBg : TH.cellBg,
                      // Subtle dot pattern inside each empty cell so the
                      // grid reads as a tactile board, not a flat wash.
                      backgroundImage: dark || wall ? "none" : TH.cellDots,
                      backgroundSize: "8px 8px",
                      boxShadow: dark
                        ? "inset 0 0 14px rgba(0,0,0,0.7)"
                        : wall
                        ? "inset 0 -3px 0 rgba(0,0,0,0.22), inset 0 2px 0 rgba(255,255,255,0.18)"
                        : TH.cellShadow,
                      transition: "background 260ms ease",
                    }}
                  >
                    {/* In the dark, a warm halo behind the goal so the hut
                     *  reads as a lit beacon you're heading toward. */}
                    {beacon && (
                      <span
                        aria-hidden
                        className="absolute inset-0 flex items-center justify-center"
                        style={{ pointerEvents: "none" }}
                      >
                        <span
                          style={{
                            width: "78%",
                            height: "78%",
                            borderRadius: "50%",
                            background:
                              "radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(251,191,36,0) 70%)",
                            animation: "maze-part-pulse 1.8s ease-in-out infinite",
                          }}
                        />
                      </span>
                    )}
                    {wall && !dark && (
                      <span
                        aria-hidden
                        // In space, the asteroid obstacles SPIN + bob so the
                        // grid feels alive and exciting — movement without
                        // breaking the plannable puzzle.
                        className={space ? "maze-asteroid" : ""}
                        style={{
                          fontSize: wallGlyph,
                          lineHeight: 1,
                          display: "inline-block",
                          filter:
                            "drop-shadow(0 2px 4px rgba(0,0,0,0.4))",
                        }}
                      >
                        {wallEmoji}
                      </span>
                    )}
                    {/* Moving asteroid currently on this cell — spins, and a
                     *  glow ring telegraphs the danger. It hops one cell per
                     *  rocket move (lockstep), so the kid can time around it. */}
                    {movingEmoji && !isRobot && !dark && (
                      <span
                        aria-hidden
                        className="maze-asteroid flex items-center justify-center rounded-full"
                        style={{
                          fontSize: wallGlyph,
                          lineHeight: 1,
                          width: "92%",
                          height: "92%",
                          background:
                            "radial-gradient(circle, rgba(248,113,113,0.35) 0%, rgba(248,113,113,0) 68%)",
                          filter: "drop-shadow(0 2px 5px rgba(0,0,0,0.5))",
                        }}
                      >
                        {movingEmoji}
                      </span>
                    )}
                    {/* The goal is ALWAYS visible — even in the dark — so the
                     *  kid always knows where home is. Only the WALLS are
                     *  hidden by fog. In the dark it gets a warm glow to pop. */}
                    {isTarget && !isRobot && (
                      <span
                        aria-hidden
                        className="relative"
                        style={{
                          fontSize: targetGlyph,
                          lineHeight: 1,
                          filter: dark
                            ? "drop-shadow(0 0 8px rgba(251,191,36,0.7))"
                            : "drop-shadow(0 4px 8px rgba(30,58,138,0.35))",
                        }}
                      >
                        {targetEmoji}
                      </span>
                    )}
                    {/* Collectible part — pulsing glow ring while on the
                     *  grid; vanishes once the robot picks it up. */}
                    {part && !partGot && !isRobot && !dark && (
                      <span
                        aria-hidden
                        className="flex items-center justify-center rounded-full"
                        style={{
                          fontSize: targetGlyph,
                          lineHeight: 1,
                          background:
                            "radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(251,191,36,0) 68%)",
                          filter:
                            "drop-shadow(0 3px 6px rgba(180,83,9,0.4))",
                          animation: "maze-part-pulse 1.6s ease-in-out infinite",
                        }}
                      >
                        {part.emoji ?? "⭐"}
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
                                : TH.robotShadowIdle,
                          transition: "box-shadow 200ms ease",
                          // Micro-animation classes:
                          //   robo-breathe — always-on gentle idle pulse so
                          //     Robo doesn't feel dead between moves.
                          //   robo-step-* — direction-aware step bounce
                          //     (different keyframe per direction so Robo
                          //     leans the way he's going).
                          //   robo-win — celebratory hop on solve.
                          //   robo-bonk — shake on wall hit.
                          animation: flash === "win"
                            ? "robo-win 700ms cubic-bezier(.34,1.56,.64,1)"
                            : flash === "bonk"
                              ? "robo-bonk 280ms ease-in-out"
                              : stepping && moveDir
                                ? `robo-step-${moveDir} 260ms cubic-bezier(.34,1.56,.64,1)`
                                : "robo-breathe 2.4s ease-in-out infinite",
                        }}
                      >
                        <span aria-hidden>{robotEmoji}</span>
                        {picking && (
                          <span
                            aria-hidden
                            className="absolute pointer-events-none"
                            style={{
                              fontSize: `calc(${robotGlyph} * 0.7)`,
                              animation: "robo-sparkle 520ms ease-out forwards",
                            }}
                          >
                            ✨
                          </span>
                        )}
                        {stepping && moveDir && (
                          <span
                            aria-hidden
                            className="absolute pointer-events-none"
                            style={{
                              left: "50%",
                              bottom: "-12%",
                              transform: "translateX(-50%)",
                              fontSize: `calc(${robotGlyph} * 0.45)`,
                              opacity: 0,
                              animation: "robo-dust 260ms ease-out forwards",
                            }}
                          >
                            💨
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              },
            )}
          </div>

          {/* "Crashed — try again" overlay. Shows when the rocket flew into a
           *  moving asteroid: the run failed, retime your moves + re-run. */}
          {crashed && (
            <div
              className="absolute inset-0 z-40 flex items-center justify-center rounded-[22px] animate-fade-in"
              style={{ background: "rgba(2,6,23,0.55)", backdropFilter: "blur(2px)" }}
            >
              <div
                className="px-5 py-3 rounded-2xl text-center animate-fab-pop"
                style={{
                  background: "linear-gradient(135deg, #ef4444, #f97316)",
                  color: "white",
                  boxShadow: "0 12px 28px rgba(239,68,68,0.55)",
                }}
              >
                <div className="text-[28px] leading-none mb-1" aria-hidden>💥</div>
                <div className="text-[15px] font-extrabold">Crashed!</div>
                <div className="text-[12px] font-bold opacity-90">Try again</div>
              </div>
            </div>
          )}
        </div>

        {/* Keyframes — co-located so the stage is self-contained. */}
        <style>{`
          @keyframes maze-part-pulse {
            0%, 100% { transform: scale(0.96); }
            50%      { transform: scale(1.12); }
          }
          /* Spinning + bobbing asteroid obstacles (space theme). Each cell's
             asteroid gets a slightly offset feel via the bob. */
          @keyframes maze-asteroid {
            0%   { transform: rotate(0deg) translateY(0); }
            50%  { transform: rotate(180deg) translateY(-8%); }
            100% { transform: rotate(360deg) translateY(0); }
          }
          .maze-asteroid { animation: maze-asteroid 6s linear infinite; }
          /* Robo micro-animations — give the character a heartbeat.
             - breathe: always-on idle pulse, so he feels alive between
               moves instead of frozen.
             - step-<dir>: cell-to-cell bounce. Each direction leans the
               sprite that way mid-flight so movement reads as intent
               instead of teleport.
             - dust: a tiny puff that fades upward from Robo's heel on
               each step. Sells the 'stepping' feel.
             - win: solve-state hop with a slight rotate for joy.
             - bonk: collision shake — kids feel the impact.
             - sparkle: pickup glow when Robo lands on a part. */
          @keyframes robo-breathe {
            0%, 100% { transform: scale(1) translateY(0); }
            50%      { transform: scale(1.10) translateY(-4%); }
          }
          @keyframes robo-step-up {
            0%   { transform: translateY(0) rotate(0deg) scale(1); }
            40%  { transform: translateY(-8%) rotate(-3deg) scale(1.05); }
            100% { transform: translateY(0) rotate(0deg) scale(1); }
          }
          @keyframes robo-step-down {
            0%   { transform: translateY(0) rotate(0deg) scale(1); }
            40%  { transform: translateY(4%) rotate(3deg) scale(0.98); }
            100% { transform: translateY(0) rotate(0deg) scale(1); }
          }
          @keyframes robo-step-left {
            0%   { transform: translateX(0) rotate(0deg) scale(1); }
            40%  { transform: translateX(-6%) rotate(-6deg) scale(1.03); }
            100% { transform: translateX(0) rotate(0deg) scale(1); }
          }
          @keyframes robo-step-right {
            0%   { transform: translateX(0) rotate(0deg) scale(1); }
            40%  { transform: translateX(6%) rotate(6deg) scale(1.03); }
            100% { transform: translateX(0) rotate(0deg) scale(1); }
          }
          @keyframes robo-dust {
            0%   { opacity: 0; transform: translate(-50%, 0) scale(0.4); }
            30%  { opacity: 0.7; }
            100% { opacity: 0; transform: translate(-50%, 120%) scale(1.2); }
          }
          @keyframes robo-win {
            0%   { transform: translateY(0) rotate(0deg) scale(1); }
            30%  { transform: translateY(-22%) rotate(-12deg) scale(1.1); }
            60%  { transform: translateY(-12%) rotate(10deg) scale(1.08); }
            100% { transform: translateY(0) rotate(0deg) scale(1); }
          }
          @keyframes robo-bonk {
            0%, 100% { transform: translateX(0); }
            20%      { transform: translateX(-5%) rotate(-2deg); }
            40%      { transform: translateX(5%) rotate(2deg); }
            60%      { transform: translateX(-4%) rotate(-2deg); }
            80%      { transform: translateX(3%) rotate(1deg); }
          }
          @keyframes robo-sparkle {
            0%   { opacity: 0; transform: scale(0.5) rotate(0deg); }
            30%  { opacity: 1; transform: scale(1.4) rotate(45deg); }
            100% { opacity: 0; transform: scale(0.8) rotate(180deg); }
          }
        `}</style>
      </div>
    );
  },
);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
