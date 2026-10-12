import type { HatchWorld } from "./fold";
import { hatchReport } from "./evidence";

/** Current evidence only; historical runs remain in the ledger. */
export function comparisonEvidence(world: HatchWorld, lessonId: string, taskId: string) {
  const set = world.testSets.filter(s => s.role === "check" && s.lessonId === lessonId && world.runs.some(r => r.testSetId === s.id)).slice(-1)[0];
  const setRuns = set ? world.runs.filter(r => r.testSetId === set.id) : [];
  const baseRun = setRuns.find(r => r.taskId !== taskId) ?? setRuns[0];
  const modelId = world.latestModel?.id;
  const binding = { modelId, testSetId: set?.id, baseRunId: baseRun?.id };
  const labs = world.labs.filter(l => l.lessonId === lessonId && l.taskId === taskId && Object.entries(binding).every(([k, v]) => v && l.data[k] === v));
  const keep = labs.filter(l => l.kind === "keep-unchanged" && modelId === baseRun?.modelId).slice(-1)[0];
  const currentRun = setRuns.filter(r => r.taskId === taskId && r.modelId === modelId && r.id !== baseRun?.id).slice(-1)[0];
  const compared = !world.stale && !!currentRun && (modelId !== baseRun?.modelId || !!keep);
  const sharedMatches = baseRun?.items.filter(a => a.status === "scored" && a.predicted === a.expected && currentRun?.items.some(b => b.cardId === a.cardId && b.status === "scored" && b.predicted === b.expected)).map(a => a.cardId) ?? [];
  const control = compared ? labs.filter(l => l.kind === "control" && l.data.runId === currentRun?.id && (sharedMatches.includes(String(l.data.cardId)) || (sharedMatches.length === 0 && l.data.noSharedMatch === true))).slice(-1)[0] : undefined;
  const freshRun = world.runs.filter(r => r.lessonId === lessonId && r.taskId === taskId && r.modelId === modelId && world.testSets.some(s => s.id === r.testSetId && s.role === "fresh") && hatchReport(world, r.id)?.claim === "fresh").slice(-1)[0];
  return { set, setRuns, baseRun, keep, currentRun, compared, control, freshRun, binding, sharedMatches };
}
