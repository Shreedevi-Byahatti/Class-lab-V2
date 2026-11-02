import { useEffect, useRef, useState } from "react";
import { useStore, type PendingGeneration } from "@/store";
import { runImageGeneration } from "@/lib/imageGeneration";
import { apiDeleteAsset, apiRenameAsset, apiPlayDeleteOutput, LibraryAsset } from "@/lib/api";
import { isStudentSession } from "@/lib/studentSession";
import { Lightbox } from "@/components/shared/Lightbox";
import { UploadModal } from "@/components/tools/UploadModal";
import type { EditorTab } from "./EditorTabs";

/**
 * The three file Sections (Assets / Code / Output) plus their delete/rename/
 * preview/upload plumbing, extracted so BOTH the classic left FilesPanel
 * column AND the codeLab right-rail "Files" cell render the exact same body
 * (theme-aware Catppuccin, same Section/FileRow atoms). No chrome of its own,
 * the caller supplies the container (aside header, or an accordion cell). */
export function FilesSections({
  projectId,
  codeFiles = [],
  openTabIds = [],
  activeTabId,
  onOpenFile,
  showAssets = true,
}: {
  projectId: string;
  /** All code files that exist in the project (open + closed). */
  codeFiles?: EditorTab[];
  /** IDs currently shown as tabs in the top strip. */
  openTabIds?: string[];
  activeTabId?: string;
  onOpenFile?: (id: string) => void;
  /** Show the Assets section (upload, made pictures). The caller decides per
   *  step; omitted = shown, as in every lesson before. */
  showAssets?: boolean;
}) {
  const project = useStore((s) => s.projects[projectId]);
  const assets = useStore((s) => s.assets);
  const pendingGenerations = useStore((s) => s.pendingGenerations);
  const removeAsset = useStore((s) => s.removeAsset);
  const putAsset = useStore((s) => s.putAsset);
  const deleteCodeFile = useStore((s) => s.deleteCodeFile);
  const finishGeneration = useStore((s) => s.finishGeneration);

  const [preview, setPreview] = useState<LibraryAsset | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const inputs = (project?.assetIds ?? []).map((id) => assets[id]).filter(Boolean) as LibraryAsset[];
  // Several pictures can carry the same lesson filename (every generation is its
  // own row): say which one the learner KEPT, which is a new candidate, and
  // which they set aside, so two "hero.png" rows are never a mystery.
  const byName = new Map<string, number>();
  for (const a of inputs) byName.set(a.filename, (byName.get(a.filename) ?? 0) + 1);
  const tagFor = (a: LibraryAsset): "chosen" | "new" | "not used" | undefined => {
    const accepted = project?.acceptedArt?.[a.filename];
    const decision = project?.artDecisions?.[a.id];
    if (accepted === a.id) return (byName.get(a.filename) ?? 0) > 1 ? "chosen" : undefined;
    if (decision === "reject") return "not used";
    if (accepted || (byName.get(a.filename) ?? 0) > 1) return "new";
    return undefined;
  };
  const outputs = (project?.outputIds ?? []).map((id) => assets[id]).filter(Boolean) as LibraryAsset[];
  const forgetOutputHash = useStore((s) => s.forgetOutputHash);

  // Pending generations for THIS project, only ones still "in flight"
  const pendingForProject = pendingGenerations.filter((g) => g.projectId === projectId);

  /** A student's saved code output has no library row, so the teacher route
   *  this used to call answered 401 and the control did nothing. Route those to
   *  the student endpoint, and drop the stored-content hash with them -- keeping
   *  it would tell the persistence gate those bytes are still stored and
   *  suppress the identical rerun that puts the file back. */
  const isOwnOutput = (asset: LibraryAsset) => isStudentSession() && asset.id.startsWith("play-out-");

  async function handleDelete(asset: LibraryAsset) {
    if (!confirm(`Delete ${asset.filename}? This can't be undone.`)) return;
    try {
      // The lesson's bundled sample art is a local row only (no server object).
      if (asset.id.startsWith("seed-")) {
        removeAsset(asset.id);
        setPreview(null);
        return;
      }
      if (isOwnOutput(asset)) {
        await apiPlayDeleteOutput(projectId, asset.filename);
        forgetOutputHash(projectId, asset.filename);
      } else {
        // Forget EVERY row that aliased the same storage object. Removing only
        // the clicked one left a sibling in the panel pointing at bytes the
        // delete had already removed.
        const del = await apiDeleteAsset(asset.id);
        for (const id of del.deletedIds ?? []) {
          if (id !== asset.id) removeAsset(id);
        }
      }
      removeAsset(asset.id);
      setPreview(null);
    } catch (e: any) {
      alert(`Delete failed: ${e?.message ?? "unknown"}`);
    }
  }

  async function handleRename(asset: LibraryAsset, newName: string) {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === asset.filename) return;
    // Explicit decision rather than a silently broken control: a student's
    // output filename is the name their Python wrote and the key it is stored
    // under, and the next step opens it by that name, so renaming it would
    // break the lesson rather than help. There is deliberately no student
    // rename route; say so instead of calling a teacher route that 401s.
    if (isOwnOutput(asset)) {
      alert("This file is named by your code. Change the name in your program, then Run again.");
      return;
    }
    try{
      const r = await apiRenameAsset(asset.id, trimmed);
      putAsset(r.asset);
    } catch (e: any) {
      alert(`Rename failed: ${e?.message ?? "unknown"}`);
    }
  }

  return (
    <>
      {showAssets && <Section
        title="Assets"
        count={inputs.length + pendingForProject.length}
        hint="Click + to upload, or use ➕ Image to generate"
        headerExtra={
          <button
            onClick={(e) => { e.stopPropagation(); setUploadOpen(true); }}
            className="w-5 h-5 rounded flex items-center justify-center transition-colors shrink-0"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            title="Upload a file"
            aria-label="Upload a file to Assets"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        }
      >
        {pendingForProject.map((g) => (
          <PendingRow
            key={g.id}
            pending={g}
            onDismiss={() => finishGeneration(g.id)}
            onRetry={g.request ? () => void runImageGeneration(g.request!, { retryOf: g.id }) : undefined}
          />
        ))}
        {inputs.map((a) => (
          <FileRow key={a.id} asset={a} tag={tagFor(a)} onOpen={setPreview} onDelete={handleDelete} onRename={handleRename} />
        ))}
      </Section>}
      {codeFiles.length > 0 && (
        <Section title="Code" count={codeFiles.length} hint="Click a file to open it as a tab">
          {codeFiles.map((f) => {
            const isOpen = openTabIds.includes(f.id);
            const isActive = activeTabId === f.id;
            // Lesson-default files have plain task ids; user-created files
            // have the "code:" prefix and are the only ones deletable.
            const isUserCreated = f.id.startsWith("code:");
            return (
              <div
                key={f.id}
                className="group flex items-center transition-colors"
                style={{ background: isActive ? "var(--ctp-surface0)" : "transparent" }}
                onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "var(--ctp-surface0)"; }}
                onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
              >
                <button
                  onClick={() => onOpenFile?.(f.id)}
                  className="flex-1 flex items-center gap-2 px-3 py-1.5 text-[12px] font-mono text-left"
                  style={{
                    color: isActive ? "var(--ctp-text)" : isOpen ? "var(--ctp-subtext1)" : "var(--ctp-subtext0)",
                    background: "transparent",
                  }}
                  title={isOpen ? "Already open · click to focus" : "Open file"}
                >
                  <span className="text-[10px]" style={{ color: isOpen ? "var(--ctp-green)" : "var(--ctp-overlay0)" }}>
                    {isOpen ? "●" : "○"}
                  </span>
                  <span className="truncate">{f.filename}</span>
                </button>
                {isUserCreated && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Delete ${f.filename}? This can't be undone.`)) {
                        deleteCodeFile(projectId, f.id);
                      }
                    }}
                    className="w-6 h-6 mr-1 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: "var(--ctp-subtext0)" }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-red)"; e.currentTarget.style.background = "var(--ctp-surface1)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.background = "transparent"; }}
                    title="Delete file"
                    aria-label="Delete file"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    </svg>
                  </button>
                )}
              </div>
            );
          })}
        </Section>
      )}
      <Section title="Output" count={outputs.length} hint="Run code to create files">
        {outputs.map((a) => (
          <FileRow key={a.id} asset={a} onOpen={setPreview} onDelete={handleDelete} onRename={handleRename} />
        ))}
      </Section>

      {preview && (
        <Lightbox
          asset={preview}
          onClose={() => setPreview(null)}
          onDelete={() => handleDelete(preview)}
        />
      )}
      {uploadOpen && (
        <UploadModal projectId={projectId} onClose={() => setUploadOpen(false)} />
      )}
    </>
  );
}

