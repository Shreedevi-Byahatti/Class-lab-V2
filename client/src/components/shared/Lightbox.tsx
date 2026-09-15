import { useEffect } from "react";
import { LibraryAsset } from "@/lib/api";

/**
 * Fullscreen in-app preview for any LibraryAsset.
 * Click outside / press Esc / hit the × to close. Supports image, video,
 * pdf (iframe), and a generic "download" fallback for everything else.
 */
export function Lightbox({
  asset,
  onClose,
  onDelete,
}: {
  asset: LibraryAsset;
  onClose: () => void;
  onDelete?: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[210] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(17,17,27,0.94)" }}
      onClick={onClose}
      role="presentation"
    >
      {/* Top action bar */}
      <div className="absolute top-3 right-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <a
          href={asset.public_url}
          download={asset.filename}
          className="px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors flex items-center gap-1.5"
          style={{
            backgroundColor: "var(--ctp-surface0)",
            color: "var(--ctp-text)",
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download
        </a>
        {onDelete && (
          <button
            onClick={onDelete}
            className="px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors flex items-center gap-1.5"
            style={{
              backgroundColor: "rgba(243,139,168,0.15)",
              color: "var(--ctp-red)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
            Delete
          </button>
        )}
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
          style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
          aria-label="Close"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Media */}
      <div onClick={(e) => e.stopPropagation()} className="max-w-[92vw] max-h-[88vh] flex items-center justify-center">
        {asset.kind === "image" ? (
          <img src={asset.public_url} alt={asset.filename} className="max-w-full max-h-[88vh] rounded-lg" style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }} />
        ) : asset.kind === "video" ? (
          <video src={asset.public_url} controls autoPlay className="max-w-full max-h-[88vh] rounded-lg" style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }} />
        ) : asset.kind === "pdf" ? (
          // The inline viewer is the browser's PDF plugin inside an <iframe>. Some
          // embedded/managed browsers render that frame BLANK with no error and
          // no event we can catch (seen on the staging walkthrough), so the way
          // out sits above the frame, always: open the file itself, or save it.
          <div className="w-[92vw] h-[88vh] flex flex-col gap-2">
            <div className="flex items-center justify-end gap-2 text-[12px]">
              <span className="mr-auto" style={{ color: "var(--ctp-subtext0)" }}>
                Blank below? Your browser can't show PDFs inline, open or download it instead.
              </span>
              <a
                href={asset.public_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-md font-bold no-underline"
                style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
              >
                Open in a new tab ↗
              </a>
              <a
                href={asset.public_url}
                download={asset.filename}
                className="px-2.5 py-1 rounded-md font-bold no-underline"
                style={{ background: "var(--ctp-green)", color: "var(--ctp-crust)" }}
              >
                ⬇ Download
              </a>
            </div>
            <iframe
              src={asset.public_url}
              title={asset.filename}
              className="flex-1 min-h-0 w-full rounded-lg"
              style={{ background: "white", boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }}
            />
          </div>
        ) : (
          <div className="text-center p-12 rounded-lg" style={{ background: "var(--ctp-mantle)", color: "var(--ctp-text)" }}>
            <div className="text-5xl mb-2">📦</div>
            <div className="text-sm font-mono">{asset.filename}</div>
            <a href={asset.public_url} download={asset.filename} className="inline-block mt-4 text-[12px] font-semibold" style={{ color: "var(--ctp-blue)" }}>
              Download to view →
            </a>
          </div>
        )}
      </div>

      {/* Filename caption */}
      <div
        className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full text-[11px] font-mono"
        style={{ background: "rgba(17,17,27,0.7)", color: "var(--ctp-subtext0)" }}
      >
        {asset.filename}
      </div>
    </div>
  );
}
