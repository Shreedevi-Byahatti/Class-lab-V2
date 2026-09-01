/**
 * Teacher-key helpers.
 *
 * The quiz answers a facilitator needs are ALREADY in the lesson: every
 * question beat marks its correct option. Deriving them at render time (rather
 * than asking an author to restate them) means the key can never drift from
 * the question the child is actually answering.
 */
import type { TeacherKeyQuizAnswer } from "@/components/workspace/TeacherKeyCard";

type QuestionBeat = { type?: string; commit?: boolean; options?: Array<{ label?: string; correct?: boolean }> };

/** The step's own question beats → [{ q: 1, label: "…the correct option" }]. */
export function deriveQuizAnswers(task?: { theory?: { beats?: unknown[] } } | null): TeacherKeyQuizAnswer[] {
  const beats = (task?.theory?.beats ?? []) as QuestionBeat[];
  const out: TeacherKeyQuizAnswer[] = [];
  let n = 0;
  for (const b of beats) {
    if (b?.type !== "question" || !Array.isArray(b.options)) continue;
    n += 1;
    // A COMMIT beat is a prediction the lesson deliberately never marks, so it
    // has no correct option BY DESIGN. Left to the generic path the key would
    // report "(no correct option marked)" — telling a teacher the lesson is
    // broken at exactly the beat where they most need to hold their nerve and
    // let a wrong answer stand.
    if (b.commit) {
      out.push({ q: n, label: "Prediction — no right answer. Do not correct it; the evidence does that." });
      continue;
    }
    const correct = b.options.find((o) => o?.correct);
    // A question with no marked option is a content bug, not a render bug —
    // say so plainly rather than showing a confident blank.
    out.push({ q: n, label: correct?.label ?? "(no correct option marked)" });
  }
  return out;
}
