import { useEffect, useRef, useState } from "react";

type Action = {
  id: string;
  label: string;
  emoji: string;
  color: string;
  onClick: () => void;
};

/**
 * Snapchat-style floating action button (bottom-right). Yellow circle
 * with a rotating sparkle; click to fan out a column of quick-action
 * pills above it.
 */
export function FAB({ actions }: { actions: Action[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div ref={ref} className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="flex flex-col items-end gap-2 mb-1">
          {actions.map((a, i) => (
            <button
              key={a.id}
              onClick={() => { a.onClick(); setOpen(false); }}
              className="press-bounce animate-fab-pop flex items-center gap-2 pl-3 pr-4 py-2 rounded-full font-bold text-[13px] transition-transform"
              style={{
                background: a.color,
                color: "#11111b",
                boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                animationDelay: `${i * 40}ms`,
              }}
            >
              <span className="text-base">{a.emoji}</span>
              {a.label}
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-14 h-14 rounded-full flex items-center justify-center transition-transform press-bounce"
        style={{
          background: open
            ? "linear-gradient(135deg, var(--snap-pink), var(--ctp-mauve))"
            : "linear-gradient(135deg, var(--snap-yellow), var(--snap-pink))",
          boxShadow: "0 8px 24px rgba(255,45,135,0.5), 0 0 32px rgba(255,252,0,0.3)",
          transform: open ? "rotate(45deg)" : "rotate(0deg)",
        }}
        aria-label={open ? "Close quick actions" : "Quick actions"}
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#11111b" strokeWidth={3} strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <span className="text-2xl">✨</span>
        )}
      </button>
    </div>
  );
}
