/** Which quiz look the lesson asked for (lesson JSON `quizLook`, schema.ts). The workspace provides it
 *  around LabConcepts; ConceptBeats' QuestionPanel reads it. "classic" = the rows every lesson had;
 *  "play" = the Grades 1-2 answer tiles (Suneet 2026-11-12). Colours, shape and spacing come from the
 *  --play-* design tokens in index.css, never from here. */
import { createContext } from "react";

export type QuizLook = "classic" | "play";
export const QuizLookContext = createContext<QuizLook>("classic");

/** Check, lent to the band: in the play look the player's band holds the ONE main button (PLAY-DESIGN-RULES.md
 *  5), so a question or a board that grades on a button hands its Check here instead of drawing its own.
 *  null = no band to lend to (the classic look, or no player): draw Check in place. */
export type BandCheck = { ready: boolean; run: () => void; label?: string } | null;
export const BandCheckContext = createContext<((c: BandCheck) => void) | null>(null);

/** How a question's answers sit (Suneet 2026-11-12: "everywhere the same version will not fit"):
 *   row       tiles side by side: 2-3 short answers
 *   list      full-width rows, one under the other: any long answer (they read as sentences)
 *   grid      two per row: four answers (Adhyayan's grid, rowCount 2)
 *   pictures  big picture tiles with the name under each: answers that carry a picture
 *  A question's own `layout` wins; otherwise it is picked from the answers, the way Adhyayan's lessons
 *  use it (text answers stacked, picture answers in a row, many pictures in a grid). */
export type PlayLayout = "row" | "list" | "grid" | "pictures";
export const LONG_ANSWER = 28;
export function playLayoutFor(options: { label: string; image?: string; doodle?: unknown }[], authored?: PlayLayout): PlayLayout {
  if (authored) return authored;
  // a picture answer (an image, or a coded drawing) always gets the picture tiles, never a list row
  if (options.some((o) => !!o.image || !!o.doodle)) return "pictures";
  if (options.length >= 4) return "grid";
  if (options.some((o) => o.label.length > LONG_ANSWER)) return "list";
  return "row";
}
/** Columns per layout. */
export function playColumns(layout: PlayLayout, count: number): number {
  if (layout === "list") return 1;
  if (layout === "grid") return 2;
  if (layout === "pictures") return Math.min(count, count === 4 ? 2 : 3);
  return Math.min(count, 3);
}
