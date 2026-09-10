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

export const BLIP_PREFIX = "blip-";
/** Where the character-sheet CTA writes `blipName` (blip-l1-hatch.json). */
export const BLIP_SHEET_HOME = "blip-l1-hatch";
/** The same ceiling the store keeps per project (store.ts:1040): the newest
 *  24 cards. Pooling the module must not grow the bench without limit. */
export const BLIP_CARRY_MAX = 24;

export type BlipCard = { classId: string; b64: string };
/** The only two slots the Blip's identity lives in. */
export type BlipSlots = {
  characterSheet?: Record<string, string>;
  aiStudioDrawings?: BlipCard[];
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

/** This lesson's character sheet, with the module's answers filling its gaps.
 *
 *  This lesson's own sheet still wins wherever it HAS a value; L1's fills the
 *  rest. An empty value means "not filled in", so a blank field in this lesson
 *  never shadows L1's answer. A project outside the module resolves to exactly
 *  its own sheet, so nothing else in the app moves. */
export function resolveBlipSheet(
  projectId: string,
  own: Record<string, string> | undefined,
  rows: Record<string, BlipSlots | undefined>,
  carry: Record<string, BlipSlots | undefined>,
): Record<string, string> | undefined {
  if (!isBlipProject(projectId)) return own;
  const home = { ...(carry[BLIP_SHEET_HOME]?.characterSheet ?? {}), ...(rows[BLIP_SHEET_HOME]?.characterSheet ?? {}) };
  if (!Object.keys(home).length) return own;
  const merged: Record<string, string> = { ...home };
  for (const [k, v] of Object.entries(own ?? {})) if (v) merged[k] = v;
  return merged;
}

/** The Blip's name wherever it was set, or "" if it has never been named. */
export function resolveBlipName(
  projectId: string,
  rows: Record<string, BlipSlots | undefined>,
  carry: Record<string, BlipSlots | undefined>,
): string {
  if (!isBlipProject(projectId)) return "";
  const pick = (id: string) =>
    (rows[id]?.characterSheet?.blipName ?? carry[id]?.characterSheet?.blipName ?? "").trim();
  return pick(projectId) || pick(BLIP_SHEET_HOME);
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

/* ── The child's name for their Blip, in the lesson copy ────────────────────
 *
 * The bench already speaks the name (resolveTrainerConfig injects it into the
 * stage config), but the LESSON PROSE could not: `fillTemplate` in the
 * workspace runs over starter code, prompt templates and block seeds — never
 * over instructions, hints or beat captions. So 87 child-facing lines said
 * "your Blip" to a child who had named it Bolt in lesson one, which is the one
 * thing this module is built not to do.
 *
 * Two tokens, because English needs the capital:
 *   {blipName} → "Bolt", or "your Blip" if it has never been named
 *   {BlipName} → "Bolt", or "Your Blip" (sentence start)
 * The unnamed fallbacks are the exact words the copy used BEFORE the token, so
 * an un-named Blip renders character-for-character what shipped. That makes
 * the sweep provably a no-op until a child names theirs — and it keeps lesson
 * one, where the naming happens partway through, correct on both sides of it.
 *
 * A recursive walk, not a JSON round-trip: a child could name their Blip with
 * a quote or a backslash in it, and stringify/replace/parse would then throw
 * on their own lesson.
 */
// Built per call, and never used with .test(): a /g/ regex carries lastIndex
// between calls, so a shared one would skip every other string it is asked
// about. `replace` is the only thing it is given.
const blipToken = () => /\{(b|B)lipName\}/g;

export function fillBlipCopy<T>(node: T, name: string): T {
  const named = (name ?? "").trim();
  const lower = named || "your Blip";
  const upper = named || "Your Blip";
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") {
      const out = v.replace(blipToken(), (_m, c: string) => (c === "B" ? upper : lower));
      return out === v ? v : out;
    }
    if (Array.isArray(v)) {
      let changed = false;
      const out = v.map((x) => { const y = walk(x); if (y !== x) changed = true; return y; });
      return changed ? out : v;
    }
    if (v && typeof v === "object") {
      let changed = false;
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        const y = walk(x);
        if (y !== x) changed = true;
        out[k] = y;
      }
      return changed ? out : v;
    }
    return v;
  };
  return walk(node) as T;
}
