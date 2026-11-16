// Room detail, the teacher's view of a single room. Two zones:
//   • Roster overview (everyone's current step + last-active)
//   • Click a student → read-only Blockly mirror of their workspace
// The "Enter room" button puts the teacher INTO the project, scoped to
// this room's progress (her sandbox state stays untouched).
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  apiAddRoomStudents,
  apiArchiveRoom,
  apiGetRoom,
  apiGetRoomStudent,
  apiSetRoomLesson,
  type RoomDetail,
  type RoomDetailProgress,
  type RoomDetailStudent,
} from "@/lib/api";
import { MODULES, type ModuleData, type ModuleLesson } from "@/lib/moduleManifests";
import { pickRoomModule, pickableModules } from "@/lib/roomModule";
import { getLesson, isModuleLive, isStudentVisible } from "@/lib/catalog";
import { enterRoom } from "@/lib/roomContext";
import { GRADE_OPTIONS, gradeLabel } from "@/lib/grade";
import { buildPlayLinkShare } from "@/lib/playLink";
import { extractAiImages, type StudentAiImage } from "@/lib/studentArtifacts";
import { BuddyChecksPanel } from "@/components/rooms/BuddyChecksPanel";
const PeekPanel = lazy(() => import("@/components/rooms/PeekPanel").then((m) => ({ default: m.PeekPanel })));
import { subscribeRoomProgress } from "@/lib/realtime/roomPresence";

