import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { StageHandlers } from "../worker";
import type { YardPoint } from "@/lib/doodle/yard";
import SceneBackdrop from "./SceneBackdrop";

// Win-burst particle vectors, eight emoji radiating from the hero the instant
// the goal is reached. The universal, art-friendly "YOU DID IT!" cue (replaces
// the green ring on art boards and adds extra joy on emoji boards).
const WIN_BURST: { e: string; x: string; y: string }[] = [
  { e: "✨", x: "0px",   y: "-62px" },
  { e: "⭐", x: "44px",  y: "-44px" },
  { e: "🎉", x: "62px",  y: "0px" },
  { e: "✨", x: "44px",  y: "44px" },
  { e: "⭐", x: "0px",   y: "62px" },
  { e: "🎉", x: "-44px", y: "44px" },
  { e: "✨", x: "-62px", y: "0px" },
  { e: "⭐", x: "-44px", y: "-44px" },
];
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

/** Wraps the maze board in the dressed SceneBackdrop scene (full-bleed floor +
 *  props + framed playfield) ONLY for tasks that ship the PiB art set; every
 *  other lesson/theme passes straight through unchanged. Module-scope so its
 *  identity is stable (no remount). */
function MaybeScene({ dressed, cols, rows, theme, maxCell, children }: {
  dressed: boolean; cols: number; rows: number; theme: string; maxCell?: number; children: ReactNode;
}) {
  if (!dressed) return <>{children}</>;
  return (
    <SceneBackdrop cols={cols} rows={rows} theme={theme as never} assetBase="/tiny/assets" minCell={theme === "leaf-wall" || theme === "stone-stairs" ? 30 : undefined} maxCell={maxCell}>
      {children}
    </SceneBackdrop>
  );
}

export type MazeConfig = {
  /** Grid columns (x) and rows (y). */
  gridSize: { cols: number; rows: number };
  /** Robot starting position (0-indexed, top-left origin). */
  startPos: { x: number; y: number };
  /** The home tile the robot must reach. */
  targetPos: { x: number; y: number };
  /** Wall tiles the robot cannot step on. */
  /** Wall/hurdle cells. Optional per-obstacle `asset` (a pib-* sprite) or
   *  `emoji` lets one board mix real furniture so a carved path reads clearly;
   *  each falls back to the board-wide `assets.wall` / `wallEmoji`. */
  obstacles?: { x: number; y: number; emoji?: string; asset?: string }[];
  /** Collectible parts scattered on the grid. The robot must pass OVER
   *  every one (and reach the target) to win. This is the spaceship-parts
   *  mechanic: each level the kid plans a path that picks up the scattered
   *  rocket pieces before reaching home/the launchpad. Empty/undefined =
   *  no collectibles (early teaching levels). */
  collectibles?: { x: number; y: number; emoji?: string }[];
  /** MOVING obstacles, asteroids that travel along a path, one cell per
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
  /** Label for the collectible badge (default "Parts"). Set to "Crumbs" etc.
   *  When set, the badge also shows the running COUNT as a number, the visible
   *  "variable" for L6 (a count that climbs as Tiny gathers). */
  counterLabel?: string;
  /** When true, running INTO a wall (or off the grid) crashes the run ,
   *  Robo flashes red, the program halts, and getResult() returns "lose"
   *  ("try again"). Default (false) is the gentle behaviour: a bonk just
   *  skips that one move and the program keeps going. Turn this on for
   *  levels where avoiding the wall IS the puzzle, e.g. the "look before
   *  you leap" / if-path-clear level, where a free crash defeats the
   *  lesson. */
  crashOnWall?: boolean;
  /** EXACT-solution mode: run the WHOLE program and win only if the robot ENDS
   *  on the target (don't stop at first touch), so extra/overshoot blocks fail. */
  runToEnd?: boolean;
  /** Dressed-scene max cell size (px). Lets a SMALL-grid board (e.g. a 3x3
   *  intro) render BIGGER cells so it doesn't look tiny next to a denser board.
   *  Only affects dressed boards that set it; default (undefined) = SceneBackdrop's
   *  own default, so every other lesson is byte-for-byte unchanged. */
  maxCell?: number;
  /** FOG OF WAR, the "flashlight in the dark" mechanic. When true, the kid
   *  can only SEE tiles within `visionRadius` of Robo (plus a faint beacon on
   *  the goal). Walls ahead are hidden, so the maze can't be pre-read and
   *  hardcoded, the ONLY program that can win is the general
   *  `if path clear → move`. This is what makes the Decisions concept
   *  actually necessary. Tiles Robo has already lit stay revealed (a trail),
   *  so it never feels disorienting. Default (false/undefined) = the whole
   *  board is visible, exactly as before. */
  fogOfWar?: boolean;
  /** How many tiles around Robo are lit when `fogOfWar` is on. Default 1 ,
   *  Robo sees exactly the cells `if path clear` can sense ("you see as far
   *  as you can check"). Manhattan distance. */
  visionRadius?: number;
  /** STEALTH (L5 "sneak past the cat"), a guard cat whose gaze swings on a
   *  fixed rhythm. `pattern` is the gaze sequence, cycled beat-by-beat: each
   *  Tiny action (move OR `hold still`) advances one beat, and each read of
   *  the `cat is looking` sensor reports the CURRENT beat. Calling `move`
   *  while the current beat is `true` (eyes open) = CAUGHT (crash → lose).
   *  The winning program is therefore `if cat looking → hold still, else →
   *  move`, it works for ANY rhythm, which is the whole point of a
   *  conditional. A naive `repeat [move]` gets caught on the first open beat.
   *  Undefined = a normal (non-stealth) maze. */
  stealth?: {
    /** Where the guard cat sits (visual + the eye indicator anchors here).
     *  `asset` = eyes-open sprite, `assetShut` = eyes-shut sprite (falls back
     *  to `asset`, then the emoji). */
    guard: { x: number; y: number; emoji?: string; asset?: string; assetShut?: string;
      /** Cushion/bed sprite rendered under the guard (the cat's spot). */
      bed?: string };
    /** Gaze rhythm, cycled: true = eyes open (looking), false = eyes shut
     *  (safe). e.g. [false,false,true] = looks every 3rd beat. Optional when
     *  `random` is set. */
    pattern?: boolean[];
    /** When true, a FRESH random gaze schedule is rolled every run (each beat
     *  true with probability `lookProbability`) so a hardcoded move/hold
     *  sequence can't survive, ONLY `if cat looking → hold, else → move`
     *  wins. This is what makes the conditional genuinely required. */
    random?: boolean;
    /** Chance each beat's gaze is "looking" when `random`. Default 0.5. */
    lookProbability?: number;
    /** CREAKY BOARDS, x-positions on the crossing row whose floorboard squeaks.
     *  Stepping ONTO one wakes the cat (caught); `jump` hops over it (lands 2
     *  tiles on). The `board is creaky` sensor reports whether the tile AHEAD
     *  creaks, so the kid branches `if creaky → hop, else → move`. */
    creakyX?: number[];
    /** WEAVE STEP (the L5 finale), a 2-D staircase where one safe "step" is
     *  TWO moves (`move right`, `move up`). With this on, the gaze is sampled
     *  ONCE per turn (at the `cat looking` sensor) and BOTH moves in the else
     *  branch read that same sample, so a correct `if looking → hold, else →
     *  {right, up}` is always fair (the cat can't catch you mid-weave). The
     *  turn-gaze starts "looking", so a move before sensing (all-move, no if)
     *  is caught. Off = the default per-move gaze (straight halls). */
    weaveStep?: boolean;
  };
  /** VARIABLE (L6), when set, the home door stays LOCKED until the child's
   *  Crumbs counter (driven by the `🍞 add 1` block → changeVar) reaches this.
   *  Forces the child to actually author the value. */
  gateCount?: number;
  /** Label for the Crumbs badge (default "Crumbs"). */
  varLabel?: string;
  /** Visual setting for the board. Each value re-skins the frame, wrapper,
   *  cells and ambient decorations to match a story beat, same grid
   *  mechanic, different place, so a level reads as "Sparky's cave" or
   *  "Glimmer's meadow" while staying just as clear and countable.
   *  "garden" is the default kid-friendly baby-blue board. */
  theme?: ThemeName;
  /** Optional theme to switch to once the level is SOLVED (completed). Lets a
   *  level start dark (e.g. "night", flashlight off) and brighten to a lit
   *  theme once the kid's decision code clears the path, the visuals follow
   *  the story. Backward compatible: undefined → theme never changes. */
  solvedTheme?: ThemeName;
  /** DRAW mode, when true, every tile the robot steps on stays coloured (a
   *  pen trail), so the same move blocks become a "draw a shape" mechanic
   *  instead of just navigation. Off (default) = normal maze, no trail. */
  trail?: boolean;
  /** Artist DRAW puzzle, the set of tiles that make up the target shape to
   *  trace. The shape is shown faintly; the level is SOLVED when every one of
   *  these tiles has been drawn (stepped on). Implies a pen trail. */
  drawTarget?: { x: number; y: number }[];
  /** Free-draw (the "create your own" artifact), no target shape; SOLVED once
   *  the kid has drawn at least a few tiles. Implies a pen trail. */
  drawFree?: boolean;
  /** When true, the level is only solved once a Call for Pib has run (plus the
   *  normal target). Makes the Call step actually require a Call. */
  requireCall?: boolean;
  /** Where Pib waits on the board (so "Call for Pib" has a visible target).
   *  Rendered as 🐦; perks up when a Call runs. */
  pibPos?: { x: number; y: number };
  /** A non-interactive story landmark on a cell (e.g. the sleeping cat at the
   *  foot of the stairs). Rendered LARGE with a 💤; not a wall, not walkable
   *  logic, purely the scene's stakes made visible on the board. */
  landmark?: { x: number; y: number; emoji: string; asset?: string };
  /** Optional real-art PNG sprites that REPLACE the emoji/colour for this
   *  level: `floor` tile, `wall` tile, `robot` (Tiny), `target` (goal). Each is
   *  graceful, a missing file falls back to the emoji/themed colour. */
  assets?: { floor?: string; wall?: string; robot?: string; target?: string; floorBg?: string; pib?: string; robotSheet?: string; part?: string;
    /** A single painted SCENE image drawn as one cover background behind the
     *  whole board (NOT a per-cell tile). Cells go transparent with a subtle
     *  grid outline so the scene shows through and the robot walks ON it. */
    sceneBg?: string;
    /** Render robotSheet/robot with crisp auto scaling instead of the
     *  default nearest-neighbour pixelated. Set true ONLY for smooth vector
     *  sprite sheets (e.g. robo-junior); leave unset for true pixel-art sheets
     *  (Tiny's 32px mouse) so their intended chunky look is preserved. */
    smoothSprite?: boolean };
  /** Light up the walkable route as a glowing golden SIGNAL trail (the module's
   *  light motif) so the path is shown by light, not by step/obstacle icons.
   *  Pair with `wallEmoji:""` so the walls recede to plain blocks. */
  signalPath?: boolean;
};

