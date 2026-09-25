/**
 * webDownload — save the child's web app as ONE self-contained .html they can
 * keep and open anywhere. Used by the final ship (ship-it) and by the
 * mid-lesson milestone card ("Download my planner so far"), so both hand over
 * the same real file.
 */
import { assembleDoc, type WebFile } from "./webPreview";

/** "My Homework Tracker" → "my-homework-tracker.html". */
export function webAppFileName(title: string | undefined): string {
  const slug = (title || "my-planner").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
  return (slug || "my-planner") + ".html";
}

export function downloadWebApp(files: WebFile[], title: string | undefined): void {
  // shim:false — a shipped app is the CHILD's code, not an instrumented
  // preview. With it, every downloaded planner carried ClassLab's
  // postMessage shim and a monkey-patched console, dead weight the moment
  // the file is opened outside the iframe.
  const doc = assembleDoc(files, { shim: false });
  const blob = new Blob([doc], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = webAppFileName(title);
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