export function FilesPanel({
  projectId,
  open,
  onToggle,
  codeFiles = [],
  openTabIds = [],
  activeTabId,
  onOpenFile,
  topSection,
  showAssets,
}: {
  projectId: string;
  open: boolean;
  onToggle: () => void;
  /** All code files that exist in the project (open + closed). */
  codeFiles?: EditorTab[];
  /** IDs currently shown as tabs in the top strip. */
  openTabIds?: string[];
  activeTabId?: string;
  onOpenFile?: (id: string) => void;
  /** Optional React node rendered ABOVE the Assets section. Currently used
   *  by AppLab to render its toolbox categories here (so the kid has
   *  blocks-categories on top + project-assets below, in one column). */
  topSection?: React.ReactNode;
  /** See FilesSections. */
  showAssets?: boolean;
}) {
  if (!open) {
    return (
      <button
        className="w-9 flex flex-col items-center justify-start pt-3 transition-colors shrink-0"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          color: "var(--ctp-subtext0)",
          borderRight: "1px solid var(--ctp-crust)",
        }}
        onClick={onToggle}
        title="Open files"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <polyline points="9 18 15 12 9 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }

  return (
    <aside
      className="w-60 shrink-0 flex flex-col"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        borderRight: "1px solid var(--ctp-crust)",
      }}
    >
      <div
        className="h-12 px-4 flex items-center justify-between gap-2 shadow-sm"
        style={{
          borderBottom: "1px solid var(--ctp-crust)",
          boxShadow: "0 1px 0 rgba(0,0,0,0.2)",
        }}
      >
        <span className="text-sm font-bold truncate" style={{ color: "var(--ctp-text)" }}>
          Files
        </span>
        <button
          onClick={onToggle}
          className="w-6 h-6 rounded flex items-center justify-center transition-colors"
          style={{ color: "var(--ctp-subtext0)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.backgroundColor = "transparent"; }}
          title="Collapse"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="15 18 9 12 15 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        {topSection && (
          <div style={{ borderBottom: "1px solid var(--ctp-surface0)", marginBottom: 8 }}>
            {topSection}
          </div>
        )}
        <FilesSections
          projectId={projectId}
          codeFiles={codeFiles}
          openTabIds={openTabIds}
          activeTabId={activeTabId}
          onOpenFile={onOpenFile}
          showAssets={showAssets}
        />
      </div>
    </aside>
  );
}

