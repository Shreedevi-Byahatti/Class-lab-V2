/**
 * Zod for the doodle ledger. Validation is PER ITEM (fold.ts / merge.ts): a
 * corrupt trial drops that trial into `rejected`, never the lesson — the
 * `resolveTrainerConfig` posture (TrainerStage.tsx), applied to child data.
 */
import { z } from "zod";
import { CAPS } from "./types";
import { PACKED_CARD_LEN } from "../trainer/pack64";

const id = z.string().min(1).max(64);
const at = z.number().finite().nonnegative();
const shortText = z.string().max(CAPS.textMax);

export const WorldIdSchema = z.enum(["ocean", "space", "garden", "castle", "jungle", "snow"]);
export const ActionIdSchema = z.enum([
  "fish-swim", "bubbles-rise", "rocket-launch", "stars-twinkle", "flower-bloom", "butterfly-flutter",
  "flag-wave", "door-open", "monkey-swing", "leaves-rustle", "snow-fall", "snowman-wave",
]);

export const DoodleCardSchema = z.object({
  id, lessonId: id, createdAt: at,
  source: z.enum(["child", "teacher-guest", "family-guest", "prepared"]),
  drawnAs: z.enum(["train", "test", "outside", "composite", "practice"]),
  intendedClassId: z.string().min(1).max(32).nullable(),
  b64: z.string().length(PACKED_CARD_LEN).optional(),
  pack: z.object({ id: z.string().min(1), cardId: z.string().min(1) }).strict().optional(),
  ephemeral: z.literal(true).optional(),
  retiredAt: at.optional(),
}).strict();

export const DatasetVersionSchema = z.object({
  id, lessonId: id, createdAt: at,
  cardIds: z.array(id).max(CAPS.trainingCards),
  labels: z.record(z.string().min(1)),
  basedOn: id.nullable(),
  reason: z.enum(["first-teach", "add-examples", "relabel", "remove-card", "move-test-to-train", "prepared"]),
  classOrder: z.array(z.string().min(1)).min(2).max(4),
}).strict();

export const ModelVersionSchema = z.object({
  id, lessonId: id, createdAt: at,
  datasetId: id,
  k: z.number().int().positive().max(9),
  classOrder: z.array(z.string().min(1)).min(2).max(4),
  source: z.enum(["child", "prepared"]),
}).strict();

export const TrialSchema = z.object({
  id, lessonId: id, at,
  modelId: id,
  cardId: id.nullable(),
  inputHash: z.string().max(16).optional(),
  predicted: z.string().min(1).max(32).nullable().optional(),
  returned: z.string().min(1).max(32).nullable(),
  judgment: z.enum(["matches", "not-what-i-drew", "neither", "unclear", "no-result"]),
  corrected: z.string().min(1).max(32).nullable().optional(),
  role: z.enum(["new-test", "tried-before", "outside-group", "practice", "guest"]),
  guestSessionId: id.optional(),
  taskId: z.string().max(64).optional(),
}).strict();

export const EvidenceCardSchema = z.object({
  id, lessonId: id, at, taskId: z.string().max(64),
  kind: z.enum(["mismatch", "no-mismatch-found"]),
  trialIds: z.array(id).max(8),
  noticed: shortText.optional(),
  nextTry: shortText.optional(),
}).strict();

export const ChangeRecordSchema = z.object({
  id, lessonId: id, at,
  beforeModelId: id, afterModelId: id,
  probeCardIds: z.array(id).max(8),
  beforeTrialIds: z.array(id).max(8),
  afterTrialIds: z.array(id).max(8),
  summary: z.enum(["went-up", "went-down", "same", "mixed"]),
}).strict();

const PlanSide = z.object({ classId: z.string().min(1).max(32), world: WorldIdSchema, action: ActionIdSchema }).strict();
export const WorldPlanSchema = z.object({ at, a: PlanSide, b: PlanSide }).strict();

export const ProgramRefSchema = z.object({
  id, lessonId: id, taskId: z.string().max(64), at, stack: z.enum(["a", "b"]), checkedAt: at.optional(),
}).strict();

