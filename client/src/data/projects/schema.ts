/**
 * Lesson/project schema — the contract every project JSON in this folder must
 * satisfy. Today a project is a ~1,000-line hand-authored JSON whose `stageConfig`
 * is an opaque blob: a typo like `gridSize.col` (instead of `cols`) silently ships
 * a broken level to a live classroom. This schema turns those mistakes into a
 * `pnpm validate:lessons` failure at commit time instead of a confused 6-year-old.
 *
 * Design: lenient where the format is still evolving (top-level project/task fields
 * are stripped, not rejected, so adding a field later doesn't require a schema bump),
 * strict where we know the full field set (the per-stage `stageConfig` objects are
 * `.strict()`, so an unknown/misspelled key IS an error — that's the whole point).
 *
 * Stage config shapes are kept in lockstep with the engine's TypeScript types:
 *   - MazeConfig      → lib/blockly/stages/MazeStage.tsx
 *   - WorkshopConfig  → lib/blockly/stages/WorkshopStage.tsx
 *   - ScavengeConfig  → lib/blockly/stages/ScavengeStage.tsx
 *   - CockpitConfig   → lib/blockly/stages/CockpitStage.tsx
 * If you add a field or a theme there, add it here too — keeping them in sync is
 * the feature, not the friction.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** A grid cell. Origin top-left, +x right, +y down. */
const Cell = z
  .object({ x: z.number().int().nonnegative(), y: z.number().int().nonnegative() })
  .strict();

const GridSize = z
  .object({ cols: z.number().int().positive(), rows: z.number().int().positive() })
  .strict();

/** Maze theme names — keep in sync with `ThemeName` in MazeStage.tsx. */
const ThemeName = z.enum([
  "garden",
  "forest",
  "meadow",
  "cave",
  "night",
  "space",
  "flashlight",
  "party",
]);

/** Workshop slot ids — keep in sync with `WorkshopSlotId` in WorkshopStage.tsx. */
const WorkshopSlotId = z.enum(["rocket", "nose", "body", "fins", "window", "decal"]);

/** Scavenge scenes — keep in sync with `ScavengeScene` in ScavengeStage.tsx. */
const ScavengeScene = z.enum(["meadow", "cave", "forest", "rocky", "night"]);

export const STAGE_TYPES = ["sprite", "maze", "scavenge", "workshop", "cockpit"] as const;
export const StageType = z.enum(STAGE_TYPES);

// ---------------------------------------------------------------------------
// Per-stage config (strict — unknown keys are errors)
// ---------------------------------------------------------------------------

const MazeConfig = z
  .object({
    gridSize: GridSize,
    startPos: Cell,
    targetPos: Cell,
    obstacles: z.array(Cell).optional(),
    collectibles: z
      .array(Cell.extend({ emoji: z.string().optional() }).strict())
      .optional(),
    movingObstacles: z
      .array(z.object({ path: z.array(Cell).min(1), emoji: z.string().optional() }).strict())
      .optional(),
    robotEmoji: z.string().optional(),
    targetEmoji: z.string().optional(),
    wallEmoji: z.string().optional(),
    crashOnWall: z.boolean().optional(),
    fogOfWar: z.boolean().optional(),
    visionRadius: z.number().int().positive().optional(),
    theme: ThemeName.optional(),
    solvedTheme: ThemeName.optional(),
  })
  .strict();

const WorkshopConfig = z
  .object({
    requiredSlots: z.array(WorkshopSlotId).optional(),
    filledSlots: z
      .record(
        WorkshopSlotId,
        z
          .object({
            emoji: z.string().optional(),
            imageUrl: z.string().optional(),
            prompt: z.string().optional(),
            error: z.string().optional(),
          })
          .strict(),
      )
      .optional(),
    goalHint: z.string().optional(),
    scene: z.enum(["workshop", "launchpad"]).optional(),
  })
  .strict();

