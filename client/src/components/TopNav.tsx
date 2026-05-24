import { useState } from "react";
import { Link, useLocation, useMatch } from "react-router-dom";
import { CostCounter } from "./shared/CostCounter";
import { CreditCounter } from "./shared/CreditCounter";
import { GenerateImageModal } from "./tools/GenerateImageModal";
import { GenerateVideoModal } from "./tools/GenerateVideoModal";
import { NewCodeFileModal } from "./tools/NewCodeFileModal";
import { SettingsModal } from "./settings/SettingsModal";
import { ProfileWidget } from "./profile/ProfileWidget";
import { LevelPill } from "./profile/LevelPill";
import { useStore } from "@/store";
import { newConceptCount } from "@/lib/concepts";

type Tool = "image" | "video" | "design" | "code" | "whiteboard" | "settings" | null;

export function TopNav() {
  const [open, setOpen] = useState<Tool>(null);
  const projectMatch = useMatch("/projects/:projectId");
  const projectId = projectMatch?.params.projectId;
  const location = useLocation();
  const toggleChatbot = useStore((s) => s.toggleChatbot);
  const newConcepts = useStore((s) => newConceptCount(s.profile));
  const inWorkspace = !!projectId;

  return (
    <header
      className="h-14 flex items-center px-3 gap-1 shrink-0"
      style={{ backgroundColor: "var(--ctp-mantle)", borderBottom: "1px solid var(--ctp-crust)" }}
    >
      {/* Brand — AI-generated logo with subtle glow on hover */}
      <Link to="/" className="flex items-center gap-2 mr-2 pr-2 group">
        <img
          src="/logo.png"
          alt="ClassLab"
          className="w-9 h-9 rounded-lg transition-transform group-hover:scale-110 group-hover:rotate-[-4deg]"
          style={{
            filter: "drop-shadow(0 4px 12px rgba(203,166,247,0.4))",
          }}
        />
        <span
          className="hidden sm:inline font-extrabold text-[16px] tracking-tight hero-text"
          style={{ letterSpacing: "-0.02em" }}
        >
          ClassLab
        </span>
      </Link>

      <div className="h-6 w-px mx-1" style={{ backgroundColor: "var(--ctp-crust)" }} />

      <NavLink to="/" active={location.pathname === "/"}>Projects</NavLink>
      <NavLink to="/library" active={location.pathname === "/library"}>Library</NavLink>
      <NavLink to="/concepts" active={location.pathname === "/concepts"} badge={newConcepts}>
        Concepts
      </NavLink>
      <NavLink to="/portfolio" active={location.pathname === "/portfolio"}>Portfolio</NavLink>

      <div className="h-6 w-px mx-2" style={{ backgroundColor: "var(--ctp-crust)" }} />

      {/* Tools */}
      <ToolButton icon={<IconImage />} label="Image" onClick={() => setOpen("image")} disabled={!inWorkspace} />
      <ToolButton icon={<IconVideo />} label="Video" onClick={() => setOpen("video")} disabled={!inWorkspace} />
      <ToolButton icon={<IconDesign />} label="Design" onClick={() => setOpen("design")} disabled={!inWorkspace} />
      <ToolButton icon={<IconCode />} label="Code" onClick={() => setOpen("code")} disabled={!inWorkspace} />
      <ToolButton icon={<IconBoard />} label="Board" onClick={() => setOpen("whiteboard")} disabled={!inWorkspace} />

      <div className="flex-1" />

      {/* Right cluster */}
      <CreditCounter />
      <CostCounter />
      <IconButton title="AI Chatbot" onClick={toggleChatbot}><IconChat /></IconButton>
      <IconButton title="Settings" onClick={() => setOpen("settings")}><IconGear /></IconButton>
      <div className="h-6 w-px mx-1" style={{ backgroundColor: "var(--ctp-crust)" }} />
      <LevelPill />
      <ProfileWidget />

      {open === "image" && projectId && (
        <GenerateImageModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "video" && projectId && (
        <GenerateVideoModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "code" && projectId && (
        <NewCodeFileModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "design" && projectId && (
        <ComingSoonModal title="Design" onClose={() => setOpen(null)} />
      )}
      {open === "whiteboard" && projectId && (
        <ComingSoonModal title="Whiteboard" onClose={() => setOpen(null)} />
      )}
      {open === "settings" && <SettingsModal onClose={() => setOpen(null)} />}
    </header>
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
    <Link to={to} className={`relative nav-link ${active ? "nav-link-active" : ""}`}>
      {children}
      {badge !== undefined && badge > 0 && (
        <span
          className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center snap-pulse"
          style={{ backgroundColor: "var(--snap-pink)", color: "#11111b" }}
        >
          {badge}
        </span>
      )}
    </Link>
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
            Coming in v2. The platform tool registry is wired and ready — adding the modal is a small follow-up.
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
