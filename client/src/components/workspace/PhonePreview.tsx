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
import { PREVIEW_MSG } from "@/lib/webPreview";

export type PreviewMsg = { kind: "log" | "error"; text: string };
export type PhonePreviewHandle = {
  run: (doc: string, opts?: { force?: boolean }) => Promise<{ ok: boolean }>;
};

/** Tiny content hash (djb2-xor + length) — just enough to answer "did the
 *  assembled srcDoc actually change since the last run?". Not cryptographic. */
function hashDoc(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${s.length}:${h.toString(36)}`;
}

export const PhonePreview = forwardRef<PhonePreviewHandle, { onMessage: (m: PreviewMsg) => void }>(
  function PhonePreview({ onMessage }, ref) {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const [doc, setDoc] = useState<string>("");
    const [runId, setRunId] = useState(0); // key bump → a FRESH iframe/window per SOURCE change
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
          setDoc(nextDoc);
          setRunId((n) => n + 1);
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
        if (d.kind === "error" && pending.current) pending.current.errored = true;
        onMessage({ kind: d.kind === "error" ? "error" : "log", text: d.text ?? "" });
      }
      window.addEventListener("message", onMsg);
      return () => window.removeEventListener("message", onMsg);
    }, [onMessage]);

    return (
      <div style={{ display: "grid", placeItems: "center", padding: 12 }}>
        <div
          style={{
            width: 232,
            background: "#0b0b0f",
            borderRadius: 34,
            padding: 8,
            boxShadow: "0 10px 30px rgba(0,0,0,.45)",
            position: "relative",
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
          </div>
        </div>
      </div>
    );
  },
);
