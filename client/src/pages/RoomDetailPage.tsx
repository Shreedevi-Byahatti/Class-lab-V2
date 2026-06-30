// Room detail — the teacher's view of a single room. Two zones:
//   • Roster overview (everyone's current step + last-active)
//   • Click a student → read-only Blockly mirror of their workspace
// The "Enter room" button puts the teacher INTO the project, scoped to
// this room's progress (her sandbox state stays untouched).
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  apiAddRoomStudents,
  apiArchiveRoom,
  apiGetRoom,
  apiGetRoomStudent,
  type RoomDetail,
  type RoomDetailProgress,
  type RoomDetailStudent,
} from "@/lib/api";
import { enterRoom } from "@/lib/roomContext";
import { GRADE_OPTIONS, gradeLabel } from "@/lib/grade";
import { buildPlayLinkShare } from "@/lib/playLink";
import { extractAiImages, type StudentAiImage } from "@/lib/studentArtifacts";
import { ReadOnlyBlocklyMirror } from "@/components/rooms/ReadOnlyBlocklyMirror";

export function RoomDetailPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<RoomDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskTitles, setTaskTitles] = useState<Record<string, string>>({});
  const [taskOrder, setTaskOrder] = useState<string[]>([]);
  const [projectTitle, setProjectTitle] = useState<string | null>(null);
  // AI images the selected student generated. Fetched lazily (one student
  // at a time) via the per-student detail endpoint, which returns the full
  // `extra` blob; the bulk room list deliberately omits it to stay light.
  const [aiImages, setAiImages] = useState<{ studentId: string; images: StudentAiImage[] } | null>(null);

  async function refresh() {
    try {
      const r = await apiGetRoom(roomId);
      setData(r);
      if (r.students.length > 0 && !selectedId) setSelectedId(r.students[0].id);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load room");
    }
  }
  useEffect(() => { void refresh(); }, [roomId]);

  // Pull the project's task list for nice "Step 6: Sparky's Cave" labels.
  useEffect(() => {
    if (!data?.room.projectId) return;
    void import(`@/data/projects/${data.room.projectId}.json`).then((m) => {
      const lesson = m.default as { title?: string; tasks: { id: string; title: string }[] };
      const tasks = lesson.tasks ?? [];
      setTaskOrder(tasks.map((t) => t.id));
      setTaskTitles(Object.fromEntries(tasks.map((t) => [t.id, t.title])));
      setProjectTitle(lesson.title ?? null);
    }).catch(() => {});
  }, [data?.room.projectId]);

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
  }, [selectedId, roomId, data?.room.projectId]);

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

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <button onClick={() => navigate("/rooms")} className="text-[12px] mb-2"
                    style={{ color: "var(--ctp-blue)" }}>
              ← All rooms
            </button>
            {/* Plain h1 — matches Portfolio / Library / Concepts. No more
                hero-text gradient title. */}
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
              {data.room.name}
            </h1>
            <div className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {data.room.type === "paid"
                ? `${data.students.length === 1 ? "1:1" : `Group of ${data.students.length}`}${data.room.scheduledAt ? ` · Next class ${fmtNextClass(data.room.scheduledAt)}` : ""}`
                : `${projectTitle ?? "Loading…"} · ${studentCountLabel}`}
            </div>
          </div>
          <div className="flex items-end gap-2 shrink-0">
            {/* Paid classes are created + deleted from the backend only. */}
            {data.room.type !== "paid" && (
              <DeleteRoomButton roomId={data.room.id} onDeleted={() => navigate("/rooms")} />
            )}
            <EnterRoomControls roomId={data.room.id} projectId={data.room.projectId} />
          </div>
        </div>

        {data.room.type === "paid" ? (
          <PaidClassBody data={data} taskOrder={taskOrder} taskTitles={taskTitles} projectTitle={projectTitle} />
        ) : data.students.length === 0 ? (
          <div className="rounded-lg p-10 text-center"
               style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
            <div className="text-5xl mb-3">👋</div>
            <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
              No students yet
            </div>
            <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              Add your first student to mint a play link.
            </div>
            <div className="max-w-xs mx-auto text-left">
              <AddStudentForm roomId={data.room.id} onAdded={refresh} />
            </div>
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
                  />
                );
              })}
              <AddStudentForm roomId={data.room.id} onAdded={refresh} />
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
                      </div>
                    )}
                  </div>
                  <ReadOnlyBlocklyMirror blocksJson={selectedProgress?.blocks_json ?? null} />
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
}: {
  student: RoomDetailStudent;
  progress: RoomDetailProgress | null;
  selected: boolean;
  onSelect: () => void;
  taskTitles: Record<string, string>;
  taskOrder: string[];
}) {
  const completed = progress?.completed_task_ids.length ?? 0;
  const total = taskOrder.length || 12;
  const minutes = progress ? Math.round(progress.total_elapsed_ms / 60000) : 0;
  const lastSeen = student.last_seen_at ? humanAge(new Date(student.last_seen_at)) : null;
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
  //   muted  = Not started (overlay1 — visible enough to read, not loud)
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
      {/* Status pill (dot + 10px uppercase label) — Portfolio pattern. The
          label takes the status color so the status reads visually FIRST. */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
        <span
          className="text-[10px] uppercase tracking-wider font-bold"
          style={{ color: status.color }}
        >
          {status.label}
        </span>
        {lastSeen && (
          <span className="text-[10px] ml-auto" style={{ color: "var(--ctp-overlay0)" }}>
            {lastSeen}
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

      {/* Step label — muted (overlay0) so the name dominates, exact same
          token Portfolio uses for "Shipped … · Cost $X.XX". */}
      <div className="text-[11px] mb-1.5 truncate" style={{ color: "var(--ctp-overlay0)" }}>
        {labelForTask(taskTitles, taskOrder, progress?.current_task_id ?? null)}
      </div>

      {/* Progress bar — calm mauve fill, surface0 track, muted counters. */}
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

/** Add a student to an existing room — for the common case where a kid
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
 *  Archiving kills every play link instantly — the token resolver rejects
 *  students whose room has archived_at set — and hides the room from the
 *  teacher's list. Data (progress, events) is retained server-side. */
const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
function fmtNextClass(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const off = Math.round((startOfDay(d).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
  if (off === 0) return `Today ${time}`;
  if (off === 1) return `Tomorrow ${time}`;
  return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} ${time}`;
}
function fmtSessionDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

/** Map projectId → { lesson number, title } from the curriculum module, so
 *  sessions/lessons read as "Lesson 2 · The Cluttered Kitchen". */
function useCurriculum(): Record<string, { n: number; title: string }> {
  const [map, setMap] = useState<Record<string, { n: number; title: string }>>({});
  useEffect(() => {
    let alive = true;
    import("@/data/modules/coding-fundamentals.json")
      .then((m) => {
        if (!alive) return;
        const out: Record<string, { n: number; title: string }> = {};
        ((m.default as { lessons?: { projectId?: string; title?: string }[] }).lessons ?? []).forEach((l, i) => {
          if (l.projectId) out[l.projectId] = { n: i + 1, title: l.title ?? l.projectId };
        });
        setMap(out);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return map;
}
function lessonLabel(map: Record<string, { n: number; title: string }>, projectId: string): string {
  const e = map[projectId];
  return e ? `Lesson ${e.n} · ${e.title}` : projectId.replace(/-v\d+$/, "").replace(/-/g, " ");
}

/** PAID class cockpit — what a teacher needs the moment she opens the room:
 *  what to teach (start here + booklet), who she's teaching (roster + progress),
 *  and the session history (when · lesson · who attended). No live block-mirror
 *  (that's a demo thing), no Delete (backend-owned). */
function PaidClassBody({
  data,
  taskOrder,
  taskTitles,
  projectTitle,
}: {
  data: RoomDetail;
  taskOrder: string[];
  taskTitles: Record<string, string>;
  projectTitle: string | null;
}) {
  const curriculum = useCurriculum();
  const sessions = data.sessions ?? [];
  const last = sessions[0];
  const progressByStudent = new Map(data.progress.map((p) => [p.student_id, p]));
  const total = taskOrder.length || 12;
  const m = data.students.length;
  const presentLabel = (attendeeIds: string[]) =>
    attendeeIds.length === m ? "all present" : `${attendeeIds.length}/${m} present`;

  return (
    <div className="space-y-7">
      {/* START HERE — the two questions she opens with: what was last, what now */}
      <div className="rounded-lg p-4" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)", boxShadow: "inset 3px 0 0 var(--ctp-mauve)" }}>
        <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ctp-subtext0)" }}>Start here</div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wide font-bold mb-1" style={{ color: "var(--ctp-overlay0)" }}>Last session</div>
            <div className="text-[13px]" style={{ color: "var(--ctp-text)" }}>
              {last
                ? <>{fmtSessionDate(last.at)} — {lessonLabel(curriculum, last.projectId)} <span style={{ color: "var(--ctp-overlay0)" }}>· {presentLabel(last.attendeeIds)}</span></>
                : <span style={{ color: "var(--ctp-overlay0)" }}>First class — nothing taught yet.</span>}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide font-bold mb-1" style={{ color: "var(--ctp-overlay0)" }}>Pick up at</div>
            <div className="text-[13px] font-semibold" style={{ color: "var(--ctp-mauve)" }}>
              {lessonLabel(curriculum, data.room.projectId)}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>Use the lesson booklet above to start the session.</div>
          </div>
        </div>
      </div>

      {/* STUDENTS — who she's teaching + how far along */}
      <div>
        <div className="text-[11px] uppercase tracking-wider font-bold mb-2.5" style={{ color: "var(--ctp-subtext0)" }}>Students</div>
        <div className="grid sm:grid-cols-2 gap-3">
          {data.students.map((s) => {
            const p = progressByStudent.get(s.id);
            const stepIdx = p?.current_task_id ? taskOrder.indexOf(p.current_task_id) : -1;
            const step = stepIdx >= 0 ? stepIdx + 1 : (p?.completed_task_ids.length ?? 0);
            const done = p?.completed_task_ids.length ?? 0;
            return (
              <div key={s.id} className="rounded-lg p-3" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[14px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>{s.name}</div>
                  {s.grade != null && <span className="text-[11px] shrink-0" style={{ color: "var(--ctp-subtext0)" }}>{gradeLabel(s.grade)}</span>}
                </div>
                <div className="text-[11px] mt-0.5 truncate" style={{ color: "var(--ctp-overlay0)" }}>
                  {projectTitle ?? lessonLabel(curriculum, data.room.projectId)} · step {step}/{total}
                </div>
                <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ctp-surface0)" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.round((done / total) * 100))}%`, backgroundColor: "var(--ctp-mauve)" }} />
                </div>
                <div className="text-[10px] mt-1.5" style={{ color: "var(--ctp-overlay0)" }}>
                  {s.last_seen_at ? `seen ${humanAge(new Date(s.last_seen_at))}` : "not seen yet"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PAST SESSIONS — when · lesson · who attended */}
      <div>
        <div className="text-[11px] uppercase tracking-wider font-bold mb-2.5" style={{ color: "var(--ctp-subtext0)" }}>Past sessions</div>
        {sessions.length === 0 ? (
          <div className="text-[13px] rounded-lg p-4" style={{ color: "var(--ctp-overlay0)", backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
            No sessions yet — your first class will be logged here automatically.
          </div>
        ) : (
          <div className="rounded-lg overflow-hidden" style={{ border: "1px solid var(--ctp-surface0)" }}>
            {sessions.map((sess, i) => (
              <div key={sess.id} className="flex items-center gap-3 px-3 py-2.5 flex-wrap" style={{ backgroundColor: "var(--ctp-mantle)", borderTop: i ? "1px solid var(--ctp-surface0)" : "none" }}>
                <span className="text-[12px] tabular-nums shrink-0" style={{ color: "var(--ctp-subtext0)", minWidth: 110 }}>{fmtSessionDate(sess.at)}</span>
                <span className="text-[12px] font-semibold flex-1 min-w-0 truncate" style={{ color: "var(--ctp-text)" }}>{lessonLabel(curriculum, sess.projectId)}</span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  {data.students.map((st) => {
                    const here = sess.attendeeIds.includes(st.id);
                    return (
                      <span key={st.id} className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={here ? { color: "var(--ctp-green)", backgroundColor: "rgba(166,227,161,0.12)" } : { color: "var(--ctp-overlay0)", backgroundColor: "var(--ctp-surface0)" }}>
                        {st.name} {here ? "✓" : "—"}
                      </span>
                    );
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Start-a-session control. The teacher picks the lesson for THIS session from
 *  the lesson booklet (the curriculum, in order); "Enter room" stays disabled
 *  until a lesson is chosen. This is how a paid student moves L1 → L2 → L3 over
 *  weeks — the room isn't pinned to one lesson; the teacher sets it per session. */
function EnterRoomControls({ roomId, projectId }: { roomId: string; projectId: string }) {
  const [options, setOptions] = useState<{ projectId: string; label: string }[]>([]);
  const [selected, setSelected] = useState<string>("");

  useEffect(() => {
    let alive = true;
    // Tiny (paid) rooms → the whole curriculum booklet, in order. A demo/Robo
    // room has a single lesson, so pre-select it (no reason to gate).
    if (projectId.startsWith("tiny")) {
      import("@/data/modules/coding-fundamentals.json")
        .then((m) => {
          if (!alive) return;
          const lessons = ((m.default as { lessons?: { projectId?: string; title?: string }[] }).lessons ?? [])
            .map((l, i) => ({ ...l, n: i + 1 }))
            .filter((l) => !!l.projectId)
            .map((l) => ({ projectId: l.projectId as string, label: `Lesson ${l.n} · ${l.title ?? l.projectId}` }));
          setOptions(lessons);
          // Default to the room's current lesson if it's in the booklet.
          if (lessons.some((o) => o.projectId === projectId)) setSelected(projectId);
        })
        .catch(() => { if (alive) setOptions([{ projectId, label: "This lesson" }]); });
    } else {
      setOptions([{ projectId, label: "This project" }]);
      setSelected(projectId);
    }
    return () => { alive = false; };
  }, [projectId]);

  const ready = !!selected;
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-2">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="input text-[13px] py-2"
          style={{ minWidth: 200 }}
          title="Choose the lesson for this session"
        >
          <option value="">📖 Choose lesson…</option>
          {options.map((o) => (
            <option key={o.projectId} value={o.projectId}>{o.label}</option>
          ))}
        </select>
        <button
          onClick={() => ready && enterRoom(roomId, `/projects/${selected}`)}
          disabled={!ready}
          className="px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: ready ? "0 6px 18px rgba(255,45,135,0.4)" : "none",
          }}
          title={ready ? "Start the session" : "Pick a lesson first"}
        >
          Enter room →
        </button>
      </div>
      {!ready && (
        <span className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
          Pick a lesson to start the session
        </span>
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
