// "New room" dialog, the dialog the teacher fills in to spin up a live
// class. Tokens are minted in one shot when she hits "Create room" (so
// nothing leaks if she changes her mind and cancels), but the resulting
// links are visible IN the dialog and copy-to-clipboard right there.
import { useEffect, useMemo, useState } from "react";
import { apiCreateRoom, type NewRoomStudent, type RoomDetailStudent } from "@/lib/api";
import { GRADE_OPTIONS, gradeLabel } from "@/lib/grade";
import { buildPlayLinkShare } from "@/lib/playLink";

const GRADES = GRADE_OPTIONS;

// Project picker. All demo projects are always listed; the `grades` label tells
// the teacher the target band (e.g. Fraction Pizzeria is a Grade-3 lesson). The
// old grade-gate hid Pizzeria until every student was NAMED + Grade 3, which
// meant it never showed during setup (names come last) — removed.
type ProjectOption = { id: string; label: string; grades: string; course: string };
const PROJECTS: readonly ProjectOption[] = [
  { id: "robo-junior", label: "🚀 Fix Robo's Rocket", grades: "Grades K–1", course: "Coding" },
  { id: "candy-shop-combos", label: "🍬 Tiny's Candy Shop", grades: "Grades K–1", course: "Mathematics" },
  { id: "robo-big-day-out", label: "🚀 Robo's Big Day Out", grades: "Grades K–2", course: "Coding" },
  { id: "maya-tower-crew", label: "🏗️ Maya's Tower Crew", grades: "Grade 2", course: "Mathematics" },
  { id: "pizza-fractions", label: "🍕 Fraction Pizzeria", grades: "Grade 3", course: "Mathematics" },
  { id: "bridge-builder", label: "🌉 Bridge-Builder", grades: "Grade 4", course: "Mathematics" },
  { id: "probability-claims-g7", label: "🎡 Is This Coin Lying to You?", grades: "Grade 7", course: "Mathematics" },
  { id: "linear-plans-g8", label: "📈 Two Plans, One Choice", grades: "Grade 8", course: "Mathematics" },
  { id: "world-cup-penalties", label: "⚽ World Cup Shootout", grades: "Grades 3–5", course: "Coding" },
  { id: "archery-game", label: "🏹 Hawkeye: One Night to Save the City", grades: "Grades 5–6", course: "Coding" },
  { id: "times-table-machine", label: "🧮 The Times-Table Machine", grades: "Grades 5–6", course: "Coding" },
  { id: "planner-blocks", label: "🗓️ Build Your Planner", grades: "Grades 5–7", course: "Coding" },
  { id: "hero-comic-studio", label: "🦸 Code Your Hero Comic", grades: "Grades 7–8", course: "Coding" },
];

type Draft = { id: number; name: string; grade: number | null };