const ScavengeConfig = z
  .object({
    gridSize: GridSize,
    startPos: Cell,
    targetPos: Cell,
    obstacles: z.array(Cell.extend({ emoji: z.string().optional() }).strict()).optional(),
    scene: ScavengeScene.optional(),
    robotEmoji: z.string().optional(),
    targetEmoji: z.string().optional(),
    goalHint: z.string().optional(),
  })
  .strict();

const CockpitConfig = z
  .object({
    destinationEmoji: z.string().optional(),
    destinationLabel: z.string().optional(),
    asteroidCount: z.number().int().positive().optional(),
    speed: z.number().positive().optional(),
    goalHint: z.string().optional(),
    movesToWin: z.number().int().positive().optional(),
  })
  .strict();

/** The sprite stage (parked Magic Pet) has no grounded config type yet — accept
 *  any object rather than fabricate constraints we can't verify. */
const SpriteConfig = z.object({}).passthrough();

/** stageType → the schema its stageConfig must satisfy. */
const STAGE_CONFIG_SCHEMAS: Record<(typeof STAGE_TYPES)[number], z.ZodTypeAny> = {
  maze: MazeConfig,
  workshop: WorkshopConfig,
  scavenge: ScavengeConfig,
  cockpit: CockpitConfig,
  sprite: SpriteConfig,
};

// ---------------------------------------------------------------------------
// Theory (the story/teaching panel)
// ---------------------------------------------------------------------------

const TheoryBeat = z.object({
  scene: z.string().optional(),
  caption: z.string().optional(),
  say: z.string().optional(),
});

const Theory = z.object({
  title: z.string(),
  graphic: z.string().optional(),
  body: z.string(),
  beats: z.array(TheoryBeat).optional(),
});

// ---------------------------------------------------------------------------
// Task
// ---------------------------------------------------------------------------

const Task = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    instructions: z.string().min(1),
    whatYoullLearn: z.string().optional(),
    conceptIds: z.array(z.string()).optional(),
    introducesConcept: z.string().optional(),
    rescuesFriend: z.string().optional(),
    estimatedMinutes: z.number().positive().optional(),
    hints: z.array(z.string()).optional(),
    stageType: StageType.optional(),
    // Validated against the right per-stage schema in `.superRefine` below.
    stageConfig: z.unknown().optional(),
    theory: Theory.optional(),
    cta: z
      .object({
        action: z.string(),
        label: z.string().optional(),
        videoUrl: z.string().optional(),
      })
      .optional(),
  })
  .superRefine((task, ctx) => {
    if (!task.stageType) {
      // No stage (e.g. a CTA/wrap task) — a stray stageConfig is a likely mistake.
      if (task.stageConfig !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stageConfig"],
          message: "stageConfig present but task has no stageType",
        });
      }
      return;
    }
    const schema = STAGE_CONFIG_SCHEMAS[task.stageType];
    const result = schema.safeParse(task.stageConfig ?? {});
    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue({ ...issue, path: ["stageConfig", ...issue.path] });
      }
    }
  });

// ---------------------------------------------------------------------------
// Project (top level)
// ---------------------------------------------------------------------------

export const ProjectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  ageBand: z.string().optional(),
  estimatedMinutes: z.number().positive().optional(),
  stage: StageType.optional(),
  sidebarMode: z.string().optional(),
  thumbnail: z.string().optional(),
  outputs: z
    .object({
      primary: z.string().optional(),
      portfolioThumbnail: z.string().optional(),
    })
    .optional(),
  outcomes: z
    .object({
      skills: z.array(z.string()).optional(),
      concepts: z.array(z.string()).optional(),
      tools: z.array(z.string()).optional(),
    })
    .optional(),
  crew: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string(),
        emoji: z.string().optional(),
        tagline: z.string().optional(),
        voiceLine: z.string().optional(),
      }),
    )
    .optional(),
  tasks: z.array(Task).min(1, "a project needs at least one task"),
});

export type Project = z.infer<typeof ProjectSchema>;
