/**
 * server ⇄ local merge for one lesson's Hatch ledger: union by id per array,
 * `seq` = max. Idempotent and commutative, so the store's hydrate can call it
 * from either side and an edit made before hydration is never dropped.
 */
import { sanitizeHatchLedger } from "./fold";
import type { HatchLedger } from "./types";

function unionById<T extends { id: string }>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of a) m.set(x.id, x);
  for (const x of b) if (!m.has(x.id)) m.set(x.id, x);
  return [...m.values()];
}
const byTime = <T extends { createdAt?: number; at?: number }>(a: T, b: T) => (a.createdAt ?? a.at ?? 0) - (b.createdAt ?? b.at ?? 0);

export function mergeHatchLedger(server: unknown, local: unknown, lessonId: string): HatchLedger | undefined {
  const s = sanitizeHatchLedger(server, lessonId);
  const l = sanitizeHatchLedger(local, lessonId);
  if (!s && !l) return undefined;
  if (!s) return l!;
  if (!l) return s;
  return {
    ...l,
    seq: Math.max(s.seq, l.seq),
    cards: unionById(l.cards, s.cards).sort(byTime),
    edits: unionById(l.edits, s.edits).sort(byTime),
    datasets: unionById(l.datasets, s.datasets).sort(byTime),
    models: unionById(l.models, s.models).sort(byTime),
    testSets: unionById(l.testSets, s.testSets).sort(byTime),
    runs: unionById(l.runs, s.runs).sort(byTime),
    labs: unionById(l.labs, s.labs).sort(byTime),
  };
}
