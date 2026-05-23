import { useEffect, useState } from "react";
import { apiListLibrary, LibraryAsset } from "@/lib/api";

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
    <div className="h-full overflow-auto p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">📚 Library</h1>
        <p className="text-muted mb-6 text-sm">Every asset you've ever made. Reusable across projects.</p>

        <div className="flex gap-2 mb-4 flex-wrap text-sm">
          <Filter label="All" active={!kind} onClick={() => setKind("")} />
          <Filter label="Images" active={kind === "image"} onClick={() => setKind("image")} />
          <Filter label="Videos" active={kind === "video"} onClick={() => setKind("video")} />
          <Filter label="PDFs" active={kind === "pdf"} onClick={() => setKind("pdf")} />
          <Filter label="Audio" active={kind === "audio"} onClick={() => setKind("audio")} />
          <div className="mx-2 w-px bg-edge" />
          <Filter label="From AI" active={source === "ai-image" || source === "ai-video"} onClick={() => setSource(source.startsWith("ai-") ? "" : "ai-image")} />
          <Filter label="Uploads" active={source === "upload"} onClick={() => setSource(source === "upload" ? "" : "upload")} />
          <Filter label="Code outputs" active={source === "code-output"} onClick={() => setSource(source === "code-output" ? "" : "code-output")} />
        </div>

        {loading ? (
          <div className="text-muted">Loading…</div>
        ) : assets.length === 0 ? (
          <div className="text-muted text-sm">Nothing here yet. Generate or upload something in any project — it'll show up here forever.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {assets.map((a) => (
              <a key={a.id} href={a.public_url} target="_blank" rel="noreferrer" className="card block">
                {a.kind === "image" ? (
                  <img src={a.public_url} alt={a.filename} className="w-full h-32 object-cover rounded mb-2" />
                ) : (
                  <div className="w-full h-32 grid place-items-center text-3xl rounded mb-2 bg-panel2">
                    {a.kind === "video" ? "🎬" : a.kind === "pdf" ? "📕" : a.kind === "audio" ? "🎵" : "📄"}
                  </div>
                )}
                <div className="text-xs truncate font-mono">{a.filename}</div>
                <div className="text-[10px] text-muted mt-1">{a.source}</div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Filter({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs border ${
        active ? "border-accent text-accent2 bg-accent/10" : "border-edge text-muted"
      }`}
    >
      {label}
    </button>
  );
}
