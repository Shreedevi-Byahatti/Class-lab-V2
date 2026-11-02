import { useSyncExternalStore } from "react";
import { studentSaves } from "@/store";
import { isStudentSession } from "@/lib/studentSession";

/**
 * "Not saved yet · Retry" (PR-R0). Shown to a STUDENT only, and only after a
 * cloud read or save has actually failed and the work is still unsynced, so it
 * never flickers on an ordinary autosave. A tap retries every failed read and
 * save at once. The chip carries its own solid colours (not theme tokens) so it
 * reads the same on the light tab rail in light, dark and vibe.
 */
export function SaveStatusChip() {
  const snap = useSyncExternalStore(studentSaves.subscribe, studentSaves.getSnapshot, studentSaves.getSnapshot);
  if (!isStudentSession() || !snap.unsynced) return null;
  const busy = snap.busy;
  return (
    <button
      type="button"
      onClick={() => studentSaves.retryAll({ manual: true })}
      disabled={busy}
      title="Your work is not on the cloud yet. Tap to try again."
      aria-label={busy ? "Saving your work" : "Not saved yet. Tap to try again."}
      aria-live="polite"
      data-testid="save-status-chip"
      className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg shrink-0 self-center ml-auto mr-1 text-[12px] font-bold whitespace-nowrap"
      style={{
        background: "#FFF4D6",
        color: "#6B4500",
        border: "1px solid #E0A100",
        cursor: busy ? "default" : "pointer",
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.3 12.5 3.5 3.5 0 0 0 6.5 19h11z" />
        {busy ? <path d="M12 11v4l2 1" /> : <path d="M12 11v3M12 17h.01" />}
      </svg>
      {busy ? <span>Saving…</span> : <span>Not saved yet · <u>Retry</u></span>}
    </button>
  );
}
