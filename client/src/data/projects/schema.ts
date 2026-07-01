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
  "cliff",
  "kitchen",
  "garden-night",
  "livingroom",
  "bookshelf",
]);

/** Workshop slot ids — keep in sync with `WorkshopSlotId` in WorkshopStage.tsx. */
const WorkshopSlotId = z.enum(["rocket", "nose", "body", "fins", "window", "decal"]);

/** Scavenge scenes — keep in sync with `ScavengeScene` in ScavengeStage.tsx. */
const ScavengeScene = z.enum(["meadow", "cave", "forest", "rocky", "night"]);

export const STAGE_TYPES = ["sprite", "maze", "scavenge", "workshop", "cockpit", "teach", "sky"] as const;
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
    trail: z.boolean().optional(),
    /** Artist DRAW puzzle — tiles of the target shape to trace (win = all drawn). */
    drawTarget: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
    /** Free-draw artifact — no target; win once a few tiles are drawn. */
    drawFree: z.boolean().optional(),
    /** When true, the level is only solved if a Call for Pib command was run
     *  (in addition to reaching the target). Makes the Call step require Call. */
    requireCall: z.boolean().optional(),
    /** Where Pib waits on the board (gives "Call for Pib" a visible target). */
    pibPos: z.object({ x: z.number(), y: z.number() }).optional(),
    /** Non-interactive story landmark (e.g. the sleeping cat) rendered large
     *  on a cell. Not a wall — just the scene's stakes, visible on the board. */
    landmark: z.object({ x: z.number(), y: z.number(), emoji: z.string() }).strict().optional(),
    /** Real-art PNG sprites that replace emoji/colour: floor/wall/robot/target. */
    assets: z.object({
      floor: z.string().optional(),
      wall: z.string().optional(),
      robot: z.string().optional(),
      target: z.string().optional(),
      floorBg: z.string().optional(),
      pib: z.string().optional(),
    }).strict().optional(),
    /** Light the walkable route as a golden signal trail (replaces step-icons). */
    signalPath: z.boolean().optional(),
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

/** The "teach" stage renders the step's beats (story / concept / unplugged /
 *  checkpoint / celebrate) — no Blockly, no win. Config is optional metadata. */
const TeachConfig = z
  .object({
    kind: z.enum(["story", "concept", "unplugged", "checkpoint", "celebrate"]).optional(),
    materials: z.array(z.string()).optional(),
  })
  .strict();

/** The "sky" stage — vertical climb. Win = land on `targetFlaps` exactly. In
 *  "cliff" theme, `gaps` are missing ledges you must Jump (+2) over. */
const SkyConfig = z
  .object({
    targetFlaps: z.number().int().positive().optional(),
    free: z.boolean().optional(),
    gaps: z.array(z.number().int().positive()).optional(),
    robotEmoji: z.string().optional(),
    robotImage: z.string().optional(),
    targetEmoji: z.string().optional(),
    theme: z.enum(["sky", "cliff", "stairs"]).optional(),
    bgImage: z.string().optional(),
  })
  .strict();

/** stageType → the schema its stageConfig must satisfy. */
const STAGE_CONFIG_SCHEMAS: Record<(typeof STAGE_TYPES)[number], z.ZodTypeAny> = {
  maze: MazeConfig,
  workshop: WorkshopConfig,
  scavenge: ScavengeConfig,
  cockpit: CockpitConfig,
  sprite: SpriteConfig,
  teach: TeachConfig,
  sky: SkyConfig,
};

// ---------------------------------------------------------------------------
// Theory (the story/teaching panel)
// ---------------------------------------------------------------------------

const TheoryBeat = z.object({
  scene: z.string().optional(),
  image: z.string().optional(),
  caption: z.string().optional(),
  say: z.string().optional(),
  /** When present, this beat is an inline MCQ (a knowledge-check STEP that
   *  renders in the LabConcepts slide — not a popup). The kid taps an answer,
   *  sees feedback, and can only advance once the correct option is chosen. */
  options: z
    .array(
      z.object({
        label: z.string(),
        correct: z.boolean().optional(),
        feedback: z.string().optional(),
      }),
    )
    .optional(),
  /** When set, this beat is a hands-on micro-interaction in the slide canvas
   *  (e.g. "tiny-step" — tap a command, watch Tiny obey). Advancing is gated
   *  until the child completes it. */
  interaction: z.string().optional(),
  /** A text-forward DEFINITION / explainer slide (no visual scene) for ideas
   *  that need to be spelled out, not just illustrated. Renders a term heading
   *  + explanation + optional bullet points. */
  explainer: z
    .object({
      term: z.string().optional(),
      text: z.string(),
      points: z.array(z.string()).optional(),
    })
    .optional(),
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
    /** Teach steps only: a hands-on micro-activity rendered in the RIGHT-rail
     *  stage (e.g. "tiny-step" — tap a command, watch Tiny obey), while the
     *  center teaches. Keeps "doing" on the right where activities live. */
    interaction: z.string().optional(),
    rescuesFriend: z.string().optional(),
    estimatedMinutes: z.number().positive().optional(),
    hints: z.array(z.string()).optional(),
    /** Per-task palette override. Falls back to the project-level `toolbox`.
     *  Lets a mixed lesson swap palettes per step (e.g. maze step → full Move
     *  set, climb step → up + jump + loops). Resolved in AppLabPanel. */
    toolbox: z.string().optional(),
    stageType: StageType.optional(),
    // Validated against the right per-stage schema in `.superRefine` below.
    stageConfig: z.unknown().optional(),
    /** Optional pre-loaded BlockLab program (Blockly workspace-save JSON), e.g.
     *  a broken plan for a debugging step. Opaque blob — loaded by AppLabPanel. */
    starterBlocks: z.unknown().optional(),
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
  toolbox: z.string().optional(),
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
  /** Between-class activities (the post-class framework). Authored as data now;
   *  rendered by the cohort Course-Map later. Each hits ≥3 levers:
   *  reinforce · create · story · parent. */
  postClass: z
    .array(
      z.object({
        id: z.string().optional(),
        type: z.string().optional(),
        title: z.string().optional(),
        prompt: z.string().optional(),
        levers: z.array(z.string()).optional(),
      }),
    )
    .optional(),
});

export type Project = z.infer<typeof ProjectSchema>;
