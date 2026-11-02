// In-workspace presence strip. Renders avatars for everyone in the
// current room (teacher + all students), with a green pulsing dot for
// peers currently in the room channel. Teacher click → PeekPanel; kids
// just get a tooltip with the name.
import { useEffect, useMemo, useState, lazy, Suspense } from "react";
import { useStore } from "@/store";
import { getRoomContext } from "@/lib/roomContext";
import { getStudentInfo, isStudentSession } from "@/lib/studentSession";
import { apiGetRoom, type RoomAlert } from "@/lib/api";
import { AlertDock, useDismissedAlerts } from "./TeacherAlerts";
import { useRoomPresence } from "@/lib/realtime/roomPresence";
// Lazy: PeekPanel → ReadOnlyBlocklyMirror → the whole Blockly engine. This strip
// renders inside TopNav on EVERY page, so a static import forced Blockly (~190 KB
// gz) onto first paint. The panel only appears when a teacher clicks to peek, so
// defer it — Blockly now loads on demand, not on landing/rooms.
const PeekPanel = lazy(() => import("./PeekPanel").then((m) => ({ default: m.PeekPanel })));

/** Most avatars shown in the header before the rest fold into "+N". */
const MAX_PIPS = 6;

type Member = {
  kind: "teacher" | "student";
  id: string;
  name: string;
  /** From the roster, null until presence updates. */
  currentTaskId?: string | null;
  completedCount?: number;
  /** Durable last-activity (teacher roster only), the online-dot fallback when
   *  the realtime socket has dropped. */
  lastSeenAt?: string | null;
};

/** `maxPips` caps the avatars for a narrow bar (TopNav); 0 leaves the row
 *  out (a phone-width bar has no room for it) but keeps the teacher's alert
 *  dock and peek panel. Defaults to MAX_PIPS. */
