// A quick 3-question comprehension check shown right AFTER a teacher marks a
// What's New post read. It is non-blocking: the ack already happened, so this
// modal only captures a light signal that the briefing actually landed. She can
// answer or skip; skipping changes nothing about the read status.
import { useEffect, useRef, useState } from "react";

export type ReadCheckQuestion = { prompt: string; options: string[]; correctIndex: number };
// We send `picked` + the question's `correctIndex` (NOT a pre-computed `correct`
// flag) so the server re-derives correctness itself instead of trusting the client.
export type ReadCheckAnswer = { i: number; picked: number; correctIndex: number };

export function ReadCheckModal({
  questions,
  onSubmit,
  onClose,
}: {
  questions: ReadCheckQuestion[];
  onSubmit: (answers: ReadCheckAnswer[]) => void;
  onClose: () => void;
}) {
  const [picks, setPicks] = useState<Record<number, number>>({});
  const allAnswered = questions.every((_, i) => picks[i] != null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // A11y: move focus into the dialog on open, restore it to the trigger on close,
  // and close on Escape.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [onClose]);

  function submit() {
    if (!allAnswered) return;
    onSubmit(questions.map((q, i) => ({ i, picked: picks[i], correctIndex: q.correctIndex })));
  }

  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(17,17,27,0.72)", backdropFilter: "blur(3px)" }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick read-check, 3 questions"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", outline: "none", background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", borderRadius: 20, boxShadow: "0 24px 64px rgba(0,0,0,0.6)", padding: 26 }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--ctp-mauve)", marginBottom: 6 }}>Quick read-check</div>
        <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800, color: "var(--ctp-text)" }}>3 quick questions</h2>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.5, color: "var(--ctp-subtext0)" }}>
          You're already marked as read. These just help the team see the briefing landed. Answer or skip.
        </p>

        <div style={{ display: "grid", gap: 16 }}>
          {questions.map((q, i) => (
            <div key={i} role="radiogroup" aria-labelledby={`rc-q${i}`}>
              <div id={`rc-q${i}`} style={{ fontSize: 14.5, fontWeight: 600, color: "var(--ctp-text)", marginBottom: 8 }}>{i + 1}. {q.prompt}</div>
              <div style={{ display: "grid", gap: 6 }}>
                {q.options.map((opt, oi) => {
                  const on = picks[i] === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPicks((p) => ({ ...p, [i]: oi }))}
                      style={{
                        textAlign: "left", padding: "9px 12px", borderRadius: 10, fontSize: 13.5, cursor: "pointer",
                        border: `1px solid ${on ? "var(--ctp-mauve)" : "var(--ctp-surface0)"}`,
                        background: on ? "color-mix(in srgb, var(--ctp-mauve) 16%, var(--ctp-base))" : "var(--ctp-mantle)",
                        color: on ? "var(--ctp-mauve)" : "var(--ctp-subtext1)", fontWeight: on ? 700 : 500,
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 22 }}>
          <button type="button" onClick={onClose} style={{ padding: "10px 16px", borderRadius: 12, fontWeight: 600, fontSize: 13.5, cursor: "pointer", background: "transparent", border: "none", color: "var(--ctp-subtext0)" }}>Skip</button>
          <button
            type="button"
            onClick={submit}
            disabled={!allAnswered}
            style={{ padding: "10px 18px", borderRadius: 12, fontWeight: 700, fontSize: 13.5, cursor: allAnswered ? "pointer" : "not-allowed", background: allAnswered ? "var(--ctp-mauve)" : "var(--ctp-surface1)", color: allAnswered ? "#fff" : "var(--ctp-subtext0)", border: "none" }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
