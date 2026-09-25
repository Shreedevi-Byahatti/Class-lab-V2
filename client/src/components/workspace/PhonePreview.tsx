/**
 * PhonePreview — a phone-frame live preview of the student's web app for the
 * codeLab right rail (runtime:"web" lessons). Wraps a sandboxed <iframe> that
 * renders the assembled srcDoc (see webPreview.ts::assembleDoc).
 *
 * SAFETY: sandbox WITHOUT "allow-same-origin" — the student app runs in an
 * opaque-origin document the parent CANNOT read into (no DOM access, no parent
 * globals). That isolation is exactly WHY grading is source-based (validators
 * read the code buffers, not the rendered DOM); the only channel is the injected
 * shim's postMessage, authenticated below by event.source.
 *
 * allow-forms IS required. Until 2026-08-20 the sandbox was "allow-scripts"
 * alone, which silently blocked every form submission in the preview. Build Your
 * Planner is built entirely on `form.addEventListener("submit", ...)` fired by a
 * <button type="submit">, so the child pressed Add and NOTHING happened — no row,
 * no cross-off, no final app — on steps 9, 11 and 12. A teacher reported it, not
 * us, because source-based grading cannot see it: every ✓ Check went green
 * (js_contains:addEventListener et al all match) over a completely inert app.
 * allow-forms permits submission inside the sandboxed document only; it does NOT
 * relax the origin isolation, which is what allow-same-origin would do.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { getPreviewStorage, injectStorageSeed, parseStorageSnapshot, PREVIEW_MSG, setPreviewStorage } from "@/lib/webPreview";

export type PreviewMsg = { kind: "log" | "error"; text: string };
export type PhonePreviewHandle = {
  run: (doc: string, opts?: { force?: boolean }) => Promise<{ ok: boolean }>;
};
/** Why the app tried to reload: `errored` = student code threw during the send. */
export type ReloadInfo = { errored: boolean };

/** Tiny content hash (djb2-xor + length) — just enough to answer "did the
 *  assembled srcDoc actually change since the last run?". Not cryptographic. */