export function RoomDetailPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<RoomDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskTitles, setTaskTitles] = useState<Record<string, string>>({});
  const [taskOrder, setTaskOrder] = useState<string[]>([]);
  // Learner-level milestones the lesson declares (task.milestone), in order.
  const [milestones, setMilestones] = useState<RoomMilestone[]>([]);
  const [projectTitle, setProjectTitle] = useState<string | null>(null);
  // AI images the selected student generated. Fetched lazily (one student
  // at a time) via the per-student detail endpoint, which returns the full
  // `extra` blob; the bulk room list deliberately omits it to stay light.
  const [aiImages, setAiImages] = useState<{ studentId: string; images: StudentAiImage[] } | null>(null);

  async function refresh() {
    try {
      const r = await apiGetRoom(roomId);
      setData(r);
      // Only auto-select on first load; a functional update reads the CURRENT
      // selection so polling never overrides the teacher's chosen student.
      setSelectedId((cur) => cur ?? (r.students[0]?.id ?? null));
    } catch (e: any) {
      setError(e?.message ?? "Failed to load room");
    }
  }
  // Auto-refresh: poll the durable roster (last_seen_at + progress) every ~9s so
  // the view is actually live (it was a one-shot fetch despite the "Auto-
  // refreshing" label). Paused when the teacher's tab is hidden.
  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => { if (!document.hidden) void refresh(); }, 9000);
    const onVis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Live progress, ONE room-scoped realtime channel (migration 013) merges
  // each student's latest progress instantly, on top of the ~9s poll floor. One
  // channel for the whole room, so it costs the same at 2 or 20 students.
  useEffect(() => {
    if (!roomId) return;
    const unsub = subscribeRoomProgress(roomId, (row) => {
      setData((prev) => {
        if (!prev || row.project_id !== prev.room.projectId) return prev;
        const exists = prev.progress.some((p) => p.student_id === row.student_id);
        const progress = exists
          ? prev.progress.map((p) => (p.student_id === row.student_id ? ({ ...p, ...row } as RoomDetailProgress) : p))
          : [...prev.progress, row as unknown as RoomDetailProgress];
        return { ...prev, progress };
      });
    });
    return unsub;
  }, [roomId]);

  // Pull the project's task list for nice "Step 6: Sparky's Cave" labels.
  useEffect(() => {
    if (!data?.room.projectId) return;
    void import(`@/data/projects/${data.room.projectId}.json`).then((m) => {
      const lesson = m.default as { title?: string; sidebarMode?: string; tasks: ({ id: string; title: string; stepType?: string; stageType?: string; instructions?: string; milestone?: { title: string } } & Record<string, unknown>)[] };
      const tasks = lesson.tasks ?? [];
      setTaskOrder(tasks.map((t) => t.id));
      setMilestones(tasks.flatMap((t) => (t.milestone ? [{ taskId: t.id, title: t.milestone.title }] : [])));
      setTaskTitles(Object.fromEntries(tasks.map((t) => [t.id, t.title])));
      setProjectTitle(lesson.title ?? null);
    }).catch(() => {});
  }, [data?.room.projectId]);

  const selectedUpdatedAt = selectedId ? (data?.progress ?? []).find((p) => p.student_id === selectedId)?.updated_at : undefined;

  const progressByStudent = useMemo(() => {
    const m = new Map<string, RoomDetailProgress>();
    (data?.progress ?? []).forEach((p) => m.set(p.student_id, p));
    return m;
  }, [data]);

  // When the teacher selects a student, pull their detail blob and extract
  // any AI-generated images so she can see what the kid actually made.
  useEffect(() => {
    if (!selectedId || !roomId) { setAiImages(null); return; }
    let cancelled = false;
    void apiGetRoomStudent(roomId, selectedId)
      .then((res) => {
        if (cancelled) return;
        const projectId = res.progress?.project_id ?? data?.room.projectId ?? "";
        setAiImages({ studentId: selectedId, images: extractAiImages(res.progress?.extra, projectId) });
      })
      .catch(() => { if (!cancelled) setAiImages({ studentId: selectedId, images: [] }); });
    return () => { cancelled = true; };
    // the selected child's progress row changing (poll or realtime) refreshes it
  }, [selectedId, roomId, data?.room.projectId, selectedUpdatedAt]);

  if (error) {
    return (
      <div className="h-full grid place-items-center" style={{ background: "var(--ctp-base)" }}>
        <div className="text-center">
          <div className="text-4xl mb-3">🪐</div>
          <div className="text-[15px] font-bold" style={{ color: "var(--ctp-text)" }}>{error}</div>
          <Link to="/rooms" className="text-[13px] mt-2 inline-block" style={{ color: "var(--ctp-blue)" }}>
            All rooms
          </Link>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="h-full grid place-items-center" style={{ background: "var(--ctp-base)" }}>
        <div className="text-[13px] animate-pulse" style={{ color: "var(--ctp-overlay0)" }}>Loading room…</div>
      </div>
    );
  }

  const selected = data.students.find((s) => s.id === selectedId) ?? null;
  const selectedProgress = selected ? progressByStudent.get(selected.id) ?? null : null;

  const studentCountLabel =
    data.students.length === 1 ? "1 student" : `${data.students.length} students`;
  // A paid class whose live lesson no child can open: gone from the build (Suneet's staging QA room sat on an
  // 11-09 draft, 2026-11-15) or unpublished. Entering it led to "This project isn't available" under a title that
  // read "Loading…" forever, so say it and send the teacher to the picker instead.
  const noLiveLesson = data.room.type === "paid" && !isStudentVisible(data.room.projectId);

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <button onClick={() => navigate("/rooms")} className="text-[12px] mb-2"
                    style={{ color: "var(--ctp-blue)" }}>
              ← All rooms
            </button>
            {/* Plain h1, matches Portfolio / Library / Concepts. No more
                hero-text gradient title. */}
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
              {data.room.name}
            </h1>
            <div className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {noLiveLesson
                ? <span style={{ color: "var(--ctp-peach)" }}>No live lesson: pick one to start this class</span>
                : projectTitle ?? "Loading…"} · {studentCountLabel}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {data.room.type === "paid" && (
              <LessonSelector room={data.room} onChanged={() => void refresh()} />
            )}
            {/* Demo rooms only, a paid classroom is school-provisioned, so the
                teacher can't delete it (mirrors the hidden add-student form). */}
            {data.room.type !== "paid" && (
              <DeleteRoomButton roomId={data.room.id} onDeleted={() => navigate("/rooms")} />
            )}
            <button
              onClick={() => enterRoom(data.room.id, `/projects/${data.room.projectId}`)}
              disabled={noLiveLesson}
              title={noLiveLesson ? "Pick a lesson first" : undefined}
              className="px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: noLiveLesson ? "none" : "0 6px 18px rgba(255,45,135,0.4)",
                opacity: noLiveLesson ? 0.45 : 1,
                cursor: noLiveLesson ? "not-allowed" : "pointer",
              }}
            >
              {noLiveLesson ? "Pick a lesson first" : "Enter room →"}
            </button>
          </div>
        </div>

        {data.students.length === 0 ? (
          <div className="rounded-lg p-10 text-center"
               style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
            <div className="text-5xl mb-3">👋</div>
            <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
              No students yet
            </div>
            <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              {data.room.type === "paid"
                ? "Students are added to this classroom by your school."
                : "Add your first student to mint a play link."}
            </div>
            {data.room.type !== "paid" && (
              <div className="max-w-xs mx-auto text-left">
                <AddStudentForm roomId={data.room.id} onAdded={refresh} />
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-6" style={{ gridTemplateColumns: "minmax(260px, 320px) 1fr" }}>
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider"
                   style={{ color: "var(--ctp-subtext0)" }}>
                Students
              </div>
              {data.students.map((s) => {
                const p = progressByStudent.get(s.id);
                return (
                  <StudentRow
                    key={s.id}
                    student={s}
                    progress={p ?? null}
                    selected={s.id === selectedId}
                    onSelect={() => setSelectedId(s.id)}
                    taskTitles={taskTitles}
                    taskOrder={taskOrder}
                    milestones={milestones}
                  />
                );
              })}
              {/* Paid classrooms are rostered from the backend, the teacher
                  cannot add students; only demo rooms mint their own. */}
              {data.room.type !== "paid" && (
                <AddStudentForm roomId={data.room.id} onAdded={refresh} />
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <div className="text-[10px] font-bold uppercase tracking-wider"
                     style={{ color: "var(--ctp-subtext0)" }}>
                  Live workspace
                </div>
                {selected && (
                  <div className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
                    Auto-refreshing · <button onClick={refresh}
                      className="font-semibold transition-colors"
                      style={{ color: "var(--ctp-mauve)" }}
                      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}>
                      refresh now
                    </button>
                  </div>
                )}
              </div>

              {selected ? (
                <>
                  <div className="rounded-lg p-3 mb-2"
                       style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
                    <div className="text-[15px] font-semibold" style={{ color: "var(--ctp-text)" }}>
                      {selected.name}
                      {selected.grade != null && (
                        <span className="ml-2 text-[11px] font-normal" style={{ color: "var(--ctp-subtext0)" }}>
                          {gradeLabel(selected.grade)}
                        </span>
                      )}
                    </div>
                    {selectedProgress && (
                      <div className="text-[11px] mt-1" style={{ color: "var(--ctp-overlay0)" }}>
                        {labelForTask(taskTitles, taskOrder, selectedProgress.current_task_id)}
                        {" · "}
                        {selectedProgress.completed_task_ids.length}/{taskOrder.length || 12} done
                        {" · "}
                        {Math.round(selectedProgress.total_elapsed_ms / 60000)} min spent
                        <MilestoneChip milestones={milestones} taskOrder={taskOrder} done={selectedProgress.completed_task_ids} />
                      </div>
                    )}
                  </div>
                  {/* The same live view as the avatar strip's panel (every lab
                      format, quiz answers, Hatch and Doodle work), drawn in
                      place. It used to be a second, weaker copy that showed a
                      quiz or celebration step over leftover blocks. */}
                  <Suspense fallback={<div className="text-[12px]" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>}>
                    {/* keyed by the lesson too: switching the room's lesson must reload the panel (it kept the old
                        lesson's steps until the teacher re-picked the child) */}
                    <PeekPanel key={`${selected.id}:${data.room.projectId}`} inline roomId={data.room.id} studentId={selected.id} projectId={data.room.projectId ?? undefined} updatedAt={selectedUpdatedAt} />
                  </Suspense>
                  {aiImages?.studentId === selected.id && aiImages.images.length > 0 && (
                    <StudentAiGallery images={aiImages.images} />
                  )}
                </>
              ) : (
                <div className="text-[13px] text-center py-8" style={{ color: "var(--ctp-overlay0)" }}>
                  Click a student on the left to see their workspace.
                </div>
              )}
            </div>
          </div>
        )}
        {/* M8 D9: hidden unless a child has submitted a buddy check */}
        <BuddyChecksPanel roomId={data.room.id} />
      </div>
    </div>
  );
}

/** Thumbnail strip of the student's AI creations, shown under the workspace
 *  mirror so the teacher can see what the kid actually generated. Click a
 *  thumbnail to open the full image in a new tab. */
function StudentAiGallery({ images }: { images: StudentAiImage[] }) {
  return (
    <div className="rounded-lg p-3 mt-2"
         style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2"
           style={{ color: "var(--ctp-subtext0)" }}>
        🎨 AI creations
      </div>
      <div className="flex flex-wrap gap-2">
        {images.map((img) => (
          <a
            key={img.url}
            href={img.url}
            target="_blank"
            rel="noreferrer"
            title={img.prompt ? `"${img.prompt}"` : img.slot}
            className="block rounded-lg overflow-hidden shrink-0"
            style={{ border: "1px solid var(--ctp-surface0)", width: 96, height: 96 }}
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
  );
}

type RoomMilestone = { taskId: string; title: string };

/** The title a child has EARNED in the lesson's own story (its mid-lesson
 *  ranks), or "Shipped" once the final step is done. A title, never a
 *  slow/medium label. Nothing for lessons without ranks, or before the first. */
function MilestoneChip({ milestones, taskOrder, done, row }: { milestones: RoomMilestone[]; taskOrder: string[]; done: string[]; row?: boolean }) {
  if (!milestones.length) return null;
  const last = taskOrder[taskOrder.length - 1];
  const shipped = !!last && done.includes(last);
  // Reached = the milestone step is done AND every earlier milestone is too:
  // a child who jumped ahead to step 9 but never finished step 7 is not "Core".
  let reached: RoomMilestone | undefined;
  for (const m of milestones) {
    if (!done.includes(m.taskId)) break;
    reached = m;
  }
  if (!shipped && !reached) return null;
  const label = shipped ? "🚀 Shipped" : `🏅 ${reached!.title}`;
  const chip = (
    <span
      title={shipped ? "Finished the whole project and shipped it." : `Earned "${reached!.title}"`}
      className="ml-1.5 inline-block rounded-full font-bold align-middle"
      style={{ fontSize: 10, padding: "1px 7px", background: shipped ? "#e6f7ec" : "#f1e9ff", color: shipped ? "#1f7a3d" : "#6b3fb3" }}
    >
      {label}
    </span>
  );
  // `row`: its own line in a student row, only when there is a chip (no
  // empty gap for a child who has not reached a milestone yet).
  return row ? <div className="mb-1.5 -ml-1.5">{chip}</div> : chip;
}

function labelForTask(titles: Record<string, string>, order: string[], id: string | null): string {
  if (!id) return "Hasn't started yet";
  const idx = order.indexOf(id);
  const title = titles[id] ?? id;
  return idx >= 0 ? `Step ${idx + 1}: ${title}` : title;
}

function StudentRow({
  student,
  progress,
  selected,
  onSelect,
  taskTitles,
  taskOrder,
  milestones,
}: {
  student: RoomDetailStudent;
  progress: RoomDetailProgress | null;
  selected: boolean;
  onSelect: () => void;
  taskTitles: Record<string, string>;
  taskOrder: string[];
  milestones: RoomMilestone[];
}) {
  const completed = progress?.completed_task_ids.length ?? 0;
  const total = taskOrder.length || 12;
  const minutes = progress ? Math.round(progress.total_elapsed_ms / 60000) : 0;
  const lastSeen = student.last_seen_at ? humanAge(new Date(student.last_seen_at)) : null;
  // "active now" = a very recent last_seen_at. The ~15s student heartbeat keeps
  // this fresh for a working student even if their realtime socket dropped, so
  // this is the reliable liveness signal (not the fragile WebSocket presence).
  const activeNow = !!student.last_seen_at && Date.now() - new Date(student.last_seen_at).getTime() < 35_000;
  const [copied, setCopied] = useState(false);
  const playUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/play/${student.token}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(buildPlayLinkShare(student.name, playUrl));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {/* ignore */}
  }

  // Status palette mirrors Portfolio's exact convention:
  //   green  = Completed (everything done)
  //   yellow = In progress (the vibrant orange-yellow you see on Portfolio's
  //            "IN PROGRESS" pill)
  //   muted  = Not started (overlay1, visible enough to read, not loud)
  const status = completed >= total && total > 0
    ? { color: "var(--ctp-green)",    label: "Completed" }
    : completed > 0
      ? { color: "var(--ctp-yellow)", label: "In progress" }
      : { color: "var(--ctp-overlay1)", label: "Not started" };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelect(); }}
      className="w-full text-left rounded-lg p-3 transition-colors cursor-pointer"
      style={{
        // Selected stays on mantle (same surface as unselected) so the
        // overlay0 meta text keeps its crispness; selection is signalled by
        // a mauve LEFT-border accent + slight border-color shift instead of
        // a darker bg wash. Keeps the title/meta contrast Portfolio relies on.
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
        borderLeft: `3px solid ${selected ? "var(--ctp-mauve)" : "transparent"}`,
        paddingLeft: selected ? "9px" : "12px", // compensate so content doesn't shift
      }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      {/* Status pill (dot + 10px uppercase label), Portfolio pattern. The
          label takes the status color so the status reads visually FIRST. */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
        <span
          className="text-[10px] uppercase tracking-wider font-bold"
          style={{ color: status.color }}
        >
          {status.label}
        </span>
        {(activeNow || lastSeen) && (
          <span className="ml-auto flex items-center gap-1">
            {activeNow && (
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: "var(--ctp-green)", boxShadow: "0 0 0 2px rgba(166,227,161,0.35)" }}
              />
            )}
            <span
              className="text-[10px]"
              style={{ color: activeNow ? "var(--ctp-green)" : "var(--ctp-overlay0)", fontWeight: activeNow ? 700 : 400 }}
            >
              {activeNow ? "active now" : lastSeen}
            </span>
          </span>
        )}
      </div>

      {/* Name (dominant) + quiet copy-link */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-[15px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
          {student.name}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); void copyLink(); }}
          title="Copy this student's play link"
          className="text-[11px] font-semibold transition-colors shrink-0"
          style={{ color: copied ? "var(--ctp-green)" : "var(--ctp-mauve)" }}
          onMouseEnter={(e) => { if (!copied) e.currentTarget.style.textDecoration = "underline"; }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
        >
          {copied ? "✓ Copied" : "Copy link"}
        </button>
      </div>

      {/* Step label, muted (overlay0) so the name dominates, exact same
          token Portfolio uses for "Shipped … · Cost $X.XX". */}
      <div className="text-[11px] mb-1.5 truncate" style={{ color: "var(--ctp-overlay0)" }}>
        {labelForTask(taskTitles, taskOrder, progress?.current_task_id ?? null)}
      </div>
      {progress && <MilestoneChip row milestones={milestones} taskOrder={taskOrder} done={progress.completed_task_ids} />}

      {/* Progress bar, calm mauve fill, surface0 track, muted counters. */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ctp-surface0)" }}>
          <div
            className="h-full rounded-full"
            style={{ width: `${(completed / total) * 100}%`, backgroundColor: "var(--ctp-mauve)" }}
          />
        </div>
        <span className="text-[10px] font-bold tabular-nums" style={{ color: "var(--ctp-overlay0)" }}>
          {completed}/{total}
        </span>
        {minutes > 0 && (
          <span className="text-[10px] tabular-nums" style={{ color: "var(--ctp-overlay0)" }}>
            {minutes}m
          </span>
        )}
      </div>
    </div>
  );
}

