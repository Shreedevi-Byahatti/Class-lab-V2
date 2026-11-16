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
import { completedTaskIdSet, newConceptCount } from "@/lib/concepts";
import { clearStudentSession, isStudentSession } from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { unreadWhatsNewCount, WHATS_NEW_ACKED_EVENT } from "@/lib/whatsNew";
import { supabase } from "@/lib/supabase";

type Tool = "image" | "video" | "design" | "code" | "upload" | "settings" | null;

export function TopNav() {
  const [open, setOpen] = useState<Tool>(null);
  const projectMatch = useMatch("/projects/:projectId");
  const projectId = projectMatch?.params.projectId;
  const location = useLocation();
  const newConcepts = useStore((s) => newConceptCount(completedTaskIdSet(s.projects)));
  const profileConcepts = useStore((s) => s.profile.concepts);
  const inWorkspace = !!projectId;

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
  // a lesson id with no JSON (gone from the build) never loads: show no title, not "Loading…" forever
  const [metaMissing, setMetaMissing] = useState(false);
  useEffect(() => {
    setMetaMissing(false);
    if (!projectId) { setLessonMeta(null); return; }
    let cancelled = false;
    import(`@/data/projects/${projectId}.json`).then((m) => {
      if (cancelled) return;
      const lesson = m.default;
      const conceptIds = Array.from(new Set(
        (lesson.tasks ?? []).flatMap((t: { conceptIds?: string[] }) => t.conceptIds ?? []),
      )) as string[];
      setLessonMeta({ title: lesson.title, conceptIds, ageBand: lesson.ageBand });
    }).catch(() => { if (!cancelled) { setLessonMeta(null); setMetaMissing(true); } });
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

  // When the link row has to scroll (a phone), keep the page you are on in
  // view: on /portfolio the active pill would otherwise sit off-screen.
  // scrollLeft only, so the page itself never jumps.
  // A scrolled-off link is invisible without a hint, so the row also fades
  // on whichever edge has more links behind it (CSS keys off the attributes).
  // Both re-run when the row is resized: on first paint its width is not
  // final yet, and centring against the wrong width left the active pill
  // half inside the fade.
  const navRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    // Centre the active pill; the browser clamps at either end, so the first
    // and last links sit flush with no fade on their side.
    const keepActive = () => {
      const active = nav.querySelector<HTMLElement>(".nav-link-active");
      if (!active || nav.scrollWidth <= nav.clientWidth) return;
      const left = active.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
      nav.scrollLeft = left - (nav.clientWidth - active.offsetWidth) / 2;
    };
    const mark = () => {
      nav.toggleAttribute("data-more-left", nav.scrollLeft > 1);
      nav.toggleAttribute("data-more-right", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1);
    };
    const ro = new ResizeObserver(() => { keepActive(); mark(); });
    ro.observe(nav);
    nav.addEventListener("scroll", mark, { passive: true });
    return () => { nav.removeEventListener("scroll", mark); ro.disconnect(); };
  }, [location.pathname, inWorkspace]);

  return (
    <header
      className="h-14 flex items-center px-3 gap-2 shrink-0"
      style={{ backgroundColor: "#ffffff", borderBottom: "1px solid #ece9f4" }}
    >
      {/* Brand, AI-generated logo with subtle glow on hover */}
      <Link to="/" className="flex items-center gap-2 group shrink-0">
        <img
          src="/logo.png"
          alt="ClassLab"
          className="w-9 h-9 rounded-lg transition-transform group-hover:scale-110 group-hover:rotate-[-4deg]"
          style={{
            filter: "drop-shadow(0 4px 12px rgba(203,166,247,0.4))",
          }}
        />
        {/* Wordmark from lg up: on a tablet its ~77px is what the nav
         *  links need to fit without scrolling. The logo stays. */}
        <span
          className="hidden lg:inline font-extrabold text-[16px] tracking-tight hero-text"
          style={{ letterSpacing: "-0.02em" }}
        >
          ClassLab
        </span>
      </Link>

      {/* In-workspace breadcrumb: project name + live concepts-unlocked
       *  counter. Replaces the global nav links so the student isn't tempted
       *  to nav away mid-lesson. */}
      {inWorkspace ? (
        <div className="flex-1 flex items-center gap-3 min-w-0 pl-2">
          {!metaMissing && (
            <>
              <NavSep />
              <span className="text-[13px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>
                {lessonMeta?.title ?? "Loading…"}
              </span>
            </>
          )}
          {projectId && lessonMeta && <ReplayStoryButton projectId={projectId} />}
          {lessonMeta && totalInLesson > 0 && (
            <>
              <NavSep />
              <span
                className="inline-flex items-center gap-1.5 text-[12px] font-bold px-2 py-0.5 rounded-full"
                style={{
                  background: "rgba(203,166,247,0.12)",
                  color: "var(--ctp-mauve)",
                  border: "1px solid rgba(203,166,247,0.3)",
                }}
                title={`${unlockedInLesson} of ${totalInLesson} lesson concepts unlocked`}
              >
                ✨ Concepts unlocked: <span className="tabular-nums">{unlockedInLesson}</span>
                <span style={{ color: "var(--ctp-overlay1)", fontWeight: 600 }}>
                  /{totalInLesson}
                </span>
              </span>
            </>
          )}
        </div>
      ) : (
        /* Centred global nav links, only on non-workspace pages.
         *
         *  min-w-0 + its own horizontal scroll: without them the links kept
         *  their full width and pushed the whole page sideways (a student's
         *  page was 610px wide on a 390px phone, 861px on a 768px tablet).
         *  Now a narrow screen scrolls the link row, never the page. w-max +
         *  mx-auto centres the row when it fits and starts it at the left
         *  edge when it doesn't (justify-center would clip the first link).
         *  py-3/-my-3 leaves room for the active pill's glow, which the
         *  scroll box would otherwise clip. */
        <div ref={navRef} className="topnav-links flex-1 min-w-0 overflow-x-auto py-3 -my-3">
         <div className="flex items-center gap-1 w-max mx-auto">
          {/* Teacher-only: Rooms holds both paid classes and demos behind a
           *  toggle. Students never see it. */}
          {!isStudentSession() && (
            <NavLink to="/rooms" active={location.pathname === "/rooms"}>Rooms</NavLink>
          )}
          <NavLink to="/projects" active={location.pathname === "/projects"}>Projects</NavLink>
          <NavLink to="/library" active={location.pathname === "/library"}>Library</NavLink>
          <NavLink to="/concepts" active={location.pathname === "/concepts"} badge={newConcepts}>
            Concepts
          </NavLink>
          {/* Teacher/admin-only bulletin; students never see it (parity with Rooms). */}
          {!isStudentSession() && (
            <NavLink to="/whats-new" active={location.pathname === "/whats-new"} badge={whatsNewUnread}>What&apos;s New</NavLink>
          )}
          <NavLink to="/portfolio" active={location.pathname === "/portfolio"}>Portfolio</NavLink>
         </div>
        </div>
      )}

      {/* Right cluster, credits wallet + XP/level. We deliberately do NOT
       *  show a dollar figure (cost is internal-only). The "+" free-form
       *  generate menu (Image / Video / Design / Code / Upload) is HIDDEN
       *  FROM EVERYONE, it lets you generate outside any lesson, which has
       *  no pedagogical purpose and would unbalance the daily credit cap.
       *  Generation happens inside lessons (e.g. paint-rocket) or not at all. */}
      <CreditCounter />
      <div className="h-6 w-px mx-1" style={{ backgroundColor: "var(--ctp-crust)" }} />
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
  return <span className="h-5 w-px shrink-0" style={{ background: "var(--ctp-surface0)" }} />;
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
      className="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 transition-colors"
      style={{
        color: "var(--ctp-mauve)",
        border: "1px solid rgba(203,166,247,0.4)",
        background: "rgba(203,166,247,0.08)",
      }}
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
      className="text-[12px] font-bold px-2.5 py-1 rounded-lg shrink-0 transition-colors"
      style={{
        color: "var(--ctp-peach)",
        border: "1px solid rgba(250,179,135,0.4)",
        background: "rgba(250,179,135,0.1)",
      }}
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
    <Link to={to} className={`nav-link inline-flex items-center gap-1.5 ${active ? "nav-link-active" : ""}`}>
      <span>{children}</span>
      {badge !== undefined && badge > 0 && (
        <span
          className="min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center snap-pulse"
          style={
            // When the nav item is active (purple→pink gradient pill), a
            // pink badge dissolves into the surrounding pink glow and the
            // digit reads as blurred/invisible. Flip to a high-contrast
            // white pill with dark text in that case. Inactive nav items
            // are dark, so pink-on-dark stays the right call.
            active
              ? { backgroundColor: "#ffffff", color: "#11111b" }
              : { backgroundColor: "var(--snap-pink)", color: "#11111b" }
          }
        >
          {badge}
        </span>
      )}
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

function IconLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 2h6v6l4 4v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8l4-4V2z" />
      <path d="M10 6h4" />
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
      className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full transition-colors press-bounce"
      style={{
        background: "rgba(203,166,247,0.10)",
        color: "var(--ctp-mauve)",
        border: "1px solid rgba(203,166,247,0.28)",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.18)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(203,166,247,0.10)"; }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {/* Play-in-frame icon, reads as "watch the intro again" */}
        <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5zm6 3.5v7l6-3.5-6-3.5z" />
      </svg>
    </button>
  );
}
