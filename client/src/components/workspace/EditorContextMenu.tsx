import { useEffect, useRef } from "react";

export type EditorMenuAction =
  | "explain"
  | "debug"
  | "simplify"
  | "comment"
  | "copy";

type MenuItem =
  | { kind: "action"; id: EditorMenuAction; icon: string; label: string; sub?: string }
  | { kind: "divider" };

const ITEMS: MenuItem[] = [
  { kind: "action", id: "explain",  icon: "🤖", label: "Help me understand, Concy", sub: "Send to LabChat" },
  { kind: "action", id: "debug",    icon: "🐞", label: "Help me debug this",        sub: "Send to LabChat" },
  { kind: "action", id: "simplify", icon: "✨", label: "Make this simpler",          sub: "Send to LabChat" },
  { kind: "action", id: "comment",  icon: "💬", label: "Explain line-by-line",      sub: "Send to LabChat" },
  { kind: "divider" },
  { kind: "action", id: "copy",     icon: "📋", label: "Copy" },
];

/**
 * Floating right-click context menu that appears over the code editor when
 * text is selected. Mirrors the look of LabConcepts cards (mantle bg, surface
 * border, rounded). Closes on outside click, Escape, or item-click.
 */
export function EditorContextMenu({
  x,
  y,
  onPick,
  onClose,
}: {
  x: number;
  y: number;
  onPick: (id: EditorMenuAction) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Clamp inside viewport (right + bottom edges).
  const W = 260;
  const H = 250;
  const cx = Math.min(x, window.innerWidth - W - 8);
  const cy = Math.min(y, window.innerHeight - H - 8);

  return (
    <div
      ref={ref}
      className="fixed z-50 rounded-xl py-2 animate-scale-in"
      style={{
        left: cx,
        top: cy,
        width: W,
        background: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
        boxShadow: "0 12px 36px rgba(0,0,0,0.55)",
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {ITEMS.map((it, i) =>
        it.kind === "divider" ? (
          <div
            key={`d${i}`}
            className="my-1 mx-2"
            style={{ height: 1, background: "var(--ctp-surface0)" }}
          />
        ) : (
          <button
            key={it.id}
            type="button"
            onClick={() => {
              onPick(it.id);
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 text-left transition-colors"
            style={{ color: "var(--ctp-text)" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--ctp-surface0)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <span className="text-[15px]">{it.icon}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] font-semibold truncate">{it.label}</span>
              {it.sub && (
                <span
                  className="block text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--ctp-overlay0)" }}
                >
                  {it.sub}
                </span>
              )}
            </span>
          </button>
        ),
      )}
    </div>
  );
}
