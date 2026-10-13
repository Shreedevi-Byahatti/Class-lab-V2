/**
 * "My Hatch": the child's OWN picture sorter across the nine `blip-l*`
 * lessons (Grades 3–5, Module 7 "How AI Actually Works").
 *
 * Why this exists. Before it, the bench kept its examples in component state
 * and re-seeded an authored pack on every mount (TrainerStage.tsx, the
 * `useState(() => seedPack …)` initialiser), so nothing the child built
 * survived a step change, and the ship-day exhibit was an authored "Model v4".
 * The only durable trace was `aiStudioDrawings`, a 24-card pool deduped on
 * label+pixels that silently drops the oldest card and mixes deliberate
 * sabotage fakes with real examples.
 *
 * Shape law (the Grades 1–2 doodle ledger's, proven there): every lesson row
 * keeps an APPEND-ONLY ledger of facts. Facts may reference ids minted by an
 * earlier lesson but never rewrite them. One read model (fold.ts) folds every
 * lesson's ledger in order. So:
 *   - a teaching collection is the fold of card + edit facts, and the model a
 *     child taught is a FROZEN dataset version (ids + labels + content hashes),
 *     not whatever happens to be on the bench now;
 *   - "stale" is a fingerprint comparison, so a relabel or a redraw at the same
 *     card count is noticed (the old bench compared counts only);
 *   - a test run belongs to exactly one model version and one test set, and a
 *     report reads exactly one run: nothing is pooled across lessons or models;
 *   - a merge of two copies of the same ledger is a union by id.
 *
 * Prepared Lab experiments never enter these collections. They are recorded as
 * `labs` facts so their outcomes are saved without being called the child's.
 */

export const HATCH_LEDGER_VERSION = 1 as const;
/** The engine the models here run on (lib/trainer/engine.ts, k=1 cosine). A
 *  run records it so a future engine change cannot silently reinterpret it. */
export const HATCH_ENGINE = "knn-cosine-crop32-v1" as const;

/** Who made a card. `prepared` resolves through lib/trainer/packs.ts. */
export type HatchCardSource = "learner" | "prepared" | "borrowed";
/** Where a card lives. `sandbox` is practice poison (Lesson 5) and never joins
 *  My Hatch, whatever happens to its label later. */
export type HatchCollection = "my-hatch" | "sandbox";
/** Intent AT CREATION, never edited: a teaching candidate or a reserved test
 *  drawing. A reserved test card can never be included in teaching. */
export type HatchCardIntent = "teach" | "test";

export type HatchCard = {
  id: string; // `${lessonId}:c${seq}`
  lessonId: string;
  createdAt: number;
  source: HatchCardSource;
  collection: HatchCollection;
  intent: HatchCardIntent;
  /** The name the child gave it when they made it (null = not sure yet). */
  label: string | null;
  /** 1368-char packed 32×32 grid (lib/trainer/pack64). Prepared cards carry it
   *  too, so a saved model can be rebuilt without re-resolving a pack. */
  b64: string;
  pack?: { id: string; cardId: string };
  /** Lineage: learner cards are their own origin; prepared cards name the pack
   *  card; a card imported from the pre-ledger pool says so. */
  originId: string;
  /** Hash of the packed pixels. Two cards with the same hash are the same
   *  drawing however they are named or numbered. */
  contentHash: string;
  /** Imported from the old `aiStudioDrawings` pool by the child's own choice. */
  legacy?: true;
  /** Lesson 4: who drew it, as a fixed pseudonym (HATCH_ARTISTS), never a
   *  real name. Absent = the child, as in every earlier lesson. */
  artist?: HatchArtist;
  /** Lesson 6: the drawing-style group it belongs to, fixed at creation like
   *  the intended label ("boxy", "round head"). */
  style?: string;
};

/** The only artist values a card may carry: no free text, so no real names. */
export const HATCH_ARTISTS = ["me", "partner-1", "partner-2", "partner-3", "partner-4", "town-set", "juno", "vik", "bo"] as const;
export type HatchArtist = (typeof HATCH_ARTISTS)[number];

/** A change to an existing card. `remove` is the only way a card leaves the
 *  collection, and it is a recorded decision, never an eviction. */
export type HatchEdit = {
  id: string;
  lessonId: string;
  at: number;
  cardId: string;
  kind: "label" | "include" | "exclude" | "remove";
  label?: string | null;
  /** The child's spoken/typed reason, kept as their words. Never graded. */
  reason?: string;
};

export type HatchDataset = {
  id: string; // `${lessonId}:d${seq}`
  lessonId: string;
  createdAt: number;
  /** The FULL frozen teaching set: truth needs no replay. */
  cardIds: string[];
  labels: Record<string, string>; // cardId → label it was taught as
  hashes: Record<string, string>; // cardId → contentHash at teach time
  classOrder: string[];
  fingerprint: string;
  basedOn: string | null;
};

export type HatchModel = {
  id: string; // `${lessonId}:m${seq}`
  lessonId: string;
  createdAt: number;
  datasetId: string;
  k: 1;
  engine: typeof HATCH_ENGINE;
  classOrder: string[];
};

