/**
 * AI02 N02 "Teach your own AI" (ai02-n02-teach-your-own-ai): the lesson's prepared drawings and the record of its
 * one LabConcepts board. Pure, so ai02n02.test.ts checks every drawing exists.
 *
 * From N02 the picture AI is the CHILD'S OWN: every answer it gives comes from the doodle bench over the child's
 * own examples (saved in the lesson's ledger, the way the live Teach the Machine lessons save them). The slides
 * never print an answer of the child's AI: they show "?" where the child's own result goes.
 */
import { rasterize, type Doodle } from "../trainer/raster";
import { packCardRef } from "./liveMatch";

export const N02_LESSON = "ai02-n02-teach-your-own-ai";

/** The deck's drawings (docs/curriculum-v2/modules/AI02/decks/02), the same pack cards. */
export const N02_REFS = {
  /** "our example": a model the teacher shows, never the child's work */
  exampleCircle: "doodle-practice/practice-circle-1",
  stickerCircle: "doodle-l1-name-check/l1n-namer-circle",
  lookTriangle: "doodle-l1-name-check/l1n-find-triangle",
  /** the naming check: three drawings shown nowhere else in the lesson */
  checkA: "doodle-l1-name-check/l1n-intro-circle",
  checkB: "doodle-l1-name-check/l1n-namer-triangle",
  checkC: "doodle-l1-tray/l1tray-circle-1",
  /** a new drawing, never one of our examples */
  test: "doodle-l1-name-check/l1n-guest-triangle",
  six: [
    "doodle-practice/practice-circle-1", "doodle-practice/practice-circle-2", "doodle-practice/practice-circle-3",
    "doodle-practice/practice-triangle-1", "doodle-practice/practice-triangle-2", "doodle-practice/practice-triangle-3",
  ],
  two: ["doodle-practice/practice-circle-4", "doodle-practice/practice-triangle-4"],
} as const;

/** The naming check's right names, in order A, B, C. */
export const CHECK_NAMES: ["A" | "B" | "C", string, "circle" | "triangle"][] = [
  ["A", N02_REFS.checkA, "circle"], ["B", N02_REFS.checkB, "triangle"], ["C", N02_REFS.checkC, "circle"],
];

export const doodleOf = (ref: string): Doodle => {
  const c = packCardRef(ref);
  if (!c) throw new Error(`missing pack card ${ref}`);
  return c.doodle;
};
export const shapeOf = (ref: string): string => packCardRef(ref)?.classId ?? "";

/** The squares the picture AI keeps for a drawing: the real 32 by 32 grid the engine compares (lib/trainer/raster),
 *  each square filled or empty. The squares slide draws these, so it shows what the engine really keeps. */
export function squaresOf(ref: string, cut = 0.5): boolean[] {
  return Array.from(rasterize(doodleOf(ref)), (v) => v >= cut);
}

/* ── the debug board: "What did I forget?" ─────────────────────────── */
/** I drew 2 new examples, then tested the same drawing again without pressing Teach. */
export type ForgotPick = "teach" | "bigger" | "again";
export const FORGOT_CHOICES: { id: ForgotPick; label: string; wrong?: string }[] = [
  { id: "bigger", label: "Draw the test drawing bigger", wrong: "The test drawing was fine. Look at the steps: which one is missing?" },
  { id: "teach", label: "Press Teach" },
  { id: "again", label: "Test it again and again", wrong: "Testing does not teach it. Which step is missing?" },
];
export const FORGOT_ANSWER: ForgotPick = "teach";
export function forgotNote(picked: readonly ForgotPick[]): string[] {
  if (!picked.length) return ["Nothing picked yet"];
  const label = (p: ForgotPick) => FORGOT_CHOICES.find((c) => c.id === p)!.label;
  const right = picked.includes(FORGOT_ANSWER);
  const wrong = picked.filter((p) => p !== FORGOT_ANSWER).length;
  return [
    `Picked: ${picked.map((p) => label(p) + (p === FORGOT_ANSWER ? " ✓" : " ✗")).join(", ")}`,
    right ? `Found the missing step: Press Teach${wrong ? ` (after ${wrong} wrong ${wrong === 1 ? "try" : "tries"})` : " (first try)"}` : "Not found yet",
  ];
}