/** Add a student to an existing room, for the common case where a kid
 *  joins late. Collapsed to a dashed "+ Add student" button; expands to the
 *  same name + grade pair used in the create-room dialog, so the experience
 *  matches. On success the parent refetches so the new student appears in
 *  the roster with their own Copy-link button. */
const ADD_GRADES = GRADE_OPTIONS;

function AddStudentForm({ roomId, onAdded }: { roomId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const canSubmit = name.trim().length > 0 && grade !== "" && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setErr(null);
    try {
      await apiAddRoomStudents(roomId, [{ name: name.trim(), grade: Number(grade) }]);
      setName("");
      setGrade("");
      setOpen(false);
      onAdded();
    } catch (e: any) {
      setErr(e?.message ?? "Couldn't add student");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full mt-1 rounded-lg p-2.5 text-[13px] font-semibold transition-colors"
        style={{ border: "1px dashed var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = "var(--ctp-mantle)";
          e.currentTarget.style.color = "var(--ctp-text)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "transparent";
          e.currentTarget.style.color = "var(--ctp-subtext0)";
        }}
      >
        + Add student
      </button>
    );
  }

  return (
    <div className="rounded-lg p-3 space-y-2 mt-1"
         style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      {/* Same grid layout as the create-room dialog's StudentRow: name on
          the left, grade dropdown on the right. Both required so every
          student in the room has the same shape regardless of where they
          were added. */}
      <div className="grid gap-2" style={{ gridTemplateColumns: "1fr 120px" }}>
        <input
          autoFocus
          className="input"
          placeholder="Student name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
        />
        <select
          className="input"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="">Grade…</option>
          {ADD_GRADES.map((g) => (
            <option key={g} value={g}>{gradeLabel(g)}</option>
          ))}
        </select>
      </div>
      {err && <div className="text-[11px]" style={{ color: "var(--ctp-red)" }}>{err}</div>}
      <div className="flex items-center gap-2 justify-end">
        <button
          onClick={() => { setOpen(false); setName(""); setGrade(""); setErr(null); }}
          className="px-3 py-1.5 text-[12px] font-semibold"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          Cancel
        </button>
        <button
          onClick={() => void submit()}
          disabled={!canSubmit}
          className="px-3 py-1.5 rounded-full text-[12px] font-bold"
          style={{ backgroundColor: "var(--ctp-mauve)", color: "var(--ctp-crust)", opacity: canSubmit ? 1 : 0.5 }}
        >
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
    </div>
  );
}