function Section({
  title,
  count,
  hint,
  children,
  headerExtra,
}: {
  title: string;
  count: number;
  hint: string;
  children: React.ReactNode;
  headerExtra?: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="mb-1">
      {/* Header row, disclosure (left) + count (auto-margin) + extras (right) */}
      <div
        className="w-full px-2 py-1 flex items-center gap-1 transition-colors"
        style={{ color: "var(--ctp-subtext0)" }}
      >
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-1 group min-w-0 flex-1"
          style={{ color: "inherit" }}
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
        {headerExtra}
      </div>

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

/** A row for an in-flight generation, shimmer dot + filename + tiny label. A
 *  FAILED row stays (no self-erase) and offers retry / dismiss right here. */
function PendingRow({ pending, onDismiss, onRetry }: { pending: PendingGeneration; onDismiss: () => void; onRetry?: () => void }) {
  const failed = !!pending.error;
  return (
    <div
      className="w-full text-left px-2 py-1 rounded flex items-center gap-2"
      style={{
        color: failed ? "var(--ctp-red)" : "var(--ctp-subtext0)",
        backgroundColor: "var(--ctp-surface0)",
      }}
      title={failed ? `Failed: ${pending.error}` : "Generating…"}
    >
      <span
        className={`w-4 h-4 shrink-0 rounded-md flex items-center justify-center ${
          failed ? "" : "animate-pulse"
        }`}
        style={{
          backgroundColor: failed ? "rgba(243,139,168,0.18)" : "rgba(203,166,247,0.18)",
          color: failed ? "var(--ctp-red)" : "var(--ctp-mauve)",
        }}
      >
        {failed ? (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <span className="block w-1.5 h-1.5 rounded-full" style={{ background: "var(--ctp-mauve)" }} />
        )}
      </span>
      <span className="flex-1 min-w-0 truncate text-[13px] font-medium">{pending.filename}</span>
      {failed && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded"
          style={{ backgroundColor: "rgba(166,227,161,0.22)", color: "var(--ctp-green)" }}
          title="Ask for the same picture again"
        >
          retry
        </button>
      )}
      {failed ? (
        <button
          type="button"
          onClick={onDismiss}
          className="text-[9px] uppercase font-bold tracking-wider px-1 py-0.5 rounded"
          style={{ backgroundColor: "rgba(243,139,168,0.18)", color: "var(--ctp-red)" }}
          title={`Failed: ${pending.error}. Dismiss.`}
          aria-label={`Dismiss failed ${pending.filename}`}
        >
          failed ✕
        </button>
      ) : (
        <span
          className="text-[9px] uppercase font-bold tracking-wider px-1 py-0.5 rounded"
          style={{ backgroundColor: "rgba(203,166,247,0.18)", color: "var(--ctp-mauve)" }}
        >
          gen…
        </span>
      )}
    </div>
  );
}

function FileRow({
  asset,
  tag,
  onOpen,
  onDelete,
  onRename,
}: {
  asset: LibraryAsset;
  /** Same-name AI candidates: which one the learner kept / a new one / set aside. */
  tag?: "chosen" | "new" | "not used";
  onOpen: (a: LibraryAsset) => void;
  onDelete: (a: LibraryAsset) => void;
  onRename: (a: LibraryAsset, newName: string) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(asset.filename);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (renaming && inputRef.current) {
      inputRef.current.focus();
      // Select just the name (without extension) for fast retyping
      const dot = asset.filename.lastIndexOf(".");
      const end = dot > 0 ? dot : asset.filename.length;
      inputRef.current.setSelectionRange(0, end);
    }
  }, [renaming, asset.filename]);

  function commit() {
    onRename(asset, draft);
    setRenaming(false);
  }
  function cancel() {
    setDraft(asset.filename);
    setRenaming(false);
  }

  if (renaming) {
    return (
      <div
        className="w-full px-2 py-1 rounded flex items-center gap-2"
        style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
      >
        <span className="w-4 h-4 shrink-0 flex items-center justify-center" style={{ color: "var(--ctp-mauve)" }}>
          <IconFor kind={asset.kind} />
        </span>
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") cancel();
          }}
          onBlur={commit}
          className="flex-1 min-w-0 bg-transparent outline-none text-[13px] font-medium border-b"
          style={{ color: "var(--ctp-text)", borderColor: "var(--ctp-mauve)" }}
        />
      </div>
    );
  }

  return (
    <div
      className="group relative w-full text-left px-2 py-1 rounded flex items-center gap-2 transition-colors"
      style={{ color: "var(--ctp-subtext0)" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
        e.currentTarget.style.color = "var(--ctp-text)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "transparent";
        e.currentTarget.style.color = "var(--ctp-subtext0)";
      }}
    >
      <button
        onClick={() => onOpen(asset)}
        onDoubleClick={(e) => { e.stopPropagation(); setRenaming(true); }}
        className="flex-1 flex items-center gap-2 min-w-0 text-left"
        title={`${asset.filename} (double-click to rename)`}
      >
        <span className="w-4 h-4 shrink-0 flex items-center justify-center" style={{ color: "var(--ctp-overlay1)" }}>
          <IconFor kind={asset.kind} />
        </span>
        <span className="truncate text-[13px] font-medium">{asset.filename}</span>
        {tag && (
          <span
            className="shrink-0 text-[9px] uppercase font-bold tracking-wider px-1 py-0.5 rounded"
            style={{
              backgroundColor: tag === "chosen" ? "rgba(166,227,161,0.22)" : tag === "new" ? "rgba(203,166,247,0.18)" : "var(--ctp-surface1)",
              color: tag === "chosen" ? "var(--ctp-green)" : tag === "new" ? "var(--ctp-mauve)" : "var(--ctp-overlay1)",
            }}
            title={tag === "chosen" ? "The picture you kept: your code and the remix use this one." : tag === "new" ? "A new picture waiting for your check in the rail." : "Set aside; your code doesn't use it."}
          >
            {tag}
          </span>
        )}
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); setRenaming(true); }}
        className="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded flex items-center justify-center shrink-0"
        style={{ color: "var(--ctp-subtext0)" }}
        title="Rename"
        aria-label={`Rename ${asset.filename}`}
        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface1)"; e.currentTarget.style.color = "var(--ctp-mauve)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z" />
        </svg>
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(asset); }}
        className="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded flex items-center justify-center shrink-0"
        style={{ color: "var(--ctp-red)" }}
        title="Delete"
        aria-label={`Delete ${asset.filename}`}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(243,139,168,0.15)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>
    </div>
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
