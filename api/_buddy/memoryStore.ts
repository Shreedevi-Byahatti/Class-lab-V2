// In-memory BuddyStore: the route tests' stand-in for migration 022, with the
// SAME semantics as its SQL functions. Each operation runs to completion
// without an `await` between its reads and writes, so in Node's single thread
// it is atomic, which is what the advisory locks give the SQL version.
import { buddyAlertEvent } from "./moderation.js";
import type {
  ActionOutcome, ActionRow, BuddyStore, CardRow, CompleteInput, CompleteResult, ConversationRow, FactInput,
  FactResult, FactRow, ReserveInput, ReserveResult, SaveCardInput, SaveCardResult, Snapshot, TargetKind,
  Tombstone, TurnRow, ClassCheckRow, ReviewMark, ReviewRow,
} from "./store.js";

const clone = <T>(x: T): T => structuredClone(x);
const IN_FLIGHT = new Set(["pending", "unknown"]);

export class MemoryBuddyStore implements BuddyStore {
  owners = new Map<string, number>();
  cards = new Map<string, CardRow>();
  conversations = new Map<string, ConversationRow>();
  turns = new Map<string, TurnRow>();
  actions = new Map<string, ActionRow>();
  facts = new Map<string, FactRow>();
  tombstones: Tombstone[] = [];
  safetyEvents: { studentId: string; category: string; at: string }[] = [];
  /** The teacher-alert rows the real store writes to student_events. */
  alerts: NonNullable<ReturnType<typeof buddyAlertEvent>>[] = [];
  reviews = new Map<string, ReviewRow>();
  /** The slice of students/classes the D9 review needs (tests fill it). */
  roster = new Map<string, { name: string; classId: string; deleted?: boolean }>();
  /** class id → its teacher, as `classes.teacher_id`. */
  classes = new Map<string, string>();
  private tombId = 0;

  // ── helpers (synchronous) ──────────────────────────────────────────
  private gen(studentId: string) { return this.owners.get(studentId) ?? 0; }

  /** The card and every `basedOn` ancestor (cycle-safe). */
  private lineageCards(studentId: string, cardId: string | null): string[] {
    const out: string[] = [];
    let cur = cardId;
    while (cur && !out.includes(cur)) {
      const c = this.cards.get(cur);
      if (!c || c.studentId !== studentId) break;
      out.push(cur);
      cur = c.basedOn;
    }
    return out;
  }

  private descendants(studentId: string, cardId: string): string[] {
    return [...this.cards.values()]
      .filter((c) => c.studentId === studentId && this.lineageCards(studentId, c.id).includes(cardId))
      .map((c) => c.id);
  }

  /** ⟲R3: does a write made under `baseGeneration` have a tombstone newer than
   *  that generation anywhere in its lineage? Never looks at deleted words. */
  private lineageTouched(studentId: string, baseGeneration: number, cardIds: string[], conversationId: string | null): boolean {
    if (baseGeneration >= this.gen(studentId)) return false;
    return this.tombstones.some((t) => {
      if (t.studentId !== studentId || t.generation <= baseGeneration) return false;
      // Stricter than lineage (review #12): after ANY newer teacher deletion a
      // stale write keeps no child text, whatever it is linked to. Retention
      // tombstones (old text only) use the precise lineage below.
      if (t.reason === "teacher" || t.targetKind === "all") return true;
      if (t.targetKind === "card") return cardIds.includes(t.targetId!);
      if (t.targetKind === "conversation") return t.targetId === conversationId;
      if (t.targetKind === "action") return !!conversationId && this.actions.get(t.targetId!)?.conversationId === conversationId;
      if (t.targetKind === "fact") {
        const f = this.facts.get(t.targetId!);
        return !!f && ((f.cardId !== null && cardIds.includes(f.cardId)) || (!!conversationId && f.conversationId === conversationId));
      }
      return false;
    });
  }

  private tombstone(studentId: string, generation: number, kind: TargetKind, id: string | null, reason: "teacher" | "retention", now: string) {
    this.tombstones.push({ id: ++this.tombId, studentId, generation, targetKind: kind, targetId: id, reason, createdAt: now });
  }

