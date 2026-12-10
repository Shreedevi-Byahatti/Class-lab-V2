/**
 * AI02 N03 "Test with new drawings" (ai02-n03-test-new-drawings): the lesson's prepared drawings, the practice AI's
 * pinned answers, and the records of its three LabConcepts boards. Pure, so ai02n03.test.ts checks every drawing
 * exists and every printed answer is what the engine really says.
 *
 * Two AIs appear in this lesson, and the screens never mix them up:
 *  - THE PRACTICE AI: the 8 prepared examples below (pack doodle-practice), labelled "Practice" wherever it answers.
 *    Its answers are printed on the teaching pictures, and each one is pinned (deck examples.json, and the test).
 *  - MY PICTURE AI: the child's own, from N02 (the bench folds the AI02 ledgers). Its answers are never printed by
 *    the lesson: the child finds them on the test board, and the score board reads them from the child's record.
 */
import { packCardRef } from "./liveMatch";
import type { Doodle } from "../trainer/raster";
import type { DoodleWorld } from "./fold";

export const N03_LESSON = "ai02-n03-test-new-drawings";
/** the doodle step the child tests their own AI on: the score board reads its tries */
export const N03_TEST_TASK = "test-four";

export const N03_REFS = {
  /** the practice AI's 8 examples (deck slides 4, 6, 7) */
  examples: [
    "doodle-practice/practice-circle-1", "doodle-practice/practice-circle-2", "doodle-practice/practice-circle-3", "doodle-practice/practice-circle-4",
    "doodle-practice/practice-triangle-1", "doodle-practice/practice-triangle-2", "doodle-practice/practice-triangle-3", "doodle-practice/practice-triangle-4",
  ],
  /** the example we test on slide 4: it gives back the name it was given */
  taught: "doodle-practice/practice-triangle-2",
  /** two new drawings (slide 5), shown nowhere else */
  newCircle: "doodle-l1-name-check/l1n-intro-circle",
  newTriangle: "doodle-l1-name-check/l1n-namer-triangle",
  /** the four new drawings tested on the practice AI (slides 8-10) */
  four: ["doodle-l1-tray/l1tray-circle-1", "doodle-l9-friend/sam-triangle", "doodle-l7-delivery/delivery-circle", "doodle-visitor/vis-triangle-1"],
  /** the debug board's test plan: three new drawings and one of its examples */
  plan: ["doodle-l6-sneaky/sneaky-circle-2", "doodle-practice/practice-triangle-1", "doodle-l1-teacher/l1teach-circle-3", "doodle-l6-sneaky/sneaky-triangle-3"],
} as const;

/** What the practice AI says for each of the four, pinned with studio_pin_example (doodle-practice, k = 1):
 *  gaps 0.464, 0.499, 0.482 and 0.076, none a near tie. ai02n03.test.ts re-runs the engine on each. */
export const FOUR_SAYS: ("circle" | "triangle")[] = ["circle", "triangle", "circle", "circle"];

export const doodleOf = (ref: string): Doodle => {
  const c = packCardRef(ref);
  if (!c) throw new Error(`missing pack card ${ref}`);
  return c.doodle;
};
export const shapeOf = (ref: string): string => packCardRef(ref)?.classId ?? "";

/* ── the sort board: taught it, or new? ────────────────────────────── */
export type PileId = "A" | "B" | "C" | "D";
export type PilePick = "taught" | "new";
/** the deck's pile (slide 6): A and D are its examples; B and C are new */
export const PILE: { id: PileId; ref: string; answer: PilePick }[] = [
  { id: "A", ref: "doodle-practice/practice-circle-2", answer: "taught" },
  { id: "B", ref: "doodle-l1-name-check/l1n-namer-circle", answer: "new" },
  { id: "C", ref: "doodle-l1-name-check/l1n-find-triangle", answer: "new" },
  { id: "D", ref: "doodle-practice/practice-triangle-3", answer: "taught" },
];
export type PileTry = { id: PileId; pick: PilePick };
export function pileNote(tries: readonly PileTry[]): string[] {
  if (!tries.length) return ["Nothing sorted yet"];
  const right = (t: PileTry) => PILE.find((p) => p.id === t.id)!.answer === t.pick;
  const done = PILE.filter((p) => tries.some((t) => t.id === p.id && t.pick === p.answer)).length;
  const wrong = tries.filter((t) => !right(t)).length;
  return [
    `Sorted: ${tries.map((t) => `${t.id} ${t.pick === "taught" ? "taught it" : "new"}${right(t) ? " ✓" : " ✗"}`).join(", ")}`,
    done === PILE.length ? `All 4 sorted right${wrong ? ` (after ${wrong} wrong ${wrong === 1 ? "try" : "tries"})` : " (first try)"}` : `${done} of 4 sorted right so far`,
  ];
}

/* ── the debug board: which test drawing is not new? ───────────────── */
/** index into N03_REFS.plan of the drawing that is one of its examples */
export const PLAN_COPY = 1;
export function planNote(picked: readonly number[]): string[] {
  if (!picked.length) return ["Nothing picked yet"];
  const found = picked.includes(PLAN_COPY);
  const wrong = picked.filter((p) => p !== PLAN_COPY).length;
  return [
    `Picked: ${picked.map((p) => `drawing ${p + 1}${p === PLAN_COPY ? " ✓" : " ✗"}`).join(", ")}`,
    found ? `Found the drawing that is one of its examples${wrong ? ` (after ${wrong} wrong ${wrong === 1 ? "try" : "tries"})` : " (first try)"}` : "Not found yet",
  ];
}

/* ── the score board: my AI's first score ──────────────────────────── */
export type ScoreRow = { cardId?: string; returned: string; right: boolean };
/** the child's own tries on the test board, in order, from the folded record: right = the child checked "fits" */
export function myTries(world: DoodleWorld, taskId = N03_TEST_TASK): ScoreRow[] {
  const model = world.currentModel;
  const all = model ? world.trialsByModel.get(model.id) ?? [] : [];
  // the score is for the AI as it was tested; a later Teach makes a new AI, so look across every AI for this board
  const rows = (all.some((t) => t.taskId === taskId) ? all : [...world.trialsByModel.values()].flat())
    .filter((t) => t.taskId === taskId && t.returned !== null)
    .sort((x, y) => x.at - y.at);
  return rows.slice(-4).map((t) => ({ cardId: t.cardId ?? undefined, returned: t.returned ?? "", right: t.judgment === "matches" }));
}
export const scoreOf = (rows: readonly ScoreRow[]) => rows.filter((r) => r.right).length;
export function scoreNote(rows: readonly ScoreRow[], counted: readonly number[]): string[] {
  const real = scoreOf(rows);
  if (!rows.length) return ["No tests on the board yet"];
  const lines = [`My AI's first score: ${real} out of ${rows.length}`];
  if (!counted.length) lines.push("Not counted yet");
  else lines.push(`Counted: ${counted.join(", then ")}${counted[counted.length - 1] === real ? " ✓" : ""}`);
  return lines;
}
