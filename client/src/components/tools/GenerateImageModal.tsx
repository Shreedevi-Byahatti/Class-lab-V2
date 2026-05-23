import { useState } from "react";
import { Modal } from "../shared/Modal";
import { apiAiPrompt, apiGenerateImage } from "@/lib/api";
import { useStore } from "@/store";

const STYLES = ["comic-book", "anime", "pixar", "watercolour", "noir"] as const;
const MODELS = [
  { id: "nano-banana-2",      label: "fal · Nano Banana 2 (default, $0.04)" },
  { id: "nano-banana-2-edit", label: "fal · Nano Banana 2 Edit (image→image)" },
  { id: "gpt-image-1",        label: "OpenAI · gpt-image-1 ($0.02)" },
];

export function GenerateImageModal({
  projectId,
  onClose,
}: {
  projectId: string;
  onClose: () => void;
}) {
  const [shortDesc, setShortDesc] = useState("");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<typeof STYLES[number]>("comic-book");
  const [model, setModel] = useState(MODELS[0].id);
  const [filename, setFilename] = useState("image.png");
  const [aspect, setAspect] = useState("1:1");
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const putAsset = useStore((s) => s.putAsset);
  const addAssetToProject = useStore((s) => s.addAssetToProject);
  const bumpCost = useStore((s) => s.bumpCost);

  async function aiExpand() {
    if (!shortDesc.trim()) return;
    setAiBusy(true);
    setErr(null);
    try {
      const r = await apiAiPrompt({ shortDesc: shortDesc.trim(), modality: "image", styleHint: style });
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
    setBusy(true);
    setErr(null);
    try {
      const r = await apiGenerateImage({
        prompt: prompt.trim(),
        model,
        aspectRatio: aspect,
        projectId,
        filename,
      });
      putAsset(r.asset);
      addAssetToProject(projectId, r.asset.id);
      bumpCost(projectId, r.costCents);
      onClose();
    } catch (e: any) {
      setErr(e?.message ?? "Generation failed");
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
          <button className="btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn-primary" onClick={generate} disabled={busy || !prompt.trim()}>
            {busy ? "Generating…" : "Generate"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Short idea" hint="Let AI expand it into a full prompt">
          <div className="flex items-center gap-2 px-3 py-2 rounded" style={{ backgroundColor: "var(--ctp-crust)" }}>
            <input
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="e.g. a superhero version of me in space"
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

        <Field label="Detailed prompt" hint="Sent to the model — edit as needed">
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
            <input className="input" value={filename} onChange={(e) => setFilename(e.target.value)} />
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
