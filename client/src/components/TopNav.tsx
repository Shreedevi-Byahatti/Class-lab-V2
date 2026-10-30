import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useMatch } from "react-router-dom";
import { CreditCounter } from "./shared/CreditCounter";
import { GenerateImageModal } from "./tools/GenerateImageModal";
import { GenerateVideoModal } from "./tools/GenerateVideoModal";
import { NewCodeFileModal } from "./tools/NewCodeFileModal";
import { UploadModal } from "./tools/UploadModal";
import { SettingsModal } from "./settings/SettingsModal";
import { ProfileWidget } from "./profile/ProfileWidget";
import { LevelPill } from "./profile/LevelPill";
import { useStore } from "@/store";
import { RoomAvatarStrip } from "@/components/rooms/RoomAvatarStrip";
import { completedTaskIdSet, newConceptCount, newConceptCountFor } from "@/lib/concepts";
import { clearStudentSession, getStudentInfo, isStudentSession } from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { unreadWhatsNewCount, WHATS_NEW_ACKED_EVENT } from "@/lib/whatsNew";
import { supabase } from "@/lib/supabase";
import { useTeacherWaitingTotal } from "@/lib/portfolioSummary";

type Tool = "image" | "video" | "design" | "code" | "upload" | "settings" | null;

export function TopNav() {
  const [open, setOpen] = useState<Tool>(null);
  const projectMatch = useMatch("/projects/:projectId");
  const projectId = projectMatch?.params.projectId;
  const location = useLocation();
  // A paid child's badge counts the new concepts in the lessons their room
  // opened (the sheet's small "3"); the catalogue-wide count stays for
  // teachers and demo children (a demo child has no `unlocked` list).
  const childInfo = isStudentSession() ? getStudentInfo() : null;
  const childLessons =
    childInfo?.type === "paid" ? [...(childInfo.unlocked ?? []), childInfo.projectId].filter(Boolean) : null;
  const newConcepts = useStore((s) =>
    childLessons ? newConceptCountFor(completedTaskIdSet(s.projects), childLessons) : newConceptCount(completedTaskIdSet(s.projects)),
  );
  const profileConcepts = useStore((s) => s.profile.concepts);
  const inWorkspace = !!projectId;
  const paidStudent = isStudentSession() && getStudentInfo()?.type === "paid";
  // P-30 (Suneet reversed D14): every child has the Portfolio item, a paid
  // child too before any module in scope has a ready final. The /portfolio
  // empty state (portfolio-owned) says what will appear there.
  const portfolioNav = isStudentSession();
  // SPEC §3.7: pieces to check + open reports across the teacher's rooms; 0
  // (no request) for a child or with the portfolio off.
  const roomsWaiting = useTeacherWaitingTotal();

  // Unread What's New releases → nav badge (like the Concepts count). It's
  // localStorage-backed, so recompute on navigation and on the ack event that
  // WhatsNewPage fires, and only for teachers (the bulletin is teacher-facing).
  const [whatsNewTick, setWhatsNewTick] = useState(0);
  useEffect(() => {
    const bump = () => setWhatsNewTick((t) => t + 1);
    window.addEventListener(WHATS_NEW_ACKED_EVENT, bump);
    return () => window.removeEventListener(WHATS_NEW_ACKED_EVENT, bump);
  }, []);
  const whatsNewUnread = useMemo(
    () => (isStudentSession() ? 0 : unreadWhatsNewCount()),
    [location.pathname, whatsNewTick],
  );

  // Lazy-load the lesson JSON when we're in a workspace, so the workspace
  // nav can show the project title + live unlocked-concepts counter without
  // duplicating the load (Vite caches dynamic imports).
  const [lessonMeta, setLessonMeta] = useState<{ title: string; conceptIds: string[]; ageBand?: string } | null>(null);
  useEffect(() => {
    if (!projectId) { setLessonMeta(null); return; }
    let cancelled = false;
    import(`@/data/projects/${projectId}.json`).then((m) => {
      if (cancelled) return;
      const lesson = m.default;
      const conceptIds = Array.from(new Set(
        (lesson.tasks ?? []).flatMap((t: { conceptIds?: string[] }) => t.conceptIds ?? []),
      )) as string[];
      setLessonMeta({ title: lesson.title, conceptIds, ageBand: lesson.ageBand });
    }).catch(() => { if (!cancelled) setLessonMeta(null); });
    return () => { cancelled = true; };
  }, [projectId]);

  // Count concepts the student has unlocked THROUGH THIS PROJECT, not
  // globally. profile.concepts is a global mastery map, but a concept
  // mastered in another project (e.g. "events" from Magic Pet) shouldn't
  // show as already-earned progress in Robo. We check projectIds so the
  // count reflects genuine progress in the lesson the student is on.
  const unlockedInLesson = lessonMeta
    ? lessonMeta.conceptIds.filter(
        (id) => projectId && profileConcepts?.[id]?.projectIds?.includes(projectId),
      ).length
    : 0;
  const totalInLesson = lessonMeta?.conceptIds.length ?? 0;

  return (
    <header
      // The CodeAI Studio sheet's white bar (sheet-text.txt:461), in every
      // theme and for every role, as production's bar was. Its ink and tints
      // are the bar's own tokens (index.css .cl-topbar), checked per theme by
      // scripts/check-theme.mjs. Owner, 2026-10-29: match the sheet exactly.
      className="cl-topbar h-14 flex items-center pl-[18px] pr-4 gap-2 shrink-0"
    >
      {/* Brand: the sheet's grad-nav tile with a white outline flask, and the
       *  gradient wordmark. Static on hover (sheet motion: no lift, no scale). */}
      <Link to="/" className="flex items-center gap-[11px] shrink-0" aria-label="ClassLab home">
        <span className="cl-logo" aria-hidden>
          <IconLogo />
        </span>
        <span className="hidden sm:inline cl-wordmark">ClassLab</span>
      </Link>

      {/* In-workspace breadcrumb: project name + live concepts-unlocked
       *  counter. Replaces the global nav links so the student isn't tempted
       *  to nav away mid-lesson. */}
      {inWorkspace ? (
        <div className="flex-1 flex items-center gap-3 min-w-0 pl-2">
          <NavSep />
          <span className="text-[13px] font-bold truncate" style={{ color: "var(--bar-ink-strong)" }}>
            {lessonMeta?.title ?? "Loading…"}
          </span>
          {projectId && lessonMeta && <ReplayStoryButton projectId={projectId} />}
          {lessonMeta && totalInLesson > 0 && (
            <>
              <NavSep />
              <span
                className="cl-bar-chip"
                title={`${unlockedInLesson} of ${totalInLesson} lesson concepts unlocked`}
              >
                ✨ Concepts unlocked: <span className="tabular-nums">{unlockedInLesson}</span>
                <span className="den">/{totalInLesson}</span>
              </span>
            </>
          )}
        </div>
      ) : (
        /* Centred global nav links, only on non-workspace pages. Centred in
         *  the space between the brand and the right cluster, as the sheet. */
        <div className="flex-1 flex items-center justify-center gap-1">
          {/* Teacher-only: Rooms holds both paid classes and demos behind a
           *  toggle. The sheet shows Rooms first for the child too, but a
           *  child has no Rooms page (/rooms and /rooms/:id redirect a student
           *  session to "/", App.tsx), so a child's bar leaves it out until
           *  Suneet names its destination. */}
          {!isStudentSession() && (
            <NavLink to="/rooms" active={location.pathname === "/rooms" || location.pathname.startsWith("/rooms/")} badge={roomsWaiting}>Rooms</NavLink>
          )}
          {/* A paid child's "Projects" is their /home (SPEC §2 nav), active on
           *  /home, /projects (which redirects there) and a module page. Demo
           *  children and teachers keep /projects. */}
          {paidStudent ? (
            <NavLink
              to="/home"
              active={location.pathname === "/home" || location.pathname === "/projects" || location.pathname.startsWith("/modules/")}
            >
              Projects
            </NavLink>
          ) : (
            <NavLink to="/projects" active={location.pathname === "/projects"}>Projects</NavLink>
          )}
          <NavLink to="/library" active={location.pathname === "/library"}>Library</NavLink>
          <NavLink to="/concepts" active={location.pathname === "/concepts"} badge={newConcepts}>
            Concepts
          </NavLink>
          {/* Teacher/admin-only bulletin; students never see it (parity with Rooms). */}
          {!isStudentSession() && (
            <NavLink to="/whats-new" active={location.pathname === "/whats-new"} badge={whatsNewUnread}>What&apos;s New</NavLink>
          )}
          {/* Portfolio is a CHILD page (SPEC §2, X1). Teachers' work lives in
           *  the room tabs, so a teacher has no Portfolio item (D15). Every
           *  child keeps it, paid or demo, with the portfolio on or off (P-30
           *  reversed D14's "only while a module has a ready final"). */}
          {portfolioNav && (
            <NavLink to="/portfolio" active={location.pathname === "/portfolio"}>Portfolio</NavLink>
          )}
        </div>
      )}

      {/* Right cluster, credits wallet + XP/level. We deliberately do NOT
       *  show a dollar figure (cost is internal-only). The "+" free-form
       *  generate menu (Image / Video / Design / Code / Upload) is HIDDEN
       *  FROM EVERYONE, it lets you generate outside any lesson, which has
       *  no pedagogical purpose and would unbalance the daily credit cap.
       *  Generation happens inside lessons (e.g. paint-rocket) or not at all. */}
      <CreditCounter />
      {/* In-room presence avatars, only renders when the user is in a
       *  workspace AND that workspace is room-scoped. Self-hides for the
       *  sandbox. Teacher can click a student avatar to live-peek. */}
      {inWorkspace && <RoomAvatarStrip />}
      {inWorkspace && <LeaveRoomPill />}
      <ExitStudentButton />
      <LevelPill />
      <ProfileWidget onOpenSettings={() => setOpen("settings")} />

      {open === "settings" && <SettingsModal onClose={() => setOpen(null)} />}
    </header>
  );
}

