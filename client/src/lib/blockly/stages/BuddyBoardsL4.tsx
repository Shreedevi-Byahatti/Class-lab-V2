/* ─── Module 8 L4 "Check It" Studio boards (batch 8.4) ──────────────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L3: every reply
 * is the practice machine's, badged SIMULATION; the passage, the replies and
 * their keys come from the server (data/buddy/voice-l4-sim.json, drift-tested);
 * nothing completes, pays XP or claims anything.
 *   1 · Check Three Replies (prepared R8-R10: the claim-check board,
 *                            BuddyClaimCheck.tsx, set up by the lesson JSON)
 *   2 · The Wrong Proof     (prepared: R11, a Check Log citing the wrong note)
 *   3 · Check My Buddy      (owned: one real check, SUBMITTED for teacher
 *                            review on the server; never auto-accepted, and a
 *                            claim is never invented to open the step) */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Choice, Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l4-sim.json";
// the child's card notes come from plants@p1 (the only child packet), as the
// server's text (L3's packet content, drift-tested)
import L3SIM from "@/data/buddy/voice-l3-sim.json";
import { readLab, writeLab, type CheckMineLab, type ClaimCheck, type WrongProofLab } from "@/lib/buddy/labs";
import { CAPS, CHECK_REASONS, CHECK_REASON_LABEL, VERDICTS, VERDICT_LABEL, type VerdictId } from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { HINT, complete, wrongPart, type Part } from "@/lib/buddy/claimKey";
import type { ClaimKey as Key } from "@/lib/buddy/claimSims";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import {
  AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, StepCard, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep, type TurnDone,
} from "./buddyParts";
import { NotesPick, NotesRef } from "./BuddyClaimCheck";
import "./BuddyBoardsL4.css";

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;
const PASSAGE = SIM.content.passage;
const ALL_PLANTS = L3SIM.content.packet.sentences.map((s) => ({ id: s.id, text: s.text }));
const WRONG = SIM.content.wrongProof;

