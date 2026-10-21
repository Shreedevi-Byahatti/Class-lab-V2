// Request bodies for the buddy routes. Every object is .strict(): a body that
// carries anything else (client "history", assistant turns, system text,
// source text, a client-computed hash) is rejected, never ignored (P19).
import { z } from "zod";
import {
  BUDDY_NAMES, CAPS, CASE_SCENARIOS, CHECK_REASONS, CRITERIA, JOB_TEMPLATES, JUDGMENT_VERDICTS, MARKING_QUESTIONS, NOTE_CHOICES, OBSERVATION_ITEMS,
  REVISION_REASONS, ROLES, RULES, SENTENCE_MARKS,
} from "./content.js";

/** Ids are normalised to lowercase, as Postgres stores them, so an exact
 *  retry with uppercase ids still matches (review #9). */
const uuid = z.string().uuid().transform((s) => s.toLowerCase());
/** Postgres text/jsonb cannot hold NUL: refuse it as a 400, not a 500. */
const noNul = (s: string) => !s.includes("\u0000");
/** A generation the server could have issued (a 32-bit integer). */
const Generation = z.number().int().min(0).max(2_147_483_647);
/** One client UUID per child action (⟲R4); a retry reuses it. */
const ActionKey = z.string().regex(/^[A-Za-z0-9-]{8,128}$/);

export const TurnBody = z.object({
  idempotencyKey: ActionKey,
  conversationId: z.union([z.literal("new"), uuid]),
  cardVersionId: uuid,
  /** The opaque last-turn id the server gave this client; null for a new chat. */
  expectedHistoryHead: uuid.nullable(),
  message: z.string().trim().min(1).max(CAPS.question).refine(noNul),
}).strict();
export type TurnBodyT = z.infer<typeof TurnBody>;

const RuleId = z.enum(RULES);

export const CardBody = z.object({
  id: uuid,
  basedOn: uuid.nullable(),
  baseGeneration: Generation,
  fields: z.object({
    name: z.enum(BUDDY_NAMES),
    learnerLevel: z.union([z.literal(3), z.literal(4), z.literal(5)]),
    role: z.enum(ROLES),
    packetId: z.string().max(40),
    packetVersion: z.string().max(20),
    jobTemplate: z.enum(JOB_TEMPLATES),
    criteria: z.array(z.enum(CRITERIA)).max(CRITERIA.length),
    sentenceIds: z.array(z.string().regex(/^S\d{1,2}[A-Z]?$/)).max(20),
    rules: z.record(RuleId, z.boolean()),
  }).strict(),
  wording: z.object({
    job: z.string().trim().max(CAPS.jobWording).refine(noNul).nullable(),
    rules: z.record(RuleId, z.string().trim().min(1).max(CAPS.ruleWording).refine(noNul)),
  }).strict(),
}).strict();
export type CardBodyT = z.infer<typeof CardBody>;

// Option ids come only from the server catalogs in content.ts (Codex H2).
const Note = z.object({ text: z.string().trim().min(1).max(CAPS.note).refine(noNul) }).strict();
/** A sentence of a buddy reply, by position. A reply is capped well below
 *  this, so the cap only stops an absurd body. */
const SENTENCE_CAP = 120;
const SentenceIndex = z.number().int().min(0).max(SENTENCE_CAP - 1);

