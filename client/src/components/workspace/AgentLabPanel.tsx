/**
 * Quiz Master lab panel (Grades 6-8, M7 L1) — lives in the codeLab rail above
 * the run console. Rules live in lib/agent/quizMasterLab.ts (pure, tested);
 * this file only renders them and records what the learner did.
 *
 * Honesty contract on screen:
 *  - Every reply shows its mode ("Recorded reply") and, in development, the
 *    "Development fixture: not a real recording" label.
 *  - Counters distinguish "AI function calls" from "new model requests" (always
 *    0 here: recordings replay).
 *  - A card's recording only ever answers that card's exact question; switching
 *    cards rewrites the question line only with the learner's agreement.
 */
import { useMemo, useState } from "react";
import { useStore } from "@/store";
import {
  cardById,
  claimWords,
  judge,
  hashText,
  milestoneKey,
  predictedBefore,
  predictionLocked,
  type AgentPanelKind,
  type AgentLabState,
  type AgentRunRecord,
  type LabConfig,
  type Submission,
  type Verdict,
} from "@/lib/agent/quizMasterLab";

const INK = "#1f2937";
const MUTED = "#5b6475";
const LINE = "#e6e3f0";
const ACCENT = "#6d28d9";

type Props = {
  projectId: string;
  taskId: string;
  kind: AgentPanelKind;
  lab: LabConfig;
  /** Marks the step complete (check kind only, on an accepted judgment). */
  onAccepted: () => void;
  /** Moves to the next step after an accepted check. */
  onNext?: () => void;
  /** Check step: the claim, excerpt and verdict live in the MAIN workspace
   *  (AgentCheckWorkspace); the rail keeps only cards and status. */
  checkInMain?: boolean;
};

