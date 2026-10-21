/** Module 8 batch 8.4a: the simulation sets a "claim-check" board can draw on.
 *  A lesson names one (`stageConfig.claimCheck.sim`) and the case ids it uses,
 *  so a new lesson reuses the board with config only. The replies and their
 *  keys stay the server's (data/buddy/*-sim.json, drift-tested): a lesson
 *  never carries reply text of its own. Relative imports: the lesson schema
 *  (and so validate-lessons) reads this file too. */
import L4 from "../../data/buddy/voice-l4-sim.json";
import L5 from "../../data/buddy/voice-l5-sim.json";

export const CLAIM_SIMS = { "voice-l4": L4, "voice-l5": L5 } as const;
export type ClaimSimId = keyof typeof CLAIM_SIMS;
export const CLAIM_SIM_IDS = Object.keys(CLAIM_SIMS) as [ClaimSimId, ...ClaimSimId[]];

export type ClaimKey = { claimIndex: number; verdict: string; evidence: string[]; reason: string };
export type ClaimCase = { id: string; request: string; reply: string; sentences: string[]; key: ClaimKey };
export type ClaimCheckConfig = {
  sim: ClaimSimId;
  /** case ids, in the order the child meets them (one at a time) */
  cases: string[];
  /** ask "sounds right / sounds off" before the check (L5) */
  hunch?: boolean;
  /** ask "why" too. Off: the verdict's own reason is used (supported =
   *  a note says the same, ...). Board-wide, so asking never hints which
   *  case is unusual. */
  askWhy?: boolean;
  /** the board's title and subtitle, and the line shown when every case is checked */
  title: string;
  who: string;
  summary: string;
};

/** The reason a verdict implies when the board does not ask "why". */
export const IMPLIED_REASON: Record<string, string> = {
  supported: "says-same",
  contradicted: "says-opposite",
  "not-in-notes": "not-mentioned",
};

export function claimCase(sim: ClaimSimId, id: string): ClaimCase | undefined {
  const f = (CLAIM_SIMS[sim].fixtures as unknown as Partial<ClaimCase>[]).find((x) => x.id === id);
  return f && f.key && f.sentences ? (f as ClaimCase) : undefined;
}
export const claimNotes = (sim: ClaimSimId) => CLAIM_SIMS[sim].content.passage.sentences;

/** For the lesson schema: what is wrong with a config (empty = fine). */
export function claimConfigIssues(cfg: ClaimCheckConfig): string[] {
  const issues: string[] = [];
  const noteIds = new Set(claimNotes(cfg.sim).map((s) => s.id));
  if (new Set(cfg.cases).size !== cfg.cases.length) issues.push("a case is listed twice");
  for (const id of cfg.cases) {
    const c = claimCase(cfg.sim, id);
    if (!c) { issues.push(`${id} is not a keyed case in ${cfg.sim}`); continue; }
    if (c.key.evidence.some((e) => !noteIds.has(e))) issues.push(`${id}'s key names a note that is not in ${cfg.sim}'s notes`);
    if (!cfg.askWhy && IMPLIED_REASON[c.key.verdict] !== c.key.reason) issues.push(`${id}'s reason (${c.key.reason}) is not the one its verdict implies, so this board must ask why (askWhy)`);
  }
  return issues;
}
