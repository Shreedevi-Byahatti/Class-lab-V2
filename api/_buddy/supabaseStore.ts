// Production BuddyStore: migration 022's tables and SQL functions through the
// service-role client. Every query filters by student_id (the service role
// bypasses RLS). Atomicity comes from the SQL functions' advisory locks, not
// from this file; this file only maps rows.
//
// If migration 022 is not applied, calls throw BuddyStorageUnavailable and the
// routes answer 503, so the code is safe to deploy before the migration.
import { supabaseAdmin } from "../_utils/supabase.js";
import type {
  ActionOutcome, ActionRow, BuddyStore, CardRow, CompleteInput, CompleteResult, ConversationRow, FactInput,
  FactResult, FactRow, ReserveInput, ReserveResult, SaveCardInput, SaveCardResult, Snapshot, TargetKind, TurnRow,
} from "./store.js";

export class BuddyStorageUnavailable extends Error {
  constructor(detail: string) {
    super(`buddy storage is not available: ${detail}`);
    this.name = "BuddyStorageUnavailable";
  }
}
const MISSING = new Set(["PGRST202", "PGRST205", "42P01", "42883"]);
function fail(error: { message: string; code?: string }): never {
  throw error.code && MISSING.has(error.code) ? new BuddyStorageUnavailable(error.message) : new Error(`buddy database error: ${error.message}`);
}

type Db = Record<string, any>;
const card = (r: Db): CardRow => ({
  id: r.id, studentId: r.student_id, revision: r.revision, fingerprint: r.fingerprint, basedOn: r.based_on,
  fields: r.fields, wording: r.wording, textRemovedAt: r.text_removed_at, baseGeneration: r.base_generation, createdAt: r.created_at,
});
const conversation = (r: Db): ConversationRow => ({
  id: r.id, studentId: r.student_id, cardId: r.card_id, packetId: r.packet_id, packetVersion: r.packet_version,
  templateVersion: r.template_version, purpose: r.purpose, mode: r.mode, headTurnId: r.head_turn_id, createdAt: r.created_at,
});
const turn = (r: Db): TurnRow => ({
  id: r.id, conversationId: r.conversation_id, studentId: r.student_id, actionId: r.action_id, seq: r.seq, role: r.role,
  text: r.text, textRemovedAt: r.text_removed_at, createdAt: r.created_at,
});
const action = (r: Db): ActionRow => ({
  id: r.id, studentId: r.student_id, classId: r.class_id, key: r.idempotency_key, conversationId: r.conversation_id,
  requestedNew: r.requested_new, cardId: r.card_id, packetVersion: r.packet_version, templateVersion: r.template_version,
  expectedHead: r.expected_head, message: r.message, messageDigest: r.message_digest, state: r.state,
  outcome: r.outcome as ActionOutcome | null, estCents: r.est_cents, costCents: r.cost_cents,
  textRemovedAt: r.text_removed_at, createdAt: r.created_at, completedAt: r.completed_at,
});
const fact = (r: Db): FactRow => ({
  id: r.id, studentId: r.student_id, kind: r.kind, cardId: r.card_id, conversationId: r.conversation_id, data: r.data,
  text: r.text, textRemovedAt: r.text_removed_at, baseGeneration: r.base_generation, createdAt: r.created_at,
});

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabaseAdmin.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}
async function one(table: string, studentId: string, id: string): Promise<Db | null> {
  const { data, error } = await supabaseAdmin.from(table).select("*").eq("student_id", studentId).eq("id", id).maybeSingle();
  if (error) fail(error);
  return data;
}
/** Every row, paged: PostgREST caps a response (default 1000 rows), and a
 *  silent cut would make the client drop turns (review #6). */
