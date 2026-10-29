// The teacher's active-lesson picker for a paid classroom (SPEC §5, WP3b).
//
// Lessons are grouped by module, each group tagged with its grade band
// ("Grades 3-5"). Which modules appear, and which lessons can be picked, is
// decided by `roomLessonGroups` (pure, tested): a Grade 4 How AI Works room
// sees How AI Works, not the fixed Coding Fundamentals list this used to
// import. Placeholder and teacher-preview lessons are listed but disabled.
//
// Picking keeps today's single action, "set active and unlock"
// (`apiSetRoomLesson`), because room progress is filtered to the active
// lesson (rooms.routes.ts:242). There is no "Completed" badge: the server
// always returns `completed: []`.
import { useEffect, useMemo, useState } from "react";
import { apiSetRoomLesson, type RoomDetail } from "@/lib/api";
import { roomLessonGroups, type RoomLessonGroup } from "@/lib/roomLessonGroups";

type Row = RoomLessonGroup["lessons"][number];
type RowStatus = Row["status"];

/** Per-lesson "finished by all" counts, keyed by projectId (D10). Optional:
 *  until the API sends `lessonFinished` (PR-A2), no number is shown. */
export type LessonCounts = Record<string, { finished: number; of: number }>;

/** Builds `counts` from `GET /api/rooms/:id` `lessonFinished` (PR-A2; only the
 *  dev rooms mock sends it today) over the room's non-deleted students. Never
 *  computed from `progress`, which holds the active lesson only. */
export function countsFrom(lessonFinished: Record<string, number> | undefined, students: number): LessonCounts | undefined {
  if (!lessonFinished) return undefined;
  return Object.fromEntries(Object.entries(lessonFinished).map(([id, finished]) => [id, { finished, of: students }]));
}

function countText(c: { finished: number; of: number } | undefined): string | null {
  if (!c || c.of <= 0) return null;
  if (c.of === 1) return c.finished >= 1 ? "Finished" : null;
  return `${Math.min(c.finished, c.of)} of ${c.of} finished`;
}

function StatusBadge({ status }: { status: RowStatus }) {
  const meta: Record<RowStatus, { label: string; color: string; dot?: boolean }> = {
    active:             { label: "Active in room",            color: "var(--ctp-mauve)", dot: true },
    opened:             { label: "Opened",                    color: "var(--ctp-green)" },
    "not-opened":       { label: "Not opened yet",            color: "var(--ctp-overlay1)" },
    "not-for-students": { label: "Not open to students yet",  color: "var(--ctp-overlay1)" },
  };
  const m = meta[status];
  return (
    <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide" style={{ color: m.color }}>
      {m.dot && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.color }} />}
      {m.label}
    </span>
  );
}

