/**
 * AI02 N01 "Meet the guessing machine" (ai02-n01-guessing-machine): the lesson's drawings and the REAL answers
 * of its two machines. Pure, so ai02n01.test.ts pins every answer the lesson shows.
 *
 *   the rule machine     follows a card a person wrote: "Circle means Go. Triangle means Stop." It reads the
 *                        drawing's real name (a person looked at it), never the pixels, so a new example can
 *                        never change it. That is the point of the lesson.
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
/** The two examples a child may add, both triangles on their side, both named Triangle. */
export const OPTION_REFS = [`${N01_PACK}/n01-option-1`, `${N01_PACK}/n01-option-2`] as const;
export type Option = 1 | 2;

export const doodleOfRef = (ref: string): Doodle => {
  const c = packCardRef(ref);
  if (!c) throw new Error(`missing pack card ${ref}`);
  return c.doodle;
};

/* ── the rule machine ─────────────────────────────────────────────── */
export type Signal = "go" | "stop";
export const RULE_LINES: [Shape, Signal][] = [["circle", "go"], ["triangle", "stop"]];
export const SIGNAL_NAME: Record<Signal, string> = { go: "Go", stop: "Stop" };
/** What the rule machine says for a drawing whose real name is `shape`: exactly what the card says. */
export const ruleMachine = (shape: Shape): Signal => RULE_LINES.find(([s]) => s === shape)![1];

/* ── the learned machine ─────────────────────────────────────────── */
/** The learned machine as the class first meets it: the six examples. */
export const learnedMachine = (): PictureAI => practicePictureAI();
/** The learned machine with ONE more example, named Triangle, in this page only. */
export function learnedWith(option: Option): PictureAI {
  const p = learnedMachine();
  const ref = OPTION_REFS[option - 1];
  const id = ref.split("/")[1];
  return { ...p, examples: [...p.examples, { id, name: "triangle", packRef: ref, ex: makeExample(id, "triangle", rasterize(doodleOfRef(ref)), "draw") }] };
}
/** Ask a learned machine about a pack drawing: its answer and the example it found most alike. */
export function askRef(ai: PictureAI, ref: string): { says: Shape; nearestId: string } {
  const r = askAI(ai, rasterize(doodleOfRef(ref)));
  if (!r) throw new Error("the learned machine has no examples");
  return { says: r.says, nearestId: r.nearestId };
}

/** Both machines asked about the test drawing, before and after the child's added example. */
export type BothRuns = {
  rule: { before: Signal; after: Signal };
  learned: { before: Shape; after: Shape; nearestBefore: string; nearestAfter: string };
};
export function askBoth(option: Option): BothRuns {
  const truth = (packCardRef(TEST_REF)!.classId as Shape);
  const b = askRef(learnedMachine(), TEST_REF);
  const a = askRef(learnedWith(option), TEST_REF);
  return {
    // the card did not change, so neither did its answer
    rule: { before: ruleMachine(truth), after: ruleMachine(truth) },
    learned: { before: b.says, after: a.says, nearestBefore: b.nearestId, nearestAfter: a.nearestId },
  };
}

/* ── step 10: find the wrong answer, with drawings this lesson has not shown ─── */
export const N01_CHECK_DRAWINGS: { id: string; truth: Shape; doodle: Doodle }[] = [
  CHECK_DRAWINGS[0], // check-circle: the live board's own circle (pinned by m8l1Activities.test.ts)
  { id: "n01-silly-2-right", truth: "triangle", doodle: doodleOfRef(`${N01_PACK}/n01-silly-2-right`) },
  { id: "n01-silly-1-left", truth: "triangle", doodle: doodleOfRef(`${N01_PACK}/n01-silly-1-left`) },
];

/* ── the teacher's record of the "Add one example" board ───────────── */
export type AddExampleState = { pick: Option | null; guess: 1 | 2 | null; asked: boolean; changedTries: (1 | 2)[]; done: boolean };
export const newAddExampleState = (): AddExampleState => ({ pick: null, guess: null, asked: false, changedTries: [], done: false });
const MACHINE = { 1: "the rule machine", 2: "the learned machine" } as const;
export function addExampleNote(s: AddExampleState): string[] {
  const lines: string[] = [];
  lines.push(s.pick ? `Added example ${s.pick} (a triangle on its side, named Triangle)` : "No example added yet");
  if (s.guess) lines.push(`Guessed (not marked): ${MACHINE[s.guess]} will change`);
  if (s.asked && s.pick) {
    const r = askBoth(s.pick);
    lines.push(`Asked again: rule machine ${SIGNAL_NAME[r.rule.before]} then ${SIGNAL_NAME[r.rule.after]}; learned machine ${cap(r.learned.before)} then ${cap(r.learned.after)}`);
  }
  if (s.changedTries.length) {
    const wrong = s.changedTries.filter((t) => t !== 2).length;
    lines.push(s.done ? `Which one changed: the learned machine ✓${wrong ? ` (after ${wrong} wrong ${wrong === 1 ? "try" : "tries"})` : ""}` : `Which one changed: picked ${MACHINE[s.changedTries[s.changedTries.length - 1]]} ✗`);
  }
  if (s.done) lines.push("Finished");
  return lines;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ── the child's pick, for the "why it changed" slide right after the board ── */
// In this page's memory only (a reload forgets it, and the slide then shows example 1, which works the same).
// Never saved: N01 saves nothing of the child's.
let lastPick: Option | null = null;
export const rememberPick = (o: Option | null) => { lastPick = o; };
export const pickedOption = (): Option => lastPick ?? 1;
