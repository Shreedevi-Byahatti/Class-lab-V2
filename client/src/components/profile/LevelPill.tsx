import { useStore } from "@/store";
import { xpProgress } from "@/lib/profile";

/**
 * Compact level + XP pill in the TopNav, next to ProfileWidget: the sheet's
 * lavender pill with the level disc, a 132px grad-progress bar and the
 * "440/575 XP" label (index.css .cl-xp). Inert; ProfileWidget opens the card.
 */
export function LevelPill() {
  const xp = useStore((s) => s.profile.xp);
  const prog = xpProgress(xp);
  // The child's real level and XP. The bar shows the real fraction: no
  // minimum sliver at 0 XP (a fake 2% read as progress that is not there).
  const pct = Math.min(100, Math.max(0, prog.pct * 100));

  return (
    <div
      className="cl-xp inline-flex shrink-0"
      title={`Level ${prog.level} · ${prog.into}/${prog.next} XP`}
    >
      {/* Sheet: a 32px grad-nav disc with the level in dark ink. */}
      <span className="cl-level" aria-label={`Level ${prog.level}`}>{prog.level}</span>
      <span className="cl-xp-meter flex flex-col">
        <span
          className="cl-xp-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={prog.next}
          aria-valuenow={prog.into}
          aria-valuetext={`${prog.into} of ${prog.next} XP`}
        >
          <i style={{ width: `${pct}%` }} />
        </span>
        <span className="cl-xp-label">{prog.into}/{prog.next} XP</span>
      </span>
    </div>
  );
}
