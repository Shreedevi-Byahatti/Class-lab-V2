import { useEffect, useState } from "react";
import { useMatch } from "react-router-dom";
import { Modal } from "../shared/Modal";
import {
  apiDeleteKey,
  apiGetMe,
  apiInviteTeacher,
  apiListInvites,
  apiSaveKey,
  apiWhoami,
  KeyProvider,
  SettingsMe,
  type InviteRow,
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

        {/* UI density — root-level zoom for "make everything bigger". */}
        <DensityPicker />

        {/* Behavior toggles */}
        <BehaviorToggles />

        {/* Admin-only — invite / track teachers. Self-hides when whoami
         *  reports isAdmin=false. */}
        <ManageTeachersSection />

        {/* Danger zone — destructive actions. Only renders when there's a
         *  current project to reset (i.e. inside the workspace). */}
        <DangerZone onAfterReset={onClose} />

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

function DensityPicker() {
  const density = useStore((s) => s.profile.density) ?? "compact";
  const setDensity = useStore((s) => s.setDensity);
  const options: { id: "compact" | "standard" | "comfortable"; label: string; emoji: string; hint: string; scale: string }[] = [
    { id: "compact",     label: "Compact",     emoji: "🔬", hint: "Fits the most on screen — best on small laptops & Chromebooks.", scale: "1.0×" },
    { id: "standard",    label: "Standard",    emoji: "📏", hint: "A bit roomier — everything 10% bigger.",                          scale: "1.1×" },
    { id: "comfortable", label: "Comfortable", emoji: "🛋️", hint: "Largest — text + spacing 20% bigger. Easy on the eyes.",         scale: "1.2×" },
  ];
  return (
    <div>
      <div className="text-[12px] font-bold uppercase tracking-wide mb-2" style={{ color: "var(--ctp-subtext0)" }}>
        Density
      </div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => {
          const active = density === o.id;
          return (
            <button
              key={o.id}
              onClick={() => setDensity(o.id)}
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
              <div className="text-[10px] font-mono mb-1.5" style={{ color: "var(--ctp-mauve)" }}>
                {o.scale}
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

/* ─────────────────────────────────────────────────────────────────────────────
 * Danger zone — Reset project.
 * Only renders when Settings is opened from inside a project workspace
 * (route /projects/:projectId). Otherwise the reset has no project to act on.
 * Two-step confirmation: button → modal with red destructive CTA.
 * ─────────────────────────────────────────────────────────────────────────── */

function DangerZone({ onAfterReset }: { onAfterReset: () => void }) {
  const match = useMatch("/projects/:projectId");
  const projectId = match?.params.projectId;
  const project = useStore((s) => (projectId ? s.projects[projectId] : null));
  const resetProject = useStore((s) => s.resetProject);
  const [confirming, setConfirming] = useState(false);

  if (!projectId) return null;

  const completedCount = project?.completedTaskIds.length ?? 0;
  const assetCount = (project?.assetIds.length ?? 0) + (project?.outputIds.length ?? 0);
  const codeFileCount = Object.keys(project?.codeBuffers ?? {}).length;

  return (
    <div>
      <div className="text-[12px] font-bold uppercase tracking-wide mb-2" style={{ color: "var(--ctp-red)" }}>
        Danger zone
      </div>
      <div
        className="rounded-lg p-3 flex items-start gap-3"
        style={{
          background: "var(--ctp-base)",
          border: "1px solid rgba(243,139,168,0.35)",
        }}
      >
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>
            Reset this project
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: "var(--ctp-subtext0)" }}>
            Wipes everything you made here — assets, code, snapshots, notes, completed steps. Your XP and unlocked Concept cards stay.
          </div>
        </div>
        <button
          onClick={() => setConfirming(true)}
          className="shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-extrabold transition-colors"
          style={{
            background: "transparent",
            border: "1.5px solid var(--ctp-red)",
            color: "var(--ctp-red)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--ctp-red)";
            e.currentTarget.style.color = "var(--ctp-crust)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--ctp-red)";
          }}
        >
          Reset…
        </button>
      </div>

      {confirming && (
        <ResetConfirmModal
          completedCount={completedCount}
          assetCount={assetCount}
          codeFileCount={codeFileCount}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            resetProject(projectId);
            setConfirming(false);
            onAfterReset();
          }}
        />
      )}
    </div>
  );
}

function ResetConfirmModal({
  completedCount,
  assetCount,
  codeFileCount,
  onCancel,
  onConfirm,
}: {
  completedCount: number;
  assetCount: number;
  codeFileCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  // Require typing "RESET" to enable the confirm button. Friction = safety.
  const [typed, setTyped] = useState("");
  const ok = typed.trim().toUpperCase() === "RESET";

  // Esc cancels.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-2xl overflow-hidden animate-scale-in"
        style={{
          background: "var(--ctp-mantle)",
          border: "2px solid var(--ctp-red)",
          boxShadow: "0 0 0 4px rgba(243,139,168,0.25), 0 12px 36px rgba(0,0,0,0.55)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Red header bar */}
        <div className="px-5 py-3 flex items-center gap-3 shrink-0" style={{ background: "rgba(243,139,168,0.12)", borderBottom: "1px solid rgba(243,139,168,0.35)" }}>
          <span className="text-2xl" aria-hidden>⚠️</span>
          <h2 className="text-[16px] font-extrabold" style={{ color: "var(--ctp-red)" }}>
            Reset this project?
          </h2>
        </div>

        <div className="px-5 py-4 space-y-3">
          <p className="text-[13px] leading-relaxed" style={{ color: "var(--ctp-text)" }}>
            This will <b>permanently delete</b> everything you've made in this project so far.
            Once you click "RESET", it cannot be undone.
          </p>
          <ul className="text-[12.5px] space-y-1.5" style={{ color: "var(--ctp-subtext1)" }}>
            <Bullet label="Completed steps" value={completedCount} />
            <Bullet label="Assets + Output files" value={assetCount} />
            <Bullet label="Code files you edited" value={codeFileCount} />
            <Bullet label="Chat history with Concy" value="all" />
            <Bullet label="LabBoard snapshots + notes" value="all" />
          </ul>
          <div
            className="rounded-lg px-3 py-2 text-[11.5px]"
            style={{ background: "var(--ctp-base)", borderLeft: "3px solid var(--snap-yellow)", color: "var(--ctp-subtext1)" }}
          >
            💎 Your <b>XP</b> and <b>Concept cards</b> stay — you keep what you've already learned. Generated images already in your <b>Library</b> stay too.
          </div>
          <div className="pt-1">
            <label className="block text-[11px] uppercase tracking-wide font-bold mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
              Type <span style={{ color: "var(--ctp-red)" }}>RESET</span> to confirm
            </label>
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && ok) onConfirm(); }}
              placeholder="RESET"
              className="w-full rounded-lg px-3 py-2 text-[14px] font-mono tracking-wider outline-none transition-colors"
              style={{
                background: "var(--ctp-base)",
                color: "var(--ctp-text)",
                border: `1.5px solid ${ok ? "var(--ctp-red)" : "var(--ctp-surface0)"}`,
              }}
            />
          </div>
        </div>

        <div className="px-5 py-3 flex items-center justify-end gap-2 shrink-0" style={{ background: "var(--ctp-crust)", borderTop: "1px solid var(--ctp-surface0)" }}>
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors"
            style={{ color: "var(--ctp-text)", background: "var(--ctp-surface0)" }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!ok}
            className="px-4 py-2 rounded-lg text-[13px] font-extrabold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: "var(--ctp-red)", color: "var(--ctp-crust)" }}
          >
            Yes, wipe everything
          </button>
        </div>
      </div>
    </div>
  );
}

