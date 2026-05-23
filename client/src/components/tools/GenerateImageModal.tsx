import { useState } from "react";
import { Modal } from "../shared/Modal";
import { apiAiPrompt, apiGenerateImage } from "@/lib/api";
import { useStore } from "@/store";

const STYLES = ["comic-book", "anime", "pixar", "watercolour", "noir"] as const;
const MODELS = [
  { id: "nano-banana-2", label: "fal · Nano Banana 2 (default, $0.04)" },
  { id: "nano-banana-2-edit", label: "fal · Nano Banana 2 Edit (image→image)" },
  { id: "gpt-image-1", label: "OpenAI · gpt-image-1 ($0.02)" },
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
    <Modal title="➕ Generate Image" onClose={onClose} size="lg">
      <div className="space-y-4">
        {/* Short description + ✨ AI assist */}
        <div>
          <div className="label mb-1.5">What do you want? (short idea — let AI expand it)</div>
          <div className="flex gap-2">
            <input
              className="input"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="e.g. a superhero version of me in space"
            />
            <button
              className="btn-ghost border border-accent text-accent2 whitespace-nowrap"
              onClick={aiExpand}
              disabled={aiBusy || !shortDesc.trim()}
            >
              {aiBusy ? "…" : "✨ Write prompt with AI"}
            </button>
          </div>
        </div>

        {/* Detailed prompt (editable) */}
        <div>
          <div className="label mb-1.5">Detailed prompt (edit as needed)</div>
          <textarea
            className="input min-h-24 font-mono text-xs"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="The detailed prompt sent to the AI…"
          />
        </div>

        {/* Style chips */}
        <div>
          <div className="label mb-1.5">Style hint</div>
          <div className="flex gap-1.5 flex-wrap">
            {STYLES.map((s) => (
              <button
                key={s}
                onClick={() => setStyle(s)}
                className={`px-2.5 py-1 rounded-full text-xs border ${
                  style === s ? "border-accent text-accent2 bg-accent/10" : "border-edge text-muted"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Model + filename + aspect */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="label mb-1.5">Model</div>
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="label mb-1.5">Filename</div>
            <input className="input" value={filename} onChange={(e) => setFilename(e.target.value)} />
          </div>
          <div>
            <div className="label mb-1.5">Aspect</div>
            <select className="input" value={aspect} onChange={(e) => setAspect(e.target.value)}>
              <option value="1:1">1:1 (square)</option>
              <option value="16:9">16:9</option>
              <option value="9:16">9:16</option>
              <option value="4:3">4:3</option>
              <option value="3:4">3:4</option>
            </select>
          </div>
        </div>

        {err && <div className="text-danger text-sm">{err}</div>}

        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn-primary" onClick={generate} disabled={busy || !prompt.trim()}>
            {busy ? "Generating…" : "Generate"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
