/**
 * Quiz preview (Grades 6-8, Quiz Master): the cards the child's own program
 * wrote to quiz.json, playable in the rail. Rules live in
 * lib/agent/quizPreview.ts (pure, tested); this file only renders them.
 *
 * One component, every state of the contract: empty → 1 card → 4 buttons →
 * 📖 / 🔒 badges → 5-10 cards. Nothing here invents or repairs a card: a card
 * the game can't play is drawn with its reason and can go on the Mistake Log.
 */
import { useState } from "react";
import { useStore } from "@/store";
import { answerResult, isPlayable, previewStage, score, shownCards, sourceLabel, type PreviewCard } from "@/lib/agent/quizPreview";
import { MistakeAdd } from "@/components/workspace/MistakeLog";

const INK = "#1f2937";
const MUTED = "#5b6475";
const LINE = "#e6e3f0";
const ACCENT = "#6d28d9";
const LETTERS = ["A", "B", "C", "D"];

function Badge({ children, testId }: { children: React.ReactNode; testId: string }) {
  return (
    <span data-testid={testId} style={{ background: "#f5f3ff", color: "#4c1d95", border: "1px solid #ddd6fe", borderRadius: 999, padding: "1px 8px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

/** Plain text of a card, for a Mistake Log entry. */
function cardText(c: PreviewCard): string {
  const opts = c.options ? ` Options: ${c.options.join(" | ")}.` : "";
  const ans = c.answer !== undefined ? ` Answer: ${c.answer}.` : "";
  return `${c.question}${opts}${ans}`;
}

function Card({ card, pick, onPick, projectId, taskId, replySource }: {
  card: PreviewCard;
  pick?: string;
  onPick: (choice: string) => void;
  projectId: string;
  taskId: string;
  replySource: "recorded" | "fixture" | "live" | "none";
}) {
  const playable = isPlayable(card);
  return (
    <div data-testid="qm-preview-card" style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "10px 12px" }}>
      {(card.fromBook || card.sealed) && (
        <div style={{ display: "flex", gap: 6, marginBottom: 6, flexWrap: "wrap" }}>
          {card.fromBook && <Badge testId="qm-badge-book">📖 From your textbook</Badge>}
          {card.sealed && <Badge testId="qm-badge-seal">🔒 Teacher OK</Badge>}
        </div>
      )}
      <div style={{ fontSize: 14, fontWeight: 700, color: INK, lineHeight: 1.35 }}>{card.question}</div>
      {card.options && (
        <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
          {card.options.map((o, i) => {
            const res = pick === o ? answerResult(card, o) : undefined;
            const showRight = pick !== undefined && playable && o === card.answer;
            const border = res === "wrong" ? "#dc2626" : showRight ? "#059669" : pick === o ? ACCENT : LINE;
            const bg = res === "wrong" ? "#fef2f2" : showRight ? "#ecfdf5" : "#fff";
            return (
              <button
                key={i}
                type="button"
                data-testid={`qm-option-${LETTERS[i] ?? i}`}
                disabled={!playable || pick !== undefined}
                onClick={() => onPick(o)}
                style={{ display: "flex", gap: 8, alignItems: "flex-start", textAlign: "left", border: `2px solid ${border}`, background: bg, borderRadius: 10, padding: "6px 9px", fontSize: 13, color: INK, cursor: playable && pick === undefined ? "pointer" : "default" }}
              >
                <b style={{ color: MUTED, width: 14, flexShrink: 0 }}>{LETTERS[i] ?? "·"}</b>
                <span style={{ flex: 1 }}>{o}</span>
                {res === "wrong" && <span aria-label="wrong">✗</span>}
                {showRight && <span aria-label="right">✓</span>}
              </button>
            );
          })}
        </div>
      )}
      {pick !== undefined && playable && (
        <div data-testid="qm-preview-result" style={{ fontSize: 12.5, marginTop: 6, color: pick === card.answer ? "#065f46" : "#9a3412" }}>
          {pick === card.answer ? "Right." : `Not quite. The answer is ${card.answer}.`}
        </div>
      )}
      {card.problem && (
        <div data-testid="qm-preview-problem" style={{ marginTop: 8, fontSize: 12.5, color: "#9a3412", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: "6px 8px" }}>
          The game can't play this card: {card.problem}.
          {replySource !== "none" && (
            <div style={{ marginTop: 6 }}>
              <MistakeAdd projectId={projectId} taskId={taskId} output={cardText(card)} replySource={replySource} suggested={card.problem.includes("not one of the options") ? "not-in-options" : undefined} />
            </div>
          )}
        </div>
      )}
      {!card.options && card.answer !== undefined && (
        <details style={{ marginTop: 6, fontSize: 12.5, color: MUTED }}>
          <summary style={{ cursor: "pointer" }}>Show answer</summary>
          {card.answer}
        </details>
      )}
    </div>
  );
}

export function QuizPreview({ projectId }: { projectId: string }) {
  const quiz = useStore((s) => s.projects[projectId]?.agentLab?.quiz);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [at, setAt] = useState(0);
  if (!quiz) return null;
  // Picks belong to one version of the file: a new Run is a new quiz.
  const key = (i: number) => `${quiz.ts}:${i}`;
  const stage = previewStage(quiz.cards);
  const { shown, hidden } = shownCards(quiz.cards);
  const idx = Math.min(at, Math.max(0, shown.length - 1));
  const pickMap: Record<number, string> = {};
  shown.forEach((_, i) => { const p = picks[key(i)]; if (p !== undefined) pickMap[i] = p; });
  const sc = score(shown, pickMap);

  return (
    <section data-testid="qm-preview" data-stage={stage} style={{ background: "#faf9fe", border: `1px solid ${LINE}`, borderRadius: 12, padding: "10px 10px 8px", marginTop: 8 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: INK }}>Quiz preview</div>
        {stage === "quiz" && <div data-testid="qm-preview-progress" style={{ fontSize: 11.5, color: MUTED }}>Question {idx + 1} of {shown.length}{sc.answered ? ` · ${sc.right} of ${sc.answered} right` : ""}</div>}
      </div>
      {quiz.problem ? (
        <div data-testid="qm-preview-file-problem" style={{ fontSize: 12.5, color: "#9a3412" }}>{quiz.problem}</div>
      ) : (
        <>
          <Card
            key={key(idx)}
            card={shown[idx]!}
            pick={picks[key(idx)]}
            onPick={(o) => setPicks((p) => ({ ...p, [key(idx)]: o }))}
            projectId={projectId}
            taskId={quiz.taskId}
            replySource={quiz.replySource}
          />
          {stage === "quiz" && (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              <button type="button" data-testid="qm-preview-prev" disabled={idx === 0} onClick={() => setAt(idx - 1)} style={{ fontSize: 12, color: ACCENT, opacity: idx === 0 ? 0.4 : 1 }}>← Back</button>
              <button type="button" data-testid="qm-preview-next" disabled={idx >= shown.length - 1} onClick={() => setAt(idx + 1)} style={{ fontSize: 12, color: ACCENT, opacity: idx >= shown.length - 1 ? 0.4 : 1 }}>Next →</button>
            </div>
          )}
          {hidden > 0 && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 4 }}>Showing {shown.length} of {quiz.cards.length} cards.</div>}
        </>
      )}
      <div data-testid="qm-preview-source" style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>From quiz.json · {sourceLabel(quiz.replySource)}</div>
    </section>
  );
}
