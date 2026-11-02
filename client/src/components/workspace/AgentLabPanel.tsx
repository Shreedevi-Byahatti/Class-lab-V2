/**
 * Quiz Master board (Grades 6-8, M7 L1 "Ask It Anything"): everything the child
 * answers or chooses in a code step, on the MAIN board under the code editor
 * (rule book R2: the rail is the step list and the instruction only).
 *
 * Rules live in lib/agent/quizMasterLab.ts (pure, tested); this file renders
 * them and records what the learner did. Words follow the rule book §5: "the
 * AI", no model names, no platform counters.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/store";
import { MistakeLogChip } from "@/components/workspace/MistakeLog";
import { LabBoardBand, LabBoardNavContext, LabBoardStrip, LabBoardSteps, LabBoardTitleBar, type BandForward, type ChromeStep } from "@/components/workspace/LabBoardChrome";
import "@/components/workspace/LabBoardChrome.css";
import {
  brokenKey,
  cardsForStep,
  cardById,
  DIAGNOSES,
  diagnosisRight,
  judge,
  keyForReply,
  logCaughtMistake,
  sentOtherQuestion,
  milestoneKey,
  predictedBefore,
  predictionLocked,
  VERDICT_LABEL,
  type AgentLabState,
  type AgentPanelKind,
  type AgentRunRecord,
  type LabConfig,
  type Verdict,
} from "@/lib/agent/quizMasterLab";

const INK = "#1f2937";
const MUTED = "#5b6475";
const LINE = "#e6e3f0";
const ACCENT = "#6d28d9";
const OK = "#065f46";
const WARN = "#9a3412";

type Props = {
  projectId: string;
  taskId: string;
  kind: AgentPanelKind;
  lab: LabConfig;
  /** The step's instruction: the board's headline (never shown in the rail). */
  instruction?: string;
  /** Marks the step complete (a board action finished it). */
  onAccepted: () => void;
};

function Box({ title, children, testId }: { title?: string; children: React.ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "10px 12px", marginBottom: 8 }}>
      {title && <div style={{ fontSize: 12.5, fontWeight: 800, color: INK, marginBottom: 6 }}>{title}</div>}
      {children}
    </div>
  );
}

/** A choice. Neutral until checked (rule book §7.6): right/wrong show only
 *  after a marked check, with words, not colour alone. */
function Choice({ selected, state, onClick, children, testId, disabled }: { selected: boolean; state?: "wrong" | "right"; onClick: () => void; children: React.ReactNode; testId?: string; disabled?: boolean }) {
  const border = state === "right" ? "#059669" : state === "wrong" ? "#dc2626" : selected ? ACCENT : LINE;
  const bg = state === "right" ? "#ecfdf5" : state === "wrong" ? "#fef2f2" : selected ? "#f5f3ff" : "#fff";
  return (
    <button type="button" aria-pressed={selected} data-testid={testId} onClick={onClick} disabled={disabled}
      style={{ display: "flex", alignItems: "center", gap: 8, textAlign: "left", border: `2px solid ${border}`, background: bg, borderRadius: 10, padding: "6px 10px", fontSize: 13.5, color: INK, cursor: disabled ? "default" : "pointer" }}>
      <span style={{ flex: 1 }}>{children}</span>
      {state === "right" && <span style={{ fontSize: 12, fontWeight: 800, color: "#059669" }}>✓ Right</span>}
      {state === "wrong" && <span style={{ fontSize: 12, fontWeight: 800, color: "#dc2626" }}>✗ Not this one</span>}
    </button>
  );
}

function runsFor(lab: AgentLabState | undefined, taskId: string): AgentRunRecord[] {
  return (lab?.runs ?? []).filter((r) => r.taskId === taskId);
}
const lastOf = <T,>(xs: T[]) => xs[xs.length - 1];

function ReplyBox({ run, label = "Recorded reply" }: { run: AgentRunRecord; label?: string }) {
  return (
    <div data-testid="agent-reply" style={{ background: "#f8fafc", border: `1px solid ${LINE}`, borderRadius: 10, padding: "8px 10px", fontSize: 14, color: INK }}>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 4 }}>{run.mode === "LIVE" ? "Live reply" : label}</div>
      {run.replies.map((r, i) => <div key={i} style={{ whiteSpace: "pre-wrap" }}>{run.replies.length > 1 ? `${i + 1}: ` : ""}{r.text}</div>)}
    </div>
  );
}