function humanAge(d: Date): string {
  const ms = Date.now() - d.getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

/** Two-click delete: first click arms it, second click archives the room.
 *  Archiving kills every play link instantly, the token resolver rejects
 *  students whose room has archived_at set, and hides the room from the
 *  teacher's list. Data (progress, events) is retained server-side. */
/** The module this room is teaching now (lib/roomModule; it was always Coding Fundamentals, so a Teach the
 *  Machine room could not reach Lesson 2). The active lesson's own module comes first, because the picker can move
 *  a room into another module while its module_id still names the first one; then the assigned module_id. */
function roomModule(room: RoomDetail["room"]): ModuleData | undefined {
  const ids = [...(getLesson(room.projectId)?.memberships.map((m) => m.module) ?? []), ...(room.modules ?? [])];
  return pickRoomModule(MODULES, ids, room.projectId);
}

type LessonStatus = "active" | "completed" | "paused" | "locked" | "soon";

function StatusBadge({ status }: { status: LessonStatus }) {
  const meta: Record<LessonStatus, { label: string; color: string; dot?: boolean; check?: boolean }> = {
    active:    { label: "Active in room", color: "var(--ctp-mauve)",   dot: true },
    completed: { label: "Completed",      color: "var(--ctp-green)",   check: true },
    paused:    { label: "Paused",         color: "var(--ctp-yellow)" },
    locked:    { label: "Never taught",   color: "var(--ctp-overlay1)" },
    soon:      { label: "Coming soon",    color: "var(--ctp-overlay1)" },
  };
  const m = meta[status];
  return (
    <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide" style={{ color: m.color }}>
      {m.dot && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.color }} />}
      {m.check && <span aria-hidden>✓</span>}
      {m.label}
    </span>
  );
}

