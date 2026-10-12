/**
 * One read model over every lesson's Hatch ledger (types.ts for the law).
 * Pure and deterministic: the same rows fold to the same world on every
 * device, which is what lets a shared classroom iPad show the same My Hatch.
 */
import {
  HATCH_ELSE,
  HATCH_LEDGER_VERSION,
  emptyHatchLedger,
  type HatchCard,
  type HatchDataset,
  type HatchEdit,
  type HatchLab,
  type HatchLedger,
  type HatchModel,
  type HatchNote,
  type HatchRun,
  type HatchTestSet,
} from "./types";
import { fnv1a } from "./hash";
import { blipLessonIndex } from "../blipCarry";

export type HatchCardState = HatchCard & {
  currentLabel: string | null;
  included: boolean;
  removed: boolean;
  /** The child's reasons, as they said them. Never graded. */
  includeReason?: string;
  excludeReason?: string;
};

export type HatchWorld = {
  cards: Map<string, HatchCardState>;
  /** My Hatch teaching candidates still in the collection (included or set aside). */
  myHatch: HatchCardState[];
  /** The included subset: what the NEXT Teach would learn from. */
  teaching: HatchCardState[];
  /** Set aside by the child, kept, never taught. */
  excluded: HatchCardState[];
  /** Reserved test drawings (never taught). */
  tests: HatchCardState[];
  datasets: Map<string, HatchDataset>;
  /** Oldest first. A model's version number is its position + 1. */
  models: HatchModel[];
  latestModel: HatchModel | null;
  testSets: HatchTestSet[];
  runs: HatchRun[];
  labs: HatchLab[];
  notes: HatchNote[];
  /** Fingerprint of `teaching` as it is now. */
  currentFingerprint: string;
  /** True when the collection changed since the latest model was taught,
   *  including a relabel or a redraw at the same card count. */
  stale: boolean;
  /** testSetId → when its results first guided a Teach. A run after that time
   *  is a familiar repair check, never a fresh test. */
  tunedAt: Map<string, number>;
  /** The sanitized ledger of every lesson folded here, and the class order
   *  used: kept so a lesson can be judged on its own history (lessonTaught). */
  ledgers: Record<string, HatchLedger>;
  classOrder: string[];
};

/** The class list a collection is taught with: the module's three, plus
 *  "Something Else" only once a teaching card is named it. A three-class
 *  collection therefore fingerprints exactly as it did before batch 4, and the
 *  first Something Else card makes a new version with four classes. */
export function hatchClassOrder(base: string[], labels: (string | null | undefined)[]): string[] {
  const order = base.filter((c) => c !== HATCH_ELSE);
  return labels.includes(HATCH_ELSE) ? [...order, HATCH_ELSE] : order;
}

/** What the next Teach would freeze, as a comparable string. Labels and pixel
 *  hashes are part of it on purpose: a count comparison misses both. */
export function collectionFingerprint(cards: { id: string; currentLabel: string | null; contentHash: string }[], classOrder: string[], k = 1): string {
  const rows = cards.map((c) => `${c.id}=${c.currentLabel ?? "?"}#${c.contentHash}`).sort();
  return fnv1a(`k${k}|${classOrder.join(",")}|${rows.join(";")}`);
}

export function datasetFingerprint(d: Pick<HatchDataset, "cardIds" | "labels" | "hashes" | "classOrder">, k = 1): string {
  return collectionFingerprint(d.cardIds.map((id) => ({ id, currentLabel: d.labels[id] ?? null, contentHash: d.hashes[id] ?? "" })), d.classOrder, k);
}

/** Drop anything malformed rather than crash a lesson on a corrupt row. */
export function sanitizeHatchLedger(raw: unknown, fallbackLessonId: string): HatchLedger | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<HatchLedger>;
  if (r.v !== HATCH_LEDGER_VERSION) return null;
  const base = emptyHatchLedger(typeof r.lessonId === "string" ? r.lessonId : fallbackLessonId);
  const arr = <T,>(x: unknown, ok: (v: T) => boolean): T[] => (Array.isArray(x) ? (x as T[]).filter((v) => v && typeof v === "object" && ok(v)) : []);
  return {
    ...base,
    seq: Number.isFinite(r.seq) ? Number(r.seq) : 0,
    cards: arr<HatchCard>(r.cards, (c) => typeof c.id === "string" && typeof c.b64 === "string" && typeof c.contentHash === "string"),
    edits: arr<HatchEdit>(r.edits, (e) => typeof e.id === "string" && typeof e.cardId === "string"),
    datasets: arr<HatchDataset>(r.datasets, (d) => typeof d.id === "string" && Array.isArray(d.cardIds)),
    models: arr<HatchModel>(r.models, (m) => typeof m.id === "string" && typeof m.datasetId === "string"),
    testSets: arr<HatchTestSet>(r.testSets, (t) => typeof t.id === "string" && Array.isArray(t.cardIds)),
    runs: arr<HatchRun>(r.runs, (x) => typeof x.id === "string" && Array.isArray(x.items)),
    labs: arr<HatchLab>(r.labs, (x) => typeof x.id === "string"),
    notes: arr<HatchNote>(r.notes, (x) => typeof x.id === "string" && typeof x.kind === "string"),
  };
}

/**
 * Fold every lesson's ledger. `rows` maps lessonId → raw ledger (local rows,
 * carried server rows, and the live one: callers pass the freshest copy per
 * lesson). `classOrder` is the module's class list in display order.
 */
