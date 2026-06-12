import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import projectIndex from "@/data/projects/index.json";
import { useStore } from "@/store";
import { stickerStyle } from "@/lib/profile";
import { Flame, OrbitSparkles } from "@/components/lab/LabOrnaments";

type ProjectListEntry = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  estimatedMinutes: number;
  thumbnail?: string;
};

export function LandingPage() {
  const studentName = useStore((s) => s.studentName);
  const profileHandle = useStore((s) => s.profile.handle);
  const projects = useStore((s) => s.projects);
  const [items, setItems] = useState<ProjectListEntry[]>([]);

  useEffect(() => {
    Promise.all(
      (projectIndex as string[]).map(async (id) => {
        const m = await import(`@/data/projects/${id}.json`);
        const j = m.default as ProjectListEntry;
        return { id, title: j.title, subtitle: j.subtitle, ageBand: j.ageBand, estimatedMinutes: j.estimatedMinutes, thumbnail: j.thumbnail };
      }),
    ).then(setItems);
  }, []);

  // Split + pick most-recent in-progress
  const inProgress = items.filter((p) => projects[p.id] && !projects[p.id].completedAt);
  const todo = items.filter((p) => !projects[p.id]);
  const done = items.filter((p) => projects[p.id]?.completedAt);
  const mostRecent = inProgress.slice().sort((a, b) => {
    const ta = projects[a.id]?.startedAt ?? 0;
    const tb = projects[b.id]?.startedAt ?? 0;
    return tb - ta;
  })[0];

  const greetName = profileHandle || studentName || "friend";

  return (
    <div
      className="h-full overflow-y-auto relative"
      style={{ backgroundColor: "var(--ctp-base)" }}
    >
      {/* AI hero backdrop — looping wild-lab video pinned to the BOTTOM of the
          page so the lab equipment is in the lower band. PNG poster shows
          instantly while the MP4 loads, and also if the browser refuses
          autoplay. Top-fade mask so it doesn't hard-cut against the welcome
          banner sitting above. */}
      <video
        autoPlay
        muted
        loop
        playsInline
        poster="/home-backdrop.png"
        preload="auto"
        aria-hidden
        className="absolute inset-x-0 bottom-0 w-full pointer-events-none"
        style={{
          maskImage: "linear-gradient(180deg, transparent 0%, black 18%, black 100%)",
          WebkitMaskImage: "linear-gradient(180deg, transparent 0%, black 18%, black 100%)",
        }}
      >
        <source src="/home-backdrop.mp4" type="video/mp4" />
      </video>

      {/* SVG lab ornaments — extra motion accents up top where the page is
          otherwise empty. They keep the upper area feeling alive. */}
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "10vh", left: "4vw", opacity: 0.85 }}>
        <OrbitSparkles size={70} />
      </div>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "8vh", right: "6vw", opacity: 0.75 }}>
        <Flame size={32} />
      </div>
      <div className="relative max-w-6xl mx-auto px-10 py-10">
        {/* Welcome banner */}
        <div
          className="rounded-lg p-6 mb-8 flex items-center justify-between gap-6"
          style={{
            backgroundColor: "rgba(17,17,27,0.85)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid var(--ctp-surface0)",
          }}
        >
          <div>
            <h1 className="text-3xl font-extrabold mb-1 hero-text">
              Hey, {greetName} 👋
            </h1>
            <p className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
              Pick a project and ship something. Everything you make goes into your portfolio.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3 text-[13px]">
            <StatPill label="In progress" value={inProgress.length} color="var(--ctp-yellow)" />
            <StatPill label="Completed"   value={done.length}       color="var(--ctp-green)" />
          </div>
        </div>

        {/* Featured "Continue where you left off" hero */}
        {mostRecent && <ContinueHero project={mostRecent} state={projects[mostRecent.id]} />}

        {/* Other in-progress (if more than 1) */}
        {inProgress.length > 1 && (
          <Section title="Also in progress" subtitle="More projects you've started">
            <Grid items={inProgress.filter((p) => p.id !== mostRecent?.id)} statusOf={() => "in-progress"} />
          </Section>
        )}

        {/* Available */}
        {todo.length > 0 && (
          <Section title="Available" subtitle="Fresh projects to start">
            <Grid items={todo} statusOf={() => "new"} />
          </Section>
        )}

        {/* Done */}
        {done.length > 0 && (
          <Section title="Completed" subtitle="Already shipped">
            <Grid items={done} statusOf={() => "done"} />
          </Section>
        )}

        {items.length === 0 && (
          <div className="text-center py-12" style={{ color: "var(--ctp-overlay0)" }}>
            Loading projects…
          </div>
        )}

        {/* Teacher-only "My rooms" — students never see this (their
         *  session has no JWT, so apiListRooms 401s and the section
         *  hides itself). */}
        <MyRoomsSection />

        {/* Admin-only — invite new teachers. Self-hides when whoami
         *  reports isAdmin=false (regular teachers + students). */}
        <InviteTeacherCard />
      </div>
    </div>
  );
}