function NavSep() {
  return <span className="cl-bar-sep" />;
}

/** Escape hatch for a teacher who opened a student play link in her own
 *  browser profile: the link hijacks the tab into student mode, hiding her
 *  account. If a Supabase login exists underneath the student session, show
 *  a one-click way back. Real students never have a login, so they never
 *  see this. */
/** Visible-while-in-a-room pill. Teachers only, students don't have a
 *  room context flag (their identity comes from the play-link token). One
 *  click clears the room flag and returns to home / sandbox. */
function LeaveRoomPill() {
  const [roomId, setRoomId] = useState<string | null>(null);
  useEffect(() => {
    if (isStudentSession()) return;
    setRoomId(getRoomContext());
  }, []);
  if (!roomId) return null;
  return (
    <button
      onClick={() => leaveRoom("/")}
      title="You're working inside a room. Click to return to your sandbox."
      className="cl-bar-chip shrink-0"
    >
      🚪 Leave room
    </button>
  );
}

function ExitStudentButton() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!isStudentSession()) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setShow(true);
    });
  }, []);
  if (!show) return null;
  return (
    <button
      onClick={() => {
        clearStudentSession();
        window.location.replace("/");
      }}
      className="cl-bar-chip warn shrink-0"
      title="You're viewing as a student. Click to return to your teacher account."
    >
      Exit student view
    </button>
  );
}

