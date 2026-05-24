import { useEffect, useState } from "react";
import { Modal } from "../shared/Modal";
import {
  apiDeleteKey,
  apiGetMe,
  apiSaveKey,
  KeyProvider,
  SettingsMe,
} from "@/lib/api";
import { useStore } from "@/store";

type Row = {
  provider: KeyProvider;
  label: string;
  emoji: string;
  blurb: string;
  signupUrl: string;
  signupLabel: string;
};

const ROWS: Row[] = [
  {
    provider: "openai",
    label: "OpenAI",
    emoji: "🤖",
    blurb: "Used for ➕ Image (GPT Image 1) and all ✨ AI assists (prompt-write, code-gen, error-explain, chatbot).",
    signupUrl: "https://platform.openai.com/api-keys",
    signupLabel: "platform.openai.com",
  },
  {
    provider: "fal",
    label: "fal.ai",
    emoji: "🍌",
    blurb: "Used for ➕ Image (Nano Banana) and 🎬 Video (Kling / Veo / WAN / Minimax).",
    signupUrl: "https://fal.ai/dashboard/keys",
    signupLabel: "fal.ai/dashboard/keys",
  },
];

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [me, setMe] = useState<SettingsMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [topErr, setTopErr] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setTopErr(null);
    try {
      setMe(await apiGetMe());
    } catch (e: any) {
      setTopErr(e?.message ?? "failed to load settings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <Modal title="Settings" onClose={onClose} size="lg">
      <div className="space-y-5">
        {/* Theme picker — always rendered (works without an API call). */}
        <ThemePicker />

        {/* Behavior toggles */}
        <BehaviorToggles />

        {loading && (
          <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>Loading account…</div>
        )}
        {topErr && (
          <div className="text-[13px]" style={{ color: "var(--ctp-red)" }}>{topErr}</div>
        )}
      </div>

      {me && (
        <div className="space-y-5 mt-5">
          {/* Profile header */}
          <div
            className="rounded-lg p-4 flex items-center gap-3"
            style={{ backgroundColor: "var(--ctp-base)" }}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))",
                color: "var(--ctp-crust)",
              }}
            >
              <span className="text-lg font-bold">{me.email[0]?.toUpperCase() ?? "?"}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
                {me.email}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                {me.role !== "user" && (
                  <span
                    className="text-[10px] uppercase tracking-wide font-bold px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}
                  >
                    {me.role}
                  </span>
                )}
                <span className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>
                  ID: {me.userId.slice(0, 8)}…
                </span>
              </div>
            </div>
          </div>

          {/* Section header */}
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wide mb-1" style={{ color: "var(--ctp-subtext0)" }}>
              API keys
            </div>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--ctp-overlay1)" }}>
              Stored server-side, per-user, never exposed to the browser. If unset, the platform falls back to the server-level default (admin-configured). Setting your own gives you your own billing + rate limits.
            </p>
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
    if (!confirm(`Remove your ${row.label} key? The platform will fall back to the server default.`)) return;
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
    <div
      className="rounded-lg p-4"
      style={{ backgroundColor: "var(--ctp-base)" }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0"
          style={{ backgroundColor: "var(--ctp-surface0)" }}
        >
          {row.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold" style={{ color: "var(--ctp-text)" }}>
              {row.label}
            </span>
            <StatusBadge present={present} />
          </div>
          <p className="text-[12px] mt-1 leading-relaxed" style={{ color: "var(--ctp-subtext0)" }}>
            {row.blurb}
          </p>
          <a
            href={row.signupUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[11px] font-medium inline-block mt-1.5 hover:underline"
            style={{ color: "var(--ctp-blue)" }}
          >
            Get a key from {row.signupLabel} →
          </a>
        </div>
        <div className="shrink-0">
          {!editing && present && (
            <button
              onClick={remove}
              disabled={busy}
              className="text-[12px] font-medium px-3 py-1.5 rounded transition-colors disabled:opacity-50"
              style={{ color: "var(--ctp-red)" }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(243,139,168,0.1)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
            >
              {busy ? "…" : "Remove"}
            </button>
          )}
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              disabled={busy}
              className="text-[12px] font-semibold px-3 py-1.5 rounded transition-colors ml-1"
              style={{
                backgroundColor: present ? "var(--ctp-surface0)" : "var(--ctp-mauve)",
                color: present ? "var(--ctp-text)" : "var(--ctp-crust)",
              }}
            >
              {present ? "Replace" : "Add key"}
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
            className="input font-mono text-[13px]"
          />
          {err && <div className="text-[12px]" style={{ color: "var(--ctp-red)" }}>{err}</div>}
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => { setEditing(false); setValue(""); setErr(null); }}
              disabled={busy}
              className="btn-ghost text-[12px]"
            >
              Cancel
            </button>
            <button
              onClick={save}
              disabled={busy || !value.trim()}
              className="btn-primary text-[12px]"
            >
              {busy ? "Saving…" : "Save key"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BehaviorToggles() {
  const useLegacy = useStore((s) => !!s.profile.useLegacyPopups);
  const setUseLegacy = useStore((s) => s.setUseLegacyPopups);
  const useLegacyGen = useStore((s) => !!s.profile.useLegacyGenerate);
  const setUseLegacyGen = useStore((s) => s.setUseLegacyGenerate);
  return (
    <div>
      <div className="text-[12px] font-bold uppercase tracking-wide mb-2" style={{ color: "var(--ctp-subtext0)" }}>
        Behavior
      </div>
      <div className="space-y-2">
        <BehaviorToggle
          on={useLegacy}
          onToggle={() => setUseLegacy(!useLegacy)}
          title="Use full-screen popups for theory + quizzes"
          hint={<>Default off — theory + quizzes render inside the <b>LabConcepts</b> tab so you keep editor context. Turn on for the classic modal flow.</>}
        />
        <BehaviorToggle
          on={useLegacyGen}
          onToggle={() => setUseLegacyGen(!useLegacyGen)}
          title="Use the raw single-page generation modals"
          hint={<>Default off — Image / Video / Code / Upload open a guided step-by-step wizard. Turn on if you'd rather see every field on one screen.</>}
        />
      </div>
    </div>
  );
}

function BehaviorToggle({
  on,
  onToggle,
  title,
  hint,
}: {
  on: boolean;
  onToggle: () => void;
  title: string;
  hint: React.ReactNode;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-start gap-3 rounded-lg p-3 text-left transition-colors"
      style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-mauve)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
    >
      <span
        className="w-9 h-5 rounded-full relative shrink-0 mt-0.5 transition-colors"
        style={{ background: on ? "var(--ctp-mauve)" : "var(--ctp-surface1)" }}
      >
        <span
          className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
          style={{ background: "var(--ctp-text)", left: on ? 18 : 2 }}
        />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>
          {title}
        </span>
        <span className="block text-[11px] mt-0.5" style={{ color: "var(--ctp-subtext0)" }}>
          {hint}
        </span>
      </span>
    </button>
  );
}

function ThemePicker() {
  const theme = useStore((s) => s.profile.theme);
  const setTheme = useStore((s) => s.setTheme);
  const options: { id: "light" | "dark" | "vibe"; label: string; emoji: string; hint: string; swatch: string[] }[] = [
    { id: "light", label: "Light", emoji: "☀️", hint: "Bright, calm — Catppuccin Latte", swatch: ["#eff1f5", "#8839ef", "#1e66f5", "#FF2D87"] },
    { id: "dark",  label: "Dark",  emoji: "🌙", hint: "Cozy, low-glare — Catppuccin Mocha (default)", swatch: ["#1e1e2e", "#cba6f7", "#89b4fa", "#FF2D87"] },
    { id: "vibe",  label: "Vibe",  emoji: "🎉", hint: "Snap-style neon — deeper base, electric accents", swatch: ["#0a0a14", "#c084fc", "#FFFC00", "#FF1F7A"] },
  ];
  return (
    <div>
      <div className="text-[12px] font-bold uppercase tracking-wide mb-2" style={{ color: "var(--ctp-subtext0)" }}>
        Appearance
      </div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => {
          const active = theme === o.id;
          return (
            <button
              key={o.id}
              onClick={() => setTheme(o.id)}
              className="rounded-lg p-3 text-left transition-all press-bounce"
              style={{
                backgroundColor: "var(--ctp-base)",
                border: `2px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                boxShadow: active ? "0 0 0 3px rgba(203,166,247,0.15)" : "none",
              }}
            >
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-base">{o.emoji}</span>
                <span className="text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>{o.label}</span>
                {active && (
                  <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "var(--ctp-mauve)", color: "var(--ctp-crust)" }}>
                    ON
                  </span>
                )}
              </div>
              <div className="flex gap-1 mb-2">
                {o.swatch.map((c, i) => (
                  <span key={i} className="w-5 h-5 rounded" style={{ background: c, border: "1px solid rgba(0,0,0,0.15)" }} />
                ))}
              </div>
              <div className="text-[10px] leading-relaxed" style={{ color: "var(--ctp-subtext0)" }}>
                {o.hint}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StatusBadge({ present }: { present: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide font-bold"
      style={{
        backgroundColor: present ? "rgba(166,227,161,0.15)" : "rgba(166,173,200,0.15)",
        color: present ? "var(--ctp-green)" : "var(--ctp-subtext0)",
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: present ? "var(--ctp-green)" : "var(--ctp-overlay0)" }}
      />
      {present ? "Active" : "Using server default"}
    </span>
  );
}
