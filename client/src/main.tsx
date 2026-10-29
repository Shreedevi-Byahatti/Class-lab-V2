import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { installErrorBuffer } from "./lib/reportContext";
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import "./styles/studio-tokens.css";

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
    {/* Opt in to the two React Router v7 behaviours now, which also silences
     *  their warning on every page load (QA2-19). Every app link is absolute,
     *  so v7_relativeSplatPath changes no resolved URL. */}
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
