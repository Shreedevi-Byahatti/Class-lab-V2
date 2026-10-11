/* ── AI Studio Module 7: the Blip belongs to the CHILD, not to a lesson ─────
 *
 * Every lesson of the module is its own projectId ("blip-l1-hatch",
 * "blip-l2-feed-it", ...), and both store slots the bench depends on are
 * PER-PROJECT: `characterSheet` (store.ts:110) and `aiStudioDrawings`
 * (store.ts:117). But the child raises ONE Blip across all of them — it is
 * named once, in L1, and the cards it learns from accrete lesson by lesson.
 * So both slots have to be gathered across the module on every read.
 *
 * Gathering them out of the local store is not enough. `loadProject` fetches
 * exactly one row and it has exactly one caller
 * (ProjectWorkspacePage.tsx:297), always with the lesson being opened — so a
 * device that never opened L1 has no `blip-l1-hatch` row to gather FROM. On a
 * fresh browser the child meets "Your Blip" and an empty bucket in lesson two,
 * having named it and filled it the day before. A classroom is shared iPads,
 * which is the same reason `/api/play/progress/all` exists at all
 * (play.routes.ts:127-131) — so this is the common case, not the edge.
 *
 * `blipCarry` (store.ts) closes that: the sibling lessons' two slots, fetched
 * from the server. It is deliberately NOT a `projects` row —
 *   - an empty `projects` row means "this device opened this lesson"
 *     (ensureProject is called from the workspace and nowhere else), and ~10
 *     components read the whole map to count progress, XP and concepts;
 *   - `saveProject` must never write a sibling's row back from here.
 * It is server-sourced reference data, so it is also left out of `partialize`:
 * re-fetched per session, never persisted to go stale.
 */
// Relative, not "@/": this module is also loaded headless by its test and by
// scripts/, which resolve no vite alias.
import projectIndex from "../data/projects/index.json";
import type { HatchLedger } from "./hatch/types";

/** The bot has ONE name, the same for every child in every classroom.
 *  Children used to name it themselves, and the name then had to be threaded
 *  through 93 copy sites, three components and two devices — which it was not,
 *  so a child who called it Bolt met "your Blip" a step later, and an alien
 *  called Blorp a step after that. One fixed name cannot drift. */
export const HATCH_NAME = "Hatch";

export const BLIP_PREFIX = "blip-";
/** The same ceiling the store keeps per project (store.ts:1040): the newest
 *  24 cards. Pooling the module must not grow the bench without limit. */
export const BLIP_CARRY_MAX = 24;

export type BlipCard = { classId: string; b64: string };
/** The slots the Blip's identity and memory live in, and the only ones the
 *  carry moves between devices. `trainerBest` and `trainerMisses` joined when
 *  the rail became Hatch's Mind: the ship-day confusion report pools every
 *  lesson's misread cards, and on a shared classroom iPad most of those
 *  lessons were played on a different device. */
export type BlipSlots = {
  characterSheet?: Record<string, string>;
  aiStudioDrawings?: BlipCard[];
  trainerBest?: Record<string, number>;
  trainerMisses?: Record<string, { n: number; gotEmoji: string; expEmoji: string }>;
  /** L7's Ghost Journal, per belt card: what Hatch called it, how close its
   *  word read, and whether the child caught it. The Ghost Map's raw feed. */
  /** L8's latest confusion grid (rows = true class, columns = what Hatch
   *  said). The Ghost Map draws it. */
  ghostGrid?: { classes: { id: string; emoji: string; label: string }[]; counts: Record<string, Record<string, number>> };
  ghostJournal?: Record<string, { gotEmoji: string; word: string; ok: boolean; childSaidRight: boolean; ghost: boolean }>;
  /** The lesson's "My Hatch" ledger (lib/hatch). Carried whole: the fold
   *  unions every lesson's ledger, so a device that never opened L1 still
   *  shows the cards the child drew there. */
  hatch?: HatchLedger;
};

export function isBlipProject(id: string): boolean {
  return id.startsWith(BLIP_PREFIX);
}

/** Every lesson of the module, in catalog order. */
export const BLIP_LESSON_IDS: string[] = (projectIndex as string[]).filter(isBlipProject);

/** Lesson number out of the id ("blip-l3-train-test" -> 3), so pooled cards
 *  stay in the order the child drew them. An unrecognised id sorts last. */
export function blipLessonIndex(id: string): number {
  const m = /^blip-l(\d+)\b/.exec(id);
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
}

/** Union two copies of one lesson's cards, oldest source first.
 *
 *  Cards are append-only (`addAiStudioDrawing` only ever concatenates,
 *  store.ts:1040), so a union is always at least as complete as either side —
 *  which is why the merge rules below take one rather than picking a winner.
 *  Deduped on class+pixels: a re-sync of the same card must not consume two
 *  slots of the cap, while a card the child re-labelled is a genuinely
 *  different example and survives. Two freehand 32x32 rasters being
 *  byte-identical by accident is not a thing. */
