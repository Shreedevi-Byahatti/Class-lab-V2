/**
 * Teach the Machine Lesson 1 activities: the drawings they use and the REAL
 * picture-AI answer (doodle-l1-teacher, k = 1). Pure, so m8l1Activities.test.ts
 * pins what the model says; the screens are components/concepts/DoodleM8L1Activities.
 */
import { classify } from "../trainer/engine";
import { rasterize, vary, type Doodle } from "../trainer/raster";
import { DOODLE_SHAPES, packExample } from "../trainer/packs";
import { packCardRef, preparedCards } from "./liveMatch";

export type Shape = "circle" | "triangle";
const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;

/** Practice drawings for "find the wrong answer": seeds chosen so the real answers
 *  are clear (gap >= 0.05), see scripts/m8l1-seed-search.mts. The wrong one is a sideways
 *  triangle, NOT step 5's upside-down one: the child has to find it, not remember it
 *  (scripts/m8l1-find-wrong.mts lists every drawing this AI really gets wrong). */
export const CHECK_DRAWINGS: { id: string; truth: Shape; doodle: Doodle }[] = [
  { id: "check-circle", truth: "circle", doodle: vary(CIRCLE, 5110, KID_HAND) },
  { id: "check-sideways", truth: "triangle", doodle: packCardRef("doodle-l9-friend/sam-sideways")!.doodle },
  { id: "check-triangle", truth: "triangle", doodle: vary(TRIANGLE, 5103, KID_HAND) },
];
/** "Ask the picture AI" (deck slide 11, "Watch it answer. Then you check."): two NEW
 *  drawings the child shows it, one at a time. Every answer fits, so step 5's wrong answer is
 *  the surprise. None is used on another Lesson 1 screen (scripts/m8l1-ask-search.mts). */
// two, not three: a third drawing that also fits only repeated the same check (staging play 2026-11-11)
export const ASK_REFS = ["doodle-l7-delivery/delivery-circle", "doodle-l1-name-check/l1n-namer-triangle"];

/** The prepared picture AI's real answer for any drawing. */
export function askPictureAI(doodle: Doodle): Shape | null {
  const cards = preparedCards();
  if (!cards.length) return null;
  const v = classify(cards.map((c) => packExample(c.card)), ["circle", "triangle"], rasterize(doodle), 1);
  return (v?.classId as Shape | undefined) ?? null;
}