function NavLink({
  to,
  active,
  children,
  badge,
}: {
  to: string;
  active: boolean;
  children: React.ReactNode;
  badge?: number;
}) {
  return (
    <Link to={to} className={`nav-link ${active ? "nav-link-active" : ""}`} aria-current={active ? "page" : undefined}>
      <span>{children}</span>
      {/* Static solid-pink count (index.css .cl-nav-badge). On the active
       *  pill it flips to a white pill: pink on the pink glow dissolved. */}
      {badge !== undefined && badge > 0 && <span className="cl-nav-badge">{badge}</span>}
    </Link>
  );
}

/** Top-nav (+) menu: dropdown that opens downward with the project tools.
 *  Replaces the old floating FAB; lives in the top bar so it's reachable
 *  from every page. */
function PlusMenu({
  onPick,
  inWorkspace,
}: {
  onPick: (tool: Tool) => void;
  inWorkspace: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Per-tool color identity, matching the old inline tool buttons + FAB.
  const items: {
    id: Tool;
    label: string;
    emoji: string;
    color: string;        // base tint for the chip + hover glow
    gradient: string;     // chip gradient
  }[] = [
    { id: "image",  label: "Image",  emoji: "🎨", color: "var(--snap-pink)",   gradient: "linear-gradient(135deg, var(--snap-pink), var(--ctp-mauve))" },
    { id: "video",  label: "Video",  emoji: "🎬", color: "var(--ctp-red)",     gradient: "linear-gradient(135deg, var(--ctp-red), var(--ctp-peach))" },
    { id: "design", label: "Design", emoji: "🖌️", color: "var(--ctp-mauve)",   gradient: "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))" },
    { id: "code",   label: "Code",   emoji: "💻", color: "var(--ctp-green)",   gradient: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))" },
    { id: "upload", label: "Upload", emoji: "📁", color: "var(--ctp-blue)",    gradient: "linear-gradient(135deg, var(--ctp-blue), var(--ctp-sapphire, var(--ctp-mauve)))" },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        title="Add to project"
        aria-label="Add to project"
        className="w-8 h-8 rounded-full flex items-center justify-center transition-transform press-bounce"
        style={{
          background: "linear-gradient(135deg, var(--snap-yellow), var(--snap-pink))",
          color: "#11111b",
          boxShadow: "0 6px 16px rgba(255,45,135,0.4), 0 0 16px rgba(255,252,0,0.25)",
          transform: open ? "rotate(45deg)" : "none",
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-52 rounded-xl overflow-hidden z-50 animate-scale-in p-1.5"
          style={{
            backgroundColor: "var(--ctp-mantle)",
            border: "1px solid var(--ctp-surface0)",
            boxShadow: "0 12px 32px rgba(0,0,0,0.55), 0 0 32px rgba(203,166,247,0.12)",
          }}
        >
          {items.map((it) => (
            <button
              key={it.id}
              onClick={() => { if (inWorkspace) { onPick(it.id); setOpen(false); } }}
              disabled={!inWorkspace}
              className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] font-bold transition-colors press-bounce disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ color: "var(--ctp-text)" }}
              onMouseEnter={(e) => {
                if (inWorkspace) {
                  e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
                  e.currentTarget.style.boxShadow = `inset 3px 0 0 ${it.color}`;
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.boxShadow = "none";
              }}
              title={inWorkspace ? `Open ${it.label}` : "Open a project first"}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center text-[13px] shrink-0"
                style={{ background: it.gradient, boxShadow: `0 2px 8px ${it.color}40` }}
                aria-hidden
              >
                {it.emoji}
              </span>
              <span>{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ToolButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const [hover, setHover] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button
        onClick={onClick}
        disabled={disabled}
        className={`btn-tool ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
      >
        <span className="w-[18px] h-[18px] flex items-center justify-center">{icon}</span>
        <span className="text-[13px]">{label}</span>
      </button>
      {hover && disabled && (
        <div
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 pointer-events-none animate-fab-pop whitespace-nowrap"
        >
          <div
            className="px-3 py-2 rounded-lg text-[12px] font-semibold flex items-center gap-2"
            style={{
              background: "linear-gradient(135deg, var(--ctp-mantle), var(--ctp-base))",
              color: "var(--ctp-text)",
              border: "1px solid var(--ctp-mauve)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.4), 0 0 24px rgba(203,166,247,0.25)",
            }}
          >
            <span className="text-base">🔒</span>
            <span>
              Kick off a project to unlock{" "}
              <span className="font-extrabold" style={{ color: "var(--snap-yellow)" }}>{label}</span>{" "}
              in your lab.
            </span>
          </div>
          {/* arrow */}
          <div
            className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 rotate-45"
            style={{ background: "var(--ctp-mantle)", borderTop: "1px solid var(--ctp-mauve)", borderLeft: "1px solid var(--ctp-mauve)" }}
          />
        </div>
      )}
    </div>
  );
}

function IconButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      className="w-9 h-9 rounded flex items-center justify-center transition-colors"
      style={{ color: "var(--ctp-subtext0)" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = "var(--ctp-text)";
        e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.06)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = "var(--ctp-subtext0)";
        e.currentTarget.style.backgroundColor = "transparent";
      }}
    >
      {children}
    </button>
  );
}

function ComingSoonModal({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="rounded-md max-w-md w-full mx-4 overflow-hidden animate-scale-in"
        style={{ backgroundColor: "var(--ctp-base)", boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 4px 20px rgba(0,0,0,0.5)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-4">
          <div className="text-base font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>{title}</div>
          <div className="text-sm" style={{ color: "var(--ctp-subtext0)" }}>
            Coming in v2. The platform tool registry is wired and ready, adding the modal is a small follow-up.
          </div>
        </div>
        <div className="px-4 py-3 flex justify-end" style={{ backgroundColor: "var(--ctp-mantle)" }}>
          <button className="btn-primary" onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────
   Discord-style outline icons (stroke 2, currentColor)
   ────────────────────────────────────────────────────────────────── */
const ICON_PROPS = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** The sheet's logo glyph: a white outline milk bottle on the grad-nav tile
 *  (a small square cap, a narrow neck, rounded shoulders, a tall rounded
 *  body), about 12.5x16 in the 36px tile. */
function IconLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9.5" y="2.5" width="5" height="3" rx="0.8" />
      <path d="M10 5.5v2.2c0 .9-.6 1.6-1.4 2.2C7.3 10.8 6.5 12 6.5 13.6v5.9a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-5.9c0-1.6-.8-2.8-2.1-3.7-.8-.6-1.4-1.3-1.4-2.2V5.5" />
    </svg>
  );
}

function IconImage() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </svg>
  );
}
function IconVideo() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="3" y="6" width="14" height="12" rx="2" />
      <path d="m22 8-5 4 5 4z" />
    </svg>
  );
}
function IconDesign() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M9 19h10a2 2 0 0 0 2-2v-2a4 4 0 0 0-4-4h-1.172L9 16.828z" />
      <circle cx="7" cy="14" r="3" />
      <path d="m13 11 4-4" />
      <path d="M14 6.586 17.414 10" />
    </svg>
  );
}
function IconCode() {
  return (
    <svg {...ICON_PROPS}>
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  );
}
function IconUpload() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
function IconBoard() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  );
}
function IconChat() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}
function IconGear() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

/** 🎬 Replay the project's story onboarding overlay on demand. Sits next to
 *  the lesson title in the in-workspace nav. Anyone can use it any time ,
 *  doesn't reset progress, doesn't change introSeen, just re-mounts the
 *  overlay this once. */
function ReplayStoryButton({ projectId }: { projectId: string }) {
  const requestReplayIntro = useStore((s) => s.requestReplayIntro);
  return (
    <button
      type="button"
      onClick={() => requestReplayIntro(projectId)}
      title="Replay the story"
      aria-label="Replay the story"
      className="cl-bar-chip shrink-0 justify-center w-7 h-7 !p-0"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {/* Play-in-frame icon, reads as "watch the intro again" */}
        <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5zm6 3.5v7l6-3.5-6-3.5z" />
      </svg>
    </button>
  );
}
