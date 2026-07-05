// Rooms — the teacher's live-class cockpit. Lives on its own page (not the
// learner home) so "run my classes" and "learn/build a project" don't fight
// for the same screen. Teacher-only: students live in the /play flow and the
// nav item that points here is gated, so they never see it.
//
// Visual language follows Portfolio / Library / Concepts:
//   • h1 = text-2xl font-bold (NOT hero-text), informational subtitle
//   • optional 3-stat row at the top (small cards, colored-dot label)
//   • cards = rounded-lg p-4, mantle bg, surface0 border, hover swaps bg to
//     surface0. NO shadow lifts, NO pink card glow, NO per-card "Enter →"
//     CTA — clicking the whole card IS the action (Portfolio pattern).
//   • pink/yellow gradient reserved for ONE page-level primary (Create room).
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiListRooms, type RoomRow } from "@/lib/api";
import { NewRoomDialog } from "@/components/rooms/NewRoomDialog";
import { enterRoom } from "@/lib/roomContext";

/** Resolve a project's human title from its id (the card otherwise shows the
 *  raw slug, leaking internal version suffixes like "-v2"). */
function useProjectTitle(projectId: string): string | null {
  const [title, setTitle] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    import(`@/data/projects/${projectId}.json`)
      .then((m) => { if (alive) setTitle(((m.default as { title?: string }).title) ?? null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [projectId]);
  return title;
}

/** Fallback label while the title loads — drops the -v2 version suffix so the
 *  internal versioning never shows to a teacher. */
function prettyProject(projectId: string): string {
  return projectId.replace(/-v\d+$/, "").replace(/-/g, " ");
}

export function RoomsListPage() {
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  async function refresh() {
    try {
      const r = await apiListRooms();
      setRooms(r.rooms);
    } catch {
      setRooms([]); // 401 / network → empty
    }
  }
  useEffect(() => { void refresh(); }, []);

  const totalKids = rooms?.reduce((s, r) => s + r.students.length, 0) ?? 0;
  const startedKids =
    rooms?.reduce(
      (s, r) => s + r.students.filter((st) => st.completedCount > 0).length,
      0,
    ) ?? 0;

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-5xl mx-auto px-10 py-8">
        {/* Header — same shape as Portfolio / Library / Concepts: a plain
            h1 (no hero gradient), a short informational subtitle, and the
            page-level primary CTA on the right. */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
              Rooms
            </h1>
            <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              Each room is a live class. Share the play links with your students, then hop in and teach together.
            </p>
          </div>
          <button
            onClick={() => setCreating(true)}
            className="px-4 py-2 rounded-full font-extrabold text-[13px] press-bounce shrink-0"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
            }}
          >
            + Create room
          </button>
        </div>

        {/* Stat row — Portfolio's exact pattern: 3 small mantle cards with a
            10px uppercase label + colored dot, big number below. Only shown
            once there's something real to count. */}
        {rooms && rooms.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <Stat label="Rooms"    value={rooms.length}                color="var(--ctp-green)" />
            <Stat label="Students" value={totalKids}                   color="var(--ctp-mauve)" />
            <Stat label="Started"  value={`${startedKids}/${totalKids}`} color="var(--ctp-yellow)" />
          </div>
        )}

        {rooms === null ? (
          <div className="text-[13px] py-8 text-center" style={{ color: "var(--ctp-overlay0)" }}>
            Loading…
          </div>
        ) : rooms.length === 0 ? (
          <EmptyState onCreate={() => setCreating(true)} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rooms.map((r) => <RoomCard key={r.id} room={r} />)}
          </div>
        )}

        {creating && (
          <NewRoomDialog
            onClose={() => setCreating(false)}
            onCreated={(roomId) => { setCreating(false); navigate(`/rooms/${roomId}`); }}
          />
        )}
      </div>
    </div>
  );
}

/** Identical to Portfolio's Stat — kept inline (rather than imported) so the
 *  rooms page stays self-contained, but the visual spec is the same. */
function Stat({ label, value, color }: { label: string; value: React.ReactNode; color: string }) {
  return (
    <div
      className="rounded-lg p-3"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
    >
      <div
        className="flex items-center gap-2 text-[10px] uppercase tracking-wide font-bold"
        style={{ color: "var(--ctp-subtext0)" }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </div>
      <div className="text-2xl font-bold mt-1 tabular-nums" style={{ color: "var(--ctp-text)" }}>
        {value}
      </div>
    </div>
  );
}

function fmtRoomCreated(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return (
    d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
    " · " +
    d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  );
}

function RoomCard({ room }: { room: RoomRow }) {
  const title = useProjectTitle(room.projectId);
  const enter = () => enterRoom(room.id, `/projects/${room.projectId}`);
  // Portfolio pattern: a calm card whose hover swaps the surface to a
  // slightly lighter mantle. Whole card is the click target (= enter room);
  // the only secondary action is a quiet "View progress" link in the meta
  // row, which navigates to the management/detail view.
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={enter}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") enter(); }}
      title="Enter this room"
      className="block rounded-lg p-4 transition-colors cursor-pointer"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      <div className="flex items-start gap-3">
        {/* Icon block on the left — matches Portfolio's icon-on-left layout.
            A small project-tinted rocket tile reads as "this room is THIS
            project" at a glance. */}
        <div
          className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center text-[20px]"
          style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
          aria-hidden
        >
          🚀
        </div>
        <div className="flex-1 min-w-0">
          {/* Status pill (colored dot + small uppercase label) — Portfolio
              uses this for status; on a room it's "READY" with the kid count
              tucked in, or "EMPTY" if no students yet. */}
          <div className="flex items-center gap-1.5 mb-0.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: room.students.length > 0 ? "var(--ctp-green)" : "var(--ctp-overlay0)" }}
            />
            <span
              className="text-[10px] uppercase tracking-wider font-bold"
              style={{ color: room.students.length > 0 ? "var(--ctp-green)" : "var(--ctp-overlay0)" }}
            >
              {room.students.length > 0
                ? `Ready · ${room.students.length} ${room.students.length === 1 ? "kid" : "kids"}`
                : "No students yet"}
            </span>
          </div>
          {/* Room name */}
          <div className="text-[15px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
            {room.name}
          </div>
          {/* Meta row: project · created · View progress. All inline 11px
              overlay0, dot-separated. View progress is a quiet mauve link —
              not a pill, not pink — same weight as the meta. */}
          <div className="text-[11px] mt-1 flex items-center gap-2 flex-wrap" style={{ color: "var(--ctp-overlay0)" }}>
            <span className="truncate">{title ?? prettyProject(room.projectId)}</span>
            <span>·</span>
            <span>{fmtRoomCreated(room.createdAt)}</span>
            <span>·</span>
            <Link
              to={`/rooms/${room.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold transition-colors"
              style={{ color: "var(--ctp-mauve)" }}
              onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
              onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
              title="See live progress, copy play links, add students"
            >
              View progress
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div
      className="text-center py-16 rounded-lg"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}
    >
      <div className="text-5xl mb-3">🏫</div>
      <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
        No rooms yet
      </div>
      <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
        Create your first room to mint play links for your students.
      </div>
      <button
        onClick={onCreate}
        className="px-4 py-2 rounded-full font-extrabold text-[13px] press-bounce"
        style={{
          background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
          color: "#11111b",
          boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
        }}
      >
        + Create your first room
      </button>
    </div>
  );
}