const PROMPT_LINE = /^prompt\s*=\s*.*$/m;
/** The text inside the prompt line's quotes (either kind), or the raw rest. */
const promptValue = (line: string) => {
  const rest = line.replace(/^prompt\s*=\s*/, "").replace(/\s+#.*$/, "").trim();
  const q = /^(["'])(.*)\1$/.exec(rest);
  return (q ? q[2] : rest).trim();
};

/** Opens the step's code tab. The board lives in the Lab tab (the BlockLab
 *  slot) and works on what the code printed; the code has its own full-height
 *  .py tab, like the hero comic lesson. So "go and write/run the code" is a
 *  button on the band, not a hint. */
export const QmOpenCodeContext = createContext<(() => void) | undefined>(undefined);
function useToCode() {
  const open = useContext(QmOpenCodeContext);
  return (label: string): BandForward => (open ? { kind: "next", label: `${label} →`, onClick: open } : { kind: "hint", label });
}

/** Why the last Run of this step isn't done yet, the same words the console
 *  got. A Run that sends the child to the Lab without finishing the step must
 *  say why HERE: the console is on the code tab. Empty once a Run passes. */
export const QmRunNoteContext = createContext<string | undefined>(undefined);
function RunNote() {
  const note = useContext(QmRunNoteContext);
  if (!note) return null;
  return (
    <div data-testid="qm-run-note" role="status" style={{ fontSize: 13, fontWeight: 700, color: WARN, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: "6px 10px", marginBottom: 8, textAlign: "center" }}>
      Your last Run: {note}
    </div>
  );
}

export function QmBoard({ projectId, taskId, kind, lab, onAccepted }: Props) {
  const agentLab = useStore((s) => s.projects[projectId]?.agentLab);
  const completed = useStore((s) => !!s.projects[projectId]?.completedTaskIds?.includes(taskId));
  // Every step's board is a full board in the standard Lab chrome (its own
  // title bar, steps and band), one question per screen, with the step's code
  // under it.
  if (kind === "check") return <CheckBoard projectId={projectId} taskId={taskId} lab={lab} agentLab={agentLab} completed={completed} onAccepted={onAccepted} />;
  if (kind === "request") return <PromptBoard projectId={projectId} taskId={taskId} lab={lab} agentLab={agentLab} completed={completed} />;
  if (kind === "repeat") return <RepeatBoard projectId={projectId} taskId={taskId} agentLab={agentLab} completed={completed} onAccepted={onAccepted} />;
  return <DebugBoard projectId={projectId} taskId={taskId} agentLab={agentLab} completed={completed} onAccepted={onAccepted} />;
}

/** A Quiz Master board in the standard Lab chrome (LabBoardChrome): strip,
 *  title bar (the step, N of M, ‹ ›), the board's own steps, ONE screen, and
 *  the band (back a screen; one forward thing). The step-6 check board draws
 *  the same zones itself. */
function QmFrame({ testId, steps, at, view, onView, forward, status, middle, hideNote, children }: {
  testId: string; steps: ChromeStep[]; at: number; view: number; onView: (n: number) => void;
  forward: BandForward | null; status?: React.ReactNode; middle?: React.ReactNode; children: React.ReactNode;
  /** the screen already says why the last Run failed: no second copy */
  hideNote?: boolean;
}) {
  return (
    <div className="lab-frame" data-testid={testId} style={{ background: "#faf9fe" }}>
      <LabBoardStrip count={steps.length} at={view} />
      <LabBoardTitleBar track={{ steps, at: view }} />
      <LabBoardSteps steps={steps} at={view} onBack={(i) => onView(i)} />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "10px 20px" }} data-testid="qm-screen">
        <div style={{ maxWidth: 720, margin: "0 auto" }}>{!hideNote && <RunNote />}{children}</div>
      </div>
      <LabBoardBand onBack={view > 0 ? () => onView(view - 1) : undefined}
        forward={view < at ? { kind: "next", label: "Next →", onClick: () => onView(view + 1) } : forward}
        status={status} middle={middle} />
    </div>
  );
}
const qmHeading = (t: string) => <h3 style={{ margin: "0 0 6px", fontSize: 16.5, fontWeight: 900, color: INK, textAlign: "center" }}>{t}</h3>;
/** The screen the board shows: the furthest one reached, unless the child has
 *  stepped back; any new progress brings it forward again. */
function useQmView(at: number) {
  const [view, setView] = useState(at);
  const [seenAt, setSeenAt] = useState(at);
  if (seenAt !== at) { setSeenAt(at); setView(at); }
  return [Math.min(view, at), setView] as const;
}

/* ── step 3 · your first prompt ───────────────────────────────────────────── */
function PromptBoard({ projectId, taskId, lab, agentLab, completed }: { projectId: string; taskId: string; lab: LabConfig; agentLab?: AgentLabState; completed: boolean }) {
  const update = useStore((s) => s.agentLabUpdate);
  const setCode = useStore((s) => s.setCode);
  const code = useStore((s) => s.projects[projectId]?.codeBuffers?.[taskId]);
  const cards = cardsForStep(lab, taskId);
  const runs = runsFor(agentLab, taskId);
  const run = lastOf(runs);
  const sent = new Set(runs.filter((r) => r.calls > 0 && r.replies.length).flatMap((r) => r.prompts.map((p) => p.trim())).filter(Boolean));
  const [pending, setPending] = useState<string | null>(null);
  const pick = (id: string, force = false) => {
    const card = cardById(lab, id);
    const current = code ?? "";
    const m = current.match(PROMPT_LINE);
    const value = m ? promptValue(m[0]) : "";
    const own = !!value && !cards.some((c) => c.prompt.trim() === value);
    if (own && !force) { setPending(id); return; }
    setPending(null);
    update(projectId, (l) => ({ ...l, selectedCard: card.id }));
    const line = `prompt = ${JSON.stringify(card.prompt)}`;
    setCode(projectId, taskId, m ? current.replace(PROMPT_LINE, line) : `${line}\n${current}`);
  };
  // A card would replace the child's own words: ask first (on whichever
  // screen the card was tapped).
  const replaceAsk = pending && (
    <div role="alertdialog" style={{ fontSize: 12.5, color: INK, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: 8, marginTop: 6 }}>
      Your prompt line has your own words. Replace them with this prompt card?
      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
        <button type="button" onClick={() => pick(pending, true)} style={{ fontWeight: 700, color: "#fff", background: ACCENT, borderRadius: 8, padding: "3px 10px" }}>Replace</button>
        <button type="button" onClick={() => setPending(null)} style={{ fontWeight: 700, color: INK, border: `1px solid ${LINE}`, borderRadius: 8, padding: "3px 10px" }}>Keep mine</button>
      </div>
    </div>
  );
  const nav = useContext(LabBoardNavContext);
  const toCode = useToCode();
  // 0 your prompt · 1 its reply · 2 a second, different prompt and its reply.
  const at = Math.min(sent.size, 2);
  const [view, setView] = useQmView(at);
  const lastReply = lastOf(runs.filter((r) => r.replies.length > 0));
  // What went wrong on the last Run, on whatever screen is showing.
  const problem = !run ? null
    : run.refusedPrompts?.length ? <div data-testid="agent-refused" style={{ fontSize: 13, color: WARN }}>Your own prompt wasn't sent: live AI is off today. Use a prompt card.</div>
    : run.aiFailed ? <div data-testid="agent-ai-failed" style={{ fontSize: 13, color: WARN }}>{run.aiFailed}</div>
    : run.calls === 0 && run.crashed ? <div data-testid="agent-crashed" style={{ fontSize: 13, color: WARN }}>Your program stopped with an error before it sent anything. Read the red error, fix that line, then Run again.</div>
    : run.calls === 0 ? (
      <div style={{ fontSize: 13, color: WARN }}>
        No prompt was sent to the AI.{" "}
        {run.sawCoroutine ? "In Python, ai.ask does nothing until you await it." : <>Your code needs the line that sends it: <code>answer = await ai.ask(prompt)</code></>}
      </div>
    ) : null;
  const counter = <div data-testid="agent-prompts-sent" style={{ fontSize: 12.5, color: MUTED, marginTop: 8, textAlign: "center" }}>Different prompts sent: <b style={{ color: INK }}>{Math.min(sent.size, 2)} of 2</b></div>;
  const forward: BandForward = completed && nav.onNext ? { kind: "finish", label: "Next step →", onClick: nav.onNext }
    : at === 0 ? toCode("Write the code")
      : toCode("Change the prompt");
  return (
    <QmFrame testId="qm-prompt-frame" hideNote={!!problem} middle={<MistakeLogChip projectId={projectId} allowStatus={false} openUp />} steps={PROMPT_STEPS} at={at} view={view} onView={setView} forward={forward}
      status={completed ? <span data-testid="qm-saved">✓ Saved</span> : undefined}>
      {view === 0 && (
        <div data-testid="qm-prompt-cards">
          {qmHeading(lab.live ? "Write your own prompt, or tap a card" : "Tap a prompt card")}
          <div style={{ display: "grid", gap: 6 }}>
            {cards.map((c) => (
              <Choice key={c.id} selected={agentLab?.selectedCard === c.id} onClick={() => pick(c.id)} testId={`agent-card-${c.id}`}>
                <b>{c.label.replace("Prompt card ", "")}.</b> {c.prompt}{sent.has(c.prompt) ? <span style={{ color: OK, fontWeight: 700 }}> · sent</span> : null}
              </Choice>
            ))}
          </div>
          {replaceAsk}
          <div style={{ fontSize: 12.5, color: MUTED, marginTop: 8, textAlign: "center" }}>Then add <code>answer = await ai.ask(prompt)</code> and Run.</div>
          {problem && <div style={{ marginTop: 6 }}>{problem}</div>}
        </div>
      )}
      {view >= 1 && lastReply && (
        <div>
          {qmHeading(view === 1 ? "What came back" : "Two prompts, two replies")}
          {view === 1 ? <ReplyBox run={lastReply} /> : (
            // the last reply to each of the two different prompts, side by side in time
            <div style={{ display: "grid", gap: 8 }} data-testid="qm-two-replies">
              {[...sent].slice(-2).map((p) => {
                const r = lastOf(runs.filter((x) => x.calls > 0 && x.replies.length > 0 && x.prompts.some((q) => q.trim() === p)));
                return r ? (
                  <div key={p}>
                    <div style={{ fontSize: 12, color: MUTED, marginBottom: 2 }}>Prompt: <b style={{ color: INK }}>{p}</b></div>
                    <ReplyBox run={r} />
                  </div>
                ) : null;
              })}
            </div>
          )}
          {problem && <div style={{ marginTop: 6 }}>{problem}</div>}
          {view === 1 && !completed && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 13, color: INK, textAlign: "center", marginBottom: 6 }}>Now change the prompt, or tap the other card, then Run again.</div>
              {/* the card(s) not sent yet, right here (the full list is on the first screen) */}
              <div style={{ display: "grid", gap: 6 }}>
                {cards.filter((c) => !sent.has(c.prompt)).map((c) => (
                  <Choice key={c.id} selected={agentLab?.selectedCard === c.id} onClick={() => pick(c.id)} testId={`agent-card-${c.id}`}>
                    <b>{c.label.replace("Prompt card ", "")}.</b> {c.prompt}
                  </Choice>
                ))}
              </div>
              {replaceAsk}
            </div>
          )}
          {counter}
        </div>
      )}
    </QmFrame>
  );
}
const PROMPT_STEPS: ChromeStep[] = [
  { label: "Your prompt", icon: "✍️" },
  { label: "First reply", icon: "💬" },
  { label: "Another prompt", icon: "🔁" },
];

