/**
 * Pure reducers over one lesson's DoodleLedger. Each returns
 *   { ok: true, ledger, id? }  or  { ok: false, reason }
 * and never throws, never mutates. The store wraps them (doodleApply); the
 * headless tests drive them directly. Refusals are FACTS the UI must show
 * ("the tray is full, take one out first"), never silent drops.
 */
import {
  CAPS, type ArtifactEvent, type DatasetReason, type DoodleCard, type DoodleLedger,
  type ChangeRecord, type EvidenceCard, type Judgment, type MakerBrief, type ModelVersion, type Trial, type TrialRole, type TrickyStatus, type TrayCheckEvent, type WorldPlan,
} from "./types";

export type Result<T extends object = object> = ({ ok: true; ledger: DoodleLedger } & T) | { ok: false; reason: string };

/** 64 random bits per fact, as in the Hatch ledger. `${lessonId}:${prefix}${seq}`
 *  alone collided: two tabs (or an offline device and the server copy) that
 *  fork one ledger mint the same next id for DIFFERENT facts, and the
 *  union-by-id merge silently kept one. Ids already saved keep their old shape;
 *  only new facts get the nonce, minted once when the fact is created, so a
 *  retry or a re-merge of the same fact never mints a second id. Injectable so
 *  tests can force a collision on purpose. */
let nonce = (): string => {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return Array.from(c.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  return Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 10);
};
export function setDoodleNonce(fn: () => string): () => void {
  const prev = nonce;
  nonce = fn;
  return () => { nonce = prev; };
}

/** `fixed` is for facts that must be the SAME on every device (a prepared
 *  pack's cards, dataset and model), so two devices that seed one pack merge to
 *  one copy instead of two. */
function next(l: DoodleLedger, prefix: string, now: number, fixed?: string): { ledger: DoodleLedger; id: string } {
  const seq = l.seq + 1;
  return { ledger: { ...l, seq }, id: fixed ?? `${l.lessonId}:${prefix}${seq}.${now.toString(36)}.${nonce()}` };
}