export function RoomAvatarStrip({ maxPips = MAX_PIPS }: { maxPips?: number } = {}) {
  const studentInfo = useMemo(() => getStudentInfo(), []);
  const isStudent = isStudentSession();
  const teacherUserId = useStore((s) => s.userId);
  const teacherName = useStore((s) => s.studentName);

  // Determine current room id from whichever side we're on.
  const roomId = isStudent ? studentInfo?.classId ?? null : getRoomContext();

  // ── Roster (the "all members always shown" baseline) ──
  const [roster, setRoster] = useState<Member[] | null>(null);
  // The room's actual project (for the teacher's self-progress lookup), was
  // hardcoded to robo, which showed wrong progress in a Tiny/paid room.
  const [roomProjectId, setRoomProjectId] = useState<string | null>(null);
  // Flagged Concy messages (teacher only), refreshed with the roster poll.
  const [alerts, setAlerts] = useState<RoomAlert[]>([]);
  const { dismissed, dismiss } = useDismissedAlerts();
  useEffect(() => {
    if (!roomId) { setRoster(null); return; }
    if (isStudent) {
      const teacher = studentInfo?.teacher;
      const members = studentInfo?.members ?? [];
      setRoster([
        ...(teacher ? [{ kind: "teacher" as const, id: teacher.id, name: teacher.name }] : []),
        ...members.map((m) => ({ kind: "student" as const, id: m.id, name: m.name })),
      ]);
      return;
    }
    // Teacher: load + poll every 15s so `last_seen_at` stays fresh, the online
    // dot falls back to it when a student's realtime socket has dropped.
    let stop = false;
    const load = () => {
      void apiGetRoom(roomId)
        .then((r) => {
          if (stop) return;
          setRoomProjectId(r.room.projectId);
          setAlerts(r.alerts ?? []);
          setRoster([
            ...(teacherUserId
              ? [{ kind: "teacher" as const, id: teacherUserId, name: teacherName || "Teacher" }]
              : []),
            ...r.students.map((s) => ({ kind: "student" as const, id: s.id, name: s.name, lastSeenAt: s.last_seen_at })),
          ]);
        })
        .catch(() => { if (!stop) setRoster([]); });
    };
    load();
    const id = window.setInterval(() => { if (!document.hidden) load(); }, 15000);
    return () => { stop = true; window.clearInterval(id); };
  }, [roomId, isStudent, teacherUserId, teacherName, studentInfo]);

  // ── Local store reads → what to broadcast for self ──
  const me = useMemo<{ kind: "teacher" | "student"; id: string; name: string } | null>(() => {
    if (isStudent) return studentInfo
      ? { kind: "student", id: studentInfo.id, name: studentInfo.name }
      : null;
    if (teacherUserId) return { kind: "teacher", id: teacherUserId, name: teacherName || "Teacher" };
    return null;
  }, [isStudent, studentInfo, teacherUserId, teacherName]);

  const projects = useStore((s) => s.projects);
  const myProject = isStudent ? studentInfo?.projectId : roomProjectId;
  const myProgress = myProject ? projects[myProject] : undefined;
  const currentTaskId = myProgress?.currentTaskId ?? null;
  const completedCount = myProgress?.completedTaskIds.length ?? 0;

  // ── Realtime presence (peers + their broadcast state) ──
  const peers = useRoomPresence({ roomId, me, currentTaskId, completedCount });

  // ── Peek panel (teacher only) ──
  const [peekStudentId, setPeekStudentId] = useState<string | null>(null);

  if (!roomId || !me || !roster || roster.length === 0) return null;

  // Merge roster + presence into one display list.
  const merged: (Member & { online: boolean })[] = roster.map((m) => {
    const key = `${m.kind}:${m.id}`;
    const p = peers[key];
    return {
      ...m,
      currentTaskId: p?.currentTaskId ?? m.currentTaskId ?? null,
      completedCount: p?.completedCount ?? m.completedCount ?? 0,
      // Presence is the instant signal; last_seen_at (kept fresh by the ~15s
      // heartbeat) is the reliable fallback when the socket has dropped.
      online: !!p || (!!m.lastSeenAt && Date.now() - new Date(m.lastSeenAt).getTime() < 35_000),
    };
  });

  // Drop the avatar for *me*, TopNav already shows the user's profile.
  const peerList = merged.filter((m) => !(m.kind === me.kind && m.id === me.id));
  if (peerList.length === 0) return null;

  const canPeek = !isStudent;
  const openAlerts = canPeek ? alerts.filter((a) => !dismissed.has(a.id)) : [];
  const alertedStudents = new Set(openAlerts.map((a) => a.studentId));
  const nameOf = (id: string) => roster.find((m) => m.kind === "student" && m.id === id)?.name;

  // A real class is 20-30 children. One fixed-width pip each pushed the header
  // until the credits pill sat on top of "Concepts unlocked" (seen on staging at
  // ~1000px). Show the teacher and who is online first, cap the row, and fold
  // the rest into "+N" (its tooltip names them; the room page lists everyone).
  const ranked = [...peerList].sort((a, b) => (a.kind === "teacher" ? -1 : 0) - (b.kind === "teacher" ? -1 : 0) || Number(b.online) - Number(a.online));
  const cap = Math.max(0, Math.min(maxPips, MAX_PIPS));
  const shown = ranked.slice(0, cap);
  const hidden = ranked.slice(cap);

  return (
    <>
      {cap > 0 && <div className="flex items-center gap-1 mr-1 shrink-0">
        {hidden.length > 0 && (
          <span
            className="shrink-0 inline-grid place-items-center rounded-full text-[10px] font-extrabold order-last"
            style={{ width: 30, height: 30, background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
            title={hidden.map((m) => m.name).join(", ")}
            aria-label={`${hidden.length} more in this room`}
          >
            +{hidden.length}
          </span>
        )}
        {shown.map((m) => (
          <AvatarPip
            key={`${m.kind}:${m.id}`}
            member={m}
            onClick={() => {
              if (canPeek && m.kind === "student") setPeekStudentId(m.id);
            }}
            canPeek={canPeek && m.kind === "student"}
            alerted={m.kind === "student" && alertedStudents.has(m.id)}
          />
        ))}
      </div>}
      {canPeek && (
        <AlertDock alerts={openAlerts} nameOf={nameOf} onOpenStudent={setPeekStudentId} dismiss={dismiss} />
      )}
      {peekStudentId && roomId && (
        <Suspense fallback={null}>
          <PeekPanel
            roomId={roomId}
            studentId={peekStudentId}
            projectId={roomProjectId ?? undefined}
            onClose={() => setPeekStudentId(null)}
          />
        </Suspense>
      )}
    </>
  );
}

function AvatarPip({
  member,
  onClick,
  canPeek,
  alerted,
}: {
  member: Member & { online: boolean };
  onClick: () => void;
  canPeek: boolean;
  /** This child has an alert the teacher hasn't closed. */
  alerted?: boolean;
}) {
  const initials = (member.name || "?").trim().slice(0, 1).toUpperCase();
  const bg = member.kind === "teacher"
    ? "linear-gradient(135deg, var(--snap-yellow), var(--snap-pink))"
    : "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))";
  const tooltip = `${member.name}${member.kind === "teacher" ? " (teacher)" : ""}` +
    (member.currentTaskId ? `, currently on a step` : "") +
    (alerted ? ", has an alert" : "");

  return (
    <button
      type="button"
      onClick={onClick}
      title={tooltip}
      aria-label={tooltip}
      className="cl-pip relative shrink-0 press-bounce"
      style={{
        width: 30,
        height: 30,
        borderRadius: "50%",
        background: bg,
        color: "#11111b",
        fontSize: 12,
        fontWeight: 800,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: member.online ? 1 : 0.45,
        filter: member.online ? "none" : "grayscale(0.4)",
        cursor: canPeek ? "pointer" : "default",
        border: "2px solid var(--ctp-base)",
      }}
    >
      {initials}
      {alerted && (
        <span
          aria-hidden
          data-testid="avatar-alert"
          style={{
            position: "absolute",
            right: -3,
            top: -3,
            width: 11,
            height: 11,
            borderRadius: "50%",
            background: "var(--ctp-red)",
            boxShadow: "0 0 0 2px var(--ctp-base)",
          }}
        />
      )}
      <span
        aria-hidden
        style={{
          position: "absolute",
          right: -1,
          bottom: -1,
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: member.online ? "#22C55E" : "var(--ctp-overlay0)",
          boxShadow: member.online
            ? "0 0 0 2px var(--ctp-base), 0 0 0 3px rgba(34,197,94,0.45)"
            : "0 0 0 2px var(--ctp-base)",
          animation: member.online ? "pip-pulse 1.6s ease-in-out infinite" : undefined,
        }}
      />
      <style>{`
        @keyframes pip-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.18); opacity: 0.75; }
        }
      `}</style>
    </button>
  );
}
