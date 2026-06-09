import { useEffect } from "react";
import type { Concept } from "@/lib/concepts";

/**
 * Kid-friendly concept slide. Opens as a center-screen modal showing the
 * concept's icon + title + body — the registry entry surfaced in a way
 * a K-2 student can encounter without leaving BlockLab (LabConcepts tab
 * is hidden in stepFocus mode).
 *
 * Designed to be dismissable in one tap so it never blocks play.
 */
export function ConceptSlide({
  concept,
  onClose,
}: {
  concept: Concept;
  onClose: () => void;
}) {
  // Esc to close.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[160] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at 30% 20%, rgba(203,166,247,0.30) 0%, transparent 55%), " +
          "rgba(17,17,27,0.62)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[520px] rounded-3xl p-[2px] animate-fab-pop"
        style={{
          background:
            "linear-gradient(135deg, var(--ctp-mauve) 0%, var(--snap-pink) 50%, var(--snap-yellow) 100%)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 60px rgba(203,166,247,0.32)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="rounded-[1.4rem] p-7"
          style={{ background: "var(--ctp-base)" }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-3xl shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))",
                boxShadow: "0 6px 16px rgba(203,166,247,0.45)",
              }}
              aria-hidden
            >
              {concept.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: "var(--ctp-mauve)" }}
              >
                🎯 New idea today
              </div>
              <h2
                className="text-[22px] font-extrabold leading-tight"
                style={{ color: "var(--ctp-text)" }}
              >
                {concept.title}
              </h2>
            </div>
          </div>

          <div
            className="mb-2 text-[14px] italic"
            style={{ color: "var(--ctp-subtext0)" }}
          >
            {concept.summary}
          </div>

          {/* Body — render paragraphs cleanly. Supports the **bold** style
           *  used elsewhere in registry bodies. */}
          <div
            className="mt-4 space-y-3 text-[14px] leading-relaxed"
            style={{ color: "var(--ctp-subtext1)" }}
          >
            {concept.body.split("\n\n").map((para, i) => (
              <p key={i} dangerouslySetInnerHTML={{ __html: renderBold(para) }} />
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-7 w-full py-3 rounded-full font-extrabold text-[15px] press-bounce inline-flex items-center justify-center gap-2"
            style={{
              background: "linear-gradient(135deg, var(--ctp-green), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 8px 20px rgba(166,227,161,0.45), inset 0 -3px 0 rgba(0,0,0,0.15)",
            }}
          >
            <span aria-hidden>✨</span>
            <span>Got it!</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Tiny markdown-bold renderer — supports **word** → <strong>word</strong>. */
function renderBold(s: string): string {
  // Escape HTML first so we don't render arbitrary tags.
  const escaped = s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}