/** FNV-1a, base 36: a short id part that is the same on every device. */
function stableTag(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
const packFactId = (l: DoodleLedger, prefix: string, key: string) => `${l.lessonId}:${prefix}.${stableTag(key)}`;

export type NewCard = Omit<DoodleCard, "id" | "lessonId" | "createdAt"> & { createdAt?: number };

export function addCard(l: DoodleLedger, card: NewCard, now = Date.now(), fixedId?: string): Result<{ id: string }> {
  if (card.source === "prepared" && !card.pack) return { ok: false, reason: "prepared_needs_pack" };
  if (card.source !== "prepared" && !card.b64 && !card.ephemeral) return { ok: false, reason: "card_needs_bytes" };
  const isGuest = card.source === "teacher-guest" || card.source === "family-guest";
  if (isGuest && card.b64) {
    const kept = l.cards.filter((c) => (c.source === "teacher-guest" || c.source === "family-guest") && c.b64).length;
    if (kept >= CAPS.guestCardsPerLesson) return { ok: false, reason: "guest_cards_full" };
  }
  let cards = l.cards;
  if (!isGuest && card.drawnAs !== "train") {
    const nonTrain = cards.filter((c) => c.drawnAs !== "train" && c.source === "child");
    if (nonTrain.length >= CAPS.testCardsPerLesson) {
      // evict only an untouched practice card; anything judged or cited stays
      const cited = new Set(l.trials.map((t) => t.cardId));
      const victim = nonTrain.find((c) => c.drawnAs === "practice" && !cited.has(c.id));
      if (!victim) return { ok: false, reason: "test_cards_full" };
      cards = cards.filter((c) => c.id !== victim.id);
    }
  }
  const { ledger, id } = next({ ...l, cards }, "c", now, fixedId);
  const full: DoodleCard = { ...card, id, lessonId: l.lessonId, createdAt: card.createdAt ?? now };
  return { ok: true, ledger: { ...ledger, cards: [...ledger.cards, full] }, id };
}

/** Take a card out of its tray. Only for a card this ledger owns that was
 *  never in any dataset version here — once taught, a card leaves training
 *  through a new version (`remove-card`), so the history stays honest. */
export function retireCard(l: DoodleLedger, cardId: string, now = Date.now()): Result {
  const card = l.cards.find((c) => c.id === cardId);
  if (!card) return { ok: false, reason: "unknown_card" };
  if (card.retiredAt) return { ok: true, ledger: l };
  if (l.datasetVersions.some((d) => d.cardIds.includes(cardId))) return { ok: false, reason: "card_was_trained" };
  return { ok: true, ledger: { ...l, cards: l.cards.map((c) => (c.id === cardId ? { ...c, retiredAt: now } : c)) } };
}

export type MintDataset = {
  cardIds: string[];
  labels: Record<string, string>;
  classOrder: string[];
  reason: DatasetReason;
  basedOn: string | null;
};

/** Freeze a training set. Same cards + same labels + same order as the latest
 *  version → returns the EXISTING id (a deterministic engine on the same data
 *  is the same model; "Teach" twice must not pretend otherwise). */
export function mintDataset(l: DoodleLedger, d: MintDataset, now = Date.now(), fixedId?: string): Result<{ id: string; reused: boolean }> {
  if (d.cardIds.length === 0) return { ok: false, reason: "empty_dataset" };
  if (d.cardIds.length > CAPS.trainingCards) return { ok: false, reason: "training_full" };
  if (new Set(d.cardIds).size !== d.cardIds.length) return { ok: false, reason: "duplicate_card" };
  for (const c of d.cardIds) {
    const label = d.labels[c];
    if (!label) return { ok: false, reason: `unlabelled:${c}` };
    if (!d.classOrder.includes(label)) return { ok: false, reason: `label_not_in_classes:${c}` };
  }
  const last = l.datasetVersions[l.datasetVersions.length - 1];
  if (last && sameSet(last.cardIds, d.cardIds) && sameLabels(last.labels, d.labels, d.cardIds) && sameList(last.classOrder, d.classOrder)) {
    return { ok: true, ledger: l, id: last.id, reused: true };
  }
  const { ledger, id } = next(l, "d", now, fixedId);
  const labels: Record<string, string> = {};
  for (const c of d.cardIds) labels[c] = d.labels[c];
  return {
    ok: true, id, reused: false,
    ledger: { ...ledger, datasetVersions: [...ledger.datasetVersions, { id, lessonId: l.lessonId, createdAt: now, cardIds: [...d.cardIds], labels, basedOn: d.basedOn, reason: d.reason, classOrder: [...d.classOrder] }] },
  };
}

export function mintModel(l: DoodleLedger, m: { datasetId: string; k: number; classOrder: string[]; source: ModelVersion["source"] }, now = Date.now(), fixedId?: string): Result<{ id: string; reused: boolean }> {
  const last = l.modelVersions[l.modelVersions.length - 1];
  if (last && last.datasetId === m.datasetId && last.k === m.k && sameList(last.classOrder, m.classOrder)) {
    return { ok: true, ledger: l, id: last.id, reused: true };
  }
  const { ledger, id } = next(l, "m", now, fixedId);
  return {
    ok: true, id, reused: false,
    ledger: { ...ledger, modelVersions: [...ledger.modelVersions, { id, lessonId: l.lessonId, createdAt: now, datasetId: m.datasetId, k: m.k, classOrder: [...m.classOrder], source: m.source }] },
  };
}

export type NewTrial = {
  modelId: string;
  cardId: string | null;
  inputHash?: string;
  predicted?: string | null;
  returned: string | null;
  judgment: Judgment;
  corrected?: string | null;
  role: TrialRole;
  guestSessionId?: string;
  taskId?: string;
};

export function recordTrial(l: DoodleLedger, t: NewTrial, now = Date.now()): Result<{ id: string }> {
  if (t.judgment === "no-result" && t.returned !== null) return { ok: false, reason: "no_result_with_label" };
  if (t.judgment !== "no-result" && t.returned === null) return { ok: false, reason: "label_missing" };
  if (t.judgment === "not-what-i-drew" && !t.corrected) return { ok: false, reason: "correction_missing" };
  let trials = l.trials;
  if (trials.length >= CAPS.trialsPerLesson) {
    const idx = trials.findIndex((x) => x.role === "practice");
    if (idx < 0) return { ok: false, reason: "trials_full" };
    trials = trials.filter((_, i) => i !== idx);
  }
  const { ledger, id } = next({ ...l, trials }, "t", now);
  const full: Trial = { ...t, id, lessonId: l.lessonId, at: now };
  return { ok: true, ledger: { ...ledger, trials: [...ledger.trials, full] }, id };
}

export function addEvidence(l: DoodleLedger, e: Omit<EvidenceCard, "id" | "lessonId" | "at">, moduleEvidenceCount: number, now = Date.now()): Result<{ id: string }> {
  if (moduleEvidenceCount >= CAPS.evidencePerModule) return { ok: false, reason: "evidence_full" };
  if (e.kind === "mismatch" && e.trialIds.length === 0) return { ok: false, reason: "mismatch_needs_trial" };
  if ((e.noticed?.length ?? 0) > CAPS.textMax || (e.nextTry?.length ?? 0) > CAPS.textMax) return { ok: false, reason: "text_too_long" };
  const { ledger, id } = next(l, "e", now);
  return { ok: true, ledger: { ...ledger, evidence: [...ledger.evidence, { ...e, id, lessonId: l.lessonId, at: now }] }, id };
}

export function setPlan(l: DoodleLedger, plan: Omit<WorldPlan, "at">, now = Date.now()): Result {
  if (plan.a.world === plan.b.world) return { ok: false, reason: "worlds_must_differ" };
  if (plan.a.classId === plan.b.classId) return { ok: false, reason: "classes_must_differ" };
  return { ok: true, ledger: { ...l, plan: { ...plan, at: now } } };
}

/** L4: a before/after record. The summary is DERIVED from the paired trials,
 *  never typed: same probe card, before model vs after model. */
export function recordChange(l: DoodleLedger, c: { beforeModelId: string; afterModelId: string; pairs: { cardId: string; beforeTrialId: string; afterTrialId: string }[] }, now = Date.now()): Result<{ id: string; summary: ChangeRecord["summary"] }> {
  if (c.pairs.length === 0) return { ok: false, reason: "no_pairs" };
  if (c.beforeModelId === c.afterModelId) return { ok: false, reason: "same_model" };
  const byId = new Map(l.trials.map((t) => [t.id, t]));
  let up = 0, down = 0;
  for (const p of c.pairs) {
    const b = byId.get(p.beforeTrialId), a = byId.get(p.afterTrialId);
    if (!b || !a) return { ok: false, reason: "trial_missing" };
    if (b.modelId !== c.beforeModelId || a.modelId !== c.afterModelId) return { ok: false, reason: "trial_model_mismatch" };
    const bm = b.judgment === "matches", am = a.judgment === "matches";
    if (!bm && am) up++; else if (bm && !am) down++;
  }
  const summary: ChangeRecord["summary"] = up && down ? "mixed" : up ? "went-up" : down ? "went-down" : "same";
  const { ledger, id } = next(l, "x", now);
  const rec: ChangeRecord = { id, lessonId: l.lessonId, at: now, beforeModelId: c.beforeModelId, afterModelId: c.afterModelId, probeCardIds: c.pairs.map((p) => p.cardId), beforeTrialIds: c.pairs.map((p) => p.beforeTrialId), afterTrialIds: c.pairs.map((p) => p.afterTrialId), summary };
  return { ok: true, ledger: { ...ledger, changes: [...ledger.changes, rec] }, id, summary };
}

/** L5: the audit result. k=0 is a full, truthful result ("checked, no changes"). */
export function recordAudit(l: DoodleLedger, a: { taskId: string; checked: number; changed: number; datasetId: string | null; moved?: number; out?: number; practice?: true }, now = Date.now()): Result<{ id: string }> {
  // a change to the child's own trays must be saved as a new dataset; Concy's
  // practice cards are only ever in memory
  if (a.changed > 0 && !a.datasetId && !a.practice) return { ok: false, reason: "changed_needs_dataset" };
  const { ledger, id } = next(l, "a", now);
  const extra = { ...(a.moved !== undefined ? { moved: a.moved } : {}), ...(a.out !== undefined ? { out: a.out } : {}), ...(a.practice ? { practice: true as const } : {}) };
  return { ok: true, ledger: { ...ledger, audits: [...(ledger.audits ?? []), { id, lessonId: l.lessonId, at: now, taskId: a.taskId, checked: a.checked, changed: a.changed, datasetId: a.datasetId, ...extra }] }, id };
}

/** L2 "Check before you teach" done: the counts as an audit row in the shape
 *  every client already reads and keeps. Its moves are retire-plus-copy card
 *  pairs made before Teach, so there is no dataset (datasetId null); that is
 *  why recordAudit's dataset rule does not apply. The per-card story lives in
 *  `trayChecks`, which a client older than it does not keep: this row is what
 *  survives such a client's save (QA F-02 mixed-version guard). */
export function recordTrayReviewAudit(l: DoodleLedger, a: { taskId: string; checked: number; moved: number; out: number }, now = Date.now()): Result<{ id: string }> {
  const { ledger, id } = next(l, "a", now);
  return { ok: true, ledger: { ...ledger, audits: [...(ledger.audits ?? []), { id, lessonId: l.lessonId, at: now, taskId: a.taskId, checked: a.checked, changed: a.moved + a.out, datasetId: null, moved: a.moved, out: a.out }] }, id };
}

/** Distributive Omit, so each TrayCheckEvent kind keeps its own fields. */
type TrayCheckInput = TrayCheckEvent extends infer E ? (E extends TrayCheckEvent ? Omit<E, "id" | "lessonId" | "at"> : never) : never;

/** L2 "Check before you teach": one card event (lib/doodle/trayCheck). */
export function recordTrayCheck(l: DoodleLedger, e: TrayCheckInput, now = Date.now()): Result<{ id: string }> {
  if ((e.kind === "name" || e.kind === "drawn") && !l.cards.some((c) => c.id === e.cardId)) return { ok: false, reason: "unknown_card" };
  if (e.kind === "undo" && !(l.trayChecks ?? []).some((x) => x.id === e.ofId)) return { ok: false, reason: "unknown_tray_check" };
  const { ledger, id } = next(l, "y", now);
  return { ok: true, ledger: { ...ledger, trayChecks: [...(ledger.trayChecks ?? []), { id, lessonId: l.lessonId, at: now, ...e } as TrayCheckEvent] }, id };
}

/** L1: the maker brief. Re-setting keeps an earlier guest question. */
export function setBrief(l: DoodleLedger, b: Partial<Omit<MakerBrief, "at">>, now = Date.now()): Result {
  const prev = l.brief;
  const drawing = b.drawing ?? prev?.drawing;
  const response = b.response ?? prev?.response;
  if (!drawing || !response) return { ok: false, reason: "brief_incomplete" };
  const next: MakerBrief = { at: now, drawing, response };
  const q = b.guestQuestion ?? prev?.guestQuestion;
  if (q) next.guestQuestion = q;
  return { ok: true, ledger: { ...l, brief: next } };
}

export function noteProgram(l: DoodleLedger, p: { taskId: string; stack: "a" | "b"; checked?: boolean }, now = Date.now()): Result<{ id: string }> {
  const { ledger, id } = next(l, "p", now);
  return { ok: true, ledger: { ...ledger, programs: [...ledger.programs, { id, lessonId: l.lessonId, taskId: p.taskId, at: now, stack: p.stack, ...(p.checked ? { checkedAt: now } : {}) }] }, id };
}

export function artifactEvent(l: DoodleLedger, ev: Omit<Extract<ArtifactEvent, { kind: "state" }>, "at"> | Omit<Extract<ArtifactEvent, { kind: "alias" }>, "at"> | Omit<Extract<ArtifactEvent, { kind: "select" }>, "at">, now = Date.now()): Result {
  if (ev.kind === "alias" && !/^[A-Za-z0-9 ]{1,16}$/.test(ev.alias)) return { ok: false, reason: "alias_invalid" };
  return { ok: true, ledger: { ...l, artifactEvents: [...l.artifactEvents, { ...ev, at: now } as ArtifactEvent] } };
}

/** A ready-made AI from a card pack (Concy's practice AI): prepared cards,
 *  one dataset, one `source: "prepared"` model, minted into THIS lesson's
 *  ledger. Idempotent per pack: a ledger that already holds a prepared model
 *  built from this pack returns it instead of minting another. */
export function seedPrepared(l: DoodleLedger, pack: { id: string; cards: { id: string; classId: string }[] }, classOrder: string[], now = Date.now()): Result<{ modelId: string }> {
  const existing = l.modelVersions.find((m) => m.source === "prepared" && l.datasetVersions.some((d) => d.id === m.datasetId
    && d.cardIds.some((cid) => l.cards.find((c) => c.id === cid)?.pack?.id === pack.id)));
  if (existing) return { ok: true, ledger: l, modelId: existing.id };
  let cur = l;
  const ids: string[] = []; const labels: Record<string, string> = {};
  for (const pc of pack.cards) {
    const r = addCard(cur, { source: "prepared", drawnAs: "train", intendedClassId: pc.classId, pack: { id: pack.id, cardId: pc.id } }, now, packFactId(l, "c", `${pack.id}/${pc.id}`));
    if (!r.ok) return r;
    cur = r.ledger; ids.push(r.id); labels[r.id] = pc.classId;
  }
  const d = mintDataset(cur, { cardIds: ids, labels, classOrder, reason: "prepared", basedOn: null }, now, packFactId(l, "d", pack.id));
  if (!d.ok) return d;
  const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: "prepared" }, now, packFactId(l, "m", pack.id));
  if (!m.ok) return m;
  return { ok: true, ledger: m.ledger, modelId: m.id };
}

