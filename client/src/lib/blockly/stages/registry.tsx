/**
 * Stage registry — maps `lesson.stage` strings to React components.
 *
 * Today: "sprite" (pet + answer buttons, used by Magic Pet) and "maze" (grid
 * + robot, used by Robot Home). New stages drop in by adding an entry here
 * + a new component implementing the same ref contract (`handlers`,
 * `reset`, optionally `getResult`).
 *
 * Each stage owns the shape of its `config` payload — the platform passes
 * it through opaquely from `task.stageConfig` in lesson JSON.
 */

import type { StageHandlers } from "../worker";

export type StageType = "sprite" | "maze";

/** What every stage must expose imperatively. `getResult` is optional and
 *  only meaningful for stages with explicit win conditions (maze, puzzle,
 *  etc.). Sprite-style stages return implicit success via run-completion. */
export type StageRef = {
  handlers: StageHandlers;
  reset(): void;
  getResult?(): "win" | "lose" | "running";
};

export const KNOWN_STAGES: StageType[] = ["sprite", "maze"];

export function isStageType(s: unknown): s is StageType {
  return typeof s === "string" && (KNOWN_STAGES as string[]).includes(s);
}
