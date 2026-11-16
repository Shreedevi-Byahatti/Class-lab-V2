import doodleReference from "../doodle-reference-scenes.json";
/**
 * Lesson/project schema, the contract every project JSON in this folder must
 * satisfy. Today a project is a ~1,000-line hand-authored JSON whose `stageConfig`
 * is an opaque blob: a typo like `gridSize.col` (instead of `cols`) silently ships
 * a broken level to a live classroom. This schema turns those mistakes into a
 * `pnpm validate:lessons` failure at commit time instead of a confused 6-year-old.
 *
 * Design: lenient where the format is still evolving (top-level project/task fields
 * are stripped, not rejected, so adding a field later doesn't require a schema bump),
 * strict where we know the full field set (the per-stage `stageConfig` objects are
 * `.strict()`, so an unknown/misspelled key IS an error, that's the whole point).
 *
 * Stage config shapes are kept in lockstep with the engine's TypeScript types:
 *   - MazeConfig      → lib/blockly/stages/MazeStage.tsx
 *   - WorkshopConfig  → lib/blockly/stages/WorkshopStage.tsx
 * If you add a field or a theme there, add it here too, keeping them in sync is
 * the feature, not the friction.
 */
import { z } from "zod";
import { validatorRuleIsWellFormed } from "../../lib/validatorOps";
import { HATCH_BOARDS } from "../../lib/hatch/types";
import { BUDDY_BOARDS } from "../../lib/buddy/boards";
import { CLAIM_SIM_IDS, claimConfigIssues } from "../../lib/buddy/claimSims";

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

/** Maze theme names, keep in sync with `ThemeName` in MazeStage.tsx. */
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
  "livingroom-night",
  "bookshelf",
  "leaf-wall",
  "stone-stairs",
  "rooftop",
]);

/** Workshop slot ids, keep in sync with `WorkshopSlotId` in WorkshopStage.tsx. */
const WorkshopSlotId = z.enum(["rocket", "nose", "body", "fins", "window", "decal"]);

export const STAGE_TYPES = ["sprite", "maze", "workshop", "teach", "sink", "pizza", "candy", "tower", "bridge", "coord", "shootout", "archery", "probability", "linear", "trainer", "doodle", "world", "yard"] as const;
export const StageType = z.enum(STAGE_TYPES);

// ---------------------------------------------------------------------------
// Per-stage config (strict, unknown keys are errors)
// ---------------------------------------------------------------------------

