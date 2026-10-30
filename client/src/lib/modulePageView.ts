/**
 * Small pure helpers for the module page (/modules/:id, pages/ModulePage.tsx):
 * the hero's story sentence, the rows' one-line summary and the "Sort by"
 * control. Kept out of the page so `node --test` runs them headless.
 */
import type { LessonRowView } from "./modules";

export type SortKey = "recommended" | "status" | "title";

export const SORTS: readonly { key: SortKey; label: string }[] = [
  { key: "recommended", label: "Recommended" },
  { key: "status", label: "Status" },
  { key: "title", label: "Title A-Z" },
];

const PICTOGRAPH = /\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*/gu;

/** The manifest subtitle as the hero's story sentence: emoji removed (the
 *  sheet allows one emoji, the greeting's), spacing tidied. Verbatim otherwise. */
export function storySentence(subtitle: string | undefined | null): string | null {
  if (!subtitle) return null;
  const s = subtitle
    .replace(PICTOGRAPH, "")
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s || null;
}

const NUMBER_WORD = "\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve";
/** A sentence that counts the module's lessons or classes for a grade ("Nine
 *  lessons for Grades 3-5.", "A 10-lesson coding adventure for Grades 1-2, ..."):
 *  the hero's meta row already says both, and the two can disagree. */
const COUNT_SENTENCE = new RegExp(`\\b(?:${NUMBER_WORD})[- ](?:lessons?|classes?)\\b[^.!?]*\\bGrades?\\s*\\d`, "i");

/** The hero's story sentence: the track overlay's `story` when there is one
 *  (lib/moduleSheet `sheet.story`), else the manifest subtitle through
 *  `storySentence` with its leading count-and-grade sentences dropped, so the
 *  hero never states a lesson count that contradicts the meta row. */
export function heroStory(story: string | null | undefined, subtitle: string | null | undefined): string | null {
  const own = story?.trim();
  if (own) return own;
  const s = storySentence(subtitle);
  if (!s) return null;
  const sentences = s.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [s];
  while (sentences.length && COUNT_SENTENCE.test(sentences[0])) sentences.shift();
  const out = sentences.join("").trim();
  return out || null;
}

/** A row's one short line: the manifest's authored `blurb` (at most 60
 *  characters, so it never truncates), else the summary's first sentence. */
export function rowLine(blurb: string | null | undefined, summary: string | null | undefined): string {
  const b = blurb?.trim();
  if (b) return b;
  return summary ? firstSentence(summary) : "";
}

/** A row's summary as the sheet's one short line: its first sentence. The
 *  full summary stays in the row's title attribute and spoken label. */
export function firstSentence(s: string): string {
  const m = s.match(/^.+?[.!?](?=\s|$)/);
  return (m ? m[0] : s).trim();
}

const STATUS_ORDER: Record<string, number> = {
  inprogress: 0,
  next: 1,
  todo: 2,
  ready: 2,
  "teacher-preview": 3,
  done: 4,
  locked: 5,
  coming: 6,
};

/** Sort by: Recommended is the course order (the manifest's order); Status
 *  puts what to do now first; Title is alphabetical. Stable on n. */
export function sortRows<T extends Pick<LessonRowView, "n" | "title" | "state" | "current">>(rows: readonly T[], key: SortKey): T[] {
  if (key === "recommended") return [...rows];
  const out = [...rows];
  if (key === "status")
    out.sort((a, b) => (a.current === b.current ? 0 : a.current ? -1 : 1) || STATUS_ORDER[a.state] - STATUS_ORDER[b.state] || a.n - b.n);
  else out.sort((a, b) => a.title.localeCompare(b.title) || a.n - b.n);
  return out;
}

