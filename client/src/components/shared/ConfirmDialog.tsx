import { useEffect, useRef } from "react";
import { useFocusTrap } from "@/lib/useFocusTrap";

/**
 * Styled in-app confirm dialog (replaces window.confirm). Backdrop-click and
 * Escape cancel; focus is trapped while open.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  emoji,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  emoji?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const confirmBg =
    tone === "danger"
      ? "linear-gradient(135deg, var(--ctp-red), var(--snap-pink))"
      : "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))";

  return (
    <div
      className="fixed inset-0 z-[210] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(17,17,27,0.6)" }}
      onClick={onCancel}
      role="presentation"
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-2xl overflow-hidden animate-scale-in"
        style={{
          background: "var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
        }}
      >
        <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />
        <div className="p-6">
          <h2 className="text-lg font-extrabold mb-2 flex items-center gap-2" style={{ color: "var(--ctp-text)" }}>
            {emoji && <span>{emoji}</span>}
            {title}
          </h2>
          <p className="text-[13px] leading-relaxed mb-5" style={{ color: "var(--ctp-subtext1)" }}>
            {message}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-full text-[13px] font-bold press-bounce"
              style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}
            >
              {cancelLabel}
            </button>
            <button
              onClick={onConfirm}
              className="px-5 py-2 rounded-full text-[13px] font-extrabold press-bounce"
              style={{ background: confirmBg, color: "#11111b" }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
