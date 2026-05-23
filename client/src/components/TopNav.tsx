import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CostCounter } from "./shared/CostCounter";
import { PyodideBadge } from "./shared/PyodideBadge";
import { GenerateImageModal } from "./tools/GenerateImageModal";
import { GenerateVideoModal } from "./tools/GenerateVideoModal";
import { NewCodeFileModal } from "./tools/NewCodeFileModal";
import { UploadModal } from "./tools/UploadModal";
import { SettingsModal } from "./settings/SettingsModal";
import { useStore } from "@/store";
import { supabase } from "@/lib/supabase";

type Tool = "image" | "video" | "design" | "code" | "upload" | "whiteboard" | "settings" | null;

const NAV_LINKS: { to: string; label: string }[] = [
  { to: "/", label: "Projects" },
  { to: "/library", label: "Library" },
  { to: "/portfolio", label: "Portfolio" },
];

const TOOLS: { key: Exclude<Tool, "settings" | null>; icon: string; label: string }[] = [
  { key: "image", icon: "➕", label: "Image" },
  { key: "video", icon: "🎬", label: "Video" },
  { key: "design", icon: "🎨", label: "Design" },
  { key: "code", icon: "💻", label: "Code" },
  { key: "upload", icon: "📁", label: "Upload" },
  { key: "whiteboard", icon: "📝", label: "Board" },
];

export function TopNav() {
  const [open, setOpen] = useState<Tool>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { projectId } = useParams<{ projectId?: string }>();
  const location = useLocation();
  const toggleChatbot = useStore((s) => s.toggleChatbot);
  const studentName = useStore((s) => s.studentName);
  const inWorkspace = !!projectId;

  function isActivePath(to: string) {
    if (to === "/") return location.pathname === "/";
    return location.pathname.startsWith(to);
  }

  async function signOut() {
    setShowUserMenu(false);
    await supabase.auth.signOut();
  }

  return (
    <header
      className="sticky top-0 z-50"
      style={{
        background: "rgba(10, 15, 30, 0.85)",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
      }}
    >
      <div className="w-full px-5 h-14 flex items-center gap-3">
        {/* ── Brand ── */}
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shadow-glow"
            style={{ background: "linear-gradient(135deg, #818cf8, #6366f1)" }}
          >
            <span className="text-sm">🧪</span>
          </div>
          <div className="h-6 w-px" style={{ background: "rgba(255,255,255,0.08)" }} />
          <div className="flex flex-col -space-y-0.5">
            <span className="text-[13px] font-bold text-dt-primary leading-tight tracking-tight font-display">
              ClassLab
            </span>
            <span className="text-[9px] text-dt-muted font-medium uppercase tracking-[0.15em]">
              by BrightCHAMPS
            </span>
          </div>
        </Link>

        {/* ── Center navigation pills ── */}
        <nav className="flex-1 flex items-center justify-center">
          <div
            className="flex items-center gap-1 rounded-xl p-1"
            style={{ background: "rgba(255,255,255,0.04)" }}
          >
            {NAV_LINKS.map((link) => {
              const active = isActivePath(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200 ${
                    active
                      ? "text-white"
                      : "text-dt-tertiary hover:text-dt-primary hover:bg-white/[0.05]"
                  }`}
                  style={
                    active
                      ? {
                          background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                          boxShadow: "0 0 16px -3px rgba(99, 102, 241, 0.4)",
                        }
                      : undefined
                  }
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* ── Tools (only when in a workspace) ── */}
        {inWorkspace && (
          <div className="flex items-center gap-1 shrink-0">
            {TOOLS.map((tool) => (
              <button
                key={tool.key}
                onClick={() => setOpen(tool.key)}
                className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-dt-secondary hover:text-dt-primary hover:bg-white/[0.06] transition-all duration-200 flex items-center gap-1"
                title={`${tool.icon} ${tool.label}`}
              >
                <span>{tool.icon}</span>
                <span className="hidden md:inline">{tool.label}</span>
              </button>
            ))}
            <div className="mx-1 h-5 w-px" style={{ background: "rgba(255,255,255,0.08)" }} />
          </div>
        )}

        {/* ── Right cluster ── */}
        <div className="flex items-center gap-1.5 shrink-0">
          <PyodideBadge />
          <CostCounter />

          <button
            onClick={toggleChatbot}
            className="p-2 text-dt-muted hover:text-dt-primary rounded-xl hover:bg-white/[0.06] transition-all duration-200"
            title="AI Chatbot"
            aria-label="AI Chatbot"
          >
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
          </button>

          <button
            onClick={() => setOpen("settings")}
            className="p-2 text-dt-muted hover:text-dt-primary rounded-xl hover:bg-white/[0.06] transition-all duration-200"
            title="Settings"
            aria-label="Settings"
          >
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </button>

          {/* Avatar / menu */}
          <div className="relative ml-1">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl hover:bg-white/[0.06] transition-all duration-200"
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shadow-xs"
                style={{ background: "linear-gradient(135deg, #818cf8, #6366f1)" }}
              >
                <span className="text-white text-xs font-bold">
                  {(studentName?.[0] ?? "?").toUpperCase()}
                </span>
              </div>
              <span className="hidden lg:inline text-[13px] text-dt-secondary max-w-[120px] truncate font-medium">
                {studentName || "—"}
              </span>
            </button>

            {showUserMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                <div
                  className="absolute right-0 top-full mt-2 w-52 rounded-xl py-1 z-50 animate-scale-in"
                  style={{
                    background: "rgba(17, 24, 39, 0.95)",
                    backdropFilter: "blur(20px) saturate(180%)",
                    WebkitBackdropFilter: "blur(20px) saturate(180%)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    boxShadow:
                      "0 0 0 1px rgba(255, 255, 255, 0.06), 0 20px 60px -12px rgba(0, 0, 0, 0.7)",
                  }}
                >
                  <div
                    className="px-3.5 py-2.5"
                    style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}
                  >
                    <p className="text-sm font-semibold text-dt-primary truncate">
                      {studentName || "Signed in"}
                    </p>
                  </div>
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        setOpen("settings");
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-dt-secondary hover:bg-white/[0.06] hover:text-dt-primary transition-colors"
                    >
                      Settings
                    </button>
                    <button
                      onClick={signOut}
                      className="w-full text-left px-3.5 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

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

function ComingSoonModal({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-backdrop p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-surface-100/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-elevated max-w-md w-full p-6 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-lg font-semibold text-dt-primary mb-2">{title}</div>
        <div className="text-sm text-dt-tertiary mb-4">
          Coming in v2. The platform tool registry is wired and ready — adding the modal is a
          small follow-up.
        </div>
        <button onClick={onClose} className="btn-primary">
          Got it
        </button>
      </div>
    </div>
  );
}
