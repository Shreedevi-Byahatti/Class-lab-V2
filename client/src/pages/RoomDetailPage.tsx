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
  apiUnlockRoomProject,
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
                ? `${data.students.length === 1 ? "1:1" : `Group of ${data.students.length}`} · ${data.room.completed?.length ?? 0} lesson${(data.room.completed?.length ?? 0) === 1 ? "" : "s"} completed`
                : `${projectTitle ?? "Loading…"} · ${studentCountLabel}`}
            </div>
          </div>
          <div className="flex items-end gap-2 shrink-0">
            {/* Paid classes: backend-owned (no delete), and teaching happens by
             *  entering a specific unlocked project below (no booklet here). */}
            {data.room.type !== "paid" && (
              <>
                <DeleteRoomButton roomId={data.room.id} onDeleted={() => navigate("/rooms")} />
                <EnterRoomControls roomId={data.room.id} projectId={data.room.projectId} />
              </>
            )}
          </div>
        </div>

        {data.room.type === "paid" ? (
          <PaidModulesView data={data} onRefresh={refresh} />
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
/** PAID room cockpit — the assigned module(s), collapsible. Lesson cards reuse
 *  the module-page layout (number badge · concept · title · summary · wing),
 *  with the room extras: a state pill, unlock / enter / mark-done, and a
 *  per-student progress strip. Progress is room-level + per-student. */
type ModuleLesson = { n?: number; title?: string; concept?: string; wing?: string; summary?: string; projectId?: string; status?: string };
type ModuleData = { id?: string; title?: string; emoji?: string; lessons?: ModuleLesson[] };

const titleCase = (s: string) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function PaidModulesView({ data, onRefresh }: { data: RoomDetail; onRefresh: () => void | Promise<void> }) {
  const moduleIds = data.room.modules ?? [];
  const unlocked = new Set(data.room.unlocked ?? []);
  const completed = new Set(data.room.completed ?? []);
  const [mods, setMods] = useState<ModuleData[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [picked, setPicked] = useState<RoomDetailStudent | null>(null);
  const key = moduleIds.join(",");

  useEffect(() => {
    let alive = true;
    Promise.all(
      moduleIds.map((id) =>
        import(`@/data/modules/${id}.json`).then((m) => m.default as ModuleData).catch(() => ({ id, title: titleCase(id), lessons: [] } as ModuleData)),
      ),
    ).then((list) => {
      if (!alive) return;
      setMods(list);
      const firstWithLessons = list.find((m) => (m.lessons ?? []).some((l) => l.projectId));
      setSel((firstWithLessons ?? list[0])?.id ?? null);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function act(p: Promise<unknown>, busyKey: string) {
    setBusy(busyKey);
    try { await p; await onRefresh(); } finally { setBusy(null); }
  }

  if (moduleIds.length === 0) {
    return (
      <div className="rounded-xl p-4 text-[13px]" style={{ background: "#fff", border: "1px dashed #e6e3f0", color: "#6b6880" }}>
        No module is assigned to this room yet. Paid modules are assigned from the backend.
      </div>
    );
  }

  const selMod = mods.find((m) => (m.id ?? "") === sel) ?? null;

  return (
    <>
    <div className="grid gap-6 items-start" style={{ gridTemplateColumns: "minmax(240px, 280px) 1fr" }}>
      <GroupMetrics data={data} mods={mods} completedCount={completed.size} onSelect={setPicked} />
      <div className="min-w-0 space-y-4">
        {/* Module grid — compact + scannable at any count. */}
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
          {mods.map((mod, mi) => {
            const mid = mod.id ?? String(mi);
            const playable = (mod.lessons ?? []).filter((l) => l.projectId);
            const empty = playable.length === 0;
            const done = playable.filter((l) => completed.has(l.projectId as string)).length;
            const unl = playable.filter((l) => unlocked.has(l.projectId as string)).length;
            const isSel = sel === mid;
            const progressPct = playable.length ? Math.round((done / playable.length) * 100) : 0;
            const sColor = empty ? "#9a98a8" : done === playable.length ? "#40a02b" : unl > 0 ? "#8839ef" : "#9a98a8";
            const sText = empty ? "Coming soon" : done === playable.length ? "Completed" : unl > 0 ? "In progress" : "Not started";
            return (
              <button key={mid} onClick={() => { if (!empty) setSel(isSel ? null : mid); }} disabled={empty}
                className="rounded-xl p-3 text-left transition-all"
                style={{ background: "#fff", border: isSel ? "1.5px solid #8839ef" : "1px solid #e6e3f0", opacity: empty ? 0.55 : 1, cursor: empty ? "default" : "pointer", boxShadow: isSel ? "0 4px 14px rgba(138,57,239,0.12)" : "none" }}>
                <div className="flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center text-[18px] shrink-0" style={{ background: empty ? "#f0eef7" : "rgba(203,166,247,0.16)" }} aria-hidden>{mod.emoji ?? "📦"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-bold truncate" style={{ color: "#2e2a45" }}>{mod.title}</div>
                    <div className="text-[9.5px] font-bold uppercase tracking-wide mt-0.5" style={{ color: sColor }}>{sText}</div>
                  </div>
                </div>
                {empty ? (
                  <div className="text-[11px] mt-2.5" style={{ color: "#9a98a8" }}>No lessons yet</div>
                ) : (
                  <>
                    <div className="text-[11px] mt-2.5 mb-1.5" style={{ color: "#6b6880" }}>{done}/{playable.length} done · {unl} unlocked</div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "#f0eef7" }}>
                      <div className="h-full rounded-full" style={{ width: `${progressPct}%`, background: "var(--ctp-green)" }} />
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected module's lessons (master → detail). */}
        {selMod && (selMod.lessons ?? []).length > 0 ? (
          <div className="rounded-xl overflow-hidden" style={{ background: "#fff", border: "1px solid #e6e3f0" }}>
            <div className="px-4 py-3 flex items-center gap-2.5" style={{ borderBottom: "1px solid #f0eef7" }}>
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-[16px] shrink-0" style={{ background: "rgba(203,166,247,0.16)" }} aria-hidden>{selMod.emoji ?? "📚"}</span>
              <span className="text-[14px] font-bold" style={{ color: "#2e2a45" }}>{selMod.title}</span>
              <span className="text-[11px] font-medium" style={{ color: "#9a98a8" }}>· lessons</span>
            </div>
            <div className="p-3 space-y-2" style={{ background: "#f8f7fc" }}>
              {(selMod.lessons ?? []).map((l, i) => (
                <LessonRow key={i} l={l} i={i} students={data.students} unlocked={unlocked} completed={completed} busy={busy}
                  onUnlock={(pid) => act(apiUnlockRoomProject(data.room.id, pid), pid)}
                  onEnter={(pid) => enterRoom(data.room.id, `/projects/${pid}`)} />
              ))}
            </div>
          </div>
        ) : selMod ? (
          <div className="rounded-xl p-6 text-center text-[13px]" style={{ background: "#fff", border: "1px dashed #e6e3f0", color: "#9a98a8" }}>
            <span className="text-2xl block mb-1">🗂️</span>{selMod.title} has no lessons yet — coming soon.
          </div>
        ) : null}
      </div>
    </div>
    {picked && <StudentDrillDown student={picked} mods={mods} onClose={() => setPicked(null)} onEnter={(pid) => enterRoom(data.room.id, `/projects/${pid}`)} />}
    </>
  );
}

/** One lesson row inside the selected module (unlock / enter / progress). */
function LessonRow({ l, i, students, unlocked, completed, busy, onUnlock, onEnter }: {
  l: ModuleLesson; i: number; students: RoomDetailStudent[];
  unlocked: Set<string>; completed: Set<string>; busy: string | null;
  onUnlock: (pid: string) => void; onEnter: (pid: string) => void;
}) {
  const pid = l.projectId;
  const ph = !pid;
  const isDone = pid ? completed.has(pid) : false;
  const isUnlocked = pid ? unlocked.has(pid) : false;
  const state = ph ? "soon" : isDone ? "done" : isUnlocked ? "open" : "locked";
  const badgeBg = isDone ? "var(--ctp-green)" : isUnlocked ? "#8839ef" : "#f0eef7";
  const badgeFg = isDone || isUnlocked ? "#fff" : "#9a98a8";
  const pill =
    state === "done" ? { t: "Completed", c: "#40a02b", b: "rgba(64,160,43,0.12)" }
    : state === "open" ? { t: "Unlocked", c: "#8839ef", b: "rgba(203,166,247,0.16)" }
    : state === "locked" ? { t: "Locked", c: "#9a98a8", b: "#f0eef7" }
    : { t: "Coming soon", c: "#9a98a8", b: "#f0eef7" };
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "#fff", border: "1px solid #e6e3f0", opacity: ph ? 0.55 : 1 }}>
      <div className="w-9 h-9 rounded-xl grid place-items-center font-extrabold text-[14px] shrink-0" style={{ background: badgeBg, color: badgeFg }}>{isDone ? "✓" : l.n ?? i + 1}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: state === "locked" || state === "soon" ? "#9a98a8" : "#8839ef" }}>Lesson {l.n ?? i + 1}{l.concept ? ` · ${l.concept}` : ""}</span>
          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ color: pill.c, background: pill.b }}>{pill.t}</span>
        </div>
        <div className="text-[15px] font-semibold mt-0.5 truncate" style={{ color: "#2e2a45" }}>{l.title}</div>
        {l.summary && <p className="text-[12.5px] mt-0.5 leading-snug line-clamp-2" style={{ color: "#6b6880" }}>{l.summary.replace(/^PLACEHOLDER\s*,?\s*/, "")}</p>}
        {(state === "open" || state === "done") && students.length > 0 && (
          <div className="flex items-center gap-4 flex-wrap mt-2">
            {students.map((s) => {
              const pct = s.projectPct?.[pid as string] ?? 0;
              return (
                <div key={s.id} className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold w-12 truncate" style={{ color: pct > 0 ? "#2e2a45" : "#9a98a8" }}>{s.name}</span>
                  <span className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: "#ece9f4" }}><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? "var(--ctp-green)" : "#8839ef" }} /></span>
                  <span className="text-[10px] tabular-nums w-8" style={{ color: "#6b6880" }}>{pct}%</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="shrink-0 flex flex-col items-stretch gap-1.5 w-[108px]">
        {state === "soon" && <span className="text-[10px] font-bold text-center" style={{ color: "#9a98a8" }}>Coming soon</span>}
        {state === "locked" && (
          <button onClick={() => onUnlock(pid as string)} disabled={busy === pid} className="text-[11px] font-extrabold py-1.5 rounded-full press-bounce disabled:opacity-50 text-center" style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>{busy === pid ? "…" : "🔓 Unlock"}</button>
        )}
        {state === "open" && <button onClick={() => onEnter(pid as string)} className="text-[11px] font-bold py-1.5 rounded-full text-center" style={{ background: "#8839ef", color: "#fff" }}>Enter →</button>}
        {state === "done" && <button onClick={() => onEnter(pid as string)} className="text-[11px] font-bold py-1.5 rounded-full text-center" style={{ color: "#8839ef", border: "1px solid rgba(203,166,247,0.5)" }}>Revisit →</button>}
      </div>
    </div>
  );
}

/** Group metrics — the left rail of a classroom: curriculum progress, each
 *  student's current lesson + completion, and engagement. Answers "how is this
 *  group doing?" at a glance and fills the side space. */
const STATUS_META: Record<string, { c: string; bg: string; t: string }> = {
  ahead: { c: "#40a02b", bg: "rgba(64,160,43,0.12)", t: "Ahead" },
  ontrack: { c: "#8839ef", bg: "rgba(203,166,247,0.16)", t: "On track" },
  help: { c: "#e8590c", bg: "rgba(232,89,12,0.12)", t: "Needs help" },
};

function GroupMetrics({ data, mods, completedCount, onSelect }: { data: RoomDetail; mods: ModuleData[]; completedCount: number; onSelect: (s: RoomDetailStudent) => void }) {
  const students = data.students;
  const allLessons = mods.flatMap((m) => m.lessons ?? []);
  const playable = allLessons.filter((l) => l.projectId);
  const totalLessons = allLessons.length;
  const pct = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;

  const currentFor = (s: RoomDetailStudent) => {
    const get = (pid?: string) => (pid ? s.projectPct?.[pid] ?? 0 : 0);
    const inProg = playable.find((l) => get(l.projectId) > 0 && get(l.projectId) < 100);
    if (inProg) return { l: inProg, p: get(inProg.projectId), done: false };
    const lastDone = [...playable].reverse().find((l) => get(l.projectId) >= 100);
    if (lastDone) return { l: lastDone, p: 100, done: true };
    return { l: playable[0], p: 0, done: false };
  };

  const withM = students.filter((s) => s.metrics);
  const avg = (f: (m: NonNullable<RoomDetailStudent["metrics"]>) => number) =>
    withM.length ? withM.reduce((a, s) => a + f(s.metrics!), 0) / withM.length : 0;
  const avgPace = Math.round(avg((m) => m.paceLessonsPerWeek) * 10) / 10;
  const now = Date.now();
  const activeWeek = students.filter((s) => s.last_seen_at && now - new Date(s.last_seen_at).getTime() < 7 * 86_400_000).length;
  const needHelpStudents = students.filter((s) => s.metrics?.status === "help");

  const card = "rounded-xl p-4" as const;
  const cardStyle = { background: "#fff", border: "1px solid #e6e3f0" } as const;
  const label = "text-[10px] font-bold uppercase tracking-wider mb-2";

  return (
    <aside className="space-y-3">
      {/* Curriculum progress */}
      <div className={card} style={cardStyle}>
        <div className={label} style={{ color: "#8839ef" }}>Curriculum</div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold tabular-nums" style={{ color: "#2e2a45" }}>{completedCount}</span>
          <span className="text-[14px] font-bold" style={{ color: "#9a98a8" }}>/ {totalLessons} lessons</span>
        </div>
        <div className="text-[11px] mb-2" style={{ color: "#6b6880" }}>completed by the class</div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: "#f0eef7" }}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--ctp-green)" }} />
        </div>
      </div>

      {/* This-week aggregates — only the two that hold up. */}
      <div className={card} style={cardStyle}>
        <div className={label} style={{ color: "#8839ef" }}>This week</div>
        <div className="grid grid-cols-2 gap-3">
          <Big v={`${activeWeek}/${students.length}`} k="active" sub="this week" />
          <Big v={`~${avgPace}`} k="avg pace" sub="lessons/wk" />
        </div>
      </div>

      {/* Needs-attention — named + actionable, not a gauge. */}
      {needHelpStudents.length > 0 && (
        <div className="rounded-xl p-3 flex items-start gap-2" style={{ background: "rgba(232,89,12,0.08)", border: "1px solid rgba(232,89,12,0.22)" }}>
          <span className="text-[14px] leading-none mt-0.5">⚠️</span>
          <div className="text-[12px]" style={{ color: "#9a3412" }}>
            <span className="font-bold">{needHelpStudents.map((s) => s.name).join(", ")}</span>{" "}
            {needHelpStudents.length === 1 ? "needs" : "need"} a check-in.
          </div>
        </div>
      )}

      {/* Students — click to drill down */}
      <div className={card} style={cardStyle}>
        <div className={label} style={{ color: "#8839ef" }}>Students · {students.length}</div>
        <div className="space-y-0.5">
          {students.map((s) => {
            const c = currentFor(s);
            const st = s.metrics?.status ? STATUS_META[s.metrics.status] : null;
            return (
              <button key={s.id} onClick={() => onSelect(s)} className="w-full flex items-center gap-2.5 p-1.5 rounded-lg text-left transition-colors" style={{ background: "transparent" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "#f7f6fb"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
                <span className="w-8 h-8 rounded-full grid place-items-center text-[12px] font-extrabold shrink-0" style={{ background: "rgba(203,166,247,0.18)", color: "#8839ef" }}>
                  {s.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-semibold truncate" style={{ color: "#2e2a45" }}>{s.name}</span>
                    {st && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: st.c }} title={st.t} />}
                  </div>
                  <div className="text-[10.5px] truncate" style={{ color: "#6b6880" }}>
                    {c.l ? `${c.done ? "Done" : "On"} L${c.l.n} · ${c.p}%` : "Not started"}
                    {s.last_seen_at ? ` · ${humanAge(new Date(s.last_seen_at))}` : ""}
                  </div>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbc9d6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polyline points="9 6 15 12 9 18" /></svg>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

function Big({ v, k, sub, c }: { v: string; k: string; sub?: string; c?: string }) {
  return (
    <div>
      <div className="text-[20px] font-extrabold tabular-nums leading-none" style={{ color: c ?? "#2e2a45" }}>{v}</div>
      <div className="text-[10px] font-bold uppercase tracking-wide mt-1" style={{ color: c ?? "#6b6880" }}>{k}</div>
      {sub && <div className="text-[9.5px]" style={{ color: "#9a98a8" }}>{sub}</div>}
    </div>
  );
}

/** Per-student drill-down — opens from the group rail. Snapshot stats + a
 *  per-lesson breakdown (status, time, attempts) + a risk note. */
function StudentDrillDown({ student, mods, onClose, onEnter }: { student: RoomDetailStudent; mods: ModuleData[]; onClose: () => void; onEnter: (pid: string) => void }) {
  const m = student.metrics;
  const lessons = mods.flatMap((md) => md.lessons ?? []).filter((l) => l.projectId);
  const doneCount = lessons.filter((l) => (student.projectPct?.[l.projectId as string] ?? 0) >= 100).length;
  const learnedConcepts = [...new Set(
    lessons.filter((l) => (student.projectPct?.[l.projectId as string] ?? 0) >= 100).map((l) => l.concept).filter(Boolean),
  )] as string[];
  const st = m?.status ? STATUS_META[m.status] : null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 animate-fade-in" style={{ background: "rgba(24,20,48,0.45)" }} onClick={onClose}>
      <div className="w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-2xl animate-scale-in" style={{ background: "#fff", boxShadow: "0 24px 60px rgba(0,0,0,0.3)" }} onClick={(e) => e.stopPropagation()}>
        {/* header */}
        <div className="p-5 flex items-center gap-3" style={{ borderBottom: "1px solid #f0eef7" }}>
          <span className="w-11 h-11 rounded-full grid place-items-center text-[18px] font-extrabold shrink-0" style={{ background: "rgba(203,166,247,0.2)", color: "#8839ef" }}>{student.name.slice(0, 1).toUpperCase()}</span>
          <div className="flex-1 min-w-0">
            <div className="text-[18px] font-extrabold truncate" style={{ color: "#2e2a45" }}>{student.name}{student.grade != null ? ` · ${gradeLabel(student.grade)}` : ""}</div>
            <div className="flex items-center gap-2 mt-0.5">
              {st && <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ color: st.c, background: st.bg }}>{st.t}</span>}
              {student.last_seen_at && <span className="text-[11px]" style={{ color: "#9a98a8" }}>seen {humanAge(new Date(student.last_seen_at))}</span>}
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full grid place-items-center text-[16px]" style={{ color: "#9a98a8", background: "#f4f2fa" }}>✕</button>
        </div>

        {/* snapshot — lead with completion + effort, not "accuracy" */}
        {m && (
          <div className="p-5 grid grid-cols-4 gap-3" style={{ borderBottom: "1px solid #f0eef7" }}>
            <Big v={`${doneCount}/${lessons.length}`} k="lessons" sub="completed" />
            <Big v={`${m.totalTimeMin}m`} k="time" sub="invested" />
            <Big v={`${m.streakWeeks}w`} k="streak" sub="active" />
            <Big v={`~${m.paceLessonsPerWeek}`} k="pace" sub="/wk" />
          </div>
        )}

        {/* concepts learned — what a parent actually wants to see */}
        {learnedConcepts.length > 0 && (
          <div className="px-5 pt-4">
            <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "#8839ef" }}>Concepts learned</div>
            <div className="flex flex-wrap gap-1.5">
              {learnedConcepts.map((c) => (
                <span key={c} className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "rgba(64,160,43,0.12)", color: "#40a02b" }}>✓ {c}</span>
              ))}
            </div>
          </div>
        )}

        {/* per-lesson breakdown */}
        <div className="p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: "#8839ef" }}>Lesson progress</div>
          <div className="space-y-2">
            {lessons.map((l) => {
              const pid = l.projectId as string;
              const pct = student.projectPct?.[pid] ?? 0;
              const ls = student.lessonStats?.[pid];
              const status = pct >= 100 ? "done" : pct > 0 ? "inprog" : "todo";
              const sc = status === "done" ? "#40a02b" : status === "inprog" ? "#8839ef" : "#cbc9d6";
              return (
                <div key={pid} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ background: "#faf9fd", border: "1px solid #f0eef7" }}>
                  <span className="w-1.5 h-8 rounded-full shrink-0" style={{ background: sc }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[12.5px] font-semibold truncate" style={{ color: "#2e2a45" }}>L{l.n} · {l.title}</div>
                    <div className="text-[10.5px]" style={{ color: "#6b6880" }}>
                      {ls ? `${ls.timeMin} min · ${ls.attempts} tries` : status === "todo" ? "not started" : `${pct}%`}
                    </div>
                  </div>
                  <span className="w-12 text-right text-[12px] font-bold tabular-nums" style={{ color: sc }}>{status === "todo" ? "—" : `${pct}%`}</span>
                  {pct > 0 && pct < 100 && <button onClick={() => onEnter(pid)} className="text-[10px] font-bold px-2 py-1 rounded-full shrink-0" style={{ color: "#8839ef", border: "1px solid rgba(203,166,247,0.5)" }}>Enter</button>}
                </div>
              );
            })}
          </div>
          {m?.status === "help" && (
            <div className="mt-4 p-3 rounded-xl text-[12px]" style={{ background: "rgba(232,89,12,0.08)", border: "1px solid rgba(232,89,12,0.25)", color: "#9a3412" }}>
              ⚠️ Falling behind the group — slow pace (~{m.paceLessonsPerWeek}/wk){student.last_seen_at ? `, last active ${humanAge(new Date(student.last_seen_at))}` : ""}. Worth a check-in.
            </div>
          )}
        </div>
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