export type ThemeName =
  | "garden"
  | "forest"
  | "meadow"
  | "cave"
  | "night"
  | "space"
  | "flashlight"
  | "party"
  | "cliff"
  | "kitchen"
  | "garden-night"
  | "livingroom"
  | "livingroom-night"
  | "bookshelf"
  | "leaf-wall"
  | "stone-stairs"
  | "rooftop";

type ThemeStyle = {
  wrapperBg: string;
  frameBg: string;
  frameBorder: string;
  cellBg: string;
  /** Optional SECOND tile colour. When set, empty cells render as a
   *  checkerboard (cellBg / cellBgAlt by (x+y) parity) so the board reads
   *  like a game floor, not a flat wash. Themes without it are unchanged. */
  cellBgAlt?: string;
  cellDots: string;
  cellShadow: string;
  wallBg: string;
  robotShadowIdle: string;
  /** Ambient background dressing rendered in a clipped layer behind the
   *  grid. `starfield` paints the dotted star wash (dark themes). Emoji
   *  floaters were trialled here but removed, they cluttered the board;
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
    wrapperBg: "linear-gradient(180deg, rgba(54,69,106,0.5) 0%, rgba(35,47,80,0.5) 100%)",
    frameBg: "linear-gradient(180deg, #2c3a5c 0%, #1c2848 100%)",
    frameBorder: "6px solid rgba(165,180,210,0.65)",
    cellBg: "#4d5c88",
    cellDots: "none",
    cellShadow: "inset 0 -2px 0 rgba(0,0,0,0.28)",
    wallBg: "#2a3a5e",
    robotShadowIdle:
      "0 8px 16px rgba(0,0,0,0.5), inset 0 -3px 0 rgba(148,163,184,0.30)",
    decor: {},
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
  // Warm, torch-lit board, the "flashlight ON" reveal that a dark level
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
  // Vertical moonlit cliff face (the Counter Cliffs climb). The wrapper goes
  // LIGHT at the top (the summit, moonlit) → DARK at the bottom (the long drop
  // to the floor), so the board reads as height, not a flat grid. Walls are
  // warm stone LEDGES jutting from the cool rock face.
  cliff: {
    wrapperBg: "linear-gradient(180deg, #5b5478 0%, #3a3454 45%, #1a1626 100%)",
    frameBg: "linear-gradient(180deg, #3a3454 0%, #1a1626 100%)",
    frameBorder: "6px solid rgba(190,170,210,0.55)",
    cellBg: "rgba(150,140,178,0.14)",
    cellDots: "radial-gradient(rgba(205,195,225,0.16) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(0,0,0,0.32)",
    wallBg: "rgba(110,95,76,0.88)",
    robotShadowIdle:
      "0 8px 16px rgba(0,0,0,0.5), inset 0 -3px 0 rgba(190,170,210,0.30)",
  },
  // Vertical CLIMB themes (L7 leaf wall, L8 stone stairs). Dressed boards render
  // these via SceneBackdrop's climb branch (a full-bleed face-on wall you climb
  // UP); these style blocks are only the non-dressed fallback, so they reuse
  // forest/cliff looks.
  "leaf-wall": {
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
  "stone-stairs": {
    wrapperBg: "linear-gradient(180deg, #5b5478 0%, #3a3454 45%, #1a1626 100%)",
    frameBg: "linear-gradient(180deg, #3a3454 0%, #1a1626 100%)",
    frameBorder: "6px solid rgba(190,170,210,0.55)",
    cellBg: "rgba(150,140,178,0.14)",
    cellDots: "radial-gradient(rgba(205,195,225,0.16) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(0,0,0,0.32)",
    wallBg: "rgba(110,95,76,0.88)",
    robotShadowIdle:
      "0 8px 16px rgba(0,0,0,0.5), inset 0 -3px 0 rgba(190,170,210,0.30)",
  },
  // L9 "The Last Stretch", grey-slate rooftops at first light. A soft, LIGHT
  // cool morning-sky wrapper and bright cells so the slate floor + dashed grid
  // read clearly, like the other bright outdoor boards (not a dark red wash).
  rooftop: {
    wrapperBg:
      "radial-gradient(ellipse at 50% 0%, #EEF1F6 0%, #CFD7E4 58%, #B4BFD1 100%)",
    frameBg: "linear-gradient(180deg, #E4E9F1 0%, #C2CCDC 100%)",
    frameBorder: "6px solid white",
    cellBg: "rgba(255,255,255,0.78)",
    cellDots: "radial-gradient(rgba(71,85,105,0.22) 1px, transparent 1px)",
    cellShadow: "inset 0 -2px 0 rgba(51,65,85,0.10)",
    wallBg: "rgba(71,85,105,0.45)",
    robotShadowIdle:
      "0 8px 16px rgba(51,65,85,0.32), inset 0 -3px 0 rgba(100,116,139,0.25)",
  },
  // Warm moonlit kitchen floor, a CHECKERBOARD of two wood tones under cool
  // window-light, so the board reads like a cosy game floor instead of the flat
  // blue `night` grid. The food clutter (fork/mug/cookies) pops on the warm wood.
  kitchen: {
    // Soft "ceramic kitchen" palette: warm-cream room, sage-green board (the
    // tile gaps read as the board/grid lines), ivory + beige ceramic tiles,
    // muted-olive cabinet border, warm-brown depth. (Grid-lines vs board are
    // one colour in our render, the gap shows frameBg, so they're merged.)
    wrapperBg: "#FFF9EC",
    frameBg: "#BFD8C1",
    frameBorder: "6px solid #8FAF8F",
    cellBg: "#FFF9EC",
    cellBgAlt: "#E6D6B8",
    cellDots: "none",
    cellShadow: "inset 0 -2px 0 rgba(120,95,70,0.12)",
    wallBg: "#8FAF8F",
    robotShadowIdle:
      "0 8px 16px rgba(120,95,70,0.18), inset 0 -3px 0 rgba(120,95,70,0.12)",
  },
  // Moonlit forest-floor palette (L1 garden), matching the game-look mockup:
  // dark forest-night surround, a mossy-green board (the tile gaps read as the
  // board), and dark teal-green tiles. Colour only, no illustrated art.
  "garden-night": {
    wrapperBg: "radial-gradient(ellipse at 50% 0%, #1d3c2f 0%, #13302a 55%, #0d2122 100%)",
    frameBg: "#79a44d",
    frameBorder: "6px solid #6e9a45",
    cellBg: "#214a3f",
    cellDots: "none",
    cellShadow: "inset 0 -2px 0 rgba(0,0,0,0.30)",
    wallBg: "#3a4d3a",
    robotShadowIdle:
      "0 8px 16px rgba(0,0,0,0.45), inset 0 -3px 0 rgba(160,200,120,0.28)",
  },
  // Warm parquet living-room floor under cool moonlight (L3). Two oak tones
  // CHECKERBOARD as the wood planks; deep-walnut seams read as the grid lines.
  // Matches the polish of `kitchen`/`garden-night` (light, high-contrast tiles)
  //, distinct warm-wood palette so it isn't the flat blue `night` grid.
  livingroom: {
    // Value hierarchy for CLARITY (wrapperBg is the surround AND the grid-lines
    // shown through the cell gaps): medium-oak surround/grid → PALE cream tiles
    // (crisply outlined) → caramel walls. Light overall, but tiles read clearly.
    wrapperBg: "#8A6038",
    frameBg: "#C9A06A",
    frameBorder: "6px solid #A8814F",
    cellBg: "#FBF3DF",
    cellBgAlt: "#ECDAB4",
    cellDots: "none",
    cellShadow: "inset 0 -2px 0 rgba(70,46,24,0.16)",
    wallBg: "#C99257",
    robotShadowIdle:
      "0 8px 16px rgba(120,90,50,0.25), inset 0 -3px 0 rgba(220,185,140,0.28)",
  },
  // The living room after dark (L5 sneaking), same hierarchy as livingroom,
  // dimmed. Dressed boards mostly show SceneBackdrop's night scene instead.
  "livingroom-night": {
    wrapperBg: "#4C3520",
    frameBg: "#6E4F2E",
    frameBorder: "6px solid #5A3F24",
    cellBg: "#D9C8A4",
    cellBgAlt: "#C4B08A",
    cellDots: "none",
    cellShadow: "inset 0 -2px 0 rgba(40,26,14,0.22)",
    wallBg: "#8A6038",
    robotShadowIdle:
      "0 8px 16px rgba(30,22,12,0.35), inset 0 -3px 0 rgba(180,150,110,0.22)",
  },
  // A giant wooden BOOKCASE seen face-on (L3 finale). The WALLS are packed
  // colourful book spines (the 📚 emoji on a warm-shadow cell), so a dense board
  // reads as a full shelf, not bricks; the PATH is a light "climbing gap" up the
  // front so the mouse + route pop against the books.
  bookshelf: {
    // Same CLARITY hierarchy as livingroom (medium-oak surround/grid → pale
    // cream tiles → warm book-brown walls), so the steps read clearly and the
    // board isn't a low-contrast warm wash.
    wrapperBg: "#8A6038",
    frameBg: "#C9A06A",
    frameBorder: "6px solid #A8814F",
    cellBg: "#FCF6E6",
    cellBgAlt: "#EFDFBC",
    cellDots: "none",
    cellShadow: "inset 0 -2px 0 rgba(70,46,24,0.16)",
    wallBg: "#C2864A",
    robotShadowIdle:
      "0 8px 16px rgba(120,90,50,0.25), inset 0 -3px 0 rgba(160,125,80,0.22)",
  },
};

export type MazeResult = "win" | "lose" | "running" | "unforced";

export type MazeStageRef = {
  /** Stage handlers passed to AppLabRun. MazeStage only implements `move`;
   *  other handlers no-op so a movement program never accidentally errors
   *  if a stray block from another category sneaks in. */
  handlers: StageHandlers;
  /** Reset robot to start, clear flash/highlight state. */
  reset(): void;
  /** Asked by the panel after the program reports `done`, returns whether
   *  the kid wins (robot finished on the target) or loses. */
  getResult(final?: boolean): MazeResult;
  /** Optional: when getResult is not a win, the reason in the child's words
   *  (the world stage: "Your plan says 🌷 Garden. Your blocks open 🌊 Ocean."). */
  whyNot?(ctx?: YardProgramInfo): string | null;
  /** the Sorting Yard: what the panel knows about the program when it starts a run */
  programInfo?(ctx: YardProgramInfo): void;
  /** the Sorting Yard: where the last not-yet hint points in BlockLab (a block on the canvas, in the palette, or the
   *  block that was running), so the panel can ring it */
  pointAt?(): YardPoint | null;
  /** the Sorting Yard: the one line a win shows where the hint was */
  winLine?(): string | null;
};