/** A reserved set of test drawings, reserved BEFORE any result was seen. */
export type HatchTestSet = {
  id: string; // `${lessonId}:t${seq}`
  lessonId: string;
  createdAt: number;
  name: string;
  cardIds: string[];
  /** The intended label of each item, fixed at reservation. */
  labels: Record<string, string>;
  provenance: "learner" | "prepared" | "mixed";
  /** Set when the set exists to be a separate fresh check. */
  role: "check" | "fresh";
};

export type HatchRunItem = {
  cardId: string;
  expected: string;
  /** What Hatch said; null when there was no model to ask. */
  predicted: string | null;
  status: "scored" | "unclear" | "no-answer";
  nearestId?: string;
  word?: string;
  /** The child's own check of Hatch's answer. */
  judgment?: "matches" | "different" | "unclear";
};

export type HatchRun = {
  id: string; // `${lessonId}:r${seq}`
  lessonId: string;
  at: number;
  taskId: string;
  modelId: string;
  testSetId: string;
  items: HatchRunItem[];
  /** The child's prediction before Run, if the step asked for one. */
  predictedMatches?: number;
};

/** A prepared Lab experiment's actual outcome. Saved so the recap can say what
 *  happened, and kept out of every "your Hatch" claim. */
export type HatchLab = {
  id: string; // `${lessonId}:x${seq}`
  lessonId: string;
  at: number;
  taskId: string;
  kind: string;
  data: Record<string, unknown>;
};

export type HatchLedger = {
  v: typeof HATCH_LEDGER_VERSION;
  lessonId: string;
  seq: number;
  cards: HatchCard[];
  edits: HatchEdit[];
  datasets: HatchDataset[];
  models: HatchModel[];
  testSets: HatchTestSet[];
  runs: HatchRun[];
  labs: HatchLab[];
  /** The child's own records about My Hatch's evidence (batch 4). Older
   *  ledgers have none; sanitize fills []. */
  notes: HatchNote[];
};

/** A record the child writes about THEIR Hatch's evidence, chosen from fixed
 *  options (never free text, so no personal details can enter). `labs` stays
 *  for prepared experiments only.
 *    journal   L7 Ghost Journal row: one run item, the child's judgment and why
 *    limit     L7 honest limit of one model version
 *    grid-read L8 one grid cell explained
 *    report    L8 a report on one model, one tray, one run, with two watch-outs
 *    exhibit   L9 My Exhibit: the current version, its report, the visitor
 *              test, the keep-or-change decision, an observation, a limit
 *  A report is current only while its model is the latest one; after that it
 *  is history, shown as history, never deleted. */
export type HatchNote = {
  id: string; // `${lessonId}:n${seq}`
  lessonId: string;
  at: number;
  taskId: string;
  kind: "journal" | "limit" | "grid-read" | "report" | "exhibit";
  modelId?: string;
  runId?: string;
  testSetId?: string;
  cardId?: string;
  /** Option ids from the lesson's fixed lists. */
  choice?: string;
  choices?: string[];
  data?: Record<string, unknown>;
};

/** "Something Else" is a class only once a teaching card is named it. */
export const HATCH_ELSE = "else";

export function emptyHatchLedger(lessonId: string): HatchLedger {
  return { v: HATCH_LEDGER_VERSION, lessonId, seq: 0, cards: [], edits: [], datasets: [], models: [], testSets: [], runs: [], labs: [], notes: [] };
}

/** Bounded, never evicting. The cap exists so a lesson row cannot grow without
 *  limit; reaching it is a visible "full" refusal, not a silent drop. */
export const HATCH_MAX_LEARNER_CARDS = 72;

/** The module's class vocabulary, in ONE fixed order for every lesson. The
 *  order is part of a collection's fingerprint, so a per-lesson list (L1 has
 *  two classes, L2 three) would make an unchanged L1 model look stale in L2. */
export const HATCH_CLASS_ORDER = ["rocket", "robot", "donut"] as const;

/** The owned boards of the L1-L3 slice (stageConfig.owned). */
export const HATCH_BOARDS = [
  "lab-predict", "label-fix", "my-first",
  "mixed-queue", "duplicate", "my-collection",
  "reserve-test", "compare-versions", "report-denominator",
  // Batch 3 · L4 New Eyes
  "other-hands", "provenance-fix", "variety-fix",
  // Batch 3 · L5 Break and Repair
  "sandbox-sabotage", "junk-fault", "sabotage-report",
  // Batch 3 · L6 Who Is Missing?
  "style-case", "style-audit", "denominator-dashboard",
  // Batch 4 · L7 Ghosts in Its Eyes
  "ghost-tray", "else-repair", "my-ghosts",
  // Batch 4 · L8 The Ghost Map
  "grid-run", "my-report", "report-fix",
  // Batch 4 · L9 Drop Day (the Module 7 capstone)
  "visitor-test", "stale-exhibit", "my-exhibit",
] as const;
export type HatchBoardId = (typeof HATCH_BOARDS)[number];
