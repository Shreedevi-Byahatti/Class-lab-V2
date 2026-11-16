/**
 * One step's teacher record, built from parts (Suneet 2026-11-15: "teacher can't see any of the students'
 * attempts, except the quiz"). A Teach the Machine slide step can hold more than one board (Lesson 2's "Ready for
 * Teach?" then "Teach my picture AI"), and store.noteBoard keeps ONE record a step, so each board owns a part:
 * a "▸ title" line and its facts under it. A board re-noting its part replaces only that part, so a later board
 * never wipes an earlier one, and a part noted on every tap shows a child who is stuck, not just one who finished.
 *
 * Pure (no store), so node tests can load it. lib/doodle/noteBoardPart hands the result to store.noteBoard,
 * which clamps a record to 12 lines of 160 chars; parts are kept in board order and the newest part is never cut.
 */
export const PART_MARK = "▸ ";
export const MAX_LINES = 12;

type Part = { title: string; lines: string[] };

function split(lines: string[]): Part[] {
  const parts: Part[] = [];
  for (const l of lines) {
    if (l.startsWith(PART_MARK)) parts.push({ title: l.slice(PART_MARK.length), lines: [] });
    else if (parts.length) parts[parts.length - 1].lines.push(l);
    else parts.push({ title: "", lines: [l] }); // a record written before parts existed
  }
  return parts;
}

/** The step's record with this board's part put in (or replaced in place). */
export function mergeBoardPart(existing: string[] | undefined, title: string, facts: string[]): string[] {
  const parts = split(existing ?? []).filter((p) => p.title !== "" || p.lines.length);
  const i = parts.findIndex((p) => p.title === title);
  const next = { title, lines: facts.filter(Boolean) };
  if (i >= 0) parts[i] = next;
  else parts.push(next);
  const flat = (ps: Part[]) => ps.flatMap((p) => (p.title ? [PART_MARK + p.title, ...p.lines] : p.lines));
  // over the clamp: drop the oldest other parts first, so the part just noted always survives
  let kept = parts;
  while (flat(kept).length > MAX_LINES && kept.length > 1) kept = kept.filter((p) => p !== kept.find((q) => q.title !== title));
  return flat(kept).slice(0, MAX_LINES);
}
