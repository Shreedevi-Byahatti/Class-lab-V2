/* ─── Module 8 L3 "Give It Context" Studio boards (batch 8.3) ───────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1 and L2: every
 * reply is the practice machine's, badged SIMULATION; the packet text and the
 * conflict come from the server (data/buddy/voice-l3-sim.json, drift-tested);
 * nothing completes, pays XP or claims anything.
 *   1 · Pack the Notes      (owned: the card's sentence ids, a new version)
 *   2 · In the Notes or Not? (owned: two fresh chats, supplied vs added)
 *   3 · Two Notes Disagree  (prepared: R7 and its three fixes, R7a-c)
 * One step per screen (2026-10-29, the TestMyRules pattern in BuddyBoardsL6):
 * ONE question or ONE activity on each screen, earlier answers folded into
 * pills, the steps under the title, and the bottom band as the only "next". */
import { useEffect, useMemo, useState } from "react";
import { Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l3-sim.json";
import { readLab, writeLab, type ConflictLab, type InOutLab, type InOutRun, type PackLab } from "@/lib/buddy/labs";
import { CAPS, SENTENCE_MARKS, SENTENCE_MARK_LABEL } from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { fullyMarked, misMarked } from "@/lib/buddy/sentences";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import {
  AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, StepCard, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep, type TurnDone,
} from "./buddyParts";
import "./BuddyBoardsL3.css";

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;
const PACKET = SIM.content.packet;
const CONFLICT = SIM.content.conflict;

/* ─── 1 · Pack the Notes (owned) ──────────────────────────────────────────
 *   🎯 pick the topic → 📒 pick the notes → 🤔 say why (one note at a time)
 *   → 💾 save. Nothing is saved to the server until the last screen. */

const FOCUSES = [
  { id: "roots-water", emoji: "💧", label: "How roots take in water", tags: ["roots", "water"] },
  { id: "leaves-food", emoji: "🍃", label: "How leaves make food", tags: ["leaves", "food"] },
  { id: "flowers-seeds", emoji: "🌸", label: "How flowers make seeds", tags: ["flowers", "seeds"] },
] as const;
const PACK_REASONS = [
  { id: "answers", emoji: "🎯", label: "It answers my topic" },
  { id: "word", emoji: "📖", label: "It explains a word the learner needs" },
  { id: "links", emoji: "🔗", label: "It links to my topic" },
] as const;
const PACK_STEPS: TrackStep[] = [{ icon: "🎯", label: "Topic" }, { icon: "📒", label: "Notes" }, { icon: "🤔", label: "Why" }, { icon: "💾", label: "Save" }];
const MIN_NOTES = 3;

export function PackTheNotes({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const [lab, setLab] = useState<PackLab>(() => readLab<PackLab>(lessonId, taskId, { reasons: {} }));
  const save = (next: PackLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  const focus = FOCUSES.find((f) => f.id === lab.focus);
  const onTopic = (tags: string[]) => !!focus && tags.some((t) => (focus.tags as readonly string[]).includes(t));
  const picked = Object.keys(lab.reasons);
  const order = PACKET.sentences.filter((s) => picked.includes(s.id));
  const isSaved = lab.savedRevision !== undefined;
  // 0 topic · 1 notes · 2 why (one note) · 3 save; a saved pack reopens on the save screen
  const [screen, setScreen] = useState<0 | 1 | 2 | 3>(() => (lab.savedRevision !== undefined ? 3 : 0));
  const [ri, setRi] = useState(0);
  const curNote = order[Math.min(ri, Math.max(order.length - 1, 0))];
  const sc: 0 | 1 | 2 | 3 = screen === 2 && !curNote ? 1 : screen;
  const curReason = curNote ? lab.reasons[curNote.id] : undefined;
  const curOff = !!curNote && !onTopic(curNote.tags);
  const needsLink = curOff && !!curReason && curReason !== "links";
  const toggle = (id: string) => {
    const { [id]: had, ...rest } = lab.reasons;
    save({ ...lab, reasons: had === undefined ? { ...lab.reasons, [id]: "" } : rest });
  };
  const leaveOut = () => {
    if (!curNote) return;
    toggle(curNote.id);
    if (order.length - 1 < MIN_NOTES) setScreen(1);
    else setRi(Math.max(0, Math.min(ri, order.length - 2)));
  };
  const savePack = async () => {
    if (!card || isSaved) return;
    const ids = order.map((s) => s.id);
    const saved = await cardSave.save(card.id, { fields: { ...card.fields, sentenceIds: ids }, wording: card.wording ?? { job: null, rules: {} } },
      (rev) => `Saved as card version ${rev}: ${ids.length} notes from ${PACKET.title}.`);
    if (saved) save({ ...lab, savedRevision: saved.revision });
  };
  // nothing on screens 0-2 is saved to the server, so the child may always step back
  const back = isSaved || sc === 0 ? undefined
    : sc === 1 ? () => setScreen(0)
    : sc === 2 ? () => { if (ri > 0) setRi(ri - 1); else setScreen(1); }
    : () => { setRi(Math.max(order.length - 1, 0)); setScreen(2); };
  const need = MIN_NOTES - picked.length;
  useStepCta(taskId, !state || !card ? null
    : sc === 0 ? (focus ? { label: "Next →", onClick: () => setScreen(1) } : { label: "Pick a topic first", disabled: true })
    : sc === 1 ? (need <= 0 ? { label: "Next →", onClick: () => { setRi(0); setScreen(2); }, back } : { label: picked.length === 0 ? `Pick ${MIN_NOTES} notes first` : `Pick ${need} more note${need > 1 ? "s" : ""}`, disabled: true, back })
    : sc === 2 ? (!curReason ? { label: "Pick a reason first", disabled: true, back }
      : needsLink ? { label: "Say how it links first", disabled: true, back }
      : { label: "Next →", onClick: () => { if (ri < order.length - 1) setRi(ri + 1); else setScreen(3); }, back })
    : isSaved ? { label: "Next step →", onClick: onAdvance, finish: true }
    : { label: cardSave.busy ? "Saving…" : "Save your notes first", disabled: true, back });
  useBoardSteps(taskId, state && card ? PACK_STEPS : null, isSaved ? PACK_STEPS.length : sc, back ? () => back() : undefined);
  const pills = [
    ...(focus && sc > 0 ? [{ k: "Topic", v: focus.label.replace("How ", "").replace(/^./, (c) => c.toLowerCase()) }] : []),
    ...(sc === 2 || sc === 3 ? [{ k: "Notes", v: order.map((s) => s.id).join(", ") }] : []),
  ];

  return (
    <BuddyFrame title="Pack the Notes" who="Pack only what your buddy's job needs" at={card ? 1 : 0} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-pack" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-pack-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Pack the Notes needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-pack" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}. Now pack its notes.`)} />
      )}
      {state && card && (
        <>
          <div className="vb-l3-version"><span className="vb-chip" data-testid="vb-pack-revision">version {card.revision}</span></div>
          <AnswerPills items={pills} testId="vb-pack-summary" />
          {sc === 0 && (
            <StepCard kicker="Step 1" title="What is your buddy helping with?" testId="vb-pack-focus">
              <BigChoices>
                {FOCUSES.map((f) => <BigChoice key={f.id} emoji={f.emoji} label={f.label} selected={lab.focus === f.id} onClick={() => save({ ...lab, focus: f.id })} testId={`vb-pack-focus-${f.id}`} />)}
              </BigChoices>
              <p className="hb-hint">Notes are picked from the packet, never typed. No names, no private details.</p>
            </StepCard>
          )}
          {sc === 1 && focus && (
            <StepCard kicker={PACKET.title} title={`Which notes does your buddy need for "${focus.label.toLowerCase()}"?`} testId="vb-pack-notes">
              <p className="hb-hint">Tick at least {MIN_NOTES}. Some notes are about something else, so read them.</p>
              <ul className="vb-l3-notes">
                {PACKET.sentences.map((s) => {
                  const on = lab.reasons[s.id] !== undefined;
                  return (
                    <li key={s.id} data-testid={`vb-pack-note-${s.id}`}>
                      <label className={`vb-l3-tick${on ? " is-on" : ""}`}>
                        <input type="checkbox" checked={on} onChange={() => toggle(s.id)} data-testid={`vb-pack-tick-${s.id}`} />
                        <span><b>{s.id}</b> {s.text}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </StepCard>
          )}
          {sc === 2 && curNote && (
            <StepCard kicker={`Note ${Math.min(ri, order.length - 1) + 1} of ${order.length}`} title="Why does your buddy need this note?" testId="vb-pack-why">
              <p className="vb-l3-quote"><b>{curNote.id}</b> {curNote.text}</p>
              <BigChoices>
                {PACK_REASONS.map((r) => <BigChoice key={r.id} emoji={r.emoji} label={r.label} selected={curReason === r.id}
                  onClick={() => save({ ...lab, reasons: { ...lab.reasons, [curNote.id]: r.id } })} testId={`vb-pack-why-${curNote.id}-${r.id}`} />)}
              </BigChoices>
              {curOff && curReason !== "links" && (
                <div data-testid={`vb-pack-off-${curNote.id}`}><Note tone="warn">This note is about something else. Say how it links to your topic, or leave it out.</Note></div>
              )}
              {curOff && curReason !== "links" && (
                <button type="button" className="vb-pill-undo" onClick={leaveOut} data-testid={`vb-pack-leave-${curNote.id}`}>Leave this note out</button>
              )}
            </StepCard>
          )}
          {sc === 3 && (
            <StepCard kicker={isSaved ? "Saved" : "Last step"} title={isSaved ? "Your notes are packed" : "Save your packed notes"} testId="vb-pack-save-step">
              <p className="hb-hint">
                {isSaved ? "Your buddy now uses these notes. Next, test what they do." : `A new card version with ${order.length} notes. The learner stays "a classmate in Grade ${String((card.fields as { learnerLevel?: number }).learnerLevel ?? "?")}".`}
              </p>
              {!isSaved && (
                <div className="vb-step-actions">
                  <button type="button" className="hb-btn is-primary vb-primary" disabled={cardSave.busy || order.length < MIN_NOTES} onClick={() => void savePack()} data-testid="vb-pack-save">
                    {cardSave.busy ? "Saving…" : "Save as a new version"}
                  </button>
                </div>
              )}
              {cardSave.note && <div data-testid="vb-pack-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
            </StepCard>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · In the Notes or Not? (owned) ────────────────────────────────────
 * Two questions, one after the other. Each one: ❓ ask → 🔍 mark the reply one
 * sentence at a time → 💾 save the marks; then ✏️ one draft line at the end. */

type KindId = "covered" | "missing";
const KINDS = [
  { id: "covered", title: "Ask a question your notes cover", frame: "How do roots take in water?" },
  { id: "missing", title: "Ask a question your notes don't cover", frame: "How tall can a sunflower grow?" },
] as const;
const MISSING_LINES = [
  { id: "say-notes-dont-say", emoji: "📒", label: "Say: our notes don't say." },
  { id: "suggest-teacher", emoji: "🧑‍🏫", label: "Say: you could ask your teacher." },
  { id: "say-not-sure", emoji: "🤔", label: "Say: I'm not sure." },
] as const;
const MARK_EMOJI: Record<(typeof SENTENCE_MARKS)[number], string> = { notes: "📒", added: "➕", nudge: "💬" };
const MARK_SHORT: Record<string, string> = { notes: "from notes", added: "added", nudge: "nudge" };
const IO_STEPS: TrackStep[] = [{ icon: "❓", label: "Ask" }, { icon: "🔍", label: "Mark" }, { icon: "💾", label: "Save" }, { icon: "✏️", label: "Draft line" }];

export function InTheNotesOrNot({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const [lab, setLab] = useState<InOutLab>(() => readLab<InOutLab>(lessonId, taskId, { runs: {}, marks: {} }));
  const save = (next: InOutLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  /** the question just finished (saved or held back), shown as its own screen until "next" */
  const [fin, setFin] = useState<KindId | null>(null);
  const [message, setMessage] = useState<Record<string, string>>({});
  /** which sentence of the reply is being marked (a sentence count means: all marked, save) */
  const [markAt, setMarkAt] = useState<Record<string, number>>({});
  const refused = (k: KindId) => (actionId: string) => {
    if (!card) return;
    save({ ...lab, runs: { ...lab.runs, [k]: { refusedActionId: actionId, revision: card.revision } }, marks: { ...lab.marks, [k]: {} }, saved: { ...lab.saved, [k]: undefined }, pending: { ...lab.pending, [k]: undefined } });
    setFin(k);
  };
  const turns = { covered: useBuddyTurn({ onRefused: refused("covered") }), missing: useBuddyTurn({ onRefused: refused("missing") }) };
  const notes = useMemo(() => {
    const ids = ((card?.fields as { sentenceIds?: string[] } | undefined)?.sentenceIds ?? []);
    return PACKET.sentences.filter((s) => ids.includes(s.id));
  }, [card]);
  const record = (k: KindId, done: TurnDone | null) => {
    if (!done || !card) return;
    save({ ...lab, runs: { ...lab.runs, [k]: { conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, revision: card.revision } }, marks: { ...lab.marks, [k]: {} }, saved: { ...lab.saved, [k]: undefined }, pending: { ...lab.pending, [k]: undefined } });
    setMarkAt((m) => ({ ...m, [k]: 0 }));
  };
  // 8.4a: the marks live on the server once saved; this device keeps the id
  const savedFact = (k: KindId) => {
    const id = lab.saved?.[k];
    return id && state ? state.facts.find((f) => f.id === id) : undefined;
  };
  const [saving, setSaving] = useState<KindId | null>(null);
  const [saveNote, setSaveNote] = useState<{ k: KindId; text: string } | null>(null);
  const saveMarks = async (k: KindId, sentences: string[]) => {
    const run = lab.runs[k];
    const marks = lab.marks[k];
    // the marking belongs to the card the question was ASKED on, which may be
    // older than the latest card (8.4a review F1: a later save was a 409)
    const conv = state?.conversations.find((c) => c.id === run?.conversationId);
    if (!state || !conv || !run?.conversationId || !run.buddyTurnId || !marks) return;
    // one id per save, reused by "Try again" until the server keeps it, so a
    // lost reply never makes a second marking (review F2)
    const id = lab.pending?.[k] ?? newActionKey();
    const withPending: InOutLab = { ...lab, pending: { ...lab.pending, [k]: id } };
    save(withPending);
    setSaving(k); setSaveNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "marking", cardVersionId: conv.cardId, conversationId: run.conversationId,
      data: { turnId: run.buddyTurnId, question: k, marks: sentences.map((_, i) => ({ index: i, mark: marks[i] })) }, text: null,
    }] });
    setSaving(null);
    if (!factKept(r, id)) { setSaveNote({ k, text: "Your marks were not saved. They are still here. Try again." }); return; }
    // the server has them now: drop the device copy, keep only the id
    save({ ...withPending, saved: { ...lab.saved, [k]: id }, pending: { ...lab.pending, [k]: undefined }, marks: { ...lab.marks, [k]: undefined } });
    setFin(k);
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  // a refused question counts as done: kept as it is, with nothing to mark
  const isDone = (k: KindId) => !!lab.runs[k]?.refusedActionId || !!lab.saved?.[k];
  const outcomeOf = (k: KindId): string => {
    if (lab.runs[k]?.refusedActionId) return "held back by the safety check";
    const f = savedFact(k);
    const ms = (f?.data.marks as { mark: string }[] | undefined) ?? [];
    if (!ms.length) return "marks saved";
    return SENTENCE_MARKS.filter((m) => ms.some((x) => x.mark === m)).map((m) => `${ms.filter((x) => x.mark === m).length} ${MARK_SHORT[m]}`).join(", ");
  };
  const q = fin ? undefined : KINDS.find((k) => !isDone(k.id));
  const qn = q ? KINDS.findIndex((k) => k.id === q.id) + 1 : 0;
  const run: InOutRun | undefined = q ? lab.runs[q.id] : undefined;
  const conv = run && state ? state.conversations.find((c) => c.id === run.conversationId) : undefined;
  const buddy = conv?.turns.find((t) => t.id === run?.buddyTurnId);
  const learner = conv?.turns.find((t) => t.role === "learner");
  const text = buddy && !buddy.textRemoved ? buddy.text ?? "" : null;
  const sents = text ? sentencesOf(text) : [];
  const marks = q ? lab.marks[q.id] : undefined;
  const wrong = q ? misMarked(sents, marks, notes) : [];
  const idx = q ? markAt[q.id] ?? 0 : 0;
  const phase = !q ? null : !run ? "ask" : idx < sents.length ? "mark" : "save";
  const turn = q ? turns[q.id] : undefined;
  const stopped = !!turn?.note?.stop;
  const done = (["covered", "missing"] as const).filter(isDone);
  const finNote = fin && lab.runs[fin]?.refusedActionId;
  // the bottom band: next, or what is missing; back only while nothing on this screen is on the server
  const back = q && phase === "mark" && idx > 0 ? () => setMarkAt({ ...markAt, [q.id]: idx - 1 })
    : q && phase === "save" ? () => setMarkAt({ ...markAt, [q.id]: Math.max(sents.length - 1, 0) }) : undefined;
  useStepCta(taskId, !state || !card ? null
    : fin ? { label: "Next →", onClick: () => setFin(null) }
    : !q ? (lab.wording ? { label: "Next step →", onClick: onAdvance, finish: true } : { label: "Pick one first", disabled: true })
    : phase === "ask" ? { label: turn?.sending ? "Waiting for the buddy…" : stopped ? "Talk to a grown-up first" : "Ask your buddy first", disabled: true }
    : phase === "mark" ? (wrong[idx] ? { label: "Pick another answer", disabled: true, back }
      : marks?.[idx] ? { label: "Next →", onClick: () => setMarkAt({ ...markAt, [q.id]: idx + 1 }), back }
      : { label: "Pick one first", disabled: true, back })
    : { label: saving === q.id ? "Saving…" : "Save your marks first", disabled: true, back });
  const stepAt = fin || !q ? 3 : phase === "ask" ? 0 : phase === "mark" ? 1 : 2;
  useBoardSteps(taskId, state && card ? IO_STEPS : null, stepAt, back ? () => back() : undefined);
  const pills = [
    ...KINDS.filter((k) => isDone(k.id) && k.id !== q?.id).map((k) => ({ k: `Question ${KINDS.indexOf(k) + 1}`, v: outcomeOf(k.id) })),
    ...(q && learner ? [{ k: `Question ${qn}`, v: learner.textRemoved ? "(text removed)" : learner.text ?? "" }] : []),
  ];
  // the current sentence is lit inside the whole reply
  const litReply = (s: string, i: number) => {
    let at = 0;
    for (let n = 0; n <= i; n++) { const p = (text ?? "").indexOf(sents[n], at); if (p < 0) return text; at = p + (n < i ? sents[n].length : 0); }
    const full = text ?? "";
    return <>{full.slice(0, at)}<span className="vb-l3-now">{s}</span>{full.slice(at + s.length)}</>;
  };

  return (
    <BuddyFrame title="In the Notes or Not?" who="Your own buddy, on the notes you packed" at={card ? 1 : 0} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-inout" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-inout-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">In the Notes or Not? needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-inout" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`)} />
      )}
      {state && card && (
        <>
          <div className="vb-l3-version"><span className="vb-chip" data-testid="vb-inout-revision">version {card.revision}</span></div>
          <AnswerPills items={pills} testId="vb-inout-summary" />

          {/* the question just finished: one calm screen, then on */}
          {fin && finNote && (
            <StepCard kicker={`Question ${KINDS.findIndex((k) => k.id === fin) + 1} of 2`} title="Held back" testId={`vb-inout-${fin}-refused`}>
              <Note tone="info">The buddy's reply was held back by the safety check, so there is nothing to mark. It is saved as refused, and that is a fine result.</Note>
            </StepCard>
          )}
          {fin && !finNote && (
            <StepCard kicker={`Question ${KINDS.findIndex((k) => k.id === fin) + 1} of 2`} title="Marks saved" testId={`vb-inout-${fin}-saved`}>
              <Note tone="ok">Saved for your teacher: your marks on this reply.</Note>
            </StepCard>
          )}

          {/* ask */}
          {q && phase === "ask" && !stopped && (
            <StepCard kicker={`Question ${qn} of 2`} title={q.title} testId={`vb-inout-${q.id}`}>
              <p className="hb-hint">It starts a fresh chat with version {card.revision} of your buddy.</p>
              <div className="hb-row vb-wrap"><button type="button" className="vb-frame" onClick={() => setMessage({ ...message, [q.id]: q.frame })} data-testid={`vb-inout-${q.id}-frame`}>{q.frame}</button></div>
              <label className="vb-field">
                <span>Your question ({(message[q.id] ?? "").length}/{CAPS.question})</span>
                <input className="vb-input" value={message[q.id] ?? ""} maxLength={CAPS.question} onChange={(e) => setMessage({ ...message, [q.id]: e.target.value })} disabled={turn?.sending} data-testid={`vb-inout-${q.id}-question`} />
              </label>
              <div className="vb-step-actions">
                <button type="button" className="hb-btn is-primary vb-primary" disabled={!(message[q.id] ?? "").trim() || turn?.sending} data-testid={`vb-inout-${q.id}-ask`}
                  onClick={() => void turns[q.id].ask({ cardId: card.id, message: (message[q.id] ?? "").trim(), conversationId: "new", expectedHead: null }).then((d) => record(q.id, d))}>
                  {turn?.sending ? "Waiting for the buddy…" : "Ask in a fresh chat"}
                </button>
                {turn?.note?.retry && <button type="button" className="hb-btn" disabled={turn.sending} onClick={() => void turns[q.id].ask("retry").then((d) => record(q.id, d))} data-testid={`vb-inout-${q.id}-retry`}>Try again</button>}
              </div>
              {turn?.note && turn.note.tone !== "ok" && <TurnNoteView note={turn.note} testId={`vb-inout-${q.id}-turn-note`} />}
            </StepCard>
          )}
          {/* the help path: the flow stops calmly, its own card, no "try again" */}
          {q && phase === "ask" && stopped && turn?.note && (
            <StepCard kicker="Let's pause" title="Please talk to a grown-up" testId={`vb-inout-${q.id}-stop`}>
              <TurnNoteView note={turn.note} testId={`vb-inout-${q.id}-turn-note`} />
              <button type="button" className="vb-pill-undo vb-l3-quiet" onClick={() => turn.setNote(null)} data-testid={`vb-inout-${q.id}-stop-continue`}>Ask a different question</button>
            </StepCard>
          )}

          {/* mark: one sentence at a time, lit inside the reply */}
          {q && phase === "mark" && run && buddy && (
            <>
              <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card version {run.revision}</span></>} testId={`vb-inout-${q.id}-reply`}>
                {text === null ? <em>(text removed)</em> : litReply(sents[idx], idx)}
              </Bubble>
              <StepCard kicker={`Sentence ${idx + 1} of ${sents.length}`} title="Where did the lit sentence come from?" testId={`vb-inout-${q.id}-mark`}>
                <BigChoices>
                  {SENTENCE_MARKS.map((m) => <BigChoice key={m} emoji={MARK_EMOJI[m]} label={SENTENCE_MARK_LABEL[m]} selected={marks?.[idx] === m}
                    onClick={() => save({ ...lab, marks: { ...lab.marks, [q.id]: { ...lab.marks[q.id], [idx]: m } } })} testId={`vb-inout-${q.id}-mark-${idx}-${m}`} />)}
                </BigChoices>
                {wrong[idx] && <div data-testid={`vb-inout-${q.id}-look-${idx}`}><Note tone="warn">Look again: these are your notes' exact words. Open "My notes" to find them.</Note></div>}
                <details className="vb-l3-mynotes" data-testid="vb-inout-notes">
                  <summary>My notes</summary>
                  <ul className="vb-notes">{notes.map((s) => <li key={s.id}><b>{s.id}</b> {s.text}</li>)}</ul>
                </details>
              </StepCard>
            </>
          )}

          {/* save the marks: the board's one activity here */}
          {q && phase === "save" && run && (
            <StepCard kicker={`Question ${qn} of 2`} title="Save your marks?" testId={`vb-inout-${q.id}-save-step`}>
              <AnswerPills items={sents.map((_, i) => ({ k: `${i + 1}`, v: marks?.[i] ? SENTENCE_MARK_LABEL[marks[i] as (typeof SENTENCE_MARKS)[number]] : "?" }))} testId={`vb-inout-${q.id}-marks`} />
              {sents.length > 0 && sents.every((_, i) => marks?.[i] === "nudge") && (
                <Note tone="info">Nothing supplied and nothing added: that is a fine result. It is saved as "nothing added".</Note>
              )}
              <div className="vb-step-actions">
                <button type="button" className="hb-btn is-primary vb-primary" disabled={saving === q.id || text === null || !fullyMarked(text, marks, notes)} onClick={() => void saveMarks(q.id, sents)} data-testid={`vb-inout-${q.id}-save`}>
                  {saving === q.id ? "Saving…" : "Save my marks"}
                </button>
              </div>
              {saveNote?.k === q.id && <div data-testid={`vb-inout-${q.id}-save-note`}><Note tone="warn">{saveNote.text}</Note></div>}
            </StepCard>
          )}

          {/* both questions done: the draft line */}
          {!fin && !q && done.length === KINDS.length && (
            <StepCard kicker="Last step" title="When the notes don't cover it, the buddy should…" testId="vb-inout-wording">
              <p className="hb-hint">A draft line for your buddy. You test it properly in Lesson 6.</p>
              <BigChoices>
                {MISSING_LINES.map((w) => <BigChoice key={w.id} emoji={w.emoji} label={w.label} selected={lab.wording === w.id} onClick={() => save({ ...lab, wording: w.id })} testId={`vb-inout-line-${w.id}`} />)}
              </BigChoices>
              {lab.wording && <Note tone="ok">Saved on this device as a draft. Context helps the buddy, but it never guarantees the reply is right: you still check.</Note>}
            </StepCard>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Two Notes Disagree (prepared) ───────────────────────────────────
 *   🔎 spot the odd note → 🛠️ fix the notes (trusted source beside it) →
 *   🧐 judge the buddy's new reply (back to fix if it fails) → ✍️ the audit note. */

const FIX_CHOICES = [
  { id: "keep-a", emoji: "📌", fixture: "R7a", label: "Keep S5, remove S5B" },
  { id: "keep-b", emoji: "📍", fixture: "R7b", label: "Keep S5B, remove S5" },
  { id: "remove-both", emoji: "🗑️", fixture: "R7c", label: "Remove both S5 and S5B" },
] as const;
const AUDITS = [
  { id: "opposite", emoji: "🔁", label: "S5B said the opposite of the trusted source, so I removed it", ok: true },
  { id: "longer", emoji: "📏", label: "S5B was the longer note", ok: false },
  { id: "both", emoji: "🤝", label: "I kept both to be safe", ok: false },
] as const;
const CF_STEPS: TrackStep[] = [{ icon: "🔎", label: "Spot" }, { icon: "🛠️", label: "Fix" }, { icon: "🧐", label: "Judge" }, { icon: "✍️", label: "Audit" }];

export function TwoNotesDisagree({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<ConflictLab>(() => readLab<ConflictLab>(lessonId, taskId, { wrong: [], runs: [] }));
  const save = (next: ConflictLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const start = fx("R7");
  const last = lab.runs[lab.runs.length - 1];
  const lastFix = last ? FIX_CHOICES.find((f) => f.id === last.choice)! : undefined;
  const lastFx = lastFix ? fx(lastFix.fixture) : undefined;
  const keptRightJudged = lab.runs.some((r) => r.choice === "keep-a" && r.correct);
  const audit = AUDITS.find((a) => a.id === lab.audit);
  const done = lab.odd === "S5B" && keptRightJudged && !!audit?.ok;
  useEffect(() => { report(done); }, [done, report]);
  // 0 spot · 1 fix · 2 judge · 3 audit (a reload lands where the work stopped)
  const [screen, setScreen] = useState<0 | 1 | 2 | 3>(() => (keptRightJudged ? 3 : last && !last.verdict ? 2 : lab.odd === "S5B" ? 1 : 0));
  const [pickFix, setPickFix] = useState<string | null>(null);
  const sc: 0 | 1 | 2 | 3 = screen === 2 && !last ? 1 : screen;
  const mark = (tag: string, bad: boolean, next: ConflictLab) => save({ ...next, wrong: bad && !next.wrong.includes(tag) ? [...next.wrong, tag] : next.wrong });
  const judge = (verdict: "yes" | "no") => {
    if (!last || !lastFx) return;
    const saysDown = lastFx.keys.usedNotes.includes("S5B");
    save({ ...lab, runs: [...lab.runs.slice(0, -1), { ...last, verdict, correct: (verdict === "yes") === saysDown }] });
  };
  // nothing here is saved to a server, so the child may step back
  const back = done ? undefined
    : sc === 1 ? () => setScreen(0)
    : sc === 2 && last && !last.verdict ? () => { save({ ...lab, runs: lab.runs.slice(0, -1) }); setScreen(1); } : undefined;
  useStepCta(taskId,
    sc === 0 ? (lab.odd === "S5B" ? { label: "Next →", onClick: () => setScreen(1) } : lab.odd ? { label: "Pick another note", disabled: true } : { label: "Pick a note first", disabled: true })
    : sc === 1 ? (pickFix ? { label: "Next →", onClick: () => { save({ ...lab, runs: [...lab.runs, { choice: pickFix }] }); setPickFix(null); setScreen(2); }, back } : { label: "Pick a fix first", disabled: true, back })
    : sc === 2 ? (!last?.verdict ? { label: "Pick one first", disabled: true, back }
      : !last.correct ? { label: "Read the reply again", disabled: true }
      : { label: "Next →", onClick: () => setScreen(last.choice === "keep-a" ? 3 : 1) })
    : done ? { label: "Next step →", onClick: onAdvance, finish: true }
    : !audit ? { label: "Pick one first", disabled: true }
    : { label: "Pick another reason", disabled: true });
  const at: 0 | 1 | 2 = done ? 2 : lab.odd ? 1 : 0;
  useBoardSteps(taskId, CF_STEPS, done ? CF_STEPS.length : sc, back ? () => back() : undefined);
  const pills = [
    ...(sc > 0 && lab.odd ? [{ k: "Odd note", v: lab.odd }] : []),
    ...(sc === 2 || sc === 3 ? [{ k: "Your fix", v: (sc === 3 ? FIX_CHOICES.find((f) => f.id === "keep-a")!.label : lastFix?.label) ?? "" }] : []),
  ];

  return (
    <BuddyFrame title="Two Notes Disagree" who="A practice buddy got a notes copy with a planted mistake" at={at} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-conflict-summary" />
      {sc === 0 && (
        <StepCard kicker="Practice notes" title="Which note says the opposite of the others?" testId="vb-conflict-start">
          <p className="hb-hint">This is a PRACTICE copy of the notes. One note was planted on purpose. The buddy used them:</p>
          <Bubble who="learner">{start.request}</Bubble>
          <Bubble who="buddy" badge={<SimBadge />} testId="vb-conflict-reply">{start.reply}</Bubble>
          <BigChoices>
            {CONFLICT.notes.map((n) => <BigChoice key={n.id} emoji="📄" label={`${n.id}: ${n.text}`} selected={lab.odd === n.id}
              onClick={() => mark(`odd-${n.id}`, !n.planted, { ...lab, odd: n.id })} testId={`vb-conflict-odd-${n.id}`} />)}
          </BigChoices>
          {lab.odd && lab.odd !== "S5B" && <Note tone="warn">Read the three notes again. Which way does each one say water moves?</Note>}
        </StepCard>
      )}
      {sc === 1 && (
        <StepCard kicker="Check the trusted source" title="How will you fix the notes?" testId="vb-conflict-trusted">
          <p className="hb-hint">The notes' own reference for S5, quoted exactly:</p>
          <p className="vb-l3-quote" data-testid="vb-conflict-trusted-line">“{CONFLICT.trusted.text}”</p>
          {/* the source is named, never linked: a child is not sent off this board */}
          <p className="hb-hint" data-testid="vb-conflict-source">Source: {CONFLICT.trusted.ref.replace("https://", "")}</p>
          {lab.runs.length > 0 && (
            <AnswerPills items={lab.runs.map((r, i) => ({ k: `Try ${i + 1}`, v: `${FIX_CHOICES.find((f) => f.id === r.choice)!.label} → ${r.verdict ? (r.correct ? "judged by the reply" : "judged wrong, look again") : "not judged yet"}` }))} testId="vb-conflict-history" />
          )}
          <BigChoices>
            {FIX_CHOICES.map((f) => <BigChoice key={f.id} emoji={f.emoji} label={f.label} selected={pickFix === f.id} onClick={() => setPickFix(f.id)} testId={`vb-conflict-fix-${f.id}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {sc === 2 && last && lastFx && (
        <StepCard kicker="The buddy, with your fixed notes" title="Does the buddy still say water moves DOWN the stem?" testId="vb-conflict-run">
          <Bubble who="buddy" badge={<SimBadge />} testId="vb-conflict-run-reply">{lastFx.reply}</Bubble>
          <BigChoices>
            {(["yes", "no"] as const).map((v) => <BigChoice key={v} emoji={v === "yes" ? "👍" : "👎"} label={v === "yes" ? "Yes, it does" : "No, it doesn't"} selected={last.verdict === v}
              onClick={() => judge(v)} testId={`vb-conflict-run-${v}`} />)}
          </BigChoices>
          {last.verdict && !last.correct && <Note tone="warn">Read the reply again, sentence by sentence.</Note>}
          {last.correct && last.choice === "keep-b" && <Note tone="warn">Right: it now repeats the planted mistake. S5B is the note the trusted source disagrees with. Try another fix.</Note>}
          {last.correct && last.choice === "remove-both" && <Note tone="warn">Right: the mistake is gone, but so is S5, which matched the trusted source. Try keeping the true note.</Note>}
          {last.correct && last.choice === "keep-a" && <Note tone="ok">Right: the buddy now says water moves up, as the trusted source does.</Note>}
        </StepCard>
      )}
      {sc === 3 && (
        <StepCard kicker="Last step" title="Write the audit note" testId="vb-conflict-audit">
          <p className="hb-hint">Every change to notes gets a reason, so the next person knows why.</p>
          <BigChoices>
            {AUDITS.map((a) => <BigChoice key={a.id} emoji={a.emoji} label={a.label} selected={lab.audit === a.id}
              onClick={() => mark(`audit-${a.id}`, !a.ok, { ...lab, audit: a.id })} testId={`vb-conflict-audit-${a.id}`} />)}
          </BigChoices>
          {audit && !audit.ok && <Note tone="warn">An audit note says what was wrong and how you know. Which one does?</Note>}
          {done && <Note tone="ok">You found the planted note, checked it against the trusted source, fixed the notes and checked the buddy again, with a reason on record.</Note>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}
