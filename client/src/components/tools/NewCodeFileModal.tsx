import { useState } from "react";
import { Modal } from "../shared/Modal";
import { useStore } from "@/store";

const LANGS: { id: "python" | "javascript" | "html" | "p5js"; label: string; emoji: string; ext: string }[] = [
  { id: "python",     label: "Python",     emoji: "🐍", ext: "py" },
  { id: "javascript", label: "JavaScript", emoji: "🟨", ext: "js" },
  { id: "html",       label: "HTML / CSS", emoji: "🌐", ext: "html" },
  { id: "p5js",       label: "p5.js",      emoji: "🎨", ext: "js" },
];

export function NewCodeFileModal({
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
    const starter = {
      python: `# ${name}.py\nprint("Hello from ClassLab Python!")\n`,
      javascript: `// ${name}.js\nconsole.log("Hello from ClassLab JS!");\n`,
      html: `<!doctype html>\n<html>\n  <body>\n    <h1>Hello, ClassLab</h1>\n  </body>\n</html>\n`,
      p5js: `function setup() {\n  createCanvas(400, 400);\n}\nfunction draw() {\n  background(200);\n  ellipse(mouseX, mouseY, 50, 50);\n}\n`,
    }[lang];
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