export function mergeBlipCards(...sources: (BlipCard[] | undefined)[]): BlipCard[] {
  const seen = new Set<string>();
  const out: BlipCard[] = [];
  for (const list of sources) {
    for (const c of list ?? []) {
      const key = `${c.classId}|${c.b64}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(c);
    }
  }
  return out.slice(-BLIP_CARRY_MAX);
}

/** Store-merge form: keeps the slot ABSENT when neither side has a card, so
 *  the 25 projects outside the module never gain an empty array in the blob
 *  they save to the server. */
export function mergeBlipCardSlots(...sources: (BlipCard[] | undefined)[]): BlipCard[] | undefined {
  const out = mergeBlipCards(...sources);
  return out.length ? out : undefined;
}

/** The trainer's own slots, merged server <-> local on load. They were missing
 *  from the account-path merge (an explicit field list, store.ts loadProject),
 *  so a reload on a teacher or account device silently dropped the score
 *  ladder, the misread-card ledger, the Ghost Journal and the grid: the same
 *  class of loss the art-decision slots had (review 2026-09-15). Rules keep
 *  everything either side knows:
 *    trainerBest  per step, the higher score
 *    trainerLast  per step, this device (it ran last here)
 *    trainerMisses per card, the larger count (the rail's own rule)
 *    ghostJournal per card, this device
 *    ghostGrid    this device, else the server's
 *  A slot neither side has stays ABSENT, so rows outside the module never
 *  gain an empty map. */
export function mergeTrainerSlots(server: BlipSlots & { trainerLast?: Record<string, number> } | null | undefined, local: BlipSlots & { trainerLast?: Record<string, number> } | null | undefined) {
  const out: Pick<BlipSlots, "trainerBest" | "trainerMisses" | "ghostJournal" | "ghostGrid"> & { trainerLast?: Record<string, number> } = {};
  if (server?.trainerBest || local?.trainerBest) {
    const best: Record<string, number> = { ...(server?.trainerBest ?? {}) };
    for (const [k, v] of Object.entries(local?.trainerBest ?? {})) best[k] = Math.max(best[k] ?? -1, v);
    out.trainerBest = best;
  }
  if (server?.trainerLast || local?.trainerLast) out.trainerLast = { ...(server?.trainerLast ?? {}), ...(local?.trainerLast ?? {}) };
  if (server?.trainerMisses || local?.trainerMisses) {
    const m = { ...(server?.trainerMisses ?? {}) };
    for (const [k, v] of Object.entries(local?.trainerMisses ?? {})) if (!m[k] || v.n > m[k].n) m[k] = v;
    out.trainerMisses = m;
  }
  if (server?.ghostJournal || local?.ghostJournal) out.ghostJournal = { ...(server?.ghostJournal ?? {}), ...(local?.ghostJournal ?? {}) };
  const grid = local?.ghostGrid ?? server?.ghostGrid;
  if (grid) out.ghostGrid = grid;
  return out;
}

/** Every card the child has drawn and labelled anywhere in the module, in
 *  lesson order, newest last — so THIS lesson's own cards are the ones that
 *  survive the cap. A step still has to opt in with `carryDrawings`:
 *  resolveTrainerConfig returns without them otherwise
 *  (TrainerStage.tsx:1232). */
export function resolveBlipCards(
  projectId: string,
  own: BlipCard[] | undefined,
  rows: Record<string, BlipSlots | undefined>,
  carry: Record<string, BlipSlots | undefined>,
): BlipCard[] | undefined {
  if (!isBlipProject(projectId)) return own;
  const ids = Array.from(new Set([...Object.keys(rows), ...Object.keys(carry), ...BLIP_LESSON_IDS]))
    .filter(isBlipProject)
    .sort((a, b) => blipLessonIndex(a) - blipLessonIndex(b) || a.localeCompare(b));
  const pooled: BlipCard[] = [];
  for (const id of ids) {
    // Server copy first, then this device's — so a card drawn in this session
    // is the newer one and wins the cap. `own` is folded in at THIS lesson's
    // position rather than ignored: the workspace passes the same array that
    // is already in `rows`, so the union is a no-op there, but a caller
    // holding cards the store has not taken yet still gets them placed in
    // lesson order instead of silently dropped.
    const mine = id === projectId ? own : undefined;
    pooled.push(...mergeBlipCards(carry[id]?.aiStudioDrawings, rows[id]?.aiStudioDrawings, mine));
  }
  return mergeBlipCards(pooled);
}