function Chip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "warn" | "ok" }) {
  const c = tone === "warn" ? { bg: "#fff7ed", fg: "#9a3412", bd: "#fed7aa" } : tone === "ok" ? { bg: "#ecfdf5", fg: "#065f46", bd: "#a7f3d0" } : { bg: "#f5f3ff", fg: "#4c1d95", bd: "#ddd6fe" };
  return (
    <span style={{ background: c.bg, color: c.fg, border: `1px solid ${c.bd}`, borderRadius: 999, padding: "2px 8px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "10px 12px", marginBottom: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: INK, marginBottom: 6 }}>{title}</div>
      {children}
    </div>
  );
}

function ChoiceButton({ selected, state, onClick, children, testId }: { selected: boolean; state?: "wrong" | "right"; onClick: () => void; children: React.ReactNode; testId?: string }) {
  const border = state === "right" ? "#059669" : state === "wrong" ? "#dc2626" : selected ? ACCENT : LINE;
  const bg = state === "right" ? "#ecfdf5" : state === "wrong" ? "#fef2f2" : selected ? "#f5f3ff" : "#fff";
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-testid={testId}
      onClick={onClick}
      style={{ display: "flex", alignItems: "flex-start", gap: 6, width: "100%", textAlign: "left", border: `2px solid ${border}`, background: bg, borderRadius: 10, padding: "7px 9px", fontSize: 13, color: INK, marginBottom: 6, cursor: "pointer" }}
    >
      <span aria-hidden style={{ width: 16, flexShrink: 0, fontWeight: 900, color: border }}>{state === "right" ? "✓" : state === "wrong" ? "✗" : selected ? "✓" : ""}</span>
      <span style={{ flex: 1 }}>{children}</span>
      {selected && state !== "right" && <span style={{ fontSize: 11, fontWeight: 700, color: border }}>{state === "wrong" ? "Look again" : "Selected"}</span>}
    </button>
  );
}

const QUESTION_LINE = /^question\s*=\s*.*$/m;

function lastRunFor(runs: AgentRunRecord[] | undefined, taskId: string): AgentRunRecord | undefined {
  return [...(runs ?? [])].reverse().find((r) => r.taskId === taskId);
}

/** Check step: the selected CARD's latest Run, so revisiting a card shows its
 *  claim (and any saved judgment) without a re-run. Falls back to the Run kept
 *  as a milestone behind that card's accepted check. */
function lastRunForCard(lab: AgentLabState | undefined, taskId: string, cardId: string): AgentRunRecord | undefined {
  const fromRuns = [...(lab?.runs ?? [])].reverse().find((r) => r.taskId === taskId && r.cardId === cardId);
  if (fromRuns) return fromRuns;
  const chk = [...(lab?.checks ?? [])].reverse().find((c) => c.cardId === cardId);
  return chk ? lab?.milestones?.[milestoneKey.check(chk.id)] : undefined;
}

function Counters({ run }: { run: AgentRunRecord }) {
  return (
    <div data-testid="agent-counters" style={{ fontSize: 12, color: MUTED, marginTop: 6 }}>
      AI function calls: <b style={{ color: INK }}>{run.calls}</b> · new model requests: <b style={{ color: INK }}>{run.newModelRequests}</b>
      {run.calls > 0 ? " (recording replayed)" : ""}
    </div>
  );
}

export function AgentLabPanel({ projectId, taskId, kind, lab, onAccepted, onNext, checkInMain }: Props) {
  const agentLab = useStore((s) => s.projects[projectId]?.agentLab);
  const code = useStore((s) => s.projects[projectId]?.codeBuffers?.[taskId]);
  const completed = useStore((s) => !!s.projects[projectId]?.completedTaskIds?.includes(taskId));
  const update = useStore((s) => s.agentLabUpdate);
  const setCode = useStore((s) => s.setCode);

  const selectedCard = kind === "debug" ? cardById(lab, lab.debugCard) : cardById(lab, agentLab?.selectedCard);
  const run = kind === "check" ? lastRunForCard(agentLab, taskId, selectedCard.id) : lastRunFor(agentLab?.runs, taskId);
  const runMatchesCard = !!run && run.cardId === selectedCard.id;
  const fixture = run?.replies.some((r) => r.source === "fixture");

  // ── card switching (never silently replaces a learner's own words) ──
  const [pendingCard, setPendingCard] = useState<string | null>(null);
  const isCanonical = (line: string) => lab.cards.some((c) => line.includes(JSON.stringify(c.prompt))) || line.includes(JSON.stringify(lab.starterPrompt));
  const pickCard = (id: string, force = false) => {
    const card = cardById(lab, id);
    const current = code ?? "";
    const m = current.match(QUESTION_LINE);
    if (m && !isCanonical(m[0]) && !force) {
      setPendingCard(id);
      return;
    }
    setPendingCard(null);
    update(projectId, (l) => ({ ...l, selectedCard: card.id }));
    if (m) setCode(projectId, taskId, current.replace(QUESTION_LINE, `question = ${JSON.stringify(card.prompt)}`));
  };

  const header = (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
      <Chip>Live AI is off · recorded practice</Chip>
      {fixture && <Chip tone="warn">Development fixture: not a real recording</Chip>}
    </div>
  );

  const counters = run ? <Counters run={run} /> : null;

  const replyBox = run && run.replies.length > 0 ? (
    <div data-testid="agent-reply" style={{ background: "#f8fafc", border: `1px solid ${LINE}`, borderRadius: 10, padding: "8px 10px", fontSize: 13, color: INK }}>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 4 }}>
        {fixture ? "Development fixture · not a real recording" : "Recorded reply · gpt-4o-mini · not a new request"} · {cardById(lab, run.cardId).label}
      </div>
      {run.replies.map((r, i) => (
        <div key={i} style={{ marginBottom: 2 }}>{run.replies.length > 1 ? `${i + 1}: ` : ""}{r.text}</div>
      ))}
    </div>
  ) : null;

  // Debug step: once the practice program is repaired, show the broken Run and
  // the repaired one side by side instead of a "why is there no reply?" prompt
  // that no longer matches the screen.
  const debugBefore = kind === "debug" ? (agentLab?.runs ?? []).find((r) => r.taskId === taskId && r.calls === 0) : undefined;
  const debugFixed = kind === "debug" && !!run && run.calls > 0 && !!debugBefore;

  const [showCards, setShowCards] = useState(kind !== "repeat");
  // Check step: once the chosen card has a run, the cards shrink to a row of
  // pills so the claim, excerpt and verdict fit the rail (the full question is
  // already on the editor's question line).
  const [expandCards, setExpandCards] = useState(false);
  const compactCards = kind === "check" && runMatchesCard && (run?.replies.length ?? 0) > 0 && !expandCards && !pendingCard;
  const checkedCards = new Set((agentLab?.checks ?? []).filter((c) => c.excerptVersion === lab.excerpt.version).map((c) => c.cardId));
  const cardPicker = kind !== "debug" && (compactCards ? (
    <Section title="Question cards">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        {lab.cards.map((c) => {
          const on = c.id === selectedCard.id;
          return (
            <button key={c.id} type="button" aria-pressed={on} title={c.prompt} data-testid={`agent-card-${c.id}`} onClick={() => pickCard(c.id)}
              style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999, border: `2px solid ${on ? ACCENT : LINE}`, background: on ? "#f5f3ff" : "#fff", color: INK }}>
              {c.label}{checkedCards.has(c.id) ? " ✓" : ""}
            </button>
          );
        })}
        <button type="button" onClick={() => setExpandCards(true)} style={{ fontSize: 12, color: ACCENT, fontWeight: 700, textDecoration: "underline" }}>Show questions</button>
      </div>
    </Section>
  ) : (
    <Section title={kind === "repeat" ? `Using ${selectedCard.label} (recorded: 3 replies)` : "Question cards"}>
      {kind === "repeat" ? (
        <div style={{ fontSize: 12, color: MUTED }}>
          Your step 2 program and card carry over.{" "}
          <button type="button" onClick={() => setShowCards((v) => !v)} style={{ color: ACCENT, fontWeight: 700, textDecoration: "underline" }}>
            {showCards ? "Hide cards" : "Change card"}
          </button>
        </div>
      ) : null}
      {showCards && <div style={{ marginTop: 4 }}>
        {lab.cards.map((c) => (
          <ChoiceButton key={c.id} selected={c.id === selectedCard.id} onClick={() => pickCard(c.id)} testId={`agent-card-${c.id}`}>
            <b>{c.label}.</b> {c.prompt}
          </ChoiceButton>
        ))}
      </div>}
      {pendingCard && (
        <div role="alertdialog" style={{ fontSize: 12, color: INK, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: 8 }}>
          Your question line has your own words. Replace it with {cardById(lab, pendingCard).label}'s question?
          <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <button type="button" onClick={() => pickCard(pendingCard, true)} style={{ fontWeight: 700, color: "#fff", background: ACCENT, borderRadius: 8, padding: "3px 10px" }}>Replace</button>
            <button type="button" onClick={() => setPendingCard(null)} style={{ fontWeight: 700, color: INK, border: `1px solid ${LINE}`, borderRadius: 8, padding: "3px 10px" }}>Keep mine</button>
          </div>
        </div>
      )}
      {kind === "check" && expandCards && runMatchesCard && (
        <button type="button" onClick={() => setExpandCards(false)} style={{ fontSize: 12, color: ACCENT, fontWeight: 700, textDecoration: "underline" }}>Hide questions</button>
      )}
    </Section>
  ));

  return (
    <div data-testid="agent-lab-panel" style={{ padding: "8px 6px 4px", color: INK }}>
      {header}
      {kind === "debug" && (
        <div style={{ fontSize: 12, fontWeight: 800, color: "#9a3412", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 10, padding: "6px 10px", marginBottom: 8 }}>
          Practice program. This isn't your code.
        </div>
      )}
      {kind === "repeat" && (
        <Prediction
          projectId={projectId}
          value={agentLab?.predictionTs !== undefined ? agentLab?.prediction : undefined}
          locked={predictionLocked(agentLab, taskId)}
          ranFirst={!!run && run.replies.length >= 3 && !predictedBefore(agentLab, run)}
        />
      )}
      {cardPicker}
      {kind === "request" && <OwnQuestion projectId={projectId} saved={agentLab?.ownQuestionPending} />}
      {debugFixed ? (
        <Section title="Before and after your fix">
          <div data-testid="agent-debug-before" style={{ fontSize: 12.5, color: INK, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: "6px 8px", marginBottom: 6 }}>
            <b>Before:</b> AI function calls: 0 · no reply{debugBefore?.sawCoroutine ? " · it printed an object and Python warned 'never awaited'" : ""}.
          </div>
          <div data-testid="agent-debug-after" style={{ fontSize: 12.5, color: INK, marginBottom: 4 }}><b>After:</b></div>
          {replyBox}
          {counters}
          <div style={{ fontSize: 12, color: INK, marginTop: 6 }}>
            Fixed means the request ran. It doesn't mean the reply is <b>true</b>: that still needs checking against a source, like in step 6.
          </div>
        </Section>
      ) : (run && (kind !== "check" || !runMatchesCard) && !(kind === "check" && checkInMain)) || kind === "debug" ? (
        <Section title="Last run">
          {run ? replyBox ?? <div style={{ fontSize: 13, color: MUTED }}>No reply came back.</div> : <div style={{ fontSize: 13, color: MUTED }}>Run your program to see what comes back.</div>}
          {counters}
          {kind === "repeat" && run && run.replies.length >= 3 && <RepeatResult run={run} prediction={predictedBefore(agentLab, run) ? agentLab?.prediction : undefined} />}
        </Section>
      ) : null}
      {kind !== "check" && completed && onNext && (
        <button type="button" onClick={onNext} data-testid="agent-next" style={{ margin: "2px 0 8px", fontSize: 13, fontWeight: 800, color: "#fff", background: "#059669", borderRadius: 10, padding: "6px 14px" }}>Step done · Next step →</button>
      )}
      {kind === "debug" && (debugBefore || (run && run.calls === 0)) && <Investigate projectId={projectId} taskId={taskId} chosen={agentLab?.investigate?.[taskId]} fixed={!!debugFixed} />}
      {kind === "check" && checkInMain && (
        <CheckStatus run={runMatchesCard ? run : undefined} cardLabel={selectedCard.label} accepted={checkedCards.has(selectedCard.id)} completed={completed} onNext={onNext} />
      )}
      {kind === "check" && !checkInMain && (
        <CheckPanel
          projectId={projectId}
          lab={lab}
          run={runMatchesCard ? run : undefined}
          cardLabel={selectedCard.label}
          completed={completed}
          onAccepted={onAccepted}
          onNext={onNext}
          counters={counters}
        />
      )}
    </div>
  );
}

