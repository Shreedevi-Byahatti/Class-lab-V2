// Rooms — the teacher's live-class cockpit. Lives on its own page (not the
// learner home) so "run my classes" and "learn/build a project" don't fight
// for the same screen. Teacher-only: students live in the /play flow and the
// nav item that points here is gated, so they never see it.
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

  return (
    <div className="h-full overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      <div className="max-w-5xl mx-auto px-10 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold hero-text mb-1">🏫 My Rooms</h1>
            <p className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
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

        {rooms === null ? (
          <div className="text-[13px] animate-pulse" style={{ color: "var(--ctp-overlay0)" }}>
            Loading rooms…
          </div>
        ) : rooms.length === 0 ? (
          <div
            className="rounded-xl p-10 text-center"
            style={{ background: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}
          >
            <div className="text-3xl mb-2">🪐</div>
            <div className="text-[14px] font-bold mb-1" style={{ color: "var(--ctp-text)" }}>
              No rooms yet
            </div>
            <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
              Create your first room and share play links with your students.
            </div>
          </div>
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
  const [hover, setHover] = useState(false);
  const title = useProjectTitle(room.projectId);
  const enter = () => enterRoom(room.id, `/projects/${room.projectId}`);
  // Brighten on hover so the card feels alive (and the surrounding page
  // doesn't read as a flat dark wash) — the chosen accent is the same
  // pink/yellow gradient that drives the Enter-room arrow.
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={enter}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") enter(); }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title="Enter this room"
      className="rounded-2xl p-4 transition-all cursor-pointer"
      style={{
        background: hover ? "var(--ctp-surface0)" : "var(--ctp-mantle)",
        border: `1px solid ${hover ? "var(--snap-pink)" : "var(--ctp-surface1)"}`,
        boxShadow: hover
          ? "0 12px 28px rgba(255,45,135,0.18), 0 4px 12px rgba(0,0,0,0.18)"
          : "0 4px 12px rgba(0,0,0,0.10)",
        transform: hover ? "translateY(-1px)" : "none",
      }}
    >
      {/* Header: room name + "View progress" pill (was a "1 KID" tag) — the
          pill is the secondary entry point to the management view (copy
          links, add students, watch live workspaces). Stopping propagation
          so clicking the pill doesn't ALSO enter the room. */}
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="text-[16px] font-extrabold leading-snug truncate" style={{ color: "var(--ctp-text)" }}>
          {room.name}
        </div>
        <Link
          to={`/rooms/${room.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shrink-0 inline-flex items-center gap-1 transition-colors"
          style={{ background: "rgba(255,45,135,0.16)", color: "var(--snap-pink)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,45,135,0.28)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,45,135,0.16)"; }}
          title="See live progress, copy play links, add students"
        >
          👥 View progress
        </Link>
      </div>

      {/* Project + created chips (was two dim text rows). */}
      <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
        <span
          className="text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1"
          style={{ background: "rgba(137,180,250,0.16)", color: "var(--ctp-blue)" }}
        >
          🚀 {title ?? prettyProject(room.projectId)}
        </span>
        <span
          className="text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1"
          style={{ background: "rgba(249,226,175,0.16)", color: "var(--ctp-yellow)" }}
        >
          🕐 {fmtRoomCreated(room.createdAt)}
        </span>
        <span
          className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
          style={{ background: "rgba(203,166,247,0.16)", color: "var(--ctp-mauve)" }}
        >
          {room.students.length} {room.students.length === 1 ? "kid" : "kids"}
        </span>
      </div>

      {room.students.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {room.students.slice(0, 4).map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded"
              style={{ background: "var(--ctp-base)", color: "var(--ctp-subtext1)" }}
              title={`${s.name} — ${s.completedCount} steps done`}
            >
              {s.name} <span style={{ color: "var(--ctp-overlay0)" }}>·</span>{" "}
              <span style={{ color: "var(--ctp-mauve)" }}>{s.completedCount}/12</span>
            </span>
          ))}
          {room.students.length > 4 && (
            <span className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
              +{room.students.length - 4} more
            </span>
          )}
        </div>
      )}

      {/* Footer: just Enter room → on the right. The whole card is the
          click target; this is the visual cue for it. */}
      <div
        className="flex items-center justify-end mt-3 pt-2.5"
        style={{ borderTop: "1px solid var(--ctp-surface0)" }}
      >
        <span
          className="text-[13px] font-extrabold flex items-center gap-1 transition-all duration-150"
          style={{
            color: hover ? "var(--snap-yellow)" : "var(--ctp-subtext0)",
            transform: hover ? "translateX(3px)" : "none",
          }}
          aria-hidden
        >
          Enter room →
        </span>
      </div>
    </div>
  );
}
