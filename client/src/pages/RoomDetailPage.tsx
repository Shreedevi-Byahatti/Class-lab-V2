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
  type RoomDetail,
  type RoomDetailProgress,
  type RoomDetailStudent,
} from "@/lib/api";
import { enterRoom } from "@/lib/roomContext";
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

  return (
    <div className="h-full overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <button onClick={() => navigate("/rooms")} className="text-[12px] mb-2"
                    style={{ color: "var(--ctp-blue)" }}>
              ← All rooms
            </button>
            <h1 className="text-3xl font-extrabold hero-text mb-1">{data.room.name}</h1>
            <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
              🚀 {projectTitle ?? "Loading…"} · {data.students.length} students
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <DeleteRoomButton roomId={data.room.id} onDeleted={() => navigate("/rooms")} />
            <button
              onClick={() => enterRoom(data.room.id, `/projects/${data.room.projectId}`)}
              className="px-5 py-2.5 rounded-full font-extrabold text-[14px] press-bounce"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
              }}
            >
              Enter room →
            </button>
          </div>
        </div>

        {data.students.length === 0 ? (
          <div className="rounded-xl p-8 text-center"
               style={{ background: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
            <div className="text-3xl mb-2">👋</div>
            <div className="text-[14px] font-bold" style={{ color: "var(--ctp-text)" }}>
              No students added
            </div>
            <div className="max-w-xs mx-auto mt-4 text-left">
              <AddStudentForm roomId={data.room.id} onAdded={refresh} />
            </div>
          </div>
        ) : (
          <div className="grid gap-6" style={{ gridTemplateColumns: "minmax(260px, 320px) 1fr" }}>
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider"
                   style={{ color: "var(--ctp-subtext0)" }}>
                Roster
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
                  <div className="text-[12px]" style={{ color: "var(--ctp-overlay1)" }}>
                    Auto-refreshing… <button onClick={refresh}
                      className="underline" style={{ color: "var(--ctp-mauve)" }}>refresh now</button>
                  </div>
                )}
              </div>

              {selected ? (
                <>
                  <div className="rounded-lg p-3 mb-2"
                       style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
                    <div className="text-[14px] font-extrabold" style={{ color: "var(--ctp-text)" }}>
                      {selected.name}
                      {selected.grade && (
                        <span className="ml-2 text-[11px] font-normal" style={{ color: "var(--ctp-subtext0)" }}>
                          Grade {selected.grade}
                        </span>
                      )}
                    </div>
                    {selectedProgress && (
                      <div className="text-[12px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
                        {labelForTask(taskTitles, taskOrder, selectedProgress.current_task_id)}
                        {" · "}
                        {selectedProgress.completed_task_ids.length}/{taskOrder.length || 12} done
                        {" · "}
                        {Math.round(selectedProgress.total_elapsed_ms / 60000)} min spent
                      </div>
                    )}
                  </div>
                  <ReadOnlyBlocklyMirror blocksJson={selectedProgress?.blocks_json ?? null} />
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
      await navigator.clipboard.writeText(playUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {/* ignore */}
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelect(); }}
      className="w-full text-left rounded-lg p-3 transition-colors cursor-pointer"
      style={{
        background: selected ? "rgba(203,166,247,0.12)" : "var(--ctp-mantle)",
        border: `1px solid ${selected ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-[14px] font-extrabold truncate" style={{ color: "var(--ctp-text)" }}>
          {student.name}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {lastSeen && (
            <span className="text-[10px]" style={{ color: "var(--ctp-overlay1)" }}>
              {lastSeen}
            </span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); void copyLink(); }}
            title="Copy this student's play link"
            className="px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors"
            style={{
              background: copied ? "var(--ctp-green)" : "var(--ctp-surface0)",
              color: copied ? "#11111b" : "var(--ctp-mauve)",
            }}
          >
            {copied ? "✓ Copied" : "🔗 Copy link"}
          </button>
        </div>
      </div>
      <div className="text-[11px] mb-1.5 truncate" style={{ color: "var(--ctp-subtext0)" }}>
        {labelForTask(taskTitles, taskOrder, progress?.current_task_id ?? null)}
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--ctp-surface0)" }}>
          <div
            className="h-full rounded-full"
            style={{
              width: `${(completed / total) * 100}%`,
              background: "linear-gradient(90deg, var(--snap-pink), var(--snap-yellow))",
            }}
          />
        </div>
        <span className="text-[10px] font-bold tabular-nums" style={{ color: "var(--ctp-subtext1)" }}>
          {completed}/{total}
        </span>
        {minutes > 0 && (
          <span className="text-[10px] tabular-nums" style={{ color: "var(--ctp-overlay1)" }}>
            {minutes}m
          </span>
        )}
      </div>
    </div>
  );
}

/** Add a student to an existing room — for the common case where a kid
 *  joins late. Collapsed to a dashed "+ Add student" button; expands to a
 *  name (+ optional grade) form. On success the parent refetches so the new
 *  student appears in the roster with their own Copy-link button. */
function AddStudentForm({ roomId, onAdded }: { roomId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    const n = name.trim();
    if (!n || busy) return;
    setBusy(true);
    setErr(null);
    try {
      await apiAddRoomStudents(roomId, [{ name: n, grade: grade.trim() ? Number(grade) : null }]);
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
        className="w-full mt-1 rounded-lg p-2.5 text-[13px] font-bold transition-colors"
        style={{ border: "1px dashed var(--ctp-surface1)", color: "var(--ctp-mauve)" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.08)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        + Add student
      </button>
    );
  }

  const inputStyle = {
    background: "var(--ctp-base)",
    border: "1px solid var(--ctp-surface0)",
    color: "var(--ctp-text)",
  } as const;
  return (
    <div className="rounded-lg p-3 space-y-2 mt-1" style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-mauve)" }}>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
        placeholder="Student name"
        className="w-full px-2 py-1.5 rounded text-[13px] outline-none"
        style={inputStyle}
      />
      <input
        value={grade}
        onChange={(e) => setGrade(e.target.value.replace(/[^0-9]/g, ""))}
        onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
        placeholder="Grade (optional)"
        inputMode="numeric"
        className="w-full px-2 py-1.5 rounded text-[13px] outline-none"
        style={inputStyle}
      />
      {err && <div className="text-[11px]" style={{ color: "var(--ctp-red)" }}>{err}</div>}
      <div className="flex items-center gap-2 justify-end">
        <button
          onClick={() => { setOpen(false); setName(""); setGrade(""); setErr(null); }}
          className="px-3 py-1.5 text-[12px] font-bold"
          style={{ color: "var(--ctp-subtext0)" }}
        >
          Cancel
        </button>
        <button
          onClick={() => void submit()}
          disabled={busy || !name.trim()}
          className="px-3 py-1.5 rounded-full text-[12px] font-bold"
          style={{ background: "var(--ctp-mauve)", color: "#11111b", opacity: busy || !name.trim() ? 0.5 : 1 }}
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
