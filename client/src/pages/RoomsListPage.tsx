// Rooms — the teacher's class cockpit. ONE page, a Demo / Paid toggle.
//
// Why a toggle (not two nav tabs): the two worlds have opposite scale and
// lifecycle — PAID is ~20 persistent scheduled classrooms (mixed 1:1 + group);
// DEMO is 5-6 walk-in Robo trials a day that pile into the hundreds over time.
// A flat "all rooms" list drowns. So per side we lead with what's relevant NOW
// (the most recently created/active rooms) and keep the long tail searchable
// below — a class is one hour, so a static "8 students" stat is useless; the
// teacher needs "what did I just run / what's next", not an inventory count.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiListRooms, type RoomRow } from "@/lib/api";
import { NewRoomDialog } from "@/components/rooms/NewRoomDialog";
import { enterRoom } from "@/lib/roomContext";

type Tab = "paid" | "demo";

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

function prettyProject(projectId: string): string {
  return projectId.replace(/-v\d+$/, "").replace(/-/g, " ");
}

const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
function dayOffset(iso: string): number {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
}
function fmtClassTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unscheduled";
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const off = dayOffset(iso);
  if (off === 0) return `Today · ${time}`;
  if (off === 1) return `Tomorrow · ${time}`;
  if (off === -1) return `Yesterday · ${time}`;
  return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${time}`;
}

type Bucket = "today" | "upcoming" | "past";
function bucketOf(r: RoomRow): Bucket {
  if (!r.scheduledAt) return "past"; // unscheduled paid room → needs re-scheduling
  const off = dayOffset(r.scheduledAt);
  return off === 0 ? "today" : off > 0 ? "upcoming" : "past";
}
const BUCKET_COLOR: Record<Bucket, string> = {
  today: "var(--ctp-green)",
  upcoming: "var(--ctp-blue)",
  past: "var(--ctp-overlay0)",
};
const BUCKET_ICON: Record<Bucket, string> = { today: "🟢", upcoming: "📅", past: "🕓" };
function fmtCreated(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function RoomsListPage() {
  const [all, setAll] = useState<RoomRow[] | null>(null);
  const [tab, setTab] = useState<Tab>("paid");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  async function refresh() {
    try {
      const r = await apiListRooms();
      setAll(r.rooms);
    } catch {
      setAll([]);
    }
  }
  useEffect(() => { void refresh(); }, []);

  const inTab = useMemo(
    () => (all ?? []).filter((r) => (tab === "paid" ? r.type === "paid" : r.type !== "paid")),
    [all, tab],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return inTab;
    return inTab.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.students.some((s) => s.name.toLowerCase().includes(q)),
    );
  }, [inTab, query]);

  // Demo: most-recently-created first ("what's relevant now").
  const sorted = useMemo(
    () => [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [filtered],
  );
  const recent = sorted.slice(0, 4);
  const rest = sorted.slice(4);

  // Paid: bucket by schedule, sorted logically — Today & Upcoming soonest-first,
  // Past most-recent-first.
  const byTimeAsc = (a: RoomRow, b: RoomRow) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? "");
  const byTimeDesc = (a: RoomRow, b: RoomRow) => (b.scheduledAt ?? "").localeCompare(a.scheduledAt ?? "");
  const paidToday = filtered.filter((r) => bucketOf(r) === "today").sort(byTimeAsc);
  const paidUpcoming = filtered.filter((r) => bucketOf(r) === "upcoming").sort(byTimeAsc);
  const paidPast = filtered.filter((r) => bucketOf(r) === "past").sort(byTimeDesc);

  // Stats are scoped to the active toggle.
  const students = inTab.reduce((s, r) => s + r.students.length, 0);
  const lessonsDone = inTab.reduce(
    (s, r) => s + r.students.reduce((a, st) => a + (st.lessonsCompleted ?? 0), 0),
    0,
  );

  const ready = all !== null;

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-5xl mx-auto px-10 py-8">
        {/* Header: title + Demo/Paid toggle, and (demo only) Create room */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>Rooms</h1>
            <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {tab === "paid"
                ? "Your scheduled paid classes. Open one to start a session and pick the lesson."
                : "Walk-in trial rooms. Spin one up, share play links, run a demo."}
            </p>
          </div>
          {tab === "demo" && (
            <button
              onClick={() => setCreating(true)}
              className="px-4 py-2 rounded-full font-extrabold text-[13px] press-bounce shrink-0"
              style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", boxShadow: "0 6px 18px rgba(255,45,135,0.4)" }}
            >
              + Create demo
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
          <Toggle tab={tab} onChange={setTab} counts={{ paid: (all ?? []).filter((r) => r.type === "paid").length, demo: (all ?? []).filter((r) => r.type !== "paid").length }} />
          {inTab.length > 6 && (
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search room or student…"
              className="input max-w-[240px] text-[13px]"
            />
          )}
        </div>

        {/* Slim, meaningful summary — scoped to the toggle. */}
        {ready && inTab.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-7">
            <Stat label={tab === "paid" ? "Paid classes" : "Demo rooms"} value={inTab.length} color="var(--ctp-mauve)" />
            <Stat label="Students" value={students} color="var(--ctp-green)" />
            <Stat label="Lessons completed" value={lessonsDone} color="var(--ctp-yellow)" />
          </div>
        )}

        {!ready ? (
          <div className="text-[13px] py-8 text-center" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <EmptyState tab={tab} query={query} onCreate={() => setCreating(true)} />
        ) : tab === "paid" ? (
          <div className="space-y-7">
            {paidToday.length > 0 && (
              <Section title="Today" dot={BUCKET_COLOR.today}>{paidToday.map((r) => <RoomCard key={r.id} room={r} />)}</Section>
            )}
            {paidUpcoming.length > 0 && (
              <Section title="Upcoming" dot={BUCKET_COLOR.upcoming}>{paidUpcoming.map((r) => <RoomCard key={r.id} room={r} />)}</Section>
            )}
            {paidPast.length > 0 && (
              <Section title="Past" dot={BUCKET_COLOR.past}>{paidPast.map((r) => <RoomCard key={r.id} room={r} />)}</Section>
            )}
          </div>
        ) : (
          <div className="space-y-7">
            <Section title={query ? "Matches" : "Recently active"}>
              {recent.map((r) => <RoomCard key={r.id} room={r} />)}
            </Section>
            {rest.length > 0 && (
              <Section title="All demos">
                {rest.map((r) => <RoomCard key={r.id} room={r} />)}
              </Section>
            )}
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

function Toggle({ tab, onChange, counts }: { tab: Tab; onChange: (t: Tab) => void; counts: { paid: number; demo: number } }) {
  return (
    <div className="inline-flex p-0.5 rounded-full" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      {(["paid", "demo"] as Tab[]).map((t) => {
        const active = t === tab;
        return (
          <button
            key={t}
            onClick={() => onChange(t)}
            className="px-4 py-1.5 rounded-full text-[13px] font-bold transition-colors"
            style={active
              ? { background: "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))", color: "#11111b" }
              : { color: "var(--ctp-subtext0)", background: "transparent" }}
          >
            {t === "paid" ? "Paid classes" : "Demos"}
            <span className="ml-1.5 tabular-nums" style={{ opacity: 0.8 }}>{counts[t]}</span>
          </button>
        );
      })}
    </div>
  );
}

function Section({ title, dot, children }: { title: string; dot?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2.5">
        {dot && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dot }} />}
        <span className="text-[11px] uppercase tracking-wider font-bold" style={{ color: dot ?? "var(--ctp-subtext0)" }}>{title}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: React.ReactNode; color: string }) {
  return (
    <div className="rounded-lg p-3" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </div>
      <div className="text-2xl font-bold mt-1 tabular-nums" style={{ color: "var(--ctp-text)" }}>{value}</div>
    </div>
  );
}

function RoomCard({ room }: { room: RoomRow }) {
  const navigate = useNavigate();
  const title = useProjectTitle(room.projectId);
  const paid = room.type === "paid";
  const bucket = paid ? bucketOf(room) : null;
  // Paid → open the room detail to start a session (pick the lesson). Demo →
  // straight into the project (walk-in, fixed Robo).
  const go = () => (paid ? navigate(`/rooms/${room.id}`) : enterRoom(room.id, `/projects/${room.projectId}`));
  const statusColor = bucket
    ? BUCKET_COLOR[bucket]
    : room.students.length > 0 ? "var(--ctp-green)" : "var(--ctp-overlay0)";
  const status = paid
    ? room.scheduledAt ? fmtClassTime(room.scheduledAt) : "Needs scheduling"
    : room.students.length > 0 ? `Ready · ${room.students.length} ${room.students.length === 1 ? "kid" : "kids"}` : "No students yet";
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") go(); }}
      title={paid ? "Open this class" : "Enter this room"}
      className="block rounded-lg p-4 transition-colors cursor-pointer"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center text-[20px]" style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }} aria-hidden>
          {paid ? BUCKET_ICON[bucket!] : "🚀"}
        </div>
        <div className="flex-1 min-w-0">
          {/* Top row: schedule/status (left, colour-coded) + lesson TAG (right) */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusColor }} />
              <span className="text-[10px] uppercase tracking-wider font-bold truncate" style={{ color: statusColor }}>{status}</span>
              {paid && room.students.length > 0 && (
                <span className="text-[10px] font-bold shrink-0" style={{ color: "var(--ctp-overlay0)" }}>
                  · {room.students.length === 1 ? "1:1" : `group of ${room.students.length}`}
                </span>
              )}
            </div>
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 truncate max-w-[45%]"
              style={{ backgroundColor: "rgba(250,179,135,0.16)", color: "var(--ctp-peach)" }}
              title="Lesson"
            >
              {title ?? prettyProject(room.projectId)}
            </span>
          </div>
          {/* Name */}
          <div className="text-[15px] font-semibold truncate mt-1" style={{ color: "var(--ctp-text)" }}>{room.name}</div>
          {/* Meta + CTA */}
          <div className="flex items-center justify-between gap-2 mt-2">
            <span className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
              {paid ? `created ${fmtCreated(room.createdAt)}` : `${room.students.length} ${room.students.length === 1 ? "kid" : "kids"}`}
            </span>
            <Link
              to={`/rooms/${room.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors shrink-0"
              style={{ color: "var(--ctp-mauve)", border: "1px solid rgba(203,166,247,0.4)", background: "rgba(203,166,247,0.08)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.18)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.08)"; }}
              title="See progress, sessions, play links"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ tab, query, onCreate }: { tab: Tab; query: string; onCreate: () => void }) {
  if (query) {
    return (
      <div className="text-center py-16 rounded-lg" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
        <div className="text-4xl mb-3">🔍</div>
        <div className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>No {tab === "paid" ? "classes" : "demos"} match “{query}”.</div>
      </div>
    );
  }
  return (
    <div className="text-center py-16 rounded-lg" style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}>
      <div className="text-5xl mb-3">{tab === "paid" ? "📅" : "🏫"}</div>
      <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
        {tab === "paid" ? "No classes scheduled" : "No demo rooms yet"}
      </div>
      <div className="text-[13px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
        {tab === "paid"
          ? "Paid classes are scheduled by your ClassLab admin and appear here at class time."
          : "Create a trial room to mint play links for a demo class."}
      </div>
      {tab === "demo" && (
        <button onClick={onCreate} className="px-4 py-2 rounded-full font-extrabold text-[13px] press-bounce" style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", boxShadow: "0 6px 18px rgba(255,45,135,0.4)" }}>
          + Create your first demo
        </button>
      )}
    </div>
  );
}
