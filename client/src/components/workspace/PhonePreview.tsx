/**
 * PhonePreview — a phone-frame live preview of the student's web app for the
 * codeLab right rail (runtime:"web" lessons). Wraps a sandboxed <iframe> that
 * renders the assembled srcDoc (see webPreview.ts::assembleDoc).
 *
 * SAFETY: sandbox="allow-scripts" WITHOUT "allow-same-origin" — the student app
 * runs in an opaque-origin document the parent CANNOT read into (no DOM access,
 * no parent globals). That isolation is exactly WHY grading is source-based
 * (validators read the code buffers, not the rendered DOM); the only channel is
 * the injected shim's postMessage, authenticated below by event.source.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PREVIEW_MSG } from "@/lib/webPreview";

export type PreviewMsg = { kind: "log" | "error"; text: string };
export type PhonePreviewHandle = { run: (doc: string) => Promise<{ ok: boolean }> };

export const PhonePreview = forwardRef<PhonePreviewHandle, { onMessage: (m: PreviewMsg) => void }>(
  function PhonePreview({ onMessage }, ref) {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const [doc, setDoc] = useState<string>("");
    const [runId, setRunId] = useState(0); // key bump → a FRESH iframe/window per Run
    // Per-run resolution: `errored` flips if the shim posts an error before "loaded".
    const pending = useRef<{ resolve: (r: { ok: boolean }) => void; errored: boolean } | null>(null);

    useImperativeHandle(ref, () => ({
      run(nextDoc: string) {
        return new Promise<{ ok: boolean }>((resolve) => {
          pending.current = { resolve, errored: false };
          setDoc(nextDoc);
          setRunId((n) => n + 1);
          // Backstop: if the iframe never posts "loaded", settle by timeout.
          window.setTimeout(() => {
            if (pending.current) {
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
              key={runId} /* fresh document + fresh window each Run */
              ref={iframeRef}
              title="App preview"
              sandbox="allow-scripts" /* NO allow-same-origin → fully isolated */
              srcDoc={doc}
              style={{ width: 216, height: 384, border: 0, display: "block", background: "#fff" }}
            />
          </div>
        </div>
        {!doc && (
          <p style={{ marginTop: 10, fontSize: 12, color: "#8a8f98", textAlign: "center", maxWidth: 220 }}>
            Press <b>▶ Run</b> to see your app come alive in the phone.
          </p>
        )}
      </div>
    );
  },
);
