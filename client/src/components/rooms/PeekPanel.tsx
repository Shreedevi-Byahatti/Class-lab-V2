// Teacher's read-only peek at a single student. Slides over the right
// side of the workspace; closing it returns the teacher to her own work.
// Loads initial state via REST, then live-mirrors every change via the
// Realtime subscription on student_progress.
import { useEffect, useState } from "react";
import { apiGetRoomStudent } from "@/lib/api";
import { subscribeStudentProgress } from "@/lib/realtime/roomPresence";
import { ReadOnlyBlocklyMirror } from "./ReadOnlyBlocklyMirror";

type PeekData = {
  student: { id: string; name: string; grade: number | null };
  progress: {
    project_id: string;
    current_task_id: string | null;
    completed_task_ids: string[];
    total_elapsed_ms: number;
    blocks_json: unknown | null;
    updated_at: string;
  } | null;
};

export function PeekPanel({
  roomId,
  studentId,
  onClose,
}: {
  roomId: string;
  studentId: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<PeekData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [taskTitles, setTaskTitles] = useState<Record<string, string>>({});
  const [taskOrder, setTaskOrder] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    apiGetRoomStudent(roomId, studentId)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e?.message ?? "Failed to load"); });
    return () => { cancelled = true; };
  }, [roomId, studentId]);

  // Live updates — every store-debounce-tick on the student's side
  // becomes a realtime row update here.
  useEffect(() => {
    const unsub = subscribeStudentProgress(studentId, (row) => {
      setData((prev) => prev
        ? { ...prev, progress: { ...(prev.progress ?? { project_id: "" }), ...row } as PeekData["progress"] }
        : prev);
    });
    return unsub;
  }, [studentId]);

  // Project task labels.
  useEffect(() => {
    const projectId = data?.progress?.project_id;
    if (!projectId) return;
    void import(`@/data/projects/${projectId}.json`).then((m) => {
      const tasks = (m.default as { tasks: { id: string; title: string }[] }).tasks ?? [];
      setTaskOrder(tasks.map((t) => t.id));
      setTaskTitles(Object.fromEntries(tasks.map((t) => [t.id, t.title])));
    }).catch(() => {});
  }, [data?.progress?.project_id]);

  return (
    <div
      className="fixed inset-y-0 right-0 z-40 flex flex-col"
      style={{
        width: "min(560px, 92vw)",
        background: "var(--ctp-base)",
        borderLeft: "1px solid var(--ctp-surface0)",
        boxShadow: "-20px 0 60px rgba(0,0,0,0.5)",
        animation: "peek-slide-in 220ms ease-out",
      }}
    >
      <style>{`
        @keyframes peek-slide-in {
          from { transform: translateX(100%); opacity: 0.4; }
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
      <div className="flex items-center justify-between p-4"
           style={{ borderBottom: "1px solid var(--ctp-surface0)" }}>
        <div className="min-w-0">
          {data ? (
            <>
              <div className="text-[10px] font-bold uppercase tracking-wider"
                   style={{ color: "var(--ctp-subtext0)" }}>
                Watching live
              </div>
              <div className="text-[16px] font-extrabold truncate" style={{ color: "var(--ctp-text)" }}>
                {data.student.name}
                {data.student.grade && (
                  <span className="ml-2 text-[11px] font-normal" style={{ color: "var(--ctp-subtext0)" }}>
                    Grade {data.student.grade}
                  </span>
                )}
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: "var(--ctp-subtext0)" }}>
                {labelForTask(taskTitles, taskOrder, data.progress?.current_task_id ?? null)}
                {data.progress && (
                  <> · {data.progress.completed_task_ids.length}/{taskOrder.length || 12} done</>
                )}
              </div>
            </>
          ) : (
            <div className="text-[13px]" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 min-h-0 p-4 overflow-y-auto">
        {error ? (
          <div className="text-[13px]" style={{ color: "var(--ctp-red)" }}>{error}</div>
        ) : (
          <>
            {taskOrder.length > 0 && (
              <StepChecklist
                order={taskOrder}
                titles={taskTitles}
                completed={data?.progress?.completed_task_ids ?? []}
                currentId={data?.progress?.current_task_id ?? null}
              />
            )}
            <ReadOnlyBlocklyMirror
              blocksJson={data?.progress?.blocks_json ?? null}
              height={520}
            />
          </>
        )}
      </div>
    </div>
  );
}

/** Per-step status list. Completion is per-task, not sequential — a kid
 *  can have 1, 2 and 7 done — so the count alone ("3/12") is ambiguous.
 *  This shows exactly which steps are done (✓), where the student is
 *  right now (→), and what's untouched. */
function StepChecklist({
  order,
  titles,
  completed,
  currentId,
}: {
  order: string[];
  titles: Record<string, string>;
  completed: string[];
  currentId: string | null;
}) {
  const done = new Set(completed);
  return (
    <div
      className="mb-3 rounded-lg px-3 py-2"
      style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
        {order.map((id, i) => {
          const isDone = done.has(id);
          const isCurrent = id === currentId;
          return (
            <div
              key={id}
              className="flex items-center gap-2 py-[3px] min-w-0"
              style={{ opacity: isDone || isCurrent ? 1 : 0.55 }}
            >
              <span
                className="w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold"
                style={
                  isDone
                    ? { background: "rgba(166,227,161,0.18)", color: "var(--ctp-green)" }
                    : isCurrent
                      ? { background: "rgba(203,166,247,0.2)", color: "var(--ctp-mauve)" }
                      : { background: "var(--ctp-surface0)", color: "var(--ctp-overlay0)" }
                }
              >
                {isDone ? "✓" : isCurrent ? "→" : i + 1}
              </span>
              <span
                className="text-[11px] truncate"
                style={{
                  color: isCurrent ? "var(--ctp-mauve)" : isDone ? "var(--ctp-text)" : "var(--ctp-subtext0)",
                  fontWeight: isCurrent ? 700 : isDone ? 600 : 400,
                }}
                title={titles[id] ?? id}
              >
                {titles[id] ?? id}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function labelForTask(titles: Record<string, string>, order: string[], id: string | null): string {
  if (!id) return "Hasn't started yet";
  const idx = order.indexOf(id);
  const title = titles[id] ?? id;
  return idx >= 0 ? `Step ${idx + 1}: ${title}` : title;
}