export function NewRoomDialog({
  onClose,
  onCreated,
  initialProjectId,
}: {
  onClose: () => void;
  onCreated: (roomId: string) => void;
  /** Optional preselect for the project picker, used by the Projects
   *  deep-link (/rooms?project=<id>&new=1). Ids not in PROJECTS fall back to
   *  the default first project, a stale link must never crash the dialog. */
  initialProjectId?: string;
}) {
  const [roomName, setRoomName] = useState("");
  const [projectId, setProjectId] = useState<string>(() =>
    initialProjectId && PROJECTS.some((p) => p.id === initialProjectId)
      ? initialProjectId
      : PROJECTS[0].id,
  );
  const [drafts, setDrafts] = useState<Draft[]>([{ id: 1, name: "", grade: null }]);
  // Last grade the teacher picked in this dialog session. New rows default to
  // it (a class is usually one grade), so grade capture survives fast row
  // adding; the first row starts unset, as before.
  const [lastGrade, setLastGrade] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Grade nudge: creating with unset grades is never blocked, but the first
  // attempt shows one dismissible line above the buttons with a one-click
  // "Continue anyway". `gradeNudge` = the line is up (a Create/Continue click
  // now proceeds); `nudgeDismissed` = teacher ✕'d it, don't nag again.
  const [gradeNudge, setGradeNudge] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const [created, setCreated] = useState<{
    roomId: string;
    students: RoomDetailStudent[];
  } | null>(null);

  function addRow() {
    setDrafts((d) => [...d, { id: Date.now(), name: "", grade: lastGrade }]);
  }
  function removeRow(id: number) {
    setDrafts((d) => (d.length === 1 ? d : d.filter((r) => r.id !== id)));
  }
  function setRow(id: number, patch: Partial<Draft>) {
    // Remember every explicit grade pick (0 = Kindergarten counts, hence the
    // typeof check) so the next added row inherits it.
    if (typeof patch.grade === "number") setLastGrade(patch.grade);
    setDrafts((d) => d.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  const canCreate = useMemo(() => {
    if (!roomName.trim()) return false;
    const validKids = drafts.filter((d) => d.name.trim().length > 0);
    return validKids.length > 0;
  }, [roomName, drafts]);

  // Students that will actually be created (named) but carry no grade, the
  // count the nudge line reports. Grade drives each student's catalog, so we
  // chase it, without ever hard-blocking room creation.
  const missingGrades = useMemo(
    () => drafts.filter((d) => d.name.trim().length > 0 && d.grade === null).length,
    [drafts],
  );

  // All projects are always available in the picker — no grade-gating. The
  // `grades` + `course` labels tell the teacher the target band and subject.
  const visibleProjects = PROJECTS;

  async function submit() {
    if (!canCreate || saving) return;
    // First attempt with gradeless students: raise the nudge line and stop,
    // once. While the line is up (or after an explicit dismiss) the next
    // Create / "Continue anyway" click goes straight through, one extra
    // click max, never a hard block.
    if (missingGrades > 0 && !gradeNudge && !nudgeDismissed) {
      setGradeNudge(true);
      return;
    }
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
                {visibleProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} · {p.grades} · {p.course}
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

            {/* Grade nudge, one dismissible line, shown after a Create attempt
                with gradeless students. Live count: fixing the grades hides it
                on its own. Never blocks, "Continue anyway" creates as-is. */}
            {gradeNudge && missingGrades > 0 && (
              <div
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-[12px]"
                style={{
                  background: "rgba(249,226,175,0.10)",
                  border: "1px solid rgba(249,226,175,0.3)",
                  color: "var(--ctp-yellow)",
                }}
              >
                <span className="flex-1">
                  {missingGrades === 1 ? "1 student has" : `${missingGrades} students have`} no
                  grade — grade powers each student's catalog. Set now or continue.
                </span>
                <button
                  type="button"
                  onClick={submit}
                  className="font-bold underline shrink-0"
                  style={{ color: "var(--ctp-yellow)" }}
                >
                  Continue anyway
                </button>
                <button
                  type="button"
                  onClick={() => { setGradeNudge(false); setNudgeDismissed(true); }}
                  className="shrink-0"
                  style={{ color: "var(--ctp-yellow)", opacity: 0.7 }}
                  aria-label="Dismiss"
                  title="Dismiss"
                >
                  ✕
                </button>
              </div>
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
        // Unset grade = subtle warning tint (same yellow family as the nudge
        // line), cleared the instant a grade is picked.
        style={draft.grade === null ? { borderColor: "rgba(249,226,175,0.45)" } : undefined}
      >
        <option value="">Grade…</option>
        {GRADES.map((g) => (
          <option key={g} value={g}>{gradeLabel(g)}</option>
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

  async function copy(id: string, name: string, url: string) {
    try {
      await navigator.clipboard.writeText(buildPlayLinkShare(name, url));
      setCopiedId(id);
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
                onClick={() => copy(s.id, s.name, url)}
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
      <div className="flex items-center justify-end pt-1">
        <button onClick={onDone} className="btn-primary">
          Enter room →
        </button>
      </div>
    </div>
  );
}