export function LessonSelector({
  room,
  grades,
  counts,
  onChanged,
}: {
  room: RoomDetail["room"];
  /** The roster's grades: each child's band adds its paid modules. */
  grades: (number | null)[];
  counts?: LessonCounts;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<{ n: number; title: string; projectId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const groups = useMemo(
    () => roomLessonGroups(
      { projectId: room.projectId, unlocked: room.unlocked ?? [], modules: room.modules ?? [] },
      grades,
    ),
    // grades is a fresh array each render; its contents are what matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room.projectId, (room.unlocked ?? []).join(","), (room.modules ?? []).join(","), grades.join(",")],
  );
  const active = groups.flatMap((g) => g.lessons).find((l) => l.status === "active");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Switch the room's active lesson. Unlocking is one-way + permanent, so we
  // only CONFIRM the first time a lesson is taught ("not-opened"); switching
  // back to an already-opened lesson just activates it.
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

  function pick(l: Row) {
    if (!l.selectable || !l.projectId) return;
    if (l.status === "active") { setOpen(false); return; }
    if (l.status === "not-opened") {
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
        aria-expanded={open}
        aria-haspopup="true"
        data-testid="lesson-selector"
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
            data-testid="lesson-picker"
            className="absolute right-0 z-50 mt-2 w-[420px] max-w-[calc(100vw-32px)] rounded-xl overflow-hidden shadow-2xl"
            style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
          >
            <div
              className="px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold"
              style={{ color: "var(--ctp-subtext0)", borderBottom: "1px solid var(--ctp-surface0)" }}
            >
              Select the active lesson for this room
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {groups.length === 0 && (
                <div className="px-4 py-6 text-[13px] text-center" style={{ color: "var(--ctp-subtext0)" }}>
                  No lessons are set up for this room yet.
                </div>
              )}
              {groups.map((g) => (
                <section key={g.moduleId} data-module-group={g.moduleId} aria-label={g.title}>
                  <div
                    className="sticky top-0 z-[1] flex items-center gap-2 px-4 py-2"
                    style={{ backgroundColor: "var(--ctp-base)", borderBottom: "1px solid var(--ctp-surface0)" }}
                  >
                    <span className="flex-1 min-w-0 truncate text-[12.5px] font-extrabold" style={{ color: "var(--ctp-text)" }}>
                      {g.title}
                    </span>
                    <span
                      data-grade-tag
                      className="shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                      style={{ color: "var(--ctp-subtext0)", border: "1px solid var(--ctp-surface1)" }}
                    >
                      Grades {g.gradeBand}
                    </span>
                  </div>
                  {g.lessons.map((l) => {
                    const dim = l.status === "not-for-students";
                    const quiet = dim || l.status === "not-opened";
                    const count = l.projectId ? countText(counts?.[l.projectId]) : null;
                    const restBg = l.status === "active" ? "rgba(203,166,247,0.12)" : "transparent";
                    return (
                      <button
                        key={`${g.moduleId}-${l.n}`}
                        disabled={!l.selectable}
                        onClick={() => pick(l)}
                        data-lesson-row={l.projectId ?? `${g.moduleId}#${l.n}`}
                        data-status={l.status}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                        style={{
                          backgroundColor: restBg,
                          cursor: l.selectable ? "pointer" : "default",
                          opacity: dim ? 0.55 : 1,
                        }}
                        onMouseEnter={(e) => { if (l.selectable) e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = restBg; }}
                      >
                        <span
                          className="w-7 h-7 rounded-lg grid place-items-center text-[12px] font-black shrink-0"
                          style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
                        >
                          {l.n}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span
                            className="block text-[13.5px] font-semibold truncate"
                            style={{ color: quiet ? "var(--ctp-overlay1)" : "var(--ctp-text)" }}
                          >
                            {quiet && <span aria-hidden className="mr-1">🔒</span>}
                            {l.title}
                          </span>
                          {count && (
                            <span data-count className="block text-[11px] mt-0.5" style={{ color: "var(--ctp-subtext0)" }}>
                              {count}
                            </span>
                          )}
                        </span>
                        <StatusBadge status={l.status} />
                      </button>
                    );
                  })}
                </section>
              ))}
            </div>
            <div
              className="px-4 py-2.5 text-[11px] leading-snug"
              style={{ color: "var(--ctp-subtext0)", borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-base)" }}
            >
              🔒 Picking a lesson makes it live for everyone in this room. Lessons stay closed to students until you pick them.
            </div>
          </div>
        </>
      )}

      {confirming && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div
            role="dialog"
            aria-modal="true"
            data-testid="lesson-confirm"
            className="w-[380px] max-w-full rounded-2xl p-5"
            style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
          >
            <div className="text-[16px] font-extrabold mb-1" style={{ color: "var(--ctp-text)" }}>
              Start teaching this lesson?
            </div>
            <p className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
              This unlocks <b style={{ color: "var(--ctp-text)" }}>Lesson {confirming.n} · {confirming.title}</b> for this room and makes it live for <b>every student</b> now. Unlocking is permanent. After this you can switch between unlocked lessons freely.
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