const MazeConfig = z
  .object({
    gridSize: GridSize,
    startPos: Cell,
    targetPos: Cell,
    obstacles: z.array(Cell.extend({ emoji: z.string().optional(), asset: z.string().optional() }).strict()).optional(),
    collectibles: z
      .array(Cell.extend({ emoji: z.string().optional() }).strict())
      .optional(),
    movingObstacles: z
      .array(z.object({ path: z.array(Cell).min(1), emoji: z.string().optional() }).strict())
      .optional(),
    robotEmoji: z.string().optional(),
    targetEmoji: z.string().optional(),
    wallEmoji: z.string().optional(),
    counterLabel: z.string().optional(),
    crashOnWall: z.boolean().optional(),
    /** EXACT-solution mode: run the WHOLE program (don't stop the instant the
     *  robot first touches the goal) and win ONLY if it ENDS on the target. So
     *  extra/needless blocks that overshoot the goal FAIL — the child must
     *  write the precise program. Pair with crashOnWall (wrong turns crash). */
    runToEnd: z.boolean().optional(),
    /** Dressed-scene max cell size (px): bumps a small-grid board so it doesn't
     *  render tiny. Optional; default keeps SceneBackdrop's own cap. */
    maxCell: z.number().optional(),
    fogOfWar: z.boolean().optional(),
    visionRadius: z.number().int().positive().optional(),
    /** VARIABLE (L6), a child-authored counter that gates the win. The
     *  `🍞 add 1 to Crumbs` block calls `changeVar`; when `gateCount` is set the
     *  home door stays LOCKED until `varValue >= gateCount`. Forces the child to
     *  actually build the value, not just walk. `varLabel` names the badge. */
    gateCount: z.number().int().positive().optional(),
    varLabel: z.string().optional(),
    /** FORCING (concept mastery, read in the run path by AppLabPanel).
     *  `maxBlocks`: a brute-force/stacked solution still WINS but earns only 2★;
     *  staying within budget (the loop / fewest-blocks path) earns 3★.
     *  `requireBlockType`: block types the 3★ solution must contain
     *  (e.g. `["controls_repeat_ext"]` to force a loop, or
     *  `["controls_if","sensor_cat_looking"]` to force an if/else that senses).
     *  `forcingHint`: the nudge shown when the goal is reached without the
     *  required construct (defaults to the loop message when unset). */
    maxBlocks: z.number().int().positive().optional(),
    requireBlockType: z.array(z.string()).optional(),
    forcingHint: z.string().optional(),
    /** STEALTH (L5), a guard cat whose gaze swings. `pattern` (true=looking)
     *  cycles one beat per Tiny action; `move` while looking = caught. Winning
     *  program: `if cat looking → hold still, else → move`. When `random` is
     *  set, a FRESH gaze schedule is rolled each run (probability
     *  `lookProbability`, default 0.5) so a hardcoded move/hold sequence can't
     *  survive, only the sensor does. `pattern` is then optional. */
    stealth: z
      .object({
        guard: Cell.extend({
          emoji: z.string().optional(),
          /** Eyes-open sprite (looking) / eyes-shut sprite (safe). */
          asset: z.string().optional(),
          assetShut: z.string().optional(),
          /** Cushion/bed sprite rendered under the guard (the cat's spot). */
          bed: z.string().optional(),
        }).strict(),
        pattern: z.array(z.boolean()).min(1).optional(),
        random: z.boolean().optional(),
        lookProbability: z.number().min(0).max(1).optional(),
        /** Creaky floorboards, x-positions on the crossing row that squeak.
         *  Stepping onto one wakes the cat (caught); `jump` hops over it. */
        creakyX: z.array(z.number()).optional(),
        /** Weave step (the L5 finale), a 2-D staircase where one safe step is
         *  two moves (right + up), with the gaze sampled once per turn so the
         *  two-move else stays fair. */
        weaveStep: z.boolean().optional(),
      })
      .strict()
      .optional(),
    theme: ThemeName.optional(),
    solvedTheme: ThemeName.optional(),
    trail: z.boolean().optional(),
    /** Artist DRAW puzzle, tiles of the target shape to trace (win = all drawn). */
    drawTarget: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
    /** Free-draw artifact, no target; win once a few tiles are drawn. */
    drawFree: z.boolean().optional(),
    /** When true, the level is only solved if a Call for Pib command was run
     *  (in addition to reaching the target). Makes the Call step require Call. */
    requireCall: z.boolean().optional(),
    /** Where Pib waits on the board (gives "Call for Pib" a visible target). */
    pibPos: z.object({ x: z.number(), y: z.number() }).optional(),
    /** Non-interactive story landmark (e.g. the sleeping cat) rendered large
     *  on a cell. Not a wall, just the scene's stakes, visible on the board. */
    landmark: z.object({
      x: z.number(), y: z.number(), emoji: z.string(),
      /** Sprite that replaces the emoji on the board (emoji stays the fallback). */
      asset: z.string().optional(),
    }).strict().optional(),
    /** Real-art PNG sprites that replace emoji/colour: floor/wall/robot/target. */
    assets: z.object({
      floor: z.string().optional(),
      wall: z.string().optional(),
      robot: z.string().optional(),
      target: z.string().optional(),
      floorBg: z.string().optional(),
      pib: z.string().optional(),
      /** Sprite sheet (4 cols x 7 rows, 32px cells) animating the robot:
       *  idle / walk x4 dirs / celebrate / bonk / jump. Falls back to `robot`. */
      robotSheet: z.string().optional(),
      /** Sprite for collectible parts, replaces each collectible's emoji on
       *  the board so crumbs share the goal's art style. */
      part: z.string().optional(),
      /** A single painted SCENE image drawn as one cover background behind the
       *  whole board (not a per-cell tile); cells go transparent so the robot
       *  walks ON the scene. */
      sceneBg: z.string().optional(),
      /** Render the robot sprite crisply (`auto`) instead of the default
       *  nearest-neighbour `pixelated`. Set true ONLY for smooth vector sheets
       *  (robo-junior); leave unset for true pixel-art (Tiny's 32px mouse). */
      smoothSprite: z.boolean().optional(),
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
    /** Build theme, "rocket" (Robo) or "kit" (the football kit designer). */
    theme: z.enum(["rocket", "kit"]).optional(),
  })
  .strict();

/** The sprite stage (parked Magic Pet) has no grounded config type yet, accept
 *  any object rather than fabricate constraints we can't verify. */
const SpriteConfig = z.object({}).passthrough();

/** The "teach" stage renders the step's beats (story / concept / unplugged /
 *  checkpoint / celebrate), no Blockly, no win. Config is optional metadata. */
const TeachConfig = z
  .object({
    kind: z.enum(["story", "concept", "unplugged", "checkpoint", "celebrate"]).optional(),
    materials: z.array(z.string()).optional(),
  })
  .strict();

/** SinkStage (L4 events), Tiny walks a sink lane; drips fall on `drips` tiles;
 *  tap Tiny to `dodge`. See SinkStage.tsx. */
const SinkConfig = z
  .object({
    length: z.number().int().min(2),
    drips: z.array(z.number().int().nonnegative()).optional(),
    /** Events v2, tiles with clutter in the path (needs a `when 🪥` rule). */
    clutter: z.array(z.number().int().nonnegative()).optional(),
    dodgeWindowMs: z.number().int().positive().optional(),
    robotEmoji: z.string().optional(),
    dripEmoji: z.string().optional(),
    clutterEmoji: z.string().optional(),
    exitEmoji: z.string().optional(),
    assets: z.object({
      robot: z.string().optional(),
      drip: z.string().optional(),
      clutter: z.string().optional(),
      exit: z.string().optional(),
      ledge: z.string().optional(),
      wall: z.string().optional(),
      pipe: z.string().optional(),
      leak: z.string().optional(),
      cabinet: z.string().optional(),
      dressing: z.array(z.string()).optional(),
      /** Décor hanging on the wall above the pipe (mirror, towel, …). */
      wallDecor: z.array(z.string()).optional(),
      /** Sprite sheet (4x7, maze layout) animating walk / jump / idle. */
      robotSheet: z.string().optional(),
    }).strict().optional(),
  })
  .strict();


/** The "pizza" stage (Fraction Pizzeria, G4-5). A SCENE ROUTER: the same rail
 *  stage transforms per activity. `scene` picks the playable area, "ambient"
 *  (a living pizzeria that just runs on teach/story steps) or an interactive
 *  scene (slicing / topping / serving) the child works in. The interactive
 *  scenes carry their own fraction target + report getResult/onWin. */
const PizzaConfig = z
  .object({
    /** Which playable area. Default "ambient" (no interaction, the world is
     *  alive while the child reads the story on the left). */
    scene: z.enum(["ambient", "slicing", "topping", "serving", "compare", "capstone", "array", "groups"]).optional(),
    /** Slicing scene, cut the pizza into this many EQUAL parts (the whole). */
    slices: z.number().int().positive().optional(),
    /** Topping scene, a set of `spots`; cover `topNumerator/topDenominator`
     *  of them (fraction of a COLLECTION). `topping` = the emoji/name. */
    spots: z.number().int().positive().optional(),
    topNumerator: z.number().int().nonnegative().optional(),
    topDenominator: z.number().int().positive().optional(),
    topping: z.string().optional(),
    /** Serving scene, share the (pre-sliced) pizza among this many guests. */
    serveGuests: z.number().int().positive().optional(),
    /** Compare scene, pick the BIGGER of two fractions (unit fractions if m omitted). */
    compareA: z.object({ n: z.number().int().positive(), m: z.number().int().positive().optional() }).optional(),
    compareB: z.object({ n: z.number().int().positive(), m: z.number().int().positive().optional() }).optional(),
    /** Capstone scene, several topping orders, each a fraction of the `spots`;
     *  the child builds one signature pizza (the fractions combine to a whole). */
    orders: z
      .array(z.object({ topping: z.string(), num: z.number().int().positive(), den: z.number().int().positive() }))
      .optional(),
    /** Array scene (multiplication), a rectangular tray of `rows` × `cols`.
     *  Placement is ROW-ATOMIC (a tap fills a whole row of `cols`), so unequal
     *  rows are unbuildable; `total` (optional) is validated to equal rows*cols. */
    rows: z.number().int().positive().optional(),
    cols: z.number().int().positive().optional(),
    /** Groups scene (multiplication / division), `mode` picks the model:
     *  build (G equal groups of K), fix (equalize SliceBot's ragged groups),
     *  share (partition ÷, deal `total` among `groups`), group (measurement ÷ ,
     *  pack `total` into boxes of `perGroup`). Placement is GROUP-ATOMIC. */
    groups: z.number().int().positive().optional(),
    perGroup: z.number().int().positive().optional(),
    total: z.number().int().positive().optional(),
    mode: z.enum(["build", "fix", "share", "group"]).optional(),
    /** Story order line shown in the scene (the fair-share reason). */
    orderText: z.string().optional(),
    /** Nudge shown when the child gets it wrong (e.g. unequal parts). */
    forcingHint: z.string().optional(),
  })
  .strict()
  // The slice mechanic makes 2 slices per cut, so only EVEN targets are reachable
  // (odd would soft-lock the child). Reviewer-flagged footgun.
  .refine((d) => d.slices === undefined || d.slices === 1 || d.slices % 2 === 0, {
    message: "pizza `slices` must be even (the cut mechanic makes 2 slices per cut)",
    path: ["slices"],
  })
  // Topping must be an exact fraction of the set: denominator divides the spots,
  // numerator ≤ denominator (else the target rounds to a mathematically wrong count).
  .refine(
    (d) => {
      if (d.scene !== "topping") return true;
      const N = d.spots ?? 8;
      const den = d.topDenominator ?? 2;
      const num = d.topNumerator ?? 1;
      return num <= den && N % den === 0;
    },
    { message: "topping: `spots` must be divisible by `topDenominator`, and `topNumerator` ≤ `topDenominator`", path: ["spots"] },
  )
  // Capstone: every order must be an exact fraction of the spots (denominator
  // divides the spots, numerator ≤ denominator) and the fractions can't exceed
  // one whole pizza (their placed counts must sum to ≤ the spots).
  .refine(
    (d) => {
      if (d.scene !== "capstone" || !d.orders) return true;
      const N = d.spots ?? 8;
      let sum = 0;
      for (const o of d.orders) {
        if (o.num > o.den || N % o.den !== 0) return false;
        sum += Math.round((N * o.num) / o.den);
      }
      return sum <= N;
    },
    { message: "capstone: each order's `den` must divide `spots`, `num` ≤ `den`, and the fractions must sum to ≤ one whole", path: ["orders"] },
  )
  // ── Multiplication/division (array + groups), the STATIC forcing guards that
  //    stop an impossible / soft-locking config from ever shipping to a live kid
  //    (mirrors the slicing/topping/capstone refines above). ──
  // Array: fits the board AND (if `total` is stated) equals rows*cols exactly.
  .refine(
    (d) => {
      if (d.scene !== "array") return true;
      const r = d.rows ?? 0, c = d.cols ?? 0;
      // dims capped at 8 so a degenerate 30×1 / 2×15 tray can't validate + clip off-frame.
      if (r < 1 || c < 1 || r > 8 || c > 8 || r * c > 30) return false;
      return d.total === undefined || d.total === r * c;
    },
    { message: "array: needs rows 1-8, cols 1-8, rows*cols≤30, and `total` (if set) === rows*cols", path: ["rows"] },
  )
  // Groups: `mode` is required, and each mode's numbers must be feasible/divisible
  // AND non-degenerate (else validate:lessons waves through a soft-lock or an
  // already-solved board, the exact footguns these refines exist to stop).
  .refine(
    (d) => {
      if (d.scene !== "groups") return true;
      const g = d.groups ?? 0, k = d.perGroup ?? 0, t = d.total ?? 0;
      switch (d.mode) {
        case "build": // G equal groups of K
          return g >= 2 && k >= 1 && g * k <= 30 && (t === 0 || t === g * k);
        case "fix": // equalize a ragged split, needs ≥2 groups AND ≥2 per group to BE ragged
          return g >= 2 && k >= 2 && g * k <= 30 && (t === 0 || t === g * k);
        case "share": // partition ÷ : deal `total` fairly among `groups`
          return t >= 1 && t <= 30 && g >= 2 && t % g === 0;
        case "group": // measurement ÷ : pack `total` into boxes of `perGroup`
          return t >= 1 && t <= 30 && k >= 2 && t % k === 0;
        default:
          return false; // `mode` is required for a groups scene
      }
    },
    { message: "groups: build (groups≥2, groups*perGroup≤30, total===groups*perGroup) · fix (same + perGroup≥2 so it's actually ragged) · share (total≤30, groups≥2, total%groups===0) · group (total≤30, perGroup≥2, total%perGroup===0)", path: ["mode"] },
  );

/** The "candy" stage ("Tiny's Candy Shop", NUMBER BONDS, G1). A tap manipulative
 *  in the PizzaStage family (the kid taps two jars to fill two trays; no blocks).
 *  Teaches part-part-whole: tray1 + tray2 = target, with a live ten-frame + bond
 *  cherry + equation. Two forcing moves: exact-target win (difference scaffold),
 *  and a "make it a DIFFERENT way" phase that rejects a repeated bond or its flip.
 *  Kept in lockstep with `CandyConfig` in lib/blockly/stages/CandyStage.tsx. */
const CandyConfig = z
  .object({
    /** The whole to make (omit for mode:"create", where the child picks it). */
    target: z.number().int().positive().optional(),
    /** Pre-fill one tray so the child finds the MISSING part (counting-on). */
    prefill: z
      .object({ tray: z.union([z.literal(1), z.literal(2)]), count: z.number().int().nonnegative() })
      .strict()
      .optional(),
    customer: z.enum(["bella", "remy", "finn", "poppy", "kip", "olive"]).optional(),
    orderText: z.string().optional(),
    extOrderText: z.string().optional(),
    doneText: z.string().optional(),
    /** 2 = after the first win, ask for the same total a DIFFERENT way. */
    phases: z.union([z.literal(1), z.literal(2)]).optional(),
    requireDistinctSplits: z.boolean().optional(),
    usedAlready: z.array(z.array(z.number().int().nonnegative()).length(2)).optional(),
    requireBothParts: z.boolean().optional(),
    orderSplit: z.object({ pink: z.number().int().nonnegative().optional(), blue: z.number().int().nonnegative().optional() }).optional(),
    requireTenPart: z.boolean().optional(),
    orderHint: z.string().optional(),
    tenOnly: z.boolean().optional(),
    /** Scaffold: child must TAP the total to finish "a + b = ?" before giving (predict + author). */
    askTotal: z.boolean().optional(),
    maxPerTray: z.number().int().positive().optional(),
    /** Ten-frame size (defaults to 5 for targets ≤5, else 10). */
    frame: z.number().int().positive().optional(),
    /** "create" = the child taps a number, then builds its whole bond family. */
    mode: z.enum(["make", "create"]).optional(),
    chooseFrom: z.array(z.number().int().positive()).optional(),
  })
  .strict()
  // make-mode needs a target ≥ 2 so at least two distinct bonds exist.
  .refine((d) => d.mode === "create" || (d.target ?? 0) >= 2, {
    message: "candy make-mode needs `target` ≥ 2", path: ["target"],
  })
  // the target must be reachable within the two trays.
  .refine((d) => (d.target ?? 2) <= 2 * (d.maxPerTray ?? 16), {
    message: "candy `target` must be ≤ 2 × maxPerTray", path: ["target"],
  })
  // a prefill can't already meet/exceed the target (soft-lock / pre-win).
  .refine((d) => !d.prefill || (d.target ?? 0) > d.prefill.count, {
    message: "candy `prefill.count` must be less than `target`", path: ["prefill"],
  })
  // the ten-frame must be at least as big as the target.
  .refine((d) => d.mode === "create" || (d.frame ?? 10) >= (d.target ?? 0), {
    message: "candy `frame` must be ≥ `target`", path: ["frame"],
  })
  // create-mode's number picker must offer at least one valid number (≥ 2), or the
  // child is stranded on an empty picker with no way forward.
  .refine(
    (d) => d.mode !== "create" || (Array.isArray(d.chooseFrom) && d.chooseFrom.length > 0 && d.chooseFrom.every((n) => n >= 2)),
    { message: "candy create-mode needs `chooseFrom` with ≥ 1 number, each ≥ 2", path: ["chooseFrom"] },
  );

/** stageConfig for a "tower" task — Grade-2 place value ("Maya's Tower Crew").
 *  Kept in lockstep with `TowerConfig` in lib/blockly/stages/TowerStage.tsx. */
const TowerConfig = z
  .object({
    mode: z.enum(["build", "compare", "create"]).optional(),
    target: z.number().int().min(1).max(999).optional(),
    preload: z.number().int().min(0).max(9).optional(),
    twoDigit: z.boolean().optional(),
    holdTopOut: z.boolean().optional(),
    compareA: z.number().int().min(1).max(999).optional(),
    compareB: z.number().int().min(1).max(999).optional(),
    chooseFrom: z.array(z.number().int().min(1).max(999)).optional(),
    builderName: z.string().max(24).optional(),
    ambient: z.boolean().optional(),
    earnTopOut: z.boolean().optional(),
  })
  .strict()
  .refine((d) => d.mode === "compare" || d.mode === "create" || d.target != null, { message: "tower build mode needs a target" })
  .refine((d) => d.mode !== "create" || (Array.isArray(d.chooseFrom) && d.chooseFrom.length > 0), { message: "tower create mode needs a non-empty chooseFrom" })
  .refine((d) => d.mode === "compare" || d.preload == null || (d.target ?? 0) > d.preload, { message: "tower preload must be less than target (else the build soft-locks)" })
  .refine((d) => d.mode !== "compare" || (d.compareA != null && d.compareB != null), { message: "tower compare mode needs compareA and compareB" })
  .refine((d) => d.mode !== "compare" || d.compareA !== d.compareB, { message: "tower compare needs two different numbers" });

/** stageConfig for a "bridge" task — Grade-4 fractions ("Bridge-Builder").
 *  Kept in lockstep with `BridgeConfig` in lib/blockly/stages/BridgeStage.tsx. */
const BridgeFrac = z.object({ n: z.number().int().min(1).max(20), m: z.number().int().min(0).max(20).optional() }).strict();

/** One bridge puzzle (a single scene). Also the element type of a guided-practice
 *  `puzzles[]` sequence, so each puzzle's scene requirements are validated. */
const BridgePuzzle = z
  .object({
    scene: z.enum(["ambient", "cut", "compare", "span"]).optional(),
    parts: z.number().int().min(2).max(12).optional(),
    a: BridgeFrac.optional(),
    b: BridgeFrac.optional(),
    num: z.number().int().min(1).max(20).optional(),
    den: z.number().int().min(2).max(20).optional(),
    start: z.number().int().min(0).max(20).optional(),
    pick: z.boolean().optional(),
    orderText: z.string().max(120).optional(),
  })
  .strict()
  .refine((d) => d.scene !== "cut" || d.parts != null, { message: "bridge cut needs parts" })
  .refine((d) => d.scene !== "compare" || (!!d.a && !!d.b), { message: "bridge compare needs a and b" })
  .refine((d) => d.scene !== "span" || d.den != null, { message: "bridge span needs den" })
  .refine((d) => d.scene !== "span" || d.pick === true || (d.num != null && d.num <= (d.den ?? 0)), { message: "bridge span needs num<=den (unless pick mode)" })
  .refine((d) => d.start == null || (d.num != null && d.start >= 0 && d.start < d.num), { message: "bridge span start must be 0<=start<num" });

const BridgeConfig = z
  .object({
    scene: z.enum(["ambient", "cut", "compare", "span"]).optional(),
    parts: z.number().int().min(2).max(12).optional(),
    a: BridgeFrac.optional(),
    b: BridgeFrac.optional(),
    num: z.number().int().min(1).max(20).optional(),
    den: z.number().int().min(2).max(20).optional(),
    /** SPAN prefill (subtraction): planks 0..start are pre-laid; the child lays
     *  only the remaining num-start, and the readout frames it as num/den minus
     *  start/den. Requires num; 0 <= start < num. */
    start: z.number().int().min(0).max(20).optional(),
    /** SPAN "build your own" (create): 2-3 target buttons let the child pick the
     *  goal, then span to it. In pick mode `num` is not required (the child picks). */
    pick: z.boolean().optional(),
    orderText: z.string().max(120).optional(),
    /** GUIDED-PRACTICE sequence: run these puzzles back-to-back in ONE step, the
     *  child advancing on each win; the step completes after the last. When set,
     *  the top-level scene fields are ignored (each puzzle carries its own). */
    puzzles: z.array(BridgePuzzle).min(2).max(6).optional(),
  })
  .strict()
  .refine((d) => d.puzzles != null || d.scene != null, { message: "bridge needs a scene, or a puzzles[] sequence" })
  .refine((d) => d.puzzles != null || d.scene !== "cut" || d.parts != null, { message: "bridge cut needs parts" })
  .refine((d) => d.puzzles != null || d.scene !== "compare" || (!!d.a && !!d.b), { message: "bridge compare needs a and b" })
  .refine((d) => d.puzzles != null || d.scene !== "span" || d.den != null, { message: "bridge span needs den" })
  // A normal or subtraction span needs num<=den; pick mode lets the child choose num, so only den is required.
  .refine((d) => d.puzzles != null || d.scene !== "span" || d.pick === true || (d.num != null && d.num <= (d.den ?? 0)), { message: "bridge span needs num<=den (unless pick mode)" })
  // start is the subtraction prefill: it needs an explicit num and must sit below it (0 <= start < num).
  .refine((d) => d.puzzles != null || d.start == null || (d.num != null && d.start >= 0 && d.start < d.num), { message: "bridge span start must be 0<=start<num" });

/** stageType → the schema its stageConfig must satisfy. */
/** The "shootout" stage ("World Cup: Penalty Shootout", variables G3-5). The kid
 *  SETs a direction (aim) + a number (power), CHANGEs the number between kicks,
 *  then shoots. The keeper is DETERMINISTIC (the forcing knob). Kept in lockstep
 *  with `ShootoutConfig` in lib/blockly/stages/shootoutSim.ts. Two win modes:
 *  "tally" (reach `goalTarget` goals) and "shootout" (best-of-`totalRounds` vs a
 *  deterministic `rivalPlan`, with sudden death). */
const ShootoutConfig = z
  .object({
    winMode: z.enum(["tally", "shootout", "claim"]).optional(),
    goalTarget: z.number().int().positive().optional(),
    totalRounds: z.number().int().positive().optional(),
    /** ("claim" — the compare-Final) the finished shootout tally shown on the
     *  board; the child lifts the cup only if `my score > rival score`. */
    startMyScore: z.number().int().nonnegative().optional(),
    startRivalScore: z.number().int().nonnegative().optional(),
    /** The deterministic keeper — the concept-forcing knob. `cover` = the lane
     *  defended ("none" = open goal; "mirror" is P2, unused in P1; "telegraph"
     *  commits to `plan[round]` at the whistle — the readable tell). `minPower`/
     *  `maxPower` = the scoring band; `climb` = how much it rises each kick. */
    keeper: z
      .object({
        cover: z.enum(["none", "left", "centre", "right", "mirror", "reader", "telegraph"]).optional(),
        /** ("telegraph") per-round committed lanes, cycled. REQUIRED for a shipped
         *  telegraph step (the seeded fallback alternates and is blind-beatable);
         *  each config must be harness-proven in shootout-playtest. */
        plan: z.array(z.enum(["left", "centre", "right"])).nonempty().optional(),
        minPower: z.number().int().optional(),
        maxPower: z.number().int().optional(),
        climb: z.number().int().nonnegative().optional(),
      })
      .strict()
      .optional(),
    /** (game mode) outfield defenders that also block a lane — the escalation
     *  (0 → 1 static → 1 moving → 2). `move:true` patrols a read-and-react lane. */
    defenders: z
      .array(z.object({ lane: z.enum(["left", "centre", "right"]).optional(), move: z.boolean().optional() }).strict())
      .optional(),
    /** (game mode) misses allowed before game over (the arcade/challenge endgame). */
    lives: z.number().int().positive().optional(),
    /** ("shootout") the deterministic opponent — one boolean per regulation kick. */
    rivalPlan: z.array(z.boolean()).optional(),
    rivalSuddenDeathScores: z.boolean().optional(),
    suddenDeath: z.boolean().optional(),
    powerMax: z.number().int().positive().optional(),
    /** RESERVED — P2 random keeper seed. Unused in P1. */
    seed: z.number().int().optional(),
    /** PURELY VISUAL — which side the goal sits on (default "right"). */
    goalSide: z.enum(["right", "top", "left", "bottom"]).optional(),
    keeperName: z.string().optional(),
    /** PURELY VISUAL — which striker sprite sheet the stage renders (default the
     *  blue kit; the final wears "strikerChampion", the gold champion recolor;
     *  "strikerGirl" is the girl penalty taker, same kit + poses). */
    strikerSheet: z.enum(["striker", "strikerChampion", "strikerGirl"]).optional(),
    /** (C2 · true student variables) which sim slots a student-CREATED Blockly
     *  variable may drive in this task. Unset = variables have no sim effect
     *  (every pre-variables lesson is unchanged). `first-firm-shot` authors
     *  ["power"]; `past-the-keeper` authors ["aim","power"]. Routing (name →
     *  value-kind → single-slot) lives in shootoutSim.routeShootoutVar. */
    variableSlots: z.array(z.enum(["power", "aim"])).nonempty().optional(),
    /** (P2 Act 2) the referee drives the rounds and fires the kid's registered
     *  event handlers (when-whistle / when-I-receive). */
    worldDriven: z.boolean().optional(),
    /** (P2) a shot only scores while inside a broadcast's receiver window — forces
     *  the give-and-go (broadcast "pass" → when I get the pass → shoot). */
    requirePass: z.boolean().optional(),
    /** (P2, visual) the keeper animates a dive/lean reaction. */
    keeperReacts: z.boolean().optional(),
    /** Static forcing twins (identical trio to PitchConfig). */
    maxBlocks: z.number().int().positive().optional(),
    requireBlockType: z.array(z.string()).optional(),
    forcingHint: z.string().optional(),
  })
  .strict()
  // shootout mode needs a deterministic rival of exactly `totalRounds` kicks.
  .refine(
    (d) => d.winMode !== "shootout" || (Array.isArray(d.rivalPlan) && d.rivalPlan.length === (d.totalRounds ?? 5)),
    { message: "shootout mode needs `rivalPlan` of length `totalRounds`", path: ["rivalPlan"] },
  )
  // tally mode needs an explicit goalTarget (don't lean on the sim default).
  .refine((d) => d.winMode === "shootout" || d.winMode === "claim" || d.goalTarget !== undefined, {
    message: "tally mode needs an explicit `goalTarget`",
    path: ["goalTarget"],
  })
  // claim mode (the compare-Final) needs the finished tally spelled out, and the
  // child must genuinely be AHEAD — a claim step where the compare can't win
  // would soft-lock the level.
  .refine(
    (d) =>
      d.winMode !== "claim" ||
      (d.startMyScore !== undefined && d.startRivalScore !== undefined && d.startMyScore > d.startRivalScore),
    { message: "claim mode needs `startMyScore` > `startRivalScore` (the compare must be winnable)", path: ["startMyScore"] },
  )
  // the scoring band must be non-empty.
  .refine((d) => (d.keeper?.minPower ?? 4) <= (d.keeper?.maxPower ?? 9), {
    message: "keeper `minPower` must be <= `maxPower`",
    path: ["keeper", "minPower"],
  })
  // a CLIMBING band's floor on the last kick must stay <= powerMax (else the last
  // kick is unwinnable and the level soft-locks). Only checked when climb > 0.
  .refine(
    (d) => {
      const clb = d.keeper?.climb ?? 0;
      if (clb <= 0) return true;
      const mp = d.keeper?.minPower ?? 4;
      const cap = d.powerMax ?? 10;
      const kicks = d.winMode === "shootout" ? (d.totalRounds ?? 5) : (d.goalTarget ?? 3);
      return mp + clb * (kicks - 1) <= cap;
    },
    { message: "climbing band is unwinnable on the last kick (floor exceeds `powerMax`)", path: ["keeper"] },
  )
  // (P2) the world-driven mode paces rounds by `totalRounds`, so it must be set.
  .refine((d) => !d.worldDriven || d.totalRounds !== undefined, {
    message: "worldDriven needs an explicit `totalRounds` (the driver's round budget)",
    path: ["totalRounds"],
  })
  // a telegraph keeper must author her per-round plan — the seeded fallback
  // ALTERNATES lanes, which a blind pattern beats (forcing would silently die).
  .refine((d) => d.keeper?.cover !== "telegraph" || (d.keeper?.plan?.length ?? 0) > 0, {
    message: 'a "telegraph" keeper needs an explicit `keeper.plan` (the seeded fallback is blind-beatable)',
    path: ["keeper", "plan"],
  })
  // (P2) requirePass (the give-and-go window) only makes sense under the driver.
  .refine((d) => !d.requirePass || d.worldDriven === true, {
    message: "requirePass needs `worldDriven: true`",
    path: ["requirePass"],
  });

/** ArcheryStage ("Hawkeye: The Origin", G5-6). A concentric-ring target + a
 *  drifting reticle the kid's motion blocks steer; SPACE (the events step) or a
 *  tap fires a shot; the reticle's distance from centre picks the ring →
 *  gold/red/blue/black points (the geometry that also backs the if/else ring
 *  sensors); broadcast pops the mascot + loads a fresh arrow. Per-step `winMode`
 *  gates the level's success. See ArcheryStage.tsx / archerySim.ts. */
const ArcheryConfig = z
  .object({
    /** What counts as this level's win:
     *  aim=reticle reaches the board · score=reach scoreTarget · shoot=fire on
     *  SPACE · readRing=score-by-ring correct · loop=broadcast fires the mascot ·
     *  show=full-round to scoreTarget. */
    winMode: z.enum(["aim", "score", "shoot", "readRing", "loop", "show", "versus"]).optional(),
    scoreTarget: z.number().int().positive().optional(),
    totalShots: z.number().int().positive().optional(),
    /** Deliberately "slightly challenging": the taught solution is not 100%
     *  auto-winnable (a random-aim / pick-random step), so the playtest gate
     *  accepts a high-but-sub-100% win rate for it, like the Duel. */
    challenge: z.boolean().optional(),
    /** When false, `shoot` (loose the arrow) does NOT auto-score its ring — the
     *  kid must bank points explicitly (`when SPACE { shoot; add 200 to score }`),
     *  so scoring is a taught VARIABLE move, not automatic. Default (true)
     *  auto-scores the hit (the events step relies on that). */
    shootScores: z.boolean().optional(),
    /** Coordinate-literacy aim: named beacons the kid must glide the reticle onto
     *  (EACH). With winMode "aim", the win is "reached every target", not just "on
     *  the board" — so the kid practises real (x, y) values, not only (0, 0). */
    aimTargets: z
      .array(z.object({ x: z.number(), y: z.number(), tol: z.number().positive().optional() }).strict())
      .optional(),
    /** The Duel (winMode "versus"): a best-of-N vs the Shadow, who fires
     *  `roundShots` GENUINELY RANDOM arrows each round within a radius from
     *  `shadowSpread` (one per round, tightening for rising tension). The kid wins
     *  by AIMING while the Shadow sprays — skill beats luck, tuned ~95%+ winnable. */
    duel: z
      .object({
        totalRounds: z.number().int().positive(),
        roundShots: z.number().int().positive(),
        shadowSpread: z.array(z.number().positive()).min(1),
      })
      .strict()
      .optional(),
    /** Concentric rings, outermost→innermost, each `{ points, color }`. Defaults
     *  to gold 200 / red 150 / blue 100 / black 50 when omitted. */
    rings: z
      .array(z.object({ points: z.number().int(), color: z.string() }).strict())
      .optional(),
    /** Reticle start + drift: how fast the aim wanders (bigger = harder). */
    reticle: z
      .object({
        startX: z.number().optional(),
        startY: z.number().optional(),
        glideSecs: z.number().positive().optional(),
        drift: z.number().nonnegative().optional(),
        /** Deterministic aim TOUR: the reticle sits on sequence[0] and steps to
         *  the next point after each shot. Used to force a "hit gold, then red,
         *  then blue" step to actually visit each ring (drift can't reach outer
         *  rings). Overrides drift (a sequenced aim never drifts). */
        sequence: z.array(z.object({ x: z.number(), y: z.number() }).strict()).min(1).optional(),
      })
      .strict()
      .optional(),
    /** Concept-forcing: block types the solution MUST contain (e.g.
     *  ["controls_if"] for the read-the-target step), + the nudge shown when the
     *  goal is met without them. Mirrors MazeConfig/ShootoutConfig forcing. */
    requireBlockType: z.array(z.string()).optional(),
    forcingHint: z.string().optional(),
    /** Hawk-companion popup on a scoring hit/broadcast; `hawk: true` enlarges it
     *  for the finale ("you are Hawkeye"). The hawk is the default mascot. */
    mascot: z.object({ emoji: z.string().optional(), image: z.string().optional(), hawk: z.boolean().optional() }).strict().optional(),
    /** Real-art PNG/SVG overrides: the target board + the reticle sprite. */
    assets: z.object({ target: z.string().optional(), reticle: z.string().optional(), bg: z.string().optional() }).strict().optional(),
  })
  .strict()
  // versus mode (the Duel) needs a `duel` config; without it the stage never runs
  // the rounds and the step can never register a win — a silent soft-lock.
  .refine((d) => d.winMode !== "versus" || d.duel !== undefined, {
    message: "versus mode (the Duel) needs a `duel` config, or the step soft-locks",
    path: ["duel"],
  });

/** The "coord" stage (city-map coordinate plane, G5-G6). `quadrants` is the whole
 *  G5→G6 switch: 1 = first quadrant only (CCSS 5.G.A.2), 4 = all four (6.NS.C.6b/8). */
const CoordConfigSchema = z.object({
  mode: z.enum(["solve", "create"]),
  quadrants: z.union([z.literal(1), z.literal(4)]).optional(),
  targets: z.array(z.object({
    x: z.number().int(),
    y: z.number().int(),
    key: z.string().optional(),
    clue: z.string().optional(),
  })).optional(),
  count: z.number().int().positive().max(6).optional(),
  helperLines: z.boolean().optional(),
  simpleClues: z.boolean().optional(),
  finale: z.boolean().optional(),
}).strict();

/** Probability (G7) , five direct-manipulation scenes behind one router.
 *
 *  Every trial count in here is SCRIPTED, not rolled live: an unlucky live run
 *  teaches the exact opposite of the intended concept, in front of a class, with
 *  no recovery. The one exception is `freeRun`, which IS genuinely random , it
 *  exists so the lesson's central claim ("results vary") is something the child
 *  can verify for themselves rather than take on trust. */
const ProbRound = z.object({
  /** Number of spins in this round. */
  n: z.number().int().positive().max(10000),
  /** How many of them come up blue. Scripted; must not exceed `n`. */
  blue: z.number().int().nonnegative().max(10000),
}).refine((r) => r.blue <= r.n, { message: "round: blue cannot exceed n" });

const ProbabilityConfig = z
  .object({
    scene: z.enum(["buildSpinner", "inspector"]),
    orderText: z.string().max(140).optional(),

    /* inspector , the child tests cabinets and COMMITS to a verdict. `truth` is
       hidden from them and is what the call is scored against. */
    cases: z.array(z.object({
      name: z.string().min(1),
      claim: z.number().min(0).max(1),
      truth: z.number().min(0).max(1),
      trials: z.number().int().positive(),
      lesson: z.string().min(1),
      coldOpen: z.object({ window: z.number().int().positive(), hits: z.number().int().min(0) }).optional(),
    }).refine((k) => !k.coldOpen || (k.coldOpen.window <= k.trials && k.coldOpen.hits <= Math.round(k.truth * k.trials)),
      { message: "coldOpen must fit inside the run: window <= trials, hits <= truth x trials" })).optional(),

    /* buildSpinner , the child CONSTRUCTS a spinner to a target fraction, then
       tests it. `targetFraction` must be reachable on `segments` equal sectors,
       or the task is impossible and the child cannot finish the step. */
    segments: z.number().int().positive().optional(),
    targetFractions: z.array(z.tuple([z.number().int().positive(), z.number().int().positive()])).min(1).optional(),
    /** Mystery mode: the target comes from DATA the child must convert. */
    evidence: z.object({
      spins: z.number().int().positive().max(100000),
      blue: z.number().int().nonnegative().max(100000),
    }).refine((e) => e.blue <= e.spins, { message: "evidence: blue cannot exceed spins" }).optional(),
    /** Spins per verification run. */
    trials: z.number().int().positive().max(10000).optional(),

  })
  .strict()
  .superRefine((c, ctx) => {
    const need = (cond: boolean, message: string, path: string) => {
      if (!cond) ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: [path] });
    };
    if (c.scene === "buildSpinner") {
      const seg = c.segments ?? 12;
      if (c.evidence) {
        /* The record must convert to a whole number of sectors, or the level is
           unfinishable. */
        need(((c.evidence.blue / c.evidence.spins) * seg) % 1 === 0,
             `buildSpinner: ${c.evidence.blue} of ${c.evidence.spins} does not convert to whole sectors of ${seg}`, "evidence");
        /* blue = 0 would make need = 0 and the board would start "built". */
        need(c.evidence.blue > 0 && c.evidence.blue < c.evidence.spins,
             "buildSpinner: the record must have some wins and some losses", "evidence");
      }
      for (const [n, d] of c.evidence ? [] : c.targetFractions ?? [[1, 3]]) {
        /* An unreachable target strands the child on a step they cannot finish. */
        need(d > 0 && ((n / d) * seg) % 1 === 0,
             `buildSpinner: ${n}/${d} cannot be built from ${seg} equal sectors`, "targetFractions");
        need(n < d, "buildSpinner: every target must be less than 1", "targetFractions");
      }
    }
    if (c.scene === "inspector") {
      need(!!c.cases?.length, "inspector needs at least one case", "cases");
      /* A cabinet whose truth sits just off its claim has no defensible verdict:
         the child cannot be marked wrong for a call nobody could make. Each case
         must be clearly honest (within 2pp) or clearly not (at least 5pp out). */
      (c.cases ?? []).forEach((k, i) => {
        const gap = Math.abs(k.truth - k.claim);
        need(gap < 0.02 || gap >= 0.05,
             `cases[${i}] "${k.name}" is ${(gap * 100).toFixed(1)}pp off its claim — too close to judge either way`, "cases");
        need(Math.round(k.truth * k.trials) === k.truth * k.trials,
             `cases[${i}] "${k.name}": truth x trials must be a whole number of wins`, "cases");
      });
    }
  });

