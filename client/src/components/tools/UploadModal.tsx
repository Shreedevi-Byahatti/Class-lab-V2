import { useState } from "react";
import { Modal } from "../shared/Modal";
import { apiUploadAsset, LibraryAsset } from "@/lib/api";
import { useStore } from "@/store";

const KIND_BY_PREFIX: Record<string, LibraryAsset["kind"]> = {
  "image/": "image",
  "video/": "video",
  "audio/": "audio",
  "application/pdf": "pdf",
};

function kindOf(mime: string): LibraryAsset["kind"] {
  for (const [prefix, kind] of Object.entries(KIND_BY_PREFIX)) {
    if (mime.startsWith(prefix)) return kind;
  }
  return "other";
}

async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function UploadModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);

  async function upload() {
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const r = await apiUploadAsset({
        projectId,
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        dataBase64,
        kind: kindOf(file.type),
      });
      putAsset(r.asset);
      addAssetToProject(projectId, r.asset.id);
      onClose();
    } catch (e: any) {
      setErr(e?.message ?? "upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="📁 Upload" onClose={onClose} size="md">
      <div className="space-y-4">
        <input
          type="file"
          className="block w-full text-sm text-muted"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        {file && (
          <div className="text-xs text-muted">
            {file.name} · {Math.round(file.size / 1024)} KB · {file.type || "unknown"}
          </div>
        )}
        {err && <div className="text-danger text-sm">{err}</div>}
        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn-primary" onClick={upload} disabled={!file || busy}>
            {busy ? "Uploading…" : "Upload"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
