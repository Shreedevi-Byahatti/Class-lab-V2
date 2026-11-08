/**
 * The paid Lesson 1 Summary's recap (`explainer.diagram: "doodle-l1-recap"`):
 * ONE actual saved result from this child, read from the store at render time.
 * The picking and drawing belong to the lesson's authors (DoodleL1Recap.tsx);
 * this slot hands it the lesson's evidence, oldest first. Found with a glob, as
 * the puzzle slot is, so this builds before that file exists.
 */
import { useMemo, type ComponentType } from "react";
import { useStore } from "@/store";
import { evidenceForLesson } from "@/lib/doodle/records";

const found = import.meta.glob<{ DoodleL1Recap?: ComponentType<{ evidence: unknown[] }> }>("./DoodleL1Recap.tsx", { eager: true });
const DoodleL1Recap = Object.values(found)[0]?.DoodleL1Recap;

export function DoodleL1RecapSlot({ projectId }: { projectId?: string }) {
  const records = useStore((s) => (projectId ? s.projects[projectId]?.doodleRecords : undefined));
  const evidence = useMemo(() => evidenceForLesson(records), [records]);
  if (!projectId || !DoodleL1Recap) return <div role="note" style={{ fontWeight: 800 }}>The recap is not built yet.</div>;
  return <DoodleL1Recap evidence={evidence} />;
}