function ContinueHero({
  project,
  state,
}: {
  project: ProjectListEntry;
  state: ReturnType<typeof useStore.getState>["projects"][string];
}) {
  const completed = state?.completedTaskIds.length ?? 0;
  const totalElapsedMin = Math.floor((state?.totalElapsedMs ?? 0) / 60000);
  return (
    <section className="mb-8">
      <h2 className="text-[12px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--snap-pink)" }}>
        🔥 Continue where you left off
      </h2>
      <Link
        to={`/projects/${project.id}`}
        className="block rounded-2xl overflow-hidden press-bounce transition-all"
        style={{
          // Solid dark base FIRST so text is readable over the video, then the
          // colorful gradient on top for the Gen-Z vibe.
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.18) 0%, rgba(255,45,135,0.15) 60%, rgba(255,252,0,0.10) 100%), rgba(17,17,27,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        }}
      >
        <div className="p-6 flex items-center gap-6">
          <div
            className="w-16 h-16 rounded-2xl shrink-0"
            style={{
              ...stickerStyle("ship"),
              backgroundColor: "var(--ctp-base)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
            }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--ctp-yellow)" }} />
              <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-yellow)" }}>
                In progress
              </span>
            </div>
            <div className="text-xl font-extrabold" style={{ color: "var(--ctp-text)" }}>
              {project.title}
            </div>
            <div className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {completed} task{completed === 1 ? "" : "s"} done · {totalElapsedMin} min spent
            </div>
          </div>
          <button
            className="px-5 py-2.5 rounded-full font-extrabold text-[13px] press-bounce shrink-0"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 8px 24px rgba(255,45,135,0.4)",
            }}
          >
            Pick up →
          </button>
        </div>
      </Link>
    </section>
  );
}

function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      className="px-3 py-2 rounded flex items-center gap-2"
      style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      <span className="font-semibold" style={{ color: "var(--ctp-text)" }}>{value}</span>
      <span style={{ color: "var(--ctp-subtext0)" }}>{label}</span>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3">
        <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-subtext0)" }}>
          {title}
        </h2>
        {subtitle && <p className="text-[12px] mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Grid({ items, statusOf }: { items: ProjectListEntry[]; statusOf: (id: string) => "new" | "in-progress" | "done" }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map((p) => (
        <ProjectCard key={p.id} project={p} status={statusOf(p.id)} />
      ))}
    </div>
  );
}

