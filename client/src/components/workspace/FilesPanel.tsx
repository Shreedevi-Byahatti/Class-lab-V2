import { useState } from "react";
import { useStore } from "@/store";
import { LibraryAsset } from "@/lib/api";

export function FilesPanel({ projectId }: { projectId: string }) {
  const project = useStore((s) => s.projects[projectId]);
  const assets = useStore((s) => s.assets);

  const inputs = (project?.assetIds ?? []).map((id) => assets[id]).filter(Boolean) as LibraryAsset[];
  const outputs = (project?.outputIds ?? []).map((id) => assets[id]).filter(Boolean) as LibraryAsset[];

  return (
    <aside
      className="w-60 shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderRight: "1px solid var(--ctp-crust)",
      }}
    >
      {/* Header — like a Discord server banner */}
      <div
        className="h-12 px-4 flex items-center shadow-sm"
        style={{
          borderBottom: "1px solid var(--ctp-crust)",
          boxShadow: "0 1px 0 rgba(0,0,0,0.2)",
        }}
      >
        <span className="text-sm font-bold truncate" style={{ color: "var(--ctp-text)" }}>
          Files
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        <Section title="Assets" count={inputs.length} hint="Use ➕ Image or 📁 Upload">
          {inputs.map((a) => <FileRow key={a.id} asset={a} />)}
        </Section>
        <Section title="Output" count={outputs.length} hint="Run code to create files">
          {outputs.map((a) => <FileRow key={a.id} asset={a} />)}
        </Section>
      </div>
    </aside>
  );
}

function Section({
  title,
  count,
  hint,
  children,
}: {
  title: string;
  count: number;
  hint: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="mb-1">
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="w-full px-2 py-1 flex items-center gap-1 group transition-colors"
        style={{ color: "var(--ctp-subtext0)" }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            transform: collapsed ? "rotate(-90deg)" : "rotate(0deg)",
            transition: "transform 0.15s ease",
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span className="text-[11px] uppercase tracking-wide font-bold group-hover:text-text" style={{ color: "inherit" }}>
          {title}
        </span>
        <span className="ml-auto text-[10px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
          {count}
        </span>
      </button>

      {!collapsed && (
        <div className="px-2 mt-0.5 space-y-px">
          {count === 0 ? (
            <div className="px-2 py-1.5 text-[11px] italic" style={{ color: "var(--ctp-overlay0)" }}>
              {hint}
            </div>
          ) : (
            children
          )}
        </div>
      )}
    </div>
  );
}

function FileRow({ asset }: { asset: LibraryAsset }) {
  return (
    <button
      onClick={() => asset.public_url && window.open(asset.public_url, "_blank")}
      className="w-full text-left px-2 py-1 rounded flex items-center gap-2 transition-colors group"
      style={{ color: "var(--ctp-subtext0)" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
        e.currentTarget.style.color = "var(--ctp-text)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "transparent";
        e.currentTarget.style.color = "var(--ctp-subtext0)";
      }}
      title={asset.filename}
    >
      <span className="w-4 h-4 shrink-0 flex items-center justify-center" style={{ color: "var(--ctp-overlay1)" }}>
        <IconFor kind={asset.kind} />
      </span>
      <span className="truncate text-[13px] font-medium">{asset.filename}</span>
    </button>
  );
}

function IconFor({ kind }: { kind: LibraryAsset["kind"] }) {
  const props = {
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (kind) {
    case "image":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3-3-9 9" />
        </svg>
      );
    case "video":
      return (
        <svg {...props}>
          <rect x="3" y="6" width="14" height="12" rx="2" />
          <path d="m22 8-5 4 5 4z" />
        </svg>
      );
    case "audio":
      return (
        <svg {...props}>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    case "pdf":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      );
    case "code":
      return (
        <svg {...props}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case "design":
      return (
        <svg {...props}>
          <circle cx="13" cy="6" r="3" />
          <path d="M19 16.5a4.5 4.5 0 0 1-4.5 4.5h-9V12a4.5 4.5 0 0 1 4.5-4.5h0a4.5 4.5 0 0 1 4.5 4.5v0a4.5 4.5 0 0 1-4.5 4.5" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
          <polyline points="13 2 13 9 20 9" />
        </svg>
      );
  }
}
