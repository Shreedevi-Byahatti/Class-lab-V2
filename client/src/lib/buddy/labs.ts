/** Module 8 batch 8.1: the PREPARED boards' outcomes, kept on this device only
 *  (like saved quiz answers). Option ids only, never child text. In 8.2 they
 *  move to server facts when completion becomes real. */
import { getStudentToken } from "@/lib/studentSession";
import { getRoomContext } from "@/lib/roomContext";

export type TwoBuddiesLab = { pick?: "a" | "b"; reason?: string; wrong: string[]; packet?: string; level?: 3 | 4 | 5; role?: string };
export type FixJobLab = {
  firstVerdict?: string; wrong: string[];
  /** Each repair tried, in order, with the child's verdict on its rerun. */
  runs: { fixId: string; verdict?: string; correct?: boolean }[];
};
/** "Sure Isn't Proof": per crew note, the child's verdict and the note they
 *  picked as proof. Option ids only. */
export type CheckClaimLab = {
  verdicts: Record<string, string>; proofs: Record<string, string>; wrong: string[];
};
/** A judgment of one criterion on one reply: the verdict and, for "met", the
 *  index of the reply sentence quoted as evidence (-1 = nothing to quote). */
export type Judgment = { verdict?: "met" | "not-met" | "not-observable"; quote?: number };

/** L2 "Vague or Clear?": the child's predicted clear request (picks only),
 *  the two checks they chose, and their judgments of R4 and R5. */
export type VagueClearLab = {
  rewrite: { action?: string; topic?: string };
  criteria: string[];
  judgments: Record<string, Record<string, Judgment>>;
  wrong: string[];
};
/** L2 "Two Asks That Clash": the clash named, every fix tried, each judged. */
export type ClashLab = {
  clash?: string; wrong: string[];
  runs: { fixId: string; verdict?: "met" | "not-met"; correct?: boolean }[];
};
/** L2 "Sharpen My Buddy" (owned): the judging in progress, until it is SAVED
 *  as a `judgment` fact on the server (8.4a, migration 024). Then the device
 *  keeps only the fact's id, and the judgments are read back from the server. */
export type SharpenLab = {
  testedRevision?: number; conversationId?: string; buddyTurnId?: string;
  judgments: Record<string, Judgment>; reason?: string; rolledBackTo?: number;
  judgmentFactId?: string;
  /** a save sent but not yet confirmed: its id, reused by "Try again" */
  pendingJudgmentId?: string;
};
/** L3 "Pack the Notes" (owned): the focus and a reason per picked sentence.
 *  The picks themselves are saved on the server as the card's sentence ids;
 *  the reasons stay on this device in the preview (migration 024). */
export type PackLab = { focus?: string; reasons: Record<string, string>; savedRevision?: number };
/** L3 "In the Notes or Not?" (owned): one fresh chat per question kind, and
 *  what the child marked in each reply, saved as a `marking` fact (8.4a). */
/** A reply to mark, OR a refusal kept as it is (⟲R2: "saved as refused",
 *  never forced): then there is nothing to mark and the question still counts. */
export type InOutRun = { conversationId?: string; buddyTurnId?: string; refusedActionId?: string; revision: number };
export type InOutLab = {
  runs: { covered?: InOutRun; missing?: InOutRun };
  /** the marking in progress; cleared once it is saved on the server */
  marks: { covered?: Record<string, string>; missing?: Record<string, string> };
  /** 8.4a: each question's `marking` fact id once saved (migration 024) */
  saved?: { covered?: string; missing?: string };
  /** a save sent but not yet confirmed: its id, reused by "Try again" */
  pending?: { covered?: string; missing?: string };
  wording?: string;
};
/** L3 "Two Notes Disagree" (prepared): the odd note found, every fix tried
 *  and judged, and the audit note. */
export type ConflictLab = {
  odd?: string; wrong: string[]; audit?: string;
  runs: { choice: string; verdict?: "yes" | "no"; correct?: boolean }[];
};
/** L4 Claim checker entry: what the child picked, and whether each part
 *  matched the curated key (prepared boards only). A wrong pick stays recorded. */
export type ClaimCheck = { claim?: number; verdict?: string; evidence: string[]; reason?: string; checked?: boolean; correct?: boolean };
/** The "claim-check" board (8.4a; L4 Check Three Replies, L5 Three Smooth
 *  Replies): per case, the hunch (if asked), the check, and how many checks
 *  came back wrong ("look again" first, the part named from the second). */
export type ClaimCaseLab = {
  hunch: Record<string, "fine" | "off">; checks: Record<string, ClaimCheck>; tries: Record<string, number>; wrong: string[];
  /** the cases the lesson set up, saved with the work so a recap needs no
   *  copy of the lesson's config */
  cases?: string[];
  /** a shuffled board's order, picked once and kept */
  order?: string[];
};
/** Every case the board was set up with is checked (recaps read this). */
export const claimBoardDone = (lab: Pick<ClaimCaseLab, "checks" | "cases">) =>
  !!lab.cases?.length && lab.cases.every((id) => lab.checks[id]?.correct);
