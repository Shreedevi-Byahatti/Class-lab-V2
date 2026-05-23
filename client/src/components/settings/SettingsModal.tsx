import { useEffect, useState } from "react";
import { Modal } from "../shared/Modal";
import {
  apiDeleteKey,
  apiGetMe,
  apiSaveKey,
  KeyProvider,
  SettingsMe,
} from "@/lib/api";

type Row = {
  provider: KeyProvider;
  label: string;
  blurb: string;
  signupUrl: string;
};

const ROWS: Row[] = [
  {
    provider: "fal",
    label: "fal.ai key",
    blurb: "Used for ➕ Image (Nano Banana) and 🎬 Video (Kling / Veo / WAN / Minimax).",
    signupUrl: "https://fal.ai/dashboard/keys",
  },
  {
    provider: "openai",
    label: "OpenAI key",
    blurb: "Used for ➕ Image (GPT Image 1) and all ✨ AI assists (prompt-write, code-gen, error-explain, chatbot).",
    signupUrl: "https://platform.openai.com/api-keys",
  },
];

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [me, setMe] = useState<SettingsMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setErr(null);
    try {
      setMe(await apiGetMe());
    } catch (e: any) {
      setErr(e?.message ?? "failed to load settings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <Modal title="⚙ Settings" onClose={onClose} size="lg">
      {loading && <div className="text-sm text-muted">Loading…</div>}
      {err && <div className="text-danger text-sm mb-3">{err}</div>}
      {me && (
        <div className="space-y-5">
          <div className="text-sm text-muted">
            Signed in as <span className="text-text">{me.email}</span> · role: {me.role}
          </div>

          <div className="text-xs text-muted leading-relaxed">
            Your keys are stored server-side, per-user, and never sent back to the browser. If you
            don't set a key here, the platform falls back to the server-level default (if one is
            configured by an admin). Setting your own key gives you your own billing + rate limits.
          </div>

          {ROWS.map((row) => (
            <KeyRow
              key={row.provider}
              row={row}
              present={row.provider === "fal" ? me.hasFalKey : me.hasOpenAIKey}
              onChanged={refresh}
            />
          ))}
        </div>
      )}
    </Modal>
  );
}

function KeyRow({
  row,
  present,
  onChanged,
}: {
  row: Row;
  present: boolean;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    if (!value.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      await apiSaveKey(row.provider, value.trim());
      setValue("");
      setEditing(false);
      onChanged();
    } catch (e: any) {
      setErr(e?.message ?? "save failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(`Remove your ${row.label}? The platform will fall back to the server default.`)) {
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await apiDeleteKey(row.provider);
      onChanged();
    } catch (e: any) {
      setErr(e?.message ?? "delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-md border border-edge p-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-medium">
            {row.label}{" "}
            {present ? (
              <span className="ml-1 text-success text-xs">● set</span>
            ) : (
              <span className="ml-1 text-muted text-xs">○ not set (using server default)</span>
            )}
          </div>
          <div className="text-xs text-muted mt-0.5">{row.blurb}</div>
        </div>
        <div className="flex gap-2">
          {present && !editing && (
            <button className="btn-ghost text-xs" onClick={remove} disabled={busy}>
              Remove
            </button>
          )}
          {!editing && (
            <button className="btn-ghost text-xs" onClick={() => setEditing(true)} disabled={busy}>
              {present ? "Replace" : "Add"}
            </button>
          )}
        </div>
      </div>
      {editing && (
        <div className="mt-3 space-y-2">
          <input
            type="password"
            autoFocus
            placeholder="Paste key here"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="input w-full text-sm font-mono"
          />
          {err && <div className="text-danger text-xs">{err}</div>}
          <div className="flex items-center justify-between">
            <a
              href={row.signupUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-muted underline"
            >
              Get a key →
            </a>
            <div className="flex gap-2">
              <button
                className="btn-ghost text-xs"
                onClick={() => {
                  setEditing(false);
                  setValue("");
                  setErr(null);
                }}
                disabled={busy}
              >
                Cancel
              </button>
              <button className="btn-primary text-xs" onClick={save} disabled={busy || !value.trim()}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
