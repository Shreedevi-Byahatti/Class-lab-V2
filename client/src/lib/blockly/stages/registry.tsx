/**
 * Stage registry, maps `lesson.stage` (or per-task `stageType`) strings to
 * React components.
 *
 * Today:
 *   "sprite"  , pet + answer buttons (Magic Pet)
 *   "maze"    , grid + robot (Robot Home)
 *   "scavenge", side-scrolling natural scene + robot (Robo's Big Day Out
 *                path-walking steps). Same `move`/`pathClear` handlers as
 *                MazeStage so worker dispatch is identical; only the visual
 *                treatment differs (continuous landscape instead of a
 *                visible tile grid).
 *
 * New stages drop in by adding an entry here + a new component implementing
 * the same imperative ref contract (`handlers`, `reset`, optionally
 * `getResult`). Each stage owns the shape of its `config` payload, the
 * platform passes it through opaquely from `task.stageConfig` in lesson
 * JSON.
 */

import type { StageHandlers } from "../worker";

export type StageType = "sprite" | "maze" | "scavenge" | "workshop" | "cockpit" | "teach" | "sky" | "toyroom" | "turtle" | "sink" | "pizza" | "candy" | "tower" | "bridge" | "coord" | "probability" | "linear" | "shootout" | "archery" | "trainer" | "doodle" | "world";

/** What every stage must expose imperatively. `getResult` is optional and
 *  only meaningful for stages with explicit win conditions (maze, scavenge,
 *  puzzle, etc.). Sprite-style stages return implicit success via
 *  run-completion. */
export type StageRef = {
  handlers: StageHandlers;
  reset(): void;
  getResult?(): "win" | "lose" | "running" | "unforced";
};

export const KNOWN_STAGES: StageType[] = [
  "sprite",
  "maze",
  "scavenge",
  "workshop",
  "cockpit",
  "teach",
  "sky",
  "toyroom",
  "turtle",
  "sink",
  "pizza",
  "candy",
  "tower",
  "bridge",
  "coord",
  "shootout",
  "archery",
  "probability",
  "trainer",
  "linear",
  "doodle",
  "world",
];

export function isStageType(s: unknown): s is StageType {
  return typeof s === "string" && (KNOWN_STAGES as string[]).includes(s);
}

/** Stages that share the path-walking contract (tile grid + move/pathClear
 *  handlers + win-on-target). Maze and Scavenge differ only visually, so
 *  call sites that check "is the stage path-shaped?" use this helper. */
export function isPathStage(s: StageType | undefined): boolean {
  return s === "maze" || s === "scavenge";
}

/** Stages that report a getResult() so the AppLabRun loop can mark the
 *  task complete at program end. Includes path stages plus the build/flight
 *  stages, anything but the legacy "sprite" stage which uses implicit
 *  run-success completion. */
export function hasGetResult(s: StageType | undefined): boolean {
  return s === "maze" || s === "scavenge" || s === "workshop" || s === "cockpit" || s === "sky" || s === "toyroom" || s === "turtle" || s === "sink" || s === "pizza" || s === "bridge" || s === "coord" || s === "probability" || s === "linear" || s === "shootout" || s === "archery" || s === "trainer" || s === "doodle" || s === "world";
}
