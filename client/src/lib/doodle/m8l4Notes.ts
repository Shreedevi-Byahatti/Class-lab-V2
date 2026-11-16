/**
 * Plain-English teacher lines for Teach the Machine Lesson 4's boards (DoodleM8L4Activities). Pure functions over
 * plain data (no React, no store), unit-tested. Each returns the board's FULL picture so far (the board's part is
 * replaced on every call), so a stuck child is visible live. Same rules as boardSummary.ts: the labels the child saw,
 * never ids; US English; no em dashes; short facts.
 */
import type { BoardNote } from "./noteBoardPart";

const q = (s: string) => `'${s}'`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Call a board's note without ever letting the summary (or the note) throw into the child's UI. */
export function safeNote(note: BoardNote | undefined, title: string, build: () => string[]): void {
  try { note?.(title, build()); } catch { /* the teacher note is best effort */ }
}

/** A question where the child may have tapped wrong labels first; right is null while still stuck. */
export function triesLine(question: string, wrong: string[], right: string | null): string {
  const w = wrong.length ? `${plural(wrong.length, "wrong try", "wrong tries")}: ${wrong.map(q).join(", ")}` : "";
  if (right === null) return wrong.length ? `${question}: not right yet (${w})` : `${question}: not answered yet`;
  return wrong.length ? `${question}: ${right} (right after ${w})` : `${question}: ${right} (right on the first try)`;
}

/** m8l4-box: predict "alike in its box?" for each drawing, then ask the AI about the tall and thin one. */
export function boxNote(d: { rounds: { label: string; guessedSame: boolean; same: boolean }[]; total: number; tallSaid: string | null }): string[] {
  const lines = d.rounds.map((r) => `${r.label}: guessed ${r.guessedSame ? "Alike" : "Different"} in its box, it was ${r.same ? "alike" : "different"} ${r.guessedSame === r.same ? "✓" : "✗"}`);
  if (!d.rounds.length) lines.push("Has not guessed yet");
  if (d.tallSaid) lines.push(`Asked the AI about the tall and thin one: it said ${d.tallSaid}. Finished`);
  else if (d.rounds.length >= d.total) lines.push("Has not asked the AI about the tall and thin one yet");
  return lines;
}

/** m8l4-why: run Lesson 1's turned drawing again, then say whether the answer fits. */
export function whyNote(d: { guess: string | null; said: string | null; wrongFits: string[]; fit: string | null; nearest: string | null }): string[] {
  const lines = [d.guess ? `Guessed: ${d.guess}` : "Has not guessed yet"];
  if (d.said) lines.push(`Ran Lesson 1's drawing again: the AI said ${d.said}`);
  else if (d.guess) lines.push("Has not run it yet");
  if (d.said) lines.push(triesLine("Does the answer fit the drawing?", d.wrongFits, d.fit));
  if (d.fit) lines.push(`Finished. Reason shown: its most alike example is named ${d.nearest ?? d.said}`);
  return lines;
}

export type FoolTry = { shape: string; thought: string; said: string; fooled: boolean; practice: boolean };

/** m8l4-fool-it: design a drawing to fool the picture AI. Up to 3 honest tries. */
export function foolNote(d: { tries: FoolTry[]; maxTries: number; stage: string; wrongChecks: string[]; finished: boolean }): string[] {
  const lines = d.tries.map((t, i) => `Try ${i + 1}${t.practice ? " (practice AI)" : ""}: drew a ${t.shape}, thought ${t.thought}, the AI said ${t.said}, ${t.fooled ? "fooled it ✓" : "not fooled"}`);
  if (!d.finished) lines.push(`Now: ${d.stage}`);
  if (d.wrongChecks.length) lines.push(`Said the answer ${d.wrongChecks.map(q).join(", ")} before it fit`);
  if (d.finished) lines.push(d.tries.some((t) => t.fooled) ? "Finished: fooled it, drawing saved for Lesson 5" : `Finished: not fooled in ${plural(d.maxTries, "try", "tries")}, an honest result`);
  return lines;
}

/** m8l4-same: run the earlier tests again and compare with before. */
export function sameNote(d: { guess: string | null; items: { label: string; before: string; now: string | null }[] }): string[] {
  const lines = [d.guess ? `Guessed: ${d.guess}` : "Has not guessed yet"];
  d.items.forEach((it) => { if (it.now) lines.push(`${it.label}: before ${it.before}, now ${it.now} ${it.now === it.before ? "(same)" : "(changed)"}`); });
  const ran = d.items.filter((i) => i.now).length;
  if (d.items.length && ran === d.items.length) lines.push(d.items.every((i) => i.now === i.before) ? "Finished: every answer was the same as before" : "Finished: some answers changed");
  else if (d.guess) lines.push(`Ran ${ran} of ${d.items.length} so far`);
  return lines;
}