/* ── the Tricky List ────────────────────────────────────────────────────
 * `view` comes from `trickyView(world)` (fold.ts): the list spans lessons,
 * one ledger cannot see it. */
export type TrickyView = { active: number; decided: ReadonlySet<string>; entryIds: ReadonlySet<string> };

export function addTricky(l: DoodleLedger, e: { cardId: string; said: string | null; status: TrickyStatus; taskId?: string }, view: TrickyView, now = Date.now()): Result<{ id: string }> {
  if (view.decided.has(e.cardId)) return { ok: false, reason: "tricky_already_decided" };
  if (view.active >= CAPS.trickyPerModule) return { ok: false, reason: "tricky_full" };
  if (e.status === "fixed") return { ok: false, reason: "tricky_add_as_fixed" };
  const { ledger, id } = next(l, "k", now);
  return { ok: true, ledger: { ...ledger, tricky: [...ledger.tricky, { id, lessonId: l.lessonId, at: now, kind: "add", cardId: e.cardId, said: e.said, status: e.status, ...(e.taskId ? { taskId: e.taskId } : {}) }] }, id };
}

/** "Not tricky" is a decision too: it is what lets the step move on. */
export function dismissTricky(l: DoodleLedger, e: { cardId: string; taskId?: string }, view: TrickyView, now = Date.now()): Result<{ id: string }> {
  if (view.decided.has(e.cardId)) return { ok: false, reason: "tricky_already_decided" };
  const { ledger, id } = next(l, "k", now);
  return { ok: true, ledger: { ...ledger, tricky: [...ledger.tricky, { id, lessonId: l.lessonId, at: now, kind: "dismiss", cardId: e.cardId, ...(e.taskId ? { taskId: e.taskId } : {}) }] }, id };
}

