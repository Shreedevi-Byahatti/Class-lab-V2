/**
 * server ⇄ local merge for one lesson's ledger: union by id per array,
 * `seq` = max, `plan` = latest `at`. Idempotent and commutative, so the
 * store's hydrate can call it from either side and a pre-hydration edit is
 * never dropped (the wipe-guard's premise). Both inputs are sanitized first.
 */
import { sanitizeLedger, type Rejected } from "./fold";
import { emptyLedger, type DoodleLedger } from "./types";

function unionById<T extends { id: string }>(a: T[], b: T[]): T[] {
  const seen = new Map<string, T>();
  for (const x of a) seen.set(x.id, x);
  for (const x of b) if (!seen.has(x.id)) seen.set(x.id, x);
  return [...seen.values()];
}

export function mergeDoodleLedger(server: unknown, local: unknown, lessonId: string): DoodleLedger | undefined {
  const rejected: Rejected[] = [];
  const s = sanitizeLedger(server, lessonId, rejected);
  const l = sanitizeLedger(local, lessonId, rejected);
  if (!s && !l) return undefined;
  if (!s) return l!;
  if (!l) return s;
  const out: DoodleLedger = {
    ...emptyLedger(lessonId),
    seq: Math.max(s.seq, l.seq),
    cards: stickyRetired(unionById(l.cards, s.cards), [...l.cards, ...s.cards]),
    datasetVersions: unionById(l.datasetVersions, s.datasetVersions).sort(byCreated),
    modelVersions: unionById(l.modelVersions, s.modelVersions).sort(byCreated),
    trials: unionById(l.trials, s.trials).sort((a, b) => a.at - b.at),
    evidence: unionById(l.evidence, s.evidence).sort((a, b) => a.at - b.at),
    changes: unionById(l.changes, s.changes).sort((a, b) => a.at - b.at),
    audits: unionById(l.audits, s.audits).sort((a, b) => a.at - b.at),
    tricky: unionById(l.tricky, s.tricky).sort((a, b) => a.at - b.at),
    trayChecks: unionById(l.trayChecks, s.trayChecks).sort((a, b) => a.at - b.at),
    programs: unionById(l.programs, s.programs).sort((a, b) => a.at - b.at),
    guestSessions: unionById(l.guestSessions, s.guestSessions),
    artifactEvents: dedupeEvents([...l.artifactEvents, ...s.artifactEvents]).sort((a, b) => a.at - b.at),
  };
  const plan = [s.plan, l.plan].filter(Boolean).sort((a, b) => (b!.at - a!.at))[0];
  if (plan) out.plan = plan;
  const brief = [s.brief, l.brief].filter(Boolean).sort((a, b) => (b!.at - a!.at))[0];
  if (brief) out.brief = brief;
  return out;
}

/** Retiring a card is the one change made to a saved card, and it is one-way:
 *  if either copy says retired, the card is retired (earliest time). Without
 *  this, a copy from before the retire (a stale tab, an older client's save)
 *  won the union and put a moved card back in its old tray (QA F-02). */
function stickyRetired<T extends { id: string; retiredAt?: number }>(cards: T[], all: T[]): T[] {
  const at = new Map<string, number>();
  for (const c of all) if (c.retiredAt !== undefined) at.set(c.id, Math.min(at.get(c.id) ?? Infinity, c.retiredAt));
  return cards.map((c) => (at.has(c.id) && c.retiredAt !== at.get(c.id) ? { ...c, retiredAt: at.get(c.id)! } : c));
}

function byCreated<T extends { createdAt: number }>(a: T, b: T) { return a.createdAt - b.createdAt; }

function dedupeEvents<T>(evs: T[]): T[] {
  const seen = new Set<string>();
  return evs.filter((e) => { const k = JSON.stringify(e); if (seen.has(k)) return false; seen.add(k); return true; });
}
