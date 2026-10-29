// Teacher's read-only peek at a single student. Slides over the right
// side of the workspace; closing it returns the teacher to her own work.
// Loads initial state via REST, then live-mirrors every change via the
// Realtime subscription on student_progress.
//
// Every step is a clickable row: the active step shows the LIVE mirror
// (updates as the kid drags blocks); completed steps show the frozen
// snapshot from when the student was on them (blocks_by_task), so the
// teacher can review how any step was solved, or where it went wrong.
import { useEffect, useRef, useState } from "react";
import { apiGetRoomStudent, type RoomAlert } from "@/lib/api";
import { subscribeStudentAlerts, subscribeStudentProgress, subscribeStudentQuizEvents } from "@/lib/realtime/roomPresence";
import { AlertDetails } from "./TeacherAlerts";
import { extractAiImages } from "@/lib/studentArtifacts";
import { ReadOnlyBlocklyMirror } from "./ReadOnlyBlocklyMirror";
import { DoodlePeek } from "./DoodlePeek";
import { HatchPeek } from "./HatchPeek";
import { isDoodleProject } from "@/lib/doodleWorld";
import { CodeView, ChatView, NowBar, StepContent, lookingAtOf, stepKind, type PeekTask } from "./PeekWorkViews";

type PeekData = {
  student: { id: string; name: string; grade: number | null };
  progress: {
    project_id: string;
    current_task_id: string | null;
    completed_task_ids: string[];
    total_elapsed_ms: number;
    blocks_json: unknown | null;
    blocks_by_task?: Record<string, unknown> | null;
    /** Full state blob, holds the student's AI-generated images. Loaded
     *  by apiGetRoomStudent and kept fresh by the realtime row updates. */
    extra?: Record<string, unknown> | null;
    updated_at: string;
  } | null;
  quizEvents?: QuizEventPayload[];
  /** Every flagged Concy message from this child, newest first. */
  alerts?: RoomAlert[];
};

type QuizEventPayload = {
  payload: {
    taskId?: string | null;
    beatIndex?: number;
    question?: string;
    optionLabel?: string;
    correct?: boolean;
    correctLabel?: string;
    attempt?: number;
    revealed?: boolean;
  };
  created_at: string;
};

type TaskTiming = { startedAt?: number; completedAt?: number | null; elapsedMs?: number };

function fmtDuration(ms: number | undefined): string {
  if (!ms || ms < 1000) return ms ? "<1s" : ",";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem ? `${m}m ${rem}s` : `${m}m`;
}