/** Trainer (AI Studio Module 7) — the "raise your Blip" board. REAL
 *  in-browser machine learning (lib/trainer/engine.ts): every number on the
 *  board comes out of the engine running on actual example data. Authors
 *  control DATASETS (pack ids into lib/trainer/packs.ts) and GATES (the
 *  concept-forcing analog of maxBlocks/requireBlockType), never results.
 *  Set-piece packs must be proven by scripts/eval-trainer.ts before ship. */
const TrainerConfig = z
  .object({
    mode: z.enum(["train", "game"]).optional(),
    /** The My Hatch boards (M7 L1-L3 rebuild): the step runs on the child's
     *  OWNED ledger (lib/hatch) or a named prepared Lab, never on bench state
     *  re-seeded per mount. The other trainer keys are ignored on these steps,
     *  except `classes`, which names the labels the child may use. */
    owned: z.enum(HATCH_BOARDS).optional(),
    /** A Module 8 "Hatch's Voice" Studio board (BuddyStage.tsx). Batch 8.1:
     *  Lesson 1's three boards, in a `preview: "simulation"` lesson only. */
    buddy: z.enum(BUDDY_BOARDS).optional(),
    /** The "claim-check" board's cases (8.4a): a simulation set and the
     *  keyed replies it uses, in order. Required by that board, refused by
     *  every other (checked below and against the set by claimConfigIssues). */
    claimCheck: z.object({
      sim: z.enum(CLAIM_SIM_IDS),
      cases: z.array(z.string().min(1)).min(1).max(6),
      mode: z.enum(["check", "find"]).optional(),
      shuffle: z.boolean().optional(),
      hunch: z.boolean().optional(),
      askWhy: z.boolean().optional(),
      title: z.string().min(1).max(40),
      who: z.string().min(1).max(80),
      summary: z.string().min(1).max(220),
    }).strict().optional(),
    /** L7's Ghost Journal (game mode only): each belt call prints its match
     *  word and the child's mark is logged; a wrong call that still reads
     *  close or very close is named a ghost, and the journal is carried. */
    journal: z.boolean().optional(),
    /** L8: draw the tray's results as a confusion grid (rows = true class,
     *  columns = Hatch's answer). eval-trainer requires >= 4 cards per row. */
    grid: z.boolean().optional(),
    /** A guided, one-card-at-a-time label choice. The class is the pack's
     *  ground truth; this simply chooses which collection turn to render. */
    mission: z.enum(["collect", "test", "new-eyes"]).optional(),
    collectionClass: z.string().min(1).optional(),
    testSource: z.enum(["mine", "crew", "starter"]).optional(),
    /** 2-4 named classes; the class ids are the label vocabulary. */
    classes: z.array(z.object({
      id: z.string().min(1),
      label: z.string().min(1),
      emoji: z.string().min(1),
    }).strict()).min(2).max(4).optional(),
    /** pack of cards the child can tap-feed into the buckets */
    crate: z.string().optional(),
    /** preload a whole pack into the buckets (debug steps) */
    seedPack: z.string().optional(),
    /** preload exactly these card ids (the authored one-example flop pair) */
    seedCards: z.array(z.string()).optional(),
    /** the scripted test tray pack */
    tray: z.string().optional(),
    /** conveyor pack, game mode only */
    conveyor: z.string().optional(),
    /** nearest-memory count. L1 teaches k=1: "closest memory wins". */
    k: z.number().int().positive().max(9).optional(),
    allowDraw: z.boolean().optional(),
    /** Bring the drawings this child made on an EARLIER step of the lesson into
     *  this bench's buckets. The module's promise is that the Blip is theirs;
     *  a step that carries nothing forward hands them a stranger's model. */
    carryDrawings: z.boolean().optional(),
    inkThreshold: z.number().positive().max(0.2).optional(),
    blipName: z.string().optional(),
    gates: z.object({
      minPerClass: z.number().int().positive().max(20).optional(),
      /** Which class ids `minPerClass` and `drawnPerClass` apply to. OMIT IT
       *  and they apply to every class, exactly as before — that is the plain
       *  form and every step outside L2 uses it.
       *
       *  Naming a subset does two things: only those buckets get a gate row,
       *  and TRAIN stops refusing over the buckets that are NOT named, so the
       *  step can train on a half-empty shelf on purpose. That is the lever
       *  L2's three bucket steps need: gate rockets, then rockets+robots, then
       *  all three, and the tray tells the story (measured through the engine
       *  on blip-l2-crate → blip-l2-tray: 3/9, then 6/9, then 9/9). With the
       *  all-classes form those three steps are one 24-tap chore and step 4's
       *  teacherNote scripts the adult to narrate an empty donut bucket the
       *  software has just made them fill.
       *
       *  Every id must be one of this step's `classes`, and a step's `trayMin`
       *  has to be reachable from the REQUIRED buckets alone: rockets-only
       *  tops out at 3 of 9 on blip-l2-tray, so a trayMin of 6 there would
       *  quietly force the child to fill the buckets the gate just excused. */
      gateClasses: z.array(z.string().min(1)).min(1).optional(),
      trayMin: z.number().int().positive().max(24).optional(),
      requireFailFirst: z.boolean().optional(),
      readWall: z.boolean().optional(),
      /** find the MISS with the brightest match word (confident-lying, felt) */
      readWallWrong: z.boolean().optional(),
      /** the child breaks it themselves: clean before, drawn poison, measured
       *  drop, then their own repair (module bullet 4 done, not narrated) */
      sabotage: z.boolean().optional(),
      /** The EXCELLENCE bar, above the pass gates. Meeting every required gate
       *  is a pass (2★); also meeting EVERY criterion named here is 3★. Unlike
       *  the blocks path, which BLOCKS a 2★ because forcing is the whole point
       *  there (AppLabPanel.tsx:664), a trainer step's required gates already
       *  did the forcing — so 2★ passes here and 3★ is headroom.
       *  Name only what actually separates a strong run from a scraped one ON
       *  THIS STEP. A bar nearly everyone clears is a participation ribbon
       *  wearing a star: L1's tray, for instance, scores 6/6 on every dataset
       *  a child can build (scripts/eval-trainer.ts), so `trayMin` would be
       *  meaningless there and the read/repair criteria carry the rating. */
      star3: z.object({
        /** score bar — only where the tray genuinely discriminates */
        trayMin: z.number().int().positive().max(24).optional(),
        /** belt bar — game mode's only 3★ criterion (no tray, no buckets, no
         *  pad, so none of the others can apply to a conveyor step) */
        roundMin: z.number().int().positive().max(24).optional(),
        /** found the least-sure card with the FIRST tap, not by guessing */
        wallFirstTry: z.boolean().optional(),
        /** removed the junk and nothing else — debugging, not deleting */
        noExtraRemovals: z.boolean().optional(),
        /** their own examples held the score up (after >= before) */
        keepScore: z.boolean().optional(),
        /** found the one-kind shelf with the FIRST pick (census steps only) */
        censusFirstTry: z.boolean().optional(),
      }).strict().optional(),
      /** L6: read the shelf census (how many, then which kinds) and pick the
       *  one-kind shelf before anything can be added. Needs a seedPack whose
       *  cards carry `kind`; eval-trainer proves exactly one shelf is one kind. */
      census: z.boolean().optional(),
      /** L7's encore: show this many of your own drawings and check each
       *  answer (right or wrong) before it counts. Needs the draw pad. */
      showMin: z.number().int().positive().max(12).optional(),
      /** L8: tap the worst pair on the grid (any cell tied for biggest). */
      gridRead: z.boolean().optional(),
      /** L8: the first grid's worst pair shows fewer mistakes after repair. */
      gridImprove: z.boolean().optional(),
      beforeAfter: z.boolean().optional(),
      drawnPerClass: z.number().int().positive().max(10).optional(),
      cleanupTagged: z.boolean().optional(),
      finishRound: z.boolean().optional(),
      /** GAME MODE's competence bar: the shift must sort at least this many of
       *  the conveyor's cards into the right bin. `finishRound` alone passes
       *  for pressing the button once per card, so a finale carrying only that
       *  cannot be failed and pays 3★ whatever the Blip does. Scored off the
       *  belt because a game step mounts no tray, so `trayMin` cannot cover it.
       *  Prove the number first: the belt is deterministic, so a bar above what
       *  the step's model actually scores is a step no child can finish. */
      roundMin: z.number().int().positive().max(24).optional(),
    }).strict().optional(),
  })
  .strict()
  .superRefine((c, ctx) => {
    // Every trainer bench names its classes; a Module 8 Studio board has none.
    if (!c.buddy && !c.classes) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a trainer step needs classes (only a Module 8 buddy board has none)", path: ["classes"] });
    if (c.buddy && (c.owned || c.mode || c.tray || c.crate || c.conveyor)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a buddy board takes no bench settings", path: ["buddy"] });
    if ((c.buddy === "claim-check") !== !!c.claimCheck) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "claimCheck goes with buddy \"claim-check\", and that board needs it", path: ["claimCheck"] });
    if (c.claimCheck) for (const msg of claimConfigIssues(c.claimCheck)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg, path: ["claimCheck"] });
  })
  .superRefine((c, ctx) => {
    if (c.journal && c.mode !== "game") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "journal (the Ghost Journal) is game-mode only: it logs the belt's calls", path: ["journal"] });
    }
    if (c.mode === "game" && !c.conveyor) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "trainer game mode needs a conveyor pack", path: ["conveyor"] });
    }
    if (c.gates?.trayMin && !c.tray) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "trayMin gate needs a tray pack", path: ["tray"] });
    }
    if (c.mission === "collect") {
      if (!c.crate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "collect mission needs a crate pack", path: ["crate"] });
      }
      if (!c.collectionClass) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "collect mission needs a collectionClass", path: ["collectionClass"] });
      } else if (!(c.classes ?? []).some((klass) => klass.id === c.collectionClass)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "collectionClass must name one of this step's classes", path: ["collectionClass"] });
      }
      if (!c.gates?.minPerClass) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "collect mission needs a minPerClass gate", path: ["gates", "minPerClass"] });
      }
    } else if (c.collectionClass) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "collectionClass only applies to a collect mission", path: ["collectionClass"] });
    }
    if (c.mission === "new-eyes") {
      if (!c.tray) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "new-eyes mission needs a tray pack", path: ["tray"] });
      }
      if (!c.testSource) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "new-eyes mission needs a testSource", path: ["testSource"] });
      }
    } else if (c.testSource) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "testSource only applies to a new-eyes mission", path: ["testSource"] });
    }
    if (c.gates?.finishRound && c.mode !== "game") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "finishRound gate is game-mode only", path: ["gates"] });
    }
    if (c.gates?.roundMin && c.mode !== "game") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "roundMin gate is game-mode only (it scores the conveyor belt)", path: ["gates", "roundMin"] });
    }
    if ((c.gates?.gridRead || c.gates?.gridImprove) && !c.grid) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "gridRead / gridImprove need grid: true", path: ["gates"] });
    }
    if (c.gates?.gridImprove && !c.gates?.beforeAfter) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "gridImprove needs beforeAfter (there must be a before grid)", path: ["gates", "gridImprove"] });
    }
    if (c.gates?.showMin && c.allowDraw === false) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "showMin needs the draw pad (allowDraw)", path: ["gates", "showMin"] });
    }
    if (c.gates?.census && !c.seedPack) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "census gate needs a seedPack (it reads the kinds on the seeded shelves)", path: ["gates", "census"] });
    }
    if (c.gates?.star3?.censusFirstTry && !c.gates?.census) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "star3.censusFirstTry needs the census gate", path: ["gates", "star3", "censusFirstTry"] });
    }
    if (c.gates?.star3?.roundMin && c.mode !== "game") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "star3.roundMin is game-mode only (it scores the conveyor belt)", path: ["gates", "star3", "roundMin"] });
    }
    // A gateClasses typo would silently make a required gate vacuous — the
    // child would be waved past a bucket the lesson meant to force.
    if (c.gates?.gateClasses) {
      const known = new Set((c.classes ?? []).map((k) => k.id));
      for (const id of c.gates.gateClasses) {
        if (!known.has(id)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `gateClasses names "${id}", which is not one of this step's classes (${[...known].join(", ")})`, path: ["gates", "gateClasses"] });
        }
      }
      if (new Set(c.gates.gateClasses).size !== c.gates.gateClasses.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "gateClasses repeats a class id", path: ["gates", "gateClasses"] });
      }
      if (!c.gates.minPerClass && !c.gates.drawnPerClass) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "gateClasses does nothing without minPerClass or drawnPerClass", path: ["gates", "gateClasses"] });
      }
    }
  });