/* ── step 4 · ask it again ────────────────────────────────────────────────── */
function RepeatBoard({ projectId, taskId, agentLab, completed, onAccepted }: { projectId: string; taskId: string; agentLab?: AgentLabState; completed: boolean; onAccepted: () => void }) {
  const update = useStore((s) => s.agentLabUpdate);
  const run = lastOf(runsFor(agentLab, taskId).filter((r) => r.replies.length >= 3)) ?? agentLab?.milestones?.[milestoneKey.step(taskId)];
  const locked = predictionLocked(agentLab, taskId);
  const guess = agentLab?.predictionTs !== undefined ? agentLab?.prediction : undefined;
  const fair = !!run && predictedBefore(agentLab, run);
  const texts = run ? run.replies.slice(0, 3).map((r) => r.text) : [];
  const matched = texts.length === 3 && new Set(texts.map((t) => t.trim().toLowerCase())).size === 1;
  const card1 = agentLab?.card1;
  // Card 1 can only come from a Run whose program passed (it is waiting on
  // this pick), or after the step is done. Otherwise say what to do.
  const canPick = fair && !!run && (completed || agentLab?.pending?.[taskId] === run.id);
  const replays = runsFor(agentLab, taskId).filter((r) => r.replies.length >= 3 && r.mode === "REC").length;
  // Card 1 stays marked after another Run when that question is on screen again
  // (recorded replies repeat); if it isn't, say it is still saved.
  const card1Shown = !!card1 && texts.includes(card1.text);
  const pickCard1 = (i: number) => {
    if (!run) return;
    const r = run.replies[i];
    const now = Date.now();
    update(projectId, (l) => ({ ...l, card1: { text: r.text, runId: run.id, turnId: r.turnId, mode: run.mode, ts: now } }));
    // The Run itself already passed (it is waiting on this pick).
    if (!completed && agentLab?.pending?.[taskId] === run.id && fair) onAccepted();
  };
  const nav = useContext(LabBoardNavContext);
  const toCode = useToCode();
  // 0 your guess · 1 the three replies · 2 pick card 1 · 3 words or questions?
  // Live replies change every Run: once the step is done, card 1 stays chosen
  // (a re-run never asks for it again), whatever the new questions are.
  const card1Here = !!card1 && (card1Shown || completed || !!run && card1.ts > run.ts);
  const at = !run || !fair ? 0 : !canPick ? 1 : !card1Here ? 2 : 3;
  const [view, setView] = useQmView(at);
  const guessWord = guess === "same" ? "the same" : guess === "different" ? "different" : "none";
  const forward: BandForward | null = completed && nav.onNext ? { kind: "finish", label: "Next step →", onClick: nav.onNext }
    : at === 0 ? guess ? toCode("Write the loop") : { kind: "hint", label: "Make your guess" }
      : at === 1 ? toCode("Fix the loop")
        : at === 2 ? { kind: "hint", label: "Pick card 1" }
          : { kind: "hint", label: "Pick an answer" };
  const cardList = (pickable: boolean) => (
    <div style={{ display: "grid", gap: 4 }}>
      {texts.map((t, i) => {
        const chosen = !!card1 && texts.indexOf(card1.text) === i;
        return (
          <div key={i} data-testid={`qm-question-card-${i + 1}`} style={{ display: "flex", alignItems: "center", gap: 8, border: `2px solid ${chosen ? ACCENT : LINE}`, background: chosen ? "#f5f3ff" : "#fff", borderRadius: 10, padding: "4px 10px", lineHeight: 1.3 }}>
            <span style={{ fontWeight: 900, color: ACCENT, width: 18 }}>{i + 1}</span>
            <span style={{ flex: 1, fontSize: 13.5, color: INK }}>{t}</span>
            {pickable && (chosen
              ? <span style={{ fontSize: 12, fontWeight: 800, color: ACCENT }}>Card 1</span>
              : <button type="button" data-testid={`qm-pick-card1-${i + 1}`} onClick={() => pickCard1(i)} style={{ fontSize: 12, fontWeight: 700, color: ACCENT, border: "1px solid #ddd6fe", background: "#fff", borderRadius: 999, padding: "2px 10px" }}>Make this card 1</button>)}
          </div>
        );
      })}
    </div>
  );
  return (
    <QmFrame testId="qm-repeat-frame" middle={<MistakeLogChip projectId={projectId} allowStatus={false} openUp />} steps={REPEAT_STEPS} at={at} view={view} onView={setView} forward={forward}
      status={completed ? <span data-testid="qm-saved">✓ Saved</span> : undefined}>
      {view === 0 && (
        <div data-testid="qm-prediction">
          {qmHeading("Will the AI write the same question 3 times?")}
          <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 8, textAlign: "center" }}>Tap what you wrote on paper. (Not marked.)</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxWidth: 420, margin: "0 auto" }}>
            {(["same", "different"] as const).map((p) => (
              <Choice key={p} selected={guess === p} disabled={locked} testId={`agent-predict-${p}`}
                onClick={() => { if (!locked) update(projectId, (l) => ({ ...l, prediction: p, predictionTs: Date.now() })); }}>
                <span style={{ display: "block", textAlign: "center", fontWeight: 800, fontSize: 15, padding: "4px 0" }}>{p === "same" ? "The same" : "Different"}</span>
              </Choice>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: INK, marginTop: 10, textAlign: "center" }}>
            {locked ? "Your guess is kept as you made it."
              : guess ? <>Now send the same prompt 3 times with a <code>for</code> loop, print 1:, 2:, 3: before each reply, and Run.</>
                : "Choose before you Run. Run waits for your guess."}
          </div>
          {run && !fair && <div style={{ fontSize: 12.5, color: WARN, marginTop: 6, textAlign: "center" }}>That Run came before your guess, so it can't test it. Run again.</div>}
        </div>
      )}
      {view === 1 && run && (
        <div data-testid="qm-question-cards">
          {qmHeading("Three replies to one prompt")}
          <div style={{ fontSize: 11.5, color: MUTED, marginBottom: 4, textAlign: "center" }}>{run.mode === "LIVE" ? "Live replies" : "Recorded replies"} · your guess: <b style={{ color: INK }}>{guessWord}</b></div>
          {cardList(false)}
          {matched && <div style={{ fontSize: 12.5, color: INK, marginTop: 6, textAlign: "center" }}>They matched this time. It can still change: run it again.</div>}
          {!canPick && <div data-testid="qm-fix-first" style={{ fontSize: 12.5, color: WARN, marginTop: 6, textAlign: "center" }}>Your loop ran. Now print 1:, 2:, 3: before each reply, inside a for loop, then Run again.</div>}
          {replays > 1 && <div data-testid="qm-replay-note" style={{ fontSize: 12, color: MUTED, marginTop: 6, textAlign: "center" }}>Recorded replies play the same way each Run. With live AI on, each Run brings new questions.</div>}
        </div>
      )}
      {view === 2 && run && (
        <div>
          {qmHeading("Pick one question as card 1")}
          {card1Here && (
            <div data-testid="qm-teacher-moment" style={{ marginBottom: 8, fontSize: 13.5, fontWeight: 700, color: INK, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "6px 10px", textAlign: "center" }}>
              👩‍🏫 Ask your teacher your card 1. Can they answer it?
            </div>
          )}
          {card1 && !card1Shown && <div data-testid="qm-card1-saved" style={{ fontSize: 12.5, color: INK, marginBottom: 6, textAlign: "center" }}>Your card 1 is saved: <b>{card1.text}</b></div>}
          {cardList(canPick)}
        </div>
      )}
      {view === 3 && (
        <div>
          {/* The step's teacher moment stays on screen after the pick (picking
              card 1 moves the board on to this screen; l1-outline.md §13). */}
          {card1Here && card1 && (
            <div data-testid="qm-teacher-moment" style={{ marginBottom: 8, fontSize: 13.5, fontWeight: 700, color: INK, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "6px 10px", textAlign: "center" }}>
              👩‍🏫 Ask your teacher your card 1: <b>{card1.text}</b> Can they answer it?
            </div>
          )}
          {qmHeading("Different words, or different questions?")}
          <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 8, textAlign: "center" }}>Look at your three replies again. (Not marked.)</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxWidth: 460, margin: "0 auto" }}>
            {(["words", "questions"] as const).map((w) => (
              <Choice key={w} selected={agentLab?.wordsOrQuestions === w} testId={`qm-woq-${w}`} onClick={() => update(projectId, (l) => ({ ...l, wordsOrQuestions: w }))}>
                <span style={{ display: "block", textAlign: "center", fontWeight: 800, fontSize: 15, padding: "4px 0" }}>{w === "words" ? "Different words" : "Different questions"}</span>
              </Choice>
            ))}
          </div>
          {agentLab?.wordsOrQuestions && <div data-testid="qm-woq-debrief" style={{ fontSize: 13, color: INK, marginTop: 10, textAlign: "center" }}>Both can happen. The AI can reword a question, or ask a new one. Look at yours again.</div>}
        </div>
      )}
    </QmFrame>
  );
}
const REPEAT_STEPS: ChromeStep[] = [
  { label: "Guess", icon: "🤔" },
  { label: "Replies", icon: "💬" },
  { label: "Card 1", icon: "🃏" },
  { label: "Words?", icon: "🔍" },
];

