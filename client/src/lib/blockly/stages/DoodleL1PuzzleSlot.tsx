/**
 * The Studio's door to the paid Lesson 1 puzzles (build contract rev 13).
 *
 * The puzzle component (`DoodleL1Puzzles.tsx`, owned by the lesson's authors)
 * runs the prepared model itself and hands back one evidence item per
 * completed action. This slot is the platform half: it gives the puzzle its
 * saved evidence after a reload and keeps every new item in the project's
 * `doodleRecords` (lib/doodle/records), where the teacher's view reads it.
 *
 * The component is found with a glob rather than an import so this file
 * builds before the puzzle file exists; until it does, the Studio says so.
 */
import { useMemo, useRef, useState, type ComponentType } from "react";
import { useStore } from "@/store";
import { evidenceForLesson, evidenceForTask, nextRefused } from "@/lib/doodle/records";

export type DoodleL1PuzzleProps = {
  puzzle: "namer" | "inspect" | "compare" | "debug" | "pair" | "sign";
  projectId: string;
  taskId: string;
  onDone: () => void;
  onMentorText?: (text: string) => void;
  onNote?: (lines: string[]) => void;
  /** one call per completed action; `id` is reused when the same action is
   *  saved again. Returns null once the record is kept, or WHY it was refused:
   *  on a refusal the puzzle must not show that action as done. */
  onEvidence?: (evidence: unknown) => string | null;
  /** this task's evidence, oldest first, so the puzzle can restore after a reload */
  saved?: unknown[];
  /** the whole lesson's evidence, oldest first, read-only: a later step may
   *  show what the child said earlier (Step 10 shows their Step 4 name) */
  lessonSaved?: unknown[];
};

const found = import.meta.glob<{ DoodleL1Puzzle?: ComponentType<DoodleL1PuzzleProps> }>("./DoodleL1Puzzles.tsx", { eager: true });
const DoodleL1Puzzle = Object.values(found)[0]?.DoodleL1Puzzle;

export function DoodleL1PuzzleSlot(props: Omit<DoodleL1PuzzleProps, "saved" | "lessonSaved" | "onEvidence">) {
  const { projectId, taskId } = props;
  const records = useStore((s) => s.projects[projectId]?.doodleRecords);
  const saveDoodleRecord = useStore((s) => s.saveDoodleRecord);
  const saved = useMemo(() => evidenceForTask(records, taskId), [records, taskId]);
  const lessonSaved = useMemo(() => evidenceForLesson(records), [records]);
  const [problem, setProblem] = useState<string | null>(null);
  // A ref, not state: a puzzle may finish in the same tap that saves.
  const refused = useRef<ReadonlySet<string>>(new Set());
  const onEvidence = (e: unknown) => {
    const why = saveDoodleRecord(projectId, taskId, e);
    refused.current = nextRefused(refused.current, e, why);
    if (why) console.warn(`[doodle-l1] ${taskId}: result not saved: ${why}`);
    setProblem(why ?? (refused.current.size ? "an earlier result" : null));
    return why;
  };
  // The step may not finish while any result is unsaved: finishing would show
  // the child done with nothing kept behind it.
  const onDone = () => {
    if (refused.current.size) { setProblem((p) => p ?? "a result"); return; }
    props.onDone();
  };
  if (!DoodleL1Puzzle) {
    return (
      <div role="note" data-testid="l1-puzzle-missing" className="play-stage">
        <p style={{ fontWeight: 800 }}>This puzzle is not built yet ({props.puzzle}).</p>
      </div>
    );
  }
  return (
    <>
      <DoodleL1Puzzle {...props} onDone={onDone} saved={saved} lessonSaved={lessonSaved} onEvidence={onEvidence} />
      {/* a refused save is said out loud: the child's work is on screen but not kept */}
      {/* the child gets plain words; the technical reason is for QA and the console */}
      {problem && <p role="alert" data-testid="l1-record-problem" data-reason={problem} style={{ fontWeight: 800, color: "#b91c1c" }}>Your work was not saved, so this step stays open. Tell your teacher.</p>}
    </>
  );
}
