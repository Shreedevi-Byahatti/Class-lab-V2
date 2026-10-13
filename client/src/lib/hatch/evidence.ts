/**
 * Adapters from REAL saved Hatch records to the kit's evidence contracts
 * (scripts/evidence-evals.mjs: kinds "report" and "owned-model"). Nothing
 * here decides a pass: the evaluator does. These only translate, and they
 * never fill a missing fact with a default that would make it pass.
 */
import type { HatchWorld } from "./fold";
import type { HatchRun } from "./types";

export type HatchClaim = "fresh" | "repair-check" | "descriptive";

export type HatchReport = {
  modelVersion: string;
  testSetId: string;
  runId: string;
  /** Scored rows only: the honest denominator. */
  tested: number;
  matched: number;
  unclear: number;
  noAnswer: number;
  claim: HatchClaim;
};

/** True when this run happened after the set's results had already guided a
 *  Teach. A run with no Teach after it is not "tuned" at the time it ran. */
export function runWasTuned(world: HatchWorld, run: HatchRun): boolean {
  const t = world.tunedAt.get(run.testSetId);
  return t !== undefined && run.at >= t;
}

/** The strongest claim the records support, never a stronger one:
 *    fresh         every item learner-made, never taught, set never tuned on
 *    repair-check  the set's results guided a Teach before this run
 *    descriptive   anything else (a prepared tray whose lineage we cannot
 *                  prove is independent of the teaching cards). */
export function claimFor(world: HatchWorld, run: HatchRun): HatchClaim {
  if (runWasTuned(world, run)) return "repair-check";
  const set = world.testSets.find((s) => s.id === run.testSetId);
  if (!set || set.provenance !== "learner") return "descriptive";
  const model = world.models.find((m) => m.id === run.modelId);
  const ds = model ? world.datasets.get(model.datasetId) : undefined;
  if (!ds) return "descriptive";
  const trainHashes = new Set(Object.values(ds.hashes));
  const trainOrigins = new Set(ds.cardIds.map((id) => world.cards.get(id)?.originId).filter(Boolean));
  // Drawings that were already in ANOTHER test set run before this one have
  // been seen; a set reusing one is not independent, whatever its role says.
  const seenBefore = new Set(world.runs
    .filter((r) => r.testSetId !== run.testSetId && r.at < run.at)
    .flatMap((r) => r.items.map((i) => world.cards.get(i.cardId)?.contentHash)));
  const clean = set.cardIds.every((id) => {
    const c = world.cards.get(id);
    return !!c && !trainHashes.has(c.contentHash) && !trainOrigins.has(c.originId) && !seenBefore.has(c.contentHash);
  });
  return clean ? "fresh" : "descriptive";
}

/** L4's second check on new drawings, named by what it really was. ONE label
 *  for the board title, the run caption, the report and the recap: "fresh"
 *  only when the records support it; the prepared town set is practice. */
export function hatchSecondCheckLabel(claim: HatchClaim, townSet: boolean): string {
  if (claim === "fresh") return "Fresh other-hands check";
  if (claim === "repair-check") return "Second check on new drawings (a repair check, not fresh)";
  return townSet ? "More town-set drawings (prepared practice, not a fresh test)" : "Second check on new drawings (not a fresh test)";
}

export function hatchReport(world: HatchWorld, runId: string): HatchReport | null {
  const run = world.runs.find((r) => r.id === runId);
  if (!run) return null;
  const scored = run.items.filter((i) => i.status === "scored");
  return {
    modelVersion: run.modelId,
    testSetId: run.testSetId,
    runId: run.id,
    tested: scored.length,
    matched: scored.filter((i) => i.predicted === i.expected).length,
    unclear: run.items.filter((i) => i.status === "unclear").length,
    noAnswer: run.items.filter((i) => i.status === "no-answer").length,
    claim: claimFor(world, run),
  };
}

/** One run per (test set, model): the latest. Running the same drawings on
 *  the same model again is the same evidence, so anything that totals runs
 *  (a recap line, a score) reads this instead of summing every run. */
export function distinctRuns(world: HatchWorld): HatchRun[] {
  const m = new Map<string, HatchRun>();
  for (const r of world.runs) m.set(`${r.testSetId}|${r.modelId}`, r);
  return [...m.values()];
}

/** kind "report": the saved run, the model it ran on (with its frozen
 *  training provenance) and the report the child sees. */
export function reportEvidence(world: HatchWorld, runId: string) {
  const run = world.runs.find((r) => r.id === runId);
  const report = hatchReport(world, runId);
  if (!run || !report) return { kind: "report" };
  const model = world.models.find((m) => m.id === run.modelId);
  const ds = model ? world.datasets.get(model.datasetId) : undefined;
  return {
    kind: "report",
    report,
    model: model && ds ? {
      version: model.id,
      training: ds.cardIds.map((id) => ({ id, originId: world.cards.get(id)?.originId, contentHash: ds.hashes[id] })),
    } : undefined,
    run: {
      id: run.id,
      modelVersion: run.modelId,
      testSetId: run.testSetId,
      previouslyUsedForTuning: runWasTuned(world, run),
      items: run.items.map((i) => {
        const c = world.cards.get(i.cardId);
        return { id: i.cardId, originId: c?.originId, contentHash: c?.contentHash, status: i.status, expected: i.expected, predicted: i.predicted ?? undefined };
      }),
    },
  };
}

/** The training cards of one saved model, with the facts the ownership
 *  contract checks. `sandbox` is true for any practice-copy card. */
export function modelTraining(world: HatchWorld, modelId: string | null | undefined) {
  const model = modelId ? world.models.find((m) => m.id === modelId) : undefined;
  const ds = model ? world.datasets.get(model.datasetId) : undefined;
  if (!ds) return [];
  return ds.cardIds.map((id) => {
    const c = world.cards.get(id);
    return { id, source: c?.source, sandbox: c?.collection === "sandbox" };
  });
}

/** kind "owned-model": the same child's model before and after a reload,
 *  carry or later lesson, and the model the exhibit (report, recap) uses. */
export function ownedModelEvidence(args: {
  ownerId: string;
  before: HatchWorld;
  beforeModelId: string | null;
  after: HatchWorld;
  afterOwnerId?: string;
  exhibitModelId: string | null;
  explicitlyRemovedIds?: string[];
}) {
  const afterModel = args.after.latestModel;
  const training = modelTraining(args.after, afterModel?.id);
  return {
    kind: "owned-model",
    before: { ownerId: args.ownerId, training: modelTraining(args.before, args.beforeModelId).map((t) => ({ id: t.id })) },
    after: { ownerId: args.afterOwnerId ?? args.ownerId, version: afterModel?.id ?? "", training },
    exhibit: { modelVersion: args.exhibitModelId ?? "", claim: training.length && training.every((t) => t.source === "learner") ? "all-learner" : "mixed" },
    explicitlyRemovedIds: args.explicitlyRemovedIds ?? [],
  };
}
