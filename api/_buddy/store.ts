// The buddy store contract. Two implementations honour it with the SAME
// semantics: memoryStore.ts (the route tests' stand-in, atomic because each
// operation runs without yielding) and supabaseStore.ts (the SQL functions in
// migration 022, atomic under per-owner / per-class advisory locks).
//
// Field classes (A2 Storage):
//   durable provenance — ids, revisions, fingerprints, versions, mode, state,
//     verdicts, option ids, sentence ids, timestamps, cost: immutable.
//   deletable personal text — card wording, typed questions, reply text,
//     free-text reasons, quoted spans, notes: `null` once removed, with
//     `textRemovedAt` set. Never compared against after removal.

export type ActionState = "pending" | "unknown" | "done" | "failed" | "refused" | "abandoned";

export type CardFields = {
  name: string; learnerLevel: 3 | 4 | 5; role: string; packetId: string; packetVersion: string;
  jobTemplate: string; criteria: string[]; sentenceIds: string[]; rules: Record<string, boolean>;
};
export type CardWording = { job: string | null; rules: Record<string, string> };

export type CardRow = {
  id: string; studentId: string; revision: number; fingerprint: string; basedOn: string | null;
  fields: CardFields; wording: CardWording | null; textRemovedAt: string | null;
  baseGeneration: number; createdAt: string;
};
export type ConversationRow = {
  id: string; studentId: string; cardId: string; packetId: string; packetVersion: string;
  templateVersion: string; purpose: string; mode: string; headTurnId: string | null; createdAt: string;
};
export type TurnRow = {
  id: string; conversationId: string; studentId: string; actionId: string; seq: number;
  role: "learner" | "buddy"; text: string | null; textRemovedAt: string | null; createdAt: string;
};
/** The saved, non-content outcome of an action: what a replay returns. */
export type ActionOutcome = {
  httpStatus: number;
  state: "done" | "unavailable" | "refused" | "abandoned";
  reason?: string; category?: string; mode?: string;
  learnerTurnId?: string; buddyTurnId?: string; headTurnId?: string;
  /** The child's private details were hidden (the turn still went ahead). */
  notice?: "private_hidden";
  /** 8.2 cost log (non-content): the model that answered and its real usage.
   *  cost_cents books ceil cents for the caps; this keeps the exact spend. */
  model?: string;
  usage?: { inputTokens: number; outputTokens: number; reasoningTokens: number; costMicroUsd: number };
};
export type ActionRow = {
  id: string; studentId: string; classId: string; key: string; conversationId: string; requestedNew: boolean;
  cardId: string; packetVersion: string; templateVersion: string; expectedHead: string | null;
  message: string | null; messageDigest: string | null; state: ActionState; outcome: ActionOutcome | null;
  estCents: number; costCents: number | null; textRemovedAt: string | null; createdAt: string; completedAt: string | null;
};
/** `judgment` / `marking` arrive with migration 024 (L2 / L3 owned boards). */
export type FactKind = "note" | "check" | "test-run" | "case" | "observation" | "judgment" | "marking";

/** D9 (migration 024): a teacher's non-scoring mark on a submitted check. No
 *  child text; one per fact; a newer mark replaces the old one. */
export type ReviewMark = "looks-right" | "lets-talk";
export type ReviewRow = { factId: string; teacherId: string; mark: ReviewMark; createdAt: string; updatedAt: string };
/** A submitted check as the class teacher sees it on the room page. */
export type ClassCheckRow = { fact: FactRow; studentId: string; studentName: string; review: ReviewRow | null };
export type FactRow = {
  id: string; studentId: string; kind: FactKind; cardId: string | null; conversationId: string | null;
  data: Record<string, unknown>; text: Record<string, unknown> | null; textRemovedAt: string | null;
  baseGeneration: number; createdAt: string;
};
export type TargetKind = "all" | "card" | "conversation" | "action" | "fact";
export type Tombstone = {
  id: number; studentId: string; generation: number; targetKind: TargetKind; targetId: string | null;
  reason: "teacher" | "retention"; createdAt: string;
};

export type Snapshot = {
  generation: number; cards: CardRow[]; conversations: ConversationRow[]; turns: TurnRow[];
  actions: ActionRow[]; facts: FactRow[];
  /** Marks on this student's facts (the child sees them as a plain status). */
  reviews: ReviewRow[];
};