function hashDoc(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${s.length}:${h.toString(36)}`;
}

/** An acted-out reload remounts the app; the child's own code decides whether
 *  it happens, so cap it (a loop of sends must not become a remount storm). */
const RELOAD_MIN_GAP_MS = 1000;
const RELOAD_LOOP_WINDOW_MS = 10_000;
const RELOAD_LOOP_MAX = 3;
const BANNER_MS = 6000;
const BIG_SCALE = 1.6;

type Props = {
  onMessage: (m: PreviewMsg) => void;
  /** Key for the tab-session preview storage (the project id). */
  storageKey: string;
  /** The line shown on the phone after an acted-out reload. */
  explainReload: (info: ReloadInfo) => string;
};

export const PhonePreview = forwardRef<PhonePreviewHandle, Props>(
  function PhonePreview({ onMessage, storageKey, explainReload }, ref) {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    // `rawDoc` is the UNSEEDED doc (what the hash is of). `doc` is what the
    // iframe mounts: rawDoc with the preview storage injected AT MOUNT TIME and
    // then frozen, so a storage write (every task typed) never changes srcDoc
    // and never reloads the running app.
    const rawDoc = useRef("");
    const [doc, setDoc] = useState<string>("");
    const mount = () => {
      setDoc(rawDoc.current ? injectStorageSeed(rawDoc.current, getPreviewStorage(storageKey)) : "");
      setRunId((n) => n + 1);
    };
    const [runId, setRunId] = useState(0); // key bump → a FRESH iframe/window per SOURCE change
    const [banner, setBanner] = useState<string | null>(null);
    const [big, setBig] = useState(false);
    const [hasMemory, setHasMemory] = useState(() => Object.keys(getPreviewStorage(storageKey)).length > 0);
    const lastReloadAt = useRef(0);
    const recentReloads = useRef<number[]>([]);
    const outerRef = useRef<HTMLDivElement | null>(null);
    const [outerH, setOuterH] = useState<number | null>(null);
    // Per-run resolution: `errored` flips if the shim posts an error before "loaded".
    const pending = useRef<{ resolve: (r: { ok: boolean }) => void; errored: boolean; hash: string } | null>(null);
    // The last doc actually mounted + its load verdict. A run() whose doc hashes
    // the same is a NO-OP: WebBlockLab re-emits on every block nudge (~250ms
    // debounce) and each nudge used to key-bump → remount → a fresh window that
    // destroyed the kid's runtime DOM (tasks they'd typed into their own app).
    // Now only a REAL source change remounts; an unchanged re-Run resolves with
    // the previous load verdict and leaves the running app alone.
    const lastRun = useRef<{ hash: string; ok: boolean } | null>(null);

    useImperativeHandle(ref, () => ({
      run(nextDoc: string, opts?: { force?: boolean }) {
        const hash = hashDoc(nextDoc);
        // force = an explicit ▶️ Run press: always remount, even on unchanged
        // source. Without it a kid whose app wedged AFTER load (runtime error,
        // self-broken DOM) would have no restart path — the hash dedupe below
        // exists only to absorb WebBlockLab's automatic ~250ms re-emits.
        if (!opts?.force) {
          if (pending.current?.hash === hash) {
            // Same source already mounting — piggyback on the pending verdict.
            const p = pending.current;
            return new Promise<{ ok: boolean }>((resolve) => {
              const orig = p.resolve;
              p.resolve = (r) => { orig(r); resolve(r); };
            });
          }
          if (!pending.current && lastRun.current?.hash === hash) {
            return Promise.resolve({ ok: lastRun.current.ok });
          }
        }
        return new Promise<{ ok: boolean }>((resolve) => {
          // A NEW source superseding a still-loading one: settle the old
          // promise now (its document is being torn down) so no caller —
          // e.g. runWeb's await — hangs forever on it.
          if (pending.current) pending.current.resolve({ ok: !pending.current.errored });
          pending.current = { resolve, errored: false, hash };
          rawDoc.current = nextDoc;
          mount();
          // Backstop: if the iframe never posts "loaded", settle by timeout.
          window.setTimeout(() => {
            if (pending.current?.hash === hash) {
              lastRun.current = { hash, ok: !pending.current.errored };
              pending.current.resolve({ ok: !pending.current.errored });
              pending.current = null;
            }
          }, 2000);
        });
      },
    }));

    useEffect(() => {
      function onMsg(e: MessageEvent) {
        // Origin is the opaque "null" under sandbox → authenticate by the source
        // window, then by our private tag.
        if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
        const d = e.data as { __tag?: string; kind?: string; text?: string } | null;
        if (!d || d.__tag !== PREVIEW_MSG) return;
        if (d.kind === "loaded") {
          if (pending.current) {
            lastRun.current = { hash: pending.current.hash, ok: !pending.current.errored };
            pending.current.resolve({ ok: !pending.current.errored });
            pending.current = null;
          }
          return;
        }
        // The app's storage changed: keep it for the next mount. Handled (and
        // returned) BEFORE the log fallback below, like every shim-only kind.
        if (d.kind === "storage") {
          const snap = parseStorageSnapshot(typeof d.text === "string" ? d.text : "");
          if (snap) {
            setPreviewStorage(storageKey, snap);
            setHasMemory(Object.keys(snap).length > 0);
          }
          return;
        }
        // A form send nothing stopped: the shim cancelled the navigation (no
        // Firefox error page). Act the reload out: a fresh mount of the same
        // app, like a real browser, plus one line saying why.
        if (d.kind === "reload") {
          const now = Date.now();
          if (now - lastReloadAt.current < RELOAD_MIN_GAP_MS) return;
          lastReloadAt.current = now;
          // An app that sends its own form as it opens would reload forever.
          // After a few in a row, stop acting it out and say so.
          recentReloads.current = [...recentReloads.current.filter((t) => now - t < RELOAD_LOOP_WINDOW_MS), now];
          if (recentReloads.current.length > RELOAD_LOOP_MAX) {
            setBanner("Your app keeps reloading by itself, so the preview stopped. Check your code, then tap ↻ Restart app.");
            return;
          }
          let errored = false;
          try { errored = JSON.parse(typeof d.text === "string" ? d.text : "{}")?.errored === true; } catch { /* default */ }
          setBanner(explainReload({ errored }));
          mount();
          return;
        }
        if (d.kind === "probe") return; // only the grader's hidden frame sends these
        if (d.kind === "error" && pending.current) pending.current.errored = true;
        onMessage({ kind: d.kind === "error" ? "error" : "log", text: d.text ?? "" });
      }
      window.addEventListener("message", onMsg);
      return () => window.removeEventListener("message", onMsg);
    }, [onMessage, storageKey, explainReload]);

    useEffect(() => {
      if (!banner) return;
      const t = window.setTimeout(() => setBanner(null), BANNER_MS);
      return () => window.clearTimeout(t);
    }, [banner]);

    // Esc leaves the big view.
    useEffect(() => {
      if (!big) return;
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(false); };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [big]);

    // "Close the app and open it again": a fresh window of the same source.
    // What the app saved comes back only if the child's code remembers it.
    const restart = () => { setBanner(null); recentReloads.current = []; mount(); };

    // Bigger = a style change on the SAME element (never a portal/reparent,
    // which would reload the iframe and lose the running app). The outer box
    // keeps its measured height so the rail does not jump.
    const toggleBig = () => {
      if (!big && outerRef.current) setOuterH(outerRef.current.offsetHeight);
      setBig((b) => !b);
    };

    return (
      <div ref={outerRef} style={{ display: "grid", placeItems: "center", padding: 12, minHeight: big && outerH ? outerH : undefined }}>
        {/* Backdrop for the big view. Always rendered (display toggles) so the
            phone's position among its siblings never changes. */}
        <div
          aria-hidden={!big}
          onClick={() => setBig(false)}
          style={{ display: big ? "block" : "none", position: "fixed", inset: 0, background: "rgba(17,17,27,0.55)", zIndex: 180 }}
        />
        <div
          style={{
            width: 232,
            background: "#0b0b0f",
            borderRadius: 34,
            padding: 8,
            boxShadow: "0 10px 30px rgba(0,0,0,.45)",
            ...(big
              ? { position: "fixed", left: "50%", top: "50%", transform: `translate(-50%, -50%) scale(${BIG_SCALE})`, zIndex: 190 }
              : { position: "relative" }),
          }}
        >
          {/* notch */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              top: 8,
              left: "50%",
              transform: "translateX(-50%)",
              width: 74,
              height: 16,
              background: "#0b0b0f",
              borderRadius: 12,
              zIndex: 2,
            }}
          />
          {/* screen */}
          <div style={{ borderRadius: 26, overflow: "hidden", background: "#fff", position: "relative" }}>
            {/* cosmetic status bar */}
            <div
              aria-hidden
              style={{
                height: 26,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 14px",
                fontSize: 10,
                fontWeight: 700,
                color: "#111",
              }}
            >
              <span>9:41</span>
              <span>▮▮▮ ⌁</span>
            </div>
            <iframe
              key={runId} /* fresh document + fresh window per SOURCE change (see run()) */
              ref={iframeRef}
              title="App preview"
              /* allow-forms is load-bearing: without it the browser blocks the
                 <form> submit the whole planner lesson hangs off, so Add does
                 nothing. NEVER add allow-same-origin — that is the isolation. */
              sandbox="allow-scripts allow-forms"
              srcDoc={doc}
              /* Viewport-aware height: full 384px on tall monitors (100vh-460 ≥ 384
                 from ~844px viewports up, i.e. unchanged there); shrinks down to
                 300px on short laptops so the rail's step instructions above the
                 pinned phone keep their min-height instead of collapsing (G5/H3). */
              style={{ width: 216, height: "clamp(300px, calc(100vh - 460px), 384px)", border: 0, display: "block", background: "#fff" }}
            />
            {banner && (
              <div
                role="status"
                onClick={() => setBanner(null)}
                style={{
                  position: "absolute", left: 8, right: 8, bottom: 8, zIndex: 3,
                  background: "#1e2233", color: "#fff", borderRadius: 12, padding: "9px 11px",
                  fontSize: 12, fontWeight: 700, lineHeight: 1.35, boxShadow: "0 6px 18px rgba(0,0,0,.3)", cursor: "pointer",
                }}
              >
                {banner}
              </div>
            )}
          </div>
        </div>
        {/* Controls live OUTSIDE the scaled phone so they stay put. */}
        <div className="flex items-center justify-center gap-1.5 mt-2" style={{ position: big ? "fixed" : "static", bottom: big ? 24 : undefined, left: big ? "50%" : undefined, transform: big ? "translateX(-50%)" : undefined, zIndex: big ? 191 : undefined }}>
          <button
            type="button"
            onClick={restart}
            title="Close your app and open it again"
            className="px-2.5 py-1 rounded-full text-[11px] font-extrabold press-bounce"
            style={{ background: "#ffffff", color: "#4c1d95", border: "1px solid #e4dcf7" }}
          >
            ↻ Restart app
          </button>
          <button
            type="button"
            onClick={toggleBig}
            aria-pressed={big}
            className="px-2.5 py-1 rounded-full text-[11px] font-extrabold press-bounce"
            style={{ background: "#ffffff", color: "#4c1d95", border: "1px solid #e4dcf7" }}
          >
            {big ? "✕ Smaller" : "⤢ Bigger"}
          </button>
        </div>
        {/* Always takes its space (hidden until the app saves something): when
            it popped in, the phone jumped ~18px under the child's finger and
            the next tap on Add or a task landed on the wrong thing. */}
        <div
          aria-hidden={!hasMemory || big}
          className="text-center mt-1.5"
          style={{ fontSize: 10.5, color: "#8a8fa0", maxWidth: 232, visibility: hasMemory && !big ? "visible" : "hidden" }}
        >
          💾 Your app's saved tasks are kept here until you leave ClassLab.
        </div>
      </div>
    );
  },
);
