/**
 * AI02 N01 "Meet the guessing machine" (ai02-n01-guessing-machine): the lesson's drawings and the REAL answers
 * of its two machines. Pure, so ai02n01.test.ts pins every answer the lesson shows.
 *
 *   the rule machine     follows a card a person wrote: "Circle means Go. Triangle means Stop." It cannot see
 *                        a drawing: a PERSON tells it the drawing's name, and every screen shows that person
 *                        (Suneet 2026-12-08, after the playtest: a rule machine that seemed to see shapes taught
 *                        "rules are always right"). Nobody tells it? It cannot answer. A new example never changes it.
 *   the learned machine  the prepared picture AI (doodle-l1-teacher, six examples, k = 1): it finds its most
 *                        alike example and says that example's name. Adding one example makes a NEW machine in
 *                        memory only; nothing is saved (N01 saves nothing of the child's, Suneet 2026-12-08).
 */
import { rasterize, type Doodle } from "../trainer/raster";
import { makeExample } from "../trainer/engine";
import { packCardRef } from "./liveMatch";
import { CHECK_DRAWINGS } from "./m8l1Activities";
import { askAI, practicePictureAI, type PictureAI, type Shape } from "./m8l3Activities";

export const N01_LESSON = "ai02-n01-guessing-machine";
export const N01_PACK = "ai02-n01";
/** The deck's test drawing: a triangle on its side (practice-triangle-4 turned left). */
export const TEST_REF = `${N01_PACK}/n01-test`;
/** The two examples a child may add, both named Triangle: 1 stands up (does not help), 2 lies on its side like
 *  the test drawing (helps). The pick matters: the board shows what each one really does. */
export const OPTION_REFS = [`${N01_PACK}/n01-upright`, `${N01_PACK}/n01-side`] as const;
export type Option = 1 | 2;
export const OPTION_LOOK: Record<Option, string> = { 1: "standing up", 2: "on its side" };
/** "a new drawing" on the lesson's opening question (not one the child can add) */
export const NEW_REF = `${N01_PACK}/n01-new`;

export const doodleOfRef = (ref: string): Doodle => {
  const c = packCardRef(ref);
  if (!c) throw new Error(`missing pack card ${ref}`);
  return c.doodle;
};

/* ── the rule machine ─────────────────────────────────────────────── */
export type Signal = "go" | "stop";
export const RULE_LINES: [Shape, Signal][] = [["circle", "go"], ["triangle", "stop"]];
export const SIGNAL_NAME: Record<Signal, string> = { go: "Go", stop: "Stop" };
/** What the rule machine says when a person tells it the drawing's name: exactly what the card says. Nobody told
 *  it (null)? It cannot answer: null. It never looks at the drawing itself. */
export function ruleMachine(told: Shape): Signal;
export function ruleMachine(told: Shape | null): Signal | null;
export function ruleMachine(told: Shape | null): Signal | null { return told ? RULE_LINES.find(([s]) => s === told)![1] : null; }

/* ── the learned machine ─────────────────────────────────────────── */
/** The learned machine as the class first meets it: the six examples. */
export const learnedMachine = (): PictureAI => practicePictureAI();
/** The learned machine with the child's added examples (in the order added), each named Triangle, in this page only. */
export function learnedWith(added: readonly Option[]): PictureAI {
  const p = learnedMachine();
  return { ...p, examples: [...p.examples, ...added.map((o) => {
    const ref = OPTION_REFS[o - 1];
    const id = ref.split("/")[1];
    return { id, name: "triangle" as const, packRef: ref, ex: makeExample(id, "triangle", rasterize(doodleOfRef(ref)), "draw") };
  })] };
}
/** Ask a learned machine about a pack drawing: its answer and the example it found most alike. */
export function askRef(ai: PictureAI, ref: string): { says: Shape; nearestId: string } {
  const r = askAI(ai, rasterize(doodleOfRef(ref)));
  if (!r) throw new Error("the learned machine has no examples");
  return { says: r.says, nearestId: r.nearestId };
}

/** Both machines asked about the test drawing, before and after the LAST added example. The rule machine is told
 *  the drawing's name by a person both times; the learned machine is told nothing. */
