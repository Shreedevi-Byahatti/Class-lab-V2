// What a child did that otherwise lives only on their screen, saved for the
// teacher's live view (docs/teacher-preview/PLAN.md, batch 5). Nothing in the
// child's app reads these back: they only ride along in the saved project row.
// Small by design: every save sends the whole row, so each record is capped.

/** One code step's runs: how many, and the last one. */
export type CodeRunRecord = {
  n: number;
  at: number;
  /** true = passed the step's check; false = an error or the check said not yet;
   *  null = it ran and the step has no check */
  ok: boolean | null;
  /** the last lines of what it printed */
  out?: string;
  /** the error's last line (a traceback's "NameError: …") */
  error?: string;
  /** why the check said "not yet", in the lesson's own words */
  note?: string;
};

/** A board the child finished: what they picked, in plain words. */
export type BoardRecord = { at: number; lines: string[] };

const OUT_MAX = 600;
const LINE_MAX = 160;
const LINES_MAX = 12;

const cut = (s: string | undefined, max: number) =>
  s == null ? undefined : s.length > max ? `${s.slice(0, max - 1)}…` : s;

/** Keep a run record small: the TAIL of the output (the end is what the child
 *  saw last), one error line, one note. */
export function clampCodeRun(r: CodeRunRecord): CodeRunRecord {
  const out = r.out && r.out.length > OUT_MAX ? `…${r.out.slice(-(OUT_MAX - 1))}` : r.out;
  return { n: r.n, at: r.at, ok: r.ok, out: out || undefined, error: cut(r.error, LINE_MAX), note: cut(r.note, LINE_MAX * 2) };
}

/** Keep a board record small: at most 12 lines of 160 characters. */
export function clampBoard(b: BoardRecord): BoardRecord {
  return { at: b.at, lines: b.lines.filter((l) => l && l.trim()).slice(0, LINES_MAX).map((l) => cut(l.trim(), LINE_MAX)!) };
}

/** The last line of a Python traceback ("NameError: name 'x' is not defined"). */
export function errorLine(traceback: string | undefined | null): string | undefined {
  const lines = (traceback ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return lines[lines.length - 1];
}

/** Two copies of these maps (this device, the server): per key, the later record wins. */
export function mergeLatest<T extends { at: number }>(a?: Record<string, T> | null, b?: Record<string, T> | null): Record<string, T> {
  const out: Record<string, T> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) if (!out[k] || (v?.at ?? 0) > (out[k]?.at ?? 0)) out[k] = v;
  return out;
}
