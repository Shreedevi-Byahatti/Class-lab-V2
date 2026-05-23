import { useState } from "react";
import { Link, useLocation, useMatch } from "react-router-dom";
import { CostCounter } from "./shared/CostCounter";
import { PyodideBadge } from "./shared/PyodideBadge";
import { GenerateImageModal } from "./tools/GenerateImageModal";
import { GenerateVideoModal } from "./tools/GenerateVideoModal";
import { NewCodeFileModal } from "./tools/NewCodeFileModal";
import { UploadModal } from "./tools/UploadModal";
import { SettingsModal } from "./settings/SettingsModal";
import { useStore } from "@/store";

type Tool = "image" | "video" | "design" | "code" | "upload" | "whiteboard" | "settings" | null;

export function TopNav() {
  const [open, setOpen] = useState<Tool>(null);
  // TopNav is rendered above <Routes>, so useParams won't see the project id.
  // useMatch matches against the URL regardless of where in the tree we are.
  const projectMatch = useMatch("/projects/:projectId");
  const projectId = projectMatch?.params.projectId;
  const location = useLocation();
  const toggleChatbot = useStore((s) => s.toggleChatbot);
  const inWorkspace = !!projectId;

  return (
    <header className="h-12 flex items-center px-3 gap-1 border-b border-edge bg-panel">
      <Link to="/" className="flex items-center gap-2 mr-2">
        <span className="text-lg">🟢</span>
        <span className="font-bold tracking-tight">ClassLab</span>
      </Link>
      <NavLink to="/" active={location.pathname === "/"}>My Projects</NavLink>

      <div className="mx-2 h-5 w-px bg-edge" />

      <ToolButton icon="➕" label="Image" onClick={() => setOpen("image")} disabled={!inWorkspace} />
      <ToolButton icon="🎬" label="Video" onClick={() => setOpen("video")} disabled={!inWorkspace} />
      <ToolButton icon="🎨" label="Design" onClick={() => setOpen("design")} disabled={!inWorkspace} />
      <ToolButton icon="💻" label="Code" onClick={() => setOpen("code")} disabled={!inWorkspace} />
      <ToolButton icon="📁" label="Upload" onClick={() => setOpen("upload")} disabled={!inWorkspace} />
      <ToolButton icon="📝" label="Whiteboard" onClick={() => setOpen("whiteboard")} disabled={!inWorkspace} />

      <div className="mx-2 h-5 w-px bg-edge" />

      <NavLink to="/library" active={location.pathname === "/library"}>📚 Library</NavLink>
      <NavLink to="/portfolio" active={location.pathname === "/portfolio"}>Portfolio</NavLink>

      <div className="flex-1" />

      <button className="btn-ghost text-xs" onClick={toggleChatbot} title="AI Chatbot">💬</button>
      <button
        className="btn-ghost text-xs"
        onClick={() => setOpen("settings")}
        title="Settings (API keys)"
      >
        ⚙
      </button>
      <PyodideBadge />
      <CostCounter />

      {open === "image" && projectId && (
        <GenerateImageModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "video" && projectId && (
        <GenerateVideoModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "code" && projectId && (
        <NewCodeFileModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "upload" && projectId && (
        <UploadModal projectId={projectId} onClose={() => setOpen(null)} />
      )}
      {open === "design" && projectId && (
        <ComingSoonModal title="🎨 Design" onClose={() => setOpen(null)} />
      )}
      {open === "whiteboard" && projectId && (
        <ComingSoonModal title="📝 Whiteboard" onClose={() => setOpen(null)} />
      )}
      {open === "settings" && <SettingsModal onClose={() => setOpen(null)} />}
    </header>
  );
}

function NavLink({
  to,
  active,
  children,
}: {
  to: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`btn-ghost text-sm ${active ? "bg-panel2 text-text" : ""}`}
    >
      {children}
    </Link>
  );
}

function ToolButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`btn-tool text-sm ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
      title={disabled ? "Open a project first" : `${icon} ${label}`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function ComingSoonModal({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/60 grid place-items-center z-50" onClick={onClose}>
      <div className="panel p-6 max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="text-lg font-semibold mb-2">{title}</div>
        <div className="text-sm text-muted mb-4">Coming in v2. The platform tool registry is wired and ready — adding the modal is a small follow-up.</div>
        <button className="btn-primary" onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}
