/**
 * Reducers for ONE lesson's Hatch ledger. Each takes the folded world for the
 * checks that span lessons (a label edit on an L1 card made in L2) and returns
 * a NEW ledger or a refusal. Nothing here mutates its input. The store is the
 * only writer (store.ts hatchApply); boards call these and hand the result up.
 *
 * Refusals are the honesty rules made executable: a reserved test drawing can
 * never be taught, a test identical to a teaching card cannot be reserved, a
 * run must report every reserved item exactly once, and an unchanged
 * collection does not mint a new "version".
 */
import { cardHash } from "./hash";
import { collectionFingerprint, hatchClassOrder, type HatchWorld } from "./fold";
import {
  HATCH_ARTISTS,
  HATCH_ENGINE,
  HATCH_MAX_LEARNER_CARDS,
  type HatchCard,
  type HatchEdit,
  type HatchLedger,
  type HatchNote,
  type HatchRunItem,
  type HatchTestSet,
} from "./types";

export type HatchResult<T extends object = object> = ({ ok: true; ledger: HatchLedger } & T) | { ok: false; reason: string };

/** 64 random bits per fact. Sequence + millisecond alone collided: two
 *  devices that add their first card in the same millisecond minted the same
 *  id for different drawings, and the union-by-id merge kept one (review of
 *  998bc29e, P1). Injectable so tests can force a collision on purpose. */
let nonce = (): string => {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return Array.from(c.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  return Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 10);
};
export function setHatchNonce(fn: () => string): () => void {
  const prev = nonce;
  nonce = fn;
  return () => { nonce = prev; };
}

const nextId = (l: HatchLedger, kind: string, now: number) => {
  const seq = l.seq + 1;
  return { seq, id: `${l.lessonId}:${kind}${seq}.${now.toString(36)}.${nonce()}` };
};

export type NewHatchCard = {
  source: HatchCard["source"];
  collection?: HatchCard["collection"];
  intent: HatchCard["intent"];
  label: string | null;
  b64: string;
  pack?: HatchCard["pack"];
  originId?: string;
  legacy?: true;
  artist?: HatchCard["artist"];
  style?: string;
};

export function addHatchCard(l: HatchLedger, world: HatchWorld, card: NewHatchCard, now = Date.now()): HatchResult<{ id: string }> {
  if (typeof card.b64 !== "string" || card.b64.length < 100) return { ok: false, reason: "That card has no drawing." };
  const learnerCount = [...world.cards.values()].filter((c) => c.source === "learner" && !c.removed).length;
  if (card.source === "learner" && learnerCount >= HATCH_MAX_LEARNER_CARDS) {
    return { ok: false, reason: "My Hatch is full. Remove a card you no longer need first." };
  }
  const contentHash = cardHash(card.b64);
  const collection = card.collection ?? "my-hatch";
  if (collection === "my-hatch" && card.intent === "test" && world.teaching.some((c) => c.contentHash === contentHash)) {
    return { ok: false, reason: "That drawing is already a teaching card, so it cannot be a fair test." };
  }
  if (card.artist !== undefined && !(HATCH_ARTISTS as readonly string[]).includes(card.artist)) return { ok: false, reason: "Choose who drew it from the list." };
  if (card.style !== undefined && !/^[a-z][a-z -]{0,23}$/.test(card.style)) return { ok: false, reason: "That style name is not one of the lesson's groups." };
  const { seq, id } = nextId(l, "c", now);
  const originId = card.originId ?? (card.pack ? `pack:${card.pack.id}:${card.pack.cardId}` : card.legacy ? `legacy:${contentHash}` : id);
  const out: HatchCard = {
    id, lessonId: l.lessonId, createdAt: now,
    source: card.source, collection, intent: card.intent,
    label: card.label, b64: card.b64, originId, contentHash,
    ...(card.pack ? { pack: card.pack } : {}),
    ...(card.legacy ? { legacy: true as const } : {}),
    ...(card.artist ? { artist: card.artist } : {}),
    ...(card.style ? { style: card.style } : {}),
  };
  return { ok: true, id, ledger: { ...l, seq, cards: [...l.cards, out] } };
}

