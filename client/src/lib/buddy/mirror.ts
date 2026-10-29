/**
 * Module 8 buddy ledger: the CLIENT mirror (batch 8.0).
 *
 * The server holds every buddy record (migration 022). This mirror is what a
 * device shows and what it has not sent yet. It NEVER rides the project
 * progress blob (child text is not copied into cloud-saved lesson state, A2),
 * so the store's `...serverState` overwrite hazard does not apply; the merge
 * rule that matters is server snapshot ⇄ local mirror, below:
 *   • confirmed records: the server wins, by id. A server "text removed"
 *     always beats a local copy that still has the words (D4, ⟲R3).
 *   • pending local writes: kept until the server returns their id.
 *   • offline writes carry the generation they were made under, so the server
 *     can strip words a teacher deleted meanwhile.
 *   • a turn response is placed by ITS action and turn ids; a replay never
 *     becomes the answer to a newer question (⟲R4).
 * The first board (8.1) wires this into the store; nothing in 8.0 renders it.
 */

export type ServerCard = {
  id: string; revision: number; fingerprint: string; basedOn: string | null;
  fields: Record<string, unknown>; wording: { job: string | null; rules: Record<string, string> } | null;
  textRemoved: boolean; createdAt: string;
};
export type ServerTurn = { id: string; actionId: string; seq: number; role: "learner" | "buddy"; text: string | null; textRemoved: boolean };
export type ServerConversation = {
  id: string; cardId: string; packet: string; templateVersion: string; mode: string; purpose: string;
  headTurnId: string | null; turns: ServerTurn[];
};
export type ServerFact = {
  id: string; kind: string; cardId: string | null; conversationId: string | null;
  data: Record<string, unknown>; text: Record<string, unknown> | null; textRemoved: boolean;
  /** D9 (migration 024): the class teacher's mark on a submitted check, shown
   *  to the child as a plain status. Absent before 024 or when unmarked. */
  review?: { mark: "looks-right" | "lets-talk"; at: string } | null;
};
export type BuddyServerState = {
  generation: number; cards: ServerCard[]; conversations: ServerConversation[];
  actions: { id: string; conversationId: string; state: string }[]; facts: ServerFact[];
};

export type PendingWrite =
  | { kind: "card"; id: string; baseGeneration: number; body: Record<string, unknown> }
  | { kind: "fact"; id: string; baseGeneration: number; body: Record<string, unknown> };

/** A question the child sent and is waiting on, keyed by its action key. */
export type PendingQuestion = { key: string; conversationId: string; message: string; actionId?: string };

export type BuddyMirror = {
  /** The student this mirror belongs to. A shared device keeps one mirror per
   *  student; another student's pending writes or generation are never sent
   *  under this token (review #16). */
  ownerId: string;
  generation: number;
  cards: ServerCard[];
  conversations: ServerConversation[];
  facts: ServerFact[];
  pending: PendingWrite[];
  waiting: PendingQuestion[];
};

export const emptyMirror = (ownerId = ""): BuddyMirror => ({ ownerId, generation: 0, cards: [], conversations: [], facts: [], pending: [], waiting: [] });

/** Server snapshot ⇄ local mirror. Idempotent: merging the same snapshot
 *  twice changes nothing. */
export function mergeBuddyMirror(server: BuddyServerState, local: BuddyMirror | undefined, ownerId: string): BuddyMirror {
  // A mirror from another student is never merged in.
  const l = local && local.ownerId === ownerId ? local : emptyMirror(ownerId);
  const confirmed = new Set([...server.cards.map((c) => c.id), ...server.facts.map((f) => f.id)]);
  const finished = new Set(server.actions.filter((a) => a.state !== "pending" && a.state !== "unknown").map((a) => a.id));
  return {
    ownerId,
    generation: Math.max(server.generation, l.generation),
    cards: [...server.cards].sort((a, b) => a.revision - b.revision),
    conversations: server.conversations.map((c) => ({ ...c, turns: [...c.turns].sort((a, b) => a.seq - b.seq) })),
    facts: [...server.facts],
    pending: l.pending.filter((p) => !confirmed.has(p.id)),
    waiting: l.waiting.filter((w) => !w.actionId || !finished.has(w.actionId)),
  };
}

/** Queue a write made on this device, stamped with the generation the device
 *  knew when it was made. */
export function queueWrite(m: BuddyMirror, w: Omit<PendingWrite, "baseGeneration">): BuddyMirror {
  const write = { ...w, baseGeneration: m.generation } as PendingWrite;
  return { ...m, pending: [...m.pending.filter((p) => p.id !== w.id), write] };
}

export type TurnResponse = {
  state: string; actionId?: string; conversationId?: string; replay?: boolean; headTurnId?: string;
  learnerTurn?: { id: string; text: string | null; seq?: number }; buddyTurn?: { id: string; text: string | null; seq?: number };
};

/** Apply one /turn response for the question sent with `key`. The turns are
 *  placed by their own ids under their own action; a newer waiting question
 *  is never marked answered by it. */
export function applyTurnResponse(m: BuddyMirror, key: string, res: TurnResponse): BuddyMirror {
  const asked = m.waiting.find((w) => w.key === key);
  const waiting = m.waiting.map((w) => (w.key === key && res.actionId ? { ...w, actionId: res.actionId } : w));
  if (res.state !== "done" || !res.learnerTurn || !res.buddyTurn || !res.conversationId || !res.actionId) {
    return { ...m, waiting };
  }
  const answered = waiting.filter((w) => w.key !== key);
  const convId = res.conversationId;
  const existing = m.conversations.find((c) => c.id === convId);
  const have = new Set(existing?.turns.map((t) => t.id) ?? []);
  // The server's seq places a replayed pair where it belongs, never after a
  // newer question; only a response without seq is appended (review #16).
  const nextSeq = existing ? existing.turns.length : 0;
  const add: ServerTurn[] = [];
  if (!have.has(res.learnerTurn.id)) add.push({ id: res.learnerTurn.id, actionId: res.actionId, seq: res.learnerTurn.seq ?? nextSeq, role: "learner", text: res.learnerTurn.text, textRemoved: res.learnerTurn.text === null });
  if (!have.has(res.buddyTurn.id)) add.push({ id: res.buddyTurn.id, actionId: res.actionId, seq: res.buddyTurn.seq ?? nextSeq + add.length, role: "buddy", text: res.buddyTurn.text, textRemoved: res.buddyTurn.text === null });
  if (add.length === 0) return { ...m, waiting: asked ? answered : waiting };
  const conv: ServerConversation = existing
    ? { ...existing, turns: [...existing.turns, ...add].sort((a, b) => a.seq - b.seq), headTurnId: res.replay ? existing.headTurnId : (res.headTurnId ?? existing.headTurnId) }
    : { id: convId, cardId: "", packet: "", templateVersion: "", mode: "simulation", purpose: "project", headTurnId: res.headTurnId ?? null, turns: add };
  return {
    ...m,
    conversations: existing ? m.conversations.map((c) => (c.id === convId ? conv : c)) : [...m.conversations, conv],
    waiting: asked ? answered : waiting,
  };
}

/** What a conversation shows: removed text is a label, never a blank answer. */
export function turnsForDisplay(m: BuddyMirror, conversationId: string): { id: string; role: string; text: string; removed: boolean }[] {
  const c = m.conversations.find((x) => x.id === conversationId);
  return (c?.turns ?? []).map((t) => ({
    id: t.id, role: t.role, removed: t.text === null, text: t.text ?? "Text removed",
  }));
}