export function PeekPanel({
  roomId,
  studentId,
  projectId: roomProjectId,
  onClose,
}: {
  roomId: string;
  studentId: string;
  /** The room's active lesson, so the steps show even before the child has
   *  opened it (then there is no saved progress to read the lesson from). */
  projectId?: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<PeekData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [taskTitles, setTaskTitles] = useState<Record<string, string>>({});
  const [taskOrder, setTaskOrder] = useState<string[]>([]);
  const [quizTaskIds, setQuizTaskIds] = useState<Set<string>>(new Set());
  // Each step's own words (title, task, first teaching lines), so a step with no
  // saved work still shows what the child is looking at (never a blank box).
  const [tasksById, setTasksById] = useState<Record<string, PeekTask>>({});
  // "work" = the child's work / step; "chat" = their Concy chat (its own tab,
  // so it never shows on a shared screen unless the teacher opens it).
  const [tab, setTab] = useState<"work" | "chat">("work");
  // codeLab lessons have no Blockly workspace → the mirror is always empty.
  // Match RoomDetailPage: skip it and show a neutral note instead.
  const [isCodeLesson, setIsCodeLesson] = useState(false);
  // null = follow the student's live step; a taskId = teacher pinned a step.
  const [pinnedTaskId, setPinnedTaskId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiGetRoomStudent(roomId, studentId)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e?.message ?? "Failed to load"); });
    return () => { cancelled = true; };
  }, [roomId, studentId]);

  // Live updates, every store-debounce-tick on the student's side
  // becomes a realtime row update here.
  const projectRef = useRef<string | null>(null);
  projectRef.current = data?.progress?.project_id ?? roomProjectId ?? null;
  useEffect(() => {
    const unsub = subscribeStudentProgress(studentId, (row) => {
      // Rows are per lesson: a save from another lesson must not replace this view.
      const rowProject = (row as { project_id?: string }).project_id;
      if (rowProject && projectRef.current && rowProject !== projectRef.current) return;
      setData((prev) => prev
        ? { ...prev, progress: { ...(prev.progress ?? { project_id: "" }), ...row } as PeekData["progress"] }
        : prev);
    });
    return unsub;
  }, [studentId]);

  // Live quiz answers, the initial fetch is a snapshot, so without this the
  // checkpoint review would freeze at panel-open time. Append each new
  // quiz_answer as the child submits (matches the {payload} shape from the
  // /rooms/:id/students/:id fetch).
  useEffect(() => {
    const unsub = subscribeStudentQuizEvents(studentId, (answerPayload) => {
      setData((prev) => prev
        ? { ...prev, quizEvents: [...(prev.quizEvents ?? []), { payload: answerPayload } as QuizEventPayload] }
        : prev);
    });
    return unsub;
  }, [studentId]);

  // Live alerts: a flagged Concy message appears here as the child sends it.
  useEffect(() => {
    const unsub = subscribeStudentAlerts(studentId, (row) => {
      const p = row.payload;
      const alert: RoomAlert = {
        id: String(row.id),
        studentId,
        at: row.created_at,
        surface: p.surface ?? "concy",
        category: p.input?.flag ?? null,
        disclosure: !!p.input?.disclosure,
        question: p.question ?? "",
        reply: p.reply ?? null,
        task: p.task ?? null,
        projectId: p.projectId ?? null,
      };
      setData((prev) => prev && !(prev.alerts ?? []).some((a) => a.id === alert.id)
        ? { ...prev, alerts: [alert, ...(prev.alerts ?? [])] }
        : prev);
    });
    return unsub;
  }, [studentId]);

  // Project task labels.
  useEffect(() => {
    const projectId = data?.progress?.project_id ?? roomProjectId;
    if (!projectId) return;
    void import(`@/data/projects/${projectId}.json`).then((m) => {
      const lesson = m.default as { sidebarMode?: string; tasks: ({ id: string; title: string; stepType?: string; stageType?: string; instructions?: string; stageConfig?: { kind?: string } } & Record<string, unknown>)[] };
      const tasks = lesson.tasks ?? [];
      setTasksById(Object.fromEntries(tasks.map((t) => [t.id, {
        id: t.id,
        title: t.title,
        instructions: typeof t.instructions === "string" ? t.instructions : undefined,
        stepType: t.stepType,
        stageType: t.stageType,
        lookingAt: lookingAtOf(t),
      }])));
      setIsCodeLesson(lesson.sidebarMode === "codeLab");
      setTaskOrder(tasks.map((t) => t.id));
      setTaskTitles(Object.fromEntries(tasks.map((t) => [t.id, t.title])));
      setQuizTaskIds(new Set(
        tasks.filter((t) => t.stepType === "checkpoint" || t.stageConfig?.kind === "checkpoint").map((t) => t.id),
      ));
    }).catch(() => {});
  }, [data?.progress?.project_id, roomProjectId]);

  const progress = data?.progress ?? null;
  const liveTaskId = progress?.current_task_id ?? null;
  const selectedTaskId = pinnedTaskId ?? liveTaskId;
  const isLiveView = selectedTaskId === liveTaskId;
  const done = new Set(progress?.completed_task_ids ?? []);

  // Live view mirrors blocks_json (always freshest); pinned steps read
  // the per-step snapshot map.
  const savedBlocks = isLiveView
    ? progress?.blocks_json ?? null
    : (progress?.blocks_by_task as Record<string, unknown> | null)?.[selectedTaskId ?? ""] ?? null;
  // On a story or slide step the live blocks are left over from an earlier
  // step; show what the child is looking at instead.
  const onSlides = !!tasksById[selectedTaskId ?? ""] &&
    (tasksById[selectedTaskId ?? ""].stageType === "teach" || tasksById[selectedTaskId ?? ""].stepType === "story");
  const mirrorBlocks = onSlides ? null : savedBlocks;

  const extra = (progress?.extra ?? {}) as {
    codeBuffers?: Record<string, string>;
    taskAttempts?: Record<string, number>;
    wonTaskIds?: string[];
    chatMessages?: { role: string; content: string }[];
  };
  // Code lessons: the child's files, live (saved on every edit), in lesson order.
  const rawBuffers = isCodeLesson ? (extra.codeBuffers ?? {}) : {};
  const orderOf = (k: string) => { const i = taskOrder.indexOf(k); return i < 0 ? taskOrder.length : i; };
  const codeKeys = Object.keys(rawBuffers).sort((a, b) => orderOf(a) - orderOf(b));
  const codeBuffers = Object.fromEntries(codeKeys.map((k) => [k, rawBuffers[k]]));
  // the step the teacher is looking at IS a code file
  const codeOnStep = !!selectedTaskId && codeKeys.includes(selectedTaskId);
  const codeFile = codeOnStep ? `${selectedTaskId}${selectedTaskId!.includes(".") ? "" : ".py"}` : undefined;
  const attempts = extra.taskAttempts ?? {};
  const won = new Set(extra.wonTaskIds ?? []);
  const chat = extra.chatMessages ?? [];
  const selectedTask = selectedTaskId ? tasksById[selectedTaskId] : undefined;
  // My Hatch lessons (blip-*): their ledger rides in the saved state
  const isHatchLesson = !!(extra as { hatch?: unknown }).hatch ||
    (data?.progress?.project_id ?? roomProjectId ?? "").startsWith("blip-");

  // AI images the student has made so far, so the teacher can see the
  // output live during class without leaving to the room-detail page.
  // Updates live: the realtime row update carries `extra` too.
  const aiImages = extractAiImages(progress?.extra, progress?.project_id ?? "");

  // Per-step time taken (from the student's taskTimings, carried in `extra`).
  const timings = (progress?.extra as { taskTimings?: Record<string, TaskTiming> } | null)?.taskTimings ?? {};

  // Checkpoint review: the child's FINAL answer per question on the selected
  // step (events are ordered ascending, so the last write per beat wins).
  const isQuizStep = !!selectedTaskId && quizTaskIds.has(selectedTaskId);
  const quizForStep = (() => {
    if (!selectedTaskId) return [] as ({ beatIndex: number } & QuizEventPayload["payload"])[];
    const byBeat = new Map<number, QuizEventPayload["payload"]>();
    for (const e of data?.quizEvents ?? []) {
      if (e.payload?.taskId !== selectedTaskId) continue;
      const b = e.payload?.beatIndex;
      if (typeof b === "number") byBeat.set(b, e.payload);
    }
    return [...byBeat.entries()].sort((a, b) => a[0] - b[0]).map(([beatIndex, p]) => ({ beatIndex, ...p }));
  })();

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
          {/* Step rail, every step, vertical, clickable. */}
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
                  {timings[id]?.elapsedMs ? (
                    <span className="text-[9px] tabular-nums shrink-0" style={{ color: "var(--ctp-overlay0)" }}>
                      {fmtDuration(timings[id]?.elapsedMs)}
                    </span>
                  ) : null}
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

          {/* Mirror, live for the active step, frozen snapshot otherwise. */}
          <div className="flex-1 min-w-0 flex flex-col p-3 overflow-y-auto">
            {(data?.alerts?.length ?? 0) > 0 && (
              <details className="mb-3 shrink-0" open data-testid="peek-alerts">
                <summary className="text-[10px] font-bold uppercase tracking-wider cursor-pointer mb-2" style={{ color: "var(--ctp-red)" }}>
                  🔔 Alerts ({data!.alerts!.length})
                </summary>
                <div className="flex flex-col gap-2">
                  {data!.alerts!.map((a) => <AlertDetails key={a.id} alert={a} />)}
                </div>
              </details>
            )}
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
                {selectedTaskId ? taskTitles[selectedTaskId] ?? selectedTaskId : "Not started"}
              </span>
              {selectedTaskId && timings[selectedTaskId]?.elapsedMs ? (
                <span className="text-[11px] tabular-nums shrink-0" style={{ color: "var(--ctp-subtext0)" }}>
                  ⏱ {fmtDuration(timings[selectedTaskId]?.elapsedMs)}
                </span>
              ) : null}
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
            <NowBar
              kind={stepKind(selectedTask, { codeLab: isCodeLesson, hasBlocks: mirrorBlocks != null, quiz: isQuizStep, file: codeFile })}
              timeOnStep={selectedTaskId ? timings[selectedTaskId]?.elapsedMs : undefined}
              tries={selectedTaskId ? attempts[selectedTaskId] : undefined}
              won={!!selectedTaskId && won.has(selectedTaskId)}
              updatedAt={isLiveView ? progress?.updated_at : undefined}
            />
            <div className="flex gap-1 mb-2 shrink-0" role="tablist">
              {(["work", "chat"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                  style={tab === t
                    ? { background: "rgba(203,166,247,0.18)", color: "var(--ctp-mauve)" }
                    : { background: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
                >
                  {t === "work" ? "Work" : `Concy chat${chat.length ? ` (${chat.length})` : ""}`}
                </button>
              ))}
            </div>
            {tab === "chat" ? (
              <ChatView messages={chat} />
            ) : isQuizStep ? (
              <QuizReview answers={quizForStep} />
            ) : isDoodleProject(data?.progress?.project_id) ? (
              /* Teach the Machine L1-L6 draw on a canvas bench, not Blockly —
                 the mirror below would be a blank workspace on exactly the
                 steps the teacher is supposed to be watching. */
              /* The step first (most doodle steps are slides or paper work),
                 then the drawing evidence the panel already shows. A world
                 step (L8/L10) is a block program: its blocks come first. */
              <div className="flex flex-col gap-2">
                <StepContent task={selectedTask} first={taskOrder[0] ? tasksById[taskOrder[0]] : undefined} />
                {selectedTask?.stageType === "world" && mirrorBlocks != null && (
                  <ReadOnlyBlocklyMirror blocksJson={mirrorBlocks} height={320} />
                )}
                <DoodlePeek extra={data?.progress?.extra} taskId={selectedTaskId} />
              </div>
            ) : isHatchLesson ? (
              /* My Hatch (Grades 3-5): the step, then the child's drawings,
                 test sets and latest run from their saved ledger. */
              <div className="flex flex-col gap-2">
                <StepContent task={selectedTask} first={taskOrder[0] ? tasksById[taskOrder[0]] : undefined} />
                <HatchPeek extra={data?.progress?.extra} taskId={selectedTaskId} live={isLiveView} />
              </div>
            ) : mirrorBlocks != null || codeOnStep ? (
              /* The child's own work on this step: their blocks (BlockLab, or the
                 block canvas inside a code lesson) and/or this step's file, live. */
              <div className="flex flex-col gap-2">
                {mirrorBlocks != null && (
                  <ReadOnlyBlocklyMirror blocksJson={mirrorBlocks} height={codeOnStep ? 300 : 460} />
                )}
                {codeOnStep && <CodeView buffers={codeBuffers} preferKey={selectedTaskId} height={mirrorBlocks != null ? 300 : 460} />}
              </div>
            ) : codeKeys.length > 0 ? (
              /* A code lesson on a step that isn't a file (a form, a reading
                 page): the step first, then the child's files below. */
              <div className="flex flex-col gap-2">
                <StepContent task={selectedTask} />
                <div className="text-[10px] font-bold uppercase tracking-wider mt-1" style={{ color: "var(--ctp-subtext0)" }}>
                  Their code files
                </div>
                <CodeView buffers={codeBuffers} preferKey={null} height={300} />
              </div>
            ) : (
              /* No saved work to draw on this step (slides, a board, not started):
                 show what the child is looking at, never an empty box. */
              <StepContent
                task={selectedTask}
                first={taskOrder[0] ? tasksById[taskOrder[0]] : undefined}
                note={!isLiveView && !onSlides && !isDoodleProject(data?.progress?.project_id)
                  ? "No saved work for this step yet (snapshots are kept from when the student works on it)."
                  : undefined}
              />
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

/** Per-student checkpoint review, the child's final answer to each question:
 *  what they picked (✓/✗), the correct answer when wrong, and how they got
 *  there (first try / retry / revealed). */
function QuizReview({ answers }: { answers: ({ beatIndex: number } & QuizEventPayload["payload"])[] }) {
  if (answers.length === 0) {
    return (
      <div className="text-[12px] italic mt-2" style={{ color: "var(--ctp-overlay0)" }}>
        No answers yet, the student hasn't taken this Quiz Check.
      </div>
    );
  }
  const right = answers.filter((a) => a.correct).length;
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-subtext0)" }}>
        Quiz Check · {right}/{answers.length} correct
      </div>
      {answers.map((a) => (
        <div
          key={a.beatIndex}
          className="rounded-lg p-2.5"
          style={{
            background: "var(--ctp-mantle)",
            border: `1px solid ${a.correct ? "rgba(166,227,161,0.45)" : "rgba(243,139,168,0.45)"}`,
          }}
        >
          <div className="text-[12px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
            {a.question || `Question ${a.beatIndex + 1}`}
          </div>
          <div className="flex items-center gap-1.5 text-[12px]">
            <span aria-hidden>{a.correct ? "✅" : "❌"}</span>
            <span style={{ color: a.correct ? "var(--ctp-green)" : "var(--ctp-red)" }}>
              {a.optionLabel || ","}
            </span>
          </div>
          {!a.correct && a.correctLabel ? (
            <div className="text-[11px] mt-0.5" style={{ color: "var(--ctp-subtext0)" }}>
              Correct answer: {a.correctLabel}
            </div>
          ) : null}
          <div className="text-[10px] mt-1" style={{ color: "var(--ctp-overlay0)" }}>
            {a.revealed
              ? "Answer was revealed"
              : a.attempt && a.attempt > 1
                ? `Got it on try ${a.attempt}`
                : "First try"}
          </div>
        </div>
      ))}
    </div>
  );
}