function OwnQuestion({ projectId, saved }: { projectId: string; saved?: string }) {
  const update = useStore((s) => s.agentLabUpdate);
  const [text, setText] = useState(saved ?? "");
  return (
    <Section title="Your own question (for later)">
      <div style={{ fontSize: 12, color: MUTED, marginBottom: 6 }}>Asking your own question needs live AI. Save one now to try later.</div>
      <textarea
        aria-label="Your own question"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        style={{ width: "100%", fontSize: 13, border: `1px solid ${LINE}`, borderRadius: 8, padding: 6, color: INK }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
        <button
          type="button"
          disabled={!text.trim() || text.trim() === saved}
          onClick={() => update(projectId, (l) => ({ ...l, ownQuestionPending: text.trim() }))}
          style={{ fontSize: 12, fontWeight: 700, color: "#fff", background: ACCENT, borderRadius: 8, padding: "3px 10px", opacity: !text.trim() || text.trim() === saved ? 0.5 : 1 }}
        >
          Save for later
        </button>
        {saved && <Chip>Saved · pending live AI</Chip>}
      </div>
    </Section>
  );
}

const PREDICTIONS = ["All three the same", "Some different", "All three different"];

function Prediction({ projectId, value, locked, ranFirst }: { projectId: string; value?: string; locked: boolean; ranFirst: boolean }) {
  const update = useStore((s) => s.agentLabUpdate);
  return (
    <Section title="Prediction (not marked)">
      <div style={{ fontSize: 12, color: MUTED, marginBottom: 6 }}>If you ask the same question three times, the replies will be…</div>
      {PREDICTIONS.map((p) => (
        <ChoiceButton key={p} selected={value === p} onClick={() => { if (!locked) update(projectId, (l) => ({ ...l, prediction: p, predictionTs: Date.now() })); }} testId={`agent-predict-${p}`}>
          {p}
        </ChoiceButton>
      ))}
      {locked
        ? <div style={{ fontSize: 11, color: MUTED }}>Your prediction is kept as you made it.</div>
        : ranFirst
          ? <div data-testid="agent-ran-first" style={{ fontSize: 12, color: "#9a3412" }}>{value ? "Prediction saved. Now Run again: the earlier Run came before it, so it can't test it." : "That Run came before a prediction, so it can't test one. Choose a prediction, then Run again."}</div>
          : <div style={{ fontSize: 11, color: MUTED }}>Choose before you Run. A Run won't start until you do.</div>}
    </Section>
  );
}

function RepeatResult({ run, prediction }: { run: AgentRunRecord; prediction?: string }) {
  const distinct = new Set(run.replies.map((r) => r.hash)).size;
  return (
    <div data-testid="agent-repeat-result" style={{ marginTop: 8, fontSize: 13, color: INK }}>
      <div>These three replies: <b>{distinct}</b> different wording{distinct === 1 ? "" : "s"} out of 3.</div>
      {prediction
        ? <div style={{ color: MUTED, fontSize: 12 }}>Your prediction, made before this Run: {prediction}</div>
        : <div style={{ color: MUTED, fontSize: 12 }}>No prediction was made before this Run.</div>}
      {distinct === 1 && <div style={{ fontSize: 12, marginTop: 4 }}>All three replies matched this time. That can happen.</div>}
    </div>
  );
}

const INVESTIGATE = [
  { id: "never-ran", label: "The AI function never ran, so nothing was asked", ok: true, fb: "Yes. Without `await`, the AI function never ran: 0 calls, and Python warned 'never awaited'." },
  { id: "too-slow", label: "The AI took too long to answer", ok: false, fb: "If the function had run, 'AI function calls' would show 1." },
  { id: "too-long", label: "The question was too long to send", ok: false, fb: "Long questions are fine. Check the calls counter." },
];

function Investigate({ projectId, taskId, chosen, fixed }: { projectId: string; taskId: string; chosen?: string; fixed: boolean }) {
  const update = useStore((s) => s.agentLabUpdate);
  const pick = INVESTIGATE.find((x) => x.id === chosen);
  return (
    <Section title={fixed ? "Investigate: why was there no reply before your fix?" : "Investigate: why is there no reply?"}>
      {INVESTIGATE.map((x) => (
        <ChoiceButton
          key={x.id}
          selected={chosen === x.id}
          state={chosen === x.id ? (x.ok ? "right" : "wrong") : undefined}
          onClick={() => update(projectId, (l) => ({ ...l, investigate: { ...(l.investigate ?? {}), [taskId]: x.id } }))}
          testId={`agent-investigate-${x.id}`}
        >
          {x.label}
        </ChoiceButton>
      ))}
      {pick && <div style={{ fontSize: 12, color: pick.ok ? "#065f46" : "#9a3412" }}>{pick.fb}</div>}
      <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>{fixed ? "Not marked." : "Not marked. Then fix the program and Run it."}</div>
    </Section>
  );
}

const VERDICTS: { v: Verdict; label: string }[] = [
  { v: "supported", label: "Supported" },
  { v: "contradicted", label: "Contradicted" },
  { v: "not-covered", label: "Not covered" },
];

function CheckPanel({
  projectId, lab, run, cardLabel, completed, onAccepted, onNext, counters, wide = false,
}: {
  projectId: string;
  lab: LabConfig;
  run?: AgentRunRecord;
  cardLabel: string;
  completed: boolean;
  onAccepted: () => void;
  onNext?: () => void;
  counters: React.ReactNode;
  /** Main-area layout: verdict + evidence beside the excerpt. */
  wide?: boolean;
}) {
  const update = useStore((s) => s.agentLabUpdate);
  const checks = useStore((s) => s.projects[projectId]?.agentLab?.checks);
  const reply = run?.replies[0];
  const card = run ? cardById(lab, run.cardId) : undefined;
  const key = reply?.turnId && card ? card.keys[reply.turnId] : undefined;
  const accepted = reply ? [...(checks ?? [])].reverse().find((c) => c.replyHash === reply.hash && c.cardId === run?.cardId && c.excerptVersion === lab.excerpt.version) : undefined;

  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [sentences, setSentences] = useState<number[]>([]);
  const [words, setWords] = useState<string[]>([]);
  const [readAll, setReadAll] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  const subKey = JSON.stringify({ verdict, sentences: [...sentences].sort(), words: [...words].sort(), readAll });
  const resetFor = useMemo(() => reply?.hash, [reply?.hash]);
  const [seenFor, setSeenFor] = useState(resetFor);
  if (seenFor !== resetFor) {
    // A different reply (new card / new run): the old judgment no longer applies.
    setSeenFor(resetFor);
    setVerdict(null); setSentences([]); setWords([]); setReadAll(false); setAttempts(0); setFeedback(null); setLastWrong(null);
  }

  if (!run || !reply) {
    const refused = !!run?.refusedPrompts?.length;
    return (
      <Section title="Check the highlighted claim">
        <div data-testid="agent-no-reply" style={{ fontSize: 13, color: run ? "#9a3412" : MUTED }}>
          {!run
            ? `Run the program with ${cardLabel}'s question first. Its claim appears here to check.`
            : refused
              ? `No reply came back. Your edited question wasn't sent anywhere: this practice only has recordings for ${cardLabel}'s exact question. Put it back, or pick another card.`
              : "No reply came back. Read the error in the console, fix it, and run again."}
        </div>
        {counters}
      </Section>
    );
  }
  if (!key) {
    return (
      <Section title="Check the highlighted claim">
        <div style={{ fontSize: 13, color: MUTED }}>This reply has no reviewed key yet, so it can't be checked here. Tell your teacher.</div>
      </Section>
    );
  }

  const canCheck = !!verdict && (verdict === "not-covered" ? words.length > 0 && readAll : sentences.length > 0) && !accepted && subKey !== lastWrong;
  const submit = () => {
    if (!verdict) return;
    const sub: Submission = { verdict, sentences, missingWords: words, readAll };
    const n = attempts + 1;
    const res = judge(key, sub, n, lab.excerpt.sentences.length);
    setAttempts(n);
    setFeedback({ ok: res.accepted, text: res.message });
    if (!res.accepted) { setLastWrong(subKey); return; }
    const checkId = `chk-${Date.now().toString(36)}`;
    update(projectId, (l) => ({
      ...l,
      milestones: { ...(l.milestones ?? {}), [milestoneKey.check(checkId)]: run },
      checks: [...(l.checks ?? []), {
        id: checkId,
        ts: Date.now(),
        runId: run.id,
        cardId: run.cardId,
        cassetteId: run.cassetteId,
        turnId: reply.turnId ?? "",
        replyHash: reply.hash,
        excerptId: lab.excerpt.id,
        excerptVersion: lab.excerpt.version,
        verdict,
        sentences: verdict === "not-covered" ? [] : [...sentences].sort((a, b) => a - b),
        missingWords: verdict === "not-covered" ? words : [],
        attempts: n,
        firstTry: n === 1,
        fixture: reply.source === "fixture",
        message: res.message,
      }],
    }));
    onAccepted();
  };

  const isAccepted = !!accepted;
  // Once accepted, the panel shows the saved judgment (verdict, evidence,
  // missing words), never the empty local selection a reload or revisit starts with.
  const shownVerdict: Verdict | null = accepted ? accepted.verdict : verdict;
  const shownSentences = accepted ? accepted.sentences : sentences;
  const shownWords = accepted ? accepted.missingWords : words;
  const shownReadAll = accepted ? accepted.verdict === "not-covered" : readAll;
  const tappable = verdict === "supported" || verdict === "contradicted";

  const claimBar = (
    <div data-testid="agent-claim-bar" style={{ position: wide ? "static" : "sticky", top: 0,zIndex: 2, background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "8px 12px", marginBottom: 8, boxShadow: "0 2px 6px rgba(31,41,55,0.08)" }}>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 4 }}>
        <b style={{ color: INK }}>Claim to check</b> · {reply.source === "fixture" ? "Development fixture · not a real recording" : "Recorded reply · gpt-4o-mini · not a new request"} · {cardLabel}
      </div>
      <div data-testid="agent-claim" style={{ fontSize: wide ? 16 : 14, color: INK, background: "#fef9c3", borderRadius: 6, padding: "4px 6px" }}>
        {key.claim}
      </div>
      {hashText(key.claim) !== reply.hash && reply.text !== key.claim ? <details style={{ fontSize: 12, color: MUTED, marginTop: 4 }}><summary>Read the full recorded reply</summary><p>{reply.text}</p></details> : null}
      {counters}
    </div>
  );

  // Order of work, top to bottom: 1 verdict → 2 evidence → Check. The excerpt
  // sits BESIDE these (wide) or after them (rail), never between the learner
  // and the verdict they have to choose first.
  const verdictAndEvidence = (
    <div>
      <Section title="1 · Choose a verdict">
        {VERDICTS.map(({ v, label }) => (
          <ChoiceButton
            key={v}
            selected={shownVerdict === v}
            state={isAccepted && accepted?.verdict === v ? "right" : verdict === v && lastWrong === subKey ? "wrong" : undefined}
            onClick={() => { if (!isAccepted) { setVerdict(v); setFeedback(null); } }}
            testId={`agent-verdict-${v}`}
          >
            {label}
          </ChoiceButton>
        ))}
      </Section>
      <Section title="2 · Show your evidence">
        {!shownVerdict && <div style={{ fontSize: 12.5, color: MUTED }}>Choose a verdict first. Then show what in the excerpt proves it.</div>}
        {(shownVerdict === "supported" || shownVerdict === "contradicted") && (
          <div data-testid="agent-evidence-hint" style={{ fontSize: 12.5, color: INK }}>
            {isAccepted
              ? `Your evidence: sentence ${shownSentences.join(" and ")}.`
              : shownSentences.length
                ? `Selected: sentence ${[...shownSentences].sort((a, b) => a - b).join(", ")}. Tap again to unselect.`
                : `Tap the sentence(s) in the excerpt ${wide ? "beside this" : "below"} that ${shownVerdict === "supported" ? "back" : "conflict with"} the claim.`}
          </div>
        )}
        {shownVerdict === "not-covered" && (
          <div>
            <div style={{ fontSize: 12.5, color: INK, margin: "0 0 4px" }}>{isAccepted ? "Words the excerpt doesn't settle:" : "Tap the word(s) in the claim that the excerpt doesn't settle."}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {claimWords(key.claim).map((w, i) => {
                const on = shownWords.includes(w);
                return (
                  <button key={`${w}-${i}`} type="button" aria-pressed={on} data-testid={`agent-word-${w}`} disabled={isAccepted}
                    onClick={() => setWords((cur) => (cur.includes(w) ? cur.filter((x) => x !== w) : [...cur, w]))}
                    style={{ fontSize: 12, padding: "2px 7px", borderRadius: 999, border: `1.5px solid ${on ? ACCENT : LINE}`, background: on ? "#f5f3ff" : "#fff", color: INK }}>
                    {w}
                  </button>
                );
              })}
            </div>
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, marginTop: 6, color: INK }}>
              <input type="checkbox" checked={shownReadAll} disabled={isAccepted} onChange={(e) => setReadAll(e.target.checked)} data-testid="agent-readall" />
              I read all {lab.excerpt.sentences.length} sentences of this excerpt (v{lab.excerpt.version}).
            </label>
            {!isAccepted && !readAll && words.length > 0 && <div style={{ fontSize: 11, color: MUTED }}>Read every sentence first.</div>}
          </div>
        )}
        {!isAccepted && (
          <button type="button" disabled={!canCheck} onClick={submit} data-testid="agent-check"
            style={{ marginTop: 10, fontSize: 13, fontWeight: 800, color: "#fff", background: ACCENT, borderRadius: 10, padding: "6px 14px", opacity: canCheck ? 1 : 0.45 }}>
            Check
          </button>
        )}
        {feedback && !isAccepted && (
          <div role="status" data-testid="agent-feedback" style={{ marginTop: 6, fontSize: 13, color: feedback.ok ? "#065f46" : "#9a3412" }}>{feedback.text}</div>
        )}
        {isAccepted && (
          <div role="status" data-testid="agent-accepted" style={{ marginTop: 8, fontSize: 13, color: "#065f46", fontWeight: 700 }}>
            {accepted?.message}
            <div style={{ fontWeight: 500, color: MUTED, fontSize: 11 }}>Saved to your Check Log{accepted?.firstTry ? " · first try" : ` · after ${accepted?.attempts} tries`}.</div>
            {completed && onNext && (
              <button type="button" onClick={onNext} style={{ marginTop: 6, fontSize: 13, fontWeight: 800, color: "#fff", background: "#059669", borderRadius: 10, padding: "5px 12px" }}>Next step →</button>
            )}
          </div>
        )}
      </Section>
    </div>
  );

  const excerpt = (
    <Section title={`The excerpt · ${lab.excerpt.title}`}>
      <ol style={{ margin: 0, paddingLeft: 0, listStyle: "none" }}>
        {lab.excerpt.sentences.map((s, i) => {
          const num = i + 1;
          const on = shownSentences.includes(num);
          return (
            <li key={num}>
              <button
                type="button"
                disabled={!tappable || isAccepted}
                aria-pressed={on}
                data-testid={`agent-sentence-${num}`}
                onClick={() => setSentences((cur) => (cur.includes(num) ? cur.filter((x) => x !== num) : [...cur, num]))}
                style={{ display: "flex", gap: 8, textAlign: "left", width: "100%", fontSize: wide ? 14 : 12.5, lineHeight: 1.4, color: INK, padding: wide ? "4px 8px" : "3px 6px", borderRadius: 6, border: `1.5px solid ${on ? ACCENT : "transparent"}`, background: on ? "#f5f3ff" : "transparent", cursor: tappable && !isAccepted ? "pointer" : "default" }}
              >
                <span style={{ fontWeight: 800, color: on ? ACCENT : MUTED, width: 18, flexShrink: 0 }}>{num}</span>
                <span>{s}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </Section>
  );

  if (wide) {
    // Keep the claim above two independently scrollable columns. Long
    // evidence controls and a long source cannot push the claim off screen.
    return (
      <div style={{ display: "grid", gridTemplateColumns: "minmax(210px, 0.85fr) minmax(0, 1fr)", gridTemplateRows: "auto minmax(0, 1fr)", gap: 10, height: "100%", minHeight: 0 }}>
        <div style={{ gridColumn: "1 / -1" }}>{claimBar}</div>
        {/* Height-capped to the workspace (viewport minus the header, the
            compact editor and the console) and scrollable itself, so a desk
            taller than a short screen can never hide its own Check button. */}
        <div data-testid="agent-check-desk" style={{ minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
          {verdictAndEvidence}
        </div>
        <div data-testid="agent-source-scroll" style={{ minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>{excerpt}</div>
      </div>
    );
  }
  return (
    <>
      {claimBar}
      {verdictAndEvidence}
      {excerpt}
    </>
  );
}

/** Check step, rail side: cards stay in the rail; this only says where the
 *  checking happens and how the selected card stands. */
function CheckStatus({ run, cardLabel, accepted, completed, onNext }: { run?: AgentRunRecord; cardLabel: string; accepted: boolean; completed: boolean; onNext?: () => void }) {
  return (
    <Section title="Check the claim">
      <div data-testid="agent-check-status" style={{ fontSize: 12.5, color: INK }}>
        {!run
          ? `Run your program with ${cardLabel}'s question. The claim and the excerpt then open beside your code.`
          : run.replies.length === 0
            ? "No reply came back, so there is nothing to check yet. See the workspace beside your code."
            : accepted
              ? `✓ ${cardLabel} is checked. Try another card, or go on.`
              : "Check the claim in the workspace beside your code: verdict, then evidence."}
      </div>
      {run && <Counters run={run} />}
      {completed && onNext && (
        <button type="button" onClick={onNext} data-testid="agent-next" style={{ marginTop: 8, fontSize: 13, fontWeight: 800, color: "#fff", background: "#059669", borderRadius: 10, padding: "6px 14px" }}>Step done · Next step →</button>
      )}
    </Section>
  );
}

/** Check step, main side: the claim, the source and the verdict get the
 *  space of the main area (beside the code and its console), not the rail. */
export function AgentCheckWorkspace({ projectId, taskId, lab, onAccepted, onNext }: Omit<Props, "kind" | "checkInMain">) {
  const agentLab = useStore((s) => s.projects[projectId]?.agentLab);
  const completed = useStore((s) => !!s.projects[projectId]?.completedTaskIds?.includes(taskId));
  const selectedCard = cardById(lab, agentLab?.selectedCard);
  const matching = lastRunForCard(agentLab, taskId, selectedCard.id);
  return (
    <div data-testid="agent-check-workspace" style={{ padding: "10px 12px", color: INK, background: "#faf9fe", height: "100%", minHeight: 0 }}>
      <CheckPanel
        projectId={projectId}
        lab={lab}
        run={matching}
        cardLabel={selectedCard.label}
        completed={completed}
        onAccepted={onAccepted}
        onNext={onNext}
        counters={matching ? <Counters run={matching} /> : null}
        wide
      />
    </div>
  );
}
