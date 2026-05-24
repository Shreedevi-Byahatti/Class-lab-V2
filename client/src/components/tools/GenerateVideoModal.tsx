import { useState } from "react";
import { Modal } from "../shared/Modal";
import { apiSubmitVideo, apiPollVideo } from "@/lib/api";
import { CREDIT_COST, videoOpFor } from "@/lib/credits";
import { useStore } from "@/store";

const MODELS = [
  { id: "veo-3.1-fast",     label: "fal · Veo 3.1 Fast ($0.30, ~30s)" },
  { id: "kling-3.0",        label: "fal · Kling 3.0 ($0.50, ~60s)" },
  { id: "kling-2.6-pro",    label: "fal · Kling 2.6 Pro ($0.80, ~90s)" },
  { id: "veo-3.1",          label: "fal · Veo 3.1 ($0.60, ~90s)" },
  { id: "wan-2.2",          label: "fal · WAN 2.2 ($0.40, ~60s)" },
  { id: "minimax-standard", label: "fal · Minimax Standard ($0.35)" },
  { id: "minimax-pro",      label: "fal · Minimax Pro ($0.70)" },
];

export function GenerateVideoModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [imageUrl, setImageUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(5);
  const [model, setModel] = useState(MODELS[0].id);
  const [filename, setFilename] = useState("video.mp4");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);

  const assets = useStore((s) => s.assets);
  const project = useStore((s) => s.projects[projectId]);
  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);
  const bumpCost = useStore((s) => s.bumpCost);
  const canAfford = useStore((s) => s.canAfford);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);

  const op = videoOpFor(model, duration);
  const opCost = CREDIT_COST[op];

  const projectImages = (project?.assetIds ?? [])
    .map((id) => assets[id])
    .filter((a) => a && a.kind === "image");

  async function generate() {
    if (!imageUrl) { setErr("Pick a source image (videos here are image→video)."); return; }
    if (!prompt.trim()) { setErr("Describe the motion you want."); return; }
    if (!spendCredits(op)) {
      setErr(`Not enough credits — this costs ${opCost}. Refresh from the 💎 pill in the top nav.`);
      return;
    }
    setBusy(true);
    setErr(null);
    setStatus("submitting…");
    try {
      const sub = await apiSubmitVideo({ prompt, imageUrl, duration, model });
      setStatus(`queued (${sub.requestId.slice(0, 8)}…)`);
      for (let i = 0; i < 120; i++) {
        await new Promise((r) => setTimeout(r, 5000));
        const p = await apiPollVideo({ requestId: sub.requestId, model: sub.model, projectId, filename });
        if ("status" in p) {
          if (p.status === "queued" || p.status === "processing") { setStatus(p.status); continue; }
          if (p.status === "error") throw new Error("error" in p ? p.error : "video failed");
          if (p.status === "complete" && "asset" in p) {
            putAsset(p.asset);
            addAssetToProject(projectId, p.asset.id);
            bumpCost(projectId, sub.costCents);
            onClose();
            return;
          }
        }
      }
      throw new Error("polling timeout — video may still finish; check Library later");
    } catch (e: any) {
      refundCredits(op, "Video gen failed");
      setErr(e?.message ?? "video failed");
    } finally {
      setBusy(false);
      setStatus("");
    }
  }

  return (
    <Modal
      title="Generate Video"
      onClose={onClose}
      size="lg"
      footer={
        <>
          {status && <span className="text-[12px] mr-auto" style={{ color: "var(--ctp-subtext0)" }}>⏳ {status}</span>}
          {err && <span className="text-[12px] mr-auto" style={{ color: "var(--ctp-red)" }}>{err}</span>}
          {!status && !err && (
            <span className="text-[11px] mr-auto" style={{ color: canAfford(op) ? "var(--ctp-subtext0)" : "var(--snap-pink)" }}>
              💎 Costs {opCost} credits
            </span>
          )}
          <button className="btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button
            className="btn-primary"
            onClick={generate}
            disabled={busy || !canAfford(op)}
            title={!canAfford(op) ? `Need ${opCost} credits` : undefined}
          >
            {busy ? "Rendering…" : "Generate (1-3 min)"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Source image" hint="Videos here are image → video">
          {projectImages.length === 0 ? (
            <div
              className="rounded px-3 py-3 text-[12px]"
              style={{ backgroundColor: "var(--ctp-crust)", color: "var(--ctp-subtext0)" }}
            >
              Generate or upload an image first — videos need a starting frame.
            </div>
          ) : (
            <select className="input" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}>
              <option value="">— pick an image —</option>
              {projectImages.map((a) => (
                <option key={a.id} value={a.public_url}>{a.filename}</option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Motion / scene prompt">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. The hero rises into the sky, cape flapping, camera pulls back"
            className="w-full rounded px-3 py-2 text-[13px] outline-none min-h-20"
            style={{
              backgroundColor: "var(--ctp-crust)",
              color: "var(--ctp-text)",
              border: "1px solid var(--ctp-surface0)",
            }}
          />
        </Field>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Model">
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
              {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="Duration (s)">
            <input type="number" min={2} max={10} className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
          </Field>
          <Field label="Filename">
            <input className="input" value={filename} onChange={(e) => setFilename(e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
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
