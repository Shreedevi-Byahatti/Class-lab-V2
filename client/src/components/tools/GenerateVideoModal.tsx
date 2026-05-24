import { useState } from "react";
import { Modal } from "../shared/Modal";
import { Wizard, WizardStep } from "../shared/Wizard";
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

/**
 * Picks wizard (default) or legacy single-page modal based on
 * profile.useLegacyGenerate (toggleable in Settings).
 */
export function GenerateVideoModal(props: { projectId: string; onClose: () => void }) {
  const useLegacy = useStore((s) => !!s.profile.useLegacyGenerate);
  return useLegacy ? <LegacyGenerateVideoModal {...props} /> : <VideoWizard {...props} />;
}

function LegacyGenerateVideoModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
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

/* ─────────────────────────────────────────────────────────────────────────────
 * VideoWizard — guided step-by-step flow (default).
 * Steps: Source image → Motion prompt → Length → Review + Generate.
 * Model auto-selects the cheapest fast option (veo-3.1-fast); power users
 * pick the legacy modal in Settings to choose a different model.
 * ─────────────────────────────────────────────────────────────────────────── */

function VideoWizard({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [imageUrl, setImageUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(5);
  const [model] = useState(MODELS[0].id);   // default to Veo 3.1 Fast for the kid flow
  const [filename, setFilename] = useState(() => `video-${Date.now().toString().slice(-6)}.mp4`);
  const [filenameTouched, setFilenameTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);

  const assets = useStore((s) => s.assets);
  const project = useStore((s) => s.projects[projectId]);
  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);
  const bumpCost = useStore((s) => s.bumpCost);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);

  const op = videoOpFor(model, duration);
  const opCost = CREDIT_COST[op];

  const projectImages = (project?.assetIds ?? [])
    .map((id) => assets[id])
    .filter((a) => a && a.kind === "image");

  async function generate() {
    if (!imageUrl) { setErr("Pick a source image first."); return; }
    if (!prompt.trim()) { setErr("Describe what you want to happen."); return; }
    if (!spendCredits(op)) {
      setErr(`Not enough credits — this costs ${opCost}. Refresh from the 💎 pill.`);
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

  const steps: WizardStep[] = [
    {
      id: "source",
      label: "Image",
      iconUrl: "/icons/wizard/step-image.png",
      subtitle: "Pick the first frame — videos start from a still image.",
      isValid: () => !!imageUrl,
      render: () => (
        <div className="space-y-3">
          {projectImages.length === 0 ? (
            <div
              className="rounded-lg px-4 py-6 text-center"
              style={{ background: "var(--ctp-base)", border: "1px dashed var(--ctp-surface1)", color: "var(--ctp-subtext0)" }}
            >
              <div className="text-3xl mb-2">🖼️</div>
              <p className="text-[13px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
                No images in this project yet
              </p>
              <p className="text-[12px]">Generate or upload an image first — videos need a starting frame.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {projectImages.map((a) => {
                const active = imageUrl === a.public_url;
                return (
                  <button
                    key={a.id}
                    onClick={() => setImageUrl(a.public_url)}
                    className="relative rounded-lg overflow-hidden press-bounce transition-all"
                    style={{
                      border: `2px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                      boxShadow: active ? "0 0 0 3px rgba(203,166,247,0.25)" : "none",
                    }}
                  >
                    <img src={a.public_url} alt={a.filename} className="w-full aspect-square object-cover" />
                    {active && (
                      <span
                        className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold"
                        style={{ background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
                      >✓</span>
                    )}
                    <span
                      className="absolute bottom-0 left-0 right-0 px-1.5 py-0.5 text-[10px] font-mono truncate"
                      style={{ background: "rgba(10,10,20,0.7)", color: "var(--ctp-subtext1)" }}
                    >{a.filename}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      id: "motion",
      label: "Action",
      iconUrl: "/icons/wizard/step-action.png",
      subtitle: "Tell the AI what should happen on screen.",
      isValid: () => prompt.trim().length > 0,
      render: () => (
        <Field label="What's the motion?" hint="Verbs help — e.g. 'rises into the sky', 'turns to face the camera', 'rain falls behind them'.">
          <textarea
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (!filenameTouched) {
                const slug = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
                setFilename(slug ? `${slug}.mp4` : `video-${Date.now().toString().slice(-6)}.mp4`);
              }
            }}
            placeholder="e.g. The hero rises into the sky, cape flapping, camera pulls back"
            className="w-full rounded-lg px-3 py-2.5 text-[14px] outline-none min-h-28"
            style={{
              backgroundColor: "var(--ctp-base)",
              color: "var(--ctp-text)",
              border: "1px solid var(--ctp-surface0)",
            }}
          />
        </Field>
      ),
    },
    {
      id: "length",
      label: "Length",
      iconUrl: "/icons/wizard/step-length.png",
      subtitle: "How long should the clip be?",
      isValid: () => duration >= 2 && duration <= 10,
      render: () => (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[3, 5, 8].map((sec) => {
              const active = duration === sec;
              const label = sec === 3 ? "Short" : sec === 5 ? "Standard" : "Long";
              const icon = sec === 3 ? "length-short.png" : sec === 5 ? "length-standard.png" : "length-long.png";
              return (
                <button
                  key={sec}
                  onClick={() => setDuration(sec)}
                  className="px-3 py-4 rounded-xl text-[13px] font-extrabold press-bounce transition-all flex flex-col items-center gap-1.5"
                  style={{
                    background: active ? "var(--ctp-mauve)" : "var(--ctp-base)",
                    color: active ? "var(--ctp-crust)" : "var(--ctp-text)",
                    border: `1.5px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                  }}
                >
                  <img src={`/icons/wizard/${icon}`} alt="" className="w-12 h-12" aria-hidden />
                  <span>{label}</span>
                  <span className="text-[10px] opacity-80">{sec}s</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11.5px]" style={{ color: "var(--ctp-overlay1)" }}>
            Longer clips cost the same on Veo 3.1 Fast, but they take a little more time to render.
          </p>
        </div>
      ),
    },
    {
      id: "review",
      label: "Review",
      iconUrl: "/icons/wizard/step-review.png",
      subtitle: status ? `⏳ ${status}` : "Last look before it heads off to render.",
      isValid: () => !!imageUrl && prompt.trim().length > 0,
      render: () => (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="First frame">
              {imageUrl ? (
                <img src={imageUrl} alt="source" className="w-full rounded-lg object-cover aspect-video" style={{ border: "1px solid var(--ctp-surface0)" }} />
              ) : (
                <span className="text-[12px]" style={{ color: "var(--ctp-red)" }}>No image picked.</span>
              )}
            </Field>
            <div className="space-y-3">
              <Field label="Length"><span className="text-[14px] font-extrabold" style={{ color: "var(--ctp-text)" }}>{duration}s</span></Field>
              <Field label="Model"><span className="text-[12px] font-mono" style={{ color: "var(--ctp-subtext1)" }}>{model}</span></Field>
              <Field label="Filename">
                <input
                  value={filename}
                  onChange={(e) => { setFilename(e.target.value); setFilenameTouched(true); }}
                  className="w-full rounded-lg px-3 py-1.5 text-[12px] font-mono outline-none"
                  style={{
                    backgroundColor: "var(--ctp-base)",
                    color: "var(--ctp-text)",
                    border: "1px solid var(--ctp-surface0)",
                  }}
                />
              </Field>
            </div>
          </div>
          <Field label="Motion prompt" hint="Tweak if you'd like — this is sent to the AI.">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-[13px] outline-none min-h-20"
              style={{
                backgroundColor: "var(--ctp-base)",
                color: "var(--ctp-text)",
                border: "1px solid var(--ctp-surface0)",
              }}
            />
          </Field>
        </div>
      ),
    },
  ];

  return (
    <Wizard
      title="Make a video"
      steps={steps}
      onSubmit={generate}
      submitLabel="Render (1–3 min)"
      submitCost={opCost}
      busy={busy}
      error={err}
      onClose={onClose}
      size="lg"
    />
  );
}
