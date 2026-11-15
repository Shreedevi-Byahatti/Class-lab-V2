/**
 * Teacher-panel facts for Teach the Machine Lesson 1's four boards (components/concepts/DoodleM8L1Activities).
 * Pure: plain data in, short plain-English lines out (rules in lib/doodle/boardSummary). Each board calls
 * boardNote(title, lines) after every tap with its FULL picture so far, so a stuck child shows live.
 *
 * The two template boards feed matchTry / sortTry from the templates' onTry callbacks.
 */
import { answerLine } from "./boardSummary";

const q = (s: string) => `'${s}'`;
const MAX_WRONG_LINES = 3;

/** One check tap: the button's label; ok null = "Not sure" (never marked right or wrong). */
export type Try = { label: string; ok: boolean | null };
export const triesPhrase = (tries: Try[]) => tries.map((t) => `${q(t.label)}${t.ok === null ? "" : t.ok ? " ✓" : " ✗"}`).join(", ");

/* ── m8l1-make-examples: MatchLinks ───────────────────────────────────── */
export type MatchState = { linked: Record<string, string>; wrong: { l: string; r: string }[] };
export const newMatchState = (): MatchState => ({ linked: {}, wrong: [] });

/** One pair the child tried (MatchLinks' onTry), right or wrong. */
export function matchTry(s: MatchState, t: { left: string; right: string; ok: boolean }): MatchState {
  return t.ok ? { ...s, linked: { ...s.linked, [t.left]: t.right } } : { ...s, wrong: [...s.wrong, { l: t.left, r: t.right }] };
}

export function matchNote(s: MatchState, total: number, leftLabel: (id: string) => string, rightLabel: (id: string) => string): string[] {
  const joined = Object.entries(s.linked);
  const lines = [joined.length ? `Matched ${joined.length} of ${total}: ${joined.map(([l, r]) => `${leftLabel(l)} with ${rightLabel(r)}`).join(", ")}` : `Matched 0 of ${total} so far`];
  s.wrong.slice(0, MAX_WRONG_LINES).forEach((w, i) => lines.push(`Wrong try ${i + 1}: put the name ${rightLabel(w.r)} on the ${leftLabel(w.l)}`));
  if (s.wrong.length > MAX_WRONG_LINES) lines.push(`${s.wrong.length - MAX_WRONG_LINES} more wrong tries`);
  if (joined.length === total) lines.push("Finished: every drawing has its right name");
  return lines;
}

/* ── m8l1-steps-or-examples: RoundChoice ──────────────────────────────── */
export type SortState = { count: number; picks: Record<string, string[]> };
export const newSortState = (): SortState => ({ count: 0, picks: {} });

/** One box the child tapped (RoundChoice's onTry), right or wrong. */
export function sortTry(s: SortState, t: { round: string; box: string; right: boolean }, boxLabel: (id: string) => string): SortState {
  return { count: s.count + (t.right ? 1 : 0), picks: { ...s.picks, [t.round]: [...(s.picks[t.round] ?? []), boxLabel(t.box)] } };
}

export function sortNote(s: SortState, items: { id: string; label: string }[]): string[] {
  const n = items.length;
  const lines: string[] = [];
  if (s.count < n) lines.push(`Sorted ${s.count} of ${n}`);
  for (let i = 0; i < s.count; i++) lines.push(answerLine(items[i].label, s.picks[items[i].id] ?? []));
  const stuck = s.count < n ? s.picks[items[s.count].id] ?? [] : [];
  if (stuck.length) lines.push(`${items[s.count].label}: not sorted yet, wrong tries: ${stuck.map(q).join(", ")}`);
  if (s.count === n) lines.push(`Finished: all ${n} sorted`);
  return lines;
}

/* ── m8l1-ask: ask the picture AI, then check ─────────────────────────── */
export type AskItem = { label: string; guess: string | null; said: string; tries: Try[]; right: boolean };

export function askNote(items: AskItem[], total: number): string[] {
  const lines = items.map((it) => {
    if (!it.guess) return `${it.label}: put in the picture AI, no guess yet`;
    const head = `${it.label}: guessed ${it.guess}, the AI said ${it.said}`;
    if (!it.tries.length) return `${head}. Not checked yet`;
    return `${head}. Checked: ${triesPhrase(it.tries)}${it.right ? "" : " (not right yet)"}`;
  });
  if (items.length === total && items.every((i) => i.right)) lines.push(`Finished: checked all ${total} drawings`);
  return lines;
}

/* ── m8l1-check-answers: find the wrong answer, then decide ───────────── */
export type CheckItem = { label: string; said: string; checks: Try[]; checkedRight: boolean; needsFix: boolean; nameTries: string[]; fixed: string | null };

export function checkAnswersNote(items: CheckItem[], total: number): string[] {
  const lines = items.map((it) => {
    let line = `${it.label}: the AI said ${it.said}. Checked: ${triesPhrase(it.checks)}`;
    if (it.checkedRight && !it.needsFix) line += " (it fit)";
    if (it.needsFix) {
      const wrongNames = it.fixed ? it.nameTries.slice(0, -1) : it.nameTries;
      line += it.fixed ? `. Gave it the name ${it.fixed}` : ". Choosing its name";
      if (wrongNames.length) line += ` (wrong names tried: ${wrongNames.map(q).join(", ")})`;
    }
    return line;
  });
  if (items.length === total && items.every((i) => i.checkedRight && (!i.needsFix || i.fixed))) lines.push(`Finished: checked all ${total} drawings`);
  return lines;
}
