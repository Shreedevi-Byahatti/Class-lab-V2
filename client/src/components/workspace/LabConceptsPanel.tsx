import { useState } from "react";
import { useStore } from "@/store";
import type { LessonTaskTheory, LessonTaskQuiz } from "./LessonSidebar";
import { categoryMeta, getConcept, masteryTier, unlockedConcept } from "@/lib/concepts";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";

/**
 * In-tab replacement for TheoryPopup / QuizModal. Renders inside the top
 * panel area when the LabConcepts tab is active. Same content as the legacy
 * modals but without the full-screen overlay — student keeps their code +
 * files visible underneath via the tab strip.
 */
export type LabConceptsContent =
  | { kind: "theory"; theory: LessonTaskTheory; conceptIds?: string[]; projectId: string; taskId: string }
  | { kind: "quiz";   quiz: LessonTaskQuiz; conceptIds?: string[]; projectId: string; taskId: string; onCompleted?: () => void }
  | null;

export function LabConceptsPanel({
  content,
  onClear,
}: {
  content: LabConceptsContent;
  onClear: () => void;
}) {
  if (!content) {
    return <EmptyState />;
  }
  if (content.kind === "theory") {
    return <TheoryBody {...content} onClose={onClear} />;
  }
  if (content.kind === "quiz") {
    return <QuizBody {...content} onClose={onClear} />;
  }
  return null;
}