const LinearConfig = z
  .object({
    /* One scene per BOARD STEP (the ladder grammar: boards carry the learning):
       rate     — step the months, the table fills, then the fee toggle
       triangle — stretch the rise/run triangle, then higher-vs-steeper
       handles  — the start/tilt handles, four live challenges
       matcher  — one story, six shuffled cards
       build    — drag the line until it IS the target plan */
    scene: z.enum(["rate", "triangle", "handles", "matcher", "build"]),
    orderText: z.string().max(140).optional(),

    /* The line the child pulls apart. For the G8 demo this is Plan A, and the
       QA contract (docs/G8_..._Teacher_Guide) pins its values , a mis-authored
       plan must fail validate:lessons, not reach a classroom. */
    plan: z.object({
      m: z.number(),
      b: z.number(),
      label: z.string().min(1),
    }),
    /** Display window: x runs 0..xMax (months). The doc fixes 0-12. */
    xMax: z.number().int().min(4).max(24),

    /* Round 3's four m/b challenges. Ids are closed so the board's validator
       can grade each one by what the line actually did. */
    challenges: z.array(z.object({
      id: z.enum(["steeper", "shift", "falling", "flat"]),
      text: z.string().min(1).max(120),
    })).max(4).optional(),

    /* Scene "build": the line the child must turn theirs into (the
       final-challenge board visit; Plan B, never drawn beside Plan A). */
    target: z.object({ m: z.number(), b: z.number(), label: z.string().min(1) }).optional(),

    /* Scene "triangle" phase 2: the higher-vs-steeper pair. Both lines must
       live inside the equal-axis triangle window (y 8..34 over x 0..12). */
    compare: z.object({
      a: z.object({ m: z.number(), b: z.number() }),
      b: z.object({ m: z.number(), b: z.number() }),
    }).optional(),

    /* Round 4, the representation matcher (storyboard S15): the story card is
       the anchor; the board derives the right table/graph/equation and one
       misconception distractor per category (wrong rate / wrong sign /
       swapped m and b) from these numbers alone. */
    matcher: z.object({
      m: z.number().int().min(2).max(9),
      b: z.number().int().min(1).max(9),
      story: z.string().min(1).max(120),
      /** The x unit the story counts in (weeks, months...). */
      unit: z.string().min(1).max(16),
    }).optional(),
    /** A second matcher story (round 2), so the board carries real weight
     *  between the lesson's two heaviest quizzes. */
    matcher2: z.object({
      m: z.number().int().min(2).max(9),
      b: z.number().int().min(1).max(9),
      story: z.string().min(1).max(120),
      unit: z.string().min(1).max(16),
    }).optional(),
  })
  .strict()
  .superRefine((c, ctx) => {
    const need = (cond: boolean, message: string, path: string) => {
      if (!cond) ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: [path] });
    };
    /* Equal axis scaling is a hard rule wherever a rise/run triangle shows
       (8.EE.B.6). The whole window must fit a 720-tall board at >= 18px/unit,
       which caps the top of the line. Plan A (m=2, b=10, xMax=12) tops at 34. */
    need(c.plan.b >= 0 && c.plan.m * c.xMax + c.plan.b <= 40,
         `lab: the line tops out at ${c.plan.m * c.xMax + c.plan.b}, too tall for equal-axis triangles on a 720px board`, "plan");
    /* A flat opening line has no triangle, and rounds 1-2 are triangle rounds. */
    need(c.plan.m > 0, "lab: the opening plan must rise (rounds 1-2 read its triangle)", "plan");
    if (c.scene === "handles") {
      need((c.challenges?.length ?? 0) >= 1, "handles: scene handles needs challenges", "challenges");
      /* Challenge ids must not repeat, or the board marks one done twice. */
      need(new Set((c.challenges ?? []).map((k) => k.id)).size === (c.challenges ?? []).length,
           "handles: duplicate challenge ids", "challenges");
    }
    if (c.scene === "matcher") need(!!c.matcher, "matcher: scene matcher needs matcher numbers", "matcher");
    if (c.scene === "triangle") {
      need(!!c.compare, "triangle: scene triangle needs the compare pair", "compare");
      for (const [k, ln] of Object.entries(c.compare ?? {})) {
        /* both compare lines must be visible inside the equal-axis window */
        need(ln.b >= 8 && ln.b <= 34, `triangle: compare.${k} starts outside the y 8..34 window`, "compare");
      }
    }
    if (c.scene === "build") {
      need(!!c.target, "build: scene build needs a target line", "target");
      /* The target must be reachable inside the control clamps. */
      if (c.target) need(c.target.m >= -2 && c.target.m <= 4 && c.target.b >= 0 && c.target.b <= 20 && c.target.b % 2 === 0,
           "build: target outside the m [-2..4] / b [0..20 even] control range", "target");
    }
    /* The swapped-equation distractor (y = bx + m) must actually differ. */
    if (c.matcher) need(c.matcher.m !== c.matcher.b,
         "lab: matcher m and b must differ or the swapped equation is not a distractor", "matcher");
    if (c.matcher2) need(c.matcher2.m !== c.matcher2.b,
         "lab: matcher2 m and b must differ or the swapped equation is not a distractor", "matcher2");
    /* The board's m control clamps to [-2, 4] (linearEngine M_RANGE). A plan
       already at the clamp makes the "steeper" challenge unwinnable. */
    if ((c.challenges ?? []).some((k) => k.id === "steeper"))
      need(c.plan.m < 4, "lab: plan.m must be below 4 or the steeper challenge cannot be won", "plan");
  });

/** The "doodle" stage — Teach the Machine (Grades 1–2), "My Picture Learner".
 *  Three modes, one bench, one per-lesson ledger (lib/doodle):
 *    demo   a PREPARED teacher model (seedPack) and a tray the child predicts
 *           on, one card at a time — recorded as source:"prepared", never as
 *           the child's own model
 *    learn  the child draws labelled examples into two trays; Teach (when
 *           `teach` is not false) freezes a dataset + model version
 *    test   a SEPARATE test pad: draw → Guess → human check
 *  Results are never authored: every verdict comes from lib/trainer/engine
 *  over the child's own cards, k = 1 ("closest memory wins"). */
const DoodleClass = z.object({
  id: z.string().min(1).max(32),
  label: z.string().min(1).max(24),
  emoji: z.string().min(1),
}).strict();
export const DoodleConfig = z
  .object({
    mode: z.enum(["demo", "learn", "test", "evidence", "compare", "audit", "trick", "fix", "sneaky", "check", "teachone", "star", "sort", "list", "quiz", "gallery", "practice", "question", "claim", "nexttest", "route", "guide", "activity"]),
    referenceActivity: z.string().min(1).optional(),
    /** activity: a Teach the Machine L1-L5 board (an `m8l*` ActivityFrame id) played in Studio. Only a step
     *  that is ALL puzzle moves here; a step that mixes teaching slides with a board keeps it in LabConcepts
     *  (Suneet 2026-11-12). */
    activity: z.string().regex(/^m8l[1-5]-[a-z0-9-]+$/).optional(),
    extendCurrent: z.boolean().optional(),
    directions: z.array(z.enum(["down", "different"])).optional(),
    practiceActivity: z.enum(["identity", "jobs", "predict", "trace", "debug"]).optional(),
    /** The paid Lesson 1 puzzles (DoodleL1Puzzles.tsx, contract rev 13). Their
     *  evidence is saved in the project's `doodleRecords`, not the ledger. */
    l1Puzzle: z.enum(["namer", "inspect", "compare", "debug", "pair", "sign"]).optional(),
    /** Focused demo/test and picture-based Studio activities; other modes keep their existing layout. */
    activityLayout: z.literal(true).optional(),
    /** Studio checks use the same persisted question contract as concept checks. */
    questions: z.array(z.object({ caption: z.string(), say: z.string().optional(), concept: z.string(), options: z.array(z.object({ label: z.string(), correct: z.boolean().optional(), feedback: z.string() })) })).optional(),
    /** exactly two groups — the module's whole point is a two-label learner */
    classes: z.array(DoodleClass).length(2),
    /** demo: the prepared teacher pack (lib/trainer/packs.ts) */
    seedPack: z.string().min(1).optional(),
    /** demo: the tray the child predicts on, one card at a time */
    tray: z.string().min(1).optional(),
    /** shown over the prepared shelf, e.g. "Teacher's example" */
    seedTitle: z.string().max(40).optional(),
    /** learn: Teach wakes up at this many drawings per group (default 4) */
    minPerClass: z.number().int().positive().max(10).optional(),
    /** learn: false = a save-only step (saving is not teaching) */
    teach: z.boolean().optional(),
    /** test: how many judged fresh tests finish the step (default 1) */
    tests: z.number().int().positive().max(6).optional(),
    /** test: one child-facing prompt per test, in order ("Draw a triangle upside down") */
    prompts: z.array(z.string().min(1).max(60)).max(6).optional(),
    /** test: per prompt, the group that prompt asks for, or "outside" (fits
     *  neither group). When the child's check contradicts it (a cloud accepted
     *  as a circle), the bench asks them to look again ONCE; their second
     *  answer stands. The judgement stays the child's; this only makes sure
     *  they looked. Same length as `prompts`. */
    expects: z.array(z.string().min(1).max(24)).max(6).optional(),
    /** test: before Guess the child taps what they drew (a group, or
     *  "something else"). The try only opens when that is what the slot asks
     *  for, and the check must agree with their own answer, every time.
     *  Needs `expects`. */
    declare: z.literal(true).optional(),
    /** test: every wrong try (✏️ / 🚫) asks "Add to my Tricky List?" and the
     *  step is not done until each one is decided. */
    tricky: z.literal(true).optional(),
    /** test: before Guess the child says what the AI will say (or 🤷 not
     *  sure). Never marked; kept beside the AI's answer for good. */
    predict: z.literal(true).optional(),
    /** learn: the child's real trays, big, before Teach: tap a card to move it
     *  or take it out (with Undo), "All right" per tray (DoodleTrayReview). */
    review: z.literal(true).optional(),
    /** test: Lesson 4's game. A wrong guess is "🎉 You fooled it!" and is
     *  collected onto the Tricky List (no "Not tricky"). Needs tricky. */
    fool: z.literal(true).optional(),
    /** fix (Lesson 5): "before" runs the child's still-tricky drawings on their
     *  AI; "after" runs the same ones again (from `beforeTask`) after teaching. */
    phase: z.enum(["before", "after"]).optional(),
    beforeTask: z.string().min(1).max(64).optional(),
    /** learn: after the child adds a card to THIS group, ask this yes/no
     *  question ("Does your new triangle point down?"). "Not yet" takes the
     *  card back out so they can draw the one the step asked for. */
    confirmAdd: z.object({ classId: z.string().min(1), question: z.string().min(1).max(60),
      /** picture answers instead of Yes / Not yet ("▽ Yes, down" / "△ No, up") */
      yes: z.string().min(1).max(24).optional(), no: z.string().min(1).max(24).optional(),
      /** the direction the question asks about: a "yes" on a drawing that
       *  clearly points another way (lib/doodle/direction.ts) is refused */
      direction: z.enum(["up", "down", "left", "right"]).optional() }).strict().optional(),
    /** learn, save-only: Concy's new-kind cards (a pack) the child may put in
     *  a tray, and how many new cards of `classId` this lesson needs (Lesson 5,
     *  "Teach a new kind"). `label` names them for the child. */
    kinds: z.object({ pack: z.string().min(1), need: z.number().int().positive().max(6), classId: z.string().min(1), label: z.string().min(1).max(32) }).strict().optional(),
    /** sneaky (Lesson 6): Concy's practice trays (`seedPack`, one card tagged
     *  "sneaky" sits in the wrong tray) run on `tray`'s drawings; the child
     *  finds the card, moves it, Teaches and runs again. In memory only.
     *  check (Lesson 6): every card in the child's real trays, one at a time:
     *  they say what it is BEFORE the tray is shown; a different answer moves
     *  it, 🗑️ takes it out (Undo by tapping it again); Teach again if changed. */
    /** trick (Lesson 9): the tray is a FRIEND's drawings, named on screen
     *  ("Sam drew these for you"): no fooling game, no prediction, each wrong
     *  guess goes on the Tricky List. teachone (Lesson 9): the friend's drawing
     *  that tricked the AI goes in the right tray, ⚡ Teach, try it again, and
     *  its Tricky List entry is stamped honestly (needs `tray` + `friend`).
     *  star (Lesson 9): the whole Tricky List; the child stars one for the Expo. */
    friend: z.string().min(1).max(16).optional(),
    /** compare / audit: fresh tests required after the retest / the audit (default 2) */
    fresh: z.number().int().nonnegative().max(4).optional(),
    /** pinned at 1 for this module: the child's mental model is
     *  "closest memory wins", and the wall shows the card that won */
    k: z.literal(1).optional(),
    inkThreshold: z.number().positive().max(0.2).optional(),
    /** test (Lesson 3, "be the test designer"): the tries test the question
     *  the child picked (lib/doodle/testQuestions.ts); tries 1-2 are the
     *  child's, then a partner draws unseen or Concy's guest drawings run. */
    question: z.literal(true).optional(),
    /** claim / nexttest / guide: the test step whose real tries they read */
    fromTask: z.array(z.string().min(1).max(64)).min(1).max(3).optional(),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.question && (c.mode !== "test" || c.prompts || c.expects || (c.tests ?? 1) < 3))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "question is a test board of 3+ tries whose prompts come from the chosen question", path: ["question"] });
    if (c.fromTask && !["claim", "nexttest", "guide"].includes(c.mode))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "fromTask is for claim, nexttest and guide boards", path: ["fromTask"] });
    if (["claim", "nexttest", "guide"].includes(c.mode) && !c.fromTask)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "claim, nexttest and guide boards read a test step (fromTask)", path: ["fromTask"] });
    if (c.mode === "route" && !c.tray)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a route board needs its delivery tray", path: ["tray"] });
    if(c.mode==="practice" && [c.referenceActivity, c.practiceActivity, c.l1Puzzle].filter(Boolean).length !== 1) ctx.addIssue({code:z.ZodIssueCode.custom,message:"practice needs exactly one activity"});
    if(c.l1Puzzle && c.mode!=="practice") ctx.addIssue({code:z.ZodIssueCode.custom,message:"l1Puzzle requires practice mode"});
    if(c.referenceActivity && c.referenceActivity!=="world-plan" && !(c.referenceActivity in doodleReference.activities)) ctx.addIssue({code:z.ZodIssueCode.custom,message:"unknown reference activity"});
    if(c.referenceActivity && c.mode!=="practice") ctx.addIssue({code:z.ZodIssueCode.custom,message:"referenceActivity requires practice mode"});
    if(c.directions && (c.mode!=="test" || c.directions.length!==c.tests)) ctx.addIssue({code:z.ZodIssueCode.custom,message:"one direction check per test"});
    if (c.mode === "quiz" && !c.questions?.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "quiz needs questions", path: ["questions"] });
    if (c.mode !== "quiz" && c.questions) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "questions are for quiz mode", path: ["questions"] });
    if (c.mode === "demo" && (!c.seedPack || !c.tray))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "doodle demo needs seedPack and tray", path: ["mode"] });
    if (c.mode !== "demo" && c.mode !== "sneaky" && c.seedPack)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "seedPack is demo/sneaky-only (the child's model is their own cards)", path: ["seedPack"] });
    if (c.tray && c.mode !== "demo" && c.mode !== "trick" && c.mode !== "sneaky" && c.mode !== "teachone" && c.mode !== "route")
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "tray is for demo (the cards to predict on), trick (Concy's tricky cards) or sneaky (the silly-guess drawings)", path: ["tray"] });
    if (c.mode === "sneaky" && (!c.seedPack || !c.tray))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a sneaky board needs seedPack (Concy's trays, one card tagged sneaky) and tray (the drawings it gets wrong)", path: ["mode"] });
    if ((c.mode === "activity") !== !!c.activity)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "an activity board names its m8l* activity, and only activity mode takes one", path: ["activity"] });
    if (c.activityLayout && !["demo", "test", "learn", "trick", "fix", "sort", "list", "quiz", "gallery", "practice", "sneaky", "check", "teachone", "star", "question", "claim", "nexttest", "route", "guide", "activity"].includes(c.mode))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "activityLayout supports demo, test, Studio picture activities and simple save-only teaching collections", path: ["activityLayout"] });
    if (c.friend && c.mode !== "trick" && c.mode !== "teachone")
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "friend is for trick (a friend's drawings) or teachone", path: ["friend"] });
    if (c.mode === "teachone" && (!c.tray || !c.friend))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a teachone board needs the friend's tray and name", path: ["mode"] });
    if (c.mode === "trick" && !c.tray)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a trick board needs its tray of tricky cards", path: ["tray"] });
    if ((c.phase || c.beforeTask) && c.mode !== "fix")
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "phase/beforeTask are fix-only", path: ["phase"] });
    if (c.mode === "fix" && c.phase === "after" && !c.beforeTask)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "an 'after' fix board names its beforeTask", path: ["beforeTask"] });
    if (c.fool && (c.mode !== "test" || !c.tricky))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "fool is a test-mode game and needs tricky", path: ["fool"] });
    if (c.mode !== "learn" && (c.minPerClass !== undefined || c.teach !== undefined))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "minPerClass/teach are learn-only", path: ["minPerClass"] });
    if (c.mode !== "test" && (c.tests !== undefined || c.prompts !== undefined))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "tests/prompts are test-only", path: ["tests"] });
    if (c.mode === "test" && c.prompts && c.prompts.length !== (c.tests ?? 1))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "one prompt per test", path: ["prompts"] });
    if (c.expects !== undefined) {
      if (c.mode !== "test" || !c.prompts || c.expects.length !== c.prompts.length)
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "expects is test-only, one per prompt", path: ["expects"] });
      const ok = new Set([c.classes[0].id, c.classes[1].id, "outside"]);
      c.expects.forEach((e, i) => { if (!ok.has(e)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `expects[${i}] "${e}" is not one of the two groups or "outside"`, path: ["expects", i] }); });
    }
    if (c.declare && (c.mode !== "test" || (!c.expects && !c.question)))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "declare is test-only and needs expects (each slot asks for a shape)", path: ["declare"] });
    if (c.tricky && c.mode !== "test")
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "tricky is test-only", path: ["tricky"] });
    if (c.kinds && (c.mode !== "learn" || c.teach !== false))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "kinds is a save-only learn step (Teach comes after)", path: ["kinds"] });
    if (c.review && (c.mode !== "learn" || c.teach !== false))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "review is a learn step with teach: false (it comes before Teach)", path: ["review"] });
    if (c.predict && c.mode !== "test")
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "predict is test-only (demo always predicts)", path: ["predict"] });
    if (c.confirmAdd !== undefined && (c.mode !== "learn" || ![c.classes[0].id, c.classes[1].id].includes(c.confirmAdd.classId)))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "confirmAdd is learn-only and names one of the two groups", path: ["confirmAdd"] });
    if (c.mode !== "compare" && c.mode !== "audit" && c.fresh !== undefined)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "fresh is compare/audit-only", path: ["fresh"] });
    if (c.classes[0].id === c.classes[1].id)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "the two groups must differ", path: ["classes"] });
  });