export function editHatchCard(l: HatchLedger, world: HatchWorld, e: { cardId: string; kind: HatchEdit["kind"]; label?: string | null; reason?: string }, now = Date.now()): HatchResult<{ id: string }> {
  const card = world.cards.get(e.cardId);
  if (!card) return { ok: false, reason: "That card is not in My Hatch." };
  if (card.removed && e.kind !== "remove") return { ok: false, reason: "That card was removed." };
  if (e.kind === "include" && card.intent === "test") return { ok: false, reason: "A reserved test drawing stays out of teaching." };
  if (e.kind === "include" && card.collection === "sandbox") return { ok: false, reason: "Practice cards never join My Hatch." };
  if (e.kind === "label" && (e.label ?? null) === card.currentLabel) return { ok: false, reason: "That is already its name." };
  const { seq, id } = nextId(l, "e", now);
  const edit: HatchEdit = { id, lessonId: l.lessonId, at: now, cardId: e.cardId, kind: e.kind, ...(e.kind === "label" ? { label: e.label ?? null } : {}), ...(e.reason ? { reason: e.reason } : {}) };
  return { ok: true, id, ledger: { ...l, seq, edits: [...l.edits, edit] } };
}

/**
 * Teach: freeze exactly the included, named cards into a dataset version and
 * a model. If nothing changed since the latest model, the latest model is
 * returned (`reused: true`) instead of minting a version that differs in name
 * only.
 */
export function teachHatch(l: HatchLedger, world: HatchWorld, baseOrder: string[], now = Date.now()): HatchResult<{ modelId: string; reused: boolean }> {
  const set = world.teaching;
  if (!set.length) return { ok: false, reason: "Add at least one named example first." };
  // Something Else joins the class list only when a card is taught as it.
  const classOrder = hatchClassOrder(baseOrder, set.map((c) => c.currentLabel));
  const fingerprint = collectionFingerprint(set, classOrder);
  const latest = world.latestModel;
  const latestDs = latest ? world.datasets.get(latest.datasetId) : undefined;
  if (latest && latestDs && latestDs.fingerprint === fingerprint) return { ok: true, ledger: l, modelId: latest.id, reused: true };
  const d = nextId(l, "d", now);
  const afterD = { ...l, seq: d.seq };
  const m = nextId(afterD, "m", now);
  const dataset = {
    id: d.id, lessonId: l.lessonId, createdAt: now,
    cardIds: set.map((c) => c.id),
    labels: Object.fromEntries(set.map((c) => [c.id, c.currentLabel!])),
    hashes: Object.fromEntries(set.map((c) => [c.id, c.contentHash])),
    classOrder: [...classOrder], fingerprint,
    basedOn: latestDs?.id ?? null,
  };
  const model = { id: m.id, lessonId: l.lessonId, createdAt: now, datasetId: dataset.id, k: 1 as const, engine: HATCH_ENGINE, classOrder: [...classOrder] };
  return { ok: true, modelId: model.id, reused: false, ledger: { ...l, seq: m.seq, datasets: [...l.datasets, dataset], models: [...l.models, model] } };
}

export function reserveHatchTestSet(l: HatchLedger, world: HatchWorld, t: { name: string; cardIds: string[]; role?: HatchTestSet["role"] }, now = Date.now()): HatchResult<{ id: string }> {
  if (!t.cardIds.length) return { ok: false, reason: "A test set needs at least one drawing." };
  if (new Set(t.cardIds).size !== t.cardIds.length) return { ok: false, reason: "A drawing can only be in a test set once." };
  const cards = t.cardIds.map((id) => world.cards.get(id));
  if (cards.some((c) => !c)) return { ok: false, reason: "A test drawing is missing." };
  if (cards.some((c) => c!.intent !== "test")) return { ok: false, reason: "Only reserved test drawings can go in a test set." };
  if (cards.some((c) => !c!.currentLabel)) return { ok: false, reason: "Name every test drawing before you reserve it." };
  const teachHashes = new Set(world.teaching.map((c) => c.contentHash));
  if (cards.some((c) => teachHashes.has(c!.contentHash))) return { ok: false, reason: "A test drawing matches a teaching card exactly." };
  // A FRESH check must be independent of every earlier test too, not only of
  // teaching: a drawing already used in another test set has been seen.
  // (Observed in play, 2026-10-12: a fresh robot traced the earlier test robot
  // pixel for pixel and the kit evaluator, which checks training lineage only,
  // passed it as fresh.)
  if ((t.role ?? "check") === "fresh") {
    const used = new Set(world.testSets.flatMap((s) => s.cardIds.map((id) => world.cards.get(id)?.contentHash)).filter(Boolean));
    if (cards.some((c) => used.has(c!.contentHash))) return { ok: false, reason: "A fresh check needs NEW drawings. One of these is the same as a drawing you already tested." };
  }
  const sources = new Set(cards.map((c) => c!.source));
  const provenance: HatchTestSet["provenance"] = sources.size > 1 ? "mixed" : sources.has("prepared") ? "prepared" : "learner";
  const { seq, id } = nextId(l, "t", now);
  const set: HatchTestSet = {
    id, lessonId: l.lessonId, createdAt: now, name: t.name,
    cardIds: [...t.cardIds],
    labels: Object.fromEntries(cards.map((c) => [c!.id, c!.currentLabel!])),
    provenance, role: t.role ?? "check",
  };
  return { ok: true, id, ledger: { ...l, seq, testSets: [...l.testSets, set] } };
}

