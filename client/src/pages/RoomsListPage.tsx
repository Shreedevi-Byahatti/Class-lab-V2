// Rooms, the teacher's live-class cockpit. Lives on its own page (not the
// learner home) so "run my classes" and "learn/build a project" don't fight
// for the same screen. Teacher-only: students live in the /play flow and the
// nav item that points here is gated, so they never see it.
//
// Visual language follows Portfolio / Library / Concepts:
//   • h1 = text-2xl font-bold (NOT hero-text), informational subtitle
//   • optional 3-stat row at the top (small cards, colored-dot label)
//   • cards = rounded-lg p-4, mantle bg, surface0 border, hover swaps bg to
//     surface0. NO shadow lifts, NO pink card glow, NO per-card "Enter →"
//     CTA, clicking the whole card IS the action (Portfolio pattern).
//   • pink/yellow gradient reserved for ONE page-level primary (Create room).
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiListRooms, type RoomRow } from "@/lib/api";
import { getModule } from "@/lib/catalog";
import { paidModuleOf } from "@/lib/modules";
import { NewRoomDialog } from "@/components/rooms/NewRoomDialog";
import { enterRoom } from "@/lib/roomContext";
import { usePortfolioSummary } from "@/lib/portfolioSummary";
import { RoomWaitingPill } from "@/components/portfolio/teacher/RoomWaitingPill";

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

/** Fallback label while the title loads, drops the -v2 version suffix so the
 *  internal versioning never shows to a teacher. */
function prettyProject(projectId: string): string {
  return projectId.replace(/-v\d+$/, "").replace(/-/g, " ");
}

export function RoomsListPage() {
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [tab, setTab] = useState<"rooms" | "classrooms">("rooms");
  const [creating, setCreating] = useState(false);
  // Project id carried in from the Projects deep-link (?project=<id>&new=1),
  // handed to the New Room dialog as its preselect. Cleared when the dialog
  // closes so a later manual "+ Create room" starts from the default pick.
  const [deepLinkProject, setDeepLinkProject] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Portfolio waiting counts per room (null when the portfolio is off).
  const summary = usePortfolioSummary();

  async function refresh() {
    try {
      const r = await apiListRooms();
      setRooms(r.rooms);
    } catch {
      setRooms([]); // 401 / network → empty
    }
  }
  useEffect(() => { void refresh(); }, []);

  // Deep-link from Projects ("Run with a class →"): /rooms?project=<id>&new=1
  // auto-opens the New Room dialog once, preselecting ?project when the dialog
  // knows it (unknown ids fall back to the default selection inside the
  // dialog). Both params are then cleared with a replace so refresh/back
  // doesn't re-open the dialog. Same consume-and-clear idiom as ConceptsPage's
  // ?focus= handling; re-runs are no-ops once `new` is gone.
  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    setDeepLinkProject(searchParams.get("project"));
    setCreating(true);
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    next.delete("project");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Split by platform type: "paid" rooms are recurring Classrooms; everything
  // else (demo / walk-in) stays under Rooms. The toggle picks which list shows.
  const demoRooms = (rooms ?? []).filter((r) => r.type !== "paid");
  const classrooms = (rooms ?? []).filter((r) => r.type === "paid");
  const shown = tab === "classrooms" ? classrooms : demoRooms;
  const shownKids = shown.reduce((s, r) => s + r.students.length, 0);
  const shownStarted = shown.reduce(
    (s, r) => s + r.students.filter((st) => st.completedCount > 0).length,
    0,
  );

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-5xl mx-auto px-10 py-8">
        {/* Header, same shape as Portfolio / Library / Concepts: a plain
            h1 (no hero gradient), a short informational subtitle, and the
            page-level primary CTA on the right. */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
              Rooms
            </h1>
            <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {tab === "classrooms"
                ? "Classrooms are your recurring classes, long-term groups you teach a curriculum to, lesson by lesson."
                : "Each room is a live class. Share the play links with your students, then hop in and teach together."}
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

        {/* Rooms / Classrooms toggle, segmented control; only shown once there
            are rooms to split between. "paid" rooms are the recurring classrooms. */}
        {rooms && rooms.length > 0 && (
          <div
            className="inline-flex items-center gap-1 p-1 rounded-full mb-5"
            style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
          >
            <TabPill active={tab === "rooms"} onClick={() => setTab("rooms")} icon="🚀" label="Demo Room" count={demoRooms.length} />
            <TabPill active={tab === "classrooms"} onClick={() => setTab("classrooms")} icon="🏫" label="Classrooms" count={classrooms.length} />
          </div>
        )}

        {/* Stat row, Portfolio's 3-small-card pattern, scoped to the tab. */}
        {rooms && rooms.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <Stat label={tab === "classrooms" ? "Classrooms" : "Demo Room"} value={shown.length}                  color="var(--ctp-green)" />
            <Stat label="Students"                                       value={shownKids}                     color="var(--ctp-mauve)" />
            {/* completedCount is per room's CURRENT lesson, so say so: opening
             *  the next lesson resets it without anyone losing work (QA1-07). */}
            <Stat label="Started this lesson"                            value={`${shownStarted}/${shownKids}`} color="var(--ctp-yellow)" />
          </div>
        )}

        {rooms === null ? (
          <div className="text-[13px] py-8 text-center" style={{ color: "var(--ctp-overlay0)" }}>
            Loading…
          </div>
        ) : rooms.length === 0 ? (
          <EmptyState onCreate={() => setCreating(true)} />
        ) : shown.length === 0 ? (
          tab === "classrooms" ? (
            <ClassroomEmptyState />
          ) : (
            <div
              className="text-center py-12 rounded-lg text-[13px]"
              style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
            >
              No rooms yet, create one above.
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {shown.map((r) => {
              // Portfolio's slot (SPEC §3.7): the waiting pill, on demo rooms too
              // (demo pieces live with their room, P-24).
              const pill = <RoomWaitingPill roomId={r.id} waiting={summary?.[r.id]} />;
              return tab === "classrooms"
                ? <ClassroomCard key={r.id} room={r} pill={pill} />
                : <RoomCard key={r.id} room={r} pill={pill} />;
            })}
          </div>
        )}

        {creating && (
          <NewRoomDialog
            initialProjectId={deepLinkProject ?? undefined}
            onClose={() => { setCreating(false); setDeepLinkProject(null); }}
            onCreated={(roomId) => { setCreating(false); navigate(`/rooms/${roomId}`); }}
          />
        )}
      </div>
    </div>
  );
}

