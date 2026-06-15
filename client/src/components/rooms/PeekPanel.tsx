// Teacher's read-only peek at a single student. Slides over the right
// side of the workspace; closing it returns the teacher to her own work.
// Loads initial state via REST, then live-mirrors every change via the
// Realtime subscription on student_progress.
//
// Every step is a clickable row: the active step shows the LIVE mirror
// (updates as the kid drags blocks); completed steps show the frozen
// snapshot from when the student was on them (blocks_by_task), so the
// teacher can review how any step was solved — or where it went wrong.
import { useEffect, useState } from "react";
import { apiGetRoomStudent } from "@/lib/api";
import { subscribeStudentProgress } from "@/lib/realtime/roomPresence";
import { extractAiImages } from "@/lib/studentArtifacts";
import { ReadOnlyBlocklyMirror } from "./ReadOnlyBlocklyMirror";

type PeekData = {
  student: { id: string; name: string; grade: number | null };
  progress: {
    project_id: string;
    current_task_id: string | null;
    completed_task_ids: string[];
    total_elapsed_ms: number;
    blocks_json: unknown | null;
    blocks_by_task?: Record<string, unknown> | null;
    /** Full state blob — holds the student's AI-generated images. Loaded
     *  by apiGetRoomStudent and kept fresh by the realtime row updates. */
    extra?: Record<string, unknown> | null;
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
  // null = follow the student's live step; a taskId = teacher pinned a step.
  const [pinnedTaskId, setPinnedTaskId] = useState<string | null>(null);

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

  const progress = data?.progress ?? null;
  const liveTaskId = progress?.current_task_id ?? null;
  const selectedTaskId = pinnedTaskId ?? liveTaskId;
  const isLiveView = selectedTaskId === liveTaskId;
  const done = new Set(progress?.completed_task_ids ?? []);

  // Live view mirrors blocks_json (always freshest); pinned steps read
  // the per-step snapshot map.
  const mirrorBlocks = isLiveView
    ? progress?.blocks_json ?? null
    : (progress?.blocks_by_task as Record<string, unknown> | null)?.[selectedTaskId ?? ""] ?? null;

  // AI images the student has made so far — so the teacher can see the
  // output live during class without leaving to the room-detail page.
  // Updates live: the realtime row update carries `extra` too.
  const aiImages = extractAiImages(progress?.extra, progress?.project_id ?? "");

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
        @keyframes peek-live-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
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
                {labelForTask(taskTitles, taskOrder, liveTaskId)}
                {progress && (
                  <> · {progress.completed_task_ids.length}/{taskOrder.length || 12} done</>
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

      {error ? (
        <div className="p-4 text-[13px]" style={{ color: "var(--ctp-red)" }}>{error}</div>
      ) : (
        <div className="flex-1 min-h-0 flex">
          {/* Step rail — every step, vertical, clickable. */}
          <div
            className="w-[190px] shrink-0 overflow-y-auto py-2"
            style={{ borderRight: "1px solid var(--ctp-surface0)", background: "var(--ctp-mantle)" }}
          >
            {taskOrder.map((id, i) => {
              const isDone = done.has(id);
              const isLive = id === liveTaskId;
              const isSelected = id === selectedTaskId;
              const hasSnapshot = isLive
                ? progress?.blocks_json != null
                : (progress?.blocks_by_task as Record<string, unknown> | null)?.[id] != null;
              return (
                <button
                  key={id}
                  onClick={() => setPinnedTaskId(isLive ? null : id)}
                  className="w-full flex items-center gap-2 px-3 py-[7px] text-left transition-colors"
                  style={{
                    background: isSelected ? "rgba(203,166,247,0.12)" : "transparent",
                    borderLeft: isSelected ? "3px solid var(--ctp-mauve)" : "3px solid transparent",
                    opacity: isDone || isLive ? 1 : 0.5,
                    cursor: hasSnapshot || isLive ? "pointer" : "default",
                  }}
                  title={taskTitles[id] ?? id}
                >
                  <span
                    className="w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold"
                    style={
                      isDone
                        ? { background: "rgba(166,227,161,0.18)", color: "var(--ctp-green)" }
                        : isLive
                          ? { background: "rgba(203,166,247,0.2)", color: "var(--ctp-mauve)" }
                          : { background: "var(--ctp-surface0)", color: "var(--ctp-overlay0)" }
                    }
                  >
                    {isDone ? "✓" : i + 1}
                  </span>
                  <span
                    className="text-[11px] truncate flex-1"
                    style={{
                      color: isLive ? "var(--ctp-mauve)" : isDone ? "var(--ctp-text)" : "var(--ctp-subtext0)",
                      fontWeight: isLive || isSelected ? 700 : isDone ? 600 : 400,
                    }}
                  >
                    {taskTitles[id] ?? id}
                  </span>
                  {isLive && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        background: "var(--ctp-green)",
                        animation: "peek-live-pulse 1.6s ease-in-out infinite",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Mirror — live for the active step, frozen snapshot otherwise. */}
          <div className="flex-1 min-w-0 flex flex-col p-3 overflow-y-auto">
            <div className="flex items-center gap-2 mb-2 shrink-0">
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={
                  isLiveView
                    ? { background: "rgba(166,227,161,0.15)", color: "var(--ctp-green)" }
                    : { background: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }
                }
              >
                {isLiveView ? "● Live" : "Snapshot"}
              </span>
              <span className="text-[12px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
                {selectedTaskId ? taskTitles[selectedTaskId] ?? selectedTaskId : "—"}
              </span>
              {!isLiveView && (
                <button
                  className="ml-auto text-[11px] font-bold shrink-0"
                  style={{ color: "var(--ctp-mauve)" }}
                  onClick={() => setPinnedTaskId(null)}
                >
                  Back to live →
                </button>
              )}
            </div>
            <ReadOnlyBlocklyMirror
              blocksJson={mirrorBlocks}
              height={520}
            />
            {!isLiveView && mirrorBlocks == null && (
              <div className="text-[11px] mt-2" style={{ color: "var(--ctp-overlay0)" }}>
                No snapshot for this step — the student hasn't worked on it yet
                (snapshots are kept from this point forward).
              </div>
            )}
            {aiImages.length > 0 && (
              <div
                className="mt-3 rounded-lg p-3 shrink-0"
                style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider mb-2"
                     style={{ color: "var(--ctp-subtext0)" }}>
                  🎨 AI creations
                </div>
                <div className="flex flex-wrap gap-2">
                  {aiImages.map((img) => (
                    <a
                      key={img.url}
                      href={img.url}
                      target="_blank"
                      rel="noreferrer"
                      title={img.prompt ? `"${img.prompt}"` : img.slot}
                      className="block rounded-lg overflow-hidden shrink-0"
                      style={{ border: "1px solid var(--ctp-surface0)", width: 88, height: 88 }}
                    >
                      <img
                        src={img.url}
                        alt={img.prompt ?? img.slot}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function labelForTask(titles: Record<string, string>, order: string[], id: string | null): string {
  if (!id) return "Hasn't started yet";
  const idx = order.indexOf(id);
  const title = titles[id] ?? id;
  return idx >= 0 ? `Step ${idx + 1}: ${title}` : title;
}