export function setTrickyStatus(l: DoodleLedger, entryId: string, status: TrickyStatus, view: TrickyView, now = Date.now()): Result {
  if (!view.entryIds.has(entryId)) return { ok: false, reason: "tricky_unknown_entry" };
  const { ledger, id } = next(l, "k", now);
  return { ok: true, ledger: { ...ledger, tricky: [...ledger.tricky, { id, lessonId: l.lessonId, at: now, kind: "status", entryId, status }] } };
}

export function starTricky(l: DoodleLedger, entryId: string, starred: boolean, view: TrickyView, now = Date.now()): Result {
  if (!view.entryIds.has(entryId)) return { ok: false, reason: "tricky_unknown_entry" };
  const { ledger, id } = next(l, "k", now);
  return { ok: true, ledger: { ...ledger, tricky: [...ledger.tricky, { id, lessonId: l.lessonId, at: now, kind: "star", entryId, starred }] } };
}

/** "Oops, take it off". The card's decision stays (it happened). */
export function removeTricky(l: DoodleLedger, entryId: string, view: TrickyView, now = Date.now()): Result {
  if (!view.entryIds.has(entryId)) return { ok: false, reason: "tricky_unknown_entry" };
  const { ledger, id } = next(l, "k", now);
  return { ok: true, ledger: { ...ledger, tricky: [...ledger.tricky, { id, lessonId: l.lessonId, at: now, kind: "remove", entryId }] } };
}

/* ── helpers ────────────────────────────────────────────────────────────── */
function sameList(a: string[], b: string[]) { return a.length === b.length && a.every((x, i) => x === b[i]); }
function sameSet(a: string[], b: string[]) { if (a.length !== b.length) return false; const s = new Set(a); return b.every((x) => s.has(x)); }
function sameLabels(a: Record<string, string>, b: Record<string, string>, ids: string[]) { return ids.every((c) => a[c] === b[c]); }
