/**
 * Plain-English lines for the teacher panel: what a child did on each Lesson 5 board ("Can I Make It Better?").
 * Pure functions over plain data (no React, no store), unit-tested. The board passes everything it tracks so far,
 * so the lines are always the FULL picture (the board part is replaced on each call). Labels are what the child
 * saw on the screen, never ids. Same rules as boardSummary.ts.
 */
import { answerLine } from "./boardSummary";

const q = (s: string) => `'${s}'`;
const times = (n: number) => (n === 1 ? "1 time" : `${n} times`);
const clamp = (s: string) => (s.length > 160 ? `${s.slice(0, 157)}...` : s);
const ok = (b: boolean) => (b ? "✓" : "✗");

/** A question with the labels tapped so far. `right`: the last tap was the right one. */
function pickLine(question: string, picks: string[], right: boolean): string | null {
  if (right) return answerLine(question, picks);
  if (!picks.length) return null;
  return `${question}: not right yet, tried ${picks.map(q).join(", ")}`;
}

/** Title for each board, the same on every call. */
export const M8L5_TITLES = {
  which: "Which example do we add?",
  before: "Before: test them",
  teach: "Teach it the missing kind",
  after: "After: test them again",
  fixed: "Is it fixed?",
} as const;

/** which: a drawing fooled it; A (already has one like it) or B (drawn the way that fooled it), then B's name. */
export function whichNote(d: { aTaps: number; pickedB: boolean; nameTries: string[]; nameRight: boolean }): string[] {
  const lines = ["Shown a drawing that fooled the AI, with examples A and B to add"];
  const picks = [...Array(d.aTaps).fill("A"), ...(d.pickedB ? ["B"] : [])];
  if (!picks.length) lines.push("Has not picked A or B yet");
  else {
    const l = pickLine("Which example do we add?", picks, d.pickedB);
    if (l) lines.push(l);
  }
  if (d.pickedB) {
    const l = pickLine("Does B need its right name too?", d.nameTries, d.nameRight);
    lines.push(l ?? "Asked: does B need its right name? Not answered yet");
  }
  if (d.nameRight) lines.push("Finished: B with its right name, Triangle");
  return lines.map(clamp);
}

export type BeforeRow = { label: string; truth: string; said: string; marks: string[]; done: boolean };
/** before: the child picks 3 drawings, runs each, and marks the AI's answer Right or Wrong. */
export function beforeNote(d: { picked: string[]; testTries: number; rows: BeforeRow[]; finished: boolean }): string[] {
  const lines: string[] = [];
  lines.push(d.picked.length ? `Picked ${d.picked.length} of 3 drawings to run again: ${d.picked.join(", ")}` : "Has not picked drawings yet");
  if (d.testTries) lines.push(`Pressed Test ${times(d.testTries)} before the 3 picks had the one that fooled it and a circle`);
  for (const r of d.rows) {
    const head = `${r.label} (really a ${r.truth}): before Teach the AI said ${r.said}`;
    if (!r.marks.length) lines.push(`${head}; not marked yet`);
    else if (r.done) lines.push(`${head}. ${answerLine("Marked", r.marks)}`);
    else lines.push(`${head}. Marked ${r.marks.map(q).join(", ")} so far, not right yet`);
  }
  if (d.finished) lines.push("Finished: all three marked, before answers saved");
  return lines.map(clamp);
}

/** teach: draw a new one of the missing kind, name it, check the name, press Teach. */
export function teachNote(d: {
  shape: string; drawn: boolean; drawRejects: number; nameTries: string[]; nameRight: boolean;
  fitTries: string[]; fitRight: boolean; taught: boolean; examples: number;
}): string[] {
  const lines = [d.drawn
    ? `Drew a new ${d.shape}${d.drawRejects ? ` (Done tapped ${times(d.drawRejects)} before the drawing was accepted)` : ""}`
    : `Drawing a new ${d.shape}, drawn the way the one that fooled it is${d.drawRejects ? `; Done tapped ${times(d.drawRejects)}, drawing not accepted yet` : ""}`];
  if (d.drawn) {
    const n = pickLine("Name for the new drawing", d.nameTries, d.nameRight);
    if (n) lines.push(n);
    if (d.nameRight) {
      const f = pickLine("Does the name fit?", d.fitTries, d.fitRight);
      if (f) lines.push(f);
    }
  }
  if (d.taught) lines.push(`Pressed Teach: the AI now has ${d.examples} examples (one more ${d.shape}). Finished`);
  else if (d.fitRight) lines.push("Name checked, has not pressed Teach yet");
  return lines.map(clamp);
}

export type AfterRow = { label: string; truth: string; before: string; guess: "same" | "changed" | null; after: string | null; marks: string[]; done: boolean };
/** after: the same drawings again; the child guesses same or changed, sees the answer, marks it. */
export function afterNote(d: { usedClassExample: boolean; rows: AfterRow[]; finished: boolean }): string[] {
  const lines = [d.usedClassExample ? "Tested the same drawings after Teach (the AI used the class example, not their own)" : "Tested the same drawings after Teach"];
  for (const r of d.rows) {
    let s = `${r.label} (really a ${r.truth}): before ${r.before}`;
    if (r.guess) {
      const changed = r.after != null ? r.after !== r.before : null;
      s += `, guessed ${r.guess}${changed == null ? "" : ` ${ok((r.guess === "changed") === changed)}`}`;
    }
    if (r.after != null) s += `, after Teach ${r.after} (${r.after !== r.before ? "changed" : "same"}, ${r.after === r.truth ? "right" : "wrong"})`;
    if (r.marks.length) s += r.done ? `, marked ${r.marks.map(q).join(" then ")}` : `, marked ${r.marks.map(q).join(", ")} so far`;
    else if (r.after != null) s += ", not marked yet";
    lines.push(s);
  }
  if (d.finished) lines.push("Finished: all three tested before and after Teach");
  return lines.map(clamp);
}

export type FixedRow = { label: string; truth: string; before: string; after: string; tries: string[]; done: boolean };
/** is-it-fixed: sort four before/afters (got better, got worse ...), then answer "right on every drawing?". */
export function fixedNote(d: { started: boolean; rows: FixedRow[]; claimTries: string[]; closed: boolean }): string[] {
  const lines = [d.started ? "Heard the claim: it's fixed, right on every drawing. Is it?" : "Heard the claim: it's fixed, right on every drawing. Has not started checking"];
  for (const r of d.rows) {
    if (!r.tries.length && !r.done) continue;
    const mk = `before ${r.before} ${ok(r.before === r.truth)}, after ${r.after} ${ok(r.after === r.truth)}`;
    const s = pickLine(`${r.label} (${mk})`, r.tries, r.done);
    if (s) lines.push(s);
  }
  const c = pickLine("Is it right on every drawing now?", d.claimTries, d.closed);
  if (c) lines.push(c);
  if (d.closed) lines.push("Finished: saw that changed is not always better");
  return lines.map(clamp);
}