/* ── step 6 · is it right? ────────────────────────────────────────────────── */
const VERDICTS: Verdict[] = ["supported", "contradicted", "not-covered"];

function CheckBoard({ projectId, taskId, lab, agentLab, completed, onAccepted }: { projectId: string; taskId: string; lab: LabConfig; agentLab?: AgentLabState; completed: boolean; onAccepted: () => void }) {
  const update = useStore((s) => s.agentLabUpdate);
  // The saved Run (milestone) stands in when old Runs have been trimmed (§7.10).
  const run = lastOf(runsFor(agentLab, taskId).filter((r) => r.replies.length > 0)) ?? agentLab?.milestones?.[taskId];
  const reply = run?.replies[0];
  const card = run ? cardById(lab, run.cardId) : undefined;
  const key = keyForReply(card, reply, run?.mode, run?.prompts[0]);
  const otherQuestion = sentOtherQuestion(card, run);
  const accepted = (agentLab?.checks ?? []).find((c) => c.taskId === taskId && c.excerptVersion === lab.excerpt.version);

  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [sentences, setSentences] = useState<number[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  const [screen, setScreen] = useState(0);
  const nav = useContext(LabBoardNavContext);
  const toCode = useToCode();
  const subKey = JSON.stringify({ verdict, s: [...sentences].sort() });
  const resetFor = useMemo(() => reply?.hash, [reply?.hash]);
  const [seenFor, setSeenFor] = useState(resetFor);
  // A new reply starts the check from its first screen.
  if (seenFor !== resetFor) { setSeenFor(resetFor); setVerdict(null); setSentences([]); setAttempts(0); setFeedback(null); setLastWrong(null); setScreen(0); }

  if (!run || !reply) {
    // Say what happened on the last Run, the same as the step's own message.
    const last = lastOf(runsFor(agentLab, taskId));
    const why = last?.aiFailed ?? (last && last.calls === 0 && last.crashed ? "Your program stopped with an error before it sent anything. Read the red error, fix that line, then Run again." : null);
    return (
      <QmFrame testId="qm-check-frame" hideNote={!!why} middle={<MistakeLogChip projectId={projectId} allowStatus={false} openUp />} steps={CHECK_STEPS} at={0} view={0} onView={() => {}} forward={toCode("Write your program")}>
        {qmHeading("Check the reply")}
        <div data-testid="agent-no-reply" style={{ fontSize: 13.5, color: why ? WARN : INK, textAlign: "center" }}>{why ?? "Run your program first. The AI's reply and your chapter open here."}</div>
      </QmFrame>
    );
  }
  if (!key) {
    return (
      <QmFrame testId="qm-check-frame" middle={<MistakeLogChip projectId={projectId} allowStatus={false} openUp />} steps={CHECK_STEPS} at={0} view={0} onView={() => {}} forward={toCode("Run it again")}>
        {qmHeading("Check the reply")}
        {run.mode === "LIVE" && <ReplyBox run={run} />}
        <div data-testid="agent-no-key" style={{ fontSize: 13, color: MUTED, marginTop: 6, textAlign: "center" }}>
          {otherQuestion && card ? <>This step checks one question. Put it back on the prompt line, then Run: <b>{card.prompt}</b></>
            : run.mode === "LIVE" ? "This reply is hard to mark by machine. Run again to get a new reply to check."
            : "We can't check this reply for sure, so it isn't marked. Tell your teacher."}
        </div>
      </QmFrame>
    );
  }
  // Changing the verdict or the sentences clears the old feedback (§7.5).
  const change = (fn: () => void) => { fn(); setFeedback(null); };
  const canCheck = !accepted && !!verdict && (verdict === "not-covered" || sentences.length > 0) && subKey !== lastWrong;
  const submit = () => {
    if (!verdict) return;
    const n = attempts + 1;
    const res = judge(key, { verdict, sentences }, n);
    setAttempts(n);
    setFeedback(res.message);
    if (!res.accepted) { setLastWrong(subKey); return; }
    const id = `chk-${Date.now().toString(36)}`;
    update(projectId, (l) => {
      const withCheck: AgentLabState = {
        ...l,
        checks: [...(l.checks ?? []), {
          id, ts: Date.now(), runId: run.id, cardId: run.cardId, cassetteId: run.cassetteId, turnId: reply.turnId ?? "", replyHash: reply.hash,
          excerptId: lab.excerpt.id, excerptVersion: lab.excerpt.version, verdict, sentences: [...sentences].sort((a, b) => a - b),
          attempts: n, firstTry: n === 1, fixture: reply.source === "fixture", message: res.message, taskId,
        }],
      };
      // The log keeps the sentence(s) the child used as proof, next to the reply.
      const bookSays = [...sentences].sort((a, b) => a - b).map((n) => lab.excerpt.sentences[n - 1]).filter(Boolean).join(" ");
      return verdict === "contradicted" ? logCaughtMistake(withCheck, lab.lessonId, taskId, reply.text, false, Date.now(), bookSays, run.mode === "LIVE" ? "live" : "recorded") : withCheck;
    });
    // The Run's own checks passed and were waiting on this answer.
    if (!completed && agentLab?.pending?.[taskId] === run.id) onAccepted();
  };
  const shownSentences = accepted ? accepted.sentences : sentences;
  const needsProof = verdict === "supported" || verdict === "contradicted";
  // One question per screen (Suneet, 2026-10-29), in the standard Lab chrome:
  // 0 read the reply · 1 is it right? · 2 show the sentence · 3 checked.
  // A finished check opens on its result; "The book doesn't say" needs no
  // sentence, so it is checked from screen 1.
  const at = accepted ? 3 : screen;
  const go = (n: number) => { setFeedback(null); setScreen(n); };
  const forward: BandForward | null = accepted
    ? (completed && nav.onNext ? { kind: "finish", label: "Next step →", onClick: nav.onNext } : toCode("Fix your program"))
    : at === 0 ? { kind: "next", label: "Is it right? →", onClick: () => go(1) }
      : at === 1 ? (!verdict ? { kind: "hint", label: "Pick an answer" }
        : needsProof ? { kind: "next", label: "Show it →", onClick: () => go(2) }
          : { kind: "next", label: "Check", onClick: submit })
        : (canCheck ? { kind: "next", label: "Check", onClick: submit } : { kind: "hint", label: sentences.length ? "Change your answer first" : "Tap a sentence" });
  const reply1 = <ReplyBox run={{ ...run, replies: [reply] }} />;
  const heading = (t: string) => <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 900, color: INK, textAlign: "center" }}>{t}</h3>;
  const pill = (t: string, onClick?: () => void) => (
    <button type="button" onClick={onClick} disabled={!onClick} data-testid="qm-answer-pill"
      style={{ fontSize: 12.5, fontWeight: 800, color: ACCENT, background: "#f5f3ff", border: `1px solid #ddd6fe`, borderRadius: 999, padding: "3px 10px", cursor: onClick ? "pointer" : "default" }}>{t}</button>
  );
  return (
    <div className="lab-frame" data-testid="qm-check-frame" style={{ background: "#faf9fe" }}>
      <LabBoardStrip count={CHECK_STEPS.length} at={at} />
      <LabBoardTitleBar track={{ steps: CHECK_STEPS, at }} />
      <LabBoardSteps steps={CHECK_STEPS} at={at} onBack={accepted ? undefined : (i) => go(i)} />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "10px 20px" }} data-testid="qm-check-screen">
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <RunNote />
          {at === 0 && (
            <div data-testid="agent-claim-bar">
              {heading("Read what the AI said")}
              <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 6 }}>Your program asked: <b style={{ color: INK }}>{run.prompts[0]}</b></div>
              {reply1}
            </div>
          )}
          {at === 1 && (
            <div data-testid="qm-answer">
              {heading("Is it right? Check your chapter, not the AI.")}
              <div style={{ marginBottom: 10 }}>{reply1}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
                {VERDICTS.map((v) => (
                  <Choice key={v} selected={verdict === v}
                    // "Not this one" only on a verdict that IS wrong: a right verdict
                    // with the wrong sentence must not be marked as the mistake.
                    state={verdict === v && lastWrong === subKey && v !== key.verdict ? "wrong" : undefined}
                    onClick={() => change(() => { setVerdict(v); if (v === "not-covered") setSentences([]); })} testId={`agent-verdict-${v}`}>
                    <span style={{ display: "block", textAlign: "center", fontWeight: 800, fontSize: 15, padding: "6px 0" }}>{VERDICT_LABEL[v]}</span>
                  </Choice>
                ))}
              </div>
            </div>
          )}
          {at === 2 && (
            <div data-testid="agent-source">
              {heading("Tap the sentence that shows it")}
              <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 4 }}>
                {verdict && pill(`Your answer: ${VERDICT_LABEL[verdict]} · change`, () => go(1))}
              </div>
              <div style={{ fontSize: 12, fontWeight: 800, color: MUTED, marginBottom: 4 }}>Your chapter · {lab.excerpt.title}</div>
              <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
                {lab.excerpt.sentences.map((s, i) => {
                  const num = i + 1;
                  const on = shownSentences.includes(num);
                  return (
                    <li key={num}>
                      <button type="button" aria-pressed={on} data-testid={`agent-sentence-${num}`}
                        onClick={() => change(() => setSentences((cur) => (cur.includes(num) ? cur.filter((x) => x !== num) : [...cur, num])))}
                        style={{ display: "flex", gap: 8, textAlign: "left", width: "100%", fontSize: 13.5, lineHeight: 1.3, color: INK, padding: "2px 8px", borderRadius: 6, border: `1.5px solid ${on ? ACCENT : "transparent"}`, background: on ? "#f5f3ff" : "transparent", cursor: "pointer" }}>
                        <span style={{ fontWeight: 800, color: on ? ACCENT : MUTED, width: 20, flexShrink: 0 }}>{num}</span>
                        <span>{s}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          {/* Feedback on the screen the child is looking at. */}
          {feedback && !accepted && <div role="status" data-testid="agent-feedback" style={{ marginTop: 10, fontSize: 13.5, fontWeight: 700, color: WARN, textAlign: "center" }}>{feedback}</div>}
          {at === 3 && accepted && (
            <div role="status" data-testid="agent-accepted">
              {heading(accepted.verdict === "contradicted" ? "You caught it" : "You checked it")}
              <div style={{ marginBottom: 8 }}>{reply1}</div>
              <div style={{ fontSize: 14, color: OK, fontWeight: 800, textAlign: "center" }}>{accepted.message}</div>
              {accepted.verdict === "contradicted" && <div style={{ fontSize: 13, fontWeight: 600, color: INK, textAlign: "center", marginTop: 4 }}>📓 Added to your Mistake Log.</div>}
              <div data-testid="qm-debrief" style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "#92400e", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, padding: "6px 10px", textAlign: "center" }}>
                A wrong answer prints just like a right one. No error, no warning.
              </div>
              {!completed && <div data-testid="qm-run-to-finish" style={{ fontSize: 13, fontWeight: 600, color: WARN, marginTop: 8, textAlign: "center" }}>Your check is saved. Now fix your program so it prints the reply after "Quiz Master:", and Run again.</div>}
            </div>
          )}
        </div>
      </div>
      <LabBoardBand middle={<MistakeLogChip projectId={projectId} allowStatus={false} openUp />} onBack={!accepted && at > 0 ? () => go(at === 3 ? 2 : at - 1) : undefined} forward={forward}
        status={accepted ? <span data-testid="qm-saved">✓ Saved</span> : undefined} />
    </div>
  );
}