export function resolveHatchWorld(rows: Record<string, unknown>, classOrder: string[]): HatchWorld {
  const ledgerById: Record<string, HatchLedger> = {};
  for (const [id, raw] of Object.entries(rows)) {
    const l = sanitizeHatchLedger(raw, id);
    if (l) ledgerById[id] = l;
  }
  const ledgers = Object.values(ledgerById);
  const all = <T,>(pick: (l: HatchLedger) => T[]): T[] => ledgers.flatMap(pick);
  // Time, then id: two facts in the same millisecond (two devices) always
  // fold in the same order, whichever device's copy arrived first.
  const byTime = <T extends { id: string; createdAt?: number; at?: number }>(a: T, b: T) =>
    ((a.createdAt ?? a.at ?? 0) - (b.createdAt ?? b.at ?? 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  const cards = new Map<string, HatchCardState>();
  for (const c of all((l) => l.cards).sort(byTime)) {
    if (cards.has(c.id)) continue;
    cards.set(c.id, { ...c, currentLabel: c.label, included: c.intent === "teach", removed: false });
  }
  const seenEdit = new Set<string>();
  for (const e of all((l) => l.edits).sort(byTime)) {
    if (seenEdit.has(e.id)) continue;
    seenEdit.add(e.id);
    const c = cards.get(e.cardId);
    if (!c) continue;
    if (e.kind === "label") c.currentLabel = e.label ?? null;
    else if (e.kind === "include" && c.intent === "teach" && !c.removed) { c.included = true; c.includeReason = e.reason ?? c.includeReason; }
    else if (e.kind === "exclude") { c.included = false; c.excludeReason = e.reason ?? c.excludeReason; }
    else if (e.kind === "remove") { c.removed = true; c.included = false; }
  }

  const uniq = <T extends { id: string }>(xs: T[]) => { const m = new Map<string, T>(); for (const x of xs) if (!m.has(x.id)) m.set(x.id, x); return [...m.values()]; };
  const datasetList = uniq(all((l) => l.datasets)).sort(byTime);
  const datasets = new Map(datasetList.map((d) => [d.id, d]));
  const models = uniq(all((l) => l.models)).sort(byTime);
  const testSets = uniq(all((l) => l.testSets)).sort(byTime);
  const runs = uniq(all((l) => l.runs)).sort(byTime);
  const labs = uniq(all((l) => l.labs)).sort(byTime);
  const notes = uniq(all((l) => l.notes)).sort(byTime);

  const mine = [...cards.values()].filter((c) => c.collection === "my-hatch");
  const myHatch = mine.filter((c) => c.intent === "teach" && !c.removed);
  const teaching = myHatch.filter((c) => c.included && c.currentLabel);
  const excluded = myHatch.filter((c) => !c.included);
  const tests = mine.filter((c) => c.intent === "test" && !c.removed);

  const latestModel = models[models.length - 1] ?? null;
  const latestDataset = latestModel ? datasets.get(latestModel.datasetId) ?? null : null;
  const currentFingerprint = collectionFingerprint(teaching, hatchClassOrder(classOrder, teaching.map((c) => c.currentLabel)));
  const stale = latestDataset ? latestDataset.fingerprint !== currentFingerprint : teaching.length > 0;

  // A test set becomes familiar the first time a Teach happens AFTER the child
  // has seen a run on it: its results could have guided that change.
  const tunedAt = new Map<string, number>();
  for (const d of datasetList) {
    for (const r of runs) {
      if (r.at < d.createdAt && !tunedAt.has(r.testSetId)) tunedAt.set(r.testSetId, d.createdAt);
    }
  }

  return { cards, myHatch, teaching, excluded, tests, datasets, models, latestModel, testSets, runs, labs, notes, currentFingerprint, stale, tunedAt, ledgers: ledgerById, classOrder: [...classOrder] };
}

/** "Version 2" for the second model this child ever taught. */
export function modelNumber(world: HatchWorld, modelId: string): number {
  const i = world.models.findIndex((m) => m.id === modelId);
  return i < 0 ? 0 : i + 1;
}

export function emptyWorld(): HatchWorld {
  return resolveHatchWorld({}, []);
}

/** Judge the complete collection at this lesson's last teaching/edit moment.
 * Later work preserves historical credit. Returning to an earlier lesson moves
 * that moment forward, so its Teach and its validity see the same full world.
 */
export function lessonTaught(world: HatchWorld, lessonId: string) {
  const upTo = blipLessonIndex(lessonId);
  const relevant = Object.entries(world.ledgers).filter(([id]) => id === lessonId || blipLessonIndex(id) < upTo).map(([, l]) => l);
  const cutoff = Math.max(0, ...relevant.flatMap(l => [
    ...l.cards.filter(c => c.intent === "teach").map(c => c.createdAt),
    ...l.edits.map(e => e.at), ...l.models.map(m => m.createdAt),
  ]));
  const rows = Object.fromEntries(Object.entries(world.ledgers).map(([id, l]) => [id, {
    ...l,
    cards: l.cards.filter(c => c.createdAt <= cutoff),
    edits: l.edits.filter(e => e.at <= cutoff),
    datasets: l.datasets.filter(d => d.createdAt <= cutoff),
    models: l.models.filter(m => m.createdAt <= cutoff),
    testSets: [], runs: [], labs: [], notes: [],
  }]));
  const scoped = resolveHatchWorld(rows, world.classOrder);
  // The NEWEST version in this lesson's history must match, not just any old
  // one: excluding a card back to version 1's set still leaves version 2 as
  // the Hatch that answers.
  const latest = scoped.latestModel;
  const covered = scoped.teaching.length === 0 || (!!latest && !scoped.stale);
  const coveringIds = new Set(covered && latest
    ? world.models.filter((m) => m.createdAt >= latest.createdAt && world.datasets.get(m.datasetId)?.fingerprint === scoped.currentFingerprint).map((m) => m.id)
    : []);
  return { covered, coveringIds, fingerprint: scoped.currentFingerprint };
}
