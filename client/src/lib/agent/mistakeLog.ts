/**
 * The Mistake Log (Grades 6-8, Quiz Master): the child's list of what Quiz
 * Master got wrong, from M7 L1 to M8 L9 (redesign-quiz-master.md Part A).
 *
 * Pure TypeScript, unit-tested in node.
 *  - One entry = the AI's real output (verbatim), what was wrong, and a status:
 *    🤔 still happens · ✅ fixed (in which lesson) · 🛡️ caught (code detects it).
 *  - Added by the child with one tap. The output is copied from a reply the
 *    child's program actually received; the log never holds made-up text.
 *  - Stored per lesson (agentLab.mistakes) and shown merged across every Quiz
 *    Master lesson, so it reads as one log. M8 L9 reads it as "known mistakes".
 */

export type MistakeKind =
  | "wrong-answer"
  | "two-right"
  | "made-up-fact"
  | "broken-json"
  | "not-in-options"
  | "gives-answer-away"
  | "too-hard";

export type MistakeStatus = "still" | "fixed" | "caught";

export type MistakeEntry = {
  id: string;
  ts: number;
  /** The lesson (project id) the entry was logged in. */
  lessonId: string;
  taskId: string;
  /** The AI's real output, verbatim (trimmed to MAX_OUTPUT). */
  output: string;
  kind: MistakeKind;
  status: MistakeStatus;
  /** The lesson where the status last changed to fixed/caught. */
  statusLessonId?: string;
  /** Where the output came from: a recording, a dev fixture, or a live reply. */
  replySource: "recorded" | "fixture" | "live";
  /** A labelled example the child checked (the AI was right on their own run). */
  example?: boolean;
  /** The source sentence(s) that show the reply is wrong, as the child chose them. */
  bookSays?: string;
};

export const MAX_OUTPUT = 400;
export const MAX_ENTRIES = 200;

export const KIND_LABEL: Record<MistakeKind, string> = {
  "wrong-answer": "Wrong answer",
  "two-right": "Two right options",
  "made-up-fact": "Made-up fact",
  "broken-json": "Broken JSON",
  "not-in-options": "Answer not in the options",
  "gives-answer-away": "Gives the answer away",
  "too-hard": "Too hard",
};

export const STATUS_ICON: Record<MistakeStatus, string> = { still: "🤔", fixed: "✅", caught: "🛡️" };
export const STATUS_LABEL: Record<MistakeStatus, string> = { still: "Not fixed yet", fixed: "Fixed", caught: "Caught" };

/** How an output is stored: whitespace collapsed, trimmed to MAX_OUTPUT. */
export const normOutput = (s: string) => s.trim().replace(/\s+/g, " ").slice(0, MAX_OUTPUT);

/** Add an entry. The same output logged as the same kind is not added twice. */
export function addMistake(
  log: MistakeEntry[] | undefined,
  e: Omit<MistakeEntry, "id" | "ts" | "status" | "output"> & { output: string; ts?: number },
): MistakeEntry[] {
  const output = normOutput(e.output);
  const list = log ?? [];
  if (!output) return list;
  if (list.some((x) => x.kind === e.kind && x.output === output)) return list;
  const ts = e.ts ?? Date.now();
  const entry: MistakeEntry = {
    id: `m-${ts.toString(36)}-${list.length}`,
    ts,
    lessonId: e.lessonId,
    taskId: e.taskId,
    output,
    kind: e.kind,
    status: "still",
    replySource: e.replySource,
    ...(e.example ? { example: true } : {}),
    ...(e.bookSays ? { bookSays: e.bookSays.slice(0, MAX_OUTPUT) } : {}),
  };
  return [...list, entry].slice(-MAX_ENTRIES);
}

/** Change an entry's status, remembering the lesson that changed it. */
export function setMistakeStatus(log: MistakeEntry[] | undefined, id: string, status: MistakeStatus, lessonId: string): MistakeEntry[] {
  return (log ?? []).map((x) =>
    x.id !== id ? x : { ...x, status, statusLessonId: status === "still" ? undefined : lessonId });
}

/** True when this step has an entry, optionally of one of these kinds.
 *  For steps that "need an entry to pass". */
export function hasMistake(log: MistakeEntry[] | undefined, taskId: string, kinds?: MistakeKind[]): boolean {
  return (log ?? []).some((x) => x.taskId === taskId && (!kinds || kinds.includes(x.kind)));
}

/** One log across lessons, oldest first. Ids are unique per lesson, so the
 *  merge key is lesson + id. */
export function mergeLogs(perLesson: (MistakeEntry[] | undefined)[]): MistakeEntry[] {
  const seen = new Map<string, MistakeEntry>();
  for (const log of perLesson) for (const x of log ?? []) seen.set(`${x.lessonId}/${x.id}`, x);
  return [...seen.values()].sort((a, b) => a.ts - b.ts);
}

/** Union two copies of ONE lesson's log (server vs local): by id, the later
 *  status change wins only when it is the local copy (local is newer). */
export function unionLog(server: MistakeEntry[] | undefined, local: MistakeEntry[] | undefined): MistakeEntry[] | undefined {
  if (!server && !local) return undefined;
  const m = new Map<string, MistakeEntry>();
  for (const x of server ?? []) m.set(x.id, x);
  for (const x of local ?? []) m.set(x.id, x);
  return [...m.values()].sort((a, b) => a.ts - b.ts).slice(-MAX_ENTRIES);
}

export function statusLine(e: MistakeEntry, lessonTitle?: (id: string) => string | undefined): string {
  if (e.status === "still") return `${STATUS_ICON.still} ${STATUS_LABEL.still}`;
  const where = e.statusLessonId ? lessonTitle?.(e.statusLessonId) : undefined;
  return `${STATUS_ICON[e.status]} ${STATUS_LABEL[e.status]}${where ? ` in ${where}` : ""}`;
}