export const GuestSessionSchema = z.object({
  id, lessonId: id, startedAt: at, kind: z.enum(["teacher", "family"]), permitted: z.boolean(), trialIds: z.array(id).max(64),
}).strict();

export const AuditRecordSchema = z.object({ id, lessonId: id, at, taskId: z.string().max(64), checked: z.number().int().nonnegative(), changed: z.number().int().nonnegative(), datasetId: id.nullable(), moved: z.number().int().nonnegative().optional(), out: z.number().int().nonnegative().optional(), practice: z.literal(true).optional() }).strict();

export const MakerBriefSchema = z.object({ at, drawing: z.string().min(1).max(32), response: z.string().min(1).max(32), guestQuestion: z.string().max(CAPS.textMax).optional() }).strict();

export const AliasSchema = z.string().regex(/^[A-Za-z0-9 ]{1,16}$/);
export const ArtifactEventSchema = z.discriminatedUnion("kind", [
  z.object({ at, kind: z.literal("state"), state: z.enum(["draft", "ready"]) }).strict(),
  z.object({ at, kind: z.literal("alias"), alias: AliasSchema }).strict(),
  z.object({ at, kind: z.literal("select"), evidenceIds: z.array(id).max(8) }).strict(),
]);

const TrickyStatusSchema = z.enum(["tricky", "fixed", "outside"]);
const trickyBase = { id, lessonId: id, at };
export const TrickyEventSchema = z.discriminatedUnion("kind", [
  z.object({ ...trickyBase, kind: z.literal("add"), cardId: id, said: z.string().min(1).max(32).nullable(), status: TrickyStatusSchema, taskId: z.string().max(64).optional() }).strict(),
  z.object({ ...trickyBase, kind: z.literal("dismiss"), cardId: id, taskId: z.string().max(64).optional() }).strict(),
  z.object({ ...trickyBase, kind: z.literal("status"), entryId: id, status: TrickyStatusSchema }).strict(),
  z.object({ ...trickyBase, kind: z.literal("star"), entryId: id, starred: z.boolean() }).strict(),
  z.object({ ...trickyBase, kind: z.literal("remove"), entryId: id }).strict(),
]);

const trayCheckBase = { id, lessonId: id, at, taskId: z.string().max(64) };
const trayKey = z.string().min(1).max(32);
export const TrayCheckEventSchema = z.discriminatedUnion("kind", [
  z.object({ ...trayCheckBase, kind: z.literal("name"), cardId: id, tray: trayKey, answer: trayKey, result: z.enum(["keep", "move", "out", "look-again"]), copyId: id.optional() }).strict(),
  z.object({ ...trayCheckBase, kind: z.literal("undo"), ofId: id, restoredId: id.optional() }).strict(),
  z.object({ ...trayCheckBase, kind: z.literal("drawn"), cardId: id, tray: trayKey }).strict(),
]);

/** The ledger ENVELOPE. Arrays are `unknown[]` here on purpose: items are
 *  validated one by one by `sanitizeLedger` so one bad item costs one item. */
export const DoodleLedgerEnvelopeSchema = z.object({
  v: z.literal(1),
  lessonId: id,
  seq: z.number().int().nonnegative(),
  cards: z.array(z.unknown()),
  datasetVersions: z.array(z.unknown()),
  modelVersions: z.array(z.unknown()),
  trials: z.array(z.unknown()),
  evidence: z.array(z.unknown()),
  changes: z.array(z.unknown()),
  programs: z.array(z.unknown()),
  guestSessions: z.array(z.unknown()),
  artifactEvents: z.array(z.unknown()),
  /** optional for ledgers written before audits existed */
  audits: z.array(z.unknown()).optional(),
  /** optional for ledgers written before the Tricky List existed */
  tricky: z.array(z.unknown()).optional(),
  /** optional for ledgers written before the Lesson 2 card check (QA F-02) */
  trayChecks: z.array(z.unknown()).optional(),
  plan: z.unknown().optional(),
  brief: z.unknown().optional(),
}).passthrough();
