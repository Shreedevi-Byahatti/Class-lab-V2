/**
 * The registry of MATH stages (worlds where the child engages IN the stage
 * itself rather than programming it, so the workspace shows the activity on the
 * centre board and mounts no BlockLab).
 *
 * WHY THIS FILE EXISTS: the workspace previously hardcoded `lesson.stage ===
 * "pizza"` in six places (math-board switch, CTA label, tab chrome, win
 * auto-complete, redo-reset, celebration mascot), which meant the platform had
 * room for exactly ONE math world. Adding a second world without this registry
 * would mean copying those six string checks. Each new math world now adds one
 * entry here and nothing else in the workspace changes.
 *
 * To add a math world: register the stage in `lib/blockly/stages/registry.tsx`
 * as usual, add its `stageConfig` schema in `data/projects/schema.ts`, then add
 * one row below.
 */

export type MathStageMeta = {
  /** Workspace tab label (with icon) for the centre activity board. */
  tabLabel: string;
  /** Same label without the icon, for the compact/narrow tab. */
  tabText: string;
  /** Tab tint, matches the world's key art. */
  tint: string;
  /** The step CTA that flips the centre board to the activity. Math boards get
   *  a world-specific verb ("Make the pizza") instead of the generic "Let's
   *  try", because the activity IS the lesson, not a coding sandbox. */
  cta: string;
  /** Celebration mascot on the win splash. */
  mascot: string;
  /** Whether tapping "redo" should reset the board. Pizza resets so the rail
   *  customer returns to WAITING; coding mazes deliberately leave the solved
   *  board in place. New math worlds default to resetting. */
  resetOnRedo: boolean;
};

export const MATH_STAGES: Record<string, MathStageMeta> = {
  pizza: {
    tabLabel: "🍕 Nonna's Pizza",
    tabText: "Nonna's Pizza",
    tint: "#e8853a",
    cta: "🍕 Make the pizza! →",
    mascot: "🍕",
    resetOnRedo: true,
  },
  merge: {
    tabLabel: "🍑 Nonno's Orchard",
    tabText: "Nonno's Orchard",
    tint: "#d98324",
    cta: "🍑 Fill the crate! →",
    mascot: "🍑",
    resetOnRedo: true,
  },
  tower: {
    tabLabel: "🧱 The Tower",
    tabText: "The Tower",
    tint: "#4a7fb5",
    cta: "🧱 Build it! →",
    mascot: "🧱",
    resetOnRedo: true,
  },
};

/** True when this lesson's world is a math stage (no BlockLab, activity on the
 *  centre board). Accepts a lesson `stage` or a task `stageType`. */
export function isMathStage(stage: string | undefined | null): boolean {
  return !!stage && Object.prototype.hasOwnProperty.call(MATH_STAGES, stage);
}

/** Chrome for a math world, or undefined for coding stages. */
export function mathStageMeta(stage: string | undefined | null): MathStageMeta | undefined {
  return stage ? MATH_STAGES[stage] : undefined;
}
