import { useStore } from "@/store";
import { mergeBoardPart } from "./boardPart";

/** Put one board's part into its step's teacher record (lib/doodle/boardPart). Fire-and-forget: a missing id or
 *  any error is swallowed and never shown to the child. */
export function noteBoardPart(projectId: string | undefined, taskId: string | undefined, title: string, facts: string[]): void {
  try {
    if (!projectId || !taskId || !title) return;
    const s = useStore.getState();
    const prev = s.projects[projectId]?.boardRecords?.[taskId]?.lines;
    s.noteBoard(projectId, taskId, mergeBoardPart(prev, title, facts));
  } catch { /* the teacher note is best effort */ }
}

/** What a board is handed: note(title, facts). The title is the board's own name, the same on every call, so its
 *  part is replaced in place; facts are short plain-English lines (lib/doodle/boardSummary rules). */
export type BoardNote = (title: string, facts: string[]) => void;
