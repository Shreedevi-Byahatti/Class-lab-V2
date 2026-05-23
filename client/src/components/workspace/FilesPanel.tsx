import { useStore } from "@/store";
import { LibraryAsset } from "@/lib/api";

export function FilesPanel({ projectId }: { projectId: string }) {
  const project = useStore((s) => s.projects[projectId]);
  const assets = useStore((s) => s.assets);

  const inputs = (project?.assetIds ?? []).map((id) => assets[id]).filter(Boolean) as LibraryAsset[];
  const outputs = (project?.outputIds ?? []).map((id) => assets[id]).filter(Boolean) as LibraryAsset[];

  return (
    <aside className="w-64 shrink-0 border-r border-edge bg-panel flex flex-col">
      <Folder title="📁 Assets" items={inputs} emptyHint="Use ➕ Image / 📁 Upload to add" />
      <Folder title="📤 Output" items={outputs} emptyHint="Run code to create files" />
    </aside>
  );
}

function Folder({
  title,
  items,
  emptyHint,
}: {
  title: string;
  items: LibraryAsset[];
  emptyHint: string;
}) {
  return (
    <div className="border-b border-edge">
      <div className="px-3 py-2 text-xs uppercase tracking-wider text-muted font-semibold flex items-center justify-between">
        <span>{title}</span>
        <span className="text-[10px]">{items.length}</span>
      </div>
      <div className="px-2 pb-2 space-y-1 max-h-64 overflow-auto">
        {items.length === 0 ? (
          <div className="text-xs text-muted px-1 py-1.5 italic">{emptyHint}</div>
        ) : (
          items.map((a) => (
            <button
              key={a.id}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-panel2 text-xs flex items-center gap-2"
              title={a.filename}
              onClick={() => a.public_url && window.open(a.public_url, "_blank")}
            >
              <span className="text-base shrink-0">{iconFor(a.kind)}</span>
              <span className="truncate flex-1">{a.filename}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function iconFor(kind: LibraryAsset["kind"]) {
  return (
    {
      image: "🖼️",
      video: "🎬",
      audio: "🎵",
      design: "🎨",
      code: "📄",
      pdf: "📕",
      document: "📃",
      other: "📦",
    } as const
  )[kind];
}