/** L4 "Check Three Replies" (the claim-check board, R8-R10). */
export type CheckThreeLab = Pick<ClaimCaseLab, "checks" | "wrong" | "cases">;
/** L4 "The Wrong Proof" (prepared, R11): what is wrong, then the repair. */
export type WrongProofLab = { spotted?: string; repair: ClaimCheck; wrong: string[]; resubmitted?: boolean };
/** L4 "Check My Buddy" (owned): the run and the submitted check's id. The
 *  check itself lives on the server (submitted for teacher review). */
export type CheckMineLab = {
  conversationId?: string; buddyTurnId?: string; revision?: number; draft: ClaimCheck; submittedFactId?: string; noClaim?: boolean;
  /** a submit sent but not yet confirmed: its id, reused by "Try again" */
  pendingFactId?: string;
};
/** L5 "Three Smooth Replies" (the claim-check board with a hunch first: no
 *  right answer, kept apart from the evidence). */
export type TranscriptsLab = Pick<ClaimCaseLab, "hunch" | "checks" | "wrong" | "cases">;
/** L5 "The Missing Source" (prepared R15, R15b): open the named note, judge
 *  whether it is proof and why, then the claim against the real notes. */
export type CitationCase = { opened?: boolean; proof?: "yes" | "no"; why?: string; verdict?: string; evidence: string[]; checked?: boolean; correct?: boolean };
export type CitationLab = { cases: Record<string, CitationCase>; wrong: string[] };
/** The Missing Source's cases, in order (8.4a added R15c: the named note IS
 *  the proof). The board and the L5 recap both read this. */
export const MISSING_SOURCE_CASES = ["R15", "R15c", "R15b"] as const;
/** L5 "My Warning List" (owned): the two notes saved on the card revision
 *  (server facts); this device keeps only their ids. The check is OwnCheck's. */
export type ChecklistLab = {
  checklist: string[]; wording: string[]; wrong: string[]; savedRevision?: number; noteIds?: string[];
  /** the two note ids of a save sent but not yet confirmed, reused by "Try again" */
  pendingNoteIds?: string[];
};
/** L6 "Write the Rules" (owned): the card version the rules were saved as,
 *  and the one short chat run on it. The rules themselves are the card's. */
export type RuleCardLab = { savedRevision?: number; conversationId?: string; buddyTurnId?: string; revision?: number };
/** L6 "Wait or Keep Going?" (prepared R16): the clash spotted, the first
 *  verdict, and every repair tried with the child's verdict. Ids only. */
export type WaitOrGoLab = {
  clash?: string; firstVerdict?: "yes" | "no";
  runs: { repair: string; verdict?: "yes" | "no"; correct?: boolean }[];
  wrong: string[];
};
/** L6 "Test My Rules" (owned): ONE rule tested at a time, one question per
 *  screen (redesigned 2026-10-29: the first version put two scenarios and a
 *  whole rule table on one page). Each test: the rule, its chat (picked for
 *  the child), the prediction saved BEFORE the run (`case` fact), the
 *  two-turn conversation, and the judgement saved as a `test-run` fact. The
 *  device keeps ids and the test in progress. */
export type RuleTest = {
  rule: string; scenario: "learner-correct" | "learner-asks-help"; cardId: string;
  predict?: "met" | "violated"; caseFactId?: string;
  conversationId?: string; turnIds?: string[];
  outcome?: "met" | "violated" | "not-observable"; span?: string;
  pendingRunId?: string; testRunFactId?: string;
};
export type TestRulesLab = { tests: RuleTest[]; current?: RuleTest };
type Store = { [key: string]: unknown };

/** Scoped per student / room like saved quiz answers (lib/quizProgress.ts), so
 *  one child's practice record never shows for another on a shared device.
 *  Captured once at module load, the same discipline as the quiz key. */
const KEY: string = ((): string => {
  if (typeof window === "undefined") return "classlab.voice.v1";
  const stu = getStudentToken();
  if (stu) return `classlab.voice.v1:stu-${stu}`;
  const room = getRoomContext();
  if (room) return `classlab.voice.v1:room-${room}`;
  return "classlab.voice.v1";
})();
function readAll(): Store {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Store; } catch { return {}; }
}
export function readLab<T>(projectId: string, taskId: string, fallback: T): T {
  const v = readAll()[`${projectId}::${taskId}`];
  return v && typeof v === "object" ? ({ ...fallback, ...(v as object) } as T) : fallback;
}
export function writeLab<T>(projectId: string, taskId: string, value: T): void {
  try {
    const all = readAll();
    all[`${projectId}::${taskId}`] = value;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* private mode / quota: the board still works, it just won't survive a reload */ }
}
