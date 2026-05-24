import { useState } from "react";
import { Modal } from "../shared/Modal";
import { Wizard, WizardStep } from "../shared/Wizard";
import { useStore } from "@/store";

const LANGS: { id: "python" | "javascript" | "html" | "p5js"; label: string; emoji: string; icon: string; ext: string; tagline: string }[] = [
  { id: "python",     label: "Python",     emoji: "🐍", icon: "/icons/wizard/code-python.png",     ext: "py",   tagline: "Great for code that crunches data, images, files." },
  { id: "javascript", label: "JavaScript", emoji: "🟨", icon: "/icons/wizard/code-javascript.png", ext: "js",   tagline: "The language of the web — quick scripts + logic." },
  { id: "html",       label: "HTML / CSS", emoji: "🌐", icon: "/icons/wizard/code-html.png",       ext: "html", tagline: "Build a webpage — text, images, layout." },
  { id: "p5js",       label: "p5.js",      emoji: "🎨", icon: "/icons/wizard/code-p5.png",         ext: "js",   tagline: "Creative coding — drawings, animations, games." },
];

const STARTERS: Record<string, (name: string) => string> = {
  python:     (n) => `# ${n}.py\nprint("Hello from ClassLab Python!")\n`,
  javascript: (n) => `// ${n}.js\nconsole.log("Hello from ClassLab JS!");\n`,
  html:       ()  => `<!doctype html>\n<html>\n  <body>\n    <h1>Hello, ClassLab</h1>\n  </body>\n</html>\n`,
  p5js:       ()  => `function setup() {\n  createCanvas(400, 400);\n}\nfunction draw() {\n  background(200);\n  ellipse(mouseX, mouseY, 50, 50);\n}\n`,
};

/**
 * Picks wizard (default) or the legacy compact modal based on
 * profile.useLegacyGenerate (toggleable in Settings).
 */
export function NewCodeFileModal(props: { projectId: string; onClose: () => void }) {
  const useLegacy = useStore((s) => !!s.profile.useLegacyGenerate);
  return useLegacy ? <LegacyNewCodeFileModal {...props} /> : <CodeFileWizard {...props} />;
}

