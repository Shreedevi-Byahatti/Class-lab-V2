import { useStore } from "@/store";
import { xpProgress } from "@/lib/profile";

/**
 * Compact level + XP bar that lives in the TopNav next to ProfileWidget.
 * Click → opens the full profile card (or just toggles ProfileWidget — for
 * simplicity, it's currently inert and ProfileWidget handles the popover).
 */
export function LevelPill() {
  const xp = useStore((s) => s.profile.xp);
  const prog = xpProgress(xp);

  return (
    <div
      className="hidden md:flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full"
      style={{
        backgroundColor: "var(--ctp-base)",
        border: "1px solid var(--ctp-surface0)",
      }}
      title={`Level ${prog.level} · ${prog.into}/${prog.next} XP`}
    >
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
        style={{
          background: "linear-gradient(135deg, var(--snap-yellow), var(--snap-pink))",
          color: "#11111b",
          boxShadow: "0 0 12px rgba(255,45,135,0.35)",
        }}
      >
        {prog.level}
      </span>
      <div className="flex flex-col leading-none">
        <span
          className="w-20 h-1.5 rounded-full overflow-hidden"
          style={{ backgroundColor: "var(--ctp-surface0)" }}
        >
          <span
            className="block h-full rounded-full transition-all"
            style={{
              width: `${Math.max(2, prog.pct * 100)}%`,
              background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))",
            }}
          />
        </span>
        <span className="text-[9px] font-mono mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>
          {prog.into}/{prog.next} XP
        </span>
      </div>
    </div>
  );
}