export type BothRuns = {
  rule: { before: Signal; after: Signal };
  learned: { before: Shape; after: Shape; nearestBefore: string; nearestAfter: string };
};
export function askBoth(added: readonly Option[]): BothRuns {
  const told = (packCardRef(TEST_REF)!.classId as Shape);
  const b = askRef(learnedWith(added.slice(0, -1)), TEST_REF);
  const a = askRef(learnedWith(added), TEST_REF);
  return {
    // the card did not change, so neither did its answer
    rule: { before: ruleMachine(told), after: ruleMachine(told) },
    learned: { before: b.says, after: a.says, nearestBefore: b.nearestId, nearestAfter: a.nearestId },
  };
}
/** Does this one example, on its own, change the learned machine's answer to the test drawing? */
export const helps = (o: Option): boolean => askRef(learnedWith([o]), TEST_REF).says !== askRef(learnedMachine(), TEST_REF).says;

/* ── step 10: find the wrong answer, with drawings this lesson has not shown ─── */
export const N01_CHECK_DRAWINGS: { id: string; truth: Shape; doodle: Doodle }[] = [
  CHECK_DRAWINGS[0], // check-circle: the live board's own circle (pinned by m8l1Activities.test.ts)
  { id: "n01-silly-2-right", truth: "triangle", doodle: doodleOfRef(`${N01_PACK}/n01-silly-2-right`) },
  { id: "n01-silly-1-left", truth: "triangle", doodle: doodleOfRef(`${N01_PACK}/n01-silly-1-left`) },
];

/* ── the teacher's record of the "Add one example" board ───────────── */
/** Which machine changed its answer: 1 the rule machine, 2 the learned machine, 3 neither. */
export type Changed = 1 | 2 | 3;
/** One ask of both machines after adding an example: what the child guessed, then which one they said changed. */
export type AddRound = { added: Option; guess: 1 | 2 | null; asked: boolean; changedTries: Changed[]; right: boolean };
export type AddExampleState = { rounds: AddRound[]; done: boolean };
export const newAddExampleState = (): AddExampleState => ({ rounds: [], done: false });
/** The right answer to "which one changed?" after a round: the learned machine, or neither. */
export const changedAnswer = (r: BothRuns): Changed => (r.learned.after !== r.learned.before ? 2 : 3);
const MACHINE = { 1: "the rule machine", 2: "the learned machine", 3: "neither" } as const;
export function addExampleNote(s: AddExampleState): string[] {
  if (!s.rounds.length) return ["No example added yet"];
  const lines: string[] = [];
  s.rounds.forEach((round, i) => {
    const added = s.rounds.slice(0, i + 1).map((x) => x.added);
    lines.push(`Added example ${round.added} (a triangle ${OPTION_LOOK[round.added]}, named Triangle)`);
    if (round.guess) lines.push(`Guessed (not marked): ${MACHINE[round.guess]} will change`);
    if (round.asked) {
      const r = askBoth(added);
      lines.push(`Asked again: rule machine ${SIGNAL_NAME[r.rule.before]} then ${SIGNAL_NAME[r.rule.after]}; learned machine ${cap(r.learned.before)} then ${cap(r.learned.after)}`);
      if (round.changedTries.length) {
        const answer = changedAnswer(r);
        const wrong = round.changedTries.filter((t) => t !== answer).length;
        lines.push(round.right ? `Which one changed: ${MACHINE[answer]} ✓${wrong ? ` (after ${wrong} wrong ${wrong === 1 ? "try" : "tries"})` : ""}`
          : `Which one changed: picked ${MACHINE[round.changedTries[round.changedTries.length - 1]]} ✗`);
      }
    }
  });
  if (s.done) lines.push("Finished");
  return lines;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ── the child's added examples, for the "why it changed" slide right after the board ── */
// In this page's memory only (a reload forgets it, and the slide then shows example 2, the one that helps).
// Never saved: N01 saves nothing of the child's.
let lastAdded: Option[] = [];
export const rememberAdded = (a: readonly Option[]) => { lastAdded = [...a]; };
export const addedOptions = (): Option[] => (lastAdded.includes(2) ? lastAdded : [2]);
