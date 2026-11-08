import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { BADGES } from "@/lib/profile";
import { isStudentSession } from "@/lib/studentSession";
import { Confetti } from "./Confetti";

/**
 * Stack of XP / level / badge toasts in the bottom-right + a confetti
 * burst when something celebratory happens.
 */
export function Toaster() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  // "left" while a runtime:"web" lesson is open (set by ProjectWorkspacePage):
  // bottom-right is the phone preview, and the stack covered its task list.
  // There the toasts are also click-through, because bottom-left is the block
  // canvas and a toast must never block a drag; they still auto-dismiss.
  const left = useStore((s) => s.toastCorner === "left");
  // "raised" while a strict-order lesson (Teach the Machine) is open: above its bottom
  // nav, and click-through so a toast can never take a tap meant for "Next".
  const raised = useStore((s) => s.toastCorner === "raised");
  // "held" while a lesson whose screens carry teacher holds is open (the paid
  // Doodle L1): a toast or confetti over a held slide covers the very thing
  // the class is looking at. XP and badges are still earned and saved; only
  // the pop-ups are skipped (they auto-dismiss below as usual).
  const held = useStore((s) => s.toastCorner === "held");

  // Fire confetti every time a level-up or badge toast appears.
  const [confettiKey, setConfettiKey] = useState<number | null>(null);
  useEffect(() => {
    const latest = toasts[toasts.length - 1];
    if (!latest) return;
    if (latest.kind === "level" || latest.kind === "badge") {
      setConfettiKey(latest.id);
      const t = setTimeout(() => setConfettiKey(null), 2800);
      return () => clearTimeout(t);
    }
  }, [toasts]);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) => setTimeout(() => dismiss(t.id), 3500));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismiss]);

  if (held) return null;
  return (
    <>
      {confettiKey !== null && <Confetti key={confettiKey} />}
      {toasts.length > 0 && (
        <div
          className={raised
            ? "fixed bottom-[calc(88px+env(safe-area-inset-bottom))] z-[150] flex flex-col gap-2 pointer-events-none [&_*]:!pointer-events-none right-4 items-end"
            : `fixed bottom-4 z-[150] flex flex-col gap-2 pointer-events-none ${left ? "left-4 items-start [&_*]:!pointer-events-none" : "right-4 items-end"}`}
          role="status"
          aria-live="polite"
        >
          {/* Cap to 3 visible toasts. K-2 projects (Robo, Robot Home) live
           *  in a right-side SproutSidebar, a tall stack of "first task
           *  done" celebration toasts (XP + Level + Badge) reaches up far
           *  enough to cover the small "✓ Solved" badge at the stage's
           *  top-right corner. 3 is enough to celebrate, 5 was too many. */}
          {toasts.slice(-3).map((t) => (
            <Toast key={t.id} toast={t} />
          ))}
        </div>
      )}
    </>
  );
}

function Toast({ toast }: { toast: ReturnType<typeof useStore.getState>["toasts"][number] }) {
  if (toast.kind === "xp") {
    return (
      <div
        className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-lg animate-slide-up"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          minWidth: 220,
        }}
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0"
          style={{
            background: "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))",
            color: "var(--ctp-crust)",
          }}
        >
          +{toast.amount}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-bold" style={{ color: "var(--ctp-text)" }}>
            +{toast.amount} XP
          </div>
          <div className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>
            {toast.reason}
          </div>
        </div>
      </div>
    );
  }

  if (toast.kind === "level") {
    return (
      <div
        className="pointer-events-auto px-4 py-3 rounded-xl animate-slide-up celebration-glow"
        style={{
          background: "linear-gradient(135deg, var(--snap-pink) 0%, var(--snap-yellow) 100%)",
          boxShadow: "0 12px 32px rgba(255,45,135,0.5)",
          minWidth: 260,
        }}
      >
        <div className="flex items-center gap-3">
          <div className="text-3xl">🎉</div>
          <div>
            <div className="text-[10px] uppercase tracking-wider font-extrabold" style={{ color: "rgba(17,17,27,0.85)" }}>
              Level up!
            </div>
            <div className="text-[16px] font-extrabold" style={{ color: "#11111b" }}>
              You reached Level {toast.level}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (toast.kind === "credits") {
    const positive = toast.delta > 0;
    return (
      <div
        className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-lg animate-slide-up"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          minWidth: 220,
        }}
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-extrabold shrink-0"
          style={{
            background: positive ? "var(--ctp-green)" : "var(--ctp-surface0)",
            color: positive ? "var(--ctp-crust)" : "var(--snap-pink)",
          }}
        >
          {positive ? `+${toast.delta}` : toast.delta}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-bold" style={{ color: "var(--ctp-text)" }}>
            💎 {positive ? "+" : ""}{toast.delta} credits
          </div>
          <div className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>
            {toast.reason}
          </div>
        </div>
      </div>
    );
  }

  if (toast.kind === "credits-empty") {
    return (
      <div
        className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg animate-slide-up"
        style={{
          background: "linear-gradient(135deg, rgba(255,45,135,0.18), rgba(255,252,0,0.10))",
          border: "1px solid var(--snap-pink)",
          boxShadow: "0 8px 24px rgba(255,45,135,0.3)",
          minWidth: 260,
        }}
      >
        <div className="text-2xl">💎</div>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-extrabold" style={{ color: "var(--snap-pink)" }}>
            Out of credits
          </div>
          <div className="text-[11px]" style={{ color: "var(--ctp-subtext1)" }}>
            {isStudentSession() ? "Ask your teacher or parent for more credits." : "Your credits refill tomorrow."}
          </div>
        </div>
      </div>
    );
  }

  // badge (default last)
  const b = BADGES[toast.badgeId];
  return (
    <div
      className="pointer-events-auto px-4 py-3 rounded-lg animate-slide-up flex items-center gap-3"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-mauve)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4), 0 0 24px rgba(203,166,247,0.25)",
        minWidth: 240,
      }}
    >
      <div
        className="w-12 h-12 rounded-lg overflow-hidden flex items-center justify-center text-2xl shrink-0"
        style={{ backgroundColor: "var(--ctp-surface0)" }}
      >
        <img
          src={`/badges/${toast.badgeId}.png`}
          alt={b.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
            (e.currentTarget.parentElement as HTMLElement).textContent = b.emoji;
          }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-mauve)" }}>
          Badge unlocked!
        </div>
        <div className="text-[13px] font-bold" style={{ color: "var(--ctp-text)" }}>
          {b.name}
        </div>
        <div className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>
          {b.description}
        </div>
      </div>
    </div>
  );
}
