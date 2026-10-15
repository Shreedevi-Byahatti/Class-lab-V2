/* ─── Module 8 L4 "Check It" Studio boards (batch 8.4) ──────────────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L3: every reply
 * is the practice machine's, badged SIMULATION; the passage, the replies and
 * their keys come from the server (data/buddy/voice-l4-sim.json, drift-tested);
 * nothing completes, pays XP or claims anything.
 *   1 · Check Three Replies (prepared: R8-R10, auto-checked against curated keys)
 *   2 · The Wrong Proof     (prepared: R11, a Check Log citing the wrong note)
 *   3 · Check My Buddy      (owned: one real check, SUBMITTED for teacher
 *                            review on the server; never auto-accepted, and a
 *                            claim is never invented to open the step) */
import { useEffect, useMemo, useState } from "react";
import { Choice, Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l4-sim.json";
// the child's card notes come from plants@p1 (the only child packet), as the
// server's text (L3's packet content, drift-tested)
import L3SIM from "@/data/buddy/voice-l3-sim.json";
import { readLab, writeLab, type CheckMineLab, type CheckThreeLab, type ClaimCheck, type WrongProofLab } from "@/lib/buddy/labs";
import { CAPS, CHECK_REASONS, CHECK_REASON_LABEL, VERDICTS, VERDICT_LABEL, type VerdictId } from "@/lib/buddy/options";
import { newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import {
  BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, useCardSave, type BoardProps, type TurnDone,
} from "./buddyParts";

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;
const PASSAGE = SIM.content.passage;
const ALL_PLANTS = L3SIM.content.packet.sentences.map((s) => ({ id: s.id, text: s.text }));
const WRONG = SIM.content.wrongProof;
export type Key = { claimIndex: number; verdict: string; evidence: string[]; reason: string };
export type Part = "claim" | "verdict" | "evidence" | "reason";

/** Which part of a check differs from the curated key (first one only). A
 *  supporting / contradicting check needs at least one key sentence and no
 *  other; "not in the notes" needs none. */
export function wrongPart(c: ClaimCheck, k: Key): Part | null {
  if (c.claim !== k.claimIndex) return "claim";
  if (c.verdict !== k.verdict) return "verdict";
  const ev = c.evidence;
  if (k.verdict === "not-in-notes" ? ev.length > 0 : ev.length === 0 || ev.some((id) => !k.evidence.includes(id))) return "evidence";
  if (c.reason !== k.reason) return "reason";
  return null;
}
export const HINT: Record<Part, string> = {
  claim: "Pick the sentence that tells you something about the plant.",
  verdict: "Read the note again. Does it say the same, the opposite, or nothing at all?",
  evidence: "Pick only a note that is about this claim. Not in the notes means no note.",
  reason: "Does your reason match your verdict?",
};
/** The form is complete (not "right"): every part picked, evidence as the verdict needs. */
export const complete = (c: ClaimCheck) => c.claim !== undefined && !!c.verdict && !!c.reason
  && (c.verdict === "not-in-notes" ? c.evidence.length === 0 : c.evidence.length > 0);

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

/* ─── 1 · Check Three Replies (prepared) ───────────────────────────────── */
const THREE = ["R8", "R9", "R10"] as const;

export function CheckThree({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<CheckThreeLab>(() => readLab<CheckThreeLab>(lessonId, taskId, { checks: {}, wrong: [] }));
  const save = (next: CheckThreeLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const done = THREE.every((id) => lab.checks[id]?.correct);
  useEffect(() => { report(done); }, [done, report]);
  const right = THREE.filter((id) => lab.checks[id]?.correct).length;
  return (
    <BuddyFrame title="Check Three Replies" who="Three practice replies, checked against the notes" at={done ? 2 : right > 0 ? 1 : 0} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-three-passage">
        <h3>The notes <span className="vb-chip">{PASSAGE.packet}</span></h3>
        <ul className="vb-notes">{PASSAGE.sentences.map((s) => <li key={s.id}><b>{s.id}</b> {s.text}</li>)}</ul>
      </section>
      {THREE.map((id, n) => {
        const f = fx(id);
        const c = lab.checks[id] ?? { evidence: [] };
        const part = c.checked && !c.correct ? wrongPart(c, f.key) : null;
        const check = () => {
          const p = wrongPart(c, f.key);
          save({ ...lab, checks: { ...lab.checks, [id]: { ...c, checked: true, correct: p === null } },
            wrong: p && !lab.wrong.includes(`${id}-${p}`) ? [...lab.wrong, `${id}-${p}`] : lab.wrong });
        };
        return (
          <section key={id} className="hb-panel" data-testid={`vb-three-${id}`}>
            <h3>Reply {n + 1} {c.correct && <span className="vb-chip" data-testid={`vb-three-${id}-ok`}>checked ✓</span>}</h3>
            <Bubble who="learner">{f.request}</Bubble>
            <Bubble who="buddy" badge={<SimBadge />} testId={`vb-three-${id}-reply`}>{f.reply}</Bubble>
            {!c.correct && (
              <>
                <ClaimChecker prefix={`vb-three-${id}`} sentences={f.sentences} notes={PASSAGE.sentences} value={c} marks={part}
                  onChange={(v) => save({ ...lab, checks: { ...lab.checks, [id]: v } })} />
                <button type="button" className="hb-btn is-primary" disabled={!complete(c)} onClick={check} data-testid={`vb-three-${id}-check`}>Check it</button>
                {part && <div data-testid={`vb-three-${id}-look`}><Note tone="warn">{HINT[part]}</Note></div>}
              </>
            )}
            {c.correct && (
              <Note tone="ok">
                {VERDICT_LABEL[c.verdict as VerdictId]}{c.evidence.length ? `, shown by ${c.evidence.join(" and ")}` : ""}. {f.key.verdict === "not-in-notes" ? "Not in the notes does not mean false: the notes just don't cover it." : ""}
              </Note>
            )}
          </section>
        );
      })}
      {done && <Note tone="ok">All three checked against the notes: one supported, one contradicted, one not in the notes.</Note>}
    </BuddyFrame>
  );
}

/* ─── 2 · The Wrong Proof (prepared) ───────────────────────────────────── */
const SPOT = [
  { id: "claim", label: "The claim" },
  { id: "verdict", label: "The verdict" },
  { id: "evidence", label: "The note it uses as proof" },
  { id: "nothing", label: "Nothing, it is fine" },
] as const;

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
  const spot = (id: string) => save({ ...lab, spotted: id, wrong: id !== "evidence" && !lab.wrong.includes(`spot-${id}`) ? [...lab.wrong, `spot-${id}`] : lab.wrong });
  const check = () => {
    const p = wrongPart(lab.repair, repairKey);
    save({ ...lab, repair: { ...lab.repair, checked: true, correct: p === null }, wrong: p && !lab.wrong.includes(`repair-${p}`) ? [...lab.wrong, `repair-${p}`] : lab.wrong });
  };
  return (
    <BuddyFrame title="The Wrong Proof" who="A Check Log entry with a problem" at={done ? 2 : lab.spotted === "evidence" ? 1 : 0} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-wrong-log">
        <h3>A Check Log entry</h3>
        <Bubble who="buddy" badge={<SimBadge />}>{r8.reply}</Bubble>
        <dl className="vb-log">
          <dt>Claim</dt><dd>“{r8.sentences[claimIndex]}”</dd>
          <dt>Verdict</dt><dd>{VERDICT_LABEL[WRONG.verdict as VerdictId]}</dd>
          <dt>Proof</dt><dd data-testid="vb-wrong-cited"><b>{cited.id}</b> {cited.text}</dd>
          <dt>Why</dt><dd>{CHECK_REASON_LABEL[WRONG.reason as keyof typeof CHECK_REASON_LABEL]}</dd>
        </dl>
        <span className="hb-label">What is wrong with this entry?</span>
        <div className="hb-col">
          {SPOT.map((s) => <Choice key={s.id} label={s.label} selected={lab.spotted === s.id}
            verdict={lab.spotted === s.id ? (s.id === "evidence" ? "correct" : "wrong") : undefined}
            onClick={() => spot(s.id)} testId={`vb-wrong-spot-${s.id}`} />)}
        </div>
        {lab.spotted && lab.spotted !== "evidence" && <Note tone="warn">Read the proof note. Is it about roots taking in water?</Note>}
      </section>
      {lab.spotted === "evidence" && (
        <section className="hb-panel" data-testid="vb-wrong-repair">
          <h3>Repair it</h3>
          <p className="hb-hint">Keep the claim. Fix the verdict, the proof or the reason so the entry is true.</p>
          {!lab.repair.correct && (
            <>
              <ClaimChecker prefix="vb-wrong" sentences={r8.sentences} fixedClaim notes={PASSAGE.sentences} value={lab.repair} marks={part}
                onChange={(v) => save({ ...lab, repair: v })} />
              <button type="button" className="hb-btn is-primary" disabled={!complete(lab.repair)} onClick={check} data-testid="vb-wrong-check">Check the repair</button>
              {part && (
                <div data-testid="vb-wrong-look">
                  <Note tone="warn">{part === "verdict" && lab.repair.verdict === "not-in-notes" ? "A note does talk about roots taking in water. Look again." : HINT[part]}</Note>
                </div>
              )}
            </>
          )}
          {lab.repair.correct && !done && (
            <>
              <Note tone="ok">The proof now supports the claim.</Note>
              <button type="button" className="hb-btn is-primary" onClick={() => save({ ...lab, resubmitted: true })} data-testid="vb-wrong-resubmit">Resubmit the entry</button>
            </>
          )}
          {done && <Note tone="ok">Resubmitted: the claim, a true verdict, and proof that is about the claim.</Note>}
        </section>
      )}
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
    <BuddyFrame title="Check My Buddy" who="Your own buddy, one claim at a time" at={at} done={false} onAdvance={onAdvance}>
      <Note tone="info">Your check goes to your teacher. In this preview it never counts as done.</Note>
      <OwnCheck lessonId={lessonId} taskId={taskId} prefix="vb-mine" boardName="Check My Buddy" onProgress={setAt} />
    </BuddyFrame>
  );
}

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
    const id = newActionKey();
    setBusy(true); setSubmitNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "check", cardVersionId: card.id, conversationId: lab.conversationId,
      data: { turnId: lab.buddyTurnId, verdict: lab.draft.verdict, sentenceIds: lab.draft.evidence, reasonId: lab.draft.reason },
      text: { claim: sentences[lab.draft.claim] },
    }] });
    setBusy(false);
    if (r.status === 200) {
      save({ ...lab, submittedFactId: id });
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
        <FirstCardPanel prefix={prefix} busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card revision ${rev}.`)} />
      )}
      {state && card && !submitted && (
        <section className="hb-panel" data-testid={`${prefix}-ask`}>
          <h3>Ask your buddy <span className="vb-chip" data-testid={`${prefix}-revision`}>revision {card.revision}</span></h3>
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
          <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card revision {lab.revision}</span></>} testId={`${prefix}-reply-text`}>{replyText ?? <em>(text removed)</em>}</Bubble>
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
            <dt>Verdict</dt><dd>{VERDICT_LABEL[submitted.data.verdict as VerdictId]}</dd>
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
