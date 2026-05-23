// Pyodide singleton + helpers.
// Loaded from CDN via a global <script>; we just await window.loadPyodide().

declare global {
  interface Window {
    loadPyodide?: (cfg: { indexURL: string }) => Promise<any>;
    __classlabPyodide?: any;
    __classlabPyodideLoading?: Promise<any>;
  }
}

const CDN = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full";

let scriptInjected = false;
function injectScript(): Promise<void> {
  if (scriptInjected) return Promise.resolve();
  scriptInjected = true;
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `${CDN}/pyodide.js`;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("failed to load pyodide.js"));
    document.head.appendChild(s);
  });
}

export async function getPyodide(): Promise<any> {
  if (window.__classlabPyodide) return window.__classlabPyodide;
  if (window.__classlabPyodideLoading) return window.__classlabPyodideLoading;
  window.__classlabPyodideLoading = (async () => {
    await injectScript();
    if (!window.loadPyodide) throw new Error("loadPyodide not on window after script load");
    const py = await window.loadPyodide({ indexURL: `${CDN}/` });
    await py.loadPackage(["Pillow"]);
    window.__classlabPyodide = py;
    return py;
  })();
  return window.__classlabPyodideLoading;
}

export type RunResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  traceback?: string;
  newFiles: { name: string; bytes: Uint8Array; mimeType: string }[];
};

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  pdf: "application/pdf",
  mp4: "video/mp4",
  txt: "text/plain",
  json: "application/json",
};

function mimeOf(name: string): string {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

/**
 * Execute Python code in a fresh-ish Pyodide environment.
 * - `inputFiles`: written to /home/pyodide/ before execution.
 * - Returns: stdout, stderr, and any new/modified files (compared to before).
 */
export async function runPython(
  code: string,
  inputFiles: { name: string; bytes: Uint8Array }[] = [],
): Promise<RunResult> {
  const py = await getPyodide();

  // Reset stdio buffers
  let stdout = "";
  let stderr = "";
  py.setStdout({ batched: (s: string) => (stdout += s + "\n") });
  py.setStderr({ batched: (s: string) => (stderr += s + "\n") });

  // Snapshot existing files in /home/pyodide
  const before = new Set<string>();
  try {
    for (const name of py.FS.readdir("/home/pyodide")) {
      if (name !== "." && name !== "..") before.add(name);
    }
  } catch {
    /* dir may not exist on cold start */
  }

  // Write inputs
  for (const f of inputFiles) {
    py.FS.writeFile(`/home/pyodide/${f.name}`, f.bytes);
  }

  let ok = true;
  let traceback: string | undefined;
  try {
    await py.runPythonAsync(code);
  } catch (e: any) {
    ok = false;
    traceback = String(e?.message ?? e);
  }

  // Diff for new/modified files (anything not in `before` OR has different size)
  const newFiles: RunResult["newFiles"] = [];
  try {
    const after = py.FS.readdir("/home/pyodide");
    for (const name of after) {
      if (name === "." || name === "..") continue;
      if (inputFiles.some((f) => f.name === name)) continue; // don't re-emit inputs
      // Always emit newly-created files; for ones present before, only emit if modified.
      const path = `/home/pyodide/${name}`;
      const stat = py.FS.stat(path);
      if (!stat || (stat.mode & 0o170000) !== 0o100000) continue; // regular files only
      const bytes = py.FS.readFile(path);
      newFiles.push({ name, bytes, mimeType: mimeOf(name) });
    }
  } catch {
    /* ignore */
  }

  return { ok, stdout, stderr, traceback, newFiles };
}

export function uint8ToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `data:${mimeType};base64,${btoa(binary)}`;
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