function LegacyNewCodeFileModal({
  projectId,
  onClose,
}: {
  projectId: string;
  onClose: () => void;
}) {
  const [name, setName] = useState("script");
  const [lang, setLang] = useState<(typeof LANGS)[number]["id"]>("python");
  const setCode = useStore((s) => s.setCode);

  function create() {
    const ext = LANGS.find((l) => l.id === lang)?.ext ?? "txt";
    const taskId = `code:${name}.${ext}`;
    const starter = STARTERS[lang](name);
    setCode(projectId, taskId, starter);
    useStore.getState().setCurrentTask(projectId, taskId);
    onClose();
  }

  return (
    <Modal
      title="New Code File"
      onClose={onClose}
      size="md"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={create} disabled={!name.trim()}>Create file</button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <div className="text-[12px] font-bold uppercase tracking-wide mb-2" style={{ color: "var(--ctp-subtext0)" }}>
            Language
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LANGS.map((l) => {
              const active = lang === l.id;
              return (
                <button
                  key={l.id}
                  onClick={() => setLang(l.id)}
                  className="px-3 py-3 rounded text-left transition-colors flex items-center gap-3"
                  style={{
                    backgroundColor: active ? "var(--ctp-surface1)" : "var(--ctp-crust)",
                    border: active ? "1px solid var(--ctp-mauve)" : "1px solid var(--ctp-surface0)",
                  }}
                >
                  <span className="text-2xl">{l.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold" style={{ color: "var(--ctp-text)" }}>
                      {l.label}
                    </div>
                    <div className="text-[11px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
                      .{l.ext}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[12px] font-bold uppercase tracking-wide mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
            File name <span style={{ color: "var(--ctp-overlay0)" }}>(no extension)</span>
          </div>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
      </div>
    </Modal>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * CodeFileWizard — guided 2-step flow for kids (default).
 * Steps: Language picker → Name + preview.
 * ─────────────────────────────────────────────────────────────────────────── */

function CodeFileWizard({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [lang, setLang] = useState<(typeof LANGS)[number]["id"] | null>(null);
  const [name, setName] = useState("script");
  const setCode = useStore((s) => s.setCode);
  const setCurrentTask = useStore((s) => s.setCurrentTask);

  function create() {
    if (!lang) return;
    const ext = LANGS.find((l) => l.id === lang)?.ext ?? "txt";
    const taskId = `code:${name}.${ext}`;
    setCode(projectId, taskId, STARTERS[lang](name));
    setCurrentTask(projectId, taskId);
    onClose();
  }

  const sel = lang ? LANGS.find((l) => l.id === lang)! : null;
  const preview = lang ? STARTERS[lang](name || "script") : "";

  const steps: WizardStep[] = [
    {
      id: "lang",
      label: "Language",
      iconUrl: "/icons/wizard/step-language.png",
      subtitle: "Pick the language you want to code in.",
      isValid: () => lang !== null,
      render: () => (
        <div className="grid grid-cols-2 gap-3">
          {LANGS.map((l) => {
            const active = lang === l.id;
            return (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                className="text-left rounded-xl p-4 press-bounce transition-all"
                style={{
                  background: active ? "var(--ctp-mauve)" : "var(--ctp-base)",
                  border: `1.5px solid ${active ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                  color: active ? "var(--ctp-crust)" : "var(--ctp-text)",
                  boxShadow: active ? "0 6px 18px rgba(203,166,247,0.30)" : "none",
                }}
              >
                <div className="flex items-center gap-3 mb-1">
                  <img src={l.icon} alt="" className="w-9 h-9 shrink-0" aria-hidden />
                  <span className="text-[15px] font-extrabold">{l.label}</span>
                  <span
                    className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded"
                    style={{
                      background: active ? "rgba(17,17,27,0.25)" : "var(--ctp-surface0)",
                      color: active ? "var(--ctp-crust)" : "var(--ctp-overlay1)",
                    }}
                  >
                    .{l.ext}
                  </span>
                </div>
                <div className="text-[12px]" style={{ color: active ? "rgba(17,17,27,0.85)" : "var(--ctp-subtext0)" }}>
                  {l.tagline}
                </div>
              </button>
            );
          })}
        </div>
      ),
    },
    {
      id: "name",
      label: "Name",
      iconUrl: "/icons/wizard/step-name.png",
      subtitle: "Give your file a name — you'll see it in the editor tabs.",
      isValid: () => name.trim().length > 0,
      render: () => (
        <div className="space-y-4">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wide mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
              File name
            </div>
            <div className="flex items-stretch gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))}
                placeholder="script"
                autoFocus
                className="flex-1 rounded-lg px-3 py-2.5 text-[14px] font-mono outline-none"
                style={{
                  backgroundColor: "var(--ctp-base)",
                  color: "var(--ctp-text)",
                  border: "1px solid var(--ctp-surface0)",
                }}
              />
              {sel && (
                <span
                  className="inline-flex items-center px-3 rounded-lg text-[13px] font-mono"
                  style={{ background: "var(--ctp-surface0)", color: "var(--ctp-overlay1)" }}
                >
                  .{sel.ext}
                </span>
              )}
            </div>
            <div className="text-[11px] mt-1" style={{ color: "var(--ctp-overlay0)" }}>
              Letters, numbers, dashes and underscores only.
            </div>
          </div>
          {sel && (
            <div>
              <div className="text-[12px] font-bold uppercase tracking-wide mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
                Starter code preview
              </div>
              <pre
                className="rounded-lg px-3 py-2.5 text-[12px] font-mono leading-relaxed overflow-x-auto"
                style={{
                  backgroundColor: "var(--ctp-base)",
                  color: "var(--ctp-text)",
                  border: "1px solid var(--ctp-surface0)",
                  maxHeight: 180,
                }}
              >
                {preview}
              </pre>
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <Wizard
      title="New code file"
      steps={steps}
      onSubmit={create}
      submitLabel="Create file"
      onClose={onClose}
      size="md"
    />
  );
}