/* ─── the Claim checker (shared) ───────────────────────────────────────── */
export function ClaimChecker({ prefix, sentences, fixedClaim, notes, value, onChange, marks }: {
  prefix: string; sentences: string[]; fixedClaim?: boolean; notes: { id: string; text: string }[];
  value: ClaimCheck; onChange: (c: ClaimCheck) => void;
  /** prepared boards: the part last judged wrong stays marked */
  marks?: Part | null;
}) {
  const set = (patch: Partial<ClaimCheck>) => onChange({ ...value, ...patch, checked: false });
  const wrongOn = (p: Part) => value.checked && marks === p;
  return (
    <div className="vb-checker" data-testid={`${prefix}-checker`}>
      <span className="hb-label">1. Which sentence is the claim?</span>
      <div className="hb-col">
        {sentences.map((s, i) => (
          <Choice key={i} label={`“${s}”`} selected={value.claim === i} disabled={fixedClaim}
            verdict={value.claim === i && wrongOn("claim") ? "wrong" : undefined}
            onClick={() => set({ claim: i })} testId={`${prefix}-claim-${i}`} />
        ))}
      </div>
      <span className="hb-label">2. What do the notes say about it?</span>
      <div className="hb-row vb-wrap">
        {VERDICTS.map((v) => (
          <Choice key={v} label={VERDICT_LABEL[v]} selected={value.verdict === v}
            verdict={value.verdict === v && wrongOn("verdict") ? "wrong" : undefined}
            onClick={() => set({ verdict: v, evidence: v === "not-in-notes" ? [] : value.evidence })} testId={`${prefix}-verdict-${v}`} />
        ))}
      </div>
      <span className="hb-label">3. Which note shows it?</span>
      {value.verdict === "not-in-notes" ? (
        <p className="hb-hint" data-testid={`${prefix}-no-evidence`}>Not in the notes: there is no note to pick.</p>
      ) : (
        <ul className="vb-notes vb-pick">
          {notes.map((n) => {
            const on = value.evidence.includes(n.id);
            return (
              <li key={n.id} className={on ? (wrongOn("evidence") ? "is-on is-wrong" : "is-on") : ""}>
                <label className="vb-tick">
                  <input type="checkbox" checked={on} data-testid={`${prefix}-evidence-${n.id}`}
                    onChange={() => set({ evidence: on ? value.evidence.filter((x) => x !== n.id) : [...value.evidence, n.id] })} />
                  <span><b>{n.id}</b> {n.text}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      <span className="hb-label">4. Why?</span>
      <div className="hb-col">
        {CHECK_REASONS.map((r) => (
          <Choice key={r} label={CHECK_REASON_LABEL[r]} selected={value.reason === r}
            verdict={value.reason === r && wrongOn("reason") ? "wrong" : undefined}
            onClick={() => set({ reason: r })} testId={`${prefix}-reason-${r}`} />
        ))}
      </div>
    </div>
  );
}

/* ─── 2 · The Wrong Proof (prepared) ───────────────────────────────────── */
const SPOT = [
  { id: "claim", label: "The claim" },
  { id: "verdict", label: "What the notes say" },
  { id: "evidence", label: "The note it uses as proof" },
  { id: "nothing", label: "Nothing, it is fine" },
] as const;

/** One mark for a tile the child has named wrong (BigChoice takes no verdict). */
const Mark = ({ on, children }: { on: boolean; children: ReactNode }) => <span className={`vb-l4-mark${on ? " is-wrong" : ""}`} data-verdict={on ? "wrong" : undefined}>{children}</span>;
const VERDICT_EMOJI: Record<VerdictId, string> = { supported: "✅", contradicted: "❌", "not-in-notes": "🤷" };
const REASON_EMOJI: Record<string, string> = { "says-same": "🟰", "says-opposite": "↔️", "not-mentioned": "🤐", "wrong-sentence": "🔀", "claim-too-big": "🐘" };
const short = (s: string, n = 46) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** One step per screen: 🔍 spot what is wrong → fix the ⚖️ verdict, the 📌
 *  proof and the 💭 reason (each starts as the entry has it; keep it or change
 *  it) → 📨 check the repair, then resubmit. A wrong check opens the screen of
 *  the part it names. */
type WPhase = "spot" | "verdict" | "proof" | "why" | "resubmit";
const WP: WPhase[] = ["spot", "verdict", "proof", "why", "resubmit"];
const WP_STEPS: TrackStep[] = [{ icon: "🔍", label: "Spot" }, { icon: "⚖️", label: "Notes say" }, { icon: "📌", label: "Proof" }, { icon: "💭", label: "Why" }, { icon: "📨", label: "Resubmit" }];
const WP_OF_PART: Record<Part, WPhase> = { claim: "verdict", verdict: "verdict", evidence: "proof", reason: "why" };

export function WrongProof({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const r8 = fx(WRONG.from);
  const claimIndex = r8.key.claimIndex;
  const [lab, setLab] = useState<WrongProofLab>(() => readLab<WrongProofLab>(lessonId, taskId,
    { repair: { claim: claimIndex, verdict: WRONG.verdict, evidence: [...WRONG.evidence], reason: WRONG.reason }, wrong: [] }));
  const save = (next: WrongProofLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const repairKey: Key = { claimIndex, ...WRONG.repair };
  const part = lab.repair.checked && !lab.repair.correct ? wrongPart(lab.repair, repairKey) : null;
  const done = !!lab.resubmitted;
  useEffect(() => { report(done); }, [done, report]);
  const cited = PASSAGE.sentences.find((s) => s.id === WRONG.evidence[0])!;
  const [phase, setPhase] = useState<WPhase>(() => lab.repair.correct || lab.resubmitted ? "resubmit" : part ? WP_OF_PART[part] : lab.spotted === "evidence" ? "verdict" : "spot");
  const idx = WP.indexOf(phase);
  const spot = (id: string) => save({ ...lab, spotted: id, wrong: id !== "evidence" && !lab.wrong.includes(`spot-${id}`) ? [...lab.wrong, `spot-${id}`] : lab.wrong });
  const edit = (v: ClaimCheck) => save({ ...lab, repair: v });
  const check = () => {
    const p = wrongPart(lab.repair, repairKey);
    save({ ...lab, repair: { ...lab.repair, checked: true, correct: p === null }, wrong: p && !lab.wrong.includes(`repair-${p}`) ? [...lab.wrong, `repair-${p}`] : lab.wrong });
    if (p) setPhase(WP_OF_PART[p]);
  };
  const r = lab.repair;
  const back = !done && idx > 0 ? () => setPhase(WP[idx - 1]) : undefined;
  // The bottom band is the only "next"; the answers are tapped in the card, and
  // "Resubmit the entry" is the board's one activity button.
  useStepCta(taskId,
    done ? (onAdvance ? { label: "Next step →", onClick: onAdvance, finish: true } : null)
    : phase === "spot" ? (lab.spotted === "evidence" ? { label: "Next →", onClick: () => setPhase("verdict") } : { label: lab.spotted ? "Try another answer" : "Pick one first", disabled: true })
    : phase === "verdict" ? (r.verdict ? { label: "Next →", onClick: () => setPhase("proof"), back } : { label: "Pick one first", disabled: true, back })
    : phase === "proof" ? (r.verdict === "not-in-notes" || r.evidence.length > 0 ? { label: "Next →", onClick: () => setPhase("why"), back } : { label: "Tap a note first", disabled: true, back })
    : phase === "why" ? (r.reason ? { label: "Next →", onClick: () => setPhase("resubmit"), back } : { label: "Pick one first", disabled: true, back })
    : r.correct ? { label: "Resubmit the entry first", disabled: true, back }
    : complete(r) ? { label: "Check it →", onClick: check, back } : { label: "Something is missing", disabled: true, back });
  useBoardSteps(taskId, WP_STEPS, done ? WP_STEPS.length : idx, back ? (i) => { if (i < idx) setPhase(WP[i]); } : undefined);

  const look = (on: WPhase) => part && WP_OF_PART[part] === on && (
    <div data-testid="vb-wrong-look">
      <Note tone="warn">{part === "verdict" && r.verdict === "not-in-notes" ? "A note does talk about roots taking in water. Look again." : HINT[part]}</Note>
    </div>
  );
  const pills = [
    { k: "Claim", v: `“${short(r8.sentences[claimIndex], 60)}”` },
    ...(idx > 1 && r.verdict ? [{ k: "Notes say", v: VERDICT_LABEL[r.verdict as VerdictId].toLowerCase() }] : []),
    ...(idx > 2 ? [{ k: "Proof", v: r.evidence.length ? r.evidence.join(", ") : "no note" }] : []),
    ...(idx > 3 && r.reason ? [{ k: "Why", v: CHECK_REASON_LABEL[r.reason as keyof typeof CHECK_REASON_LABEL].toLowerCase() }] : []),
  ];
  return (
    <BuddyFrame title="The Wrong Proof" who="A Check Log entry with a problem" at={done ? 2 : lab.spotted === "evidence" ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <div className="vb-l4-card">
      {phase === "spot" && (
        <StepCard kicker="A Check Log entry" title="What is wrong with this entry?" testId="vb-wrong-log">
          <Bubble who="buddy" badge={<SimBadge />}>{r8.reply}</Bubble>
          <dl className="vb-log">
            <dt>Claim</dt><dd>“{r8.sentences[claimIndex]}”</dd>
            <dt>Notes say</dt><dd>{VERDICT_LABEL[WRONG.verdict as VerdictId]}</dd>
            <dt>Proof</dt><dd data-testid="vb-wrong-cited"><b>{cited.id}</b> {cited.text}</dd>
            <dt>Why</dt><dd>{CHECK_REASON_LABEL[WRONG.reason as keyof typeof CHECK_REASON_LABEL]}</dd>
          </dl>
          <BigChoices>
            {SPOT.map((s) => (
              <Mark key={s.id} on={lab.spotted === s.id && s.id !== "evidence"}>
                <BigChoice emoji={s.id === "claim" ? "💬" : s.id === "verdict" ? "⚖️" : s.id === "evidence" ? "📌" : "👍"} label={s.label} selected={lab.spotted === s.id} onClick={() => spot(s.id)} testId={`vb-wrong-spot-${s.id}`} />
              </Mark>
            ))}
          </BigChoices>
          {lab.spotted && lab.spotted !== "evidence" && <Note tone="warn">Read the proof note. Is it about roots taking in water?</Note>}
        </StepCard>
      )}
      {phase !== "spot" && <AnswerPills items={pills} testId="vb-wrong-pills" />}
      {phase === "verdict" && (
        <StepCard kicker="Repair it · keep the claim" title="Is that what the notes say?" testId="vb-wrong-repair">
          <NotesRef p="vb-wrong" notes={PASSAGE.sentences} />
          <BigChoices>
            {VERDICTS.map((v) => <Mark key={v} on={r.checked === true && part === "verdict" && r.verdict === v}>
              <BigChoice emoji={VERDICT_EMOJI[v]} label={VERDICT_LABEL[v]} selected={r.verdict === v}
                onClick={() => edit({ ...r, verdict: v, evidence: v === "not-in-notes" ? [] : r.evidence, checked: false })} testId={`vb-wrong-verdict-${v}`} />
            </Mark>)}
          </BigChoices>
          {look("verdict")}
        </StepCard>
      )}
      {phase === "proof" && (
        <StepCard kicker="Repair it" title="Is the proof note about the claim?" testId="vb-wrong-repair">
          <NotesPick p="vb-wrong" notes={PASSAGE.sentences} picked={r.evidence} enabled={r.verdict !== "not-in-notes"} wrong={r.checked === true && part === "evidence"}
            label={r.verdict === "not-in-notes" ? "The notes. Not in the notes means there is no note to tap." : "The notes. Tap the note that shows it."}
            onChange={(evidence) => edit({ ...r, evidence, checked: false })} />
          {look("proof")}
        </StepCard>
      )}
      {phase === "why" && (
        <StepCard kicker="Repair it" title="Does the reason fit?" testId="vb-wrong-repair">
          <BigChoices>
            {CHECK_REASONS.map((x) => <Mark key={x} on={r.checked === true && part === "reason" && r.reason === x}>
              <BigChoice emoji={REASON_EMOJI[x] ?? "💭"} label={CHECK_REASON_LABEL[x]} selected={r.reason === x} onClick={() => edit({ ...r, reason: x, checked: false })} testId={`vb-wrong-reason-${x}`} />
            </Mark>)}
          </BigChoices>
          {look("why")}
        </StepCard>
      )}
      {phase === "resubmit" && (
        <StepCard kicker="Repair it" title={r.correct ? "Your repair works" : "Check your repair"} testId="vb-wrong-repair">
          <dl className="vb-log">
            <dt>Claim</dt><dd>“{r8.sentences[claimIndex]}”</dd>
            <dt>Notes say</dt><dd>{r.verdict ? VERDICT_LABEL[r.verdict as VerdictId] : ""}</dd>
            <dt>Proof</dt><dd>{r.evidence.length ? r.evidence.join(", ") : "no note"}</dd>
            <dt>Why</dt><dd>{r.reason ? CHECK_REASON_LABEL[r.reason as keyof typeof CHECK_REASON_LABEL] : ""}</dd>
          </dl>
          {r.correct && !done && (
            <>
              <Note tone="ok">The proof now supports the claim.</Note>
              <div className="vb-step-actions">
                <button type="button" className="hb-btn is-primary vb-primary" onClick={() => save({ ...lab, resubmitted: true })} data-testid="vb-wrong-resubmit">Resubmit the entry</button>
              </div>
            </>
          )}
          {done && <Note tone="ok">Resubmitted: the claim, what the notes really say, and proof that is about the claim.</Note>}
        </StepCard>
      )}
      </div>
    </BuddyFrame>
  );
}

/* ─── 3 · Check My Buddy (owned) ───────────────────────────────────────── */
const FRAMES = ["What do roots take in from the soil?", "How does water get to the leaves?", "Tell me one fact about leaves."];
const REVIEW_TEXT = {
  "looks-right": "Your teacher looked: looks right ✓",
  "lets-talk": "Your teacher wants to talk about this 💬",
} as const;

export function CheckMyBuddy({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [at, setAt] = useState<0 | 1 | 2>(0);
  useEffect(() => { report(false); }, [report]);
  return (
    <BuddyFrame title="Check My Buddy" who="Your own buddy, one claim at a time" at={at} done={false} onAdvance={onAdvance} taskId={taskId}>
      <OwnCheckSteps lessonId={lessonId} taskId={taskId} prefix="vb-mine" boardName="Check My Buddy" onProgress={setAt} onAdvance={onAdvance} />
    </BuddyFrame>
  );
}

/** One step per screen: 💬 ask your buddy → 🎯 pick ONE claim (never invented)
 *  → ⚖️ verdict → 📌 proof → 💭 why, then the band SUBMITS it for the teacher.
 *  The check lives on the server; this device keeps only which one it was.
 *  (L5's My Warning List still uses the one-page OwnCheck below.) */
type CPhase = "ask" | "claim" | "verdict" | "proof" | "why";
const CP: CPhase[] = ["ask", "claim", "verdict", "proof", "why"];
const CP_STEPS: TrackStep[] = [{ icon: "💬", label: "Ask" }, { icon: "🎯", label: "Claim" }, { icon: "⚖️", label: "Notes say" }, { icon: "📌", label: "Proof" }, { icon: "💭", label: "Why" }];

export function OwnCheckSteps({ lessonId, taskId, prefix, boardName, frames = FRAMES, onProgress, onAdvance }: {
  lessonId: string; taskId: string; prefix: string; boardName: string; frames?: string[]; onProgress?: (at: 0 | 1 | 2) => void; onAdvance?: () => void;
}) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<CheckMineLab>(() => readLab<CheckMineLab>(lessonId, taskId, { draft: { evidence: [] } }));
  const save = (next: CheckMineLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const [message, setMessage] = useState("");
  const [submitNote, setSubmitNote] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<CPhase>(() => {
    const d = lab.draft;
    return !lab.conversationId ? "ask" : d.claim === undefined ? "claim" : !d.verdict ? "verdict" : d.verdict !== "not-in-notes" && d.evidence.length === 0 ? "proof" : "why";
  });

  const conv = lab.conversationId && state ? state.conversations.find((c) => c.id === lab.conversationId) : undefined;
  const buddy = conv?.turns.find((t) => t.id === lab.buddyTurnId);
  const learner = conv?.turns.find((t) => t.role === "learner");
  const replyText = buddy && !buddy.textRemoved ? buddy.text ?? "" : null;
  const sentences = replyText ? sentencesOf(replyText) : [];
  // a claim tells something; a sentence that only asks is not a claim
  const claimable = sentences.map((s, i) => ({ s, i })).filter((x) => !x.s.trim().endsWith("?"));
  // the proof comes from the notes this card was given (its packed sentence ids)
  const notes = useMemo(() => {
    const ids = ((card?.fields as { sentenceIds?: string[] } | undefined)?.sentenceIds ?? []);
    return ALL_PLANTS.filter((s) => ids.includes(s.id));
  }, [card]);
  const submitted = lab.submittedFactId && state ? state.facts.find((f) => f.id === lab.submittedFactId) : undefined;
  const at: 0 | 1 | 2 = submitted ? 2 : lab.conversationId ? 1 : 0;
  useEffect(() => { onProgress?.(at); }, [at, onProgress]);

  const record = (done: TurnDone | null) => {
    if (!done || !card) return;
    setMessage("");
    save({ conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, revision: card.revision, draft: { evidence: [] }, noClaim: false });
    setPhase("claim");
  };
  const ask = async () => { if (!card || !message.trim()) return; record(await turn.ask({ cardId: card.id, message: message.trim(), conversationId: "new", expectedHead: null })); };
  const retry = async () => record(await turn.ask("retry"));

  const submit = async () => {
    if (!state || !card || !lab.conversationId || !lab.buddyTurnId || lab.draft.claim === undefined || !complete(lab.draft)) return;
    // one id per check, reused by "Try again" until the server keeps it, so a
    // lost reply never sends a second check (review F2)
    const id = lab.pendingFactId ?? newActionKey();
    const withPending: CheckMineLab = { ...lab, pendingFactId: id };
    save(withPending);
    setBusy(true); setSubmitNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "check", cardVersionId: card.id, conversationId: lab.conversationId,
      data: { turnId: lab.buddyTurnId, verdict: lab.draft.verdict, sentenceIds: lab.draft.evidence, reasonId: lab.draft.reason },
      text: { claim: sentences[lab.draft.claim] },
    }] });
    setBusy(false);
    // a 200 carries one status per fact: only inserted/existing is kept (review F3)
    if (factKept(r, id)) {
      save({ ...withPending, submittedFactId: id, pendingFactId: undefined });
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setSubmitNote({ tone: "ok", text: "Submitted for your teacher to look at. Software does not mark it right or wrong." });
    } else {
      setSubmitNote({ tone: "warn", text: "The check was not saved. Your choices are still here. Try again." });
    }
  };

  const d = lab.draft;
  const idx = CP.indexOf(phase);
  const noClaim = replyText !== null && (claimable.length === 0 || !!lab.noClaim);
  const stopped = !!turn.note?.stop;
  const back = state && card && !submitted && idx > 0 ? () => setPhase(CP[idx - 1]) : undefined;
  // The bottom band is the only "next". Asking is the board's own verb (the
  // button in the card); the last screen's band submits the check.
  useStepCta(taskId, !state ? null
    : !card ? { label: "Build your buddy first", disabled: true }
    : submitted ? (onAdvance ? { label: "Next step →", onClick: onAdvance, finish: true } : null)
    : phase === "ask" ? (stopped ? { label: "Tell a trusted adult first", disabled: true }
      : lab.conversationId && replyText !== null ? { label: "Next →", onClick: () => setPhase("claim") }
      : { label: turn.sending ? "Your buddy is answering…" : "Ask your buddy first", disabled: true })
    : phase === "claim" ? (noClaim ? { label: "No claim to send", disabled: true, back }
      : d.claim !== undefined ? { label: "Next →", onClick: () => setPhase("verdict"), back } : { label: "Pick a claim first", disabled: true, back })
    : phase === "verdict" ? (d.verdict ? { label: "Next →", onClick: () => setPhase("proof"), back } : { label: "Pick one first", disabled: true, back })
    : phase === "proof" ? (d.verdict === "not-in-notes" || d.evidence.length > 0 ? { label: "Next →", onClick: () => setPhase("why"), back } : { label: "Tap a note first", disabled: true, back })
    : !d.reason ? { label: "Pick one first", disabled: true, back }
    : busy ? { label: "Saving…", disabled: true, back }
    : { label: "Submit for my teacher →", onClick: () => void submit(), back });
  const stepper = !!state && !!card;
  useBoardSteps(taskId, stepper ? CP_STEPS : null, submitted ? CP_STEPS.length : idx, back ? (i) => { if (i < idx) setPhase(CP[i]); } : undefined);

  const set = (patch: Partial<ClaimCheck>) => save({ ...lab, draft: { ...d, ...patch, checked: false } });
  const pills = [
    ...(idx > 1 && d.claim !== undefined && sentences[d.claim] ? [{ k: "Claim", v: `“${sentences[d.claim].length > 46 ? `${sentences[d.claim].slice(0, 45).trimEnd()}…` : sentences[d.claim]}”` }] : []),
    ...(idx > 2 && d.verdict ? [{ k: "Notes say", v: VERDICT_LABEL[d.verdict as VerdictId].toLowerCase() }] : []),
    ...(idx > 3 ? [{ k: "Proof", v: d.evidence.length ? d.evidence.join(", ") : "no note" }] : []),
  ];
  const replyBubbles = learner && buddy && (
    <div data-testid={`${prefix}-reply`}>
      <Bubble who="learner">{learner.textRemoved ? <em>(text removed)</em> : learner.text}</Bubble>
      <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card {lab.revision}</span></>} testId={`${prefix}-reply-text`}>{replyText ?? <em>(text removed)</em>}</Bubble>
    </div>
  );

  return (
    <div className="vb-l4-card">
      <LoadProblem load={load} onRetry={() => void refresh()} prefix={prefix} />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid={`${prefix}-no-session`}>
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">{boardName} needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix={prefix} busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card ${rev}.`)} />
      )}
      {state && card && !submitted && phase === "ask" && (
        stopped && turn.note ? (
          // the help path: a calm card of its own, no "try again" of the same
          // ask. Monitor, never block: a quiet way to ask something else, so
          // the child is never stuck on this screen (same as L3's in-and-out).
          <StepCard kicker="Please read this" title="Talk to a grown-up" testId={`${prefix}-stop`}>
            <TurnNoteView note={{ ...turn.note, tone: "info" }} testId={`${prefix}-turn-note`} />
            <button type="button" className="vb-pill-undo" style={{ marginTop: 10 }} onClick={() => turn.setNote(null)} data-testid={`${prefix}-stop-continue`}>Ask a different question</button>
          </StepCard>
        ) : (
          <StepCard kicker="Your check goes to your teacher" title="Ask your buddy a question" testId={`${prefix}-ask`}>
            <span className="vb-chip" data-testid={`${prefix}-revision`}>card {card.revision}</span>
            <p className="hb-hint">Pick a question or write your own. In this preview it never counts as done.</p>
            <div className="vb-l4-frames">{frames.map((f, i) => <button key={f} type="button" className="vb-frame" onClick={() => setMessage(f)} data-testid={`${prefix}-frame-${i}`}>{f}</button>)}</div>
            <label className="vb-field">
              <span>Your question ({message.length}/{CAPS.question})</span>
              <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={turn.sending} data-testid={`${prefix}-question`} />
            </label>
            <div className="vb-step-actions">
              <button type="button" className="hb-btn is-primary vb-primary" disabled={!message.trim() || turn.sending} onClick={() => void ask()} data-testid={`${prefix}-ask-btn`}>{turn.sending ? "Waiting for the buddy…" : "Ask in a fresh chat"}</button>
              {turn.note?.retry && <button type="button" className="vb-l4-quiet" disabled={turn.sending} onClick={() => void retry()} data-testid={`${prefix}-retry`}>Try again</button>}
            </div>
            {turn.note && <TurnNoteView note={turn.note} testId={`${prefix}-turn-note`} />}
          </StepCard>
        )
      )}
      {state && card && !submitted && phase !== "ask" && (
        <>
          <AnswerPills items={pills} testId={`${prefix}-pills`} />
          {noClaim && phase === "claim" ? (
            <StepCard kicker="Pick a claim" title="No claim to check" testId={`${prefix}-no-claim`}>
              {replyBubbles}
              <Note tone="info">No claim to check in this reply, so there is nothing to send. That is fine: if your buddy's job is to ask first, it is doing its job. Ask it something else, or change its job in Lesson 2.</Note>
              <div className="vb-l4-links">
                {claimable.length > 0 && <button type="button" className="vb-l4-quiet" onClick={() => save({ ...lab, noClaim: false })} data-testid={`${prefix}-claim-after-all`}>Pick a sentence after all</button>}
                <button type="button" className="vb-l4-quiet" onClick={() => setPhase("ask")} data-testid={`${prefix}-ask-else`}>Ask something else</button>
              </div>
            </StepCard>
          ) : phase === "claim" ? (
            <StepCard kicker="Pick ONE claim" title="Which sentence tells you something?" testId={`${prefix}-checker`}>
              {replyBubbles}
              <BigChoices>
                {sentences.map((s, i) => <BigChoice key={i} emoji="💬" label={`“${s}”`} selected={d.claim === i}
                  onClick={() => save({ ...lab, draft: s.trim().endsWith("?") ? { ...d, claim: undefined, checked: false } : { ...d, claim: i, checked: false } })} testId={`${prefix}-claim-${i}`} />)}
              </BigChoices>
              {d.claim === undefined && <p className="hb-hint">A question is not a claim: pick a sentence that tells you something.</p>}
              <div className="vb-l4-links">
                <button type="button" className="vb-l4-quiet" onClick={() => save({ ...lab, noClaim: true, draft: { evidence: [] } })} data-testid={`${prefix}-claim-none`}>This reply has no claim to check</button>
              </div>
            </StepCard>
          ) : phase === "verdict" ? (
            <StepCard kicker="Check it" title="What do the notes say about it?" testId={`${prefix}-checker`}>
              <NotesRef p={prefix} notes={notes} />
              <BigChoices>
                {VERDICTS.map((v) => <BigChoice key={v} emoji={v === "supported" ? "✅" : v === "contradicted" ? "❌" : "🤷"} label={VERDICT_LABEL[v]} selected={d.verdict === v}
                  onClick={() => set({ verdict: v, evidence: v === "not-in-notes" ? [] : d.evidence })} testId={`${prefix}-verdict-${v}`} />)}
              </BigChoices>
            </StepCard>
          ) : phase === "proof" ? (
            <StepCard kicker="Check it" title={d.verdict === "not-in-notes" ? "Is there a note for it?" : "Which note shows it?"} testId={`${prefix}-checker`}>
              <NotesPick p={prefix} notes={notes} picked={d.evidence} enabled={d.verdict !== "not-in-notes"} wrong={false}
                label={d.verdict === "not-in-notes" ? "Not in the notes: there is no note to tap." : "The notes. Tap the note that shows it."} onChange={(evidence) => set({ evidence })} />
            </StepCard>
          ) : (
            <StepCard kicker="Check it" title="Why?" testId={`${prefix}-checker`}>
              <BigChoices>
                {CHECK_REASONS.map((r) => <BigChoice key={r} emoji={REASON_EMOJI[r] ?? "💭"} label={CHECK_REASON_LABEL[r]} selected={d.reason === r} onClick={() => set({ reason: r })} testId={`${prefix}-reason-${r}`} />)}
              </BigChoices>
              {submitNote && <div data-testid={`${prefix}-submit-note`}><Note tone={submitNote.tone}>{submitNote.text}</Note></div>}
            </StepCard>
          )}
        </>
      )}
      {submitted && (
        <StepCard kicker="Sent" title="Your check" testId={`${prefix}-submitted`}>
          <dl className="vb-log">
            <dt>Claim</dt><dd>{submitted.textRemoved ? <em>the words were removed</em> : `“${(submitted.text as { claim?: string } | null)?.claim ?? ""}”`}</dd>
            <dt>Notes say</dt><dd>{VERDICT_LABEL[submitted.data.verdict as VerdictId]}</dd>
            <dt>Proof</dt><dd>{((submitted.data.sentenceIds as string[] | undefined) ?? []).join(", ") || "no note"}</dd>
          </dl>
          <p data-testid={`${prefix}-status`} className="vb-status">
            {submitted.review ? REVIEW_TEXT[submitted.review.mark] : "Submitted. Waiting for your teacher to look."}
          </p>
          {submitNote && <div data-testid={`${prefix}-submit-note`}><Note tone={submitNote.tone}>{submitNote.text}</Note></div>}
          <div className="vb-l4-links">
            <button type="button" className="vb-l4-quiet" onClick={() => { setSubmitNote(null); save({ draft: { evidence: [] } }); setPhase("ask"); }} data-testid={`${prefix}-again`}>Check another claim</button>
          </div>
        </StepCard>
      )}
    </div>
  );
}

/** The one-page version (still used by L5 My Warning List). */
/** Ask your own buddy, pick ONE claim (never invented), check it against the
 *  card's notes, and SUBMIT it for the teacher; shows the teacher's mark. The
 *  check lives on the server; this device keeps only which one it was. Shared
 *  by L4 Check My Buddy and L5 My Warning List (batch 8.4). */
export function OwnCheck({ lessonId, taskId, prefix, boardName, frames = FRAMES, onProgress }: {
  lessonId: string; taskId: string; prefix: string; boardName: string; frames?: string[]; onProgress?: (at: 0 | 1 | 2) => void;
}) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<CheckMineLab>(() => readLab<CheckMineLab>(lessonId, taskId, { draft: { evidence: [] } }));
  const save = (next: CheckMineLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const [message, setMessage] = useState("");
  const [submitNote, setSubmitNote] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const conv = lab.conversationId && state ? state.conversations.find((c) => c.id === lab.conversationId) : undefined;
  const buddy = conv?.turns.find((t) => t.id === lab.buddyTurnId);
  const learner = conv?.turns.find((t) => t.role === "learner");
  const replyText = buddy && !buddy.textRemoved ? buddy.text ?? "" : null;
  const sentences = replyText ? sentencesOf(replyText) : [];
  // a claim tells something; a sentence that only asks is not a claim
  const claimable = sentences.map((s, i) => ({ s, i })).filter((x) => !x.s.trim().endsWith("?"));
  // the proof comes from the notes this card was given (its packed sentence ids)
  const notes = useMemo(() => {
    const ids = ((card?.fields as { sentenceIds?: string[] } | undefined)?.sentenceIds ?? []);
    return ALL_PLANTS.filter((s) => ids.includes(s.id));
  }, [card]);
  const submitted = lab.submittedFactId && state ? state.facts.find((f) => f.id === lab.submittedFactId) : undefined;
  const at: 0 | 1 | 2 = submitted ? 2 : lab.conversationId ? 1 : 0;
  useEffect(() => { onProgress?.(at); }, [at, onProgress]);

  const record = (done: TurnDone | null) => {
    if (!done || !card) return;
    setMessage("");
    save({ conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, revision: card.revision, draft: { evidence: [] }, noClaim: false });
  };
  const ask = async () => { if (!card || !message.trim()) return; record(await turn.ask({ cardId: card.id, message: message.trim(), conversationId: "new", expectedHead: null })); };
  const retry = async () => record(await turn.ask("retry"));

  const submit = async () => {
    if (!state || !card || !lab.conversationId || !lab.buddyTurnId || lab.draft.claim === undefined || !complete(lab.draft)) return;
    // one id per check, reused by "Try again" until the server keeps it, so a
    // lost reply never sends a second check (review F2)
    const id = lab.pendingFactId ?? newActionKey();
    const withPending: CheckMineLab = { ...lab, pendingFactId: id };
    save(withPending);
    setBusy(true); setSubmitNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "check", cardVersionId: card.id, conversationId: lab.conversationId,
      data: { turnId: lab.buddyTurnId, verdict: lab.draft.verdict, sentenceIds: lab.draft.evidence, reasonId: lab.draft.reason },
      text: { claim: sentences[lab.draft.claim] },
    }] });
    setBusy(false);
    // a 200 carries one status per fact: only inserted/existing is kept (review F3)
    if (factKept(r, id)) {
      save({ ...withPending, submittedFactId: id, pendingFactId: undefined });
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setSubmitNote({ tone: "ok", text: "Submitted for your teacher to look at. Software does not mark it right or wrong." });
    } else {
      setSubmitNote({ tone: "warn", text: "The check was not saved. Your choices are still here. Try again." });
    }
  };

  return (
    <>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix={prefix} />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid={`${prefix}-no-session`}>
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">{boardName} needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix={prefix} busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card ${rev}.`)} />
      )}
      {state && card && !submitted && (
        <section className="hb-panel" data-testid={`${prefix}-ask`}>
          <h3>Ask your buddy <span className="vb-chip" data-testid={`${prefix}-revision`}>card {card.revision}</span></h3>
          <div className="hb-row vb-wrap">{frames.map((f, i) => <button key={f} type="button" className="vb-frame" onClick={() => setMessage(f)} data-testid={`${prefix}-frame-${i}`}>{f}</button>)}</div>
          <label className="vb-field">
            <span>Your question ({message.length}/{CAPS.question})</span>
            <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={turn.sending} data-testid={`${prefix}-question`} />
          </label>
          <div className="hb-row">
            <button type="button" className="hb-btn is-primary" disabled={!message.trim() || turn.sending} onClick={() => void ask()} data-testid={`${prefix}-ask-btn`}>{turn.sending ? "Waiting for the buddy…" : "Ask in a fresh chat"}</button>
            {turn.note?.retry && <button type="button" className="hb-btn" disabled={turn.sending} onClick={() => void retry()} data-testid={`${prefix}-retry`}>Try again</button>}
          </div>
          {turn.note && <TurnNoteView note={turn.note} testId={`${prefix}-turn-note`} />}
        </section>
      )}
      {state && card && learner && buddy && (
        <section className="hb-panel" data-testid={`${prefix}-reply`}>
          <Bubble who="learner">{learner.textRemoved ? <em>(text removed)</em> : learner.text}</Bubble>
          <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card {lab.revision}</span></>} testId={`${prefix}-reply-text`}>{replyText ?? <em>(text removed)</em>}</Bubble>
          {/* Whether a sentence is a FACT is the child's call (a live reply is
              full of "Great question!"); the board only rules out questions.
              Saying "no claim" records nothing and invents nothing. */}
          {replyText !== null && (claimable.length === 0 || lab.noClaim) && (
            <div data-testid={`${prefix}-no-claim`}>
              <Note tone="info">No claim to check in this reply, so there is nothing to send. That is fine: if your buddy's job is to ask first, it is doing its job. Ask it something else, or change its job in Lesson 2.</Note>
              {claimable.length > 0 && <button type="button" className="hb-btn" onClick={() => save({ ...lab, noClaim: false })} data-testid={`${prefix}-claim-after-all`}>Pick a sentence after all</button>}
            </div>
          )}
          {replyText !== null && claimable.length > 0 && !lab.noClaim && !submitted && (
            <>
              <ClaimChecker prefix={prefix} sentences={sentences} notes={notes} value={lab.draft}
                onChange={(v) => save({ ...lab, draft: v.claim !== undefined && sentences[v.claim]?.trim().endsWith("?") ? { ...v, claim: undefined } : v })} />
              {lab.draft.claim === undefined && <p className="hb-hint">A question is not a claim: pick a sentence that tells you something.</p>}
              <div className="hb-row vb-wrap">
                <button type="button" className="hb-btn is-primary" disabled={!complete(lab.draft) || busy} onClick={() => void submit()} data-testid={`${prefix}-submit`}>Submit for my teacher</button>
                <button type="button" className="hb-btn" onClick={() => save({ ...lab, noClaim: true, draft: { evidence: [] } })} data-testid={`${prefix}-claim-none`}>This reply has no claim to check</button>
              </div>
            </>
          )}
          {submitNote && <div data-testid={`${prefix}-submit-note`}><Note tone={submitNote.tone}>{submitNote.text}</Note></div>}
        </section>
      )}
      {submitted && (
        <section className="hb-panel" data-testid={`${prefix}-submitted`}>
          <h3>Your check</h3>
          <dl className="vb-log">
            <dt>Claim</dt><dd>{submitted.textRemoved ? <em>the words were removed</em> : `“${(submitted.text as { claim?: string } | null)?.claim ?? ""}”`}</dd>
            <dt>Notes say</dt><dd>{VERDICT_LABEL[submitted.data.verdict as VerdictId]}</dd>
            <dt>Proof</dt><dd>{((submitted.data.sentenceIds as string[] | undefined) ?? []).join(", ") || "no note"}</dd>
          </dl>
          <p data-testid={`${prefix}-status`} className="vb-status">
            {submitted.review ? REVIEW_TEXT[submitted.review.mark] : "Submitted. Waiting for your teacher to look."}
          </p>
          <button type="button" className="hb-btn" onClick={() => { setSubmitNote(null); save({ draft: { evidence: [] } }); }} data-testid={`${prefix}-again`}>Check another claim</button>
        </section>
      )}
    </>
  );
}
