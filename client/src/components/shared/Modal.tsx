import { ReactNode } from "react";

export function Modal({
  title,
  children,
  onClose,
  size = "md",
  footer,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  size?: "sm" | "md" | "lg" | "xl";
  footer?: ReactNode;
}) {
  const sizes = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        className={`w-full ${sizes} max-h-[90vh] flex flex-col rounded-md overflow-hidden animate-scale-in`}
        style={{
          backgroundColor: "var(--ctp-mantle)",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 4px 20px rgba(0,0,0,0.5)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-4 pt-4 pb-3 flex items-start justify-between shrink-0">
          <h2 className="text-base font-semibold" style={{ color: "var(--ctp-text)" }}>{title}</h2>
          <button
            onClick={onClose}
            className="ml-4 -mr-1 -mt-1 w-8 h-8 rounded flex items-center justify-center transition-colors"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-4 pb-4 overflow-y-auto" style={{ color: "var(--ctp-subtext1)" }}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div
            className="px-4 py-3 flex items-center justify-end gap-2 shrink-0"
            style={{ backgroundColor: "var(--ctp-mantle)" }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
