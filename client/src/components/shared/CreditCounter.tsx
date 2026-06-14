import { useState } from "react";
import { useStore } from "@/store";
import { isStudentSession } from "@/lib/studentSession";

/**
 * Live wallet pill in the TopNav: 💎 27/50.
 * Click → small popover with the cost table + a "Refresh credits" debug button.
 */
export function CreditCounter() {
  const credits = useStore((s) => s.profile.credits);
  const resetCredits = useStore((s) => s.resetCredits);
  const [open, setOpen] = useState(false);

  if (!credits) return null;
  const pct = credits.starter > 0 ? credits.balance / credits.starter : 0;
  const tone =
    pct > 0.5  ? "var(--ctp-mauve)" :
    pct > 0.2  ? "var(--snap-yellow)" :
                 "var(--snap-pink)";
  const empty = credits.balance === 0;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 h-7 rounded-full text-[12px] font-extrabold transition-colors"
        style={{
          background: empty ? "rgba(255,45,135,0.18)" : "var(--ctp-surface0)",
          color: tone,
          border: `1px solid ${empty ? "var(--snap-pink)" : "transparent"}`,
        }}
        title={`${credits.balance} / ${credits.starter} credits`}
      >
        <span>💎</span>
        <span className="tabular-nums">{credits.balance}</span>
        <span style={{ color: "var(--ctp-overlay1)", fontWeight: 600 }}>
          /{credits.starter}
        </span>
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
              1 credit ≈ $0.04 of real model spend. Pedagogy helpers (prompt assist, error explain) are <span style={{ color: "var(--ctp-green)" }}>free</span>.
            </div>

            <table className="w-full text-[11px]" style={{ color: "var(--ctp-subtext1)" }}>
              <tbody>
                <Row label="Image (basic)" cost="1" />
                <Row label="Image (premium)" cost="3" />
                <Row label="Video — fast 5s" cost="6" />
                <Row label="Video — pro 5s" cost="12" />
                <Row label="Video — 10s" cost="2× the 5s rate" small />
                <Row label="AI chat / code-gen" cost="1" />
                <Row label="AI prompt / explain" cost="free" tone="var(--ctp-green)" />
              </tbody>
            </table>

            {/* Refilling the wallet is teacher/admin-only — a student refilling
             *  would bypass every usage cap. Students earn a fresh budget only
             *  when a teacher resets the project. */}
            {!isStudentSession() && (
              <button
                onClick={() => { resetCredits(); setOpen(false); }}
                className="mt-3 w-full text-[11px] font-semibold rounded-lg py-1.5 transition-colors"
                style={{
                  background: "var(--ctp-surface0)",
                  color: "var(--ctp-text)",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface1)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; }}
              >
                ↺ Refresh starter credits
              </button>
            )}
          </div>
        </>
      )}
    </div>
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
