/**
 * Plain-English lines for the teacher panel: what a child did on each Teach the Machine Lesson 3 board
 * (components/concepts/DoodleM8L3Activities). Pure functions over plain data (no React, no store), so they
 * can be unit-tested and can never throw into the child's UI. Each returns the board's FULL picture so far;
 * the board passes it to boardNote(title, facts), which replaces that board's part.
 *
 * Rules (as boardSummary.ts): the labels the child saw, never ids; US English; no em dashes; short facts.
 */
import { answerLine } from "./boardSummary";

const q = (s: string) => `'${s}'`;
export const ordinal =(n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 >= 11 && n % 100 <= 13 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
const tries = (n: number) => `${n} wrong ${n === 1 ? "try" : "tries"}`;
/** A button label without its picture ("⭕ Circle" -> "Circle"). */
export const plainLabel = (s: string): string => s.replace(/^[^A-Za-z0-9]+/, "").trim();

/** One question: solved reads as boardSummary's answerLine; still open lists the wrong tries so far. */
export function tryLine(question: string, picks: string[], solved: boolean): string {
  if (solved) return answerLine(question, picks);
  if (!picks.length) return `${question}: not answered yet`;
  return `${question}: not right yet (tried ${picks.map(q).join(", ")})`;
}

/** m8l3-compare: ask the practice picture AI about two new drawings and watch it compare. */
export function compareLines(d: { total: number; rounds: { shown: string; said: string | null; nearest: string | null }[]; finished: boolean }): string[] {
  const lines = [`Asked the picture AI about ${d.rounds.length} of ${d.total} new drawings`];
  d.rounds.forEach((r, i) => lines.push(`Drawing ${i + 1} (${r.shown}): ${r.said === null ? "asked, still comparing" : `it said ${r.said}${r.nearest ? `, the most alike example was ${r.nearest}` : ""}`}`));
  if (!d.finished && d.rounds.length && d.rounds.length < d.total && d.rounds[d.rounds.length - 1].said !== null) lines.push(`Drawing ${d.rounds.length + 1}: not asked yet`);
  if (d.finished) lines.push("Finished: it said the name of the most alike example each time");
  return lines;
}

/** m8l3-finds-itself: test one of the AI's own examples, then count: testing added none. */
export function findsItselfLines(d: {
  owner: "their own" | "the practice";
  examples: number;
  picked: { position: number; name: string } | null;
  said: string | null;
  sameDrawing: boolean;
  counting: boolean;
  countPicks: string[];
  finished: boolean;
}): string[] {
  const lines = [`Testing ${d.owner} picture AI (${d.examples} examples)`];
  if (!d.picked) { lines.push("Has not tapped an example to test yet"); return lines; }
  lines.push(`Tapped the ${ordinal(d.picked.position)} example, named ${d.picked.name}`);
  lines.push(d.said === null ? "Waiting for it to compare" : `It said ${d.said}${d.sameDrawing ? ", and found the very same drawing" : ""}`);
  if (d.counting || d.countPicks.length) lines.push(tryLine(`After testing, how many examples does it have? (it still has ${d.examples})`, d.countPicks, d.finished));
  if (d.finished) lines.push("Finished: testing did not add an example");
  return lines;
}

/** m8l3-fair-sort: taught with, or new to try? One drawing a round. */
export function fairSortLines(d: { rounds: { letter: string; picks: string[]; solved: boolean }[]; finished: boolean }): string[] {
  const sorted = d.rounds.filter((r) => r.solved).length;
  const lines = [`Sorted ${sorted} of ${d.rounds.length} drawings`];
  d.rounds.filter((r) => r.solved || r.picks.length).forEach((r) => lines.push(tryLine(`Drawing ${r.letter}, taught with or new to try`, r.picks, r.solved)));
  if (d.finished) lines.push("Finished: only a new drawing makes a fair test");
  return lines;
}

/** m8l3-fair-sort: fold one RoundChoice onTry event into the per-round picks (labels as on the boxes). */
export type SortState = { picks: Record<string, string[]>; solved: string[] };
export function addSortTry(s: SortState, boxLabels: Record<string, string>, t: { round: string; box: string; right: boolean }): SortState {
  return {
    picks: { ...s.picks, [t.round]: [...(s.picks[t.round] ?? []), boxLabels[t.box] ?? t.box] },
    solved: t.right && !s.solved.includes(t.round) ? [...s.solved, t.round] : s.solved,
  };
}

/** m8l3-habit: think, ask, check, twice. */
export type HabitRound = { thought: string | null; said: string | null; checkWrong: string[]; checked: string | null };
export function habitLines(d: { rounds: HabitRound[]; total: number; finished: boolean }): string[] {
  const lines: string[] = [];
  d.rounds.forEach((r, i) => {
    const parts = [r.thought ? `thought ${r.thought}` : "has not guessed yet"];
    if (r.said) {
      parts.push(`it said ${r.said}`);
      if (r.thought && r.thought !== "Not sure" && r.thought !== r.said) parts.push("thought differed, kept it");
      if (r.checked) parts.push(r.checkWrong.length ? `checked ${r.checked} after ${tries(r.checkWrong.length)}: ${r.checkWrong.map(q).join(", ")}` : `checked ${r.checked} on the first try`);
      else parts.push(r.checkWrong.length ? `check not right yet (tried ${r.checkWrong.map(q).join(", ")})` : "not checked yet");
    }
    lines.push(`Test ${i + 1}: ${parts.join(", ")}`);
  });
  if (d.finished) lines.push("Finished both tests of the habit");
  return lines;
}

/** m8l3-friend: which of the friend's three tests were fair? */
export function friendLines(d: {
  tests: { said: string; picks: string[]; solved: boolean }[];
  countPicks: string[];
  countStarted: boolean;
  counted: boolean;
}): string[] {
  const lines = d.tests.map((t, i) => tryLine(`Test ${i + 1}, it said ${t.said}, is it one of its examples`, t.picks, t.solved));
  if (d.countStarted) lines.push(tryLine("How many fair tests did the friend do? (only 1)", d.countPicks, d.counted));
  if (d.counted) lines.push("Finished: only 1 of the 3 tests was fair");
  return lines;
}

/** m8l3-test-mine: two fair tests of their own picture AI with the habit. */
export type MineTest = { drawn: boolean; thought: string | null; said: string | null; check: string | null; checkWrong: string[]; really: string | null; reallyWrong: string[] };
export const freshMineTest = (): MineTest => ({ drawn: false, thought: null, said: null, check: null, checkWrong: [], really: null, reallyWrong: [] });
function mineLine(n: number, t: MineTest): string {
  const parts: string[] = [];
  if (!t.thought) parts.push(t.drawn ? "drew it, has not guessed yet" : "drawing it");
  else {
    parts.push(`thought ${t.thought}`);
    if (!t.said) parts.push("waiting for its answer");
    else {
      parts.push(`it said ${t.said}`);
      if (t.check) parts.push(t.checkWrong.length ? `checked ${t.check} after ${tries(t.checkWrong.length)}: ${t.checkWrong.map(q).join(", ")}` : `checked ${t.check}`);
      else parts.push(t.checkWrong.length ? `check not right yet (tried ${t.checkWrong.map(q).join(", ")})` : "not checked yet");
      if (t.check === "Does not fit") {
        const w = t.reallyWrong.length ? ` (${tries(t.reallyWrong.length)}: ${t.reallyWrong.map(q).join(", ")})` : "";
        parts.push(t.really ? `really ${t.really}${w}` : `has not said what it really is yet${w}`);
      }
    }
  }
  return `Test ${n}: ${parts.join(", ")}`;
}
export function testMineLines(d: { owner: "their own" | "the practice"; tests: MineTest[]; current: MineTest | null; total: number }): string[] {
  const lines = [d.owner === "their own" ? "Testing their own picture AI with new drawings" : "Testing the practice picture AI (no picture AI of their own on this device)"];
  d.tests.forEach((t, i) => lines.push(mineLine(i + 1, t)));
  if (d.current && d.tests.length < d.total) lines.push(mineLine(d.tests.length + 1, d.current));
  if (d.tests.length >= d.total) lines.push(`Finished: ${d.total} fair tests done`);
  return lines;
}
