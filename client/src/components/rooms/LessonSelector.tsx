// The teacher's active-lesson picker for a paid classroom. Moved out of
// RoomDetailPage unchanged (WP3b commit 1); the next commit generalises it.
import { useState } from "react";
import { apiSetRoomLesson, type RoomDetail } from "@/lib/api";
import codingFundamentals from "@/data/modules/coding-fundamentals.json";

/** The classroom curriculum, one row per lesson in the module, in order.
 *  Placeholders (L6-L10) render disabled until their content ships. */
const MODULE_LESSONS = (codingFundamentals as {
  lessons: { n: number; title: string; concept: string; projectId?: string; status: string }[];
}).lessons;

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

/** Teacher's active-lesson picker for a classroom. Shows the current lesson and,
 *  on open, the whole curriculum with each lesson's room status. Picking a NEW
 *  lesson asks to confirm (it goes live for every student in the room), then
 *  unlocks it one-way via the backend. Only rendered for paid classrooms. */
export function LessonSelector({
  room,
  onChanged,
}: {
  room: RoomDetail["room"];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<{ n: number; title: string; projectId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const activeId = room.projectId;
  const active = MODULE_LESSONS.find((l) => l.projectId === activeId);
  const unlocked = new Set(room.unlocked ?? []);
  const completed = new Set(room.completed ?? []);

  const statusOf = (l: (typeof MODULE_LESSONS)[number]): LessonStatus => {
    if (l.status !== "open") return "soon";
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

  function pick(l: (typeof MODULE_LESSONS)[number], status: LessonStatus) {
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
        onClick={() => setOpen((o) => !o)}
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
              className="px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold"
              style={{ color: "var(--ctp-subtext0)", borderBottom: "1px solid var(--ctp-surface0)" }}
            >
              Select the active lesson for this room
            </div>
            <div className="max-h-[52vh] overflow-y-auto">
              {MODULE_LESSONS.map((l) => {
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