  /** The fingerprint is a hash of the wording, so it goes too (review #7). */
  private clearCard(c: CardRow, now: string) { c.wording = null; c.fingerprint = `removed:${c.id}`; c.textRemovedAt ??= now; }
  private clearTurn(t: TurnRow, now: string) { t.text = null; t.textRemovedAt ??= now; }
  /** An in-flight action whose text is deleted is abandoned, so its reply can
   *  never write the deleted question back as a turn (review #1). */
  private clearAction(a: ActionRow, now: string) {
    a.message = null; a.messageDigest = null; a.textRemovedAt ??= now;
    if (IN_FLIGHT.has(a.state)) {
      a.state = "abandoned";
      a.outcome = { httpStatus: 503, state: "abandoned", reason: "text_removed" };
      a.completedAt = now;
    }
  }
  private clearFact(f: FactRow, now: string) { f.text = null; f.textRemovedAt ??= now; }

  // ── reads ──────────────────────────────────────────────────────────
  async generation(studentId: string) { return this.gen(studentId); }
  async getCard(studentId: string, id: string) {
    const c = this.cards.get(id);
    return c && c.studentId === studentId ? clone(c) : null;
  }
  async getConversation(studentId: string, id: string) {
    const c = this.conversations.get(id);
    return c && c.studentId === studentId ? clone(c) : null;
  }
  async getTurns(studentId: string, ids: string[]) {
    return ids.map((id) => this.turns.get(id)).filter((t): t is TurnRow => !!t && t.studentId === studentId).map(clone);
  }
  async conversationTurns(studentId: string, conversationId: string) {
    return [...this.turns.values()].filter((t) => t.studentId === studentId && t.conversationId === conversationId)
      .sort((a, b) => a.seq - b.seq).map(clone);
  }
  async findAction(studentId: string, key: string) {
    const a = [...this.actions.values()].find((x) => x.studentId === studentId && x.key === key);
    return a ? clone(a) : null;
  }
  async snapshot(studentId: string): Promise<Snapshot> {
    const mine = <T extends { studentId: string }>(m: Map<string, T>) => [...m.values()].filter((x) => x.studentId === studentId).map(clone);
    return {
      generation: this.gen(studentId), cards: mine(this.cards).sort((a, b) => a.revision - b.revision),
      conversations: mine(this.conversations), turns: mine(this.turns).sort((a, b) => a.seq - b.seq),
      actions: mine(this.actions), facts: mine(this.facts),
      reviews: [...this.reviews.values()].filter((v) => this.facts.get(v.factId)?.studentId === studentId).map(clone),
    };
  }

