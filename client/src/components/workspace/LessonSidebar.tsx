import { useEffect, useState } from "react";
import { useStore } from "@/store";

export type LessonTask = {
  id: string;
  title: string;
  whatYoullLearn?: string;
  instructions?: string;
  estimatedMinutes: number;
  hints?: string[];
  starterCode?: string;
  language?: "python" | "javascript" | "html" | "p5js";
  validator?: string;
};

export type LessonProject = {
  id: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  tasks: LessonTask[];
  suggestedTools?: { tool: string; label: string; promptTemplate?: string; saveAs?: string }[];
};

export function LessonSidebar({
  project,
  open,
  onToggle,
  onSelectTask,
}: {
  project: LessonProject;
  open: boolean;
  onToggle: () => void;
  onSelectTask: (taskId: string) => void;
}) {
  const ps = useStore((s) => s.projects[project.id]);
  const currentTaskId = ps?.currentTaskId;
  const completed = new Set(ps?.completedTaskIds ?? []);

  // Tick every second to update timers
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const totalElapsedMs = computeTotalElapsed(ps?.taskTimings ?? {});
  const totalBudgetMin = project.estimatedMinutes;

  if (!open) {
    return (
      <button
        className="w-8 border-l border-edge bg-panel text-muted hover:text-text"
        onClick={onToggle}
        title="Open lesson journey"
      >
        ◧
      </button>
    );
  }

  const currentTask = project.tasks.find((t) => t.id === currentTaskId);

  return (
    <aside className="w-80 shrink-0 border-l border-edge bg-panel flex flex-col">
      <div className="px-3 py-2 border-b border-edge flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">{project.title}</div>
          <div className="text-[10px] text-muted">
            ⏱ {formatMs(totalElapsedMs)} / {totalBudgetMin}:00
          </div>
        </div>
        <button className="text-muted hover:text-text" onClick={onToggle} title="Collapse">▶</button>
      </div>

      {/* Journey */}
      <div className="overflow-auto flex-1 min-h-0">
        <div className="p-2 space-y-0.5">
          {project.tasks.map((t) => {
            const isDone = completed.has(t.id);
            const isCurrent = t.id === currentTaskId;
            const timing = ps?.taskTimings[t.id];
            return (
              <button
                key={t.id}
                onClick={() => onSelectTask(t.id)}
                className={`w-full text-left px-2 py-2 rounded text-xs flex items-start gap-2 ${
                  isCurrent ? "bg-panel2 border border-accent" : "hover:bg-panel2 border border-transparent"
                }`}
              >
                <span className="shrink-0 mt-0.5">
                  {isDone ? "✓" : isCurrent ? "▶" : "○"}
                </span>
                <span className="flex-1">
                  <span className={isDone ? "text-success" : "text-text"}>{t.title}</span>
                  <span className="block text-[10px] text-muted mt-0.5">
                    <TaskTimer estimatedMin={t.estimatedMinutes} timing={timing} isCurrent={isCurrent} isDone={isDone} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {currentTask && (
          <div className="p-3 border-t border-edge space-y-2">
            <div className="label">Now: {currentTask.title}</div>
            {currentTask.whatYoullLearn && (
              <div className="text-[10px] text-muted">📚 {currentTask.whatYoullLearn}</div>
            )}
            {currentTask.instructions && (
              <p className="text-xs leading-relaxed">{currentTask.instructions}</p>
            )}
            {currentTask.hints && currentTask.hints.length > 0 && (
              <Hints hints={currentTask.hints} />
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

function Hints({ hints }: { hints: string[] }) {
  const [revealed, setRevealed] = useState(0);
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted hover:text-text">Need help? ({revealed}/{hints.length})</summary>
      <div className="mt-2 space-y-2">
        {hints.slice(0, revealed).map((h, i) => (
          <div key={i} className="bg-panel2 p-2 rounded text-text/90">
            <span className="text-[10px] text-muted">Hint {i + 1}</span>
            <pre className="whitespace-pre-wrap mt-1 font-mono text-[11px]">{h}</pre>
          </div>
        ))}
        {revealed < hints.length && (
          <button
            className="btn-ghost text-[10px] underline text-accent2"
            onClick={() => setRevealed((n) => n + 1)}
          >
            Reveal next hint
          </button>
        )}
      </div>
    </details>
  );
}

function TaskTimer({
  estimatedMin,
  timing,
  isCurrent,
  isDone,
}: {
  estimatedMin: number;
  timing?: { startedAt: number; completedAt: number | null; elapsedMs: number };
  isCurrent: boolean;
  isDone: boolean;
}) {
  const budget = estimatedMin * 60_000;
  if (isDone && timing) {
    return <span className="text-success">✓ {formatMs(timing.elapsedMs)}</span>;
  }
  if (isCurrent && timing?.startedAt && !timing.completedAt) {
    const elapsed = Date.now() - timing.startedAt;
    const pct = elapsed / budget;
    const color = pct >= 1 ? "text-danger" : pct >= 0.5 ? "text-warn" : "text-text";
    return <span className={color}>⏱ {formatMs(elapsed)} / {estimatedMin}:00</span>;
  }
  return <span>⏱ {estimatedMin}:00</span>;
}

function computeTotalElapsed(timings: Record<string, { startedAt: number; completedAt: number | null; elapsedMs: number }>): number {
  let total = 0;
  const now = Date.now();
  for (const t of Object.values(timings)) {
    if (t.completedAt) total += t.elapsedMs;
    else if (t.startedAt) total += now - t.startedAt;
  }
  return total;
}

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, "0");
  return `${m}:${ss}`;
}