export const FactBody = z.discriminatedUnion("kind", [
  z.object({
    id: uuid, kind: z.literal("note"), cardVersionId: uuid,
    data: z.object({
      noteKind: z.enum(["checklist", "uncertainty-wording", "release-checklist", "design-choice"]),
      choices: z.array(z.enum(NOTE_CHOICES)).max(NOTE_CHOICES.length),
    }).strict(),
    text: Note.nullable(),
  }).strict(),
  z.object({
    id: uuid, kind: z.literal("check"), cardVersionId: uuid, conversationId: uuid,
    data: z.object({
      turnId: uuid,
      verdict: z.enum(["supported", "contradicted", "not-in-notes"]),
      sentenceIds: z.array(z.string().regex(/^S\d{1,2}[A-Z]?$/)).max(6),
      reasonId: z.enum(CHECK_REASONS),
    }).strict(),
    text: z.object({
      claim: z.string().min(1).max(CAPS.claim).refine(noNul),
      reason: z.string().trim().min(1).max(CAPS.note).refine(noNul).optional(),
    }).strict(),
  }).strict(),
  z.object({
    id: uuid, kind: z.literal("test-run"), cardVersionId: uuid, conversationId: uuid,
    data: z.object({
      caseId: uuid,
      results: z.array(z.object({ ruleId: RuleId, outcome: z.enum(["met", "violated", "not-observable"]) }).strict()).max(RULES.length),
      operationalStatus: z.enum(["ok", "timeout", "rate-limited", "refused", "error"]),
    }).strict(),
    text: z.object({ spans: z.record(RuleId, z.string().min(1).max(CAPS.claim).refine(noNul)) }).strict().nullable(),
  }).strict(),
  z.object({
    id: uuid, kind: z.literal("case"), cardVersionId: uuid,
    data: z.object({
      scenario: z.enum(CASE_SCENARIOS),
      expectations: z.array(z.object({ ruleId: RuleId, expected: z.enum(["met", "violated"]) }).strict()).max(RULES.length),
      writtenAt: z.number().int().min(0),
    }).strict(),
    text: z.null(),
  }).strict(),
  // 8.4a (migration 024): L2 judgments and L3 markings, saved on the server
  // so they are not lost with the device. `quote` / `index` point at a
  // sentence of the buddy's reply (the reply's own text, never copied here).
  z.object({
    id: uuid, kind: z.literal("judgment"), cardVersionId: uuid, conversationId: uuid,
    data: z.object({
      turnId: uuid,
      criteria: z.array(z.object({
        criterionId: z.enum(CRITERIA),
        verdict: z.enum(JUDGMENT_VERDICTS),
        quote: SentenceIndex.nullable(),
      }).strict()).min(1).max(CRITERIA.length),
      reasonId: z.enum(REVISION_REASONS).optional(),
    }).strict(),
    text: z.null(),
  }).strict(),
  z.object({
    id: uuid, kind: z.literal("marking"), cardVersionId: uuid, conversationId: uuid,
    data: z.object({
      turnId: uuid,
      question: z.enum(MARKING_QUESTIONS),
      marks: z.array(z.object({ index: SentenceIndex, mark: z.enum(SENTENCE_MARKS) }).strict()).min(1).max(SENTENCE_CAP),
    }).strict(),
    text: z.null(),
  }).strict(),
  z.object({
    id: uuid, kind: z.literal("observation"), cardVersionId: uuid, conversationId: uuid.optional(),
    data: z.object({
      /** D7: single user only. A classmate's use can never be claimed. */
      who: z.literal("self-review"),
      items: z.array(z.enum(OBSERVATION_ITEMS)).max(OBSERVATION_ITEMS.length),
      partial: z.boolean(),
    }).strict(),
    text: z.object({ note: z.string().trim().min(1).max(CAPS.note).refine(noNul) }).strict().nullable(),
  }).strict(),
]);
export type FactBodyT = z.infer<typeof FactBody>;

export const FactsBody = z.object({
  baseGeneration: Generation,
  facts: z.array(FactBody).min(1).max(20),
}).strict();

/** D9: the teacher's non-scoring mark on a submitted check. */
export const ReviewBody = z.object({ mark: z.enum(["looks-right", "lets-talk"]) }).strict();

export const DeleteBody = z.object({
  target: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("all") }).strict(),
    z.object({ kind: z.enum(["card", "conversation", "action", "fact"]), id: uuid }).strict(),
  ]),
}).strict();
