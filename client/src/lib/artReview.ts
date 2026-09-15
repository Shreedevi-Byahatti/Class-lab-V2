/**
 * artReview — what the rail should ask a learner about an AI picture, and when
 * an AI step counts as done. Pure, so the eval can pin every branch.
 *
 * The report's §4-5 failures were all "the platform decided for the child": a
 * failed generation erased itself after six seconds (prompt included), a strip
 * with three panels sailed through because a file by that name existed, and a
 * late result could replace a picture the learner had already built on. Here
 * the learner decides: every new picture is reviewed (keep / make it again /
 * use the sample), a failure stays on screen until they act, and an accepted
 * picture is never swapped out silently.
 */
export type ArtCheckSpec = { title?: string; grid?: "2x2"; checks: string[] };

export type ArtTask = {
  id: string;
  /** cta.saveAs — the filename this step produces. */
  filename: string;
  /** cta.artCheck — present = completion is the learner's decision. */
  check?: ArtCheckSpec;
  /** The lesson bundles sample art under this filename (seedAssets). */
  hasSample: boolean;
};

/** Identity here is the asset ROW id. That only works because every generation
 *  is its own row and its own storage object: a route that replaced the row in
 *  place would make a regeneration invisible here and overwrite the kept
 *  picture's bytes (that was the teacher route until 2026-09-15). The teacher
 *  route is pinned by scripts/eval-handler-faults.mjs (I1/I1old); the student
 *  route has stored one timestamped object and id per generation since it was
 *  written, but no suite mounts it. */
export type ArtAssetRef = { id: string; filename: string; url: string };
export type ArtDecision = "keep" | "reject";

export type ArtProjectState = {
  assetIds: string[];
  completedTaskIds: string[];
  acceptedArt?: Record<string, string>;
  artDecisions?: Record<string, ArtDecision>;
};

export type FailedGen = { id: string; filename: string; error: string; canRetry: boolean };

export type ArtCard =
  | { kind: "failed"; task: ArtTask; gen: FailedGen }
  | { kind: "review"; task: ArtTask; asset: ArtAssetRef; late: boolean };

type AssetMap = Record<string, ArtAssetRef | undefined>;

/** The most recently added asset carrying this filename (assetIds is append-order).
 *  `skipRejected` leaves out pictures the learner set aside. */
export function newestByName(
  project: ArtProjectState,
  assets: AssetMap,
  filename: string,
  opts: { skipRejected?: boolean } = {},
): ArtAssetRef | null {
  for (let i = project.assetIds.length - 1; i >= 0; i--) {
    const id = project.assetIds[i];
    const a = assets[id];
    if (!a || a.filename !== filename) continue;
    if (opts.skipRejected && project.artDecisions?.[id] === "reject") continue;
    return a;
  }
  return null;
}

/** The card the rail shows, if any. A failure outranks a review; the current
 *  step outranks other steps; a step without a check never asks for review. */
export function artCard(
  tasks: ArtTask[],
  project: ArtProjectState,
  assets: AssetMap,
  failed: FailedGen[],
  currentTaskId?: string,
): ArtCard | null {
  const ordered = [...tasks.filter((t) => t.id === currentTaskId), ...tasks.filter((t) => t.id !== currentTaskId)];
  for (const task of ordered) {
    const gen = failed.find((g) => g.filename === task.filename);
    if (gen) return { kind: "failed", task, gen };
  }
  for (const task of ordered) {
    if (!task.check) continue;
    const newest = newestByName(project, assets, task.filename);
    if (!newest) continue;
    if (project.artDecisions?.[newest.id]) continue;
    const accepted = project.acceptedArt?.[task.filename];
    return { kind: "review", task, asset: newest, late: !!accepted && accepted !== newest.id };
  }
  return null;
}

/** Done = the learner kept a picture (steps with a check), or a file by that
 *  name exists (steps without one, the pre-existing rule). */
export function artStepComplete(task: ArtTask, project: ArtProjectState, assets: AssetMap): boolean {
  if (task.check) return !!project.acceptedArt?.[task.filename];
  return project.assetIds.some((id) => assets[id]?.filename === task.filename);
}

/** Which asset a filename means for code inputs and remix sources: the
 *  learner's accepted picture; else the newest they have not set aside; else
 *  (only a set-aside picture exists) that one, so the code still has an input
 *  while the step stays incomplete. */
export function preferredAssetId(project: ArtProjectState, assets: AssetMap, filename: string): string | null {
  const acc = project.acceptedArt?.[filename];
  if (acc && assets[acc]) return acc;
  return newestByName(project, assets, filename, { skipRejected: true })?.id
    ?? newestByName(project, assets, filename)?.id
    ?? null;
}