function EmptyState() {
  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-6 py-10" style={{ background: "var(--ctp-base)" }}>
      <div className="text-5xl mb-3">📚</div>
      <div className="text-[18px] font-extrabold mb-1 hero-text">LabConcepts</div>
      <div className="text-[13px] max-w-md" style={{ color: "var(--ctp-subtext0)" }}>
        Click <b>🎓 Learn the concept</b> on any step in the lesson sidebar — the theory + related concept cards open here.
        Quizzes show up here too.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
 *  Theory body — same layout as the old TheoryPopup, sans modal chrome
 * ───────────────────────────────────────────────────────────────── */
function TheoryBody({
  theory,
  conceptIds,
  projectId,
  taskId,
  onClose,
}: {
  theory: LessonTaskTheory;
  conceptIds?: string[];
  projectId: string;
  taskId: string;
  onClose: () => void;
}) {
  const unlockConcepts = useStore((s) => s.unlockConcepts);
  const profile = useStore((s) => s.profile);
  const [openConceptId, setOpenConceptId] = useState<string | null>(null);

  // Auto-unlock on open (same as the old popup).
  useState(() => {
    if (conceptIds?.length) unlockConcepts(conceptIds, projectId, taskId);
    return null;
  });

  return (
    <div className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      {/* Top stripe to keep the celebratory feel */}
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />

      <div className="max-w-[760px] mx-auto px-6 py-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>📚</span><span>Quick theory</span>
            </div>
            <h2 className="hero-text text-2xl sm:text-3xl leading-tight">{theory.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[11px] font-semibold px-2.5 py-1 rounded transition-colors"
            style={{ color: "var(--ctp-subtext0)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--ctp-text)"; e.currentTarget.style.background = "var(--ctp-surface0)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ctp-subtext0)"; e.currentTarget.style.background = "var(--ctp-mantle)"; }}
          >
            Close
          </button>
        </div>

        {conceptIds && conceptIds.length > 0 && (
          <RelatedConcepts ids={conceptIds} onPick={setOpenConceptId} />
        )}

        <Markdown body={theory.body} />

        {theory.references && theory.references.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--ctp-surface0)" }}>
            <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>
              Dig deeper
            </div>
            <ul className="space-y-1.5">
              {theory.references.map((r, i) => (
                <li key={i}>
                  <a href={r.url} target="_blank" rel="noreferrer"
                     className="inline-flex items-center gap-1 text-[13px] font-semibold hover:underline"
                     style={{ color: "var(--ctp-blue)" }}>
                    → {r.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Concept detail drawer still floats — same as in the old popup */}
      {openConceptId && (() => {
        const c = getConcept(openConceptId);
        if (!c) return null;
        return (
          <ConceptDetail
            concept={c}
            tier={masteryTier(profile, c.id)}
            meta={categoryMeta(c.category)}
            unlock={unlockedConcept(profile, c.id)}
            onClose={() => setOpenConceptId(null)}
          />
        );
      })()}
    </div>
  );
}

function RelatedConcepts({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  const resolved = ids.map(getConcept).filter((c): c is NonNullable<ReturnType<typeof getConcept>> => !!c);
  if (resolved.length === 0) return null;
  return (
    <div className="mb-5 pb-4 border-b" style={{ borderColor: "var(--ctp-surface0)" }}>
      <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--snap-pink)" }}>
        ✨ Concept cards you just unlocked
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {resolved.map((c) => {
          const meta = categoryMeta(c.category);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id)}
              className="w-full text-left flex items-center gap-3 rounded-lg px-3 py-2 transition-colors"
              style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = meta.tint; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
            >
              <span className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                    style={{ background: `linear-gradient(135deg, ${meta.tint}, var(--ctp-surface1))` }}
                    aria-hidden>
                {c.icon}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[9px] uppercase tracking-[0.18em] font-extrabold" style={{ color: meta.tint }}>
                  {meta.label} · {c.level}
                </span>
                <span className="block text-[13px] font-bold leading-tight" style={{ color: "var(--ctp-text)" }}>
                  {c.title}
                </span>
                <span className="block text-[11px] leading-snug truncate" style={{ color: "var(--ctp-subtext0)" }}>
                  {c.summary}
                </span>
              </span>
              <span className="text-[14px] shrink-0" style={{ color: "var(--ctp-overlay1)" }}>→</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Markdown({ body }: { body: string }) {
  const paragraphs = body.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <div style={{ color: "var(--ctp-subtext1)" }}>
      {paragraphs.map((p, i) => (
        <p key={i} className="text-[14px] leading-relaxed mb-3 last:mb-0">
          {renderInline(p)}
        </p>
      ))}
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(<strong key={++key} style={{ color: "var(--ctp-text)" }}>{tok.slice(2, -2)}</strong>);
    } else {
      out.push(
        <code key={++key} className="font-mono text-[12px] px-1 py-0.5 rounded"
              style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}>
          {tok.slice(1, -1)}
        </code>,
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* ─────────────────────────────────────────────────────────────────
 *  Quiz body — same flow as QuizModal, inline.
 * ───────────────────────────────────────────────────────────────── */
function QuizBody({
  quiz,
  onCompleted,
  onClose,
}: {
  quiz: LessonTaskQuiz;
  conceptIds?: string[];
  projectId: string;
  taskId: string;
  onCompleted?: () => void;
  onClose: () => void;
}) {
  const awardXp = useStore((s) => s.awardXp);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const total = quiz.questions.length;
  const q = quiz.questions[step];
  const isCorrect = picked !== null && picked === q?.correctIndex;
  const bonus = quiz.bonusXp ?? 15;

  function pick(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === q.correctIndex) setCorrectCount((n) => n + 1);
  }

  function next() {
    if (step + 1 < total) {
      setStep(step + 1);
      setPicked(null);
    } else {
      awardXp(bonus, "Quiz cleared");
      setDone(true);
      onCompleted?.();
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto" style={{ background: "var(--ctp-base)" }}>
      <div className="h-1" style={{ background: "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))" }} />
      <div className="max-w-[680px] mx-auto px-6 py-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>🧠</span><span>{done ? "Quiz complete" : `Quick check · ${step + 1}/${total}`}</span>
            </div>
            <h2 className="hero-text text-2xl leading-tight">{quiz.title ?? "Quick check"}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[11px] font-semibold px-2.5 py-1 rounded transition-colors"
            style={{ color: "var(--ctp-subtext0)", background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
          >
            Close
          </button>
        </div>

        {!done && (
          <div className="flex gap-1.5 mb-4">
            {quiz.questions.map((_, i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full transition-colors"
                    style={{
                      background:
                        i < step ? "var(--ctp-green)" :
                        i === step ? "var(--ctp-mauve)" :
                        "var(--ctp-surface0)",
                    }} />
            ))}
          </div>
        )}

        {done ? (
          <FinalScore correct={correctCount} total={total} bonus={bonus} onClose={onClose} />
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
              <div className="mt-4 rounded-lg px-4 py-3"
                   style={{
                     backgroundColor: isCorrect ? "rgba(166,227,161,0.08)" : "rgba(243,139,168,0.08)",
                     borderLeft: `3px solid ${isCorrect ? "var(--ctp-green)" : "var(--ctp-red)"}`,
                   }}>
                <div className="text-[10px] uppercase tracking-wider font-extrabold mb-1"
                     style={{ color: isCorrect ? "var(--ctp-green)" : "var(--ctp-red)" }}>
                  {isCorrect ? "Nailed it" : "Not quite"}
                </div>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--ctp-subtext1)" }}>
                  {q.explain}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between">
              <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
                {picked === null ? "Pick an answer to continue" : `${correctCount}/${step + 1} so far`}
              </span>
              <button
                onClick={next}
                disabled={picked === null}
                className="px-5 py-2 rounded-full text-[13px] font-extrabold press-bounce disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                  color: "#11111b",
                }}
              >
                {step + 1 < total ? "Next →" : "Finish quiz"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function FinalScore({ correct, total, bonus, onClose }: { correct: number; total: number; bonus: number; onClose: () => void }) {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const flavor =
    pct === 100 ? "Perfect run! 🔥" :
    pct >= 67  ? "Solid! 💪" :
    pct >= 34  ? "Halfway there 🚀" :
                 "Worth a re-read 📖";
  return (
    <div className="text-center py-6">
      <div className="text-6xl mb-3">🧠</div>
      <div className="text-[28px] font-extrabold mb-1 hero-text">{correct} / {total}</div>
      <div className="text-[14px] mb-4" style={{ color: "var(--ctp-subtext0)" }}>{flavor}</div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-extrabold mb-5"
           style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
        ✨ +{bonus} XP earned
      </div>
      <div>
        <button onClick={onClose}
                className="px-6 py-2.5 rounded-full text-[13px] font-extrabold press-bounce"
                style={{ background: "var(--ctp-surface0)", color: "var(--ctp-text)" }}>
          Back to lesson
        </button>
      </div>
    </div>
  );
}