export type DoodleConfig = z.infer<typeof DoodleConfig>;

/** The "world" stage — Teach the Machine Lessons 7–10: the child's two
 *  `when a checked drawing is …` stacks open a world and play an action.
 *  `mode: "check"` = Check My Code only (labelled test events, no model);
 *  `mode: "live"` = a guest draws, the model guesses, a PERSON confirms, then
 *  the program hears it. Neither emits nothing and preserves the world. */
export const WorldConfig = z
  .object({
    mode: z.enum(["check", "live"]),
    classes: z.array(DoodleClass).length(2),
    /** which worlds the palette offers (default all six) */
    worlds: z.array(z.enum(["ocean", "space", "garden", "castle", "jungle", "snow"])).min(2).max(6).optional(),
    /** check: how many DISTINCT labels must be traced by code checks (1 = build
     *  the first rule only; default 2 = both stacks) */
    labelsNeeded: z.number().int().min(1).max(2).optional(),
    /** live: how many CONFIRMED live signals finish the step (default 1) */
    liveChecks: z.number().int().positive().max(6).optional(),
    /** live: a pack of drawings made by somebody who is NOT the child, offered
     *  beside the pad. Lessons 8-10 ask whether the exhibit works for OTHER
     *  people, and a child cannot answer that with their own hand. The
     *  curriculum's answer was a second person at the device; a live online
     *  class does not have one. See packs.ts "doodle-visitor". */
    visitorPack: z.string().min(1).max(48).optional(),
    /** generated scene art per world (placeholders otherwise) */
    art: z.record(z.string()).optional(),
    inkThreshold: z.number().positive().max(0.2).optional(),
    k: z.literal(1).optional(),
    /** check (redesign Lesson 8): the shape this step builds, named in the
     *  rail's one next action ("Snap 🌍 and 🎬 into ✅ when ⭕") */
    focus: z.string().min(1).max(32).optional(),
    /** live (Lesson 8): wrong guesses the child must CATCH (❌ or 🚫, nothing
     *  moves) as well as the checked guess that moves the world */
    catches: z.number().int().positive().max(3).optional(),
    /** the "Who is drawing? me / my guest" switch (a friend's turn); off by default */
    guest: z.literal(true).optional(),
    /** where the blocks start when the step has none saved: `carry` an earlier
     *  step's blocks, and `add` a `✅ when <shape>` hat with that shape's plan
     *  blocks loose beside it (lib/doodle/worldSeed.ts) */
    seed: z.object({ carry: z.string().min(1).max(64).optional(), add: z.string().min(1).max(32).optional() }).strict().optional(),
  })
  .strict()
  .superRefine((c, ctx) => {
    const ids = [c.classes[0].id, c.classes[1].id];
    if (c.focus && (c.mode !== "check" || !ids.includes(c.focus)))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "focus is check-only and names one of the two groups", path: ["focus"] });
    if (c.catches && c.mode !== "live")
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "catches is live-only", path: ["catches"] });
    if (c.seed?.add && !ids.includes(c.seed.add))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "seed.add names one of the two groups", path: ["seed", "add"] });
  });
export type WorldConfig = z.infer<typeof WorldConfig>;

/** The "yard" stage: Teach the Machine's code steps (the Sorting Yard, stages/YardStage.tsx). The child's blocks
 *  (blocks-yard.ts) run over drawings they already made; the rail only watches.
 *  Contract: docs/ai-studio/g1-2/ttm-coding-yard.md. `parts` = the yard parts this lesson shows (laps L3+, pocket
 *  L4+, teach L5+); `requireBlockType` is the existing forcing (AppLabPanel masteryStars). */
export const YardConfig = z
  .object({
    kind: z.literal("yard"),
    lesson: z.number().int().min(1).max(10),
    /** where the tray's drawings come from (lib/doodle/yard.ts yardKit) */
    source: z.enum(["l1-three", "l3-my-tests", "l4-my-tricks", "l5-before-after"]),
    parts: z.array(z.enum(["laps", "pocket", "teach"])).max(3),
    requireBlockType: z.array(z.string()).optional(),
  })
  .strict();
export type YardConfig = z.infer<typeof YardConfig>;

const STAGE_CONFIG_SCHEMAS: Record<(typeof STAGE_TYPES)[number], z.ZodTypeAny> = {
  doodle: DoodleConfig,
  world: WorldConfig,
  yard: YardConfig,
  maze: MazeConfig,
  workshop: WorkshopConfig,
  sprite: SpriteConfig,
  teach: TeachConfig,
  sink: SinkConfig,
  pizza: PizzaConfig,
  candy: CandyConfig,
  tower: TowerConfig,
  bridge: BridgeConfig,
  coord: CoordConfigSchema,
  shootout: ShootoutConfig,
  archery: ArcheryConfig,
  probability: ProbabilityConfig,
  trainer: TrainerConfig,
  linear: LinearConfig,
};

// ---------------------------------------------------------------------------
// Theory (the story/teaching panel)
// ---------------------------------------------------------------------------

/** One drawing on a Teach the Machine checkpoint picture (DoodleQuizFigure.tsx): drawn in the lessons' kid hand,
 *  never art. No `shape`: a name sticker on its own ("a name with no picture"). */
const DoodlePic = z.object({
  shape: z.enum(["circle", "triangle", "star"]).optional(),
  look: z.enum(["plain", "turned", "side", "tall", "big"]).optional(),
  /** drawn neater (no wobble), keeping its look */
  neat: z.boolean().optional(),
  /** a different hand-drawn copy of the same shape */
  seed: z.number().int().optional(),
  /** its yellow name sticker */
  name: z.string().min(1).max(14).optional(),
  /** a small grey word under it ("its example") */
  label: z.string().min(1).max(28).optional(),
}).strict().refine((p) => p.shape || p.name, { message: "doodle picture: a drawing, a name sticker, or both" });

/** A single MCQ option, shared by paged `beats` and the learning-page end check. */
const TheoryOption = z.object({
  label: z.string(),
  correct: z.boolean().optional(),
  feedback: z.string().optional(),
  /** For a WRONG option, the misconception the pick reveals (e.g.
   *  "confuses counting with repeating"). Powers per-distractor teacher
   *  insight in the quiz report. */
  misconception: z.string().optional(),
  /** A picture answer (Grade 1: point at a picture, not read a sentence).
   *  Drawn above the label; the label stays, as the read-aloud text and the
   *  teacher's record of what was picked. */
  image: z.string().optional(),
  /** A coded picture answer (Teach the Machine): a drawing and/or name sticker drawn above the label. */
  doodle: DoodlePic.optional(),
});

/** A CODED diagram shown above a question's options, shared by `beats` and the
 *  learning-page end check. Reuses the shared fraction diagram kit. */