const PAGE = 1000;
async function many(table: string, studentId: string, filter?: [string, string]): Promise<Db[]> {
  const out: Db[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabaseAdmin.from(table).select("*").eq("student_id", studentId);
    if (filter) q = q.eq(filter[0], filter[1]);
    const { data, error } = await q.order("id").range(from, from + PAGE - 1);
    if (error) fail(error);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

export class SupabaseBuddyStore implements BuddyStore {
  async generation(studentId: string) {
    const { data, error } = await supabaseAdmin.from("buddy_owners").select("generation").eq("student_id", studentId).maybeSingle();
    if (error) fail(error);
    return (data?.generation as number | undefined) ?? 0;
  }
  async getCard(studentId: string, id: string) { const r = await one("buddy_cards", studentId, id); return r ? card(r) : null; }
  async getConversation(studentId: string, id: string) { const r = await one("buddy_conversations", studentId, id); return r ? conversation(r) : null; }
  async getTurns(studentId: string, ids: string[]) {
    if (ids.length === 0) return [];
    const { data, error } = await supabaseAdmin.from("buddy_turns").select("*").eq("student_id", studentId).in("id", ids);
    if (error) fail(error);
    return (data ?? []).map(turn);
  }
  async conversationTurns(studentId: string, conversationId: string) {
    return (await many("buddy_turns", studentId, ["conversation_id", conversationId])).map(turn).sort((a, b) => a.seq - b.seq);
  }
  async findAction(studentId: string, key: string) {
    const { data, error } = await supabaseAdmin.from("buddy_actions").select("*").eq("student_id", studentId).eq("idempotency_key", key).maybeSingle();
    if (error) fail(error);
    return data ? action(data) : null;
  }
  async abandonAction(studentId: string, actionId: string, abandonBefore: string, outcome: ActionOutcome, now: string) {
    return rpc<boolean>("buddy_abandon_action", { p_student: studentId, p_action: actionId, p_abandon_before: abandonBefore, p_outcome: outcome, p_now: now });
  }
  async saveCard(i: SaveCardInput): Promise<SaveCardResult> {
    const res = await rpc<{ status: string; id?: string; text_removed?: boolean; generation?: number }>("buddy_save_card", {
      p_student: i.studentId, p_id: i.id, p_based_on: i.basedOn, p_base_generation: i.baseGeneration,
      p_fingerprint: i.fingerprint, p_fields: i.fields, p_wording: i.wording, p_now: i.now,
    });
    if (res.status === "based_on_missing" || res.status === "bad_generation" || res.status === "id_in_use") return { status: res.status };
    const c = await this.getCard(i.studentId, res.id!);
    return { status: res.status as "saved" | "unchanged" | "existing", card: c!, textRemoved: !!res.text_removed, generation: res.generation ?? 0 };
  }
  async insertFact(i: FactInput): Promise<FactResult> {
    const res = await rpc<{ status: "inserted" | "existing" | "bad_generation" | "id_in_use"; id: string; text_removed: boolean; generation: number }>("buddy_insert_fact", {
      p_student: i.studentId, p_id: i.id, p_kind: i.kind, p_card: i.cardId, p_conversation: i.conversationId,
      p_data: i.data, p_text: i.text, p_base_generation: i.baseGeneration, p_text_dropped: i.textDropped, p_now: i.now,
    });
    if (res.status === "bad_generation" || res.status === "id_in_use") return { status: res.status };
    const f = await one("buddy_facts", i.studentId, res.id);
    return { status: res.status, fact: fact(f!), textRemoved: res.text_removed, generation: res.generation };
  }
  async reserveAction(i: ReserveInput): Promise<ReserveResult> {
    const res = await rpc<{ status: string; action_id?: string; conversation_id?: string; head_turn_id?: string | null; which?: string }>("buddy_reserve_action", {
      p_student: i.studentId, p_class: i.classId, p_key: i.key, p_conversation: i.conversationId, p_card: i.cardId,
      p_packet_id: i.packetId, p_packet_version: i.packetVersion, p_template_version: i.templateVersion,
      p_purpose: i.purpose, p_mode: i.mode, p_expected_head: i.expectedHead, p_message: i.message, p_digest: i.messageDigest,
      p_est_cents: i.estCents, p_cap_student_turns: i.caps.studentTurns, p_cap_class_turns: i.caps.classTurns,
      p_cap_student_cents: i.caps.studentCents, p_cap_class_cents: i.caps.classCents, p_day_start: i.dayStart,
      p_abandon_before: i.abandonBefore, p_new_action: i.newActionId, p_new_conversation: i.newConversationId, p_now: i.now,
    });
    switch (res.status) {
      case "reserved": {
        const a = await one("buddy_actions", i.studentId, res.action_id!);
        const c = await this.getConversation(i.studentId, res.conversation_id!);
        return { status: "reserved", action: action(a!), conversation: c! };
      }
      case "stale": return { status: "stale", headTurnId: res.head_turn_id ?? null };
      case "limit": return { status: "limit", which: res.which as keyof ReserveInput["caps"] };
      case "duplicate": case "in_flight": case "no_conversation": case "card_mismatch": return { status: res.status };
      default: throw new Error(`unexpected reservation status: ${res.status}`);
    }
  }
  async completeAction(i: CompleteInput): Promise<CompleteResult> {
    const res = await rpc<{ ok: boolean; learner_turn_id?: string; buddy_turn_id?: string; head_turn_id?: string | null }>("buddy_complete_action", {
      p_student: i.studentId, p_action: i.actionId, p_from: i.from, p_to: i.to, p_outcome: i.outcome, p_cost: i.costCents,
      p_learner_text: i.learnerText, p_buddy_text: i.buddyText,
      p_learner_turn: i.to === "done" ? i.learnerTurnId : null, p_buddy_turn: i.to === "done" ? i.buddyTurnId : null, p_now: i.now,
    });
    if (!res.ok) return { ok: false };
    return { ok: true, learnerTurnId: res.learner_turn_id ?? undefined, buddyTurnId: res.buddy_turn_id ?? undefined, headTurnId: res.head_turn_id ?? null };
  }
  async snapshot(studentId: string): Promise<Snapshot> {
    // The generation FIRST, then the rows (review #2). A deletion that lands in
    // between leaves the client with the OLDER generation and already-removed
    // text: its later writes are judged stale, never the reverse (a newer
    // generation paired with words that were already deleted).
    const g = await this.generation(studentId);
    const [cs, vs, ts, as, fs] = await Promise.all([
      many("buddy_cards", studentId), many("buddy_conversations", studentId),
      many("buddy_turns", studentId), many("buddy_actions", studentId), many("buddy_facts", studentId),
    ]);
    return {
      generation: g, cards: cs.map(card).sort((a, b) => a.revision - b.revision), conversations: vs.map(conversation),
      turns: ts.map(turn).sort((a, b) => a.seq - b.seq), actions: as.map(action), facts: fs.map(fact),
    };
  }
  async deleteText(studentId: string, target: { kind: TargetKind; id: string | null }, reason: "teacher" | "retention", now: string) {
    const res = await rpc<{ found: boolean; generation: number }>("buddy_delete_text", {
      p_student: studentId, p_kind: target.kind, p_target: target.id, p_reason: reason, p_now: now,
    });
    return { found: res.found, generation: res.generation };
  }
  async expireText(cutoff: string, now: string) {
    return { owners: await rpc<number>("buddy_expire_text", { p_cutoff: cutoff, p_now: now }) };
  }
  async recordSafetyEvent(studentId: string, category: string, now: string) {
    const { error } = await supabaseAdmin.from("buddy_safety_events").insert({ student_id: studentId, category, created_at: now });
    if (error) fail(error);
  }
}

/** The teacher owns the student's class. */
export async function teacherOwnsStudent(teacherId: string, studentId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("students").select("id, classes!inner ( teacher_id )").eq("id", studentId).eq("classes.teacher_id", teacherId).maybeSingle();
  if (error) fail(error);
  return !!data;
}
