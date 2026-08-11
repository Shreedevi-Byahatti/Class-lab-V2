// A quick 3-question comprehension check shown right AFTER a teacher marks a
// What's New post read. It is non-blocking: the ack already happened, so this
// modal only captures a light signal that the briefing actually landed. She can
// answer or skip; skipping changes nothing about the read status.
import { useState } from "react";

export type ReadCheckQuestion = { prompt: string; options: string[]; correctIndex: number };
export type ReadCheckAnswer = { i: number; picked: number; correct: boolean };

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

  function submit() {
    if (!allAnswered) return;
    onSubmit(questions.map((q, i) => ({ i, picked: picks[i], correct: picks[i] === q.correctIndex })));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick read-check"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(17,17,27,0.72)", backdropFilter: "blur(3px)" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", background: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)", borderRadius: 20, boxShadow: "0 24px 64px rgba(0,0,0,0.6)", padding: 26 }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--ctp-mauve)", marginBottom: 6 }}>Quick read-check</div>
        <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800, color: "var(--ctp-text)" }}>3 quick questions</h2>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.5, color: "var(--ctp-subtext0)" }}>
          You're already marked as read. These just help the team see the briefing landed. Answer or skip.
        </p>

        <div style={{ display: "grid", gap: 16 }}>
          {questions.map((q, i) => (
            <div key={i}>
              <div style={{ fontSize: 14.5, fontWeight: 600, color: "var(--ctp-text)", marginBottom: 8 }}>{i + 1}. {q.prompt}</div>
              <div style={{ display: "grid", gap: 6 }}>
                {q.options.map((opt, oi) => {
                  const on = picks[i] === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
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
            style={{ padding: "10px 18px", borderRadius: 12, fontWeight: 700, fontSize: 13.5, cursor: allAnswered ? "pointer" : "not-allowed", background: allAnswered ? "var(--ctp-mauve)" : "var(--ctp-surface0)", color: allAnswered ? "#fff" : "var(--ctp-overlay0)", border: "none", opacity: allAnswered ? 1 : 0.7 }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
