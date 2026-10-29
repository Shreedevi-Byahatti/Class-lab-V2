// "Send to my teacher" (SPEC §3.4): shows exactly what the teacher will see
// (the server freezes it now, without saving), takes the child's one line, and
// sends. The only place a caption is written. No timer; tapping outside never
// throws away what the child typed.

import { useEffect, useRef, useState } from "react";
import type { FrozenPiece } from "@/lib/portfolio/types";
import { checkPublicText, normaliseText, textLength } from "@/lib/portfolio/text";
import { PieceView } from "./PieceView";
import { portfolioEnabled } from "@/lib/portfolio/enabled";
import "./portfolio.css";

export interface SendPieceSheetProps {
  title: string;
  /** "Send again" after a note, or "Send a new version" of a live piece. */
  mode: "first" | "again" | "update";
  initialCaption?: string;
  ownNames: string[];
  loadPreview(): Promise<{ frozen: FrozenPiece } | { refused: string; message: string }>;
  loadImage?(ref: string): Promise<string>;
  send(caption: string): Promise<{ ok: true } | { ok: false; message: string }>;
  onClose(sent: boolean): void;
}

const STARTERS = ["I made ", "My favourite part is ", "It was tricky when "];
const MAX = 140;

export function SendPieceSheet({ title, mode, initialCaption = "", ownNames, loadPreview, loadImage, send, onClose }: SendPieceSheetProps) {
  const [preview, setPreview] = useState<FrozenPiece | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [caption, setCaption] = useState(initialCaption);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);

  // Freeze once when the sheet opens (loadPreview is a fresh closure each render).
  const loadOnce = useRef(loadPreview);
  useEffect(() => {
    let live = true;
    loadOnce.current()
      .then((r) => {
        if (!live) return;
        if ("frozen" in r) setPreview(r.frozen);
        else setRefusal(r.message);
      })
      .catch(() => live && setRefusal("Your piece didn't load. Try again."));
    return () => {
      live = false;
    };
  }, []);

  const check = checkPublicText(caption, { ownNames });
  const length = textLength(normaliseText(caption));

  async function submit() {
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setBusy(true);
    setError(null);
    const r = await send(check.value).catch(() => ({ ok: false as const, message: "Not sent. Try again." }));
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.message);
  }

  return (
    <div className="pf-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="pf-send-title">
      <div className="pf-sheet-panel sd-root">
        {sent ? (
          <div className="pf-send-done">
            <h2 id="pf-send-title" className="pf-piece-title">Sent! Your teacher will check it.</h2>
            <button type="button" className="sd-btn primary" onClick={() => onClose(true)}>Back to my portfolio</button>
          </div>
        ) : (
          <>
            <h2 id="pf-send-title" className="pf-piece-title">
              {mode === "again" ? "Send it again" : mode === "update" ? "Send a new version" : "Send to my teacher"}: {title}
            </h2>
            {refusal ? (
              <p className="pf-banner" role="alert">{refusal}</p>
            ) : preview ? (
              <>
                {/* DEMO FIXTURE (QA3-08): pnpm demo seeds the sheet capstones' card lines. */}
                {portfolioEnabled() && preview.kind === "sheet" && (
                  <span className="pf-demo-tag">Demo fixture · sample card lines, the lesson doesn't save them yet</span>
                )}
                <div className="pf-send-preview"><PieceView piece={preview} audience="child" loadImage={loadImage} /></div>
              </>
            ) : (
              <p className="pf-piece-sub">Getting your piece ready…</p>
            )}
            {!refusal && (
              <>
                <label className="pf-label" htmlFor="pf-caption">One line about it, for your wall</label>
                <div className="pf-starters">
                  {STARTERS.map((s) => (
                    <button key={s} type="button" className="pf-toggle" onClick={() => { setCaption(s); field.current?.focus(); }}>
                      {s.trim()}…
                    </button>
                  ))}
                </div>
                {/* .chat-input opts out of index.css's global textarea look (its
                    sanctioned opt-out); the wrapper draws the field. */}
                <div className="pf-input">
                  <textarea
                    id="pf-caption" ref={field} className="chat-input" rows={2} value={caption}
                    onChange={(e) => { setCaption(e.target.value); setError(null); }}
                    aria-describedby="pf-caption-count pf-caption-err"
                  />
                </div>
                <div className="pf-foot">
                  <span id="pf-caption-err" role="alert">{error ?? (caption && !check.ok && check.reason !== "empty" ? check.message : "")}</span>
                  <span id="pf-caption-count" aria-live="polite">{length} of {MAX}</span>
                </div>
              </>
            )}
            <div className="pf-actions">
              <button type="button" className="sd-btn" onClick={() => onClose(false)}>Not now</button>
              {!refusal && (
                <button type="button" className="sd-btn primary" disabled={!preview || busy || !check.ok} onClick={submit}>
                  {busy ? "Sending…" : "Send to my teacher"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
