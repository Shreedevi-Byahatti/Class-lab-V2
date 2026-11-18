/**
 * Teach the Machine Lesson 6 ("Can an Example Mislead It?"): ONE wrong example, and what it does, on the real engine.
 *
 * Every child does the same acts on the same prepared pack (deck cover note; L2 and L5 refuse clearly wrong names, so a
 * child's own picture AI never has one): the practice picture AI's six examples plus ONE triangle named Circle
 * (`doodle-l6-wrong-name`, trainer/packs.ts), and three new triangles (`doodle-l6-new-triangles`). Pinned by
 * m8l6Activities.test.ts (k = 1):
 *   - before the fix exactly ONE new triangle (the middle one) says Circle: its most alike example is the wrong one;
 *   - renamed to Triangle and taught again, none do;
 *   - the classmate's "fix" that only redraws the triangle neater (still named Circle) fools the same one.
 * The fix board's state lives in THIS lesson's ledger (seedPrepared, a relabelled dataset, a new model), so the
 * count-again code step reads what the child really did. The practice AI of Lesson 1 is never touched.
 */
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Doodle } from "../trainer/raster";
import { getPack, packExample } from "../trainer/packs";
import { mintDataset, mintModel, seedPrepared, type Result } from "./ledger";
import { packCardRef } from "./liveMatch";
import type { PictureAI, Shape } from "./m8l3Activities";
import type { DoodleLedger } from "./types";

export const L6_LESSON = "doodle-l6-wrong-name";
export const WRONG_PACK = "doodle-l6-wrong-name";
export const WRONG_ID = "l6-wrong";
export const WRONG_REF = `${WRONG_PACK}/${WRONG_ID}`;
export const NEW_PACK = "doodle-l6-new-triangles";
/** the three new triangles, in the order the lesson shows them (the middle one is the one that flips) */
export const NEW_REFS = [`${NEW_PACK}/l6new-1`, `${NEW_PACK}/l6new-2`, `${NEW_PACK}/l6new-3`] as const;
export const FLIP_INDEX = 1;
export const WOBBLY_REFS = ["doodle-l6-wobbly/l6wob-1", "doodle-l6-wobbly/l6wob-2", "doodle-l6-wobbly/l6wob-3"] as const;
export const REDRAWN_ID = "l6-redrawn";
export const REDRAWN_REF = `doodle-l6-redrawn/${REDRAWN_ID}`;
/** the least the winning name's best example must beat the other name's best by, so a redraw-level wobble can't flip the lesson */
export const MIN_GAP = 0.03;
const NAMES: Shape[] = ["circle", "triangle"];

export const doodleOfRef = (ref: string) => packCardRef(ref)!.doodle as Doodle;
export const pixelsOfRef = (ref: string) => rasterize(doodleOfRef(ref));

/** The pack's picture AI. `fixed`: the wrong example renamed Triangle (the drawing unchanged). `only`: leave an example out. */
export function packAI(o: { fixed?: boolean; swap?: { id: string; name: Shape; px: Float32Array } } = {}): PictureAI {
  const examples = getPack(WRONG_PACK)!.cards.map((c) => {
    const name = (c.id === WRONG_ID && o.fixed ? "triangle" : c.classId) as Shape;
    const ex = o.swap && c.id === WRONG_ID ? makeExample(o.swap.id, o.swap.name, o.swap.px, "pack") : { ...packExample(c), classId: name };
    return { id: ex.id, name: o.swap && c.id === WRONG_ID ? o.swap.name : name, packRef: `${WRONG_PACK}/${c.id}`, ex };
  });
  return { kind: "practice", modelId: null, examples, classOrder: NAMES };
}
/** The classmate's "fix": the same triangle redrawn neater, still named Circle. */
export const redrawnAI = (): PictureAI => packAI({ swap: { id: REDRAWN_ID, name: "circle", px: pixelsOfRef(REDRAWN_REF) } });

export type FlipRow = { ref: string; says: Shape; nearestId: string; /** its most alike example is the wrong one */ viaWrong: boolean; /** best similarity of the winner to the other name's best */ gap: number };
/** One drawing, asked (k = 1). */
export function ask(ai: PictureAI, px: Float32Array, wrongId = WRONG_ID): { says: Shape; nearestId: string; sim: number; viaWrong: boolean; gap: number } {
  const exs = ai.examples.map((e) => e.ex);
  const v = classify(exs, NAMES, px, 1)!;
  const best = (c: string) => Math.max(...exs.filter((e) => e.classId === c).map((e) => classify([e], [c], px, 1)?.nearestSim ?? 0));
  return { says: v.classId as Shape, nearestId: v.nearestId!, sim: v.nearestSim ?? 0, viaWrong: v.nearestId === wrongId || v.nearestId === REDRAWN_ID, gap: Math.abs(best("circle") - best("triangle")) };
}
/** The three new triangles on a picture AI, in lesson order. */
export const runNew = (ai: PictureAI): FlipRow[] => NEW_REFS.map((ref) => { const a = ask(ai, pixelsOfRef(ref)); return { ref, says: a.says, nearestId: a.nearestId, viaWrong: a.viaWrong, gap: a.gap }; });
/** How many of the three said Circle (they are all triangles). */
export const flipCount = (rows: FlipRow[]) => rows.filter((r) => r.says !== "triangle").length;

