/**
 * Teach the Machine's portfolio project ("My picture AI") as the Portfolio
 * page shows it: the four parts Lesson 10 ships, each filled only by real
 * saved work. Lessons 1–5 add the pieces; Lesson 10 is where it ships, so
 * until that lesson exists nothing here ever reads "shipped".
 *
 * Pure: the page hands in each lesson's saved ledger (local wins over the
 * server copy) and whether the lesson is done.
 */
import { myPictureAI, type PictureAI } from "./m8l3Activities";
import type { DoodleLedger } from "./types";

export const TTM_LESSONS = [
  "doodle-l1-meet-ai",
  "doodle-l2-make-examples",
  "doodle-l3-how-it-answers",
  "doodle-l4-find-where",
  "doodle-l5-make-better",
] as const;
const [, L2, L3, L4] = TTM_LESSONS;

export type TtmLessonState = { ledger: DoodleLedger | null; done: boolean };

export type PortfolioPart = { key: "examples" | "answers" | "result" | "tricks"; label: string; done: boolean };

export type TtmPortfolio = {
  parts: PortfolioPart[];
  partsDone: number;
  /** the child's own picture AI, or null: they used the practice picture AI */
  mine: PictureAI | null;
  /** the lesson to open from the card: the first one not done */
  nextLesson: string;
};

/** A saved ledger is only trusted when it has the arrays the helpers read. */
export function asLedger(v: unknown): DoodleLedger | null {
  const l = v as Partial<DoodleLedger> | null | undefined;
  return l && Array.isArray(l.cards) && Array.isArray(l.trials) && Array.isArray(l.modelVersions) && Array.isArray(l.datasetVersions)
    ? (l as DoodleLedger)
    : null;
}

/** null when the child has not started any Teach the Machine lesson. */
export function ttmPortfolio(lessons: Partial<Record<string, TtmLessonState>>): TtmPortfolio | null {
  if (!TTM_LESSONS.some((id) => lessons[id])) return null;
  const mine = myPictureAI(lessons[L2]?.ledger);
  const l3 = lessons[L3]?.ledger;
  const l4 = lessons[L4]?.ledger;
  // A checked answer: the child said fits / does not fit about what it said (Lesson 3). "Not sure" is not a result.
  const checked = !!l3?.trials.some((t) => t.role === "new-test" && t.returned && t.judgment !== "unclear" && t.judgment !== "no-result");
  // Lesson 4 either found a drawing that fools it, or the child finished it with "my next test".
  const fooled = !!l4?.trials.some((t) => t.judgment === "not-what-i-drew");
  const parts: PortfolioPart[] = [
    { key: "examples", label: "My examples", done: !!mine },
    { key: "answers", label: "How it answers", done: !!lessons[L3]?.done },
    { key: "result", label: "One real result", done: checked },
    { key: "tricks", label: "What still tricks it", done: fooled || !!lessons[L4]?.done },
  ];
  return {
    parts,
    partsDone: parts.filter((p) => p.done).length,
    mine,
    nextLesson: TTM_LESSONS.find((id) => !lessons[id]?.done) ?? TTM_LESSONS[TTM_LESSONS.length - 1],
  };
}
