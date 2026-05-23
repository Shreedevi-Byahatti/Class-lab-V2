import { useEffect, useState } from "react";
import {
  apiDeleteKey,
  apiGetMe,
  apiSaveKey,
  KeyProvider,
  SettingsMe,
} from "@/lib/api";

type Section = {
  provider: KeyProvider;
  title: string;
  blurb: React.ReactNode;
  placeholder: string;
  configuredMask: string;
};

const SECTIONS: Section[] = [
  {
    provider: "openai",
    title: "OpenAI API Key",
    blurb: (
      <>
        Used for{" "}
        <span className="text-dt-secondary">➕ Image (GPT Image 1)</span> and all{" "}
        <span className="text-dt-secondary">✨ AI assists</span> (prompt-write, code-gen,
        error-explain, chatbot). Get a key at{" "}
        <a
          href="https://platform.openai.com/api-keys"
          target="_blank"
          rel="noreferrer"
          className="text-brand-400 hover:text-brand-300"
        >
          platform.openai.com/api-keys
        </a>
        .
      </>
    ),
    placeholder: "sk-proj-...",
    configuredMask: "sk-...configured",
  },
  {
    provider: "fal",
    title: "Fal.ai API Key",
    blurb: (
      <>
        Used for{" "}
        <span className="text-dt-secondary">➕ Image (Nano Banana 2)</span> and{" "}
        <span className="text-dt-secondary">🎬 Video (Kling, Veo, WAN, Minimax)</span>. Get a
        key at{" "}
        <a
          href="https://fal.ai/dashboard/keys"
          target="_blank"
          rel="noreferrer"
          className="text-brand-400 hover:text-brand-300"
        >
          fal.ai/dashboard/keys
        </a>
        .
      </>
    ),
    placeholder: "key-id:secret",
    configuredMask: "fal-...configured",
  },
];

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [me, setMe] = useState<SettingsMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [topError, setTopError] = useState<string | null>(null);
  const [topSuccess, setTopSuccess] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setTopError(null);
    try {
      setMe(await apiGetMe());
    } catch (e: any) {
      setTopError(e?.message ?? "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  function flash(kind: "ok" | "err", msg: string) {
    if (kind === "ok") {
      setTopSuccess(msg);
      setTopError(null);
    } else {
      setTopError(msg);
      setTopSuccess(null);
    }
    setTimeout(() => {
      setTopSuccess(null);
      setTopError(null);
    }, 3000);
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-surface-100/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-elevated w-full max-w-md mx-4 p-6 max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 id="settings-title" className="text-lg font-semibold text-dt-primary">
            Settings
          </h2>
          <button
            onClick={onClose}
            className="text-dt-muted hover:text-dt-primary hover:bg-white/[0.06] rounded-lg p-1 transition-colors"
            aria-label="Close settings"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {loading && <p className="text-sm text-dt-tertiary">Loading…</p>}

        {me && (
          <>
            {/* User info */}
            <div className="mb-6">
              <p className="text-sm text-dt-tertiary">Signed in as</p>
              <p className="font-medium text-dt-primary">{me.email}</p>
              {me.role !== "user" && (
                <span className="inline-block mt-1 px-2 py-0.5 bg-brand-500/10 text-brand-400 text-xs font-medium rounded-full capitalize">
                  {me.role}
                </span>
              )}
            </div>

            <p className="text-xs text-dt-tertiary mb-6 leading-relaxed">
              Your keys are stored server-side, per-user, and never exposed to the browser.
              If you don't set a key here, ClassLab falls back to the server-level default
              configured by an admin. Setting your own gives you your own billing + rate
              limits.
            </p>

            {SECTIONS.map((section) => (
              <KeySection
                key={section.provider}
                section={section}
                present={section.provider === "fal" ? me.hasFalKey : me.hasOpenAIKey}
                onSaved={() => {
                  refresh();
                  flash("ok", `${section.title} saved.`);
                }}
                onRemoved={() => {
                  refresh();
                  flash("ok", `${section.title} removed.`);
                }}
                onError={(msg) => flash("err", msg)}
              />
            ))}
          </>
        )}

        {topError && <p className="mt-4 text-sm text-red-400">{topError}</p>}
        {topSuccess && <p className="mt-4 text-sm text-emerald-400">{topSuccess}</p>}
      </div>
    </div>
  );
}

function KeySection({
  section,
  present,
  onSaved,
  onRemoved,
  onError,
}: {
  section: Section;
  present: boolean;
  onSaved: () => void;
  onRemoved: () => void;
  onError: (msg: string) => void;
}) {
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  async function save() {
    if (!value.trim()) {
      onError("Please paste a key.");
      return;
    }
    setSaving(true);
    try {
      await apiSaveKey(section.provider, value.trim());
      setValue("");
      onSaved();
    } catch (e: any) {
      onError(e?.message ?? "Failed to save key");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setRemoving(true);
    try {
      await apiDeleteKey(section.provider);
      onRemoved();
    } catch (e: any) {
      onError(e?.message ?? "Failed to remove key");
    } finally {
      setRemoving(false);
    }
  }

  const id = `key-${section.provider}`;

  return (
    <div className="border-t border-white/[0.08] pt-6 mt-6 first:mt-0">
      <h3 className="text-sm font-semibold text-dt-primary mb-1">{section.title}</h3>
      <p className="text-xs text-dt-tertiary mb-4 leading-relaxed">{section.blurb}</p>

      {present ? (
        <div className="flex items-center justify-between bg-surface-50 rounded-lg px-4 py-3">
          <div>
            <span className="text-sm text-dt-primary font-mono">{section.configuredMask}</span>
            <span className="ml-2 text-xs text-emerald-400">Active</span>
          </div>
          <button
            onClick={remove}
            disabled={removing}
            className="text-sm text-red-400 hover:text-red-300 font-medium disabled:opacity-50"
          >
            {removing ? "Removing…" : "Remove"}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <label htmlFor={id} className="sr-only">{section.title}</label>
          <input
            id={id}
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={section.placeholder}
            className="w-full px-3 py-2 bg-surface-200 border border-white/[0.08] rounded-lg text-sm text-dt-primary placeholder:text-dt-muted focus:ring-2 focus:ring-brand-500/30 focus:border-brand-400"
          />
          <button
            onClick={save}
            disabled={saving || !value}
            className="w-full px-4 py-2 bg-brand-600 text-white rounded-full text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving…" : `Save ${section.title}`}
          </button>
        </div>
      )}
    </div>
  );
}