const TheoryFigure = z.union([
  /* Teach the Machine checkpoints: what a question is about, drawn from the boards' pieces. `says`: the TV after
     the drawings saying that name; `before` + `after`: one drawing's answer before and after Teach. */
  z.object({
    kind: z.literal("doodle"),
    items: z.array(DoodlePic).min(1).max(6),
    title: z.string().min(1).max(30).optional(),
    says: z.string().min(1).max(14).optional(),
    before: z.string().min(1).max(14).optional(),
    after: z.string().min(1).max(14).optional(),
  }).strict().refine((f) => !(f.before || f.after) || (f.items.length === 1 && !!f.before && !!f.after), { message: "doodle: before/after needs exactly one drawing and both answers" }),
  z.object({ kind: z.literal("pizza"), n: z.number().int().positive(), shaded: z.number().int().nonnegative().optional(), eaten: z.number().int().nonnegative().optional() }),
  /* A ROW of labelled pizzas, so a "which one shows halves?" check can be answered
     from the PICTURES instead of from four sentences. `uneven` draws the non-example
     (one big piece + one small piece from an off-centre cut). */
  z.object({
    kind: z.literal("pizzaChoices"),
    items: z.array(z.object({
      label: z.string().min(1).max(3),
      n: z.number().int().positive().optional(),
      uneven: z.boolean().optional(),
    })).min(2).max(4),
  }),
  z.object({
    kind: z.literal("comparePizzas"),
    a: z.object({ n: z.number().int().positive(), shaded: z.number().int().nonnegative().optional(), label: z.string().optional() }),
    b: z.object({ n: z.number().int().positive(), shaded: z.number().int().nonnegative().optional(), label: z.string().optional() }),
  }),
  z.object({
    kind: z.literal("numberLine"),
    ticks: z.number().int().positive(),
    marks: z.array(z.object({ n: z.number().int().positive(), m: z.number().int().nonnegative(), label: z.string().optional(), tone: z.enum(["a", "b"]).optional() }).refine((mk) => mk.m <= mk.n, { message: "numberLine mark: m must be <= n" })).min(1).max(2),
  }),
  // Number-bond figures (Tiny's Candy Shop): a ten-frame, a part-part-whole
  // "cherry", and a staircase of a number's whole bond family (for the prove-it
  // completeness visual). `a`/`b` are the two parts; `filled` rungs are revealed.
  z.object({
    kind: z.literal("tenFrame"),
    frame: z.number().int().positive(),
    a: z.number().int().nonnegative(),
    b: z.number().int().nonnegative().optional(),
    extra: z.number().int().nonnegative().max(9).optional(),
    extraFilled: z.number().int().nonnegative().max(9).optional(),
    /** The NUMBER SENTENCE under the frame, so a make-a-ten picture says its own
     *  maths instead of leaving the reason in `say` (never rendered on a
     *  stepFocus lesson) or in the teacher's Tips tab. On a CONCEPT beat, omit it
     *  on a make-ten figure (`a + b === frame` with `extra` loose and lit) and the
     *  frame derives "8 + 2 = 10, and 3 more = 13" with each number in its own
     *  counter colour. Set it to override that wording; set it to "" to draw no
     *  sentence. On a QUESTION beat nothing is ever derived (a figure must not
     *  answer its own question) — the sentence appears only if you author it. */
    sentence: z.string().optional(),
    /** ONE emoji drawn on each filled cell, for a transfer question that is
     *  deliberately NOT about candy ("5 birds on a branch, 2 more fly in") —
     *  the 5-and-2 structure stays, the candy context goes. Omit for candy. */
    token: z.string().optional(),
    /** Colour of the loose "extra" counters beside the frame. Default gold marks
     *  the leftover as a THIRD quantity so a make-a-ten split (8 + 2 + 3) stays
     *  visible; "blue" matches the blue jar when a lesson prefers jar-colour (the
     *  derived number sentence still carries the 2 + 3 split). */
    extraColor: z.enum(["gold", "blue"]).optional(),
  }).refine((f) => f.a + (f.b ?? 0) <= f.frame, { message: "tenFrame: a + b must be <= frame" }),
  z.object({ kind: z.literal("bondCherry"), whole: z.number().int().nonnegative(), a: z.number().int().nonnegative(), b: z.number().int().nonnegative() }).refine((f) => f.a + f.b === f.whole, { message: "bondCherry: a + b must equal whole" }),
  z.object({
    kind: z.literal("bondStaircase"),
    whole: z.number().int().positive(),
    filled: z.number().int().nonnegative().optional(),
    /** The line the CHILD reads under the staircase. Defaults to "One whole,
     *  many pairs of parts: part + part = whole." Override it when this screen
     *  must also state the swapped-pair rule ("3 and 2 is the same pair as 2 and
     *  3") — that rule is otherwise only in `say`/`teacherNote`, neither of which
     *  a student on this lesson ever sees. Drawn as SVG text (no wrapping): keep
     *  each line under ~70 characters and use "\n" for a second line. */
    caption: z.string().optional(),
  }),
  // A cohesive candy-shop worked example: a candy ten-frame + the bond cherry +
  // the number sentence + the customer, so a concept slide looks like the stage
  // (the order IS the number bond), not an abstract diagram.
  z.object({ kind: z.literal("bondScene"), whole: z.number().int().positive(), a: z.number().int().nonnegative(), b: z.number().int().nonnegative(), frame: z.number().int().positive().optional(), customer: z.enum(["bella", "remy", "finn", "poppy", "kip", "olive", "tiny"]).optional() }).refine((f) => f.a + f.b === f.whole, { message: "bondScene: a + b must equal whole" }),
  // Two HANDS making a bond (the embodied "you be the two parts" step): a fingers up + b fingers up.
  z.object({ kind: z.literal("handBond"), whole: z.number().int().positive().max(5), a: z.number().int().min(0).max(5), b: z.number().int().min(0).max(5) }).refine((f) => f.a + f.b === f.whole, { message: "handBond: a + b must equal whole (≤5 per hand)" }),
  // An illustrated, animated objective / recap board (Tiny's Candy Shop bookends):
  // the night's ideas as pictured rows — a graphical replacement for the flat
  // "Today you'll learn / learned" text slides.
  z.object({ kind: z.literal("placeValue"), hundreds: z.number().int().min(0).max(9), tens: z.number().int().min(0).max(9), ones: z.number().int().min(0).max(9) }),
  z.object({ kind: z.literal("placeChart"), hundreds: z.number().int().min(0).max(9).optional(), tens: z.number().int().min(0).max(9).optional(), ones: z.number().int().min(0).max(9).optional(), worth: z.boolean().optional() }),
  z.object({ kind: z.literal("learnBoard"), variant: z.enum(["objective", "recap"]), board: z.enum(["candy", "tower"]).optional() }),
  /* ── Probability kit (G7) ──────────────────────────────────────────────── */
  /* A row of coin results revealed one at a time. `heads` is the sequence as
     booleans, true = heads. */
  z.object({ kind: z.literal("coinRow"), results: z.array(z.boolean()).min(1).max(12) }),
  /* A results table (the Lab's five rounds, a company's three rows, the honest
     calibration runs). Generic on purpose: `cols` are headers, `rows` are the
     cells already formatted as strings, and `highlight` bolds one row. Scrolls
     inside its own container so a wide table never scrolls the page. */
  z.object({
    kind: z.literal("dataTable"),
    cols: z.array(z.string()).min(2).max(6),
    rows: z.array(z.array(z.string())).min(1).max(8),
    caption: z.string().optional(),
    highlight: z.number().int().nonnegative().optional(),
  }),
  /* Quotes the child's own locked-in prediction back at them ("You said: ...").
     Reads the durable answer for `fromTask`/`fromBeat` out of the quizProgress
     bucket. Renders NOTHING if that beat was never answered — a child who
     skipped the commit must never hit a crash or an empty quote. */
  /* One coded prop for a story beat that would otherwise have no visual. A beat
     with only a caption falls through ConceptBeats' whole branch chain to the
     floating-dragon placeholder, which is charming in a Grade-1 lesson and
     nonsense in a Grade-7 one. Drawn, never generated: the lesson is about
     counting and a diffusion model cannot count. */
  z.object({
    kind: z.literal("probObject"),
    object: z.enum(["cap", "sealedBox", "twoClaims", "coinAndDie", "spinner8"]),
    label: z.string().max(60).optional(),
  }),
  /* The lesson's 0-to-1 line, above a question. It shows the CLAIM or the
     EVIDENCE — never the answer, or the figure does the question's job for it.
     `band` is an honest-variation range; `marks` compares named results. */
  z.object({
    kind: z.literal("probLine"),
    value: z.number().min(0).max(1).optional(),
    valueLabel: z.string().max(24).optional(),
    claim: z.number().min(0).max(1).optional(),
    band: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).optional(),
    trail: z.array(z.number().min(0).max(1)).max(8).optional(),
    marks: z.array(z.object({
      at: z.number().min(0).max(1),
      label: z.string().max(28),
      tone: z.enum(["good", "bad"]).optional(),
    })).max(4).optional(),
    words: z.boolean().optional(),
  }),
  /* Countable objects in a bag. The maths depends on HOW MANY, so the picture is
     drawn from the counts rather than described — the same reason the pizza is
     cut in code (`FractionDiagrams.tsx`). */
  z.object({
    kind: z.literal("countBag"),
    balls: z.array(z.object({
      color: z.enum(["red", "blue", "green", "yellow"]),
      n: z.number().int().min(0).max(12),
    })).min(1).max(4),
    caption: z.string().max(60).optional(),
  }),
  z.object({
    kind: z.literal("commitRecall"),
    fromTask: z.string().min(1),
    fromBeat: z.number().int().nonnegative(),
    prefix: z.string().optional(),
  }),

  /* Linear kit (G8): one coded line-graph figure covers the slope triangles,
   * higher-vs-steeper, the gift-card descent, the two-point transfer plot and
   * the crossing-lines cliffhanger. Tones map to a palette in LinearDiagrams
   * (never raw hex in lesson JSON). */
  z.object({
    kind: z.literal("linearGraph"),
    window: z.object({ x0: z.number(), x1: z.number(), y0: z.number(), y1: z.number() }),
    /** REQUIRED true when any rise/run triangle shows: a triangle read on
     *  unequal axes lies about the ratio (8.EE.B.6). */
    equalAxis: z.boolean().optional(),
    xLabel: z.string().max(24).optional(),
    yLabel: z.string().max(24).optional(),
    lines: z.array(z.object({
      m: z.number(),
      b: z.number(),
      tone: z.enum(["plan", "alt", "fall", "ghost"]).optional(),
      label: z.string().max(20).optional(),
      labelAt: z.enum(["start", "end"]).optional(),
      dash: z.boolean().optional(),
    })).max(3),
    triangles: z.array(z.object({ line: z.number().int().nonnegative(), x1: z.number(), x2: z.number() })).max(2).optional(),
    points: z.array(z.object({ x: z.number(), y: z.number(), label: z.string().max(16).optional() })).max(4).optional(),
  }).superRefine((f, ctx) => {
    const bad = (message: string, path: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: [path] });
    if (!(f.window.x1 > f.window.x0 && f.window.y1 > f.window.y0)) bad("linearGraph: window spans must be positive", "window");
    if ((f.triangles?.length ?? 0) > 0 && f.equalAxis !== true) bad("linearGraph: a rise/run triangle demands equalAxis: true (8.EE.B.6)", "triangles");
    for (const t of f.triangles ?? []) {
      if (t.line >= f.lines.length) bad("linearGraph: triangle refers to a missing line", "triangles");
      if (!(t.x2 > t.x1)) bad("linearGraph: triangle needs x2 > x1", "triangles");
    }
    for (const pt of f.points ?? []) {
      if (pt.x < f.window.x0 || pt.x > f.window.x1 || pt.y < f.window.y0 || pt.y > f.window.y1)
        bad(`linearGraph: point (${pt.x}, ${pt.y}) sits outside the window`, "points");
    }
  }),
]);

export const TheoryBeat = z.object({
  scene: z.string().optional(),
  image: z.string().optional(),
  /** Move the caption band to the TOP of this beat's art. The band is bounded
   *  and translucent, but art whose subject sits low still reads better with the
   *  caption in the (usually empty) sky. Default "bottom". */
  captionPlacement: z.enum(["bottom", "top"]).optional(),
  /** "contain": show the COMPLETE story image (no cover-crop), letterboxed on
   *  `imageBg` (a scene-colour extension). The G6-8 framing rule: key subjects
   *  must survive every canvas size. Default stays cover for older lessons.
   *  "cover": fill the board edge to edge even on an `activityLayout` beat (no
   *  blurred side bands). Only for art drawn with a safe margin on every side.
   *  On a board much narrower than 16:9 (side crop > ~8%) the whole picture
   *  shows instead, so a child at the edge is never cut (ImageSlide). */
  imageFit: z.enum(["contain", "cover"]).optional(),
  imageBg: z.string().optional(),
  /** Art spec / alt text for an `image` beat, what the illustration should
   *  depict (for the art pipeline + accessibility). Authored even when the PNG
   *  is still a placeholder. */
  imageDescription: z.string().optional(),
  caption: z.string().optional(),
  say: z.string().optional(),
  /** When present, this beat is an inline MCQ (a knowledge-check STEP that
   *  renders in the LabConcepts slide, not a popup). The kid taps an answer,
   *  sees feedback, and can only advance once the correct option is chosen. */
  options: z.array(TheoryOption).optional(),
  /** COMMITMENT beat: the child locks in a PREDICTION and is NOT marked on it.
   *  No option carries `correct`, nothing turns green or red, no XP is paid, and
   *  Next unlocks the moment they choose. The pick is still persisted (same
   *  quizProgress bucket), so a later beat can quote it back with a
   *  `commitRecall` figure.
   *
   *  This exists because some ideas can only be taught by letting the child be
   *  WRONG first and disproving it with evidence a beat later ("two outcomes, so
   *  it must be 50-50" → drop the cap 40 times). The normal question gate
   *  corrects a wrong pick on the spot, which destroys the moment before the
   *  evidence arrives. Use it ONLY where the wrong answer is the lesson. */
  commit: z.boolean().optional(),
  /** QUESTION beats in a lesson with quizLook "play": how the answers sit (row · list · grid · pictures).
   *  Unset = picked from the answers (components/concepts/quizLook.ts playLayoutFor). Classic lessons ignore it. */
  layout: z.enum(["row", "list", "grid", "pictures"]).optional(),
  /** The opening beat of a CHECKPOINT (native quiz) task: it renders as the
   *  checkpoint's own introduction, and its presence puts the whole task in
   *  the purple assessment view. Opt-in per task, so no other lesson changes. */
  assessmentIntro: z.literal(true).optional(),
  /** QUESTION beats, Grade 1 route: a tap only SELECTS an option, and a big
   *  Check button submits it. The first SUBMITTED choice is the scored try, so
   *  a slipped finger is not a wrong answer. Opt-in; every other question
   *  still submits on tap. */
  submit: z.literal("confirm").optional(),
  /** QUESTION beats: a 🔊 button reads the question and each option aloud
   *  with the browser's own voice (nothing leaves the device). Hidden where
   *  the browser has no speech voice. */
  readAloud: z.literal(true).optional(),
  /** TRANSFER question (Module 7): asks about an AI the child meets outside
   *  the lesson (the chatbot, the photo app, the video feed) rather than about
   *  Hatch, so the bridge from the bench to the world is tested, not hoped for.
   *  validate-lessons requires one per blip big check, and refuses the flag on
   *  a beat that is not a question. */
  transfer: z.boolean().optional(),
  /** QUESTION beats: what the child READS once the retry is spent and the right
   *  answer is highlighted for them. Without it the panel falls back to "The
   *  answer is highlighted above 👆" — a POINTER, not a reason, at the one moment
   *  the child has proved they need the reason (named on ~16 screens across the
   *  tower + pizza reviews). Write the explanation, not the answer: state what is
   *  true and WHY, in the lesson's own words, e.g.
   *    "406 stays 406. The 0 shows there are 0 tens, and it keeps the 4 in the
   *     hundreds place."
   *  Student-facing (rendered under the options), so keep it to 1–2 short
   *  sentences; "\n" becomes a real line break. Supports **bold**. */
  reveal: z.string().optional(),
  /** An optional CODED diagram shown ABOVE a question's options, so a word
   *  problem is CONCRETE (the child SEES the pizzas / number line being asked
   *  about) instead of floating text. Reuses the shared fraction diagram kit. */
  figure: TheoryFigure.optional(),
  /** Real Blockly render on a QUESTION beat: a workspace serialization (same
   *  shape as solutionBlocks, may hold several top-level stacks) shown as the
   *  ACTUAL blocks the question asks about — e.g. the L9 whistle-hat vs
   *  loose-block trace item. Same BlockBeat renderer as `explainer.blocks`. */
  blocks: z.unknown().optional(),
  /** ASSESSMENT METADATA (question beats). `concept`: the ONE registry concept
   *  this item checks (mastery attribution). `level`: cognitive demand,
   *  recognize (recall) < apply (use it) < reason (debug/predict/choose).
   *  `objective`: the learning goal in plain words. Optional today; eval-lesson
   *  enforces registry membership + coverage, and they become required once all
   *  lessons are migrated (expand → migrate → contract). */
  concept: z.string().optional(),
  level: z.enum(["recognize", "apply", "reason"]).optional(),
  objective: z.string().optional(),
  /** When set, this beat is a hands-on micro-interaction in the slide canvas
   *  (e.g. "tiny-step", tap a command, watch Tiny obey). Advancing is gated
   *  until the child completes it. */
  interaction: z.string().optional(),
  /** Native-size activity controls; do not shrink reading text with the slide artwork. */
  activityLayout: z.literal(true).optional(),
  /** A text-forward DEFINITION / explainer slide (no visual scene) for ideas
   *  that need to be spelled out, not just illustrated. Renders a term heading
   *  + explanation + optional bullet points. */
  explainer: z
    .object({
      term: z.string().optional(),
      image: z.string().optional(),
      /** "wide": diagram-dominant two-column composition (diagram left, text
       *  right) so a concept slide FILLS the board instead of floating small
       *  in its centre — the G8 2/10 layout lesson. Only slides with a
       *  diagram/image may use it.
       *  "stack": the paid Learn slide, top to bottom: title, ONE dominant
       *  visual, at most two short lines, then the held reveal. */
      layout: z.enum(["wide", "stack"]).optional(),
      /** TEACHER-HELD REVEAL (`layout: "stack"`): the first Next shows this, the
       *  second advances. Nothing is recorded or marked, so it is a pause the
       *  class releases, never a gate. `diagram` / `image` replace the slide's
       *  visual once revealed; the slide's own diagram also receives `revealed`. */
      /** `replacesText`: once revealed, `text` takes the slide line's place
       *  (a pre-reveal instruction must not sit under the answer). */
      reveal: z.object({ label: z.string().max(24).optional(), text: z.string().optional(), diagram: z.string().optional(), image: z.string().optional(), replacesText: z.literal(true).optional() }).strict().optional(),
  /** A CODED concept diagram keyed into LESSON_DIAGRAMS (the World Cup /
       *  place-value house style): flat SVG drawn from the shared primitives,
       *  shown in the explainer's visual slot. Free-form key (a bad key renders
       *  nothing rather than crashing a live classroom). */
      diagram: z.string().optional(),
      /** Real Blockly render: a workspace serialization (same shape as
       *  solutionBlocks) shown as the ACTUAL palette block(s), not stylized art —
       *  rendered offscreen to an inline SVG in the explainer's visual slot. */
      blocks: z.unknown().optional(),
      text: z.string(),
      points: z.array(z.string()).optional(),
      /** CODED teaching visuals so the "learn" moment SHOWS the idea:
       *  a `model` (area pizza + number line), a stepped worked `example`
       *  ("watch me"), and a `counter` non-example (marked ✗). All optional. */
      model: z.object({ n: z.number().int().positive(), m: z.number().int().positive().optional(), word: z.string().optional(), eaten: z.number().int().nonnegative().optional(), topping: z.enum(["olive","mushroom","pepperoni"]).optional() }).optional(),
      /** A 0—1 NUMBER LINE: a fraction shown as a NUMBER with a home on the line
       *  (Grade-3 3.NF.A.2). `ticks` sets the equal intervals; up to two `marks`
       *  plot dots (e.g. 1/4 and 1/8 on ONE line, so 1/4 is visibly farther). */
      numberLine: z
        .object({
          ticks: z.number().int().positive(),
          marks: z
            .array(z.object({ n: z.number().int().positive(), m: z.number().int().nonnegative(), label: z.string().optional(), tone: z.enum(["a", "b"]).optional() }).refine((mk) => mk.m <= mk.n, { message: "numberLine mark: m must be <= n" }))
            .min(1)
            .max(2),
        })
        .optional(),
      example: z
        .object({
          title: z.string().optional(),
          /** What is drawn BETWEEN the step pizzas. Default "arrow" (→), which
           *  states a sequence — right for "watch me do it", WRONG for a set of
           *  things that are simply true side by side. "1/2 → 1/4" reads as a
           *  transformation that never happens. Use:
           *    "arrow" — step 1 THEN step 2 (a worked method, the default)
           *    "plus"  — the parts are ADDED (1/4 + 1/4 + 1/4 + 1/4 = 4/4)
           *    "none"  — a gallery of examples the child can just read */
          sep: z.enum(["arrow", "plus", "none"]).optional(),
          steps: z
            .array(
              z.object({
                n: z.number().int().positive(),
                shaded: z.number().int().nonnegative().optional(),
                label: z.string(),
                /** Colour of THIS step's shaded slices. Omit and the shared
                 *  pizza kit's default tomato shade is used (unchanged). Give
                 *  two steps the same tone to show they are the same thing. */
                tone: z.enum(["tomato", "pepperoni", "mushroom", "olive", "cheese"]).optional(),
              }),
            )
            .min(1),
        })
        .optional(),
      /** ONE WHOLE shared between several fractions — the composition picture:
       *  a single pizza whose slices are grouped into named, coloured regions
       *  (2 adjacent quarters of one colour ARE a half, and the child can see
       *  it), the number sentence at full size, and an optional 0→1 bar in the
       *  same colours so the area and linear models tell one story. Use this
       *  instead of `example` whenever the fractions share one whole: three
       *  separate step-circles show three pizzas where the text says one. */
      share: z
        .object({
          /** Equal slices the whole is cut into (every part is a whole number of these). */
          n: z.number().int().positive().max(12),
          parts: z
            .array(
              z.object({
                /** How many of the `n` slices this part covers (contiguous, in order). */
                slices: z.number().int().positive(),
                /** e.g. "1/2 pepperoni" — the fraction AND what it is. */
                label: z.string(),
                tone: z.enum(["tomato", "pepperoni", "mushroom", "olive", "cheese"]),
              }),
            )
            .min(1)
            .max(4),
          /** The point of the screen, set at full size, e.g.
           *  "1/2 + 1/4 + 1/4 = 1 whole pizza". */
          equation: z.string().optional(),
          /** Draw the same parts as a 0→1 bar under the pizza (default false). */
          bar: z.boolean().optional(),
        })
        .refine((s) => s.parts.reduce((t, p) => t + p.slices, 0) <= s.n, {
          message: "share: the parts' slices must not exceed n (they share ONE whole)",
        })
        .optional(),
      counter: z.object({ label: z.string(), n: z.number().int().positive().optional() }).optional(),
    })
    .optional(),
  /** A themed "Nonna's Recipe Card" concept slide (the pizza content-design
   *  theme): a coded, exact fraction diagram + the triple (pizza · bar · word ·
   *  symbol) + recipe-step bullets. Math is drawn in code, never AI. */
  recipe: z
    .object({
      secretNo: z.number().optional(),
      title: z.string(),
      text: z.string().optional(),
      points: z.array(z.string()).optional(),
      word: z.string().optional(),
      symbol: z.string().optional(),
      diagram: z
        .union([
          z.object({ kind: z.literal("pizza"), n: z.number(), shaded: z.number().optional() }),
          z.object({ kind: z.literal("bar"), n: z.number(), m: z.number() }),
          z.object({
            kind: z.literal("compare"),
            a: z.object({ n: z.number(), m: z.number().optional() }),
            b: z.object({ n: z.number(), m: z.number().optional() }),
          }),
        ])
        .optional(),
    })
    .optional(),
  /** Teacher "cheat note" for THIS beat, what to say / do / ask aloud while
   *  it's on screen (e.g. "actually clap 5 together; then ask: did we say clap
   *  five times, or clap-5?"). Facilitator-only; never shown to the child. */
  teacherNote: z.string().optional(),
  /** Optional explicit beat type tag (self-describing; otherwise inferred from
   *  which fields are present). */
  type: z
    .enum(["story", "concept", "example", "unplugged", "demo", "question", "recap", "celebrate", "cliffhanger"])
    .optional(),
})
  /* MCQ correctness is structural, and until now nothing checked it. `correct` is
   * optional on an option, so a question authored with NO correct answer -- or
   * with two -- validated clean and then broke on screen: correctIndex resolves
   * to -1, the reveal highlights nothing, and the child is trapped behind a gate
   * that can never open. Static-green on a dead screen is the failure mode this
   * repo keeps paying for (pizza shipped `eaten: 3` past typecheck, validate AND
   * build while rendering an untouched pizza). Both directions are checked here. */
  .superRefine((b, ctx) => {
    const opts = b.options ?? [];
    if (!opts.length) {
      if (b.commit) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "commit beat has no options to commit to", path: ["options"] });
      }
      return;
    }
    const correct = opts.filter((o) => o.correct).length;
    if (b.commit) {
      if (correct > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `commit beat must have NO correct option (found ${correct}) -- a commitment is a prediction, not a question, and marking it destroys the beat it sets up`,
          path: ["options"],
        });
      }
    } else if (correct !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          correct === 0
            ? "question beat has no correct option -- the child can never satisfy the gate (set `commit: true` if this is a prediction, not a question)"
            : `question beat has ${correct} correct options; exactly one is required`,
        path: ["options"],
      });
    }
  });

