import { useEffect, useRef, useState } from "react";
import { Modal } from "../shared/Modal";
import { Wizard, WizardStep } from "../shared/Wizard";
import { apiUploadAsset, LibraryAsset } from "@/lib/api";
import { isStudentSession } from "@/lib/studentSession";
import { useStore } from "@/store";

/**
 * Picks wizard (default) or the legacy compact modal based on
 * profile.useLegacyGenerate (toggleable in Settings).
 */
export function UploadModal(props: { projectId: string; onClose: () => void }) {
  const useLegacy = useStore((s) => !!s.profile.useLegacyGenerate);
  return useLegacy ? <LegacyUploadModal {...props} /> : <UploadWizard {...props} />;
}

type Mode = "file" | "webcam";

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

async function fileToBase64(file: File | Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)) as any);
  }
  return btoa(binary);
}

function LegacyUploadModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("file");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);

  async function uploadFile(payload: File) {
    setBusy(true);
    setErr(null);
    try {
      const dataBase64 = await fileToBase64(payload);
      const r = await apiUploadAsset({
        projectId,
        filename: payload.name,
        mimeType: payload.type || "application/octet-stream",
        dataBase64,
        kind: kindOf(payload.type),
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
      {/* Tab strip */}
      <div className="flex items-center gap-1 mb-4 border-b" style={{ borderColor: "var(--ctp-surface0)" }}>
        <TabButton active={mode === "file"} onClick={() => setMode("file")}>
          📂 Upload file
        </TabButton>
        <TabButton active={mode === "webcam"} onClick={() => setMode("webcam")}>
          📷 Use webcam
        </TabButton>
      </div>

      {err && <div className="text-sm mb-3" style={{ color: "var(--ctp-red)" }}>{err}</div>}

      {mode === "file" && (
        <FilePane file={file} setFile={setFile} busy={busy} onCancel={onClose} onUpload={() => file && uploadFile(file)} />
      )}

      {mode === "webcam" && (
        <WebcamPane busy={busy} onCancel={onClose} onCapture={uploadFile} onError={setErr} />
      )}
    </Modal>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-2 text-sm font-medium transition-colors -mb-px border-b-2"
      style={{
        color: active ? "var(--ctp-text)" : "var(--ctp-subtext0)",
        borderColor: active ? "var(--ctp-mauve)" : "transparent",
      }}
    >
      {children}
    </button>
  );
}

/* ── File picker pane ─────────────────────────────────────────────── */

function FilePane({
  file,
  setFile,
  busy,
  onCancel,
  onUpload,
}: {
  file: File | null;
  setFile: (f: File | null) => void;
  busy: boolean;
  onCancel: () => void;
  onUpload: () => void;
}) {
  const [drag, setDrag] = useState(false);
  return (
    <div className="space-y-4">
      <label
        htmlFor="upload-file-input"
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) setFile(dropped);
        }}
        className="block w-full rounded-md border-2 border-dashed p-8 text-center cursor-pointer transition-colors"
        style={{
          borderColor: drag ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
          backgroundColor: drag ? "rgba(203,166,247,0.05)" : "var(--ctp-base)",
          color: "var(--ctp-subtext0)",
        }}
      >
        <div className="text-3xl mb-2">📂</div>
        <div className="text-sm font-medium" style={{ color: "var(--ctp-text)" }}>
          {file ? "Replace file" : "Click or drop a file here"}
        </div>
        <div className="text-xs mt-1">
          {isStudentSession()
            ? "PNG or JPG pictures go into Assets"
            : "Images, videos, audio, PDFs, anything goes into Assets"}
        </div>
        <input
          id="upload-file-input"
          type="file"
          className="sr-only"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>

      {file && (
        <div
          className="flex items-center gap-3 rounded-md px-3 py-2"
          style={{ backgroundColor: "var(--ctp-base)" }}
        >
          <div className="text-xl">{kindEmoji(file.type)}</div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate" style={{ color: "var(--ctp-text)" }}>
              {file.name}
            </div>
            <div className="text-xs" style={{ color: "var(--ctp-subtext0)" }}>
              {Math.round(file.size / 1024)} KB · {file.type || "unknown"}
            </div>
          </div>
          <button
            onClick={() => setFile(null)}
            className="text-xs font-medium"
            style={{ color: "var(--ctp-red)" }}
            aria-label="Remove file"
          >
            Remove
          </button>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="btn-primary" onClick={onUpload} disabled={!file || busy}>
          {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
    </div>
  );
}

function kindEmoji(mime: string): string {
  if (mime.startsWith("image/")) return "🖼";
  if (mime.startsWith("video/")) return "🎬";
  if (mime.startsWith("audio/")) return "🎵";
  if (mime === "application/pdf") return "📄";
  return "📦";
}

/* ── Webcam pane ──────────────────────────────────────────────────── */

function WebcamPane({
  busy,
  onCancel,
  onCapture,
  onError,
}: {
  busy: boolean;
  onCancel: () => void;
  onCapture: (file: File) => void;
  onError: (msg: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [snapshot, setSnapshot] = useState<{ blob: Blob; dataUrl: string } | null>(null);
  const [starting, setStarting] = useState(true);
  const [streamReady, setStreamReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStreamReady(true);
      } catch (e: any) {
        onError(
          e?.name === "NotAllowedError"
            ? "Camera permission denied. Click the camera icon in your browser's address bar to allow."
            : (e?.message ?? "could not start webcam"),
        );
      } finally {
        setStarting(false);
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/png"));
    if (!blob) {
      onError("Failed to capture frame");
      return;
    }
    setSnapshot({ blob, dataUrl: canvas.toDataURL("image/png") });
  }

  function retake() {
    setSnapshot(null);
  }

  function confirm() {
    if (!snapshot) return;
    const filename = `selfie-${Date.now()}.png`;
    const file = new File([snapshot.blob], filename, { type: "image/png" });
    onCapture(file);
  }

  return (
    <div className="space-y-4">
      <div
        className="relative w-full rounded-md overflow-hidden"
        style={{
          backgroundColor: "var(--ctp-crust)",
          aspectRatio: "16 / 9",
          border: "1px solid var(--ctp-surface0)",
        }}
      >
        {!snapshot ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ transform: "scaleX(-1)" /* mirror, feels natural for selfies */ }}
            />
            {(starting || !streamReady) && (
              <div
                className="absolute inset-0 flex items-center justify-center text-sm"
                style={{ color: "var(--ctp-subtext0)" }}
              >
                {starting ? "Starting camera…" : "Waiting for stream…"}
              </div>
            )}
          </>
        ) : (
          <img src={snapshot.dataUrl} alt="preview" className="w-full h-full object-cover" />
        )}
      </div>

      <div className="flex items-center justify-end gap-2">
        <button className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        {!snapshot ? (
          <button
            className="btn-primary"
            onClick={capture}
            disabled={!streamReady || busy}
          >
            📸 Capture
          </button>
        ) : (
          <>
            <button className="btn-ghost" onClick={retake} disabled={busy}>Retake</button>
            <button className="btn-primary" onClick={confirm} disabled={busy}>
              {busy ? "Saving…" : "Use this photo"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * UploadWizard, guided 2-step flow (default).
 * Step 1: pick source (device or webcam) → produces a File
 * Step 2: confirm + name → upload
 * ─────────────────────────────────────────────────────────────────────────── */

function UploadWizard({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [mode, setMode] = useState<Mode | null>(null);   // null until they pick
  const [file, setFile] = useState<File | null>(null);
  const [renamed, setRenamed] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);

  // Build a preview URL when a file appears; revoke on swap/unmount.
  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pickFile(f: File) {
    setFile(f);
    setRenamed(f.name);
  }

  async function upload() {
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const r = await apiUploadAsset({
        projectId,
        filename: renamed.trim() || file.name,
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

  const steps: WizardStep[] = [
    {
      id: "source",
      label: "Source",
      iconUrl: "/icons/wizard/step-inbox.png",
      subtitle: "Where's the file coming from?",
      isValid: () => !!file,
      render: () => (
        <div className="space-y-4">
          {/* Source picker, two big cards */}
          <div className="grid grid-cols-2 gap-3">
            <SourceCard
              active={mode === "file"}
              onClick={() => setMode("file")}
              icon="/icons/wizard/source-device.png"
              title="From your device"
              hint="Pick a file (or drag one in)"
            />
            <SourceCard
              active={mode === "webcam"}
              onClick={() => setMode("webcam")}
              icon="/icons/wizard/source-webcam.png"
              title="From your webcam"
              hint="Snap a photo right now"
            />
          </div>

          {mode === "file" && (
            <FilePickerPane
              file={file}
              onPick={pickFile}
              onClear={() => { setFile(null); setRenamed(""); }}
            />
          )}
          {mode === "webcam" && (
            <WebcamPane
              busy={false}
              onCancel={() => setMode(null)}
              onCapture={pickFile}
              onError={setErr}
            />
          )}
        </div>
      ),
    },
    {
      id: "confirm",
      label: "Confirm",
      iconUrl: "/icons/wizard/step-confirm.png",
      subtitle: "Name it and ship it to Assets.",
      isValid: () => !!file && renamed.trim().length > 0,
      render: () => {
        if (!file || !previewUrl) {
          return <p className="text-[13px]" style={{ color: "var(--ctp-red)" }}>Go back and pick a file first.</p>;
        }
        const k = kindOf(file.type);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 items-start">
              <div
                className="rounded-lg overflow-hidden flex items-center justify-center"
                style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", aspectRatio: "1 / 1" }}
              >
                {k === "image" ? (
                  <img src={previewUrl} alt="preview" className="w-full h-full object-cover" />
                ) : k === "video" ? (
                  <video src={previewUrl} className="w-full h-full object-cover" controls muted />
                ) : (
                  <div className="text-5xl">{kindEmoji(file.type)}</div>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <div className="text-[12px] font-bold uppercase tracking-wide mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
                    Filename
                  </div>
                  <input
                    value={renamed}
                    onChange={(e) => setRenamed(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-[13px] font-mono outline-none"
                    style={{
                      backgroundColor: "var(--ctp-base)",
                      color: "var(--ctp-text)",
                      border: "1px solid var(--ctp-surface0)",
                    }}
                  />
                </div>
                <div className="text-[11.5px] space-y-0.5" style={{ color: "var(--ctp-subtext0)" }}>
                  <div><span style={{ color: "var(--ctp-overlay0)" }}>Kind:</span> <b style={{ color: "var(--ctp-text)" }}>{k}</b></div>
                  <div><span style={{ color: "var(--ctp-overlay0)" }}>Size:</span> {Math.round(file.size / 1024)} KB</div>
                  <div><span style={{ color: "var(--ctp-overlay0)" }}>Type:</span> {file.type || "unknown"}</div>
                </div>
              </div>
            </div>
            <p className="text-[12px]" style={{ color: "var(--ctp-overlay1)" }}>
              Lands in your Assets folder and your Library, reusable in any future project.
            </p>
          </div>
        );
      },
    },
  ];

  return (
    <Wizard
      title="Add a file"
      steps={steps}
      onSubmit={upload}
      submitLabel="Upload"
      busy={busy}
      error={err}
      onClose={onClose}
      size="md"
    />
  );
}

function SourceCard({
  active,
  onClick,
  icon,
  title,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  title: string;
  hint: string;
}) {
  return (
    <button
      onClick={onClick}
      className="text-left rounded-xl p-4 press-bounce transition-all"
      style={{
        background: active ? "var(--ctp-mauve)" : "var(--ctp-base)",
        border: `1.5px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
        color: active ? "var(--ctp-crust)" : "var(--ctp-text)",
        boxShadow: active ? "0 6px 18px rgba(203,166,247,0.30)" : "none",
      }}
    >
      <img src={icon} alt="" className="w-12 h-12 mb-1.5" aria-hidden />
      <div className="text-[14px] font-extrabold mb-0.5">{title}</div>
      <div className="text-[11.5px]" style={{ color: active ? "rgba(17,17,27,0.80)" : "var(--ctp-subtext0)" }}>
        {hint}
      </div>
    </button>
  );
}

function FilePickerPane({
  file,
  onPick,
  onClear,
}: {
  file: File | null;
  onPick: (f: File) => void;
  onClear: () => void;
}) {
  const [drag, setDrag] = useState(false);
  return (
    <div className="space-y-2">
      <label
        htmlFor="upload-wizard-input"
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) onPick(dropped);
        }}
        className="block w-full rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors"
        style={{
          borderColor: drag ? "var(--ctp-mauve)" : "var(--ctp-surface1)",
          backgroundColor: drag ? "rgba(203,166,247,0.05)" : "var(--ctp-base)",
          color: "var(--ctp-subtext0)",
        }}
      >
        <div className="text-3xl mb-2">📂</div>
        <div className="text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>
          {file ? "Replace file" : "Click or drop a file here"}
        </div>
        <div className="text-[11px] mt-1">
          {isStudentSession() ? "PNG or JPG pictures work best." : "Images, videos, audio, PDFs, anything works."}
        </div>
        <input
          id="upload-wizard-input"
          type="file"
          className="sr-only"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); }}
        />
      </label>
      {file && (
        <div
          className="flex items-center gap-3 rounded-lg px-3 py-2"
          style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
        >
          <div className="text-xl">{kindEmoji(file.type)}</div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
              {file.name}
            </div>
            <div className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>
              {Math.round(file.size / 1024)} KB · {file.type || "unknown"}
            </div>
          </div>
          <button
            onClick={onClear}
            className="text-[11px] font-semibold"
            style={{ color: "var(--ctp-red)" }}
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