export type SaveCardInput = {
  studentId: string; id: string; basedOn: string | null; baseGeneration: number;
  fingerprint: string; fields: CardFields; wording: CardWording; now: string;
};
/** `bad_generation`: the write claims a generation the server has not
 *  reached, so it cannot be judged stale (review #4). `id_in_use`: the id
 *  belongs to another owner (never an exception, review #14). */
export type SaveCardResult =
  | { status: "saved" | "unchanged" | "existing"; card: CardRow; textRemoved: boolean; generation: number }
  | { status: "based_on_missing" | "bad_generation" | "id_in_use" };

export type FactInput = {
  studentId: string; id: string; kind: FactKind; cardId: string | null; conversationId: string | null;
  data: Record<string, unknown>; text: Record<string, unknown> | null; baseGeneration: number; now: string;
  /** The service already dropped the text (it quoted removed words). */
  textDropped: boolean;
};
export type FactResult =
  | { status: "inserted" | "existing"; fact: FactRow; textRemoved: boolean; generation: number }
  | { status: "bad_generation" | "id_in_use" };

export type Caps = { studentTurns: number; classTurns: number; studentCents: number; classCents: number };
export type ReserveInput = {
  studentId: string; classId: string; key: string; conversationId: string | null; cardId: string;
  packetId: string; packetVersion: string; templateVersion: string; purpose: string; mode: string;
  expectedHead: string | null; message: string; messageDigest: string; estCents: number; caps: Caps;
  /** Start of the cap day (UTC midnight), ISO. */
  dayStart: string;
  /** In-flight actions created before this are abandoned, not waited for. */
  abandonBefore: string;
  newActionId: string; newConversationId: string; now: string;
};
export type ReserveResult =
  | { status: "reserved"; action: ActionRow; conversation: ConversationRow }
  | { status: "duplicate" }
  | { status: "stale"; headTurnId: string | null }
  | { status: "in_flight" }
  | { status: "limit"; which: keyof Caps }
  | { status: "no_conversation" }
  | { status: "card_mismatch" };

export type CompleteInput = {
  studentId: string; actionId: string; from: ActionState[]; to: ActionState; outcome: ActionOutcome;
  costCents: number | null; learnerText: string | null; buddyText: string | null;
  learnerTurnId: string; buddyTurnId: string; now: string;
};
export type CompleteResult = { ok: false } | { ok: true; learnerTurnId?: string; buddyTurnId?: string; headTurnId?: string | null };

export interface BuddyStore {
  generation(studentId: string): Promise<number>;
  getCard(studentId: string, id: string): Promise<CardRow | null>;
  getConversation(studentId: string, id: string): Promise<ConversationRow | null>;
  getTurns(studentId: string, ids: string[]): Promise<TurnRow[]>;
  conversationTurns(studentId: string, conversationId: string): Promise<TurnRow[]>;
  findAction(studentId: string, key: string): Promise<ActionRow | null>;
  /** Mark an unknown action abandoned (CAS); used by a replay that finds it stale. */
  abandonAction(studentId: string, actionId: string, abandonBefore: string, outcome: ActionOutcome, now: string): Promise<boolean>;
  saveCard(input: SaveCardInput): Promise<SaveCardResult>;
  reserveAction(input: ReserveInput): Promise<ReserveResult>;
  completeAction(input: CompleteInput): Promise<CompleteResult>;
  insertFact(input: FactInput): Promise<FactResult>;
  snapshot(studentId: string): Promise<Snapshot>;
  deleteText(studentId: string, target: { kind: TargetKind; id: string | null }, reason: "teacher" | "retention", now: string): Promise<{ generation: number; found: boolean }>;
  /** Tombstone every piece of child text created before `cutoff`. */
  expireText(cutoff: string, now: string): Promise<{ owners: number }>;
  recordSafetyEvent(studentId: string, category: string, now: string): Promise<void>;
  /** D9: the submitted checks of the live students in ONE class, and only if
   *  that class is the teacher's (null otherwise: owner filter in the store). */
  classChecks(teacherId: string, classId: string): Promise<ClassCheckRow[] | null>;
  /** A fact by id, whoever owns it; the caller must check the owner. */
  getFactById(factId: string): Promise<FactRow | null>;
  /** Set or replace the mark (newest wins); `createdAt` is kept on replace. */
  setReview(input: { factId: string; teacherId: string; mark: ReviewMark; now: string }): Promise<ReviewRow>;
}
