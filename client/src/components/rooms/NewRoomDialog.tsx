// "New room" dialog — the dialog the teacher fills in to spin up a live
// class. Tokens are minted in one shot when she hits "Create room" (so
// nothing leaks if she changes her mind and cancels), but the resulting
// links are visible IN the dialog and copy-to-clipboard right there.
import { useEffect, useMemo, useState } from "react";
import { apiCreateRoom, type NewRoomStudent, type RoomDetailStudent } from "@/lib/api";

const GRADES = [1, 2, 3, 4, 5] as const;

// Project picker — only Robo today, but the field exists in the schema
// so future projects (different grade bands) drop in without migrations.
const PROJECTS = [
  { id: "robo-big-day-out-v2", label: "🚀 Robo's Big Day Out", grades: "Grades 1–2" },
] as const;

type Draft = { id: number; name: string; grade: number | null };

export function NewRoomDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (roomId: string) => void;
}) {
  const [roomName, setRoomName] = useState("");
  const [projectId, setProjectId] = useState<string>(PROJECTS[0].id);
  const [drafts, setDrafts] = useState<Draft[]>([{ id: 1, name: "", grade: null }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    roomId: string;
    students: RoomDetailStudent[];
  } | null>(null);

  function addRow() {
    setDrafts((d) => [...d, { id: Date.now(), name: "", grade: null }]);
  }
  function removeRow(id: number) {
    setDrafts((d) => (d.length === 1 ? d : d.filter((r) => r.id !== id)));
  }
  function setRow(id: number, patch: Partial<Draft>) {
    setDrafts((d) => d.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  const canCreate = useMemo(() => {
    if (!roomName.trim()) return false;
    const validKids = drafts.filter((d) => d.name.trim().length > 0);
    return validKids.length > 0;
  }, [roomName, drafts]);

  async function submit() {
    if (!canCreate || saving) return;
    setError(null);
    setSaving(true);
    try {
      const students: NewRoomStudent[] = drafts
        .filter((d) => d.name.trim())
        .map((d) => ({ name: d.name.trim(), grade: d.grade ?? null }));
      const r = await apiCreateRoom({
        name: roomName.trim(),
        projectId,
        students,
      });
      setCreated({ roomId: r.room.id, students: r.students });
    } catch (e: any) {
      setError(e?.message ?? "Failed to create room");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto"
      style={{ background: "rgba(17,17,27,0.78)" }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[640px] rounded-2xl p-7 space-y-6 my-auto"
        style={{
          background: "var(--ctp-mantle)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.55)",
        }}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[22px] font-extrabold leading-tight" style={{ color: "var(--ctp-text)" }}>
              {created ? "Room created 🎉" : "New room"}
            </h2>
            <p className="text-[12px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {created
                ? "Copy each link below into chat. You can close this anytime."
                : "Name the room, pick a project, add students. Links are generated when you create the room."}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {created ? (
          <CreatedView
            students={created.students}
            onDone={() => onCreated(created.roomId)}
          />
        ) : (
          <>
            <Field label="Room name">
              <input
                autoFocus
                className="input"
                placeholder="Saturday Demo · 11 AM"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
            </Field>

            <Field label="Project">
              <select
                className="input"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                {PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} · {p.grades}
                  </option>
                ))}
              </select>
            </Field>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider mb-2"
                   style={{ color: "var(--ctp-subtext0)" }}>
                Students
              </div>
              <div className="space-y-2">
                {drafts.map((d) => (
                  <StudentRow
                    key={d.id}
                    draft={d}
                    canRemove={drafts.length > 1}
                    onChange={(patch) => setRow(d.id, patch)}
                    onRemove={() => removeRow(d.id)}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={addRow}
                className="mt-3 text-[13px] font-bold"
                style={{ color: "var(--ctp-mauve)" }}
              >
                + Add student
              </button>
            </div>

            {error && (
              <div className="text-[13px]" style={{ color: "var(--ctp-red)" }}>{error}</div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={onClose}
                className="px-4 py-2 text-[13px] font-bold"
                style={{ color: "var(--ctp-subtext1)" }}
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={!canCreate || saving}
                className="btn-primary"
              >
                {saving ? "Creating…" : "Create room"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5"
           style={{ color: "var(--ctp-subtext0)" }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function StudentRow({
  draft,
  canRemove,
  onChange,
  onRemove,
}: {
  draft: Draft;
  canRemove: boolean;
  onChange: (patch: Partial<Draft>) => void;
  onRemove: () => void;
}) {
  return (
    <div
      className="grid items-center gap-2"
      style={{ gridTemplateColumns: "1fr 130px auto" }}
    >
      <input
        className="input"
        placeholder="Student name"
        value={draft.name}
        onChange={(e) => onChange({ name: e.target.value })}
      />
      <select
        className="input"
        value={draft.grade ?? ""}
        onChange={(e) => onChange({ grade: e.target.value ? Number(e.target.value) : null })}
      >
        <option value="">Grade…</option>
        {GRADES.map((g) => (
          <option key={g} value={g}>Grade {g}</option>
        ))}
      </select>
      <button
        type="button"
        disabled={!canRemove}
        onClick={onRemove}
        className="w-8 h-8 rounded-full flex items-center justify-center"
        style={{
          background: canRemove ? "var(--ctp-surface0)" : "transparent",
          color: canRemove ? "var(--ctp-subtext1)" : "var(--ctp-overlay0)",
          opacity: canRemove ? 1 : 0.4,
        }}
        title="Remove"
      >
        −
      </button>
    </div>
  );
}

function CreatedView({
  students,
  onDone,
}: {
  students: RoomDetailStudent[];
  onDone: () => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  useEffect(() => {
    if (!copiedId) return;
    const t = window.setTimeout(() => setCopiedId(null), 1500);
    return () => window.clearTimeout(t);
  }, [copiedId]);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function copy(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
    } catch {/* ignore */}
  }
  async function copyAll() {
    const lines = students.map((s) => `${s.name}: ${origin}/play/${s.token}`).join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedId("__all__");
    } catch {/* ignore */}
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {students.map((s) => {
          const url = `${origin}/play/${s.token}`;
          return (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-lg p-3"
              style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
            >
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold" style={{ color: "var(--ctp-text)" }}>
                  {s.name} {s.grade ? <span className="font-normal text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>· Grade {s.grade}</span> : null}
                </div>
                <div className="text-[11px] font-mono truncate mt-0.5" style={{ color: "var(--ctp-overlay1)" }}>
                  {url}
                </div>
              </div>
              <button
                onClick={() => copy(s.id, url)}
                className="px-3 py-1.5 rounded-full text-[12px] font-bold shrink-0"
                style={{
                  background: copiedId === s.id ? "var(--ctp-green)" : "var(--ctp-mauve)",
                  color: "#11111b",
                }}
              >
                {copiedId === s.id ? "✓ Copied" : "Copy link"}
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between pt-1">
        <button
          onClick={copyAll}
          className="text-[13px] font-bold"
          style={{ color: "var(--ctp-mauve)" }}
        >
          {copiedId === "__all__" ? "✓ All copied" : "Copy all links"}
        </button>
        <button onClick={onDone} className="btn-primary">
          Done
        </button>
      </div>
    </div>
  );
}