/** Record one run. It must report every item of its test set exactly once,
 *  with the label fixed at reservation: a dropped wrong row is refused here,
 *  not merely flagged in a report later. */
export function recordHatchRun(l: HatchLedger, world: HatchWorld, r: { taskId: string; modelId: string; testSetId: string; items: HatchRunItem[]; predictedMatches?: number }, now = Date.now()): HatchResult<{ id: string }> {
  if (!world.models.some((m) => m.id === r.modelId)) return { ok: false, reason: "That model was never taught." };
  const set = world.testSets.find((s) => s.id === r.testSetId);
  if (!set) return { ok: false, reason: "That test set does not exist." };
  const ids = r.items.map((i) => i.cardId);
  if (new Set(ids).size !== ids.length) return { ok: false, reason: "A test drawing was counted twice." };
  if (ids.length !== set.cardIds.length || set.cardIds.some((id) => !ids.includes(id))) return { ok: false, reason: "Every drawing in the test set must be in the run." };
  for (const it of r.items) {
    if (it.expected !== set.labels[it.cardId]) return { ok: false, reason: "A test drawing's name changed after it was reserved." };
    if (it.status === "scored" && !it.predicted) return { ok: false, reason: "A scored row needs Hatch's answer." };
    if (it.status === "no-answer" && it.predicted) return { ok: false, reason: "A no-answer row cannot have an answer." };
  }
  const { seq, id } = nextId(l, "r", now);
  return { ok: true, id, ledger: { ...l, seq, runs: [...l.runs, { id, lessonId: l.lessonId, at: now, taskId: r.taskId, modelId: r.modelId, testSetId: r.testSetId, items: r.items.map((x) => ({ ...x })), ...(r.predictedMatches !== undefined ? { predictedMatches: r.predictedMatches } : {}) }] } };
}

export function recordHatchLab(l: HatchLedger, lab: { taskId: string; kind: string; data: Record<string, unknown> }, now = Date.now()): HatchResult<{ id: string }> {
  const { seq, id } = nextId(l, "x", now);
  return { ok: true, id, ledger: { ...l, seq, labs: [...l.labs, { id, lessonId: l.lessonId, at: now, ...lab }] } };
}

/** Save one of the child's own records (types.ts HatchNote). The record must
 *  point at things that exist: a journal row at a real item of a real run, a
 *  report at a run of the model it names, on the tray it names. */
export function addHatchNote(l: HatchLedger, world: HatchWorld, n: Omit<HatchNote, "id" | "lessonId" | "at">, now = Date.now()): HatchResult<{ id: string }> {
  const run = n.runId ? world.runs.find((r) => r.id === n.runId) : undefined;
  if (n.runId && !run) return { ok: false, reason: "That run is not on record." };
  if (n.cardId && !(run?.items.some((i) => i.cardId === n.cardId))) return { ok: false, reason: "That drawing is not in that run." };
  if (n.modelId && !world.models.some((m) => m.id === n.modelId)) return { ok: false, reason: "That version was never taught." };
  if (run && n.modelId && run.modelId !== n.modelId) return { ok: false, reason: "That run was on a different version." };
  if (run && n.testSetId && run.testSetId !== n.testSetId) return { ok: false, reason: "That run was on a different tray." };
  if (n.kind === "report" && !(run && n.modelId && n.testSetId)) return { ok: false, reason: "A report needs its version, its tray and its run." };
  const { seq, id } = nextId(l, "n", now);
  const note: HatchNote = { id, lessonId: l.lessonId, at: now, ...n, ...(n.choices ? { choices: [...n.choices] } : {}) };
  return { ok: true, id, ledger: { ...l, seq, notes: [...(l.notes ?? []), note] } };
}

/** The explicit recovery path for drawings made before the ledger existed.
 *  The CHILD chooses each card; nothing is imported automatically, because
 *  the old pool cannot tell a real example from a deliberate sabotage fake. */
export function importLegacyHatchCard(l: HatchLedger, world: HatchWorld, legacy: { classId: string; b64: string }, now = Date.now()): HatchResult<{ id: string }> {
  const hash = cardHash(legacy.b64);
  if ([...world.cards.values()].some((c) => c.contentHash === hash && !c.removed)) return { ok: false, reason: "That drawing is already in My Hatch." };
  return addHatchCard(l, world, { source: "learner", intent: "teach", label: legacy.classId, b64: legacy.b64, legacy: true }, now);
}
