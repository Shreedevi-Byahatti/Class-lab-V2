import { useState } from "react";
import { useStore } from "@/store";
import type { LessonTaskQuiz } from "./LessonSidebar";

/**
 * In-between-steps MCQ quiz. Big Gen-Z gradient card, one question per screen,
 * options as press-bounce pills, instant feedback + explanation, final score
 * + XP bonus on completion.
 */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function QuizModal({
  quiz,
  onClose,
  onCompleted,
  practice = false,
}: {
  quiz: LessonTaskQuiz;
  onClose: () => void;
  onCompleted?: () => void;
  /** Re-taking an already-completed quiz: no bonus XP, just practice. */
  practice?: boolean;
}) {
  const awardXp = useStore((s) => s.awardXp);

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  // Shuffle question order AND each question's options (remapping the correct
  // index) once per open — so a re-take feels like "a new set of questions".
  const [questions] = useState(() =>
    shuffle(quiz.questions).map((qq) => {
      const order = shuffle(qq.options.map((_, i) => i));
      return {
        ...qq,
        options: order.map((i) => qq.options[i]),
        correctIndex: order.indexOf(qq.correctIndex),
      };
    }),
  );

  const total = questions.length;
  const q = questions[step];
  const isCorrect = picked !== null && picked === q?.correctIndex;
  const bonus = quiz.bonusXp ?? 15;

  function pick(idx: number) {
    if (picked !== null) return; // already answered this one
    setPicked(idx);
    if (idx === q.correctIndex) setCorrectCount((n) => n + 1);
  }

  function next() {
    if (step + 1 < total) {
      setStep(step + 1);
      setPicked(null);
    } else {
      // Quiz finished — award XP only the first time (not on practice re-takes).
      if (!practice) awardXp(bonus, "Quiz cleared");
      setDone(true);
      onCompleted?.();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[180] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at center, rgba(30,30,46,0.95) 0%, rgba(17,17,27,0.98) 80%)",
      }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-[560px] max-h-[92vh] rounded-3xl overflow-hidden animate-fab-pop"
        style={{
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.14) 0%, rgba(255,45,135,0.10) 60%, rgba(255,252,0,0.08) 100%), var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 80px rgba(203,166,247,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Top gradient stripe */}
        <div
          className="h-1.5"
          style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }}
        />

        {/* Header */}
        <div className="px-6 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>🧠</span>
              <span>{done ? "Quiz complete" : `Quick check · ${step + 1}/${total}`}</span>
            </div>
            <h2 className="hero-text text-2xl sm:text-3xl leading-tight">
              {quiz.title ?? "Quick check"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Progress dots */}
        {!done && (
          <div className="px-6 mb-3 flex gap-1.5">
            {quiz.questions.map((_, i) => (
              <span
                key={i}
                className="h-1.5 flex-1 rounded-full transition-colors"
                style={{
                  background:
                    i < step ? "var(--ctp-green)" :
                    i === step ? "var(--ctp-mauve)" :
                    "var(--ctp-surface0)",
                }}
              />
            ))}
          </div>
        )}

        {/* Body */}
        <div className="px-6 pb-5 overflow-y-auto max-h-[55vh]">
          {done ? (
            <FinalScore
              correct={correctCount}
              total={total}
              bonus={bonus}
              onClose={onClose}
            />
          ) : (
            <>
              <p className="text-[15px] font-semibold mb-4 leading-relaxed" style={{ color: "var(--ctp-text)" }}>
                {q.q}
              </p>

              <div className="space-y-2">
                {q.options.map((opt, i) => {
                  const isPicked = picked === i;
                  const isAnswerRevealed = picked !== null;
                  const isThisCorrect = i === q.correctIndex;
                  let bg = "var(--ctp-mantle)";
                  let border = "var(--ctp-surface0)";
                  let color = "var(--ctp-text)";
                  let accent = "";
                  if (isAnswerRevealed) {
                    if (isThisCorrect) {
                      bg = "rgba(166,227,161,0.15)";
                      border = "var(--ctp-green)";
                      accent = "✓";
                    } else if (isPicked) {
                      bg = "rgba(243,139,168,0.15)";
                      border = "var(--ctp-red)";
                      accent = "✗";
                    } else {
                      color = "var(--ctp-subtext0)";
                    }
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => pick(i)}
                      disabled={isAnswerRevealed}
                      className="w-full text-left rounded-xl px-4 py-3 transition-all press-bounce flex items-center gap-3"
                      style={{
                        backgroundColor: bg,
                        border: `2px solid ${border}`,
                        color,
                        cursor: isAnswerRevealed ? "default" : "pointer",
                      }}
                    >
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                        style={{
                          background: isAnswerRevealed && isThisCorrect ? "var(--ctp-green)" :
                                      isAnswerRevealed && isPicked     ? "var(--ctp-red)"   :
                                      "var(--ctp-surface0)",
                          color: isAnswerRevealed && (isThisCorrect || isPicked) ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
                        }}
                      >
                        {accent || String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-[14px] font-medium flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {picked !== null && (
                <div
                  className="mt-4 rounded-lg px-4 py-3"
                  style={{
                    backgroundColor: isCorrect ? "rgba(166,227,161,0.08)" : "rgba(243,139,168,0.08)",
                    borderLeft: `3px solid ${isCorrect ? "var(--ctp-green)" : "var(--ctp-red)"}`,
                  }}
                >
                  <div
                    className="text-[10px] uppercase tracking-wider font-extrabold mb-1"
                    style={{ color: isCorrect ? "var(--ctp-green)" : "var(--ctp-red)" }}
                  >
                    {isCorrect ? "Nailed it" : "Not quite"}
                  </div>
                  <p className="text-[13px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
                    {q.explain}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!done && (
          <div
            className="px-6 py-3 flex items-center justify-between gap-3"
            style={{ borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
          >
            <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
              {picked === null ? "Pick an answer to continue" : `${correctCount}/${step + (picked !== null ? 1 : 0)} so far`}
            </span>
            <button
              onClick={next}
              disabled={picked === null}
              className="px-5 py-2 rounded-full text-[13px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: picked === null ? "none" : "0 8px 24px rgba(255,45,135,0.4)",
              }}
            >
              {step + 1 < total ? "Next →" : "Finish quiz"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FinalScore({
  correct,
  total,
  bonus,
  onClose,
}: {
  correct: number;
  total: number;
  bonus: number;
  onClose: () => void;
}) {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const flavor =
    pct === 100 ? "Perfect run! 🔥" :
    pct >= 67  ? "Solid! 💪" :
    pct >= 34  ? "Halfway there 🚀" :
                 "Worth a re-read 📖";
  return (
    <div className="text-center py-3">
      <div className="text-6xl mb-3">🧠</div>
      <div className="text-[28px] font-extrabold mb-1 hero-text">
        {correct} / {total}
      </div>
      <div className="text-[14px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>
        {flavor}
      </div>
      <div
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-extrabold mb-5"
        style={{
          background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
          color: "#11111b",
        }}
      >
        ✨ +{bonus} XP earned
      </div>
      <div>
        <button
          onClick={onClose}
          className="px-6 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
          style={{
            background: "var(--ctp-surface0)",
            color: "var(--ctp-text)",
          }}
        >
          Back to lesson
        </button>
      </div>
    </div>
  );
}