/* ── the fix board's state, in THIS lesson's ledger ─────────────────────── */

/** The pack's prepared AI minted into the L6 ledger (idempotent). */
export function seedL6(l6: DoodleLedger, now = Date.now()): Result<{ modelId: string }> {
  const pack = getPack(WRONG_PACK)!;
  return seedPrepared(l6, pack, NAMES, now);
}
const wrongCardId = (l: DoodleLedger) => l.cards.find((c) => c.pack?.id === WRONG_PACK && c.pack.cardId === WRONG_ID)?.id ?? null;

/** Rename the wrong example (its drawing stays: cards are never edited, only a new dataset version labels it). */
export function renameWrong(l6: DoodleLedger, to: Shape, now = Date.now()): Result<{ datasetId: string }> {
  const seeded = seedL6(l6, now);
  if (!seeded.ok) return seeded;
  const l = seeded.ledger;
  const last = l.datasetVersions[l.datasetVersions.length - 1];
  const id = wrongCardId(l);
  if (!last || !id) return { ok: false, reason: "wrong_example_missing" };
  const labels = { ...last.labels, [id]: to };
  const d = mintDataset(l, { cardIds: last.cardIds, labels, classOrder: NAMES, reason: "relabel", basedOn: last.id }, now);
  return d.ok ? { ok: true, ledger: d.ledger, datasetId: d.id } : d;
}
/** Teach again: a new model from the latest dataset (a no-op when that dataset already has its model). */
export function teachAgain(l6: DoodleLedger, now = Date.now()): Result<{ modelId: string }> {
  const last = l6.datasetVersions[l6.datasetVersions.length - 1];
  if (!last) return { ok: false, reason: "nothing_to_teach" };
  const m = mintModel(l6, { datasetId: last.id, k: 1, classOrder: NAMES, source: "child" }, now);
  return m.ok ? { ok: true, ledger: m.ledger, modelId: m.id } : m;
}

export type FixState = {
  /** the wrong example is named Triangle in the latest dataset, and its card is the pack's own drawing */
  renamed: boolean;
  /** a Teach (a child model) was made from a dataset that came AFTER the rename */
  taught: boolean;
  modelId: string | null;
};
export function fixState(l6: DoodleLedger | null | undefined): FixState {
  if (!l6) return { renamed: false, taught: false, modelId: null };
  const id = wrongCardId(l6);
  const card = l6.cards.find((c) => c.id === id);
  const sets = l6.datasetVersions;
  const renamedAt = sets.findIndex((d) => !!id && d.labels[id] === "triangle" && d.reason === "relabel");
  const renamed = !!card && card.pack?.cardId === WRONG_ID && !card.b64 && renamedAt >= 0;
  const model = renamed ? [...l6.modelVersions].reverse().find((m) => m.source === "child" && sets.findIndex((d) => d.id === m.datasetId) >= renamedAt) : undefined;
  return { renamed, taught: !!model, modelId: model?.id ?? null };
}
/** The picture AI the child taught again (its examples as that dataset labels them), or null before Teach. */
export function fixedAI(l6: DoodleLedger | null | undefined): PictureAI | null {
  const st = fixState(l6);
  if (!l6 || !st.taught) return null;
  const model = l6.modelVersions.find((m) => m.id === st.modelId)!;
  const data = l6.datasetVersions.find((d) => d.id === model.datasetId)!;
  const examples = data.cardIds.flatMap((cid) => {
    const card = l6.cards.find((c) => c.id === cid);
    const name = data.labels[cid] as Shape;
    const pc = card?.pack ? getPack(card.pack.id)?.cards.find((x) => x.id === card.pack!.cardId) : undefined;
    return pc ? [{ id: pc.id, name, packRef: `${card!.pack!.id}/${pc.id}`, ex: { ...packExample(pc), classId: name } }] : [];
  });
  return examples.length === data.cardIds.length ? { kind: "practice", modelId: model.id, examples, classOrder: NAMES } : null;
}

/* ── the step-2 and step-3 boards ───────────────────────────────────────── */

/** what the child taps in `m8l6-find-it`: the pack's seven examples, in a row, each with its name chip */
export const FIND_IT = getPack(WRONG_PACK)!.cards.map((c) => ({ ref: `${WRONG_PACK}/${c.id}`, id: c.id, name: c.classId as Shape, wrong: c.id === WRONG_ID }));
/** the one whose drawing and name do not agree */
export const WRONG_EXAMPLE = FIND_IT.find((x) => x.wrong)!;

/** The guess score the predict board prints: "You guessed 2. 1 flipped." */
export function guessLine(guessed: number, flipped: number): string {
  const g = guessed === 0 ? "You guessed none." : `You guessed ${guessed}.`;
  const f = flipped === 0 ? "None flipped." : `${flipped} flipped.`;
  return `${g} ${f}`;
}
