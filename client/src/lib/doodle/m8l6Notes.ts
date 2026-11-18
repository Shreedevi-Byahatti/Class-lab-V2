/**
 * Plain-English lines for the teacher panel: what a child did on each Lesson 6 board ("Can an Example Mislead It?").
 * Pure functions over plain data (no React, no store), unit-tested. The board passes everything it tracks so far, so the
 * lines are always the FULL picture (the board part is replaced on each call). Labels are what the child saw on the
 * screen, never ids. Same rules as boardSummary.ts. The yard steps (count-it, count-again) write their own record
 * (yard.ts yardLines): the asks, the marks, before vs after.
 */
import { answerLine } from "./boardSummary";

const q = (s: string) => `'${s}'`;
const times = (n: number) => (n === 1 ? "1 time" : `${n} times`);
const clamp = (s: string) => (s.length > 160 ? `${s.slice(0, 157)}...` : s);

function pickLine(question: string, picks: string[], right: boolean): string | null {
  if (right) return answerLine(question, picks);
  if (!picks.length) return null;
  return `${question}: not right yet, tried ${picks.map(q).join(", ")}`;
}

/** Title for each board, the same on every call. */
export const M8L6_TITLES = {
  whichWrong: "Which one teaches it wrong?",
  findIt: "Find the wrong name",
  predict: "Which drawings will it flip?",
  fix: "Fix the name, Teach again",
  whatWentWrong: "What is still wrong?",
} as const;

/** which-wrong: a wobbly circle named Circle (A) and a neat triangle named Circle (B). The wrong name is B's. */
export function whichWrongNote(d: { picks: string[]; right: boolean }): string[] {
  const lines = ["Shown A, a wobbly circle named Circle, and B, a neat triangle named Circle"];
  if (!d.picks.length) lines.push("Has not tapped one yet");
  else {
    const l = pickLine("Which one teaches it wrong?", d.picks, d.right);
    if (l) lines.push(l);
  }
  if (d.right) lines.push("Finished: checked the name, not the neatness");
  return lines.map(clamp);
}

/** find-it: seven examples in a row, each with its name; tap the one whose drawing and name do not agree. */
export function findItNote(d: { picks: string[]; right: boolean }): string[] {
  const lines = ["Looked at the practice picture AI's 7 examples, each with its name"];
  if (!d.picks.length) lines.push("Has not tapped one yet");
  else {
    const l = pickLine("Which example's drawing and name do not agree?", d.picks, d.right);
    if (l) lines.push(l);
  }
  if (d.right) lines.push("Finished: found the triangle named Circle");
  return lines.map(clamp);
}

export type PredictRow = { label: string; guessedFlip: boolean; says: string | null; viaWrong: boolean | null };
/** predict-flip: three new triangles; the child locks a guess (which will say Circle, or none), then all three run. */
export function predictNote(d: { locked: boolean; rows: PredictRow[]; guessed: number; flipped: number | null; none: boolean }): string[] {
  if (!d.locked) {
    const picked = d.rows.filter((r) => r.guessedFlip).map((r) => r.label);
    return [picked.length ? `Choosing which new triangles the wrong name will flip: ${picked.join(", ")} so far` : d.none ? "Chose: none will flip, has not locked the guess yet" : "Has not chosen which new triangles the wrong name will flip yet"].map(clamp);
  }
  const lines = [d.guessed === 0 ? "Locked a guess before the run: none will flip" : `Locked a guess before the run: ${d.rows.filter((r) => r.guessedFlip).map((r) => r.label).join(", ")} will say Circle`];
  for (const r of d.rows) {
    if (r.says == null) continue;
    lines.push(`${r.label} (really a triangle): says ${r.says}${r.viaWrong ? ", its most alike example was the wrong one" : ""}; guessed ${r.guessedFlip ? "flip" : "stay"} ${r.guessedFlip === (r.says === "Circle") ? "✓" : "✗"}`);
  }
  if (d.flipped != null) lines.push(`Finished: guessed ${d.guessed}, ${d.flipped} flipped`);
  return lines.map(clamp);
}

/** fix-name: tap the right name for the wrong example (the drawing stays), press Teach again, the same three run. */
export function fixNote(d: { nameTries: string[]; renamed: boolean; teachFirst: number; taught: boolean; rows: { label: string; says: string }[] }): string[] {
  const lines: string[] = [];
  const n = pickLine("Name for the triangle named Circle", d.nameTries, d.renamed);
  lines.push(n ?? "Has not renamed the wrong example yet");
  if (d.teachFirst) lines.push(`Pressed Teach again ${times(d.teachFirst)} before fixing the name`);
  if (d.renamed && !d.taught) lines.push("Renamed it Triangle (the drawing stayed), has not pressed Teach again yet");
  if (d.taught) {
    lines.push("Renamed it Triangle (the drawing stayed), then pressed Teach again");
    if (d.rows.length) lines.push(`Ran the same three again: ${d.rows.map((r) => `${r.label}: ${r.says}`).join(", ")}`);
    lines.push("Finished: fixed the name, taught again, none flipped");
  }
  return lines.map(clamp);
}

/** what-went-wrong: a classmate redrew the triangle neater but kept the name Circle; what is still wrong? */
export function whatWentWrongNote(d: { picks: string[]; right: boolean }): string[] {
  const lines = ["Saw a classmate's fix: the triangle redrawn neater, still named Circle, and the AI still says Circle"];
  const l = pickLine("What is still wrong?", d.picks, d.right);
  lines.push(l ?? "Has not tapped an answer yet");
  if (d.right) lines.push("Finished: the name is still wrong, so a neater drawing did not fix it");
  return lines.map(clamp);
}
