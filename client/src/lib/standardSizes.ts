/** The lessons built on the standard type scale and the new Studio look (Teach the Machine L1-L5, 2026-11).
 *  Their slides, quizzes, captions, step cards and tabs use fixed standard sizes, they open behind a short
 *  "getting ready" cover, and LabChat wears the Concy avatar. Every other lesson (the demo lessons real
 *  children use) keeps exactly the sizes and behaviour it shipped with: each of those changes checks this. */
export const STANDARD_SIZE_LESSONS: ReadonlySet<string> = new Set([
  "doodle-l1-meet-ai",
  "doodle-l2-make-examples",
  "doodle-l3-how-it-answers",
  "doodle-l4-find-where",
  "doodle-l5-make-better",
  "ai02-n01-guessing-machine",
  "ai02-n02-teach-your-own-ai",
  "ai02-n03-test-new-drawings",
]);

export function usesStandardSizes(projectId: string | null | undefined): boolean {
  return !!projectId && STANDARD_SIZE_LESSONS.has(projectId);
}