function Bullet({ label, value }: { label: string; value: number | string }) {
  return (
    <li className="flex items-center gap-2">
      <span className="text-[11px]" style={{ color: "var(--ctp-red)" }}>✕</span>
      <span>{label}</span>
      <span className="ml-auto font-mono text-[11px] px-1.5 py-0.5 rounded" style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}>
        {value}
      </span>
    </li>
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

/* ────────────────────────────────────────────────────────────────────
 * Manage teachers — admin-only invite + roster, in a popup. No email
 * is sent: minting an invite returns an activation link the admin
 * copies and shares manually. The roster shows live activation status.
 * Self-hides for non-admins. */
function ManageTeachersSection() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    apiWhoami().then((w) => { if (w.allowed && w.me.isAdmin) setIsAdmin(true); });
  }, []);

  if (!isAdmin) return null;

  return (
    <>
      <div>
        <div className="text-[12px] font-bold uppercase tracking-wide mb-1"
             style={{ color: "var(--ctp-subtext0)" }}>
          Admin
        </div>
        <div
          className="rounded-lg p-4 flex items-center justify-between gap-3"
          style={{ background: "var(--ctp-base)" }}
        >
          <div className="min-w-0">
            <div className="text-[14px] font-semibold" style={{ color: "var(--ctp-text)" }}>
              Manage teacher invites
            </div>
            <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
              Create activation links to share manually, and see who's joined.
            </div>
          </div>
          <button className="btn-primary shrink-0" onClick={() => setOpen(true)}>
            Create invite
          </button>
        </div>
      </div>

      {open && <ManageTeachersDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function ManageTeachersDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [lastLink, setLastLink] = useState<{ email: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try { setInvites((await apiListInvites()).invites); } catch { /* non-fatal */ }
  }
  useEffect(() => { void refresh(); }, []);

  async function mintLink(target: string) {
    setBusyEmail(target);
    setError(null);
    setCopied(false);
    try {
      const r = await apiInviteTeacher(target);
      setLastLink({ email: r.email, link: r.inviteLink });
      setEmail("");
      void refresh();
    } catch (err: any) {
      setError(err?.message ?? "Failed to create invite link");
    } finally {
      setBusyEmail(null);
    }
  }

  async function copyLink() {
    if (!lastLink) return;
    try {
      await navigator.clipboard.writeText(lastLink.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked; the input is selectable */ }
  }

  return (
    <Modal title="Manage teacher invites" onClose={onClose} size="lg">
      <div className="space-y-4">
        <div className="text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
          Creates an activation link — copy it and share it with the teacher
          yourself (no email is sent). They open it, set a password, and they're in.
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); if (email.trim()) void mintLink(email.trim().toLowerCase()); }}
          className="flex gap-2"
        >
          <input
            type="email"
            required
            placeholder="teacher@school.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input flex-1"
            disabled={busyEmail !== null}
          />
          <button
            type="submit"
            className="btn-primary shrink-0"
            disabled={busyEmail !== null || !email.trim()}
          >
            {busyEmail !== null ? "Creating…" : "Generate invite"}
          </button>
        </form>

        {lastLink && (
          <div
            className="rounded-lg px-3 py-2.5"
            style={{
              background: "rgba(166,227,161,0.10)",
              border: "1px solid rgba(166,227,161,0.3)",
            }}
          >
            <div className="text-[11px] font-bold mb-1.5" style={{ color: "var(--ctp-green)" }}>
              ✓ Activation link for {lastLink.email} — copy it now:
            </div>
            <div className="flex gap-2">
              <input
                readOnly
                value={lastLink.link}
                onFocus={(e) => e.currentTarget.select()}
                className="input flex-1 text-[11px] font-mono"
              />
              <button type="button" className="btn-primary shrink-0" onClick={copyLink}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {error && (
          <div className="text-[12px]" style={{ color: "var(--ctp-red)" }}>{error}</div>
        )}

        {invites.length > 0 && (
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider mb-2"
                 style={{ color: "var(--ctp-subtext0)" }}>
              Invited teachers
            </div>
            <div className="space-y-1.5 max-h-[320px] overflow-y-auto">
              {invites.map((inv) => (
                <div
                  key={inv.email}
                  className="flex items-center gap-3 rounded-lg px-3 py-2"
                  style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
                >
                  <span className="text-[12px] font-semibold flex-1 min-w-0 truncate"
                        style={{ color: "var(--ctp-text)" }}>
                    {inv.email}
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                    style={
                      inv.activated
                        ? { background: "rgba(166,227,161,0.15)", color: "var(--ctp-green)" }
                        : { background: "rgba(249,226,175,0.15)", color: "var(--ctp-yellow)" }
                    }
                  >
                    {inv.activated ? "✓ Activated" : "Waiting"}
                  </span>
                  {!inv.activated && (
                    <button
                      type="button"
                      className="text-[11px] font-bold shrink-0"
                      style={{ color: "var(--ctp-mauve)" }}
                      disabled={busyEmail !== null}
                      onClick={() => void mintLink(inv.email)}
                    >
                      {busyEmail === inv.email ? "…" : "New link"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
