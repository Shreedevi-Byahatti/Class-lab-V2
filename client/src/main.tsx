import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";
import App from "./App";
import { installErrorBuffer } from "./lib/reportContext";
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";

// ── Blockly plugin registration MUST happen here, in the eager entry ─────────
// registerContinuousToolbox() ends with Blockly.Css.register(), and Blockly
// latches CSS on the FIRST Blockly.inject() anywhere on the page: every later
// Css.register() throws `CSS already injected`, permanently, with no reset.
//
// Six components call Blockly.inject() (ConceptBeats' hidden block figures,
// AppLabPanel, AppLabSidebarToolbox, TeacherKeyBlocks, WebBlockLab,
// ReadOnlyBlocklyMirror). This call used to live at module scope inside
// AppLabPanel.tsx — a React.lazy chunk — so on any path where another injector
// ran first (a lesson's concept beats, then the BlockLab tab) the AppLabPanel
// chunk threw while evaluating, and the ErrorBoundary showed the misleading
// "Something didn't load".
//
// The entry chunk always evaluates before every lazy chunk, and nothing injects
// Blockly at module scope, so registering here is the one point that is
// guaranteed to precede all six injectors. Keep it here; do NOT move it back
// into a lazily-loaded module. A bare `import "@blockly/continuous-toolbox"` is
// NOT a substitute — the package is side-effect-free, so the production build
// elides it; only this function call registers anything.
registerContinuousToolbox();

// Start buffering runtime errors immediately so a bug report can include them.
installErrorBuffer();

// Chunks are content-hashed and served immutable (vercel.json /assets/*), and
// deploy = merge (~60s). A tab that loaded the OLD index.html can 404 on a chunk
// it fetches later (a lazy route, the BlockLab tab, the code editor, a teacher
// key). Vite raises this event for a failed dynamic import; one reload picks up
// the new index.html. The store and the student session live in localStorage, so
// nothing is lost. The sessionStorage stamp guarantees at most one reload per
// minute, so a genuinely broken deploy still surfaces the ErrorBoundary screen
// instead of a reload loop.
window.addEventListener("vite:preloadError", (event) => {
  // A transient wifi drop rejects a dynamic import too, but a reload cannot fix an
  // offline network — it just discards the in-progress lesson mid-use. Only reload
  // for a genuine (online) stale-deploy 404; a wifi drop falls through to
  // lazyRetry's backoff and the ErrorBoundary's reconnect-reload.
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  const KEY = "classlab:chunk-reload-at";
  let last = 0;
  try { last = Number(sessionStorage.getItem(KEY) ?? 0); } catch { /* storage blocked: fall through to the boundary */ }
  if (Date.now() - last < 60_000) return;
  event.preventDefault();
  try { sessionStorage.setItem(KEY, String(Date.now())); } catch { return; }
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
