import { useState } from "react";
import { Modal } from "../shared/Modal";
import { useStore } from "@/store";

const LANGS: { id: "python" | "javascript" | "html" | "p5js"; label: string; ext: string }[] = [
  { id: "python", label: "🐍 Python", ext: "py" },
  { id: "javascript", label: "🟨 JavaScript", ext: "js" },
  { id: "html", label: "🌐 HTML/CSS", ext: "html" },
  { id: "p5js", label: "🎨 p5.js", ext: "js" },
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
    <Modal title="💻 New Code File" onClose={onClose} size="md">
      <div className="space-y-4">
        <div>
          <div className="label mb-1.5">Language / runtime</div>
          <div className="grid grid-cols-2 gap-2">
            {LANGS.map((l) => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                className={`px-3 py-2 rounded-md border text-left text-sm ${
                  lang === l.id ? "border-accent bg-accent/10" : "border-edge text-muted"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label mb-1.5">File name (no extension)</div>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={create} disabled={!name.trim()}>Create</button>
        </div>
      </div>
    </Modal>
  );
}
