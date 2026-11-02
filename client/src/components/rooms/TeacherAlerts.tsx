// Teacher alerts for flagged Concy messages (docs/ai-studio/live-ai/PHASE-0-CONCY.md).
//
// Suneet, 2026-10-29: no email; the teacher is live in the class, so the alert
// shows right there, at the bottom, closed with ✕, and opens its details in
// place. The closed card names nobody and quotes nothing, because teachers
// often share their screen with the class; the details only show once the
// teacher opens them.
import { useCallback, useState } from "react";
import type { RoomAlert } from "@/lib/api";

const DISMISSED_KEY = "classlab_dismissed_alerts";

/** What the safety check noticed, in plain words for the teacher. */
export function alertLabel(a: Pick<RoomAlert, "category" | "disclosure">): string {
  if (a.disclosure) return "Said someone is hurting them";
  switch (a.category) {
    case "distress": return "Sounded upset or unsafe";
    case "harm": return "Wrote about hurting someone, or something dangerous";
    case "personal": return "Shared private details (we hid them)";
    default: return "Flagged by the safety check";
  }
}

function timeAgo(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return `${h} h ago`;
}

function readDismissed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

/** Alerts this teacher closed, remembered on this device. */
export function useDismissedAlerts() {
  const [dismissed, setDismissed] = useState<Set<string>>(readDismissed);
  const dismiss = useCallback((ids: string[]) => {
    setDismissed((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      try {
        // keep the list short: alerts older than the room's window drop off anyway
        localStorage.setItem(DISMISSED_KEY, JSON.stringify([...next].slice(-500)));
      } catch {
        /* private window: dismissals last for this page only */
      }
      return next;
    });
  }, []);
  return { dismissed, dismiss };
}

/** One alert's details: who, when, where, and what they wrote. */
export function AlertDetails({ alert, studentName, onOpenStudent, onDone }: {
  alert: RoomAlert;
  studentName?: string;
  onOpenStudent?: () => void;
  onDone?: () => void;
}) {
  return (
    <div
      className="rounded-lg p-3"
      style={{ background: "var(--ctp-mantle)", border: "1px solid rgba(243,139,168,0.45)" }}
      data-testid="teacher-alert"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-bold" style={{ color: "var(--ctp-text)" }}>
            {studentName ? `${studentName}: ` : ""}{alertLabel(alert)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>
            {timeAgo(alert.at)}{alert.task ? ` · ${alert.task}` : ""} · {alert.surface === "quiz-master" ? "in their Quiz Master code" : alert.surface === "explain" ? "in their code (Explain this error)" : alert.surface === "buddy" ? "in their Buddy chat" : "in Concy chat"}
          </div>
        </div>
        {onDone && (
          <button
            onClick={onDone}
            className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded"
            style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
            aria-label="Close this alert"
          >
            ✕
          </button>
        )}
      </div>
      <div className="text-[12px] mt-2" style={{ color: "var(--ctp-text)" }}>
        {alert.question
          ? <><span style={{ color: "var(--ctp-subtext0)" }}>They wrote: </span>“{alert.question}”</>
          // Buddy keeps no child text in an alert (30-day rule; a disclosure
          // is logged only as distress): say so, and what to do.
          : <span style={{ color: "var(--ctp-subtext0)" }}>What they wrote isn't kept. Talk with them.</span>}
      </div>
      {alert.reply && (
        <div className="text-[11px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
          {alert.surface === "concy" || !alert.surface ? "Concy answered" : "The AI answered"}: {alert.reply.length > 220 ? `${alert.reply.slice(0, 220)}…` : alert.reply}
        </div>
      )}
      {onOpenStudent && (
        <button
          onClick={onOpenStudent}
          className="mt-2 text-[11px] font-bold"
          style={{ color: "var(--ctp-mauve)" }}
        >
          Open {studentName ? `${studentName}'s` : "their"} board →
        </button>
      )}
    </div>
  );
}

/** The alert at the bottom of the teacher's screen. Closed, it only counts;
 *  opened, it lists every alert not yet closed. */
export function AlertDock({ alerts, nameOf, onOpenStudent, dismiss }: {
  alerts: RoomAlert[];
  nameOf: (studentId: string) => string | undefined;
  onOpenStudent: (studentId: string) => void;
  dismiss: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  if (alerts.length === 0) return null;
  return (
    <div
      className="fixed z-[220] flex flex-col gap-2"
      style={{ left: 16, bottom: 16, width: open ? "min(380px, calc(100vw - 32px))" : undefined, maxHeight: "60vh" }}
      role="status"
      aria-live="polite"
    >
      {open && (
        <div
          className="rounded-xl p-2 flex flex-col gap-2 overflow-y-auto"
          style={{ background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}
        >
          {alerts.map((a) => (
            <AlertDetails
              key={a.id}
              alert={a}
              studentName={nameOf(a.studentId)}
              onOpenStudent={() => onOpenStudent(a.studentId)}
              onDone={() => dismiss([a.id])}
            />
          ))}
        </div>
      )}
      <div
        className="flex items-center gap-2 rounded-full pl-3 pr-1 py-1 self-start"
        style={{ background: "var(--ctp-mantle)", border: "1px solid rgba(243,139,168,0.6)", boxShadow: "0 6px 20px rgba(0,0,0,0.4)" }}
      >
        <button onClick={() => setOpen((o) => !o)} className="text-[12px] font-bold" style={{ color: "var(--ctp-text)" }} data-testid="teacher-alert-dock">
          🔔 {alerts.length === 1 ? "1 alert" : `${alerts.length} alerts`} in this class · {open ? "Hide" : "View"}
        </button>
        <button
          onClick={() => { dismiss(alerts.map((a) => a.id)); setOpen(false); }}
          className="w-6 h-6 rounded-full text-[11px] font-bold"
          style={{ background: "var(--ctp-surface0)", color: "var(--ctp-subtext1)" }}
          aria-label="Close all alerts"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