/** Identical to Portfolio's Stat, kept inline (rather than imported) so the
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

/** Segmented-control pill for the Rooms / Classrooms toggle. Active = raised
 *  base tile with mauve text; inactive = quiet subtext. */
function TabPill({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className="px-4 py-1.5 rounded-full text-[13px] font-bold transition-colors press-bounce"
      style={{
        backgroundColor: active ? "var(--ctp-base)" : "transparent",
        color: active ? "var(--ctp-mauve)" : "var(--ctp-subtext0)",
        boxShadow: active ? "0 1px 3px rgba(0,0,0,0.25)" : "none",
      }}
    >
      <span aria-hidden className="mr-1">{icon}</span>
      {`${label} · ${count}`}
    </button>
  );
}

/** A recurring Classroom card, same calm shell as RoomCard, but surfaces the
 *  classroom facts: recurring + student count, the curriculum, and lesson
 *  progress. Whole card enters the room; "View progress" opens the detail. */
function ClassroomCard({ room, pill }: { room: RoomRow; pill?: React.ReactNode }) {
  const enter = () => enterRoom(room.id, `/projects/${room.projectId}`);
  // [PR-0] SPEC §3.7: the module is the paid module of the room's active
  // lesson (never a hard-coded Coding Fundamentals), and the count is how many
  // lessons the teacher opened, with no denominator.
  // A room whose opened lessons come from more than one module (a mixed 1:1
  // room) is labelled "Mixed lessons", not the active lesson's module (QA2-06).
  const moduleId = paidModuleOf(room.projectId);
  const moduleIds = new Set((room.unlockedProjects ?? []).map((p) => paidModuleOf(p) ?? `none:${p}`));
  const mixed = moduleIds.size > 1;
  const moduleTitle = mixed ? "Mixed lessons" : moduleId ? (getModule(moduleId)?.title ?? null) : null;
  const opened = room.completedLessons ?? 0;
  const n = room.students.length;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={enter}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") enter(); }}
      title="Enter this classroom"
      className="block rounded-lg p-4 transition-colors cursor-pointer"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center text-[20px]"
          style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
          aria-hidden
        >
          🏫
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--ctp-mauve)" }} />
            <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-mauve)" }}>
              {`Recurring · ${n} ${n === 1 ? "student" : "students"}`}
            </span>
          </div>
          <div className="text-[15px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
            {room.name}
          </div>
          <div className="text-[11px] mt-1 flex items-center gap-2 flex-wrap" style={{ color: "var(--ctp-overlay0)" }}>
            {moduleTitle && (
              <>
                <span className="truncate">{moduleTitle}</span>
                <span>·</span>
              </>
            )}
            <span>{`${opened} opened`}</span>
            <span>·</span>
            <Link
              to={`/rooms/${room.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold transition-colors"
              style={{ color: "var(--ctp-mauve)" }}
              onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
              onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
              title="Manage this classroom, lessons, students, progress"
            >
              View progress
            </Link>
          </div>
          {pill && <div className="mt-2 empty:hidden">{pill}</div>}
        </div>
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

function RoomCard({ room, pill }: { room: RoomRow; pill?: React.ReactNode }) {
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
        {/* Icon block on the left, matches Portfolio's icon-on-left layout.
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
          {/* Status pill (colored dot + small uppercase label), Portfolio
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
              overlay0, dot-separated. View progress is a quiet mauve link ,
              not a pill, not pink, same weight as the meta. */}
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
          {pill && <div className="mt-2 empty:hidden">{pill}</div>}
        </div>
      </div>
    </div>
  );
}

/** Empty state for the Classrooms tab. Unlike demo Rooms, a teacher does NOT
 *  create classrooms, they're provisioned by the school (with students +
 *  curriculum) and assigned. So there is no CTA here, just an explanation of
 *  where they come from. */
function ClassroomEmptyState() {
  return (
    <div
      className="text-center py-16 rounded-lg"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}
    >
      <div className="text-5xl mb-3">🏫</div>
      <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
        No classrooms yet
      </div>
      <div className="text-[13px] max-w-sm mx-auto leading-relaxed" style={{ color: "var(--ctp-subtext0)" }}>
        Classrooms are recurring classes your school sets up and assigns to you, with the students and curriculum already in place. One shows up here as soon as you're added to it.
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