/** Teacher's active-lesson picker for a classroom, two levels (Suneet 2026-11-15): the live modules for the room's
 *  grade group, then one module's lessons with each lesson's room status. One live module is one row. Picking a
 *  NEW lesson asks to confirm (it goes live for every student in the room), then unlocks it one-way via the
 *  backend. Only rendered for paid classrooms. */
function LessonSelector({
  room,
  onChanged,
}: {
  room: RoomDetail["room"];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  // null = the module list; otherwise the module whose lessons are showing
  const [browsing, setBrowsing] = useState<ModuleData | null>(null);
  const [confirming, setConfirming] = useState<{ n: number; title: string; projectId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const activeId = room.projectId;
  const current = roomModule(room);
  // a lesson no child can open (unpublished, gone) is not "the class's lesson": the button says "Pick a lesson",
  // like the header's "No live lesson", not the old title (prod Test Classroom read "Lesson 4 · Dodge the Drips")
  const active = isStudentVisible(activeId) ? current?.lessons.find((l) => l.projectId === activeId) : undefined;
  const modules = pickableModules(MODULES, current?.ageBand, isModuleLive, isStudentVisible);
  const lessons = browsing?.lessons ?? [];
  const unlocked = new Set(room.unlocked ?? []);
  const completed = new Set(room.completed ?? []);

  // Escape backs out one layer: the unlock confirm first, then the picker
  // (a mid-save confirm stays, like its Cancel button would)
  useEffect(() => {
    if (!open && !confirming) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (confirming) { if (!busy) setConfirming(null); }
      else setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, confirming, busy]);

  const statusOf = (l: ModuleLesson): LessonStatus => {
    // a lesson no student can open (placeholder, draft) cannot go live
    if (l.status !== "open" || !l.projectId || !isStudentVisible(l.projectId)) return "soon";
    if (l.projectId === activeId) return "active";
    if (l.projectId && completed.has(l.projectId)) return "completed";
    if (l.projectId && unlocked.has(l.projectId)) return "paused";
    return "locked";
  };

  // Switch the room's active lesson. Unlocking is one-way + permanent, so we
  // only CONFIRM the first time a lesson is taught (status "locked"); switching
  // back to an already-unlocked lesson (paused/completed) just activates it.
  async function setLesson(projectId: string) {
    setBusy(true);
    try {
      await apiSetRoomLesson(room.id, projectId);
      setConfirming(null);
      setOpen(false);
      onChanged();
    } catch {
      // leave the UI as-is on failure so the teacher can retry
    } finally {
      setBusy(false);
    }
  }

  function pick(l: ModuleLesson, status: LessonStatus) {
    if (!l.projectId) return;
    if (status === "locked") {
      // first time, this unlocks it permanently, so confirm
      setConfirming({ n: l.n, title: l.title, projectId: l.projectId });
    } else {
      void setLesson(l.projectId);
    }
  }

  return (
    <div className="relative">
      <button
        // opens on the class's own module when it is live ("← Modules" goes up), so a Grades 1-2 teacher with one
        // module is one tap from a lesson, not two (2026-11-16); otherwise on the module list
        onClick={() => { setBrowsing(modules.find((m) => m.id === current?.id) ?? null); setOpen((o) => !o); }}
        className="px-4 py-2.5 rounded-full font-bold text-[13px] press-bounce flex items-center gap-1.5"
        style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-text)" }}
        title="Pick the active lesson for this classroom"
      >
        <span aria-hidden>📖</span>
        <span className="truncate max-w-[220px]">
          {active ? `Lesson ${active.n} · ${active.title}` : "Pick a lesson"}
        </span>
        <span aria-hidden style={{ color: "var(--ctp-subtext0)" }}>▾</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div
            className="absolute right-0 z-50 mt-2 w-[380px] rounded-xl overflow-hidden shadow-2xl"
            style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
          >
            <div
              className="px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold flex items-center gap-2"
              style={{ color: "var(--ctp-subtext0)", borderBottom: "1px solid var(--ctp-surface0)" }}
            >
              {browsing ? (
                <>
                  <button
                    onClick={() => setBrowsing(null)}
                    className="normal-case tracking-normal text-[12px] font-bold shrink-0"
                    style={{ color: "var(--ctp-blue)" }}
                    data-testid="picker-back"
                  >
                    ← Modules
                  </button>
                  <span className="truncate">{browsing.title}</span>
                </>
              ) : (
                "Pick a module, then a lesson"
              )}
            </div>
            <div className="max-h-[52vh] overflow-y-auto">
              {!browsing && modules.length === 0 && (
                <div className="px-4 py-4 text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
                  No modules are live for this grade group yet.
                </div>
              )}
              {!browsing && modules.map((m) => {
                const here = m.id === current?.id && !!active;
                const ready = m.lessons.filter((l) => l.status === "open" && l.projectId && isStudentVisible(l.projectId)).length;
                return (
                  <button
                    key={m.id}
                    onClick={() => setBrowsing(m)}
                    data-testid="picker-module"
                    className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
                    style={{ backgroundColor: here ? "rgba(203,166,247,0.12)" : "transparent" }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = here ? "rgba(203,166,247,0.12)" : "transparent"; }}
                  >
                    <span
                      className="w-9 h-9 rounded-lg grid place-items-center text-[18px] shrink-0"
                      style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
                      aria-hidden
                    >
                      {m.emoji}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>{m.title}</span>
                      <span className="block text-[11.5px]" style={{ color: "var(--ctp-subtext0)" }}>
                        {ready} of {m.lessons.length} lessons ready
                      </span>
                    </span>
                    {here && <StatusBadge status="active" />}
                    <span aria-hidden style={{ color: "var(--ctp-subtext0)" }}>›</span>
                  </button>
                );
              })}
              {lessons.map((l) => {
                const s = statusOf(l);
                const selectable = s === "locked" || s === "paused" || s === "completed";
                return (
                  <button
                    key={l.n}
                    disabled={!selectable}
                    onClick={() => pick(l, s)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                    style={{
                      backgroundColor: s === "active" ? "rgba(203,166,247,0.12)" : "transparent",
                      cursor: selectable ? "pointer" : "default",
                      opacity: s === "soon" ? 0.5 : 1,
                    }}
                    onMouseEnter={(e) => { if (selectable) e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = s === "active" ? "rgba(203,166,247,0.12)" : "transparent"; }}
                  >
                    <span
                      className="w-7 h-7 rounded-lg grid place-items-center text-[12px] font-black shrink-0"
                      style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
                    >
                      {l.n}
                    </span>
                    <span
                      className="flex-1 min-w-0 text-[13.5px] font-semibold truncate"
                      style={{ color: s === "locked" || s === "soon" ? "var(--ctp-overlay1)" : "var(--ctp-text)" }}
                    >
                      {(s === "locked" || s === "soon") && <span aria-hidden className="mr-1">🔒</span>}
                      {l.title}
                    </span>
                    <StatusBadge status={s} />
                  </button>
                );
              })}
            </div>
            <div
              className="px-4 py-2.5 text-[11px] leading-snug"
              style={{ color: "var(--ctp-subtext0)", borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-base)" }}
            >
              🔒 Picking a lesson makes it live for everyone in this room. Locked lessons stay locked for students until you select them.
            </div>
          </div>
        </>
      )}

      {confirming && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="w-[380px] rounded-2xl p-5" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
            <div className="text-[16px] font-extrabold mb-1" style={{ color: "var(--ctp-text)" }}>
              Start teaching this lesson?
            </div>
            <p className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              This unlocks <b style={{ color: "var(--ctp-text)" }}>Lesson {confirming.n} · {confirming.title}</b> for this room and makes it live for <b>every student</b> now. Unlocking is permanent, after this you can switch between unlocked lessons freely.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirming(null)}
                disabled={busy}
                className="px-4 py-2 rounded-full font-bold text-[13px] press-bounce"
                style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
              >
                Cancel
              </button>
              <button
                onClick={() => void setLesson(confirming.projectId)}
                disabled={busy}
                className="px-4 py-2 rounded-full font-extrabold text-[13px] press-bounce"
                style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}
              >
                {busy ? "Unlocking…" : "Unlock & make live"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DeleteRoomButton({ roomId, onDeleted }: { roomId: string; onDeleted: () => void }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function onClick() {
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    try {
      await apiArchiveRoom(roomId);
      onDeleted();
    } catch (e: any) {
      console.error("[room] delete failed:", e);
      setBusy(false);
      setArmed(false);
    }
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="px-4 py-2.5 rounded-full font-bold text-[13px] transition-colors"
      style={
        armed
          ? { background: "var(--ctp-red)", color: "#11111b" }
          : {
              background: "transparent",
              color: "var(--ctp-red)",
              border: "1px solid rgba(243,139,168,0.4)",
            }
      }
      title="Deleting a room deactivates every student play link immediately."
    >
      {busy ? "Deleting…" : armed ? "Click again to delete" : "Delete room"}
    </button>
  );
}
