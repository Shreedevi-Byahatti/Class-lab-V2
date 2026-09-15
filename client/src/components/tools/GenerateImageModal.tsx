import { useEffect, useRef, useState } from "react";
import { Modal } from "../shared/Modal";
import { Wizard, WizardStep } from "../shared/Wizard";
import { apiAiPrompt, apiGenerateImage, apiUploadAsset, LibraryAsset } from "@/lib/api";
import { CREDIT_COST, imageOpFor } from "@/lib/credits";
import { useStore } from "@/store";

/**
 * Top-level entry: picks the guided wizard (default) or the raw legacy modal
 * based on profile.useLegacyGenerate (toggleable in Settings).
 */
export function GenerateImageModal(props: { projectId: string; onClose: () => void; ageBand?: string; forcedFilename?: string; seedIdea?: string; seedSourceUrls?: string[] }) {
  const useLegacy = useStore((s) => !!s.profile.useLegacyGenerate);
  // seedIdea / seedSourceUrls (Character-Sheet prompt + remix source) only feed
  // the new wizard; the legacy modal keeps its original props unchanged.
  const { seedIdea: _seed, seedSourceUrls: _src, ...legacyProps } = props;
  return useLegacy ? <LegacyGenerateImageModal {...legacyProps} /> : <ImageWizard {...props} />;
}

const STYLES = ["comic-book", "anime", "pixar", "watercolour", "noir"] as const;
const MODELS = [
  { id: "nano-banana-2",      label: "fal · Nano Banana 2 (text → image)" },
  { id: "nano-banana-2-edit", label: "fal · Nano Banana 2 Edit (image → image)" },
  { id: "gpt-image-1",        label: "OpenAI · gpt-image-1 (text → image)" },
];