/** What the panel reads off the child's canvas for the Sorting Yard: a 🔁 repeat under the flag, and what the 😮 when
 *  it's fooled hat holds (Lesson 4), so the not-yet pill names what is really missing. */
export type YardProgramInfo = {
  hasLoop: boolean; fooledHat?: "none" | "empty" | "noKeep" | "ok";
  /** yard blocks on the canvas that are not under a hat (they never run) */
  loose?: boolean;
  /** the number in the program's 🔁 repeat (so "change repeat to 3" is never said when it already says 3) */
  repeatTimes?: number;
  /** how many 😮 when it's fooled blocks are on the canvas (two that each hold ❗ both run for one drawing) */
  fooledHats?: number;
  /** the id of a 😮 block that holds 🧺 and no ❗, when there is one (with a second 😮, it is the one to take away) */
  fooledPutHat?: string;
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
    // Optional real-art sprites, when present, PNGs replace the emoji/colour
    // for floor / wall / robot / target. Each is graceful: a missing file just
    // falls back to the emoji/themed colour, so the lesson never breaks.
    const assets = config.assets;
    // DRESSED SCENE, opt-in per task by shipping the PiB art set (robot/floor
    // named `pib-*`). When on, SceneBackdrop owns the floor + surround dressing
    // and the board becomes a transparent, full-bleed field. Everything else
    // renders exactly as before.
    const dressed = !!(assets && (String(assets.robot ?? "").includes("pib-") || String(assets.floor ?? "").includes("pib-")));
    const signalPath = config.signalPath;
    // SEAMLESS mode: when a floor sprite is supplied, drop the tile gaps,
    // rounded corners, cell shadows and the robot's white box so the board
    // reads as one continuous ground with the mouse standing ON it, not a
    // gridded game board. Emoji mazes (no floor asset) keep the tiled look.
    // SCENE mode: a single painted background image behind the whole board.
    const hasScene = !!assets?.sceneBg;
    const seamless = !!assets?.floor || hasScene;
    // The ground colour shown BEHIND transparent grass/stone sprites (and as the
    // surround) so the see-through areas blend into one field.
    const floorBgColor = assets?.floorBg ?? "#88b840";
    // Artist DRAW mode, target shape to trace + free-draw flag. A trail is
    // implied whenever drawing is on.
    const drawTargetSet = useMemo(
      () => new Set((config.drawTarget ?? []).map((c) => `${c.x},${c.y}`)),
      [config.drawTarget],
    );
    const drawFree = !!config.drawFree;
    const drawing = drawTargetSet.size > 0 || drawFree;
    // When set, the level isn't solved until a Call for Pib has been run.
    const requireCall = !!config.requireCall;
    // DRAW mode, tiles the robot has stepped on, kept coloured as a pen trail.
    const trailOn = !!config.trail || drawing;
    const visitedRef = useRef<Set<string>>(new Set([`${startPos.x},${startPos.y}`]));
    // Theme palette, drives the wrapper bg, frame fill, cell look and
    // ambient decorations. Looked up by name from the THEMES map; unknown
    // names fall back to the default garden board. `space` stays a derived
    // boolean because the launch level's asteroid SPIN is a mechanic, not
    // just a skin. (Theme is resolved below, after the run-`flash` state, so
    // the optional `solvedTheme` reveal can react to an in-run win.)
    const baseTheme: ThemeName = (config.theme as ThemeName) ?? "garden";

    // ── Cross-browser cell sizing (measured in JS px, not container queries) ──
    // The cell edge USED to be a CSS container-query value (min(Xcqw, Ycqh)) off
    // a `container-type: size` container. That collapses to 0, blanking the
    // whole maze, when the flex ancestor's height is indefinite (Safari /
    // Firefox) or on browsers without container-query support. A ResizeObserver
    // reads the real box and can never collapse. Non-dressed: `squarePx` is the
    // largest square that fits the wrapper; cell = 0.92·S/max(cols,rows) (same
    // formula as before). Dressed: SceneBackdrop owns the playfield, so measure
    // the frame → cell = min(frameW/cols, frameH/rows).
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const [cellPx, setCellPx] = useState(0);
    const [squarePx, setSquarePx] = useState(0);
    useLayoutEffect(() => {
      const cols = gridSize.cols, rows = gridSize.rows;
      // Returns the measured size (>0) or 0 if the box isn't laid out yet.
      const measure = (): number => {
        if (dressed) {
          const f = frameRef.current;
          if (!f) return 0;
          const r = f.getBoundingClientRect();
          const c = Math.min(r.width / cols, r.height / rows);
          if (c > 0) { setCellPx(c); return c; }
          return 0;
        }
        const w = wrapRef.current;
        if (!w) return 0;
        const cs = getComputedStyle(w);
        const W = w.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const H = w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const S = Math.min(W, H);
        if (S > 0) { setSquarePx(S); setCellPx((0.92 * S) / Math.max(cols, rows)); return S; }
        return 0;
      };
      // First-paint retry: on a step (re)mount the playfield can measure 0 for
      // the first frame(s), the dressed frame fills SceneBackdrop, which sizes
      // on its OWN async ResizeObserver, so this layout-effect can run before
      // the box has a size. Without a retry, `cellPx` stays 0 and the actor
      // grid (repeat(N, 0px)) collapses, so the robot / obstacles / collectibles
      // stay INVISIBLE until an unrelated resize or a remount (navigate away +
      // back) re-measures, the reported "content missing until I go forward
      // and come back" bug. Keep re-measuring on animation frames until the box
      // has a real size (capped), then let the ResizeObserver own resizes.
      let raf = 0, tries = 0;
      const tick = () => { if (measure() === 0 && tries++ < 180) raf = requestAnimationFrame(tick); };
      tick();
      const ro = new ResizeObserver(() => measure());
      if (wrapRef.current) ro.observe(wrapRef.current);
      if (frameRef.current) ro.observe(frameRef.current);
      return () => { cancelAnimationFrame(raf); ro.disconnect(); };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dressed, gridSize.cols, gridSize.rows]);
    // Cell edge as a px string, driving the grid template + every glyph/badge
    // size via calc(). Starts "0px" pre-measure; useLayoutEffect sets it before
    // paint, so there is no flash of a collapsed grid.
    const cell = `${cellPx}px`;
    // Glyphs are a fraction of the cell, clean and proportional at any
    // density. Target/part slightly bigger than the robot so goals pop.
    const robotGlyph = `calc(${cell} * 0.6)`;
    const targetGlyph = `calc(${cell} * 0.68)`;
    const wallGlyph = `calc(${cell} * 0.58)`;

    const movingObstacles = useMemo(() => config.movingObstacles ?? [], [config.movingObstacles]);

    const [pos, setPos] = useState(startPos);
    const [flash, setFlash] = useState<"none" | "bonk" | "win">("none");
    // Pib answering a Call, shows a 🐦 "…Tiny?" reply over the board.
    const [pibCall, setPibCall] = useState(false);
    // Which collectible cells have been picked up this run, as "x,y" keys.
    const [collected, setCollected] = useState<Set<string>>(new Set());

    // ── Variable (L6), a child-authored "Crumbs" counter. The `🍞 add 1`
    // block calls changeVar; when `gateCount` is set the home door stays LOCKED
    // until varValue reaches it, so the value is load-bearing, not decoration.
    const varRef = useRef(0);
    const [varValue, setVarValue] = useState(0);
    const gateCount = config.gateCount;

    // ── Stealth (L5) ──────────────────────────────────────────────────
    const stealth = config.stealth;
    // Creaky floorboards: stepping ONTO one wakes the cat (caught); `jump` hops
    // over. The `board is creaky` sensor peeks at the tile ahead.
    const creaky = useMemo(() => new Set(stealth?.creakyX ?? []), [stealth]);
    // Current gaze beat + a boolean mirror for the eye indicator. The beat
    // advances on each Tiny action (move / hold still); the sensor reads it.
    const gazeBeatRef = useRef(0);
    const [gazeOpen, setGazeOpen] = useState(false);
    // WEAVE STEP: the gaze sampled at THIS turn's `cat looking` sensor. Both
    // moves in a staircase step read it, so a 2-move else is fair. Starts
    // "looking" so a move before any sense (all-move, no if) is caught.
    const turnGazeRef = useRef(true);
    // A gaze schedule rolled FRESH each run when `stealth.random`, so a
    // hardcoded move/hold sequence can't survive; only the `cat looking` sensor
    // does. Otherwise the static `pattern` is used (deterministic, legacy).
    const gazeSeqRef = useRef<boolean[]>([]);
    const rollGaze = () => {
      if (stealth?.random) {
        const p = stealth.lookProbability ?? 0.5;
        gazeSeqRef.current = Array.from({ length: 64 }, () => Math.random() < p);
      }
    };
    const gazeAt = (beat: number): boolean => {
      if (!stealth) return false;
      if (stealth.random) {
        const seq = gazeSeqRef.current;
        return seq.length > 0 && !!seq[beat % seq.length];
      }
      const pat = stealth.pattern ?? [];
      return pat.length > 0 && !!pat[beat % pat.length];
    };

    // ── Fog of war ────────────────────────────────────────────────────
    const fogOfWar = config.fogOfWar ?? false;
    const visionRadius = config.visionRadius ?? 1;
    // Cells Robo has lit at some point this run, they stay revealed (a
    // trail behind him) so the dark maze never feels disorienting. Reset
    // with the rest of the run state below.
    const [litCells, setLitCells] = useState<Set<string>>(new Set());

    // The level is "finished" when it's been marked solved (persists across
    // visits) OR the program reached the goal this run (flash === "win").
    // Drives BOTH the theme reveal and the full fog lift for the finale.
    const finished = solved || flash === "win";

    // Resolve the theme. An optional `solvedTheme` takes over once the level
    // is finished, so a dark "flashlight off" board lights up the instant
    // the path is cleared, and stays lit on later visits. Undefined → never
    // changes.
    const themeName: ThemeName =
      finished && config.solvedTheme ? config.solvedTheme : baseTheme;
    const TH = THEMES[themeName] ?? THEMES.garden;
    const space = themeName === "space";
    // CLIMB themes (leaf wall, stone stairs) render as a face-on VERTICAL wall via
    // SceneBackdrop. The wall is uniform, so the walkable route needs a warm "lit
    // path" tint (below), otherwise a kid can't see WHERE to climb.
    const isClimb = themeName === "leaf-wall" || themeName === "stone-stairs";
    // The dashed tile grid must sit ABOVE the floor art (z-12, darker stroke) on
    // climb boards AND on the rooftop board, so the grid is clearly visible on
    // those dense-art floors. L1-6 (neither) keep prod's behind-floor faint grid.
    const gridOnTop = isClimb || themeName === "rooftop";

    // ── Robo micro-animations state ───────────────────────────────────
    // Wired further down (after collectiblesRef is declared), we just
    // declare the state hooks here in their natural place.
    const [moveDir, setMoveDir] = useState<"up" | "down" | "left" | "right" | null>(null);
    const [stepping, setStepping] = useState(false);
    const [picking, setPicking] = useState(false);
    // Lockstep timer for moving asteroids, one step per rocket move.
    const [tick, setTick] = useState(0);
    // Set true when the rocket lands on a moving asteroid: the run failed,
    // show the "try again" overlay and getResult() returns lose.
    const [crashed, setCrashed] = useState(false);
    // Auto-dismiss the Crashed! overlay after 2s. On a timing-only step
    // (launch dodge) the blocks themselves are usually correct, the kid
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
      // hold 'stepping' through the whole glide (sheet robot slides ~480ms
      // per 600ms step) so walk frames don't flick off mid-move; the old
      // 260ms pulse only covered the lean animation
      const t = window.setTimeout(() => setStepping(false), 560);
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
    // Whether a Call for Pib has run this attempt (for requireCall levels).
    const calledRef = useRef(false);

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
      gazeBeatRef.current = 0;
      turnGazeRef.current = true;
      rollGaze();
      setGazeOpen(gazeAt(0));
      varRef.current = 0;
      setVarValue(0);
      setCollected(new Set());
      setTick(0);
      setCrashed(false);
      setPos(startPos);
      setFlash("none");
      setLitCells(new Set());
      setPibCall(false);
      calledRef.current = false;
      visitedRef.current = new Set([`${startPos.x},${startPos.y}`]);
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
        // Once crashed into a moving asteroid, the run is over, ignore the
        // rest of the program so the kid clearly sees the crash + retries.
        if (crashedRef.current) return;
        // STEALTH (L5): moving while the cat's eyes are open = CAUGHT. The
        // gaze beat is sampled HERE (same beat the `cat is looking` sensor
        // just reported, since neither the sensor nor `if` advances it), so
        // a correct `if cat looking → hold still, else → move` is always safe.
        if (stealth && (stealth.weaveStep ? turnGazeRef.current : gazeAt(gazeBeatRef.current))) {
          crashedRef.current = true;
          setCrashed(true);
          setFlash("bonk");
          await sleep(STEP_MS);
          return;
        }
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
        // CREAKY BOARD: stepping onto a squeaky tile wakes the cat = caught.
        // (The kid must `hop` over it instead, `if board creaky → hop`.)
        // Row-aware so the catch tiles always match the rendered crack art
        // (`isCreaky` is start-row only), no invisible hazard off that row.
        if (stealth && creaky.has(nx) && ny === startPos.y) {
          crashedRef.current = true;
          setCrashed(true);
          setFlash("bonk");
          await sleep(STEP_MS);
          return;
        }
        posRef.current = { x: nx, y: ny };
        visitedRef.current.add(`${nx},${ny}`);
        setPos({ x: nx, y: ny });

        // Crash if the rocket flew INTO an asteroid's current cell. The
        // asteroid moves on its OWN clock (the interval below), it is NOT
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
        // runToEnd tracks the CURRENT cell so the win requires ENDING on the
        // goal; every other level keeps the original one-way latch (byte-for-byte
        // unchanged). Reached goal AND already called → Pib answers now.
        {
          const onTarget = nx === targetRef.current.x && ny === targetRef.current.y;
          if (config.runToEnd) atTargetRef.current = onTarget;
          else if (onTarget) atTargetRef.current = true;
          if (onTarget && calledRef.current) setPibCall(true);
        }
        // STEALTH: a completed step consumes one gaze beat, EXCEPT in weave
        // mode, where the `cat looking` sensor advances the beat once per turn
        // (so both moves in a staircase step share one gaze sample).
        if (stealth && !stealth.weaveStep) {
          gazeBeatRef.current += 1;
          setGazeOpen(gazeAt(gazeBeatRef.current));
        }
        await sleep(STEP_MS);
      },
      // Tiny-world verb, leap forward (rightward, the crossing direction)
      // over the tile ahead: clears a twig/gap a normal step can't pass.
      jump: async () => {
        if (crashedRef.current) return;
        const c = posRef.current;
        const nx = c.x + 2, ny = c.y;
        if (!isInBounds(nx, ny) || isWall(nx, ny)) {
          setFlash("bonk");
          await sleep(STEP_MS);
          setFlash("none");
          return;
        }
        posRef.current = { x: nx, y: ny };
        visitedRef.current.add(`${nx},${ny}`);
        setPos({ x: nx, y: ny });
        {
          const onTarget = nx === targetRef.current.x && ny === targetRef.current.y;
          if (config.runToEnd) atTargetRef.current = onTarget;
          else if (onTarget) atTargetRef.current = true;
          if (onTarget && calledRef.current) setPibCall(true);
        }
        await sleep(STEP_MS);
      },
      // Tiny-world verb, call for Pib. Pib only answers once Tiny has actually
      // reached the spot to call from (the target tile), calling from anywhere
      // else does NOT fire the "…Tiny?" reply (that false-positive was a bug:
      // Pib "answered" before Tiny reached the flower). The call still counts
      // toward the win, and if Tiny reaches the goal AFTER calling, the reply
      // fires then (see move/jump). requireCall win also needs atTarget.
      call: async () => {
        calledRef.current = true;
        if (atTargetRef.current) setPibCall(true);
        await sleep(900);
      },
      // Stealth sensor (L5), report the CURRENT gaze beat WITHOUT advancing
      // it, so the following `move`/`hold still` acts on the same beat.
      catLooking: async () => {
        if (!stealth) return false;
        // WEAVE: sample the gaze for the WHOLE turn, then advance the beat so
        // the next loop pass reads a fresh blink. Both moves in the else read
        // this one `turnGaze`, so a two-move staircase step is always fair.
        if (stealth.weaveStep) {
          const g = gazeAt(gazeBeatRef.current);
          turnGazeRef.current = g;
          gazeBeatRef.current += 1;
          setGazeOpen(g);
          return g;
        }
        const looking = gazeAt(gazeBeatRef.current);
        setGazeOpen(looking);
        return looking;
      },
      // Stealth sensor (L5), does the tile AHEAD creak? Lets the kid branch
      // `if board creaky → hop, else → move`. Reads without moving.
      boardCreaky: async () => {
        if (!stealth) return false;
        return creaky.has(posRef.current.x + 1);
      },
      // Stealth verb (L5), HOLD STILL: Tiny freezes for one beat and does NOT
      // move. A still mouse is always safe, but makes no progress, so to reach
      // Pib he MUST `move` on the safe beats, and to survive a stare he MUST
      // hold still. That is what forces a real `if cat looking → hold still,
      // else → move`: all-move gets caught, all-hold never arrives. Pairs with
      // the `keep going` loop (a fixed count can't map to a random gaze).
      wait: async () => {
        if (crashedRef.current) return;
        // Hold still consumes a gaze beat, except in weave mode, where the
        // sensor already advanced it for this turn (see catLooking).
        if (stealth && !stealth.weaveStep) {
          gazeBeatRef.current += 1;
          setGazeOpen(gazeAt(gazeBeatRef.current));
        }
        await sleep(STEP_MS);
      },
      // Variables verb (L6), add to the child-authored Crumbs counter. The
      // home door (gateCount) opens only once the value is high enough, so a
      // program that never places this block can never win a gated level.
      changeVar: async (n: number) => {
        if (crashedRef.current) return;
        varRef.current += n;
        setVarValue(varRef.current);
        playPaintSfx();
      },
      // True the moment the win condition is met (worker halts on it).
      //  · DRAW puzzle → every target tile has been traced.
      //  · Free-draw → never auto-halt (let the whole drawing run; the end
      //    result decides), so the kid's full program draws.
      //  · Normal maze → on the target with every collectible (+ the Crumbs
      //    gate, when set).
      isSolved: () => {
        if (crashedRef.current) return false;
        // runToEnd: never report solved MID-run, so the worker doesn't stop the
        // instant the goal is first touched — the WHOLE program runs and only
        // getResult() (at program end) decides the win (must END on target).
        if (config.runToEnd) return false;
        if (drawTargetSet.size > 0) {
          for (const k of drawTargetSet) if (!visitedRef.current.has(k)) return false;
          return true;
        }
        if (drawFree) return false;
        if (requireCall && !calledRef.current) return false;
        if (gateCount != null && varRef.current < gateCount) return false;
        return atTargetRef.current && collectedRef.current.size >= collectiblesRef.current.length;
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
        visitedRef.current = new Set([`${startPos.x},${startPos.y}`]);
        atTargetRef.current = false;
        collectedRef.current = new Set();
        tickRef.current = 0;
        crashedRef.current = false;
        gazeBeatRef.current = 0;
        turnGazeRef.current = true;
        rollGaze(); // re-roll the random gaze each run (no memorised rhythm survives)
        setGazeOpen(gazeAt(0));
        calledRef.current = false;
        setCollected(new Set());
        setTick(0);
        setCrashed(false);
        setPos(startPos);
        setFlash("none");
        setPibCall(false);
        // Zero the VARIABLE counter on every Run/Reset too (L6 Crumbs box). Without
        // this, a 2nd Run keeps the prior run's total and opens the gate with fewer
        // add-1 blocks than required (false win). No-op for L1-L5: they never call
        // changeVar, so varRef is already 0, 0 production disturbance.
        varRef.current = 0;
        setVarValue(0);
      },
      getResult() {
        // Crashing = lose. DRAW puzzle = win once every target tile is traced.
        // Free-draw = win once the kid has drawn at least a few tiles. Normal
        // maze = the target AND every collectible part.
        if (crashedRef.current) return "lose";
        if (drawTargetSet.size > 0) {
          for (const k of drawTargetSet) if (!visitedRef.current.has(k)) return "lose";
          return "win";
        }
        if (drawFree) return visitedRef.current.size >= 5 ? "win" : "lose";
        if (requireCall && !calledRef.current) return "lose";
        const total = collectiblesRef.current.length;
        const gotAll = collectedRef.current.size >= total;
        const varOk = gateCount == null || varRef.current >= gateCount;
        return atTargetRef.current && gotAll && varOk ? "win" : "lose";
      },
    }), [startPos]); // handlers captures refs, safe to omit

    // Trigger the win flash only when the task is ACTUALLY won, this must
    // mirror isSolved/getResult, not just "standing on the target":
    // draw steps have startPos === targetPos, so an at-target-only check
    // fired the celebration on mount; and requireCall steps flashed "win"
    // on reaching the door without ever calling.
    useEffect(() => {
      if (crashed) return;
      if (drawTargetSet.size > 0) {
        for (const k of drawTargetSet) if (!visitedRef.current.has(k)) return;
      } else if (drawFree) {
        if (visitedRef.current.size < 5) return;   // getResult's signal rule
      } else {
        if (pos.x !== targetPos.x || pos.y !== targetPos.y) {
          // runToEnd only: moved OFF the goal → un-latch the win flash so the
          // "Solved" badge only shows when the program ENDS on the target.
          if (config.runToEnd) setFlash((f) => (f === "win" ? "none" : f));
          return;
        }
        if (requireCall && !calledRef.current) return;
      }
      const gotAll = collected.size >= collectibles.length;
      const varOk = gateCount == null || varValue >= gateCount;
      if (gotAll && varOk) {
        setFlash("win");
      }
    }, [pos, targetPos, collected, collectibles.length, crashed, gateCount, varValue,
        drawTargetSet, drawFree, requireCall, pibCall]);

    // Moving asteroids pace on their OWN real-time clock, one cell every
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
        ref={wrapRef}
        className="relative h-full w-full flex items-center justify-center p-3 overflow-hidden"
        style={{
          // In seamless mode, match the surround to the ground colour so the
          // field blends edge-to-edge instead of sitting in a dark frame.
          // Dressed scenes: SceneBackdrop owns the ground → transparent + no pad
          // so the scene bleeds to the panel edges.
          background: hasScene ? undefined : dressed ? "transparent" : seamless ? floorBgColor : TH.wrapperBg,
          backgroundColor: hasScene ? "#0d0b14" : undefined,
          backgroundImage: hasScene ? `url(${assets!.sceneBg})` : undefined,
          backgroundSize: hasScene ? "cover" : undefined,
          backgroundPosition: hasScene ? "center" : undefined,
          padding: dressed ? 0 : hasScene ? "5%" : undefined,
          // (No container-type: the frame below is sized in px from a
          // ResizeObserver, see cellPx/squarePx, so it can't collapse.)
        }}
      >
        {/* Crumbs / gateCount counter, pinned to the PANEL top-centre. This
         *  wrapper fills the whole maze panel, so anchoring the badge HERE (not
         *  on the inner playfield) clears the dressing ring the same way on
         *  every board, instead of riding the grid top at a board-dependent
         *  offset. Single line, with top padding, identical for every gateCount
         *  puzzle. (The old `left:50% + translateX(-50%)` with no `nowrap`
         *  collapsed the shrink-to-fit width to 50% of the panel and stacked
         *  "0 / 3" into digits, `whiteSpace:nowrap` + fit-content fixes that.) */}
        {gateCount != null && (
          <div
            className="absolute z-40 flex items-center gap-1.5 px-3 py-1 rounded-full pointer-events-none"
            style={{
              top: 10,
              left: "50%",
              transform: "translateX(-50%)",
              width: "fit-content",
              whiteSpace: "nowrap",
              background: "white",
              boxShadow: "0 6px 14px rgba(124,45,206,0.28), 0 0 0 2px #e9d5ff",
            }}
          >
            <span className="text-[13px]" aria-hidden>🍞</span>
            <span className="text-[10px] font-extrabold uppercase tracking-wide" style={{ color: "#7c2fce" }}>
              {config.varLabel ?? "Crumbs"}
            </span>
            <span className="text-[15px] font-extrabold leading-none tabular-nums" style={{ color: "#7c2fce" }}>
              {varValue} / {gateCount}
            </span>
            <span className="text-[13px]" aria-hidden>{varValue >= gateCount ? "🔓" : "🔒"}</span>
          </div>
        )}
        {/* Parts / collectible counter, SAME panel-top slot as the Crumbs
         *  counter above, so EVERY collection badge sits in the identical place
         *  on every lesson (L1-5 parts, L7 leaves). The gateCount counter
         *  replaces it on L6/L8. Panel-anchored + nowrap like Crumbs, not the
         *  old board-relative -34px that drifted per board and could wrap. */}
        {collectibles.length > 0 && gateCount == null && (
          <div
            className="absolute z-40 flex items-center gap-1.5 px-3 py-1 rounded-full pointer-events-none"
            style={{
              top: 10,
              left: "50%",
              transform: "translateX(-50%)",
              width: "fit-content",
              whiteSpace: "nowrap",
              background: "white",
              boxShadow: "0 6px 14px rgba(30,58,138,0.25), 0 0 0 2px #BFDBFE",
            }}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wide" style={{ color: "#1E3A8A" }}>
              {config.counterLabel ?? "Parts"}
            </span>
            {config.counterLabel && (
              <span className="text-[15px] font-extrabold leading-none tabular-nums" style={{ color: "#1E3A8A" }}>
                {collected.size}
              </span>
            )}
            {collectibles.map((c, ci) => {
              const got = collected.has(`${c.x},${c.y}`);
              return (
                <span
                  key={ci}
                  className="text-[13px] leading-none transition-all"
                  style={{
                    filter: got ? "none" : "grayscale(1) opacity(0.4)",
                    transform: got ? "scale(1.1)" : "scale(0.9)",
                    ...(assets?.part ? {
                      width: 14, height: 14, display: "inline-block",
                      backgroundImage: `url(${assets.part})`,
                      backgroundSize: "contain", backgroundRepeat: "no-repeat",
                      backgroundPosition: "center", imageRendering: "pixelated",
                    } : {}),
                  }}
                  aria-hidden
                >
                  {assets?.part ? null : (c.emoji ?? "⭐")}
                </span>
              );
            })}
          </div>
        )}
        {/* The maze frame. Plain boards: a px square (largest that fits the
         *  panel, from the ResizeObserver above). Dressed boards: fill the
         *  SceneBackdrop playfield (100%×100%) so cells align to the gold
         *  frame + surround. The `cellPx` measure drives the grid below. */}
        <MaybeScene dressed={dressed} cols={gridSize.cols} rows={gridSize.rows} theme={baseTheme} maxCell={config.maxCell}>
        <div
          ref={frameRef}
          className="relative flex items-center justify-center"
          style={{
            background: "transparent",
            border: "none",
            // Non-dressed: an explicit px square (largest that fits the wrapper,
            // measured in JS). Dressed: fill the SceneBackdrop playfield.
            aspectRatio: dressed ? undefined : "1 / 1",
            width: dressed ? "100%" : `${squarePx}px`,
            height: dressed ? "100%" : `${squarePx}px`,
            // No green solve-ring: it boxed the board inconsistently (only on
            // non-seamless emoji boards) and duplicates the "✓ Solved" badge,
            // which is now the single solved indicator.
            boxShadow: "none",
            // Reserve a top strip for the centered Parts tracker (lesson-
            // dependent, only when this level has collectibles), so the pill
            // sits above the grid with a clear gap instead of over the cells.
            // NOT on dressed boards: padding shrinks the cq content box, so the
            // grid would fall out of register with SceneBackdrop's lattice
            // (two mismatched grids), there the pill floats in the dressing
            // ring above the playfield instead.
            paddingTop: collectibles.length > 0 && !dressed ? "clamp(34px, 10%, 60px)" : undefined,
          }}
        >
          {pibCall && (
            <div
              className="absolute z-30 left-1/2 -translate-x-1/2 top-2 flex items-center gap-1.5 px-3 py-1.5 rounded-full animate-fab-pop"
              style={{ background: "rgba(255,255,255,0.92)", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}
            >
              {assets?.pib ? (
                <span
                  aria-hidden
                  style={{
                    width: 22,
                    height: 22,
                    display: "inline-block",
                    backgroundImage: `url(${assets.pib})`,
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    imageRendering: "pixelated",
                  }}
                />
              ) : (
                <span style={{ fontSize: 18 }} aria-hidden>🐦</span>
              )}
              <span className="text-[12px] font-extrabold" style={{ color: "#475569" }}>…Tiny?</span>
            </div>
          )}
          <style>{`@keyframes mz-pibwait{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes mz-pib{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-6px) scale(1.12)}}@keyframes mz-cat-breathe{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.05)}}@keyframes mz-zzz{0%,100%{opacity:0.4;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}`}</style>
          {/* Themed ambient decoration: a dotted starfield wash on the dark
           *  themes (space, night). Lives in its OWN clipped layer (rounded
           *  + overflow-hidden) so the frame itself can stay un-clipped ,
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
          {/* (Crumbs / gateCount counter is rendered at the PANEL level above,
           *  pinned to the panel top, not here on the playfield, so its
           *  position is identical across boards regardless of dressing.) */}
          {/* STEALTH danger telegraph (L5), the whole board flushes red the
           *  instant the cat's eyes open, so "don't move now!" is unmissable. */}
          {stealth && gazeOpen && (
            <div
              aria-hidden
              className="absolute inset-0 z-20 pointer-events-none rounded-2xl"
              style={{ boxShadow: "inset 0 0 0 3px rgba(239,68,68,0.95), inset 0 0 44px rgba(239,68,68,0.4)" }}
            />
          )}
          {/* (Parts / collectible counter is rendered at the PANEL level above,
           *  in the SAME panel-top slot as the Crumbs counter, not here on the
           *  playfield, so every collection badge sits identically everywhere.) */}
          <div
            className={`relative grid ${seamless ? "gap-0" : "gap-1.5"}`}
            style={{
              // Fixed square cells, centered in the fixed square frame. A
              // sparse grid (4x4) → big cells; a dense one (6x5) → smaller
              // cells; the frame itself never resizes.
              gridTemplateColumns: `repeat(${gridSize.cols}, ${cell})`,
              gridTemplateRows: `repeat(${gridSize.rows}, ${cell})`,
              placeContent: "center",
            }}
          >
            {/* Dressed boards: dashed internal grid (matches the studio engine's
             *  ui.grid) so EVERY tile stays clearly bounded + countable, even on
             *  dense-art boards. Sits ABOVE the floor + prop sprites (z-12, below
             *  the mouse/badges at z-30) so trees/rocks can't hide it. */}
            {dressed && (
              <svg
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{ zIndex: gridOnTop ? 12 : undefined }}
                width="100%"
                height="100%"
                preserveAspectRatio="none"
              >
                {Array.from({ length: gridSize.cols - 1 }, (_, i) => (
                  <line
                    key={`v${i}`}
                    x1={`${(100 * (i + 1)) / gridSize.cols}%`}
                    y1="0%"
                    x2={`${(100 * (i + 1)) / gridSize.cols}%`}
                    y2="100%"
                    stroke={gridOnTop ? "rgba(13,11,20,0.72)" : "rgba(13,11,20,0.55)"}
                    strokeWidth="1.5"
                    strokeDasharray="6 6"
                  />
                ))}
                {Array.from({ length: gridSize.rows - 1 }, (_, i) => (
                  <line
                    key={`h${i}`}
                    x1="0%"
                    y1={`${(100 * (i + 1)) / gridSize.rows}%`}
                    x2="100%"
                    y2={`${(100 * (i + 1)) / gridSize.rows}%`}
                    stroke={gridOnTop ? "rgba(13,11,20,0.72)" : "rgba(13,11,20,0.55)"}
                    strokeWidth="1.5"
                    strokeDasharray="6 6"
                  />
                ))}
              </svg>
            )}
            {Array.from({ length: gridSize.cols * gridSize.rows }).map(
              (_, i) => {
                const x = i % gridSize.cols;
                const y = Math.floor(i / gridSize.cols);
                const wall = isWall(x, y);
                // Per-obstacle furniture when the board mixes hurdles to carve a
                // path: a real sprite (`asset`) wins, else the board-wide wall
                // sprite; the emoji is the last-resort glyph fallback.
                const obstacleHere = wall ? obstacles.find((o) => o.x === x && o.y === y) : undefined;
                const wallAssetHere = obstacleHere?.asset ?? (wall ? assets?.wall : undefined);
                const wallEmojiHere = obstacleHere?.emoji ?? wallEmoji;
                // Draw puzzles have no "goal tile", the shape IS the goal.
                const isTarget =
                  !drawing && x === targetPos.x && y === targetPos.y;
                const isRobot = pos.x === x && pos.y === y;
                const onTrail = trailOn && !isRobot && !isTarget && !wall && visitedRef.current.has(`${x},${y}`);
                // Artist DRAW puzzle, a target-shape tile not yet drawn shows
                // a faint dashed outline (the shape to trace).
                const onDrawTarget = drawTargetSet.has(`${x},${y}`) && !onTrail;
                const isPib = !!config.pibPos && config.pibPos.x === x && config.pibPos.y === y && !isRobot;
                const isLandmark = !!config.landmark && config.landmark.x === x && config.landmark.y === y;
                const isGuard = !!stealth && stealth.guard.x === x && stealth.guard.y === y && !isRobot;
                // A squeaky floorboard on the crossing row, step on it and the
                // cat wakes, so the kid must `if board creaky → jump over`. Drawn
                // as a worn, cracked board + a 🎵 cue so it's visibly hop-able.
                const isCreaky = !!stealth && creaky.has(x) && y === startPos.y;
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
                // Checkerboard the empty floor when the theme opts in (cellBgAlt).
                const floorBg = TH.cellBgAlt && (x + y) % 2 === 1 ? TH.cellBgAlt : TH.cellBg;
                // Sprite textures. The FLOOR sprite paints EVERY cell, floor,
                // trail/draw-target, AND walls, so the drawn line and the wall
                // clutter both just overlay the floor (see the layers below).
                const floorImg = !dark && !dressed && assets?.floor;
                // Climb boards are "dressed" (SceneBackdrop paints the dark tiled
                // wall backdrop), so the normal floorImg is off. Paint the BRIGHT
                // walkable path tile (assets.floor) on non-wall cells HERE, so the
                // climbable route reads clearly over the dark wall; wall cells stay
                // transparent → the dark wall shows through as the barrier.
                const climbPathImg = isClimb && !wall && !dark ? assets?.floor : undefined;
                const wallSprite = !dark && wall && wallAssetHere; // clutter sits ON the floor
                // hasScene draws the wall as an INSET prop over the scene (like a
                // dressed floor), NOT as a cell-filling bg, so obstacles read as
                // props (boulders/craters) sitting on the meadow, not solid tiles.
                const wallOnlyBg = !!(wallSprite && !assets?.floor && !hasScene); // no floor art → wall fills cell
                const anyImg = !!(floorImg || wallOnlyBg || climbPathImg);
                return (
                  <div
                    key={i}
                    className={`${seamless && !hasScene ? "" : "rounded-2xl"} flex items-center justify-center relative`}
                    style={{
                      backgroundColor: hasScene ? (wall ? "transparent" : onTrail ? "rgba(136,57,239,0.40)" : (x + y) % 2 === 1 ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.28)") : dressed ? (onTrail ? "rgba(136,57,239,0.32)" : onDrawTarget ? "rgba(136,57,239,0.16)" : "transparent") : dark ? "rgba(8,11,24,0.92)" : seamless ? floorBgColor : onTrail ? "rgba(136,57,239,0.32)" : onDrawTarget ? "rgba(136,57,239,0.16)" : wall ? TH.wallBg : floorBg,
                      // (drawTarget dash lives in an overlay span below, the
                      // cell outline hides under floor art + the night tint)
                      // Real-art textures when the lesson ships PNGs (a missing
                      // file silently falls back to the themed colour); otherwise
                      // the subtle dot pattern so the grid reads as a board.
                      backgroundImage:
                        climbPathImg ? `url(${climbPathImg})`
                        : floorImg ? `url(${assets!.floor})`
                        : wallOnlyBg ? `url(${wallAssetHere})`
                        : (dressed && !drawing) || dark || wall || hasScene ? "none" : TH.cellDots,
                      backgroundSize: anyImg ? "100% 100%" : "8px 8px",
                      backgroundRepeat: anyImg ? "no-repeat" : "repeat",
                      imageRendering: anyImg ? "pixelated" : undefined,
                      boxShadow: hasScene
                        ? (wall ? "none" : "inset 0 0 0 2px rgba(255,255,255,0.75), inset 0 -3px 0 rgba(0,0,0,0.10), 0 3px 9px rgba(0,0,0,0.22)")
                        : seamless
                        // dressed boards get the dashed SVG grid instead
                        ? "none"
                        : dark
                        ? "inset 0 0 14px rgba(0,0,0,0.7)"
                        : wall
                        ? "inset 0 -3px 0 rgba(0,0,0,0.22), inset 0 2px 0 rgba(255,255,255,0.18)"
                        : TH.cellShadow,
                      transition: "background 260ms ease",
                    }}
                  >
                    {/* SIGNAL trail, the walkable route glows golden (the light
                     *  motif), so the way up reads as light, not step-icons. */}
                    {signalPath && !wall && !dark && !isRobot && (
                      <span
                        aria-hidden
                        className="absolute inset-[14%] rounded-full pointer-events-none"
                        style={{
                          background: "radial-gradient(circle, rgba(252,196,72,0.55) 0%, rgba(252,196,72,0.12) 55%, rgba(252,196,72,0) 72%)",
                          boxShadow: "0 0 10px rgba(252,196,72,0.45)",
                          animation: "maze-part-pulse 2s ease-in-out infinite",
                        }}
                      />
                    )}
                    {/* DRAW-TARGET: a tight static dashed square + soft wash,
                     *  as an overlay so it sits ABOVE the floor sprite and the
                     *  night tint (a plain cell outline vanishes there). Bright
                     *  lavender dash for the dark garden. No pulse, no outer
                     *  glow, the old radial halo read as oversized blurry
                     *  boxes "vibrating" out of phase. */}
                    {onDrawTarget && !dark && !onTrail && (
                      <span
                        aria-hidden
                        className="absolute inset-[8%] pointer-events-none"
                        style={{
                          border: "3px dashed rgba(196,140,255,0.95)",
                          borderRadius: 8,
                          background: "rgba(136,57,239,0.22)",
                          boxShadow: "inset 0 0 6px rgba(136,57,239,0.35)",
                        }}
                      />
                    )}
                    {/* Drawn line, on a sprite floor the trail can't be a cell
                     *  colour (the grass covers it), so paint it as an overlay
                     *  ON TOP of the grass. (drawTarget keeps its dashed outline.) */}
                    {seamless && onTrail && (
                      <span
                        aria-hidden
                        className="absolute inset-0 pointer-events-none"
                        style={{ background: "rgba(136,57,239,0.45)", boxShadow: "inset 0 0 8px rgba(136,57,239,0.55)" }}
                      />
                    )}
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
                    {/* CREAKY BOARD (L5), a worn, cracked plank with a pulsing
                     *  🎵 so a 6-yo can SEE which board squeaks and hop it. The
                     *  wash + inset border make it read as different from safe
                     *  floor even before the crack lines. */}
                    {isCreaky && !dark && (
                      <span aria-hidden className="absolute inset-0 pointer-events-none">
                        <span
                          className="absolute inset-0"
                          style={{
                            background:
                              "radial-gradient(circle at 50% 45%, rgba(60,35,15,0.30), rgba(60,35,15,0.06) 70%)",
                            boxShadow: "inset 0 0 0 2px rgba(60,35,15,0.32)",
                          }}
                        />
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                        >
                          <polyline
                            points="50,-2 43,22 57,44 45,66 54,86 49,102"
                            fill="none"
                            stroke="rgba(35,20,8,0.6)"
                            strokeWidth="5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                          <polyline points="57,44 72,38" fill="none" stroke="rgba(35,20,8,0.5)" strokeWidth="3" strokeLinecap="round" />
                          <polyline points="45,66 30,72" fill="none" stroke="rgba(35,20,8,0.5)" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        <span
                          style={{
                            position: "absolute",
                            top: "3%",
                            right: "5%",
                            fontSize: `calc(${cell} * 0.30)`,
                            lineHeight: 1,
                            filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.55))",
                            animation: "maze-part-pulse 1.6s ease-in-out infinite",
                          }}
                        >
                          🎵
                        </span>
                      </span>
                    )}
                    {wall && !dark && wallEmojiHere && !wallAssetHere && (
                      <span
                        aria-hidden
                        // In space, the asteroid obstacles SPIN + bob so the
                        // grid feels alive and exciting, movement without
                        // breaking the plannable puzzle. An EMPTY wallEmoji ("")
                        // renders the cell as a solid themed block (no sprite) ,
                        // used for clean wooden step-blocks (L3 staircases).
                        className={space ? "maze-asteroid" : ""}
                        style={{
                          fontSize: wallGlyph,
                          lineHeight: 1,
                          display: "inline-block",
                          filter:
                            "drop-shadow(0 2px 4px rgba(0,0,0,0.4))",
                        }}
                      >
                        {wallEmojiHere}
                      </span>
                    )}
                    {/* Moving asteroid currently on this cell, spins, and a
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
                    {/* STEALTH guard cat (L5). Eyes OPEN (👀) = looking, moving
                     *  now = caught; eyes SHUT (😴) = safe. The badge mirrors
                     *  the live gaze beat so the kid can read the rhythm. */}
                    {isGuard && (
                      <span
                        aria-hidden
                        className="absolute z-20 pointer-events-none"
                        style={{
                          left: "50%", top: "48%", transform: "translate(-50%,-50%)",
                          ...(stealth?.guard.asset
                            ? { width: `calc(${cell} * 0.92)`, height: `calc(${cell} * 0.92)` }
                            : { fontSize: `calc(${cell} * 0.62)` }),
                          lineHeight: 1,
                          filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.45))",
                        }}
                      >
                        {stealth?.guard.asset ? (
                          <>
                            {stealth.guard.bed && (
                              <span
                                className="absolute"
                                style={{
                                  inset: "-6% -10% -12% -10%",
                                  backgroundImage: `url(${stealth.guard.bed})`,
                                  backgroundSize: "contain",
                                  backgroundRepeat: "no-repeat",
                                  backgroundPosition: "center bottom",
                                  imageRendering: "pixelated",
                                }}
                              />
                            )}
                            <span
                              className="absolute inset-0"
                              style={{
                                // pose swap IS the tell: eyes-open sprite while
                                // looking, eyes-shut sprite (e.g. the curled
                                // sleeping cat) while safe
                                backgroundImage: `url(${gazeOpen ? stealth.guard.asset : (stealth.guard.assetShut ?? stealth.guard.asset)})`,
                                backgroundSize: "contain",
                                backgroundRepeat: "no-repeat",
                                backgroundPosition: "center",
                                imageRendering: "pixelated",
                              }}
                            />
                          </>
                        ) : (
                          stealth?.guard.emoji ?? "🐈"
                        )}
                        <span
                          className="absolute"
                          style={{
                            top: "-34%", right: "-20%", fontSize: `calc(${cell} * 0.4)`,
                            filter: gazeOpen ? "drop-shadow(0 0 6px rgba(248,113,113,0.9))" : "none",
                            animation: gazeOpen ? "maze-part-pulse 0.9s ease-in-out infinite" : "none",
                          }}
                        >
                          {gazeOpen ? "👀" : "😴"}
                        </span>
                      </span>
                    )}
                    {/* The goal is ALWAYS visible, even in the dark, so the
                     *  kid always knows where home is. Only the WALLS are
                     *  hidden by fog. In the dark it gets a warm glow to pop. */}
                    {isTarget && !isRobot && !assets?.target && (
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
                    {/* Glow BEHIND the target sprite (between floor tile and the
                     *  door/goal) so the goal pops on a busy floor. */}
                    {isTarget && !isRobot && assets?.target && (
                      <span
                        aria-hidden
                        className="absolute rounded-full pointer-events-none"
                        style={{
                          // On a painted scene the pet already pops on its tile, so the
                          // goal glow is a soft ground-halo (not a bright filling box).
                          inset: hasScene ? "14%" : "-2%",
                          background: hasScene
                            ? "radial-gradient(circle, rgba(255,214,130,0.40) 0%, rgba(255,200,90,0.14) 48%, rgba(255,200,90,0) 70%)"
                            : "radial-gradient(circle, rgba(255,201,46,0.9) 0%, rgba(255,190,20,0.5) 32%, rgba(255,179,0,0.18) 52%, rgba(255,179,0,0) 66%)",
                          filter: "blur(5px)",
                          animation: "maze-part-pulse 1.6s ease-in-out infinite",
                        }}
                      />
                    )}
                    {isTarget && !isRobot && assets?.target && (
                      <div
                        aria-hidden
                        className="absolute"
                        // gentle float so the goal reads alive (the pulsing glow
                        // behind it washes out under the night tint), same
                        // motion language as the studio gallery's target
                        style={{ inset: hasScene ? "15%" : "9%", backgroundImage: `url(${assets.target})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", filter: hasScene ? "drop-shadow(0 2px 3px rgba(0,0,0,0.22))" : "drop-shadow(0 3px 6px rgba(0,0,0,0.45))", animation: "mz-pibwait 2.4s ease-in-out infinite" }}
                      />
                    )}
                    {/* Wall clutter (bread, boulders, etc.), sits ON the floor /
                     *  scene as an inset sprite with the ground showing around it,
                     *  not a solid block. */}
                    {wallSprite && (assets?.floor || hasScene) && (
                      <div
                        aria-hidden
                        className="absolute"
                        style={{ inset: hasScene ? "8%" : "6%", backgroundImage: `url(${wallAssetHere})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", imageRendering: assets?.smoothSprite ? "auto" : "pixelated", filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.35))" }}
                      />
                    )}
                    {isPib && (
                      <span
                        aria-hidden
                        className="relative flex items-center justify-center"
                        style={{
                          ...(assets?.pib ? { width: "84%", height: "84%" } : { fontSize: targetGlyph, lineHeight: 1 }),
                          filter: "drop-shadow(0 0 8px rgba(255,159,67,0.6))",
                          animation: pibCall ? "mz-pib 0.5s ease-in-out infinite" : "mz-pibwait 2.4s ease-in-out infinite",
                        }}
                      >
                        {assets?.pib ? (
                          <span
                            className="absolute inset-0"
                            style={{
                              backgroundImage: `url(${assets.pib})`,
                              backgroundSize: "contain",
                              backgroundRepeat: "no-repeat",
                              backgroundPosition: "center",
                              imageRendering: "pixelated",
                            }}
                          />
                        ) : (
                          "🐦"
                        )}
                      </span>
                    )}
                    {/* Story landmark (e.g. the sleeping cat), large, spilling
                     *  past its cell, gently breathing, with a floating 💤.
                     *  Non-interactive: just the scene's stakes, on the board. */}
                    {isLandmark && !dark && (
                      <span
                        aria-hidden
                        className="absolute z-10 pointer-events-none"
                        style={{
                          // sprite landmarks size like the other board art;
                          // emoji fallback keeps the original glyph metrics
                          ...(config.landmark!.asset
                            ? { width: `calc(${cell} * 1.0)`, height: `calc(${cell} * 1.0)` }
                            : { fontSize: `calc(${cell} * 1.05)` }),
                          lineHeight: 1,
                          left: "50%",
                          top: "46%",
                          transform: "translate(-50%,-50%)",
                          filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.45))",
                          animation: "mz-cat-breathe 3.2s ease-in-out infinite",
                        }}
                      >
                        {config.landmark!.asset ? (
                          <span
                            className="absolute inset-0"
                            style={{
                              backgroundImage: `url(${config.landmark!.asset})`,
                              backgroundSize: "contain",
                              backgroundRepeat: "no-repeat",
                              backgroundPosition: "center",
                              imageRendering: "pixelated",
                            }}
                          />
                        ) : (
                          config.landmark!.emoji
                        )}
                        <span
                          className="absolute"
                          style={{ top: "-26%", right: "-18%", fontSize: `calc(${cell} * 0.42)`, animation: "mz-zzz 3.2s ease-in-out infinite" }}
                        >
                          💤
                        </span>
                      </span>
                    )}
                    {/* Collectible part, pulsing glow ring while on the
                     *  grid; vanishes once the robot picks it up. */}
                    {part && !partGot && !isRobot && !dark && (
                      <span
                        aria-hidden
                        className={`flex items-center justify-center rounded-full ${assets?.part ? "absolute" : ""}`}
                        style={{
                          // Sprite parts match the target sprite's size (9%
                          // inset), every cheese on the board reads the same;
                          // the goal is distinguished by its float animation.
                          ...(assets?.part ? { inset: "6%" } : { fontSize: targetGlyph, lineHeight: 1 }),
                          background:
                            "radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(251,191,36,0) 68%)",
                          filter:
                            "drop-shadow(0 3px 6px rgba(180,83,9,0.4))",
                          // Same gentle float as the goal sprite (mz-pibwait 2.4s)
                          // so EVERY collectible + the target breathe identically
                          // and in phase, no more mixed pulse/float rhythms.
                          animation: "mz-pibwait 2.4s ease-in-out infinite",
                        }}
                      >
                        {assets?.part ? (
                          <span
                            className="absolute"
                            style={{
                              inset: "3%",
                              backgroundImage: `url(${assets.part})`,
                              backgroundSize: "contain",
                              backgroundRepeat: "no-repeat",
                              backgroundPosition: "center",
                              imageRendering: "pixelated",
                            }}
                          />
                        ) : (
                          part.emoji ?? "⭐"
                        )}
                      </span>
                    )}
                    {/* sheet robots on seamless boards render as the gliding
                     *  overlay after the cells (cell-render = teleporting) */}
                    {isRobot && !(assets?.robotSheet && seamless) && (
                      <div
                        className={`absolute inset-[8%] rounded-2xl ${seamless ? "" : "bg-white"} flex items-center justify-center`}
                        style={{
                          fontSize: robotGlyph,
                          lineHeight: 1,
                          boxShadow:
                            flash === "bonk"
                              ? "0 0 0 4px #F87171, 0 6px 14px rgba(220,38,38,0.5)"
                              : flash === "win" && !seamless
                                ? "0 0 0 4px #22C55E, 0 0 24px rgba(34,197,94,0.7)"
                                : seamless
                                  ? "none"
                                  : TH.robotShadowIdle,
                          transition: "box-shadow 200ms ease",
                          // Micro-animation classes:
                          //   robo-breathe, always-on gentle idle pulse so
                          //     Robo doesn't feel dead between moves.
                          //   robo-step-*, direction-aware step bounce
                          //     (different keyframe per direction so Robo
                          //     leans the way he's going).
                          //   robo-win, celebratory hop on solve.
                          //   robo-bonk, shake on wall hit.
                          // Sprite-sheet mouse animates via its own frames ,
                          // stacking the emoji-era lean/breathe transforms on
                          // top reads as jitter. Only the win hop stays (it
                          // pairs with the arms-up celebrate frames).
                          animation: flash === "win"
                            ? "robo-win 700ms cubic-bezier(.34,1.56,.64,1)"
                            : assets?.robotSheet
                              ? (flash === "bonk" ? "robo-bonk 280ms ease-in-out" : "none")
                              : flash === "bonk"
                                ? "robo-bonk 280ms ease-in-out"
                                : stepping && moveDir
                                  ? `robo-step-${moveDir} 260ms cubic-bezier(.34,1.56,.64,1)`
                                  : "robo-breathe 2.4s ease-in-out infinite",
                        }}
                      >
                        {!assets?.robot && !assets?.robotSheet && <span aria-hidden>{robotEmoji}</span>}
                        {/* Animated sprite-sheet robot (studio mouse: 4 cols x
                         *  7 rows, idle/walk R/up/down/celebrate/bonk/jump).
                         *  Percentage background math keeps it resolution-free;
                         *  walking left mirrors the right-facing row. */}
                        {assets?.robotSheet ? (
                          <div
                            aria-hidden
                            className="absolute inset-0"
                            style={{ filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))", transform: stepping && moveDir === "left" ? "scaleX(-1)" : undefined }}
                          >
                            <div
                              className={
                                flash === "win"
                                  ? "pibm pibm--celebrate"
                                  : flash === "bonk"
                                    ? "pibm pibm--bonk"
                                    : stepping && moveDir
                                      ? `pibm pibm--walk-${moveDir === "left" ? "right" : moveDir}`
                                      : "pibm pibm--idle"
                              }
                              style={{ width: "100%", height: "100%", backgroundImage: `url(${assets.robotSheet})`, backgroundSize: "400% 700%", imageRendering: assets?.smoothSprite ? "auto" : "pixelated" }}
                            />
                          </div>
                        ) : assets?.robot ? (
                          <div
                            aria-hidden
                            className="absolute inset-0"
                            style={{ backgroundImage: `url(${assets.robot})`, backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", imageRendering: "pixelated", filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}
                          />
                        ) : null}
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
                    {/* emoji burst yields when the sprite-sheet mouse plays its
                     *  own celebrate loop, piling glyphs on the character read
                     *  as overlap clutter ("only the mouse on win"). */}
                    {isRobot && flash === "win" && !assets?.robotSheet && (
                      <div aria-hidden className="absolute inset-0 z-30 pointer-events-none" style={{ overflow: "visible" }}>
                        {WIN_BURST.map((p, bi) => (
                          <span
                            key={bi}
                            className="absolute left-1/2 top-1/2"
                            style={{
                              fontSize: `calc(${robotGlyph} * 0.46)`,
                              lineHeight: 1,
                              animation: `maze-win-burst 780ms ${bi * 35}ms ease-out forwards`,
                              ...({ "--bx": p.x, "--by": p.y } as Record<string, string>),
                            } as CSSProperties}
                          >
                            {p.e}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              },
            )}
            {/* GLIDING sprite-sheet robot: a mirror grid (absolute, same
             *  tracks + centering, ignored by auto-placement) holds one
             *  cell-sized child that translates in cell-units with a
             *  transition, smooth slides between tiles, like the studio,
             *  instead of the cell-to-cell teleport. */}
            {assets?.robotSheet && seamless && (
              <div
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${gridSize.cols}, ${cell})`,
                  gridTemplateRows: `repeat(${gridSize.rows}, ${cell})`,
                  placeContent: "center",
                  zIndex: 20,
                }}
              >
                <div
                  style={{
                    gridColumn: 1,
                    gridRow: 1,
                    position: "relative",
                    transform: `translate(${pos.x * 100}%, ${pos.y * 100}%)`,
                    transition: "transform 480ms linear",
                  }}
                >
                  <div
                    className={`absolute ${assets?.smoothSprite ? "inset-[1%]" : "inset-[8%]"}`}
                    style={{
                      animation: flash === "win"
                        ? "robo-win 700ms cubic-bezier(.34,1.56,.64,1)"
                        : flash === "bonk"
                          ? "robo-bonk 280ms ease-in-out"
                          : "none",
                      filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))",
                      transform: stepping && moveDir === "left" ? "scaleX(-1)" : undefined,
                    }}
                  >
                    <div
                      className={
                        flash === "win"
                          ? "pibm pibm--celebrate"
                          : flash === "bonk"
                            ? "pibm pibm--bonk"
                            : stepping && moveDir
                              ? `pibm pibm--walk-${moveDir === "left" ? "right" : moveDir}`
                              : "pibm pibm--idle"
                      }
                      style={{ width: "100%", height: "100%", backgroundImage: `url(${assets.robotSheet})`, backgroundSize: "400% 700%", imageRendering: assets?.smoothSprite ? "auto" : "pixelated" }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* "Crashed, try again" overlay. Shows when the rocket flew into a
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
        </MaybeScene>

        {/* Keyframes, co-located so the stage is self-contained. */}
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
          /* Robo micro-animations, give the character a heartbeat.
             - breathe: always-on idle pulse, so he feels alive between
               moves instead of frozen.
             - step-<dir>: cell-to-cell bounce. Each direction leans the
               sprite that way mid-flight so movement reads as intent
               instead of teleport.
             - dust: a tiny puff that fades upward from Robo's heel on
               each step. Sells the 'stepping' feel.
             - win: solve-state hop with a slight rotate for joy.
             - bonk: collision shake, kids feel the impact.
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
          /* Sprite-sheet robot (assets.robotSheet, 4x7 grid of 32px cells).
           * background-size 400% 700% -> col x at 0/33.33/66.67/100 percent,
           * row y at multiples of 16.6667 percent. 140ms per walk frame,
           * matching the studio engine. */
          .pibm { background-repeat: no-repeat; background-position: 0% 0%; }
          .pibm--idle { animation: pibm-idle 3.4s infinite; }
          .pibm--walk-right { background-position-y: 16.6667%; animation: pibm-walk4 0.56s steps(4) infinite; }
          .pibm--walk-up { background-position-y: 33.3333%; animation: pibm-walk4 0.56s steps(4) infinite; }
          .pibm--walk-down { background-position-y: 50%; animation: pibm-walk4 0.56s steps(4) infinite; }
          .pibm--celebrate { background-position-y: 66.6667%; animation: pibm-cel 0.48s steps(2) infinite; }
          .pibm--bonk { background-position: 0% 83.3333%; }
          @keyframes pibm-walk4 { from { background-position-x: 0%; } to { background-position-x: 133.3333%; } }
          @keyframes pibm-cel { from { background-position-x: 0%; } to { background-position-x: 66.6667%; } }
          @keyframes pibm-idle { 0%, 91% { background-position-x: 0%; } 91.001%, 100% { background-position-x: 33.3333%; } }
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
          /* Win burst, celebratory particles fly out from the hero the instant
             the program reaches the goal. Works on every board (art OR emoji),
             so it's the universal "YOU DID IT!" cue for all lessons. */
          @keyframes maze-win-burst {
            0%   { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
            25%  { opacity: 1; }
            100% { opacity: 0; transform: translate(calc(-50% + var(--bx)), calc(-50% + var(--by))) scale(1.05); }
          }
        `}</style>
      </div>
    );
  },
);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
