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