function LegacyGenerateImageModal({
  projectId,
  onClose,
  ageBand,
  forcedFilename,
}: {
  projectId: string;
  onClose: () => void;
  ageBand?: string;
  forcedFilename?: string;
}) {
  const [shortDesc, setShortDesc] = useState("");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<typeof STYLES[number]>("comic-book");
  const [model, setModel] = useState(MODELS[0].id);
  // Dynamic filename, unique per modal open so generations don't overwrite
  // each other. Auto-updates from shortDesc as the student types (until they
  // edit the filename themselves).
  const [filename, setFilename] = useState(() => forcedFilename ?? `image-${shortStamp()}.png`);
  const [filenameTouched, setFilenameTouched] = useState(!!forcedFilename);
  const [aspect, setAspect] = useState("1:1");
  const [sourceUrls, setSourceUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const assets = useStore((s) => s.assets);
  const project = useStore((s) => s.projects[projectId]);
  const putAsset = useStore((s) => s.putAsset);
  const putAssets = useStore((s) => s.putAssets);
  const addAssetToProject = useStore((s) => s.addAssetToProject);
  const bumpCost = useStore((s) => s.bumpCost);
  const startGeneration = useStore((s) => s.startGeneration);
  const failGeneration = useStore((s) => s.failGeneration);
  const finishGeneration = useStore((s) => s.finishGeneration);
  const canAfford = useStore((s) => s.canAfford);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);

  const op = imageOpFor(model);
  const opCost = CREDIT_COST[op];

  // Existing project images you can use as a source for image→image gen
  const projectImages = (project?.assetIds ?? [])
    .map((id) => assets[id])
    .filter((a): a is LibraryAsset => !!a && a.kind === "image");

  function toggleSource(url: string) {
    setSourceUrls((prev) => {
      const next = prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url];
      // Auto-switch model to edit when you add a source
      if (next.length > 0 && model === "nano-banana-2") setModel("nano-banana-2-edit");
      if (next.length === 0 && model === "nano-banana-2-edit") setModel("nano-banana-2");
      return next;
    });
  }

  async function aiExpand() {
    if (!shortDesc.trim()) return;
    setAiBusy(true);
    setErr(null);
    try {
      const r = await apiAiPrompt({ shortDesc: shortDesc.trim(), modality: "image", styleHint: style, ageBand });
      setPrompt(r.prompt);
    } catch (e: any) {
      setErr(e?.message ?? "AI prompt assist failed");
    } finally {
      setAiBusy(false);
    }
  }

  async function generate() {
    if (!prompt.trim()) {
      setErr("Write a prompt first (or click ✨ to expand a short idea).");
      return;
    }
    if (!spendCredits(op)) {
      setErr(`Not enough credits, this costs ${opCost}. Refresh from the 💎 pill in the top nav.`);
      return;
    }
    setBusy(true);
    setErr(null);
    // Optimistic placeholder so the Assets folder shows a shimmer right away.
    const tempId = startGeneration({ projectId, filename, kind: "image" });
    // Close the modal immediately, the placeholder + final asset both
    // surface in the left Assets folder so the student watches it happen.
    onClose();
    try {
      const r = await apiGenerateImage({
        prompt: prompt.trim(),
        model,
        imageUrls: sourceUrls.length > 0 ? sourceUrls : undefined,
        aspectRatio: aspect,
        projectId,
        filename,
      });
      // Every reconciled row, not only the returned one: a regeneration on the
      // teacher path REPLACES same-name rows, and any alias already cached would
      // otherwise keep its previous URL and show the old picture.
      if (r.assets?.length) putAssets(r.assets); else putAsset(r.asset);
      addAssetToProject(projectId, r.asset.id);
      bumpCost(projectId, r.costCents);
      finishGeneration(tempId);
    } catch (e: any) {
      refundCredits(op, "Image gen failed");
      failGeneration(tempId, e?.message ?? "Generation failed");
      // After a few seconds, also remove the failed placeholder so it
      // doesn't sit forever, student can retry from the modal.
      setTimeout(() => finishGeneration(tempId), 6000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Generate Image"
      onClose={onClose}
      size="lg"
      footer={
        <>
          {err && <span className="text-[12px] mr-auto" style={{ color: "var(--ctp-red)" }}>{err}</span>}
          {!err && (
            <span className="text-[11px] mr-auto" style={{ color: canAfford(op) ? "var(--ctp-subtext0)" : "var(--snap-pink)" }}>
              💎 Costs {opCost} {opCost === 1 ? "credit" : "credits"}
            </span>
          )}
          <button className="btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button
            className="btn-primary"
            onClick={generate}
            disabled={busy || !prompt.trim() || !canAfford(op)}
            title={!canAfford(op) ? `Need ${opCost} credits` : undefined}
          >
            {busy ? "Generating…" : sourceUrls.length > 0 ? "Remix" : "Generate"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* SOURCE IMAGE PICKER, pick existing project images, or upload/webcam new ones */}
        <SourceImageSection
          projectId={projectId}
          projectImages={projectImages}
          selected={sourceUrls}
          onToggle={toggleSource}
          onUploaded={(asset) => {
            putAsset(asset);
            addAssetToProject(projectId, asset.id);
            toggleSource(asset.public_url);
          }}
        />

        <Field label="Short idea" hint="Let AI expand it into a full prompt">
          <div className="flex items-center gap-2 px-3 py-2 rounded" style={{ backgroundColor: "var(--ctp-crust)" }}>
            <input
              value={shortDesc}
              onChange={(e) => {
                const v = e.target.value;
                setShortDesc(v);
                if (!filenameTouched) {
                  const slug = slugifyForFile(v);
                  setFilename(slug ? `${slug}.png` : `image-${shortStamp()}.png`);
                }
              }}
              placeholder={sourceUrls.length > 0 ? "e.g. turn me into a superhero in space" : "e.g. a superhero version of me in space"}
              className="flex-1 bg-transparent outline-none text-[14px]"
              style={{ color: "var(--ctp-text)" }}
            />
            <button
              onClick={aiExpand}
              disabled={aiBusy || !shortDesc.trim()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[12px] font-semibold transition-colors disabled:opacity-50"
              style={{ backgroundColor: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" /></svg>
              {aiBusy ? "…" : "AI write"}
            </button>
          </div>
        </Field>

        <Field label="Detailed prompt" hint="Sent to the model, edit as needed">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="The detailed prompt sent to the AI…"
            className="w-full rounded px-3 py-2 text-[13px] font-mono outline-none min-h-24"
            style={{
              backgroundColor: "var(--ctp-crust)",
              color: "var(--ctp-text)",
              border: "1px solid var(--ctp-surface0)",
            }}
          />
        </Field>

        <Field label="Style">
          <div className="flex gap-1.5 flex-wrap">
            {STYLES.map((s) => {
              const active = style === s;
              return (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  className="px-3 py-1 rounded text-[12px] font-semibold transition-colors"
                  style={{
                    backgroundColor: active ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
                    color: active ? "var(--ctp-crust)" : "var(--ctp-subtext1)",
                  }}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </Field>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Model">
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
              {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="Filename">
            <input
              className="input"
              value={filename}
              onChange={(e) => { setFilename(e.target.value); setFilenameTouched(true); }}
            />
          </Field>
          <Field label="Aspect">
            <select className="input" value={aspect} onChange={(e) => setAspect(e.target.value)}>
              <option value="1:1">1:1 (square)</option>
              <option value="16:9">16:9</option>
              <option value="9:16">9:16</option>
              <option value="4:3">4:3</option>
              <option value="3:4">3:4</option>
            </select>
          </Field>
        </div>
      </div>
    </Modal>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Source image picker, thumbnails of project images, plus upload + webcam.
 * Selected images become `imageUrls` on the generate call, which switches the
 * model to image→image (Nano Banana 2 Edit).
 * ─────────────────────────────────────────────────────────────────────────── */

type SourceMode = "browse" | "upload" | "webcam";

function SourceImageSection({
  projectId,
  projectImages,
  selected,
  onToggle,
  onUploaded,
}: {
  projectId: string;
  projectImages: LibraryAsset[];
  selected: string[];
  onToggle: (url: string) => void;
  onUploaded: (asset: LibraryAsset) => void;
}) {
  const [mode, setMode] = useState<SourceMode>("browse");
  return (
    <Field
      label="Source image (optional)"
      hint="Pick one or more existing images to remix, OR upload / use your webcam. Empty = text-to-image."
    >
      {/* Mode tabs */}
      <div className="flex items-center gap-1 mb-2">
        <ModeTab active={mode === "browse"} onClick={() => setMode("browse")}>
          🖼 From project ({projectImages.length})
        </ModeTab>
        <ModeTab active={mode === "upload"} onClick={() => setMode("upload")}>
          📁 Upload
        </ModeTab>
        <ModeTab active={mode === "webcam"} onClick={() => setMode("webcam")}>
          📷 Webcam
        </ModeTab>
      </div>

      {mode === "browse" && (
        <BrowsePane images={projectImages} selected={selected} onToggle={onToggle} />
      )}
      {mode === "upload" && (
        <UploadPane projectId={projectId} onUploaded={onUploaded} />
      )}
      {mode === "webcam" && (
        <WebcamPane projectId={projectId} onUploaded={onUploaded} />
      )}

      {selected.length > 0 && (
        <div className="mt-2 text-[11px] inline-flex items-center gap-1.5 px-2 py-1 rounded-full" style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--ctp-mauve)" }} />
          {selected.length} source image{selected.length === 1 ? "" : "s"} selected · model auto-set to <span className="font-mono">nano-banana-2-edit</span>
        </div>
      )}
    </Field>
  );
}

function ModeTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded text-[12px] font-semibold transition-colors"
      style={{
        backgroundColor: active ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
        color: active ? "var(--ctp-crust)" : "var(--ctp-subtext1)",
      }}
    >
      {children}
    </button>
  );
}

function BrowsePane({
  images,
  selected,
  onToggle,
}: {
  images: LibraryAsset[];
  selected: string[];
  onToggle: (url: string) => void;
}) {
  if (images.length === 0) {
    return (
      <div
        className="rounded p-4 text-[12px] text-center"
        style={{ background: "var(--ctp-crust)", color: "var(--ctp-subtext0)" }}
      >
        No project images yet. Upload one, snap one from your webcam, or generate from text first.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
      {images.map((a) => {
        const isSelected = selected.includes(a.public_url);
        return (
          <button
            key={a.id}
            onClick={() => onToggle(a.public_url)}
            className="relative aspect-square rounded overflow-hidden transition-all"
            style={{
              border: isSelected ? "2px solid var(--ctp-mauve)" : "2px solid var(--ctp-surface0)",
              boxShadow: isSelected ? "0 0 0 2px rgba(203,166,247,0.3)" : "none",
            }}
            title={a.filename}
          >
            <img src={a.public_url} alt={a.filename} className="w-full h-full object-cover" />
            {isSelected && (
              <span
                className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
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

function UploadPane({
  projectId,
  onUploaded,
}: {
  projectId: string;
  onUploaded: (a: LibraryAsset) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function handle(file: File) {
    if (!file.type.startsWith("image/")) {
      setErr("That doesn't look like an image, pick a PNG/JPG/WebP.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const r = await apiUploadAsset({
        projectId,
        filename: file.name,
        mimeType: file.type,
        dataBase64,
        kind: "image",
      });
      onUploaded(r.asset);
    } catch (e: any) {
      setErr(e?.message ?? "upload failed");
    } finally {
      setBusy(false);
    }
  }

  // <label htmlFor="..."> + inner sr-only <input> handles click natively, AND
  // we add drag-and-drop on the label. NEVER call inputRef.click() explicitly
  //, that double-triggers and some browsers silently cancel the picker.
  return (
    <div className="space-y-2">
      <label
        htmlFor="gen-image-upload-input"
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handle(f);
        }}
        className="block rounded border-2 border-dashed p-4 text-center cursor-pointer transition-colors"
        style={{
          borderColor: drag ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
          background: drag ? "rgba(203,166,247,0.06)" : "var(--ctp-crust)",
          color: "var(--ctp-subtext0)",
        }}
      >
        <div className="text-2xl mb-1">📂</div>
        <div className="text-[13px] font-semibold" style={{ color: "var(--ctp-text)" }}>
          {busy ? "Uploading…" : "Click or drop an image"}
        </div>
        <div className="text-[11px] mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>
          PNG, JPG, WebP
        </div>
      </label>
      <input
        id="gen-image-upload-input"
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handle(f); }}
      />
      {err && <div className="text-[12px]" style={{ color: "var(--ctp-red)" }}>{err}</div>}
    </div>
  );
}

function WebcamPane({
  projectId,
  onUploaded,
}: {
  projectId: string;
  onUploaded: (a: LibraryAsset) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  // Always render the video element so videoRef is stable. The overlay shows
  // until we successfully attach a stream.
  async function start() {
    setErr(null);
    setRequesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {/* autoplay may need user gesture; muted should be fine */});
      }
      setStreamReady(true);
    } catch (e: any) {
      setErr(
        e?.name === "NotAllowedError"
          ? "Camera permission denied. Click the camera icon in your browser's address bar to allow."
          : (e?.message ?? "Could not start the camera. Try uploading instead?"),
      );
    } finally {
      setRequesting(false);
    }
  }

  // Stop the stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function capture() {
    const v = videoRef.current;
    if (!v) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/png"));
    if (!blob) { setErr("snapshot failed"); return; }
    setBusy(true);
    setErr(null);
    try {
      const filename = `selfie-${Date.now()}.png`;
      const dataBase64 = await fileToBase64(blob);
      const r = await apiUploadAsset({ projectId, filename, mimeType: "image/png", dataBase64, kind: "image" });
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      onUploaded(r.asset);
    } catch (e: any) {
      setErr(e?.message ?? "upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div
        className="relative w-full rounded overflow-hidden"
        style={{
          aspectRatio: "16/9",
          background: "var(--ctp-crust)",
          border: "1px solid var(--ctp-surface0)",
        }}
      >
        {/* Always mounted so videoRef is stable */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: "scaleX(-1)", display: streamReady ? "block" : "none" }}
        />
        {/* Overlay: prompt to enable, or "starting…" */}
        {!streamReady && (
          <button
            onClick={start}
            disabled={requesting}
            className="absolute inset-0 flex flex-col items-center justify-center text-[13px] font-semibold transition-opacity disabled:opacity-60"
            style={{ color: "var(--ctp-mauve)" }}
          >
            <div className="text-3xl mb-1">📷</div>
            {requesting ? "Waiting for camera permission…" : "Click to enable camera"}
          </button>
        )}
      </div>
      <div className="flex items-center justify-end gap-2">
        {err && <span className="text-[11px] mr-auto" style={{ color: "var(--ctp-red)" }}>{err}</span>}
        {streamReady && (
          <button
            onClick={capture}
            disabled={busy}
            className="px-3 py-1 rounded text-[12px] font-semibold disabled:opacity-50"
            style={{ background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
          >
            {busy ? "Saving…" : "📸 Snap + use"}
          </button>
        )}
      </div>
    </div>
  );
}

/** HHMMSS-style short timestamp so unique filenames don't bloat the URL. */
function shortStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** Lowercase, alphanum-or-dash, max ~32 chars, safe to use as a filename. */
function slugifyForFile(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")    // strip accents
    .replace(/[^a-z0-9]+/g, "-")        // anything else → dashes
    .replace(/^-+|-+$/g, "")             // trim leading/trailing dashes
    .slice(0, 32);
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[12px] font-bold uppercase tracking-wide mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
        {label}
      </div>
      {children}
      {hint && <div className="text-[11px] mt-1" style={{ color: "var(--ctp-overlay0)" }}>{hint}</div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * ImageWizard, guided step-by-step flow (default).
 * Steps: Source → Idea → Style → Review + Generate.
 * Reuses SourceImageSection / Field / slugifyForFile from the legacy modal.
 * ─────────────────────────────────────────────────────────────────────────── */

const ASPECTS: { id: string; label: string; icon: string }[] = [
  { id: "1:1",  label: "Square",   icon: "/icons/wizard/aspect-square.png" },
  { id: "16:9", label: "Wide",     icon: "/icons/wizard/aspect-wide.png" },
  { id: "9:16", label: "Tall",     icon: "/icons/wizard/aspect-tall.png" },
  { id: "4:3",  label: "Classic",  icon: "/icons/wizard/aspect-classic.png" },
  { id: "3:4",  label: "Portrait", icon: "/icons/wizard/aspect-portrait.png" },
];

function ImageWizard({
  projectId,
  onClose,
  ageBand,
  forcedFilename,
  seedIdea,
  seedSourceUrls,
}: {
  projectId: string;
  onClose: () => void;
  ageBand?: string;
  forcedFilename?: string;
  /** Pre-filled idea (the task's promptTemplate with the Character Sheet filled
   *  in). The student can edit it or tap ✨ to expand; empty = original blank. */
  seedIdea?: string;
  /** Remix sources pre-selected by the lesson (cta.sourceAsset), e.g. the
   *  student's hero.png so the strip keeps their likeness. Deselectable. */
  seedSourceUrls?: string[];
}) {
  const [shortDesc, setShortDesc] = useState(seedIdea ?? "");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<typeof STYLES[number]>("comic-book");
  const [aspect, setAspect] = useState("1:1");
  const [sourceUrls, setSourceUrls] = useState<string[]>(seedSourceUrls ?? []);
  const [filename, setFilename] = useState(() => forcedFilename ?? `image-${shortStamp()}.png`);
  const [filenameTouched, setFilenameTouched] = useState(!!forcedFilename);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Model auto-selects from source presence, kept simple for kids. Power
  // users can toggle the legacy modal in Settings for full model control.
  const model = sourceUrls.length > 0 ? "nano-banana-2-edit" : "nano-banana-2";

  const assets = useStore((s) => s.assets);
  const project = useStore((s) => s.projects[projectId]);
  const putAsset = useStore((s) => s.putAsset);
  const putAssets = useStore((s) => s.putAssets);
  const addAssetToProject = useStore((s) => s.addAssetToProject);
  const bumpCost = useStore((s) => s.bumpCost);
  const startGeneration = useStore((s) => s.startGeneration);
  const failGeneration = useStore((s) => s.failGeneration);
  const finishGeneration = useStore((s) => s.finishGeneration);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);

  const op = imageOpFor(model);
  const opCost = CREDIT_COST[op];

  const projectImages = (project?.assetIds ?? [])
    .map((id) => assets[id])
    .filter((a): a is LibraryAsset => !!a && a.kind === "image");

  function toggleSource(url: string) {
    setSourceUrls((prev) => prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]);
  }

  function setShortDescAndSync(v: string) {
    setShortDesc(v);
    if (!filenameTouched) {
      const slug = slugifyForFile(v);
      setFilename(slug ? `${slug}.png` : `image-${shortStamp()}.png`);
    }
  }

  async function aiExpand() {
    if (!shortDesc.trim()) return;
    setAiBusy(true);
    setErr(null);
    try {
      const r = await apiAiPrompt({ shortDesc: shortDesc.trim(), modality: "image", styleHint: style, ageBand });
      setPrompt(r.prompt);
    } catch (e: any) {
      setErr(e?.message ?? "AI prompt assist failed");
    } finally {
      setAiBusy(false);
    }
  }

  async function generate() {
    const finalPrompt = prompt.trim() || shortDesc.trim();
    if (!finalPrompt) {
      setErr("Tell us what to draw first.");
      return;
    }
    if (!spendCredits(op)) {
      setErr(`Not enough credits, this costs ${opCost}. Refresh from the 💎 pill in the top nav.`);
      return;
    }
    setBusy(true);
    setErr(null);
    const tempId = startGeneration({ projectId, filename, kind: "image" });
    onClose();
    try {
      const r = await apiGenerateImage({
        prompt: finalPrompt,
        model,
        imageUrls: sourceUrls.length > 0 ? sourceUrls : undefined,
        aspectRatio: aspect,
        projectId,
        filename,
      });
      // Every reconciled row, not only the returned one: a regeneration on the
      // teacher path REPLACES same-name rows, and any alias already cached would
      // otherwise keep its previous URL and show the old picture.
      if (r.assets?.length) putAssets(r.assets); else putAsset(r.asset);
      addAssetToProject(projectId, r.asset.id);
      bumpCost(projectId, r.costCents);
      finishGeneration(tempId);
    } catch (e: any) {
      refundCredits(op, "Image gen failed");
      failGeneration(tempId, e?.message ?? "Generation failed");
      setTimeout(() => finishGeneration(tempId), 6000);
    } finally {
      setBusy(false);
    }
  }

  const steps: WizardStep[] = [
    {
      id: "source",
      label: "Source",
      iconUrl: "/icons/wizard/step-image.png",
      subtitle: "Start blank, or remix an image you already have.",
      isValid: () => true,
      render: () => (
        <div className="space-y-4">
          <SourceImageSection
            projectId={projectId}
            projectImages={projectImages}
            selected={sourceUrls}
            onToggle={toggleSource}
            onUploaded={(asset) => {
              putAsset(asset);
              addAssetToProject(projectId, asset.id);
              toggleSource(asset.public_url);
            }}
          />
          <div
            className="rounded-lg px-3 py-2 text-[12px]"
            style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
          >
            {sourceUrls.length === 0
              ? <>💡 No source image picked, AI will draw from your idea alone. That's totally fine!</>
              : <>✨ {sourceUrls.length} source image{sourceUrls.length === 1 ? "" : "s"} picked, AI will <b>remix</b> instead of starting from scratch.</>
            }
          </div>
        </div>
      ),
    },
    {
      id: "idea",
      label: "Idea",
      iconUrl: "/icons/wizard/step-idea.png",
      subtitle: "Type a short idea, Concy will turn it into a full prompt.",
      isValid: () => shortDesc.trim().length > 0 || prompt.trim().length > 0,
      render: () => (
        <div className="space-y-4">
          <Field label="Your short idea" hint="Just the rough idea, a few words is enough.">
            <textarea
              value={shortDesc}
              onChange={(e) => setShortDescAndSync(e.target.value)}
              placeholder={sourceUrls.length > 0 ? "e.g. turn me into a superhero in space" : "e.g. a superhero version of me in space"}
              className="w-full rounded-lg px-3 py-2.5 text-[14px] outline-none min-h-20"
              style={{
                backgroundColor: "var(--ctp-base)",
                color: "var(--ctp-text)",
                border: "1px solid var(--ctp-surface0)",
              }}
            />
          </Field>
          <button
            onClick={aiExpand}
            disabled={aiBusy || !shortDesc.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-extrabold transition-colors disabled:opacity-50"
            style={{ backgroundColor: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" /></svg>
            {aiBusy ? "Thinking…" : prompt ? "Re-expand with AI" : "✨ Have Concy expand it"}
          </button>
          {prompt && (
            <Field label="Concy's expanded prompt" hint="You'll be able to edit this on the next step.">
              <div
                className="rounded-lg px-3 py-2.5 text-[13px] leading-relaxed"
                style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-text)", maxHeight: 160, overflowY: "auto" }}
              >
                {prompt}
              </div>
            </Field>
          )}
        </div>
      ),
    },
    {
      id: "style",
      label: "Style",
      iconUrl: "/icons/wizard/step-style.png",
      subtitle: "Pick the vibe and shape.",
      isValid: () => true,
      render: () => (
        <div className="space-y-5">
          <Field label="Art style">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STYLES.map((s) => {
                const active = style === s;
                return (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className="px-3 py-2.5 rounded-lg text-[12px] font-extrabold capitalize transition-all press-bounce"
                    style={{
                      backgroundColor: active ? "var(--ctp-mauve)" : "var(--ctp-base)",
                      color: active ? "var(--ctp-crust)" : "var(--ctp-text)",
                      border: `1.5px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                    }}
                  >
                    {s.replace(/-/g, " ")}
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label="Shape (aspect ratio)">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ASPECTS.map((a) => {
                const active = aspect === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setAspect(a.id)}
                    className="px-3 py-3 rounded-lg text-[12px] font-extrabold transition-all press-bounce flex flex-col items-center gap-1"
                    style={{
                      backgroundColor: active ? "var(--ctp-mauve)" : "var(--ctp-base)",
                      color: active ? "var(--ctp-crust)" : "var(--ctp-text)",
                      border: `1.5px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                    }}
                  >
                    <img src={a.icon} alt="" className="w-10 h-10" aria-hidden />
                    <span>{a.label}</span>
                    <span className="text-[9px] opacity-70 font-mono">{a.id}</span>
                  </button>
                );
              })}
            </div>
          </Field>
        </div>
      ),
    },
    {
      id: "review",
      label: "Review",
      iconUrl: "/icons/wizard/step-review.png",
      subtitle: "Last look, tweak and ship.",
      isValid: () => (prompt.trim().length > 0 || shortDesc.trim().length > 0),
      render: () => {
        const effectivePrompt = prompt || shortDesc;
        return (
          <div className="space-y-4">
            <Field label="Prompt that will be sent" hint="Edit anything before you hit Generate.">
              <textarea
                value={effectivePrompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-lg px-3 py-2.5 text-[13px] font-mono leading-relaxed outline-none min-h-32"
                style={{
                  backgroundColor: "var(--ctp-base)",
                  color: "var(--ctp-text)",
                  border: "1px solid var(--ctp-surface0)",
                }}
              />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Style"><Pill>{style}</Pill></Field>
              <Field label="Shape"><Pill>{aspect}</Pill></Field>
              <Field label="Model">
                <Pill subtle>{sourceUrls.length > 0 ? "remix" : "fresh"}</Pill>
              </Field>
            </div>
            <Field label="Filename" hint="Name the file you'll see in your Assets folder.">
              <input
                value={filename}
                onChange={(e) => { setFilename(e.target.value); setFilenameTouched(true); }}
                className="w-full rounded-lg px-3 py-2 text-[13px] font-mono outline-none"
                style={{
                  backgroundColor: "var(--ctp-base)",
                  color: "var(--ctp-text)",
                  border: "1px solid var(--ctp-surface0)",
                }}
              />
            </Field>
          </div>
        );
      },
    },
  ];

  return (
    <Wizard
      title={sourceUrls.length > 0 ? "Remix an image" : "Generate an image"}
      steps={steps}
      onSubmit={generate}
      submitLabel={sourceUrls.length > 0 ? "Remix" : "Generate"}
      submitCost={opCost}
      busy={busy}
      error={err}
      onClose={onClose}
      size="lg"
    />
  );
}

function Pill({ children, subtle }: { children: React.ReactNode; subtle?: boolean }) {
  return (
    <span
      className="inline-flex items-center px-3 py-1.5 rounded-full text-[12px] font-extrabold capitalize"
      style={{
        background: subtle ? "var(--ctp-surface0)" : "var(--ctp-mauve)",
        color: subtle ? "var(--ctp-text)" : "var(--ctp-crust)",
      }}
    >
      {String(children).replace(/-/g, " ")}
    </span>
  );
}
