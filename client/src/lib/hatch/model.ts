/**
 * Run a SAVED model. The examples come from the model's frozen dataset (ids,
 * labels and the pixels of exactly those cards), never from whatever is on the
 * bench now, so a stale collection cannot answer as if it had been taught.
 */
import { classify, matchWord, makeExample, type Example, type Verdict } from "../trainer/engine";
import { unpackPixels } from "../trainer/pack64";
import type { HatchWorld } from "./fold";
import type { HatchRunItem } from "./types";

export function modelExamples(world: HatchWorld, modelId: string): Example[] {
  const model = world.models.find((m) => m.id === modelId);
  const ds = model ? world.datasets.get(model.datasetId) : undefined;
  if (!ds) return [];
  return ds.cardIds.flatMap((id) => {
    const c = world.cards.get(id);
    if (!c) return [];
    return [makeExample(id, ds.labels[id], unpackPixels(c.b64), c.source === "prepared" ? "pack" : "draw")];
  });
}

export function askModel(world: HatchWorld, modelId: string, pixels: Float32Array): (Verdict & { word: string }) | null {
  const model = world.models.find((m) => m.id === modelId);
  if (!model) return null;
  const ex = modelExamples(world, modelId);
  const v = classify(ex, model.classOrder, pixels, model.k);
  return v ? { ...v, word: matchWord(v.confidence) } : null;
}

/** Hatch's answers for every item of a test set, before the child judges them. */
export function runOnTestSet(world: HatchWorld, modelId: string, testSetId: string): Omit<HatchRunItem, "status" | "judgment">[] {
  const set = world.testSets.find((s) => s.id === testSetId);
  if (!set) return [];
  return set.cardIds.map((id) => {
    const c = world.cards.get(id);
    const v = c ? askModel(world, modelId, unpackPixels(c.b64)) : null;
    return { cardId: id, expected: set.labels[id], predicted: v?.classId ?? null, nearestId: v?.nearestId, word: v?.word };
  });
}

/** The child's check decides the row's status: "unclear" is kept apart from
 *  scored rows, and no answer is never counted as a match. */
export function judgeItem(item: Omit<HatchRunItem, "status" | "judgment">, judgment: NonNullable<HatchRunItem["judgment"]>): HatchRunItem {
  if (!item.predicted) return { ...item, status: "no-answer", judgment };
  if (judgment === "unclear") return { ...item, status: "unclear", judgment };
  return { ...item, status: "scored", judgment };
}

/** A judgment that contradicts the recorded labels is not saved: "matches"
 *  when Hatch named something else is a mistake to look at again. */
export function judgmentAgrees(item: Omit<HatchRunItem, "status" | "judgment">, judgment: NonNullable<HatchRunItem["judgment"]>): boolean {
  if (judgment === "unclear" || !item.predicted) return true;
  return judgment === "matches" ? item.predicted === item.expected : item.predicted !== item.expected;
}