const CHECK_STEPS: ChromeStep[] = [
  { label: "Read", icon: "📖" },
  { label: "Is it right?", icon: "🤔" },
  { label: "Show it", icon: "👆" },
  { label: "Checked", icon: "✅" },
];

/* ── step 7 · the request never left ──────────────────────────────────────── */
function DebugBoard({ projectId, taskId, agentLab, completed, onAccepted }: { projectId: string; taskId: string; agentLab?: AgentLabState; completed: boolean; onAccepted: () => void }) {
  const update = useStore((s) => s.agentLabUpdate);
  const runs = runsFor(agentLab, taskId);
  // Saved milestones stand in when old Runs have been trimmed (§7.10).
  const before = runs.find((r) => r.calls === 0) ?? agentLab?.milestones?.[brokenKey(taskId)];
  const after = before ? lastOf(runs.filter((r) => r.calls > 0 && r.ts > before.ts)) ?? agentLab?.milestones?.[taskId] : undefined;
  const chosen = agentLab?.investigate?.[taskId];
  const right = diagnosisRight(agentLab, taskId);
  const pick = (id: string) => {
    if (right) return;
    update(projectId, (l) => ({ ...l, investigate: { ...(l.investigate ?? {}), [taskId]: id } }));
    // A fixed Run that was only waiting on this answer completes the step now.
    const ok = DIAGNOSES.find((d) => d.id === id)?.ok;
    const waiting = agentLab?.pending?.[taskId];
    if (!completed && ok && waiting && (runs.some((r) => r.id === waiting && r.calls > 0) || agentLab?.milestones?.[taskId]?.id === waiting)) onAccepted();
  };
  const nav = useContext(LabBoardNavContext);
  const toCode = useToCode();
  // "What happened" is read, not answered: its Next moves the board on.
  const [readWhat, setReadWhat] = useState(false);
  // 0 run it · 1 what happened · 2 why? · 3 fix it · 4 before and after.
  const at = !before ? 0 : !right && !readWhat && !chosen ? 1 : !right ? 2 : !after ? 3 : 4;
  const [view, setView] = useQmView(at);
  const practice = (
    <div style={{ fontSize: 12.5, fontWeight: 800, color: WARN, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 10, padding: "6px 10px", marginBottom: 8, textAlign: "center" }}>
      Practice program. This isn't your code.
    </div>
  );
  const forward: BandForward | null = completed && nav.onNext ? { kind: "finish", label: "Next step →", onClick: nav.onNext }
    : at === 0 ? toCode("Run it as it is")
      : at === 1 ? { kind: "next", label: "Why? →", onClick: () => setReadWhat(true) }
        : at === 2 ? { kind: "hint", label: "Pick an answer" }
          : at === 3 ? toCode("Add await")
            : toCode("Run your fix");
  return (
    <QmFrame testId="qm-debug-frame" middle={<MistakeLogChip projectId={projectId} allowStatus={false} openUp />} steps={DEBUG_STEPS} at={at} view={view} onView={setView} forward={forward}
      status={completed ? <span data-testid="qm-saved">✓ Saved</span> : undefined}>
      {view === 0 && (
        <div>
          {qmHeading("Run this program as it is")}
          {practice}
          <div style={{ fontSize: 13.5, color: INK, textAlign: "center" }}>Run it as it is first, before you change anything, and see what happens.</div>
        </div>
      )}
      {view === 1 && before && (
        <div data-testid="qm-debug-what">
          {qmHeading("What happened?")}
          {/* Clues only until the child answers: the explanation IS the answer
              to the next screen's question (rule book §7.2). What the console
              printed is here on the board: at 1366x768 the console shows about
              four lines and these two are scrolled out of view. */}
          <div style={{ fontSize: 13.5, color: INK, textAlign: "center" }}>
            <b>No reply came back.</b>{" "}
            {before.sawCoroutine
              ? <>It printed <code data-testid="qm-debug-printed" style={{ background: "#f1f0f7", padding: "0 4px", borderRadius: 4 }}>Quiz Master: &lt;coroutine object ask …&gt;</code> instead of a reply.</>
              : <>Look at what it printed in the console.</>}
          </div>
          {before.sawCoroutine && <div style={{ fontSize: 13, color: INK, marginTop: 6, textAlign: "center" }}>The warning says <mark style={{ background: "#fef08a", padding: "0 3px" }}>was never awaited</mark>.</div>}
        </div>
      )}
      {view === 2 && before && (
        <div data-testid="qm-diagnosis">
          {qmHeading("Why is there no reply?")}
          <div style={{ display: "grid", gap: 6, maxWidth: 520, margin: "0 auto" }}>
            {DIAGNOSES.map((d) => (
              <Choice key={d.id} selected={chosen === d.id} disabled={right}
                state={chosen === d.id ? (d.ok ? "right" : "wrong") : undefined}
                onClick={() => pick(d.id)} testId={`agent-investigate-${d.id}`}>
                {d.label}
              </Choice>
            ))}
          </div>
          {chosen && <div style={{ fontSize: 12.5, color: right ? OK : WARN, marginTop: 8, textAlign: "center" }}>{DIAGNOSES.find((d) => d.id === chosen)?.fb}</div>}
        </div>
      )}
      {view === 3 && (
        <div>
          {qmHeading("Fix it")}
          {practice}
          <div data-testid="qm-debug-explained" style={{ fontSize: 13.5, color: INK, textAlign: "center" }}>No prompt was sent to the AI. No await, so ai.ask never ran.</div>
          <div style={{ fontSize: 13.5, color: INK, marginTop: 8, textAlign: "center" }}>Now add <code>await</code> before <code>ai.ask</code> and Run again.</div>
        </div>
      )}
      {view === 4 && before && after && (
        <div data-testid="qm-debug-after">
          {qmHeading("Before and after your fix")}
          <div data-testid="agent-debug-before" style={{ fontSize: 13, color: INK, marginBottom: 6 }}><b>Before:</b> nothing sent.</div>
          <div data-testid="agent-debug-after" style={{ fontSize: 13, color: INK, marginBottom: 4 }}><b>After:</b> a reply.</div>
          <ReplyBox run={after} />
        </div>
      )}
    </QmFrame>
  );
}
const DEBUG_STEPS: ChromeStep[] = [
  { label: "Run", icon: "▶️" },
  { label: "Look", icon: "👀" },
  { label: "Why?", icon: "🤔" },
  { label: "Fix", icon: "🔧" },
  { label: "Done", icon: "✅" },
];