  // ── D9 teacher review (migration 024) ──────────────────────────────
  async classChecks(teacherId: string, classId: string): Promise<ClassCheckRow[] | null> {
    if (this.classes.get(classId) !== teacherId) return null;
    const live = new Map([...this.roster.entries()].filter(([, s]) => s.classId === classId && !s.deleted));
    return [...this.facts.values()]
      .filter((f) => f.kind === "check" && f.data.status === "submitted" && live.has(f.studentId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((f) => ({ fact: clone(f), studentId: f.studentId, studentName: live.get(f.studentId)!.name, review: this.reviews.has(f.id) ? clone(this.reviews.get(f.id)!) : null }));
  }
  async getFactById(factId: string) {
    const f = this.facts.get(factId);
    return f ? clone(f) : null;
  }
  async setReview(i: { factId: string; teacherId: string; mark: ReviewMark; now: string }): Promise<ReviewRow> {
    const old = this.reviews.get(i.factId);
    const row: ReviewRow = { factId: i.factId, teacherId: i.teacherId, mark: i.mark, createdAt: old?.createdAt ?? i.now, updatedAt: i.now };
    this.reviews.set(i.factId, row);
    return clone(row);
  }

  // ── writes ─────────────────────────────────────────────────────────
  async saveCard(i: SaveCardInput): Promise<SaveCardResult> {
    const existing = this.cards.get(i.id);
    if (existing) {
      if (existing.studentId !== i.studentId) return { status: "id_in_use" };
      return { status: "existing", card: clone(existing), textRemoved: !!existing.textRemovedAt, generation: this.gen(i.studentId) };
    }
    if (i.baseGeneration > this.gen(i.studentId)) return { status: "bad_generation" };
    if (i.basedOn) {
      const b = this.cards.get(i.basedOn);
      if (!b || b.studentId !== i.studentId) return { status: "based_on_missing" };
    }
    const mine = [...this.cards.values()].filter((c) => c.studentId === i.studentId);
    const latest = mine.sort((a, b) => b.revision - a.revision)[0];
    if (latest && latest.fingerprint === i.fingerprint && !latest.textRemovedAt) {
      return { status: "unchanged", card: clone(latest), textRemoved: false, generation: this.gen(i.studentId) };
    }
    const strip = this.lineageTouched(i.studentId, i.baseGeneration, this.lineageCards(i.studentId, i.basedOn), null);
    const card: CardRow = {
      id: i.id, studentId: i.studentId, revision: (latest?.revision ?? 0) + 1,
      fingerprint: strip ? `removed:${i.id}` : i.fingerprint, // never a hash of words it dropped
      basedOn: i.basedOn, fields: clone(i.fields), wording: strip ? null : clone(i.wording),
      textRemovedAt: strip ? i.now : null, baseGeneration: i.baseGeneration, createdAt: i.now,
    };
    this.cards.set(card.id, card);
    return { status: "saved", card: clone(card), textRemoved: strip, generation: this.gen(i.studentId) };
  }

  async insertFact(i: FactInput): Promise<FactResult> {
    const existing = this.facts.get(i.id);
    if (existing) {
      if (existing.studentId !== i.studentId) return { status: "id_in_use" };
      return { status: "existing", fact: clone(existing), textRemoved: !!existing.textRemovedAt, generation: this.gen(i.studentId) };
    }
    if (i.baseGeneration > this.gen(i.studentId)) return { status: "bad_generation" };
    const strip = i.textDropped || (i.text !== null && this.lineageTouched(i.studentId, i.baseGeneration, this.lineageCards(i.studentId, i.cardId), i.conversationId));
    const fact: FactRow = {
      id: i.id, studentId: i.studentId, kind: i.kind, cardId: i.cardId, conversationId: i.conversationId,
      data: clone(i.data), text: strip ? null : clone(i.text), textRemovedAt: strip ? i.now : null,
      baseGeneration: i.baseGeneration, createdAt: i.now,
    };
    this.facts.set(fact.id, fact);
    return { status: "inserted", fact: clone(fact), textRemoved: strip, generation: this.gen(i.studentId) };
  }

  async reserveAction(i: ReserveInput): Promise<ReserveResult> {
    if ([...this.actions.values()].some((a) => a.studentId === i.studentId && a.key === i.key)) return { status: "duplicate" };
    let conv: ConversationRow | undefined;
    if (i.conversationId) {
      conv = this.conversations.get(i.conversationId);
      if (!conv || conv.studentId !== i.studentId) return { status: "no_conversation" };
      if (conv.cardId !== i.cardId) return { status: "card_mismatch" };
      for (const a of this.actions.values()) {
        if (a.conversationId !== conv.id || !IN_FLIGHT.has(a.state)) continue;
        if (a.createdAt < i.abandonBefore) {
          a.state = "abandoned";
          a.outcome = { httpStatus: 503, state: "abandoned", reason: "abandoned" };
          a.completedAt = i.now;
        } else {
          return { status: "in_flight" };
        }
      }
      if (conv.headTurnId !== i.expectedHead) return { status: "stale", headTurnId: conv.headTurnId };
    } else if (i.expectedHead !== null) {
      return { status: "stale", headTurnId: null };
    }
    const today = [...this.actions.values()].filter((a) => a.createdAt >= i.dayStart);
    const cents = (xs: ActionRow[]) => xs.reduce((n, a) => n + (a.costCents ?? a.estCents), 0);
    const mine = today.filter((a) => a.studentId === i.studentId);
    const cls = today.filter((a) => a.classId === i.classId);
    if (mine.length + 1 > i.caps.studentTurns) return { status: "limit", which: "studentTurns" };
    if (cents(mine) + i.estCents > i.caps.studentCents) return { status: "limit", which: "studentCents" };
    if (cls.length + 1 > i.caps.classTurns) return { status: "limit", which: "classTurns" };
    if (cents(cls) + i.estCents > i.caps.classCents) return { status: "limit", which: "classCents" };
    if (!conv) {
      conv = {
        id: i.newConversationId, studentId: i.studentId, cardId: i.cardId, packetId: i.packetId,
        packetVersion: i.packetVersion, templateVersion: i.templateVersion, purpose: i.purpose, mode: i.mode,
        headTurnId: null, createdAt: i.now,
      };
      this.conversations.set(conv.id, conv);
    }
    const action: ActionRow = {
      id: i.newActionId, studentId: i.studentId, classId: i.classId, key: i.key, conversationId: conv.id,
      requestedNew: i.conversationId === null, cardId: i.cardId, packetVersion: i.packetVersion,
      templateVersion: i.templateVersion, expectedHead: i.expectedHead, message: i.message,
      messageDigest: i.messageDigest, state: "pending", outcome: null, estCents: i.estCents, costCents: null,
      textRemovedAt: null, createdAt: i.now, completedAt: null,
    };
    this.actions.set(action.id, action);
    return { status: "reserved", action: clone(action), conversation: clone(conv) };
  }

  async completeAction(i: CompleteInput): Promise<CompleteResult> {
    const a = this.actions.get(i.actionId);
    if (!a || a.studentId !== i.studentId || !i.from.includes(a.state) || a.textRemovedAt) return { ok: false };
    const outcome: ActionOutcome = { ...i.outcome };
    if (i.to === "done") {
      const conv = this.conversations.get(a.conversationId)!;
      if (conv.headTurnId !== a.expectedHead) return { ok: false };
      const seq = [...this.turns.values()].filter((t) => t.conversationId === conv.id).length;
      const mk = (id: string, role: "learner" | "buddy", text: string | null, n: number): TurnRow => ({
        id, conversationId: conv.id, studentId: a.studentId, actionId: a.id, seq: seq + n, role, text,
        textRemovedAt: null, createdAt: i.now,
      });
      this.turns.set(i.learnerTurnId, mk(i.learnerTurnId, "learner", i.learnerText, 0));
      this.turns.set(i.buddyTurnId, mk(i.buddyTurnId, "buddy", i.buddyText, 1));
      conv.headTurnId = i.buddyTurnId;
      Object.assign(outcome, { learnerTurnId: i.learnerTurnId, buddyTurnId: i.buddyTurnId, headTurnId: i.buddyTurnId });
    }
    a.state = i.to;
    a.outcome = outcome;
    a.costCents = i.costCents;
    a.completedAt = i.now;
    return { ok: true, learnerTurnId: outcome.learnerTurnId, buddyTurnId: outcome.buddyTurnId, headTurnId: outcome.headTurnId ?? null };
  }

  async abandonAction(studentId: string, actionId: string, abandonBefore: string, outcome: ActionOutcome, now: string) {
    const a = this.actions.get(actionId);
    if (!a || a.studentId !== studentId || !IN_FLIGHT.has(a.state) || a.createdAt >= abandonBefore) return false;
    a.state = "abandoned";
    a.outcome = outcome;
    a.completedAt = now;
    return true;
  }

  async deleteText(studentId: string, target: { kind: TargetKind; id: string | null }, reason: "teacher" | "retention", now: string) {
    const mine = <T extends { studentId: string }>(m: Map<string, T>) => [...m.values()].filter((x) => x.studentId === studentId);
    let cards: CardRow[] = [], turns: TurnRow[] = [], actions: ActionRow[] = [], facts: FactRow[] = [];
    if (target.kind === "all") {
      cards = mine(this.cards); turns = mine(this.turns); actions = mine(this.actions); facts = mine(this.facts);
    } else if (target.kind === "card") {
      const c = this.cards.get(target.id!);
      if (!c || c.studentId !== studentId) return { generation: this.gen(studentId), found: false };
      const ids = this.descendants(studentId, c.id);
      cards = mine(this.cards).filter((x) => ids.includes(x.id));
      // Conversations run on these cards: their prompts carried the deleted
      // wording, so replies may repeat it. Their text goes too, and an
      // in-flight reply is abandoned before it can be stored (Codex H1).
      const convs = mine(this.conversations).filter((v) => ids.includes(v.cardId)).map((v) => v.id);
      turns = mine(this.turns).filter((t) => convs.includes(t.conversationId));
      actions = mine(this.actions).filter((a) => convs.includes(a.conversationId));
      facts = mine(this.facts).filter((f) => (f.cardId !== null && ids.includes(f.cardId)) || (f.conversationId !== null && convs.includes(f.conversationId)));
    } else if (target.kind === "conversation") {
      const c = this.conversations.get(target.id!);
      if (!c || c.studentId !== studentId) return { generation: this.gen(studentId), found: false };
      turns = mine(this.turns).filter((t) => t.conversationId === c.id);
      actions = mine(this.actions).filter((a) => a.conversationId === c.id);
      facts = mine(this.facts).filter((f) => f.conversationId === c.id);
    } else if (target.kind === "action") {
      const a = this.actions.get(target.id!);
      if (!a || a.studentId !== studentId) return { generation: this.gen(studentId), found: false };
      actions = [a];
      turns = mine(this.turns).filter((t) => t.actionId === a.id);
      facts = mine(this.facts).filter((f) => f.conversationId === a.conversationId);
    } else {
      const f = this.facts.get(target.id!);
      if (!f || f.studentId !== studentId) return { generation: this.gen(studentId), found: false };
      facts = [f];
    }
    const generation = this.gen(studentId) + 1;
    this.owners.set(studentId, generation);
    this.tombstone(studentId, generation, target.kind, target.id, reason, now);
    cards.forEach((c) => this.clearCard(c, now));
    turns.forEach((t) => this.clearTurn(t, now));
    actions.forEach((a) => this.clearAction(a, now));
    facts.forEach((f) => this.clearFact(f, now));
    return { generation, found: true };
  }

  async expireText(cutoff: string, now: string) {
    const touched = new Map<string, { kind: TargetKind; id: string }[]>();
    const note = (sid: string, kind: TargetKind, id: string) => {
      const l = touched.get(sid) ?? [];
      if (!l.some((x) => x.kind === kind && x.id === id)) l.push({ kind, id });
      touched.set(sid, l);
    };
    for (const c of this.cards.values()) if (c.wording !== null && c.createdAt < cutoff) { this.clearCard(c, now); note(c.studentId, "card", c.id); }
    for (const t of this.turns.values()) if (t.text !== null && t.createdAt < cutoff) { this.clearTurn(t, now); note(t.studentId, "action", t.actionId); }
    for (const a of this.actions.values()) if (a.message !== null && a.createdAt < cutoff) { this.clearAction(a, now); note(a.studentId, "action", a.id); }
    for (const f of this.facts.values()) if (f.text !== null && f.createdAt < cutoff) { this.clearFact(f, now); note(f.studentId, "fact", f.id); }
    for (const [sid, targets] of touched) {
      const generation = this.gen(sid) + 1;
      this.owners.set(sid, generation);
      for (const t of targets) this.tombstone(sid, generation, t.kind, t.id, "retention", now);
    }
    return { owners: touched.size };
  }

  async recordSafetyEvent(studentId: string, category: string, now: string) {
    this.safetyEvents.push({ studentId, category, at: now });
    const alert = buddyAlertEvent(studentId, category);
    if (alert) this.alerts.push(alert);
  }
}