const Theory = z
  .object({
    title: z.string(),
    graphic: z.string().optional(),
    body: z.string(),
    beats: z.array(TheoryBeat).optional(),
    /** LEARNING-PAGE format (elder-kid scrollable doc). Presence of `scene`/
     *  `check` (with `body`, no `beats`) renders a single scrollable teaching
     *  page instead of paged beats. `scene` is an inline animated diagram (a
     *  per-project SCENES id); `check` is the end-of-page gated comprehension
     *  MCQ (the forward/Build-it button stays locked until it's answered). */
    scene: z.string().optional(),
    check: z
      .object({
        question: z.string(),
        /** A real code snippet to READ before answering: the World Cup
         *  "read the code, then reason" pattern teachers asked for. Rendered
         *  highlighted above the answer card (learning pages only). */
        code: z
          .object({ lang: z.enum(["html", "css", "javascript"]), source: z.string().min(1) })
          .strict()
          .optional(),
        options: z.array(TheoryOption),
        figure: TheoryFigure.optional(),
      })
      .optional(),
  })
  .superRefine((t, ctx) => {
    // A teach step is EITHER paged beats OR a scrollable learning page — never
    // both. Straddling is an author bug (which renderer wins is ambiguous).
    if (t.beats && (t.scene || t.check)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "theory: use EITHER paged `beats` OR a learning page (`scene`/`check`), not both",
      });
    }
  });

// ---------------------------------------------------------------------------
// Text-coding arm (the Python IDE projects, e.g. superhero-comic).
//
// These fields used to be SILENTLY STRIPPED by the lenient Task object, so a
// `validator` typo or a broken quiz shipped green through validate:lessons.
// They're now first-class + `.strict()`, and the `validator` string is checked
// against the real grader DSL (client/src/lib/validatorOps.ts) so an unknown op
// fails at authoring time instead of at a live student's Run.
// ---------------------------------------------------------------------------

const CodeLanguage = z.enum(["python", "javascript", "html", "css", "p5js"]);

/** A validator rule must be well-formed: every " && "-joined clause names a
 *  known grader op. A typo like `files_exists:` (note the s) is now an error. */
const ValidatorRule = z.string().superRefine((rule, ctx) => {
  const check = validatorRuleIsWellFormed(rule);
  if (!check.ok) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: check.badOp
        ? `validator uses an unknown grader op "${check.badOp}", see client/src/lib/validatorOps.ts for the allowed ops`
        : `validator rule is empty or malformed: "${rule}"`,
    });
  }
});

const QuizQuestion = z
  .object({
    q: z.string().min(1),
    options: z.array(z.string()).min(2),
    correctIndex: z.number().int().nonnegative(),
    explain: z.string().optional(),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (q.correctIndex >= q.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctIndex"],
        message: `correctIndex ${q.correctIndex} is out of range (only ${q.options.length} options)`,
      });
    }
  });

const Quiz = z
  .object({
    title: z.string().optional(),
    bonusXp: z.number().int().nonnegative().optional(),
    questions: z.array(QuizQuestion).min(1),
  })
  .strict();

/** Project-level AI-image tool cards (the "Make my hero picture" buttons). */
const SuggestedTool = z
  .object({
    tool: z.enum(["image", "video"]),
    label: z.string().min(1),
    promptTemplate: z.string().optional(),
    saveAs: z.string().optional(),
  })
  .strict();

/** Every key a Task may carry. Used to give text-coding tasks `.strict()`-style
 *  key checking (catch a misspelled `validaton`/`starterCod`) WITHOUT forcing
 *  strictness onto the deliberately-lenient stage/block tasks. Keep in sync with
 *  the Task object below. */
const KNOWN_TASK_KEYS: ReadonlySet<string> = new Set([
  "id", "title", "instructions", "whatYoullLearn", "conceptIds", "introducesConcept",
  "stepType", "facets", "difficulty", "track", "milestone", "success", "intendedSolution",
  "commonError", "paletteGate", "teacherNote", "teacherKey", "teacherPoints", "interaction", "rescuesFriend",
  "estimatedMinutes", "hints", "toolbox", "stageType", "stageConfig", "starterBlocks",
  // solutionBlocks belongs here too: a text-coding step can carry a BLOCK
  // solution (the planner steps build on a block canvas and grade the emitted
  // code), and omitting it made the strict check reject the teacher key's
  // answer as a misspelling.
  "solutionBlocks", "theory", "cta",
  // text-coding fields:
  "starterCode", "language", "validator", "failHint", "quiz", "blockCanvas", "cassette", "forcingProof", "seedFromTask", "pySheet", "agentPanel",
]);

// ---------------------------------------------------------------------------
// Task
// ---------------------------------------------------------------------------

