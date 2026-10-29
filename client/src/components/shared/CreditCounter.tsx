import { useState } from "react";
import { useStore } from "@/store";

/**
 * Live wallet pill in the TopNav: 💎 27/50.
 * Click → small popover with the cost table + a "Refresh credits" debug button.
 */
export function CreditCounter() {
  const credits = useStore((s) => s.profile.credits);
  const [open, setOpen] = useState(false);

  if (!credits) return null;
  const pct = credits.starter > 0 ? credits.balance / credits.starter : 0;
  const empty = credits.balance === 0;
  // Sheet: the number in bold purple, the denominator dimmed, on a lavender
  // pill (index.css .cl-credits, on the white top bar). Running low turns
  // the number amber, empty turns the pill pink: both still read at 4.5:1.
  const state = empty ? " is-out" : pct <= 0.2 ? " is-low" : "";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`cl-credits${state}`}
        title={`${credits.balance} / ${credits.starter} credits`}
        aria-label={`${credits.balance} of ${credits.starter} credits`}
      >
        <GemIcon />
        <span>{credits.balance}</span>
        <span className="den">/{credits.starter}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[170]" onClick={() => setOpen(false)} role="presentation" />
          <div
            className="absolute right-0 top-9 z-[180] w-64 p-3 rounded-xl animate-scale-in"
            style={{
              backgroundColor: "var(--ctp-mantle)",
              border: "1px solid var(--ctp-surface0)",
              boxShadow: "0 12px 32px rgba(0,0,0,0.4)",
            }}
          >
            <div className="text-[10px] uppercase tracking-[0.18em] font-extrabold mb-2" style={{ color: "var(--ctp-subtext0)" }}>
              💎 Credits
            </div>
            <div className="text-[11px] leading-relaxed mb-3" style={{ color: "var(--ctp-subtext1)" }}>
              Spend credits to make things with AI. Helpers like prompt tips are <span style={{ color: "var(--ctp-green)" }}>free</span>.
            </div>

            <table className="w-full text-[11px]" style={{ color: "var(--ctp-subtext1)" }}>
              <tbody>
                <Row label="🎨 Make an image" cost="4" />
                <Row label="💬 AI chat message" cost="1" />
                <Row label="✨ Prompt &amp; hints" cost="free" tone="var(--ctp-green)" />
              </tbody>
            </table>

            {/* No manual refill, spent is spent. Teacher wallets refresh
             *  automatically each day; student-demo wallets are one-time. */}
            <div className="mt-3 text-[10.5px] font-semibold" style={{ color: "var(--ctp-subtext0)" }}>
              {credits.mode === "daily"
                ? "↻ Resets every day"
                : credits.mode === "server"
                  ? "Ask your teacher or parent for more credits"
                  : "One-time credits for this demo"}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** The sheet's gem is drawn, not an emoji ("No emoji beyond the 👋 in the
 *  greeting", sheet-text.txt:584). currentColor, so it takes the pill's tone. */
function GemIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
      <path d="M6.5 4h11l3.5 5-9 11L3 9z" fill="currentColor" fillOpacity={0.18} />
      <path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5" />
    </svg>
  );
}

function Row({ label, cost, tone, small }: { label: string; cost: string; tone?: string; small?: boolean }) {
  return (
    <tr>
      <td className="py-0.5">{label}</td>
      <td className="py-0.5 text-right tabular-nums font-semibold" style={{ color: tone, fontSize: small ? 10 : undefined }}>
        {cost}
      </td>
    </tr>
  );
}
