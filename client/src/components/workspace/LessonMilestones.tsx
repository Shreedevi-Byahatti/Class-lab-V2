/**
 * LessonMilestones — learner-level milestones declared in the LESSON JSON
 * (`task.milestone`, schema.ts). Children move at different speeds, so a lesson
 * can name real places to stop before the full build: Build Your Planner's
 * Minimum (a styled planner) and Core (Add works). Completing that step shows
 * the shared MilestoneCard with the child's OWN app, a way to take it home
 * now, and the choice to stop for today or keep going.
 *
 * Fires only for a completion that happens DURING THIS VISIT. Stored progress
 * never triggers it: firing from completedTaskIds (World Cup's rule) would pop
 * one or two cards on every child already past these steps the first time the
 * lesson opened after this shipped, and again on every new device (the store
 * merge keeps only local celebratedMilestoneIds). It is still recorded in
 * celebratedMilestoneIds, so a re-completion never shows it twice.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store";
import { MilestoneCard } from "@/components/profile/MilestoneCelebration";
import { getConcept } from "@/lib/concepts";
import { assembleDoc, fillPreviewPlaceholders, previewDefaults, type WebFile } from "@/lib/webPreview";
import { downloadWebApp } from "@/lib/webDownload";

type Milestone = {
  level: "minimum" | "core"; over: string; title: string; sub: string;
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
  // What was already complete once the project finished loading. Only steps
  // completed AFTER that count as "just done". Until the server state has
  // merged in (projectHydrated), everything arriving is stored progress.
  const hydrated = useStore((s) => !!s.projectHydrated[projectId]);
  const seen = useRef<Set<string> | null>(null);
  // The step the child was ON before this render. A Check completes the
  // current step and moves on in one tick, so "just done here" = that step.
  const onStep = useRef<string | null>(null);
  // Hydration's server merge and its projectHydrated flag are two store
  // writes that can land in ONE render. So the render where hydration flips
  // is still "loading": rebuild the baseline there, count from the next one.
  const wasHydrated = useRef(false);

  const completed = project?.completedTaskIds;
  const current = project?.currentTaskId ?? null;
  useEffect(() => {
    const was = onStep.current;
    onStep.current = current;
    const settled = wasHydrated.current;
    wasHydrated.current = hydrated;
    if (!completed) return;
    if (!hydrated || !settled || !seen.current) { seen.current = new Set(completed); return; }
    for (const t of lesson.tasks) {
      if (!t.milestone || seen.current.has(t.id) || !completed.includes(t.id)) continue;
      if (t.id !== was && t.id !== current) continue; // arrived from elsewhere, not done here
      seen.current.add(t.id);
      if ((project?.celebratedMilestoneIds ?? []).includes(t.id) || project?.completedAt) continue;
      markMilestoneCelebrated(projectId, t.id);
      setSaved(false);
      setActive({ taskId: t.id, m: t.milestone });
      return;
    }
    for (const id of completed) seen.current.add(id);
  }, [completed, current, hydrated, lesson.tasks, project?.celebratedMilestoneIds, project?.completedAt, projectId, markMilestoneCelebrated]);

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
          srcDoc={assembleDoc(shown, { shim: false })}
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
      onContinue={() => setActive(null)}
      onStop={() => { setActive(null); navigate("/projects"); }}
      extra={
        isWeb ? (
          <button
            onClick={() => { downloadWebApp(files, title); setSaved(true); }}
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