function ProjectCard({ project, status }: { project: ProjectListEntry; status: "new" | "in-progress" | "done" }) {
  const navigate = useNavigate();
  const statusMeta = {
    new:           { label: "New",         color: "var(--ctp-blue)" },
    "in-progress": { label: "In Progress", color: "var(--ctp-yellow)" },
    done:          { label: "Completed",   color: "var(--ctp-green)" },
  }[status];

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group block rounded-lg p-4 transition-all"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
        e.currentTarget.style.borderColor = "var(--ctp-surface1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "var(--ctp-mantle)";
        e.currentTarget.style.borderColor = "var(--ctp-surface0)";
      }}
    >
      <div className="flex items-start gap-3 mb-3">
        <div
          className="w-12 h-12 rounded-2xl shrink-0 transition-all group-hover:rounded-lg"
          style={{
            ...stickerStyle(status === "done" ? "ship" : status === "in-progress" ? "code" : "image"),
            backgroundColor: "var(--ctp-base)",
          }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusMeta.color }} />
            <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: statusMeta.color }}>
              {statusMeta.label}
            </span>
          </div>
          <div className="text-[15px] font-semibold leading-snug mt-0.5" style={{ color: "var(--ctp-text)" }}>
            {project.title}
          </div>
        </div>
      </div>

      <p className="text-[13px] leading-relaxed line-clamp-2 mb-3" style={{ color: "var(--ctp-subtext0)" }}>
        {project.subtitle}
      </p>

      <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
        <Tag>Grade {project.ageBand}</Tag>
        <Tag>⏱ {project.estimatedMinutes} min</Tag>
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/projects/${project.id}/brief`); }}
          className="ml-auto px-2 py-0.5 rounded font-medium transition-colors"
          style={{ color: "var(--ctp-mauve)" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(203,166,247,0.12)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
        >
          View brief →
        </button>
      </div>
    </Link>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="px-2 py-0.5 rounded font-medium"
      style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
    >
      {children}
    </span>
  );
}

/* ── My Rooms ─────────────────────────────────────────────────────────
 * Teacher's classroom container. Each room has a name, picks a project,
 * holds a roster, and tracks per-student progress. Students never see
 * this section — they're not authenticated and the API call 401s. */

import { apiInviteTeacher, apiListInvites, apiListRooms, apiWhoami, type InviteRow, type RoomRow } from "@/lib/api";
import { NewRoomDialog } from "@/components/rooms/NewRoomDialog";
import { isStudentSession } from "@/lib/studentSession";

function MyRoomsSection() {
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [creating, setCreating] = useState(false);

  // Don't even bother calling /api/rooms in student sessions.
  const isStudent = isStudentSession();

  async function refresh() {
    try {
      const r = await apiListRooms();
      setRooms(r.rooms);
    } catch {
      setRooms([]); // 401 / network → hide the section
    }
  }

  useEffect(() => {
    if (isStudent) { setRooms([]); return; }
    void refresh();
  }, [isStudent]);

  if (isStudent || rooms === null) return null;
  // Empty + nothing-to-create state still shows the CTA so first-time
  // teachers can find "Create room" easily.

  return (
    <section className="mt-10 relative z-10">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-subtext0)" }}>
            🏫 My Rooms
          </h2>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>
            Rooms run the live class. Each one mints play links your students sign in with.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="px-4 py-2 rounded-full font-extrabold text-[13px] press-bounce"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 6px 18px rgba(255,45,135,0.4)",
          }}
        >
          + Create room
        </button>
      </div>

      {rooms.length === 0 ? (
        <div
          className="rounded-xl p-8 text-center"
          style={{
            background: "rgba(17,17,27,0.65)",
            border: "1px dashed var(--ctp-surface0)",
            backdropFilter: "blur(8px)",
          }}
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
          onCreated={() => { setCreating(false); void refresh(); }}
        />
      )}
    </section>
  );
}

function RoomCard({ room }: { room: RoomRow }) {
  return (
    <Link
      to={`/rooms/${room.id}`}
      className="block rounded-xl p-4 transition-colors"
      style={{
        background: "rgba(17,17,27,0.65)",
        border: "1px solid var(--ctp-surface0)",
        backdropFilter: "blur(8px)",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-mauve)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
    >
      <div className="flex items-start justify-between gap-3 mb-1.5">
        <div className="text-[15px] font-extrabold leading-snug truncate" style={{ color: "var(--ctp-text)" }}>
          {room.name}
        </div>
        <span
          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0"
          style={{ background: "rgba(203,166,247,0.18)", color: "var(--ctp-mauve)" }}
        >
          {room.students.length} {room.students.length === 1 ? "kid" : "kids"}
        </span>
      </div>
      <div className="text-[11px] mb-3" style={{ color: "var(--ctp-overlay1)" }}>
        🚀 {room.projectId.replace(/-/g, " ")}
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
    </Link>
  );
}

/** Admin-only invite card. Self-gates on whoami (isAdmin). Hidden for
 *  non-admin teachers and student sessions.
 *
 *  No emails are sent: minting an invite returns the activation link,
 *  which the admin copies into a sheet/chat. The roster below shows
 *  who has activated (teacher_invites.claimed_by is stamped on their
 *  first sign-in). "New link" re-mints for un-activated teachers whose
 *  link expired. */
function InviteTeacherCard() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [lastLink, setLastLink] = useState<{ email: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshInvites() {
    try {
      const r = await apiListInvites();
      setInvites(r.invites);
    } catch { /* non-fatal */ }
  }

  useEffect(() => {
    if (isStudentSession()) return;
    apiWhoami().then((w) => {
      if (w.allowed && w.me.isAdmin) {
        setIsAdmin(true);
        void refreshInvites();
      }
    });
  }, []);

  if (!isAdmin) return null;

  async function mintLink(target: string) {
    setBusyEmail(target);
    setError(null);
    setCopied(false);
    try {
      const r = await apiInviteTeacher(target);
      setLastLink({ email: r.email, link: r.inviteLink });
      setEmail("");
      void refreshInvites();
    } catch (err: any) {
      setError(err?.message ?? "Failed to create invite link");
    } finally {
      setBusyEmail(null);
    }
  }

  async function copyLink() {
    if (!lastLink) return;
    try {
      await navigator.clipboard.writeText(lastLink.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked — the input below is selectable */ }
  }

  return (
    <section className="mt-10">
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2"
           style={{ color: "var(--ctp-subtext0)" }}>
        Admin
      </div>
      <div
        className="rounded-2xl p-5"
        style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
      >
        <div className="mb-3">
          <div className="text-[15px] font-extrabold" style={{ color: "var(--ctp-text)" }}>
            Invite a teacher
          </div>
          <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
            Creates an activation link — copy it and share it with the teacher
            yourself (no email is sent). They open it, set a password, and they're in.
          </div>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); if (email.trim()) void mintLink(email.trim().toLowerCase()); }}
          className="flex gap-2"
        >
          <input
            type="email"
            required
            placeholder="teacher@school.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input flex-1"
            disabled={busyEmail !== null}
          />
          <button
            type="submit"
            className="btn-primary shrink-0"
            disabled={busyEmail !== null || !email.trim()}
          >
            {busyEmail !== null ? "Creating…" : "Create link"}
          </button>
        </form>

        {lastLink && (
          <div
            className="mt-3 rounded-lg px-3 py-2.5"
            style={{
              background: "rgba(166,227,161,0.10)",
              border: "1px solid rgba(166,227,161,0.3)",
            }}
          >
            <div className="text-[11px] font-bold mb-1.5" style={{ color: "var(--ctp-green)" }}>
              ✓ Activation link for {lastLink.email} — copy it now (a fresh one can
              always be minted later):
            </div>
            <div className="flex gap-2">
              <input
                readOnly
                value={lastLink.link}
                onFocus={(e) => e.currentTarget.select()}
                className="input flex-1 text-[11px] font-mono"
              />
              <button type="button" className="btn-primary shrink-0" onClick={copyLink}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {error && (
          <div className="mt-3 text-[12px]" style={{ color: "var(--ctp-red)" }}>{error}</div>
        )}

        {invites.length > 0 && (
          <div className="mt-5">
            <div className="text-[10px] font-bold uppercase tracking-wider mb-2"
                 style={{ color: "var(--ctp-subtext0)" }}>
              Invited teachers
            </div>
            <div className="space-y-1.5">
              {invites.map((inv) => (
                <div
                  key={inv.email}
                  className="flex items-center gap-3 rounded-lg px-3 py-2"
                  style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
                >
                  <span className="text-[12px] font-semibold flex-1 min-w-0 truncate"
                        style={{ color: "var(--ctp-text)" }}>
                    {inv.email}
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                    style={
                      inv.activated
                        ? { background: "rgba(166,227,161,0.15)", color: "var(--ctp-green)" }
                        : { background: "rgba(249,226,175,0.15)", color: "var(--ctp-yellow)" }
                    }
                  >
                    {inv.activated ? "✓ Activated" : "Waiting"}
                  </span>
                  {!inv.activated && (
                    <button
                      type="button"
                      className="text-[11px] font-bold shrink-0"
                      style={{ color: "var(--ctp-mauve)" }}
                      disabled={busyEmail !== null}
                      onClick={() => void mintLink(inv.email)}
                    >
                      {busyEmail === inv.email ? "…" : "New link"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