export const Task = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    instructions: z.string().min(1),
    whatYoullLearn: z.string().optional(),
    conceptIds: z.array(z.string()).optional(),
    introducesConcept: z.string().optional(),
    /** Content revision of this step. A step whose content changed under the
     *  same id (a rewritten quiz, say) gets a new revision: the child keeps
     *  the old completion and XP as history (completedTaskIds,
     *  xpAwardedTaskIds), but the step counts as done NOW only once completed
     *  at this revision (store taskRevisions, lib/taskRevision.ts). */
    revision: z.string().min(1).optional(),
    /** ── Lesson-design metadata (schema-reference tags; engine ignores these,
     *  they persist the data structure for authoring, review + telemetry). ── */
    /** The step's role in the 45-min arc. (Distinct from `stageType`, which is
     *  the engine renderer.) */
    stepType: z
      .enum(["intro", "story", "teach", "unplugged", "guided", "practice", "debug", "create", "reflect", "checkpoint", "celebrate"])
      .optional(),
    /** Which SUB-SKILLS of the concept this step drills (e.g. loops →
     *  ["repeat-pattern"]). Checked against `concept-facets.json` by
     *  `eval:lesson` for coverage (did the lesson teach the whole concept?)
     *  and variety (is one facet drilled to death?). */
    facets: z.array(z.string()).optional(),
    /** Estimated challenge of a coding step, validated later vs telemetry. */
    difficulty: z.enum(["easy", "medium", "hard"]).optional(),
    /** A board win completes the step WITHOUT the full-screen level splash —
     *  the stage's own held celebration is the payoff and the rail's Next
     *  button advances. Used mid-lesson so the splash stays special for the
     *  finale board (five identical modals spend the celebration budget on
     *  its least specific asset). */
    quietWin: z.boolean().optional(),
    /** core = everyone · bonus = Challenge-Bank (fast finishers). */
    track: z.enum(["core", "bonus"]).optional(),
    /** A mid-lesson RANK the child earns: completing this step is a real place
     *  to stop. Demo lessons run one session and a slower class will not finish,
     *  so the stopping points are titles in the lesson's own story (Hawkeye's
     *  Recruit and Marksman), never a progress marker like "Milestone 1 of 3" or
     *  a slow/medium/fast label: those tell a child what they did NOT do, and a
     *  title is something they keep. The shared checkpoint card shows it, with
     *  keep going (an invitation from the story) or stop here for today. The
     *  lesson's last step is the finale and never carries one (refine below). */
    milestone: z
      .object({
        /** Overline, e.g. "New title earned". */
        over: z.string(),
        /** The title itself, e.g. "Web Designer". */
        title: z.string(),
        sub: z.string(),
        /** The checkpoint card's "✓ You learned": concept IDS from the concept
         *  registry, so each chip reads exactly as that concept's LabConcepts
         *  page is titled (the checkpoint format's rule). `color` is a hex
         *  (the chip style adds alpha to it). Each must be taught at or
         *  before this step (refine below). */
        learned: z
          .array(z.object({ concept: z.string(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict())
          .min(1),
        /** "Up next · steps a to b": later step ids. The chip is the concept's
         *  title when `concept` is given (a concept that step teaches), else
         *  the step's own title (a step that is not one new concept). Step
         *  numbers are derived from the ids, so they never drift. */
        next: z.array(z.object({ task: z.string(), concept: z.string().optional() }).strict()).min(1),
        /** The keep-going button: an invitation from the story (defaults to
         *  "Keep going"). */
        continueLabel: z.string().optional(),
      })
      .strict()
      .optional(),
    /** The win condition in words (coding steps). */
    success: z.string().optional(),
    /** The target program in words/pseudo (coding steps), also the auto-playtest oracle. */
    intendedSolution: z.string().optional(),
    /** The finished-build teacher key (a Blockly serialization) shown in the
     *  facilitator-only 🗝️ panel. Distinct from starterBlocks (the child's
     *  starting scaffold); solutionBlocks stay the finished build. */
    solutionBlocks: z.unknown().optional(),
    /** The predictable mistake this step anticipates (informs hints + debug). */
    commonError: z.string().optional(),
    /** Marks an INTENTIONAL toolbox restriction (e.g. Repeat locked to force
     *  stacking) so it isn't "fixed" as a cumulative-palette bug later. */
    paletteGate: z.boolean().optional(),
    /** Teacher "cheat note" for a CODING step (facilitator guidance for the
     *  activity, how to run it, what to watch for). Never shown to the child. */
    /** This step's activity happens AWAY from the screen: interviewing the person
     *  the agent is for, watching two real users finish a task without help,
     *  swapping suites with a partner, handing the card over.
     *
     *  The pacing gate counts a board, an in-panel puzzle and a code editor as
     *  the child DOING something, and would otherwise score the ship-day lessons
     *  as pure reading — when watching somebody use your software without helping
     *  is the most hands-on fifteen minutes in the module.
     *
     *  `leaves` NAMES WHAT LEAVES THE ROOM, and it is required.
     *
     *  This was a bare boolean for one commit, and a review caught what that
     *  meant: on the single gate measuring a property the author controls, the
     *  author could assert the answer. It was load-bearing on agent-l3 — 31% and
     *  failing without the annotation, 60% and passing with it — which is the
     *  lesson a design review had already named the worst-paced in the band, and
     *  the annotated step produced nothing at all.
     *
     *  So the claim now has to carry its evidence: a written note, a captured
     *  name, a card handed over, a decision recorded. "Answer out loud, then move
     *  on" does not qualify — it leaves nothing, and a step that leaves nothing
     *  is a step the child read. */
    handsOnOffScreen: z.object({
      /** What the child physically has, or has written, when the step ends. */
      leaves: z.string().min(12),
    }).strict().optional(),
    teacherNote: z.string().optional(),
    /** The rail's teacher brief (railTeacherBrief lessons, verified teachers only): at most TWO short lines a
     *  teacher can read mid-class, each taken from this step's own teacherNote: what to do now, and what to
     *  watch for. Without it the brief falls back to the note's first sentences. Never shown to the child. */
    teacherPoints: z.array(z.string().min(8).max(70)).max(2).optional(),
    /** Structured teacher key (v2): the ONE plain line naming the idea this
     *  step lands. It is the only authored field the key renders — the answer
     *  itself is the step's solutionBlocks / intendedSolution, and a check
     *  step's quiz answers are DERIVED from its own questions, never written
     *  here (a restated answer drifts the moment the question is edited).
     *  Never shown to the child. */
    teacherKey: z
      .object({ teaches: z.string().optional() })
      .strict()
      .optional(),
    /** Teach steps only: a hands-on micro-activity rendered in the RIGHT-rail
     *  stage (e.g. "tiny-step", tap a command, watch Tiny obey), while the
     *  center teaches. Keeps "doing" on the right where activities live. */
    interaction: z.string().optional(),
    rescuesFriend: z.string().optional(),
    /** Celebrate/finale step only: override the finale card's headline + body
     *  so it tells THIS lesson's story. Omit to keep the default copy. */
    finaleTitle: z.string().optional(),
    finaleBody: z.string().optional(),
    finaleKicker: z.string().optional(),
    finaleEmoji: z.string().optional(),
    estimatedMinutes: z.number().positive().optional(),
    /** Estimated teaching/discussion time within a mixed teach + Studio task. */
    teachingMinutes: z.number().nonnegative().optional(),
    hints: z.array(z.string()).optional(),
    /** Per-task palette override. Falls back to the project-level `toolbox`.
     *  Lets a mixed lesson swap palettes per step (e.g. maze step → full Move
     *  set, climb step → up + jump + loops). Resolved in AppLabPanel. */
    toolbox: z.string().optional(),
    stageType: StageType.optional(),
    // Validated against the right per-stage schema in `.superRefine` below.
    stageConfig: z.unknown().optional(),
    /** Optional pre-loaded BlockLab program (Blockly workspace-save JSON), e.g.
     *  a broken plan for a debugging step. Opaque blob, loaded by AppLabPanel. */
    starterBlocks: z.unknown().optional(),
    theory: Theory.optional(),
    /** ── Text-coding arm (Python IDE tasks). First-class + validated (see the
     *  strict sub-schemas above); no longer silently stripped. ── */
    /** Names a recorded conversation in lib/agent/cassettes.ts. A step that
     *  declares one gets the classlab.ai runtime installed before the learner's
     *  code runs, and every model call replays from the recording — so the step
     *  grades the same way for every child, in CI, offline, and costs nothing.
     *  See lib/agent/cassette.ts for why recordings rather than live calls. */
    cassette: z.string().optional(),
    /** Quiz Master lab panel in the codeLab rail (lib/agent/quizMasterLab):
     *  request = run a card's question; repeat = prediction + three calls;
     *  check = judge a claim against the excerpt (completes only on an accepted
     *  judgment, never on a Run); debug = a labelled practice program. */
    agentPanel: z.enum(["request", "repeat", "check", "debug"]).optional(),
    starterCode: z.string().optional(),
    language: CodeLanguage.optional(),
    validator: ValidatorRule.optional(),
    /** What to tell the child when a `stdout_regex` rule is the one that failed.
     *  A regex cannot describe itself, so without this the child reads "your
     *  printed output doesn't match what this step expects yet" — true, and
     *  useless. Say what the output must SHOW, not the pattern that checks it. */
    failHint: z.string().min(12).optional(),
    quiz: Quiz.optional(),
    /** Switches THIS step's editing surface from the code editor to a Blockly
     *  block-canvas. Presence = blocks mode. runtime:"web" → WebBlockLab (HTML/
     *  CSS/JS, toolbox names `web-*`); a python lesson → PyBlockLab (EduBlocks-
     *  style Python, toolbox names `py-*`). Either way the generated source is
     *  written into the SAME codeBuffers as the typed path, so grading is
     *  unchanged. */
    blockCanvas: z.object({ toolbox: z.string().default("web-core") }).strict().optional(),
    /** Python-blocks steps: an honest declaration that this step's validator
     *  cannot reject the PREVIOUS step's program (the grader has no op for what
     *  the step adds). `scripts/pyblocks-check.mjs` then reports the gap as a
     *  warning instead of failing; without the flag a non-forcing step fails
     *  the proof. Never a reason to skip strengthening a validator that CAN be
     *  strengthened. */
    forcingProof: z.enum(["weak"]).optional(),
    /** A typed-Python step that opens the CHILD'S OWN program: on arrival its
     *  buffer is seeded from the first listed task that has a buffer (a block
     *  step's generated Python), falling back to `starterCode` when none has.
     *  The graduation step of a blocks lesson: "the blocks were writing real
     *  Python all along, now edit it by hand". Seeded once, like starterCode. */
    seedFromTask: z.array(z.string().min(1)).nonempty().optional(),
    /** Python-blocks only: what the always-visible homework sheet (PySheet)
     *  asks for, drawn as ghost rows the program's output fills in. `name`
     *  = the machine's printed name, `row1` = n × 1, `table` = n × 1..10,
     *  `range` = n × start..end (Anya's 2nd/3rd answers), `list` = range +
     *  the kept-answers tray. Presentation only: the validator still grades. */
    pySheet: z.object({ goal: z.enum(["name", "row1", "table", "range", "list"]) }).optional(),
    cta: z
      .object({
        action: z.string(),
        label: z.string().optional(),
        videoUrl: z.string().optional(),
        hint: z.string().optional(),
        saveAs: z.string().optional(),
        /** action:"character-sheet" — override the capture modal's header
         *  (else it shows the comic hero copy "Character Sheet / Who is your hero?"). */
        title: z.string().optional(),
        kicker: z.string().optional(),
        /** runtime:"web" steps — the file tab to focus when this step opens
         *  (e.g. "style.css"), so "Open style.css" lands the student on it. */
        openFile: z.string().optional(),
        /** Image CTAs: a prompt template whose {placeholders} are filled from the
         *  project's Character Sheet, then seeded into the generate wizard. */
        promptTemplate: z.string().optional(),
        /** Image CTAs: filename of an existing asset (generated or seeded) to
         *  PRE-SELECT as the remix source (image-to-image), e.g. "hero.png" so
         *  the strip is drawn from the student's own hero — likeness locked. */
        sourceAsset: z.string().optional(),
        /** Image CTAs: the rail's "check the AI's work" card. Presence makes the
         *  step's completion the LEARNER's decision (keep / make it again / use
         *  the sample) instead of "a file by that name exists". `grid` overlays
         *  a 2x2 grid so a panel count can be checked by eye. */
        artCheck: z
          .object({
            title: z.string().optional(),
            grid: z.enum(["2x2"]).optional(),
            checks: z.array(z.string().min(1)).min(1).max(5),
          })
          .strict()
          .optional(),
        /** action:"character-sheet" — the fields to capture into the Character
         *  Sheet (persisted per-project, reused into prompts + starter code). */
        fields: z
          .array(
            z
              .object({
                key: z.string(),
                label: z.string(),
                placeholder: z.string().optional(),
                maxLength: z.number().int().positive().optional(),
                /** Fixed options rendered as tap-to-pick swatches/chips instead
                 *  of free text (e.g. signature colours). */
                choices: z.array(z.string()).optional(),
                /** runtime:"web" — stands in for this field in the PHONE PREVIEW
                 *  only, until the child picks (so step 1 shows "My Planner", not a
                 *  raw `{planner_title}`). Never written into the code buffers,
                 *  so the child's pick still fills them. */
                default: z.string().optional(),
              })
              .strict()
          )
          .optional(),
      })
      .optional(),
  })
  .passthrough()
  .superRefine((task, ctx) => {
    // Text-coding tasks get a `.strict()`-style unknown-key check (a misspelled
    // field on a code task is a footgun the lenient stage path can't afford
    // here). `.passthrough()` above keeps unknown keys visible so we can flag
    // them; stage/block tasks stay lenient (no check runs for them).
    const isTextCoding =
      task.starterCode !== undefined ||
      task.language !== undefined ||
      task.validator !== undefined ||
      task.quiz !== undefined;
    if (isTextCoding) {
      for (const key of Object.keys(task)) {
        if (!KNOWN_TASK_KEYS.has(key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [key],
            message: `unknown key "${key}" on a text-coding task, misspelled field? (strict)`,
          });
        }
      }
    }
    if (!task.stageType) {
      // No stage (e.g. a CTA/wrap task), a stray stageConfig is a likely mistake.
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
  /** Show each beat's `say` (the read-aloud script) ON the beat — a subtitle
   *  under the caption on story slides, a supporting line under concept figures.
   *  Default OFF (the app is silent by design; teachers lead the read-aloud), and
   *  ON only for `codeLab` lessons via the sidebar. Opt-in here for a `stepFocus`
   *  lesson so a projected teacher (and the class) SEE the words, not just one
   *  caption line — the biggest gap surfaced in the Candy demo walkthroughs. */
  showNarration: z.boolean().optional(),
  /** Young-learner FOCUS layout (opt-in, one project). stepFocus: the right rail
   *  becomes a pure step-list tracker (no ambient stage, no collapse toggle), so
   *  the child's attention is the center (slides + canvas); tablets collapse it
   *  to a thin status strip. Unset = today's rail for every other lesson. */
  focusMode: z.boolean().optional(),
  /** focusMode only: show a header chevron that manually collapses the step list
   *  to the icon strip on any device (the iPad auto-collapse still applies too). */
  railCollapsible: z.boolean().optional(),
  /** railCollapsible only: start with the step list collapsed on windows narrower than
   *  1400px, so a laptop-size window gives the slides their full width and no diagram has
   *  to be scaled down (scaled text lands on non-standard, too-small sizes). Opt-in. */
  railStartsCollapsed: z.boolean().optional(),
  /** For a VERIFIED teacher only (never a /play student): each rail step card shows the step's time, and opens
   *  (the step the class is on, or on hover) to what it teaches and two points from its teacherNote
   *  (workspace/railTeacher.tsx). Opt-in per lesson while teachers try it; unset = today's rail. */
  railTeacherBrief: z.boolean().optional(),
  /** Celebrations (components/templates/CelebrateWatcher.tsx): a right answer gets a burst + chime, a board won or
   *  a quiz completed gets confetti + a run. Opt-in per lesson; sound follows Settings → Sound. */
  celebrations: z.boolean().optional(),
  /** Students cannot move past a board they have not finished (arrows, step
   *  list, dots). Teachers browse freely. lib/stepGate.ts. */
  strictOrder: z.boolean().optional(),
  /** "play": the Grades 1-2 quiz look (answer tiles with A/B/C badges, a pop on the
   *  right answer, a shake on a wrong one; ConceptBeats QuestionPanel). The quiz start
   *  card and the numbered trail stay as they are. Unset keeps the classic rows every
   *  other lesson uses. Suneet 2026-11-12: "yours is too bland". */
  quizLook: z.enum(["play"]).optional(),
  /** The lesson's mentor. Each slide's `say` is shown in the slide band as the
   *  mentor's speech bubble (two lines at most; validate:lessons checks length). */
  mentor: z.object({ name: z.string().min(1).max(16), image: z.string().startsWith("/") }).strict().optional(),
  /** Module 7: the lesson's badge name, shown on the rail's badge socket
   *  ("Badge: Collector · 4 of 6"). One or two words. */
  badge: z.string().max(24).optional(),
  /** "filled": slides render at full-board density (bigger type, wider stems,
   *  figures scaled up). Opt-in per lesson so the seven shipped lessons keep
   *  their authored look. The G8 2/10 layout lesson: content authored for a
   *  420px card gets SCALED UP by the app, so sparse stays sparse. */
  slideLayout: z.enum(["filled"]).optional(),
  /** Content-safety visibility (P2.1). "published" = students may open it;
   *  "teacher-preview" / "draft" = teacher-only — students are blocked (client
   *  workspace gate + server backstop). Omit = "published". Stops a demo child
   *  deep-linking a teacher-preview lesson (e.g. Grade 7-8 Python with real AI
   *  spend) into the sales funnel mid-class. */
  status: z.enum(["published", "teacher-preview", "draft"]).optional(),
  /** Module 8 batch 8.1 (docs/ai-studio/hatch-m8/batch-8.1-design.md): a
   *  developer-only SIMULATION preview. While the lesson is open nothing counts:
   *  no step completion, no XP, no reward, no concept unlock; a banner says so.
   *  Only valid with status "draft" (validate-lessons enforces it). */
  preview: z.enum(["simulation"]).optional(),
  /** Layout opt-in for Python (`sidebarMode:"codeLab"`, no `runtime:"web"`) lessons
   *  that teach via scrollable learning pages: render the run OUTPUT (ConsolePanel)
   *  in the right rail's pinned band instead of the bottom drawer. Omit = the classic
   *  bottom console drawer (every existing code lesson, unchanged). */
  outputInRail: z.boolean().optional(),
  /** Python-blocks lessons (PyBlockLab): after ▶ Run & Check, the program's
   *  output plays out on a "machine" card over the canvas, where the child is
   *  already looking (the rail's Output band is off to the side). `title` names
   *  the machine; `persona` is the story character who types the input() answers
   *  and reacts with the step's `success` line when it passes. Omit = a plain
   *  "Your program" card. */
  pyMachine: z.object({ title: z.string(), persona: z.string().optional(), answers: z.array(z.string()).max(3).optional() }).optional(),
  /** Authoring surface (data-driven, additive + gated). `"tap"` = the Level-1
   *  tap-to-connect tray for pre-readers (ages ~5): no drag flyout, canvas pan
   *  disabled, blocks are tapped in and auto-connected. Omit = native drag
   *  Blockly (every existing project). Enum so a typo fails validation loudly. */
  authoring: z.enum(["tap"]).optional(),
  /** Blockly lessons whose stage must sit in the BlockLab panel's stage column
   *  (not the narrow right rail), e.g. the doodle worlds: a drawing pad, a
   *  human-check gate and a scene do not fit a rail. */
  /** Immersive beats: the LabConcepts board fills the whole panel with the
   *  title + caption + navigation overlaid on top (more room for content).
   *  Opt-in per project; unset = the classic card layout. */
  immersiveBeats: z.boolean().optional(),
  toolbox: z.string().optional(),
  thumbnail: z.string().optional(),
  /** Where the thumbnail is anchored when a wide cover crops it (a CSS
   *  object-position, e.g. "center 18%"). Unset = centred. The student
   *  hero stage is ~3:1, so a 16:9 cover with faces near the top lost the heads. */
  thumbnailFocus: z.string().optional(),
  /** AI-image tool cards surfaced in the workspace (text-coding projects). */
  suggestedTools: z.array(SuggestedTool).optional(),
  /** Bundled fallback input files fed to the code runtime when a matching real
   *  asset isn't present (offline / no-AI play + classroom insurance). */
  seedAssets: z.array(z.object({ filename: z.string().min(1), url: z.string().min(1) }).strict()).optional(),
  /** THE LEDGER. Files an EARLIER lesson's program wrote, staged into this
   *  lesson's filesystem so the child's own code can open them.
   *
   *  A module is meant to be a series, not an anthology. Without this, lesson 8
   *  had the child write four fields of their Agent Card and lesson 10 handed
   *  back eight blank ones, citing lessons they no longer had the files from.
   *  Inputs are otherwise staged only from THIS project's assets and outputs
   *  (ProjectWorkspacePage run()), so nothing a child made last week could
   *  reach them.
   *
   *  `from` is the lesson id that produced the file; `file` is its exact
   *  filename. Staged AFTER this project's own outputs, and staging is
   *  first-wins by name, so a file the child has already written in THIS lesson
   *  always beats the carried copy. A missing carried file is not an error —
   *  a child who skipped the earlier lesson must still be able to work, so the
   *  lesson's own code has to cope with it not being there. */
  carryFiles: z.array(z.object({
    from: z.string().min(1),
    file: z.string().min(1),
  }).strict()).optional(),

  /** A learning page's quick check (theory.check). Omitted = "advisory": a
   *  self-test that never locks anything (the 2026-08-08 planner-blocks
   *  decision, kept for every lesson that does not opt in). "gate": the step
   *  cannot be COMPLETED until the check is cleared (correct, or the answer
   *  revealed after the retry), and the lock holds on EVERY control that
   *  completes a reading page — the rail Continue, the page's own button and
   *  the forward arrow — because a lock one control bypasses is a fake gate.
   *  Jumping between steps stays open; it completes nothing. */
  quickCheck: z.enum(["advisory", "gate"]).optional(),

  /** Code runtime for text-coding (sidebarMode "codeLab") projects. "python" =
   *  Pyodide (the comic/default path); "web" = the student's HTML/CSS/JS files
   *  assembled into the sandboxed phone-frame live preview. Omitted = "python",
   *  so every existing lesson keeps its exact run() path. */
  runtime: z.enum(["python", "web"]).optional(),
  /** runtime:"web" only — the PROJECT-LEVEL files the student edits as tabs
   *  (e.g. index.html / style.css / script.js). `starter` seeds the buffer on
   *  entry with {placeholder}s filled from the Character Sheet pick. Web files
   *  are project-level (not per-task); each step grades the CURRENT task's
   *  validator against these buffers (source-based, see validatorOps.ts). */
  files: z
    .array(
      z
        .object({
          name: z.string().min(1),
          language: z.enum(["html", "css", "javascript"]),
          starter: z.string().default(""),
        })
        .strict(),
    )
    .optional(),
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
})
  /** A `commitRecall` figure quotes a child's own earlier prediction back at them.
   *  It reads `getQuizAnswer(quizKey(projectId, fromTask, fromBeat))` and renders
   *  NOTHING when that lookup misses — so a wrong index is invisible in the app,
   *  in the preview harness, and to typecheck/build. It has to be caught here.
   *  (It shipped wrong twice: inserting an image beat at position 0 during an art
   *  pass silently shifted every later index by one.) */
  .superRefine((project, ctx) => {
    // Ranks: never on the last step (that is the lesson's own finale).
    project.tasks.forEach((t, ti) => {
      const m = t.milestone;
      if (!m) return;
      const at = ["tasks", ti, "milestone"];
      if (ti === project.tasks.length - 1) ctx.addIssue({ code: z.ZodIssueCode.custom, path: at, message: "milestone on the LAST step: the final step is the lesson's finale and has its own card" });
      // "You learned" must be concepts the lesson has actually taught by now.
      const taught = new Set(project.tasks.slice(0, ti + 1).flatMap((x) => x.conceptIds ?? []));
      m.learned.forEach((l, li) => {
        if (!taught.has(l.concept)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...at, "learned", li], message: `"${l.concept}" is not taught at or before this step` });
      });
      // "Up next" = later steps, in order; a named concept must be one that step teaches.
      let prev = ti;
      m.next.forEach((n, ni) => {
        const j = project.tasks.findIndex((x) => x.id === n.task);
        if (j === -1) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...at, "next", ni], message: `next step "${n.task}" does not exist` });
        else if (j <= prev) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...at, "next", ni], message: `next step "${n.task}" must come after this step and after the one before it` });
        else if (n.concept && !(project.tasks[j].conceptIds ?? []).includes(n.concept)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [...at, "next", ni], message: `step "${n.task}" does not teach "${n.concept}"` });
        if (j > prev) prev = j;
      });
    });
    const byId = new Map(project.tasks.map((t) => [t.id, t]));
    project.tasks.forEach((task, ti) => {
      (task.theory?.beats ?? []).forEach((beat, bi) => {
        const fig = beat.figure;
        if (fig?.kind !== "commitRecall") return;
        const at = ["tasks", ti, "theory", "beats", bi, "figure"];
        const src = byId.get(fig.fromTask);
        if (!src) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...at, "fromTask"],
            message: `commitRecall points at task "${fig.fromTask}", which does not exist`,
          });
          return;
        }
        const target = (src.theory?.beats ?? [])[fig.fromBeat];
        if (!target) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...at, "fromBeat"],
            message: `commitRecall points at ${fig.fromTask}[${fig.fromBeat}], but that task has only ${(src.theory?.beats ?? []).length} beats`,
          });
          return;
        }
        if (!target.commit) {
          const real = (src.theory?.beats ?? []).flatMap((b, i) => (b.commit ? [i] : []));
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...at, "fromBeat"],
            message:
              `commitRecall points at ${fig.fromTask}[${fig.fromBeat}], which is not a commit beat — ` +
              `it would render nothing. ${real.length ? `The commit in "${fig.fromTask}" is at beat ${real.join(" or ")}.` : `"${fig.fromTask}" has no commit beat at all.`}`,
          });
        }
      });
    });
  });

export type Project = z.infer<typeof ProjectSchema>;
