/**
 * LessonMilestones — mid-lesson RANKS declared in the LESSON JSON
 * (`task.milestone`, schema.ts), the lesson-data form of Hawkeye's Recruit and
 * Marksman. A demo class runs one session and not every child finishes, so a
 * title earned on the way is a real place to stop: Build Your Planner's Web
 * Designer (a styled page) and Web Developer (Add works). Completing that step
 * shows the shared checkpoint card with the child's OWN app, a way to take it
 * home now, and the choice to stop for today or keep going.
 *
 * Fires only for a LIVE completion (the store's TASK_COMPLETE_EVENT). Stored
 * progress never triggers it: firing from completedTaskIds would pop one or
 * two cards on every child already past these steps the first time the lesson
 * opened after this shipped, and again on every new device (the store merge
 * keeps only local celebratedMilestoneIds). Recorded in celebratedMilestoneIds
 * so a re-completion never shows it twice; queued so two never collide.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TASK_COMPLETE_EVENT, useStore } from "@/store";
import { MilestoneCard } from "@/components/profile/MilestoneCelebration";
import { getConcept } from "@/lib/concepts";
import { assembleDoc, fillPreviewPlaceholders, previewDefaults, type WebFile } from "@/lib/webPreview";
import { downloadWebApp } from "@/lib/webDownload";

type Milestone = {
  over: string; title: string; sub: string;
  learned: { concept: string; color: string }[]; next: { task: string; concept?: string }[];
  continueLabel?: string;
};
type LessonLike = {
  runtime?: string;
  files?: { name: string; language: string }[];
  tasks: { id: string; title: string; milestone?: Milestone; cta?: { fields?: { key: string; default?: string }[] } }[];
};

/** A concept chip reads exactly as that concept's LabConcepts page is titled
 *  (the checkpoint format's rule); a step that is not one concept uses the
 *  step's own title. */
const conceptTitle = (id: string) => getConcept(id)?.title ?? id;

export function LessonMilestones({ lesson, projectId }: { lesson: LessonLike; projectId: string }) {
  const project = useStore((s) => s.projects[projectId]);
  const markMilestoneCelebrated = useStore((s) => s.markMilestoneCelebrated);
  const navigate = useNavigate();
  const [active, setActive] = useState<{ taskId: string; m: Milestone } | null>(null);
  const [saved, setSaved] = useState(false);
  // Cards waiting their turn, in lesson order. A REF for the same reason as
  // production's MilestoneCelebration `showing` ref: two completions can land
  // before React commits the first setActive, and a state guard would read
  // null and let the second card stomp the first.
  const queue = useRef<string[]>([]);
  const showing = useRef(false);

  const showNext = () => {
    const st = useStore.getState().projects[projectId];
    while (queue.current.length) {
      const id = queue.current.shift()!;
      const t = lesson.tasks.find((x) => x.id === id);
      if (!t?.milestone || st?.completedAt || (st?.celebratedMilestoneIds ?? []).includes(id)) continue;
      showing.current = true;
      markMilestoneCelebrated(projectId, id);
      setSaved(false);
      setActive({ taskId: id, m: t.milestone });
      return;
    }
    showing.current = false;
    setActive(null);
  };

  // Only a LIVE completion (the store's markTaskComplete event) opens a card.
  // Stored progress, server merges, a new device or a reset never do: none of
  // them go through markTaskComplete. No guessing from the current step, so a
  // child who clicks another step while a Check runs still gets their card,
  // and after a teacher reset the cards come back when the steps are redone.
  useEffect(() => {
    const order = (id: string) => lesson.tasks.findIndex((t) => t.id === id);
    const onDone = (e: Event) => {
      const d = (e as CustomEvent<{ projectId: string; taskId: string }>).detail;
      if (!d || d.projectId !== projectId) return;
      if (!lesson.tasks.find((t) => t.id === d.taskId)?.milestone) return;
      if (!queue.current.includes(d.taskId)) queue.current.push(d.taskId);
      queue.current.sort((a, b) => order(a) - order(b));
      if (!showing.current) showNext();
    };
    window.addEventListener(TASK_COMPLETE_EVENT, onDone);
    return () => window.removeEventListener(TASK_COMPLETE_EVENT, onDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, lesson.tasks]);

  if (!active || !project) return null;
  const { m } = active;
  const isWeb = lesson.runtime === "web";
  const files: WebFile[] = (lesson.files ?? []).map((f) => ({ name: f.name, language: f.language, text: project.codeBuffers[f.name] ?? "" }));
  // The snapshot shows what the phone shows (pick, else the lesson defaults).
  const shown = fillPreviewPlaceholders(files, previewDefaults(lesson.tasks), project.characterSheet ?? {});
  const title = project.characterSheet?.planner_title;

  // The child's own app as it is right now: a still snapshot (no scripts, so
  // nothing runs and nothing reaches the parent), sized like a phone screen.
  // Shown in the card's picture column, where the other checkpoints put their
  // painted scene: here the earned picture IS the child's app.
  const hero = isWeb ? (
    <div className="absolute inset-0 flex items-center justify-center p-5">
      <div style={{ width: 232, background: "#0b0b0f", borderRadius: 30, padding: 8, boxShadow: "0 14px 34px rgba(0,0,0,.35)" }}>
        <iframe
          title="Your app so far"
          sandbox=""
          srcDoc={assembleDoc(shown, { shim: false }).replace(/<script[\s\S]*?<\/script>/gi, "")}
          tabIndex={-1}
          style={{ width: 216, height: 330, border: 0, display: "block", background: "#fff", borderRadius: 22, pointerEvents: "none" }}
        />
      </div>
    </div>
  ) : null;
  const stepOf = (id: string) => lesson.tasks.findIndex((t) => t.id === id) + 1;

  return (
    <MilestoneCard
      over={m.over}
      title={m.title}
      sub={m.sub}
      hero={hero}
      learned={m.learned.map((l) => ({ concept: conceptTitle(l.concept), color: l.color }))}
      next={m.next.map((n) => ({
        step: stepOf(n.task),
        concept: n.concept ? conceptTitle(n.concept) : lesson.tasks.find((t) => t.id === n.task)?.title ?? n.task,
      }))}
      continueLabel={m.continueLabel ?? "Keep going"}
      onContinue={showNext}
      onStop={() => { queue.current = []; showing.current = false; setActive(null); navigate("/projects"); }}
      extra={
        isWeb ? (
          <button
            onClick={() => { downloadWebApp(shown, title); setSaved(true); }}
            className="w-full mb-2 px-4 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
            style={{ background: "var(--ctp-mantle)", color: "var(--ctp-text)", border: "2px solid var(--ctp-surface0)" }}
          >
            {saved ? "✓ Saved. Open the file to show it off!" : "⬇ Download my planner so far"}
          </button>
        ) : null
      }
    />
  );
}
