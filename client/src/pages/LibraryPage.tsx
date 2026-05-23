import { useEffect, useState } from "react";
import { apiListLibrary, LibraryAsset } from "@/lib/api";

const KIND_FILTERS: { id: string; label: string }[] = [
  { id: "",        label: "All" },
  { id: "image",   label: "Images" },
  { id: "video",   label: "Videos" },
  { id: "pdf",     label: "PDFs" },
  { id: "audio",   label: "Audio" },
];
const SOURCE_FILTERS: { id: string; label: string }[] = [
  { id: "ai-image",    label: "AI Image" },
  { id: "ai-video",    label: "AI Video" },
  { id: "upload",      label: "Uploads" },
  { id: "code-output", label: "Code outputs" },
];

export function LibraryPage() {
  const [assets, setAssets] = useState<LibraryAsset[]>([]);
  const [kind, setKind] = useState<string>("");
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiListLibrary({ kind: kind || undefined, source: source || undefined })
      .then((r) => setAssets(r.assets))
      .finally(() => setLoading(false));
  }, [kind, source]);

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>Library</h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
            Every asset you've ever made. Reusable across projects.
          </p>
        </div>

        {/* Filter bar */}
        <div
          className="flex items-center gap-2 mb-5 p-2 rounded flex-wrap"
          style={{ backgroundColor: "var(--ctp-mantle)" }}
        >
          {KIND_FILTERS.map((f) => (
            <Chip key={f.id} label={f.label} active={kind === f.id} onClick={() => setKind(f.id)} />
          ))}
          <span className="w-px h-5 mx-1" style={{ backgroundColor: "var(--ctp-surface0)" }} />
          {SOURCE_FILTERS.map((f) => (
            <Chip key={f.id} label={f.label} active={source === f.id} onClick={() => setSource(source === f.id ? "" : f.id)} />
          ))}
        </div>

        {loading ? (
          <div className="text-[13px] py-8 text-center" style={{ color: "var(--ctp-overlay0)" }}>
            Loading…
          </div>
        ) : assets.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {assets.map((a) => <AssetCard key={a.id} asset={a} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded text-[12px] font-semibold transition-colors"
      style={{
        backgroundColor: active ? "var(--ctp-mauve)" : "transparent",
        color: active ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
      }}
      onMouseEnter={(e) => { if (!active) { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; } }}
      onMouseLeave={(e) => { if (!active) { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; } }}
    >
      {label}
    </button>
  );
}

function AssetCard({ asset }: { asset: LibraryAsset }) {
  const isNew = Date.now() - new Date(asset.created_at).getTime() < 60 * 60 * 1000;
  return (
    <a
      href={asset.public_url}
      target="_blank"
      rel="noreferrer"
      className="group block rounded-lg overflow-hidden transition-all relative"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-mauve)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
    >
      {isNew && (
        <span
          className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-extrabold snap-pulse"
          style={{ backgroundColor: "var(--snap-pink)", color: "#11111b" }}
        >
          New
        </span>
      )}
      {asset.kind === "image" ? (
        <img
          src={asset.public_url}
          alt={asset.filename}
          className="w-full h-32 object-cover transition-transform group-hover:scale-105"
        />
      ) : (
        <div
          className="w-full h-32 flex items-center justify-center text-4xl"
          style={{ backgroundColor: "var(--ctp-base)", color: "var(--ctp-mauve)" }}
        >
          {asset.kind === "video" ? "🎬" : asset.kind === "pdf" ? "📕" : asset.kind === "audio" ? "🎵" : "📄"}
        </div>
      )}
      <div className="p-2.5">
        <div className="text-[12px] font-mono truncate" style={{ color: "var(--ctp-text)" }}>
          {asset.filename}
        </div>
        <div className="text-[10px] mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>
          {asset.source}
        </div>
      </div>
    </a>
  );
}

function EmptyState() {
  return (
    <div
      className="text-center py-16 rounded-lg"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}
    >
      <div className="text-5xl mb-3">📦</div>
      <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
        Nothing here yet
      </div>
      <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
        Generate or upload something in any project — it'll show up here forever.
      </div>
    </div>
  );
}
